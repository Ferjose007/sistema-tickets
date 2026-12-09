import { cn } from "@/lib/utils";
import { ETIQUETA_ESTADO, type EstadoTicket } from "@/lib/negocio/estados";
import { ETIQUETA_PRIORIDAD, type Prioridad } from "@/lib/negocio/prioridad";
import type { EstadoPlazo } from "@/lib/negocio/sla";

const base = "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap";

const COLOR_ESTADO: Record<EstadoTicket, string> = {
  NUEVO: "bg-sky-100 text-sky-800",
  ASIGNADO: "bg-indigo-100 text-indigo-800",
  EN_PROCESO: "bg-amber-100 text-amber-900",
  EN_ESPERA: "bg-orange-100 text-orange-900",
  ESCALADO_N2: "bg-purple-100 text-purple-800",
  RESUELTO: "bg-emerald-100 text-emerald-800",
  REABIERTO: "bg-rose-100 text-rose-800",
  CERRADO: "bg-neutral-200 text-neutral-700",
  CANCELADO: "bg-neutral-100 text-neutral-500 line-through",
};

const COLOR_PRIORIDAD: Record<Prioridad, string> = {
  P1: "bg-red-600 text-white",
  P2: "bg-orange-500 text-white",
  P3: "bg-yellow-200 text-yellow-900",
  P4: "bg-neutral-200 text-neutral-700",
};

export function InsigniaEstado({ estado }: { estado: EstadoTicket }) {
  return <span className={cn(base, COLOR_ESTADO[estado])}>{ETIQUETA_ESTADO[estado]}</span>;
}

export function InsigniaPrioridad({ prioridad }: { prioridad: Prioridad }) {
  return <span className={cn(base, COLOR_PRIORIDAD[prioridad])}>{ETIQUETA_PRIORIDAD[prioridad]}</span>;
}

const COLOR_SEMAFORO: Record<EstadoPlazo, string> = {
  VERDE: "bg-emerald-500",
  AMARILLO: "bg-amber-400",
  ROJO: "bg-red-600",
  PAUSA: "bg-neutral-400",
  CUMPLIDO: "bg-emerald-500",
  INCUMPLIDO: "bg-red-600",
  SIN_PLAZO: "bg-neutral-300",
};
export const TEXTO_SEMAFORO: Record<EstadoPlazo, string> = {
  VERDE: "A tiempo",
  AMARILLO: "Por vencer",
  ROJO: "Vencido",
  PAUSA: "En pausa",
  CUMPLIDO: "Cumplido",
  INCUMPLIDO: "Fuera de plazo",
  SIN_PLAZO: "Sin plazo",
};

/** Indicador del SLA: verde, amarillo (≥ 75 %), rojo (vencido), en pausa (EN_ESPERA) o el resultado final. */
export function Semaforo({ valor }: { valor: EstadoPlazo | null }) {
  if (!valor || valor === "SIN_PLAZO") return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap">
      <span className={cn("size-2.5 rounded-full", COLOR_SEMAFORO[valor])} aria-hidden />
      {TEXTO_SEMAFORO[valor]}
    </span>
  );
}
