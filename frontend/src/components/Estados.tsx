import { AlertTriangle, Info, LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";

export function Carregando({ texto }: { texto: string }) {
  return (
    <div role="status" className="flex items-center gap-3 py-10 text-tinta-suave">
      <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      <span>{texto}</span>
    </div>
  );
}

export function Alerta({
  tipo,
  titulo,
  children,
}: {
  tipo: "erro" | "aviso";
  titulo: string;
  children?: ReactNode;
}) {
  const estilo =
    tipo === "erro"
      ? "border-prazo-vencido/30 bg-[#fdf1f0] text-[#7a1b15]"
      : "border-selo/50 bg-selo-claro text-[#5c3d00]";
  const Icone = tipo === "erro" ? AlertTriangle : Info;
  return (
    <div role={tipo === "erro" ? "alert" : "note"} className={`flex gap-3 rounded-lg border px-4 py-3.5 ${estilo}`}>
      <Icone className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div className="space-y-1 text-[0.95rem] leading-relaxed">
        <p className="font-semibold">{titulo}</p>
        {children}
      </div>
    </div>
  );
}
