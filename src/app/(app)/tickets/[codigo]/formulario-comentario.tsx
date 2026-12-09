"use client";

import { useActionState } from "react";
import { comentar, type EstadoComentario } from "./actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function FormularioComentario({ codigo, esTecnico }: { codigo: string; esTecnico: boolean }) {
  const [estado, accion, enviando] = useActionState<EstadoComentario, FormData>(comentar.bind(null, codigo), {});

  return (
    // key: el formulario se limpia después de cada comentario publicado
    <form key={estado.ok} action={accion} className="grid gap-2">
      <Label htmlFor="texto" className="sr-only">Nuevo comentario</Label>
      <Textarea id="texto" name="texto" rows={3} maxLength={2000} placeholder="Escribe un comentario o agrega información" aria-describedby="err-comentario" />
      {estado.error && <p id="err-comentario" className="text-sm text-destructive">{estado.error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {esTecnico ? (
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" name="interno" className="accent-primary" /> Nota interna (no la ve el docente)
          </label>
        ) : <span />}
        <Button type="submit" disabled={enviando}>{enviando ? "Enviando…" : "Comentar"}</Button>
      </div>
    </form>
  );
}
