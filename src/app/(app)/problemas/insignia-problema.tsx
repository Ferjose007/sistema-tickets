import { cn } from "@/lib/utils";
import { ETIQUETA_ESTADO_PROBLEMA, type EstadoProblema } from "@/lib/negocio/problemas";

const COLOR: Record<EstadoProblema, string> = {
  ABIERTO: "bg-sky-100 text-sky-800",
  EN_ANALISIS: "bg-amber-100 text-amber-800",
  RESUELTO: "bg-emerald-100 text-emerald-800",
};

export function InsigniaProblema({ estado }: { estado: EstadoProblema }) {
  return <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap", COLOR[estado])}>{ETIQUETA_ESTADO_PROBLEMA[estado]}</span>;
}
