import { ArrowLeft, CalendarClock, Info, RefreshCw } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { Alerta, Carregando } from "../components/Estados";
import { SeletorTribunal } from "../components/SeletorTribunal";
import { ErroApi, type Movimentacao, type RespostaProcesso, api } from "../lib/api";
import { mascararCnj } from "../lib/cnj";
import { dataCurta, dataHora, mesPorExtenso } from "../lib/datas";

const GRAUS: Record<string, string> = {
  G1: "1º grau",
  G2: "2º grau",
  JE: "Juizado Especial",
  TR: "Turma Recursal",
  SUP: "Tribunal Superior",
};

function agruparPorMes(movimentacoes: Movimentacao[]) {
  const grupos: { mes: string; itens: Movimentacao[] }[] = [];
  for (const mov of movimentacoes) {
    const mes = mesPorExtenso(new Date(mov.data_hora));
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.mes === mes) ultimo.itens.push(mov);
    else grupos.push({ mes, itens: [mov] });
  }
  return grupos;
}

function Dado({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="border-b border-linha py-3.5 last:border-0">
      <dt className="text-sm text-tinta-suave">{rotulo}</dt>
      <dd className="mt-0.5 font-medium text-tinta">{children}</dd>
    </div>
  );
}

export function Processo() {
  const { numero = "" } = useParams();
  const [busca, setBusca] = useSearchParams();
  const tribunal = busca.get("tribunal") ?? "";

  const [dados, setDados] = useState<RespostaProcesso | null>(null);
  const [erro, setErro] = useState<ErroApi | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [novoTribunal, setNovoTribunal] = useState(tribunal);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    setErro(null);
    api
      .processo(numero, tribunal || undefined)
      .then((r) => ativo && setDados(r))
      .catch((e: ErroApi) => ativo && setErro(e))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, [numero, tribunal, tentativa]);

  const numeroFormatado = mascararCnj(numero);

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-toga underline-offset-4 hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Nova consulta
      </Link>

      {carregando && <Carregando texto={`Consultando o processo ${numeroFormatado} no DataJud…`} />}

      {!carregando && erro && (
        <div className="mt-8 max-w-2xl space-y-6">
          <h1 className="font-serif text-2xl font-semibold text-toga">{numeroFormatado}</h1>
          <Alerta tipo="erro" titulo={tituloDoErro(erro)}>
            <p>{erro.message}</p>
          </Alerta>
          {erro.codigo === "nao_encontrado" && (
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                setBusca(novoTribunal ? { tribunal: novoTribunal } : {});
              }}
            >
              <div className="min-w-64 flex-1">
                <label htmlFor="tribunal" className="mb-1.5 block text-sm font-semibold">
                  Tentar em outro tribunal
                </label>
                <SeletorTribunal id="tribunal" valor={novoTribunal} aoMudar={setNovoTribunal} />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-toga px-5 py-2.5 text-sm font-semibold text-white hover:bg-toga-escuro"
              >
                Consultar de novo
              </button>
            </form>
          )}
          {(erro.codigo === "fonte_indisponivel" || erro.codigo === "sem_conexao") && (
            <button
              type="button"
              onClick={() => setTentativa((t) => t + 1)}
              className="inline-flex items-center gap-2 rounded-lg border border-linha bg-white px-4 py-2.5 text-sm font-semibold text-toga hover:bg-toga-claro"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Tentar novamente
            </button>
          )}
        </div>
      )}

      {!carregando && dados && !erro && <Detalhes dados={dados} />}
    </div>
  );
}

function tituloDoErro(erro: ErroApi): string {
  switch (erro.codigo) {
    case "nao_encontrado":
      return "Processo não encontrado";
    case "segredo_de_justica":
      return "Processo em segredo de justiça";
    case "dados_invalidos":
      return "Número inválido";
    case "fonte_indisponivel":
      return "O DataJud não respondeu";
    case "sem_conexao":
      return "API fora do ar";
    default:
      return "Não foi possível consultar";
  }
}

