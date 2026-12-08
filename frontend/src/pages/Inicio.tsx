import { CalendarClock, ChevronRight, FileSearch, Landmark, Search } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { CampoCnj } from "../components/CampoCnj";
import { SeletorTribunal } from "../components/SeletorTribunal";
import { api, type Identificacao } from "../lib/api";
import { NUMERO_EXEMPLO, digitoConfere, somenteDigitos } from "../lib/cnj";

const ATALHOS = [
  {
    para: "/prazos",
    icone: CalendarClock,
    titulo: "Calcular um prazo",
    texto:
      "Informe a data da intimação e o tipo de ato. A contagem segue os arts. 219, 220 e 224 do CPC, com feriados e recesso forense.",
  },
  {
    para: "/tribunais",
    icone: Landmark,
    titulo: "Ver os tribunais atendidos",
    texto: "Tribunais superiores, federais, estaduais, do trabalho, eleitorais e militares, com a sigla de cada um.",
  },
];

export function Inicio() {
  const navegar = useNavigate();
  const [numero, setNumero] = useState("");
  const [tribunal, setTribunal] = useState("");
  const [identificacao, setIdentificacao] = useState<Identificacao | null>(null);
  const [trocarTribunal, setTrocarTribunal] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);

  const digitos = somenteDigitos(numero);
  const completo = digitos.length === 20;

  useEffect(() => {
    setMensagem(null);
    if (!completo) {
      setIdentificacao(null);
      return;
    }
    let ativo = true;
    api
      .identificar(digitos)
      .then((r) => ativo && setIdentificacao(r))
      .catch(() => ativo && setIdentificacao(null));
    return () => {
      ativo = false;
    };
  }, [digitos, completo]);

  function consultar(evento: FormEvent) {
    evento.preventDefault();
    if (!completo) {
      setMensagem("Digite os 20 números do processo para consultar.");
      return;
    }
    if (!digitoConfere(digitos)) {
      setMensagem("O dígito verificador não confere. Revise o número antes de consultar.");
      return;
    }
    const sigla = tribunal || identificacao?.tribunal || "";
    navegar(`/processo/${numero}${sigla ? `?tribunal=${sigla}` : ""}`);
  }

  return (
    <>
      <section className="relative overflow-hidden border-b border-linha bg-white">
        {/* Fundo discreto: linhas como as de um papel pautado */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60 [background-image:linear-gradient(to_bottom,transparent_31px,#eef1f5_32px)] [background-size:100%_32px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
        />
        <div className="relative mx-auto max-w-3xl px-5 pb-12 pt-12 text-center sm:px-8 sm:pb-14 sm:pt-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-linha bg-white px-3 py-1 text-xs font-medium text-tinta-suave">
            <span className="size-1.5 rounded-full bg-prazo-aberto" aria-hidden="true" />
            Base pública do CNJ, 92 tribunais
          </span>

          <h1 className="mx-auto mt-5 max-w-2xl font-serif text-3xl font-semibold leading-tight tracking-tight text-toga sm:text-[2.6rem] sm:leading-[1.15]">
            Acompanhe um processo pelo número CNJ
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-tinta-suave">
            Digite o número e veja a classe, o órgão julgador e cada movimentação em ordem, direto da base do
            Conselho Nacional de Justiça.
          </p>

          <form onSubmit={consultar} noValidate className="mx-auto mt-10 max-w-2xl text-left">
            <label htmlFor="numero" className="mb-2 block text-center text-sm font-semibold text-tinta">
              Número do processo
            </label>
            <CampoCnj id="numero" valor={numero} aoMudar={setNumero} descricaoId="ajuda-numero" />
            <p id="ajuda-numero" className="sr-only">
              Formato NNNNNNN-DD.AAAA.J.TR.OOOO. A pontuação é preenchida automaticamente.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-toga px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-toga/20 ring-1 ring-inset ring-white/10 transition-all hover:-translate-y-px hover:bg-toga-escuro hover:shadow-lg hover:shadow-toga/25 active:translate-y-0"
              >
                <Search className="size-4" aria-hidden="true" />
                Consultar processo
              </button>
              <button
                type="button"
                onClick={() => navegar(`/processo/${NUMERO_EXEMPLO}`)}
                className="inline-flex items-center gap-2 rounded-lg border border-linha bg-white px-5 py-2.5 text-sm font-semibold text-toga transition-colors hover:border-toga/40 hover:bg-toga-claro"
              >
                <FileSearch className="size-4" aria-hidden="true" />
                Ver processo de exemplo
              </button>
            </div>

            <div aria-live="polite" className="mt-5 space-y-3 text-center text-sm">
              {mensagem && <p className="font-medium text-prazo-vencido">{mensagem}</p>}
              {completo && identificacao?.tribunal && !trocarTribunal && (
                <p className="text-tinta-suave">
                  Será consultado no{" "}
                  <strong className="font-semibold text-tinta">
                    {identificacao.nome_tribunal} ({identificacao.tribunal})
                  </strong>
                  .{" "}
                  <button
                    type="button"
                    onClick={() => setTrocarTribunal(true)}
                    className="font-medium text-toga underline-offset-4 hover:underline"
                  >
                    Escolher outro tribunal
                  </button>
                </p>
              )}
              {(trocarTribunal || (completo && identificacao && !identificacao.tribunal)) && (
                <div className="mx-auto max-w-md text-left">
                  <label htmlFor="tribunal" className="mb-1.5 block text-sm font-semibold">
                    Tribunal
                  </label>
                  <SeletorTribunal id="tribunal" valor={tribunal} aoMudar={setTribunal} />
                </div>
              )}
            </div>
          </form>
        </div>
      </section>

      <section className="mx-auto grid max-w-4xl gap-4 px-5 py-10 sm:px-8 md:grid-cols-2">
        {ATALHOS.map(({ para, icone: Icone, titulo, texto }) => (
          <Link
            key={para}
            to={para}
            className="group flex gap-4 rounded-xl border border-linha bg-white p-5 transition-all hover:border-toga/30 hover:shadow-md hover:shadow-toga/5"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-toga-claro text-toga">
              <Icone className="size-5" aria-hidden="true" />
            </span>
            <span className="flex-1">
              <span className="flex items-center justify-between gap-2 font-serif text-lg font-semibold text-tinta group-hover:text-toga">
                {titulo}
                <ChevronRight
                  className="size-4 text-tinta-suave transition-transform group-hover:translate-x-0.5 group-hover:text-toga"
                  aria-hidden="true"
                />
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-tinta-suave">{texto}</span>
            </span>
          </Link>
        ))}
      </section>
    </>
  );
}
