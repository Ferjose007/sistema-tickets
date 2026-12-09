import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { ETIQUETA_CALIFICACION } from "@/lib/negocio/calificacion";

/** Muestra una calificación de 1 a 5 (también admite promedios con decimales). */
export function Estrellas({ valor, tamano = "size-4" }: { valor: number; tamano?: string }) {
  const entero = Math.round(valor);
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${valor} de 5${ETIQUETA_CALIFICACION[entero] && Number.isInteger(valor) ? ` (${ETIQUETA_CALIFICACION[entero]})` : ""}`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} aria-hidden className={cn(tamano, i <= entero ? "fill-amber-400 text-amber-400" : "text-neutral-300")} />
      ))}
    </span>
  );
}
