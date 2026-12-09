"use client";

import { useActionState, useState } from "react";
import {
  accionCambiarEstado,
  accionReclasificar,
  type EstadoAccion,
} from "./acciones-atencion";
import { BotonAsignarme } from "@/components/boton-asignarme";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { EstadoTicket } from "@/lib/negocio/estados";
import { calcularPrioridad, ETIQUETA_PRIORIDAD, type Impacto, type Urgencia } from "@/lib/negocio/prioridad";

export interface PropsPanel {
  codigo: string;
  estado: EstadoTicket;
  impacto: Impacto;
  urgencia: Urgencia;
  /** Estados a los que este usuario puede llevar el ticket ahora */
  transiciones: EstadoTicket[];
  puedoAsignarme: boolean;
  puedoClasificar: boolean;
  esDocente: boolean;
}

const claseSelect =
  "h-9 w-full rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

function textoBoton(de: EstadoTicket, a: EstadoTicket): string {
  switch (a) {
    case "EN_PROCESO":
      return de === "EN_ESPERA" ? "Reanudar atención" : de === "ESCALADO_N2" ? "Tomar y atender" : de === "REABIERTO" ? "Retomar atención" : "Iniciar atención";
    case "EN_ESPERA":
      return "Poner en espera";
    case "ESCALADO_N2":
      return "Escalar a N2";
    case "RESUELTO":
      return "Resolver";
    case "CANCELADO":
      return "Cancelar ticket";
    case "CERRADO":
      return "Sí, está solucionado";
    case "REABIERTO":
      return "No, sigue fallando";
    case "ASIGNADO":
      return "Asignar";
    default:
      return a;
  }
}

export function PanelAcciones(p: PropsPanel) {
  const [estadoAccion, cambiar, enviando] = useActionState<EstadoAccion, FormData>(accionCambiarEstado.bind(null, p.codigo), {});
  const [estadoClas, clasificar, clasificando] = useActionState<EstadoAccion, FormData>(accionReclasificar.bind(null, p.codigo), {});
  const [abierto, setAbierto] = useState<"RESUELTO" | "ESCALADO_N2" | null>(null);
  const [impacto, setImpacto] = useState<Impacto>(p.impacto);
  const [urgencia, setUrgencia] = useState<Urgencia>(p.urgencia);

  // El docente ve sus decisiones aparte; ASIGNADO se hace con el botón "Asignarme"
  const simples = p.transiciones.filter((a) => a !== "RESUELTO" && a !== "ESCALADO_N2" && a !== "ASIGNADO");
  const conTexto = p.transiciones.filter((a): a is "RESUELTO" | "ESCALADO_N2" => a === "RESUELTO" || a === "ESCALADO_N2");
  const hayAlgo = p.puedoAsignarme || p.puedoClasificar || p.transiciones.length > 0;
  if (!hayAlgo) return null;

  const decisionDocente = p.esDocente && p.estado === "RESUELTO";

  return (
    <Card className={decisionDocente ? "ring-2 ring-primary/40" : undefined}>
      <CardHeader>
        <CardTitle>{decisionDocente ? "¿Se solucionó tu problema?" : p.esDocente ? "Opciones" : "Atención"}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        {estadoAccion.error && <p role="alert" className="text-sm text-destructive">{estadoAccion.error}</p>}

        {p.puedoAsignarme && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">Nadie atiende este ticket todavía.</span>
            <BotonAsignarme codigo={p.codigo} size="default" />
          </div>
        )}

        {simples.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {simples.map((a) => (
              <form
                key={a}
                action={cambiar}
                onSubmit={(e) => {
                  if (a === "CANCELADO" && !confirm("¿Seguro que quieres cancelar este ticket?")) e.preventDefault();
                }}
              >
                <input type="hidden" name="estado" value={a} />
                <Button
                  type="submit"
                  disabled={enviando}
                  variant={a === "CANCELADO" || a === "REABIERTO" ? "outline" : "default"}
                >
                  {textoBoton(p.estado, a)}
                </Button>
              </form>
            ))}
          </div>
        )}

        {conTexto.length > 0 && (
          <div className="grid gap-3">
            <div className="flex flex-wrap gap-2">
              {conTexto.map((a) => (
                <Button key={a} type="button" variant={abierto === a ? "secondary" : "outline"} onClick={() => setAbierto(abierto === a ? null : a)}>
                  {textoBoton(p.estado, a)}
                </Button>
              ))}
            </div>
            {abierto && conTexto.includes(abierto) && (
              <form action={cambiar} key={`${abierto}-${estadoAccion.ok ?? 0}`} className="grid gap-2 rounded-lg border p-3">
                <input type="hidden" name="estado" value={abierto} />
                <Label htmlFor="texto-accion">
                  {abierto === "RESUELTO" ? "Solución aplicada (obligatoria)" : "Motivo del escalamiento (obligatorio)"}
                </Label>
                <Textarea
                  id="texto-accion"
                  name={abierto === "RESUELTO" ? "solucion" : "motivo"}
                  rows={3}
                  required
                  placeholder={abierto === "RESUELTO" ? "Qué se hizo para solucionarlo" : "Por qué N1 no puede resolverlo"}
                />
                <div>
                  <Button type="submit" disabled={enviando}>
                    {enviando ? "Guardando…" : abierto === "RESUELTO" ? "Marcar como resuelto" : "Escalar a N2"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}

        {p.puedoClasificar && (
          <form action={clasificar} className="grid gap-2 border-t pt-4">
            <p className="text-sm font-medium">Clasificación</p>
            <div className="grid grid-cols-2 gap-2">
              <label className="grid gap-1 text-xs text-muted-foreground">
                Impacto
                <select name="impacto" value={impacto} onChange={(e) => setImpacto(e.target.value as Impacto)} className={claseSelect}>
                  <option value="ALTO">Alto</option>
                  <option value="MEDIO">Medio</option>
                  <option value="BAJO">Bajo</option>
                </select>
              </label>
              <label className="grid gap-1 text-xs text-muted-foreground">
                Urgencia
                <select name="urgencia" value={urgencia} onChange={(e) => setUrgencia(e.target.value as Urgencia)} className={claseSelect}>
                  <option value="ALTA">Alta</option>
                  <option value="MEDIA">Media</option>
                  <option value="BAJA">Baja</option>
                </select>
              </label>
            </div>
            <p className="text-xs text-muted-foreground">
              Prioridad resultante: <strong className="text-foreground">{ETIQUETA_PRIORIDAD[calcularPrioridad(impacto, urgencia)]}</strong>
            </p>
            {estadoClas.error && <p role="alert" className="text-sm text-destructive">{estadoClas.error}</p>}
            <div>
              <Button type="submit" variant="outline" size="sm" disabled={clasificando || (impacto === p.impacto && urgencia === p.urgencia)}>
                {clasificando ? "Guardando…" : "Confirmar clasificación"}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
