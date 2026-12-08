import { lerCnj, mascararCnj, somenteDigitos } from "../lib/cnj";

interface Props {
  id: string;
  valor: string;
  aoMudar: (valor: string) => void;
  tamanho?: "grande" | "normal";
  descricaoId?: string;
}

/**
 * Campo do número CNJ com a "leitura" do número logo abaixo:
 * cada parte acende conforme é digitada e mostra o que significa.
 */
export function CampoCnj({ id, valor, aoMudar, tamanho = "grande", descricaoId }: Props) {
  const segmentos = lerCnj(valor);
  const digitados = somenteDigitos(valor).length;
  const grande = tamanho === "grande";

  return (
    <div>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        spellCheck={false}
        placeholder="0000000-00.0000.0.00.0000"
        value={valor}
        onChange={(e) => aoMudar(mascararCnj(e.target.value))}
        aria-describedby={descricaoId}
        className={`w-full rounded-lg border border-linha bg-white font-serif tracking-wide text-tinta shadow-sm placeholder:text-[#b6bec9] focus:border-toga focus:outline-none focus:ring-4 focus:ring-toga/15 ${
          grande ? "px-4 py-3 text-center text-lg sm:text-2xl" : "px-3 py-2 text-base"
        }`}
      />

      {grande && (
        <ol className="mt-4 grid grid-cols-3 gap-x-3 gap-y-3 sm:grid-cols-6" aria-label="Leitura do número CNJ">
          {segmentos.map((s) => {
            const completo = s.valor.length === s.tamanho;
            const iniciado = s.valor.length > 0;
            const alerta = s.chave === "digito" && s.leitura === "Não confere";
            return (
              <li
                key={s.chave}
                className={`border-t-2 pt-2 text-center transition-colors ${
                  alerta ? "border-prazo-vencido" : completo ? "border-toga" : iniciado ? "border-selo" : "border-linha"
                }`}
              >
                <p className="text-[0.7rem] font-semibold text-tinta-suave">{s.rotulo}</p>
                <p className="font-serif text-base leading-snug text-tinta">
                  {s.valor || <span className="text-[#b6bec9]">{"0".repeat(s.tamanho)}</span>}
                </p>
                <p
                  className={`min-h-[1.1rem] text-[0.7rem] leading-tight ${
                    alerta ? "font-semibold text-prazo-vencido" : "text-tinta-suave"
                  }`}
                >
                  {s.leitura ?? ""}
                </p>
              </li>
            );
          })}
        </ol>
      )}
      <span className="sr-only" aria-live="polite">
        {digitados === 20 ? "Número completo." : ""}
      </span>
    </div>
  );
}
