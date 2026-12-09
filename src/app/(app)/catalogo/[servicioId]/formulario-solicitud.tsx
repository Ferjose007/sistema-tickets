"use client";

import { useActionState, useState } from "react";
import { registrarSolicitud } from "./actions";
import type { EstadoFormulario } from "@/app/(app)/tickets/nuevo/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CampoAdjuntos, MensajeError, OpcionesTarjeta } from "@/components/campos-formulario";

const PLAZOS = [
  { valor: "ALTA", titulo: "Hoy", ayuda: "Lo necesito para mi próxima clase" },
  { valor: "MEDIA", titulo: "Esta semana", ayuda: "Tengo algo de margen" },
  { valor: "BAJA", titulo: "Sin apuro", ayuda: "Puede esperar" },
];

export function FormularioSolicitud({ servicioId }: { servicioId: string }) {
  const [estado, accion, enviando] = useActionState<EstadoFormulario, FormData>(registrarSolicitud.bind(null, servicioId), {});
  const [adjuntosValidos, setAdjuntosValidos] = useState(true);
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
        <Label htmlFor="descripcion">¿Qué necesitas exactamente?</Label>
        <Textarea
          id="descripcion"
          name="descripcion"
          defaultValue={v.descripcion}
          rows={5}
          maxLength={4000}
          placeholder="Ej.: instalar Audacity en la PC del aula; reservar el laboratorio el jueves a 3.ª hora para 25 alumnos."
          aria-invalid={!!e.descripcion}
          aria-describedby="err-descripcion"
        />
        <MensajeError id="err-descripcion" texto={e.descripcion} />
      </div>

      <div className="grid gap-2 sm:max-w-sm">
        <Label htmlFor="aulaUbicacion">Aula o lugar</Label>
        <Input id="aulaUbicacion" name="aulaUbicacion" defaultValue={v.aulaUbicacion} maxLength={80} placeholder="Ej.: Aula 3B" aria-invalid={!!e.aulaUbicacion} aria-describedby="err-aula" />
        <MensajeError id="err-aula" texto={e.aulaUbicacion} />
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">¿Para cuándo lo necesitas?</legend>
        <OpcionesTarjeta nombre="urgencia" opciones={PLAZOS} valor={v.urgencia} error={e.urgencia} />
        <MensajeError id="err-urgencia" texto={e.urgencia} />
      </fieldset>

      <CampoAdjuntos ayuda="Por ejemplo, el instalador o una autorización." huboError={!!(estado.error || estado.errores)} onCambioValidez={setAdjuntosValidos} />

      <div>
        <Button type="submit" size="lg" disabled={enviando || !adjuntosValidos}>
          {enviando ? "Enviando…" : "Enviar solicitud"}
        </Button>
      </div>
    </form>
  );
}
