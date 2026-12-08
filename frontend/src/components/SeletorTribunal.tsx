import { useEffect, useState } from "react";
import { api, type GrupoTribunais } from "../lib/api";

let cache: GrupoTribunais[] | null = null;

export function useTribunais() {
  const [grupos, setGrupos] = useState<GrupoTribunais[] | null>(cache);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (cache) return;
    api
      .tribunais()
      .then((r) => {
        cache = r.grupos;
        setGrupos(r.grupos);
      })
      .catch((e: Error) => setErro(e.message));
  }, []);

  return { grupos, erro };
}

interface Props {
  id: string;
  valor: string;
  aoMudar: (sigla: string) => void;
  rotuloVazio?: string;
}

export function SeletorTribunal({ id, valor, aoMudar, rotuloVazio = "Identificar pelo número" }: Props) {
  const { grupos } = useTribunais();
  return (
    <select
      id={id}
      value={valor}
      onChange={(e) => aoMudar(e.target.value)}
      className="w-full rounded-lg border border-linha bg-white px-3 py-2.5 text-tinta focus:border-toga focus:outline-none focus:ring-4 focus:ring-toga/15"
    >
      <option value="">{rotuloVazio}</option>
      {grupos?.map((g) => (
        <optgroup key={g.chave} label={g.nome}>
          {g.tribunais.map((t) => (
            <option key={t.sigla} value={t.sigla}>
              {t.sigla} – {t.nome}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
