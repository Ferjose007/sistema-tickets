"use client";

import { useActionState, useState } from "react";
import { Star } from "lucide-react";
import { calificar, type EstadoComentario } from "./actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ETIQUETA_CALIFICACION } from "@/lib/negocio/calificacion";
import { cn } from "@/lib/utils";

export function FormularioCalificacion({ codigo }: { codigo: string }) {
  const [estado, accion, enviando] = useActionState<EstadoComentario, FormData>(calificar.bind(null, codigo), {});
  const [nota, setNota] = useState(0);
  const [encima, setEncima] = useState(0);
  const mostrada = encima || nota;

  return (
    <form action={accion} className="grid gap-4">
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">¿Cómo fue la atención?</legend>
        <div className="flex items-center gap-3">
          <div className="flex" onMouseLeave={() => setEncima(0)}>
            {[1, 2, 3, 4, 5].map((i) => (
              <label key={i} className="cursor-pointer p-0.5" onMouseEnter={() => setEncima(i)}>
                <input type="radio" name="nota" value={i} className="peer sr-only" checked={nota === i} onChange={() => setNota(i)} />
                <span className="sr-only">{i} {i === 1 ? "estrella" : "estrellas"}: {ETIQUETA_CALIFICACION[i]}</span>
                <Star aria-hidden className={cn("size-8 rounded transition-colors peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50", i <= mostrada ? "fill-amber-400 text-amber-400" : "text-neutral-300")} />
              </label>
            ))}
          </div>
          <span className="text-sm text-muted-foreground" aria-hidden>{mostrada ? ETIQUETA_CALIFICACION[mostrada] : ""}</span>
        </div>
      </fieldset>
      <div className="grid gap-2">
        <Label htmlFor="comentario">Comentario (opcional)</Label>
        <Textarea id="comentario" name="comentario" rows={3} maxLength={1000} placeholder="¿Qué podemos mejorar?" />
      </div>
      {estado.error && <p role="alert" className="text-sm text-destructive">{estado.error}</p>}
      <div>
        <Button type="submit" disabled={enviando || nota === 0}>{enviando ? "Enviando…" : "Enviar calificación"}</Button>
      </div>
    </form>
  );
}
