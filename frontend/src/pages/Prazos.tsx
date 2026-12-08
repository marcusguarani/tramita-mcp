import { Calculator } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { CalendarioPrazo } from "../components/CalendarioPrazo";
import { CampoCnj } from "../components/CampoCnj";
import { Alerta } from "../components/Estados";
import { ErroApi, type OpcoesPrazo, type ResultadoPrazo, api } from "../lib/api";
import { mascararCnj, somenteDigitos } from "../lib/cnj";
import { dataCurta, dataPorExtenso, diaDaSemana, hojeIso } from "../lib/datas";

const SITUACAO = {
  em_aberto: { texto: "Em aberto", classe: "bg-prazo-aberto/10 text-prazo-aberto" },
  vence_hoje: { texto: "Vence hoje", classe: "bg-prazo-hoje/10 text-prazo-hoje" },
  vencido: { texto: "Vencido", classe: "bg-prazo-vencido/10 text-prazo-vencido" },
};

const campo =
  "w-full rounded-lg border border-linha bg-white px-3 py-2.5 text-tinta focus:border-toga focus:outline-none focus:ring-4 focus:ring-toga/15";

export function Prazos() {
  const [busca] = useSearchParams();
  const [opcoes, setOpcoes] = useState<OpcoesPrazo | null>(null);
  const [data, setData] = useState(busca.get("data") ?? hojeIso());
  const [tipoAto, setTipoAto] = useState("");
  const [uf, setUf] = useState("");
  const [numero, setNumero] = useState(busca.get("numero") ? mascararCnj(busca.get("numero")!) : "");
  const [resultado, setResultado] = useState<ResultadoPrazo | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [calculando, setCalculando] = useState(false);
  const resultadoRef = useRef<HTMLElement>(null);

  useEffect(() => {
    api.opcoesPrazo().then(setOpcoes).catch((e: ErroApi) => setErro(e.message));
  }, []);

  async function calcular(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);
    const digitos = somenteDigitos(numero);
    if (digitos.length > 0 && digitos.length < 20) {
      setErro("O número do processo está incompleto. Complete os 20 dígitos ou deixe o campo vazio.");
      return;
    }
    setCalculando(true);
    try {
      const r = await api.calcularPrazo({
        data_intimacao: data || undefined,
        tipo_ato: tipoAto || undefined,
        uf: uf || undefined,
        numero_processo: digitos || undefined,
      });
      setResultado(r);
      requestAnimationFrame(() => resultadoRef.current?.focus());
    } catch (e) {
      setResultado(null);
      setErro(e instanceof ErroApi ? e.message : "Não foi possível calcular o prazo.");
    } finally {
      setCalculando(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-toga sm:text-4xl">
        Calcular prazo processual
      </h1>
      <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-tinta-suave">
        A contagem começa no primeiro dia útil depois da intimação e pula fins de semana, feriados e o
        recesso forense de 20 de dezembro a 20 de janeiro.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[21rem_minmax(0,1fr)]">
        <form onSubmit={calcular} className="h-fit space-y-5 rounded-xl border border-linha bg-white p-6" noValidate>
          <div>
            <label htmlFor="data" className="mb-1.5 block text-sm font-semibold">
              Data da intimação ou publicação
            </label>
            <input id="data" type="date" value={data} onChange={(e) => setData(e.target.value)} className={campo} />
          </div>

          <div>
            <label htmlFor="tipo" className="mb-1.5 block text-sm font-semibold">
              Tipo de ato
            </label>
            <select id="tipo" value={tipoAto} onChange={(e) => setTipoAto(e.target.value)} className={campo}>
              <option value="">Prazo padrão ({opcoes?.prazo_padrao_dias ?? 15} dias úteis)</option>
              {opcoes?.tipos_ato.map((t) => (
                <option key={t.valor} value={t.valor}>
                  {t.nome} ({t.dias_uteis} dias úteis)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="uf" className="mb-1.5 block text-sm font-semibold">
              Estado
            </label>
            <select
              id="uf"
              value={uf}
              onChange={(e) => setUf(e.target.value)}
              className={campo}
              aria-describedby="ajuda-uf"
            >
              <option value="">Só feriados nacionais</option>
              {opcoes?.ufs.map((sigla) => (
                <option key={sigla} value={sigla}>
                  {sigla}
                </option>
              ))}
            </select>
            <p id="ajuda-uf" className="mt-1.5 text-sm text-tinta-suave">
              Escolha o estado para incluir os feriados estaduais.
            </p>
          </div>

          <details className="group rounded-lg border border-linha px-4 py-3" open={Boolean(numero)}>
            <summary className="cursor-pointer text-sm font-semibold text-toga">Vincular a um processo</summary>
            <div className="mt-3 space-y-2">
              <label htmlFor="numero-prazo" className="block text-sm text-tinta-suave">
                Opcional. Sem data informada, a contagem parte da última movimentação do processo no DataJud.
              </label>
              <CampoCnj id="numero-prazo" valor={numero} aoMudar={setNumero} tamanho="normal" />
            </div>
          </details>

          <button
            type="submit"
            disabled={calculando}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-toga px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-toga/20 transition-all hover:-translate-y-px hover:bg-toga-escuro disabled:translate-y-0 disabled:opacity-60"
          >
            <Calculator className="size-4" aria-hidden="true" />
            {calculando ? "Calculando…" : "Calcular prazo"}
          </button>
        </form>

        <section
          ref={resultadoRef}
          tabIndex={-1}
          aria-live="polite"
          aria-label="Resultado do cálculo"
          className="min-w-0 focus:outline-none"
        >
          {erro && (
            <Alerta tipo="erro" titulo="Não foi possível calcular">
              <p>{erro}</p>
            </Alerta>
          )}
          {!erro && !resultado && (
            <div className="flex h-full min-h-64 items-center rounded-xl border-2 border-dashed border-linha px-8 py-10">
              <p className="max-w-[40ch] text-base leading-relaxed text-tinta-suave">
                Preencha a data da intimação e o tipo de ato. O vencimento aparece aqui, com cada dia
                contado no calendário.
              </p>
            </div>
          )}
          {!erro && resultado && <Resultado r={resultado} />}
        </section>
      </div>
    </div>
  );
}

function Resultado({ r }: { r: ResultadoPrazo }) {
  const situacao = SITUACAO[r.situacao];
  const restantes =
    r.situacao === "em_aberto"
      ? `Faltam ${r.dias_corridos_restantes} ${r.dias_corridos_restantes === 1 ? "dia corrido" : "dias corridos"}`
      : r.situacao === "vencido"
        ? `Venceu há ${Math.abs(r.dias_corridos_restantes)} ${Math.abs(r.dias_corridos_restantes) === 1 ? "dia" : "dias"}`
        : "Último dia para protocolar";

  return (
    <div className="surgir space-y-8">
      <div className="overflow-hidden rounded-xl border border-linha bg-white">
        <div className="border-b border-linha px-6 pb-6 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-tinta-suave">{r.tipo_ato_nome} vence em</p>
            <span className={`rounded-full px-3 py-1 text-sm font-semibold ${situacao.classe}`}>{situacao.texto}</span>
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold leading-tight text-toga sm:text-4xl">
            {dataPorExtenso(r.data_final_iso)}
          </p>
          <p className="mt-1 text-base text-tinta">
            {diaDaSemana(r.data_final_iso)}. {restantes}.
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-px bg-linha sm:grid-cols-4">
          <Fato rotulo="Intimação" valor={dataCurta(r.data_intimacao_iso)} />
          <Fato rotulo="Início da contagem" valor={dataCurta(r.termo_inicial_iso)} />
          <Fato rotulo="Prazo" valor={`${r.dias_uteis_prazo} dias úteis`} />
          <Fato rotulo="Recesso pulado" valor={r.dias_recesso_forense ? `${r.dias_recesso_forense} dias` : "Nenhum"} />
        </dl>
      </div>

      {r.fonte_data_intimacao !== "fornecida pelo usuario" && (
        <Alerta tipo="aviso" titulo="Data obtida do DataJud">
          <p>A contagem partiu da última movimentação registrada para o processo {mascararCnj(r.numero_processo ?? "")}.</p>
        </Alerta>
      )}

      <div className="rounded-xl border border-linha bg-white p-6">
        <h2 className="mb-5 font-serif text-xl font-semibold">Dia a dia da contagem</h2>
        <CalendarioPrazo resultado={r} />
      </div>

      <p className="max-w-[80ch] text-sm leading-relaxed text-tinta-suave">
        {r.base_legal}. {r.uf_considerada ? `Feriados estaduais de ${r.uf_considerada} incluídos. ` : "Somente feriados nacionais. "}
        Feriados municipais, pontos facultativos e suspensões extraordinárias não entram no cálculo. Confira
        sempre o prazo no portal do tribunal.
      </p>
    </div>
  );
}

function Fato({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="bg-white px-6 py-4">
      <dt className="text-sm text-tinta-suave">{rotulo}</dt>
      <dd className="mt-0.5 font-semibold">{valor}</dd>
    </div>
  );
}
