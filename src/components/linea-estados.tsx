import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

const PASOS = ["Registrado", "Asignado", "En atención", "Resuelto", "Cerrado"];
const POSICION: Record<string, number> = {
  NUEVO: 0, ASIGNADO: 1, EN_PROCESO: 2, EN_ESPERA: 2, ESCALADO_N2: 2, REABIERTO: 2, RESUELTO: 3, CERRADO: 4,
};
const DETALLE: Record<string, string> = { EN_ESPERA: "En espera", ESCALADO_N2: "Escalado a N2", REABIERTO: "Reabierto" };

/** Avance del ticket en su ciclo de vida, para leerlo de un vistazo. */
export function LineaEstados({ estado }: { estado: string }) {
  if (estado === "CANCELADO") {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="flex size-6 items-center justify-center rounded-full bg-muted"><X className="size-3.5" aria-hidden /></span>
        Este ticket fue cancelado.
      </p>
    );
  }
  const actual = POSICION[estado] ?? 0;
  const terminado = estado === "CERRADO";
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Avance del ticket">
      {PASOS.map((paso, i) => {
        const hecho = i < actual || terminado;
        const enCurso = i === actual && !terminado;
        return (
          <li key={paso} className="grid gap-2" aria-current={enCurso ? "step" : undefined}>
            <span className={cn("h-1.5 rounded-full", hecho ? "bg-primary" : enCurso ? "bg-dorado" : "bg-muted")} />
            <span className={cn("flex items-center gap-1 text-[11px] leading-tight sm:text-xs", hecho || enCurso ? "font-semibold text-foreground" : "text-muted-foreground")}>
              {hecho && <Check className="hidden size-3.5 shrink-0 text-primary sm:block" aria-hidden />}
              <span>
                {paso}
                {enCurso && DETALLE[estado] && <span className="block font-normal text-muted-foreground">{DETALLE[estado]}</span>}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
