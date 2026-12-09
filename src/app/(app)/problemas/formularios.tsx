"use client";

import { useActionState } from "react";
import { guardarAnalisis, registrarProblema, vincular, type EstadoProblemaForm } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MensajeError } from "@/components/campos-formulario";
import { ETIQUETA_ESTADO_PROBLEMA, type EstadoProblema } from "@/lib/negocio/problemas";

const claseSelect =
  "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function FormularioNuevoProblema({ codigosIniciales }: { codigosIniciales: string }) {
  const [estado, accion, enviando] = useActionState<EstadoProblemaForm, FormData>(registrarProblema, {});
  const v = estado.valores ?? {};
  const e = estado.errores ?? {};
  return (
    <form action={accion} className="grid gap-5" noValidate>
      <div className="grid gap-2">
        <Label htmlFor="titulo">Título</Label>
        <Input id="titulo" name="titulo" defaultValue={v.titulo} maxLength={120} placeholder="Ej.: Cortes de Wi-Fi recurrentes en el pabellón B" aria-invalid={!!e.titulo} aria-describedby="err-titulo" />
        <MensajeError id="err-titulo" texto={e.titulo} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="descripcion">Descripción</Label>
        <Textarea id="descripcion" name="descripcion" defaultValue={v.descripcion} rows={4} placeholder="Qué se repite, desde cuándo y a quiénes afecta." aria-invalid={!!e.descripcion} aria-describedby="err-descripcion" />
        <MensajeError id="err-descripcion" texto={e.descripcion} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="codigos">Incidentes a vincular (opcional)</Label>
        <Input id="codigos" name="codigos" defaultValue={v.codigos ?? codigosIniciales} placeholder="TK-2026-00002, TK-2026-00011" aria-describedby="ayuda-codigos" />
        <p id="ayuda-codigos" className="text-xs text-muted-foreground">Códigos separados por comas. También puedes vincularlos después.</p>
      </div>
      {estado.error && <p role="alert" className="text-sm text-destructive">{estado.error}</p>}
      <div><Button type="submit" disabled={enviando}>{enviando ? "Creando…" : "Crear problema"}</Button></div>
    </form>
  );
}

export function FormularioAnalisis({ id, estado: estadoActual, causaRaiz }: { id: string; estado: EstadoProblema; causaRaiz: string | null }) {
  const [estado, accion, guardando] = useActionState<EstadoProblemaForm, FormData>(guardarAnalisis.bind(null, id), {});
  return (
    <form action={accion} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="estado">Estado</Label>
        <select key={estadoActual} id="estado" name="estado" defaultValue={estadoActual} className={claseSelect}>
          {(Object.keys(ETIQUETA_ESTADO_PROBLEMA) as EstadoProblema[]).map((e) => <option key={e} value={e}>{ETIQUETA_ESTADO_PROBLEMA[e]}</option>)}
        </select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="causaRaiz">Causa raíz</Label>
        <Textarea key={causaRaiz ?? ""} id="causaRaiz" name="causaRaiz" defaultValue={causaRaiz ?? ""} rows={4} placeholder="Ej.: El access point del 2.º piso se reinicia por sobrecalentamiento." />
        <p className="text-xs text-muted-foreground">Obligatoria para marcar el problema como resuelto.</p>
      </div>
      {estado.error && <p role="alert" className="text-sm text-destructive">{estado.error}</p>}
      {estado.ok && !estado.error && <p role="status" className="text-sm text-emerald-700">Cambios guardados.</p>}
      <div><Button type="submit" disabled={guardando}>{guardando ? "Guardando…" : "Guardar"}</Button></div>
    </form>
  );
}

export function FormularioVincular({ id }: { id: string }) {
  const [estado, accion, enviando] = useActionState<EstadoProblemaForm, FormData>(vincular.bind(null, id), {});
  return (
    <form action={accion} className="grid gap-2">
      <Label htmlFor="codigo">Vincular un incidente</Label>
      <div className="flex gap-2">
        <Input key={estado.ok} id="codigo" name="codigo" placeholder="TK-2026-00012" className="max-w-56" aria-describedby="err-codigo" />
        <Button type="submit" variant="outline" disabled={enviando}>Vincular</Button>
      </div>
      <MensajeError id="err-codigo" texto={estado.error} />
    </form>
  );
}