function Detalhes({ dados }: { dados: RespostaProcesso }) {
  const { processo } = dados;
  const grupos = agruparPorMes(processo.movimentacoes);
  const assuntoPrincipal = processo.assuntos.find((a) => a.principal) ?? processo.assuntos[0];
  const outrosAssuntos = processo.assuntos.filter((a) => a !== assuntoPrincipal);
  const ultima = processo.movimentacoes[0];

  return (
    <div className="surgir">
      {dados.exemplo && (
        <div className="mt-6">
          <Alerta tipo="aviso" titulo="Processo de demonstração">
            <p>{dados.aviso}</p>
          </Alerta>
        </div>
      )}

      {/* Capa do processo */}
      <header className="mt-6 rounded-xl border border-linha bg-white">
        <div className="flex flex-wrap items-center gap-3 border-b border-linha px-6 py-3 text-sm">
          <span className="rounded bg-toga px-2.5 py-1 font-semibold text-white">{processo.tribunal}</span>
          {processo.grau && <span className="text-tinta-suave">{GRAUS[processo.grau] ?? processo.grau}</span>}
          <span className="ml-auto text-tinta-suave">
            {processo.nivel_sigilo === 0 ? "Processo público" : "Sigiloso"}
          </span>
        </div>
        <div className="px-6 pb-7 pt-6">
          <p className="text-sm text-tinta-suave">Processo nº</p>
          <h1 className="mt-1 whitespace-nowrap font-serif text-[1.35rem] font-semibold tracking-tight text-toga min-[420px]:text-2xl sm:text-3xl">
            {mascararCnj(processo.numero_processo)}
          </h1>
          <p className="mt-3 text-lg text-tinta">{processo.classe_nome ?? "Classe não informada"}</p>
          {assuntoPrincipal && <p className="mt-1 text-tinta-suave">{assuntoPrincipal.nome}</p>}
        </div>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <aside className="space-y-6">
          <section aria-labelledby="titulo-dados" className="rounded-xl border border-linha bg-white px-6 py-4">
            <h2 id="titulo-dados" className="sr-only">
              Dados do processo
            </h2>
            <dl>
              <Dado rotulo="Órgão julgador">{processo.orgao_julgador?.nome ?? "Não informado"}</Dado>
              <Dado rotulo="Ajuizado em">{dataCurta(processo.data_ajuizamento)}</Dado>
              <Dado rotulo="Última atualização no DataJud">{dataCurta(processo.data_ultima_atualizacao)}</Dado>
              <Dado rotulo="Sistema">
                {[processo.sistema, processo.formato].filter(Boolean).join(", ") || "Não informado"}
              </Dado>
              {outrosAssuntos.length > 0 && (
                <Dado rotulo="Outros assuntos">
                  <ul className="space-y-1">
                    {outrosAssuntos.map((a) => (
                      <li key={a.codigo}>{a.nome}</li>
                    ))}
                  </ul>
                </Dado>
              )}
            </dl>
          </section>

          {processo.partes.length > 0 && (
            <section aria-labelledby="titulo-partes" className="rounded-xl border border-linha bg-white px-6 py-5">
              <h2 id="titulo-partes" className="font-serif text-xl font-semibold">
                Partes
              </h2>
              <ul className="mt-3 space-y-2.5">
                {processo.partes.map((p) => (
                  <li key={`${p.nome}-${p.tipo}`}>
                    <p className="font-medium">{p.nome}</p>
                    <p className="text-sm text-tinta-suave">{p.tipo}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {ultima && (
            <Link
              to={`/prazos?numero=${processo.numero_processo}&data=${ultima.data_hora.slice(0, 10)}`}
              className="flex items-start gap-3 rounded-xl border border-toga/20 bg-toga-claro px-5 py-4 text-toga hover:border-toga/50"
            >
              <CalendarClock className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              <span>
                <span className="block font-semibold">Calcular prazo a partir da última movimentação</span>
                <span className="text-sm text-toga/80">
                  {ultima.nome}, em {dataCurta(ultima.data_hora)}
                </span>
              </span>
            </Link>
          )}
        </aside>

        <section aria-labelledby="titulo-movs">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="titulo-movs" className="font-serif text-xl font-semibold">
              Movimentações
            </h2>
            <p className="text-sm text-tinta-suave">
              {processo.movimentacoes.length === 1
                ? "1 registro"
                : `${processo.movimentacoes.length} registros, da mais recente para a mais antiga`}
            </p>
          </div>

          {processo.movimentacoes.length === 0 ? (
            <p className="mt-6 text-tinta-suave">
              O DataJud ainda não tem movimentações registradas para este processo. Confira o portal do
              tribunal.
            </p>
          ) : (
            <div className="mt-6 space-y-8">
              {grupos.map((grupo) => (
                <div key={grupo.mes}>
                  <h3 className="mb-3 text-sm font-semibold text-tinta-suave">{grupo.mes}</h3>
                  <ol className="relative border-l-2 border-linha">
                    {grupo.itens.map((mov, indice) => {
                      const { dia, hora } = dataHora(mov.data_hora);
                      const maisRecente = mov === ultima;
                      return (
                        <li key={`${mov.data_hora}-${indice}`} className="relative pb-5 pl-6 last:pb-0">
                          <span
                            aria-hidden="true"
                            className={`absolute -left-[7px] top-1.5 size-3 rounded-full border-2 ${
                              maisRecente ? "border-selo bg-selo" : "border-toga bg-white"
                            }`}
                          />
                          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                            <time dateTime={mov.data_hora} className="w-32 shrink-0 whitespace-nowrap text-sm text-tinta-suave">
                              {dia}
                              {hora && <>, {hora}</>}
                            </time>
                            <p className={`flex-1 ${maisRecente ? "font-semibold" : ""}`}>
                              {mov.nome}
                              {maisRecente && (
                                <span className="ml-2 rounded bg-selo-claro px-1.5 py-0.5 text-xs font-semibold text-[#5c3d00]">
                                  Mais recente
                                </span>
                              )}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              ))}
            </div>
          )}
          <div className="mt-8 flex gap-3 rounded-xl border border-linha bg-white px-5 py-4 text-sm leading-relaxed text-tinta-suave">
            <Info className="mt-0.5 size-4 shrink-0 text-toga" aria-hidden="true" />
            <p>
              <span className="font-semibold text-tinta">Fonte: {dados.fonte}.</span> Os dados do DataJud podem
              levar alguns dias para refletir o andamento no tribunal. O Tramita é uma ferramenta de apoio e não
              substitui a conferência no portal do tribunal nem a análise de um advogado.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
