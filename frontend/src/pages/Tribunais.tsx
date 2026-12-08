import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Alerta, Carregando } from "../components/Estados";
import { useTribunais } from "../components/SeletorTribunal";

const ROTULOS_FILTRO: Record<string, string> = {
  todos: "Todos",
  superiores: "Superiores",
  federal: "Federal",
  estadual: "Estadual",
  trabalho: "Trabalho",
  eleitoral: "Eleitoral",
  militar: "Militar",
};

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function Tribunais() {
  const { grupos, erro } = useTribunais();
  const [termo, setTermo] = useState("");
  const [grupoAtivo, setGrupoAtivo] = useState("todos");

  const filtrados = useMemo(() => {
    if (!grupos) return [];
    const t = normalizar(termo.trim());
    return grupos
      .filter((g) => grupoAtivo === "todos" || g.chave === grupoAtivo)
      .map((g) => ({
        ...g,
        tribunais: g.tribunais.filter((tr) => !t || normalizar(`${tr.sigla} ${tr.nome}`).includes(t)),
      }))
      .filter((g) => g.tribunais.length > 0);
  }, [grupos, termo, grupoAtivo]);

  const total = filtrados.reduce((soma, g) => soma + g.tribunais.length, 0);

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-toga sm:text-4xl">
        Tribunais atendidos
      </h1>
      <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-tinta-suave">
        Estes são os 92 tribunais com índice na API pública do DataJud. Estar na lista não garante que todos
        os processos estejam lá: cada tribunal envia seus dados ao CNJ no próprio ritmo.
      </p>

      <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center">
        <div className="relative md:w-96">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-tinta-suave" aria-hidden="true" />
          <label htmlFor="busca" className="sr-only">
            Buscar tribunal
          </label>
          <input
            id="busca"
            type="search"
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            placeholder="Buscar por sigla ou estado"
            className="w-full rounded-lg border border-linha bg-white py-2.5 pl-10 pr-3 focus:border-toga focus:outline-none focus:ring-4 focus:ring-toga/15"
          />
        </div>
        <div role="group" aria-label="Filtrar por ramo da Justiça" className="flex flex-wrap gap-2">
          {[{ chave: "todos", nome: "Todos" }, ...(grupos ?? [])].map((g) => (
            <button
              key={g.chave}
              type="button"
              aria-pressed={grupoAtivo === g.chave}
              onClick={() => setGrupoAtivo(g.chave)}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                grupoAtivo === g.chave
                  ? "border-toga bg-toga text-white"
                  : "border-linha bg-white text-tinta-suave hover:border-toga/40 hover:text-tinta"
              }`}
            >
              {ROTULOS_FILTRO[g.chave] ?? g.nome}
            </button>
          ))}
        </div>
      </div>

      {erro && (
        <div className="mt-8">
          <Alerta tipo="erro" titulo="Não foi possível carregar os tribunais">
            <p>{erro}</p>
          </Alerta>
        </div>
      )}
      {!grupos && !erro && <Carregando texto="Carregando tribunais…" />}

      {grupos && (
        <p className="mt-6 text-sm text-tinta-suave" aria-live="polite">
          {total === 1 ? "1 tribunal" : `${total} tribunais`}
        </p>
      )}

      {grupos && total === 0 && (
        <p className="mt-6 text-base text-tinta-suave">
          Nenhum tribunal com “{termo}”. Tente a sigla, como TJSP, ou o nome do estado.
        </p>
      )}

      <div className="mt-4 space-y-10">
        {filtrados.map((g) => (
          <section key={g.chave} aria-labelledby={`grupo-${g.chave}`}>
            <h2 id={`grupo-${g.chave}`} className="mb-3 border-b border-linha pb-2 font-serif text-xl font-semibold">
              {g.nome}
              <span className="ml-3 align-middle font-sans text-sm font-normal text-tinta-suave">
                {g.tribunais.length}
              </span>
            </h2>
            <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              {g.tribunais.map((t) => (
                <li key={t.sigla} className="flex items-baseline gap-3 border-b border-linha/70 py-2.5">
                  <span className="w-16 shrink-0 font-serif text-base font-semibold text-toga">{t.sigla}</span>
                  <span className="text-sm leading-snug text-tinta">{t.nome}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
