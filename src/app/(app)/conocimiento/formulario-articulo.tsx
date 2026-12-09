"use client";

import { useActionState } from "react";
import { guardarArticulo, type EstadoArticulo } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MensajeError } from "@/components/campos-formulario";

interface Props {
  id: string | null;
  categorias: { id: string; nombre: string }[];
  inicial: { titulo: string; contenido: string; categoriaId: string; publicado: boolean };
}

const claseSelect =
  "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";

export function FormularioArticulo({ id, categorias, inicial }: Props) {
  const [estado, accion, guardando] = useActionState<EstadoArticulo, FormData>(guardarArticulo.bind(null, id), {});
  const v = { ...inicial, ...estado.valores };
  const e = estado.errores ?? {};

  return (
    <form action={accion} className="grid gap-5" noValidate>
      <div className="grid gap-2">
        <Label htmlFor="titulo">Título</Label>
        <Input id="titulo" name="titulo" defaultValue={v.titulo} maxLength={120} placeholder="Ej.: El proyector no muestra imagen" aria-invalid={!!e.titulo} aria-describedby="err-titulo" />
        <MensajeError id="err-titulo" texto={e.titulo} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="categoriaId">Categoría</Label>
        <select key={v.categoriaId} id="categoriaId" name="categoriaId" defaultValue={v.categoriaId} className={claseSelect} aria-invalid={!!e.categoriaId} aria-describedby="err-categoria">
          <option value="">Elige una categoría</option>
          {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
        <MensajeError id="err-categoria" texto={e.categoriaId} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="contenido">Solución paso a paso</Label>
        <Textarea id="contenido" name="contenido" defaultValue={v.contenido} rows={10} placeholder={"1. Verifica…\n2. Luego…\n3. Si sigue fallando, reporta un incidente."} aria-invalid={!!e.contenido} aria-describedby="err-contenido" />
        <MensajeError id="err-contenido" texto={e.contenido} />
      </div>
      <label className="inline-flex items-center gap-2 text-sm">
        <input key={String(v.publicado)} type="checkbox" name="publicado" defaultChecked={v.publicado} className="size-4 accent-primary" />
        Publicado (visible para los docentes)
      </label>
      <div>
        <Button type="submit" disabled={guardando}>{guardando ? "Guardando…" : "Guardar artículo"}</Button>
      </div>
    </form>
  );
}
