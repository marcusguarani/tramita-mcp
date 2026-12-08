import type { ResultadoPrazo } from "../lib/api";
import { adicionarDias, dataLocal, isoDe, mesPorExtenso } from "../lib/datas";

type TipoDia = "fora" | "intimacao" | "util" | "vencimento" | "recesso" | "feriado" | "fim-de-semana";

interface Dia {
  iso: string;
  numero: number;
  tipo: TipoDia;
  descricao: string;
  ordem?: number;
}

const SEMANA = ["D", "S", "T", "Q", "Q", "S", "S"];
const SEMANA_EXTENSO = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

/** Classifica cada dia entre a intimação e o vencimento, para desenhar o calendário. */
function montarDias(r: ResultadoPrazo): Map<string, Dia> {
  const especiais = new Map(r.feriados_e_recessos_no_periodo.map((f) => [f.data, f.descricao]));
  const dias = new Map<string, Dia>();
  const inicio = dataLocal(r.data_intimacao_iso);
  const fim = dataLocal(r.data_final_iso);
  let contados = 0;

  for (let d = inicio; d <= fim; d = adicionarDias(d, 1)) {
    const iso = isoDe(d);
    const descricaoEspecial = especiais.get(iso);
    const fimDeSemana = d.getDay() === 0 || d.getDay() === 6;
    let dia: Dia;

    if (iso === r.data_intimacao_iso) {
      dia = { iso, numero: d.getDate(), tipo: "intimacao", descricao: "Intimação" };
    } else if (iso < r.termo_inicial_iso) {
      dia = { iso, numero: d.getDate(), tipo: fimDeSemana ? "fim-de-semana" : "fora", descricao: "Antes do início da contagem" };
    } else if (descricaoEspecial) {
      const recesso = descricaoEspecial.toLowerCase().includes("recesso");
      dia = { iso, numero: d.getDate(), tipo: recesso ? "recesso" : "feriado", descricao: descricaoEspecial };
    } else if (fimDeSemana) {
      dia = { iso, numero: d.getDate(), tipo: "fim-de-semana", descricao: "Fim de semana" };
    } else {
      contados += 1;
      const vencimento = iso === r.data_final_iso;
      dia = {
        iso,
        numero: d.getDate(),
        tipo: vencimento ? "vencimento" : "util",
        descricao: vencimento ? `Último dia do prazo (${contados}º dia útil)` : `${contados}º dia útil`,
        ordem: contados,
      };
    }
    dias.set(iso, dia);
  }
  return dias;
}

const ESTILOS: Record<TipoDia, string> = {
  fora: "text-[#9aa4b1]",
  "fim-de-semana": "text-[#9aa4b1]",
  intimacao: "ring-2 ring-inset ring-toga font-semibold text-toga",
  util: "bg-toga text-white",
  vencimento: "bg-selo font-bold text-tinta ring-2 ring-tinta ring-offset-1",
  recesso: "dia-recesso text-[#7a5200]",
  feriado: "bg-selo-claro font-semibold text-[#7a5200] ring-1 ring-inset ring-selo",
};

export function CalendarioPrazo({ resultado }: { resultado: ResultadoPrazo }) {
  const dias = montarDias(resultado);
  const primeiro = dataLocal(resultado.data_intimacao_iso);
  const ultimo = dataLocal(resultado.data_final_iso);

  const meses: Date[] = [];
  for (let m = new Date(primeiro.getFullYear(), primeiro.getMonth(), 1); m <= ultimo; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
    meses.push(m);
  }

  return (
    <figure>
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {meses.map((mes) => {
          const totalDias = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
          const vazios = mes.getDay();
          return (
            <div key={isoDe(mes)}>
              <p className="mb-2 font-serif text-base font-semibold">{mesPorExtenso(mes)}</p>
              <div className="grid grid-cols-7 gap-1 text-center text-sm" role="grid" aria-label={mesPorExtenso(mes)}>
                {SEMANA.map((letra, i) => (
                  <abbr key={i} title={SEMANA_EXTENSO[i]} className="pb-1 text-xs font-semibold text-tinta-suave no-underline">
                    {letra}
                  </abbr>
                ))}
                {Array.from({ length: vazios }, (_, i) => (
                  <span key={`v${i}`} />
                ))}
                {Array.from({ length: totalDias }, (_, i) => {
                  const iso = isoDe(new Date(mes.getFullYear(), mes.getMonth(), i + 1));
                  const dia = dias.get(iso);
                  return (
                    <span
                      key={iso}
                      title={dia?.descricao}
                      aria-label={dia ? `${i + 1}: ${dia.descricao}` : undefined}
                      className={`flex aspect-square items-center justify-center rounded-md ${
                        dia ? ESTILOS[dia.tipo] : "text-[#c3cad3]"
                      }`}
                    >
                      {i + 1}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <figcaption className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-tinta-suave">
        <Legenda classe="ring-2 ring-inset ring-toga" texto="Intimação" />
        <Legenda classe="bg-toga" texto="Dia útil contado" />
        <Legenda classe="dia-recesso" texto="Recesso forense" />
        <Legenda classe="bg-selo-claro ring-1 ring-inset ring-selo" texto="Feriado" />
        <Legenda classe="bg-selo ring-2 ring-tinta ring-offset-1" texto="Vencimento" />
      </figcaption>
    </figure>
  );
}

function Legenda({ classe, texto }: { classe: string; texto: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden="true" className={`inline-block size-3.5 rounded ${classe}`} />
      {texto}
    </span>
  );
}
