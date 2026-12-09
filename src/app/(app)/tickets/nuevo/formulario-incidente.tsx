"use client";

import { useActionState, useState } from "react";
import { registrarIncidente, type EstadoFormulario } from "./actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CampoAdjuntos, MensajeError, OpcionesTarjeta } from "@/components/campos-formulario";
import { SugerenciasArticulos } from "@/components/sugerencias-articulos";

const URGENCIAS = [
  { valor: "ALTA", titulo: "Alta", ayuda: "La clase está detenida" },
  { valor: "MEDIA", titulo: "Media", ayuda: "Afecta, pero hay alternativa" },
  { valor: "BAJA", titulo: "Baja", ayuda: "Puede esperar" },
];
const IMPACTOS = [
  { valor: "BAJO", titulo: "Solo a mí", ayuda: "Un solo docente" },
  { valor: "MEDIO", titulo: "A mi aula o a un grupo", ayuda: "Un aula o varios docentes" },
  { valor: "ALTO", titulo: "A un nivel o a todo el colegio", ayuda: "Muchas aulas a la vez" },
];

export function FormularioIncidente({ categorias }: { categorias: { id: string; nombre: string; descripcion: string | null }[] }) {
  const [estado, accion, enviando] = useActionState<EstadoFormulario, FormData>(registrarIncidente, {});
  const [adjuntosValidos, setAdjuntosValidos] = useState(true);
  const [titulo, setTitulo] = useState("");
  const v = estado.valores ?? {};
  const e = estado.errores ?? {};

  return (
    <form action={accion} className="grid gap-6" noValidate>
      {estado.error && (
        <Alert variant="destructive">
          <AlertDescription>{estado.error}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-2">
        <Label htmlFor="titulo">¿Qué pasa?</Label>
        <Input id="titulo" name="titulo" defaultValue={v.titulo} maxLength={120} placeholder="Ej.: El proyector no enciende" aria-invalid={!!e.titulo} aria-describedby="err-titulo" onChange={(ev) => setTitulo(ev.target.value)} />
        <MensajeError id="err-titulo" texto={e.titulo} />
        <SugerenciasArticulos texto={titulo} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="categoriaId">Categoría</Label>
          <select
            // React reinicia el formulario tras enviarlo; la key vuelve a montar el select con el valor anterior
            key={v.categoriaId ?? ""}
            id="categoriaId"
            name="categoriaId"
            defaultValue={v.categoriaId ?? ""}
            aria-invalid={!!e.categoriaId}
            aria-describedby="err-categoria"
            className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"
          >
            <option value="" disabled>Elige una categoría</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}{c.descripcion ? ` — ${c.descripcion}` : ""}</option>
            ))}
          </select>
          <MensajeError id="err-categoria" texto={e.categoriaId} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="aulaUbicacion">Aula o lugar</Label>
          <Input id="aulaUbicacion" name="aulaUbicacion" defaultValue={v.aulaUbicacion} maxLength={80} placeholder="Ej.: Aula 3B" aria-invalid={!!e.aulaUbicacion} aria-describedby="err-aula" />
          <MensajeError id="err-aula" texto={e.aulaUbicacion} />
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="descripcion">Descripción</Label>
        <Textarea id="descripcion" name="descripcion" defaultValue={v.descripcion} rows={5} maxLength={4000} placeholder="Cuéntanos qué ocurre, desde cuándo y qué ya intentaste." aria-invalid={!!e.descripcion} aria-describedby="err-descripcion" />
        <MensajeError id="err-descripcion" texto={e.descripcion} />
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Urgencia</legend>
        <OpcionesTarjeta nombre="urgencia" opciones={URGENCIAS} valor={v.urgencia} error={e.urgencia} />
        <MensajeError id="err-urgencia" texto={e.urgencia} />
      </fieldset>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">¿A quiénes afecta?</legend>
        <OpcionesTarjeta nombre="impacto" opciones={IMPACTOS} valor={v.impacto ?? "BAJO"} error={e.impacto} />
        <MensajeError id="err-impacto" texto={e.impacto} />
      </fieldset>

      <CampoAdjuntos
        ayuda="Una foto del problema ayuda mucho."
        huboError={!!(estado.error || estado.errores)}
        onCambioValidez={setAdjuntosValidos}
      />

      <div>
        <Button type="submit" size="lg" disabled={enviando || !adjuntosValidos}>
          {enviando ? "Enviando…" : "Registrar incidente"}
        </Button>
      </div>
    </form>
  );
}
