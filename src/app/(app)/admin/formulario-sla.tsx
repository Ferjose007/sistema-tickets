"use client";

import { useActionState } from "react";
import { guardarSlas, type EstadoSla } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { desdeMinutos, NOMBRE_UNIDAD, type Unidad } from "@/lib/negocio/duracion";
import { ETIQUETA_PRIORIDAD, type Prioridad } from "@/lib/negocio/prioridad";

interface FilaSla {
  prioridad: Prioridad;
  minutosRespuesta: number;
  minutosSolucion: number;
  soloHorarioHabil: boolean;
}

const claseSelect =
  "h-9 rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

function Plazo({ nombre, minutos, etiqueta }: { nombre: string; minutos: number; etiqueta: string }) {
  const { valor, unidad } = desdeMinutos(minutos);
  return (
    <div className="flex gap-2">
      <Input name={nombre} type="number" min="0.5" step="any" defaultValue={valor} className="w-20" aria-label={`${etiqueta}: cantidad`} required />
      <select name={`${nombre.replace(/-(respuesta|solucion)$/, "")}-unidad${nombre.endsWith("respuesta") ? "Respuesta" : "Solucion"}`} defaultValue={unidad} className={claseSelect} aria-label={`${etiqueta}: unidad`}>
        {(Object.keys(NOMBRE_UNIDAD) as Unidad[]).map((u) => <option key={u} value={u}>{NOMBRE_UNIDAD[u]}</option>)}
      </select>
    </div>
  );
}

export function FormularioSla({ slas }: { slas: FilaSla[] }) {
  const [estado, accion, guardando] = useActionState<EstadoSla, FormData>(guardarSlas, {});

  return (
    <form action={accion} className="grid gap-4">
      <div className="overflow-x-auto rounded-2xl border bg-card shadow-[0_1px_2px_rgb(15_23_42/0.04)]">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Prioridad</th>
              <th className="px-3 py-2 font-medium">Primera respuesta</th>
              <th className="px-3 py-2 font-medium">Solución</th>
              <th className="px-3 py-2 font-medium">Solo horario escolar</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {slas.map((s) => (
              <tr key={s.prioridad}>
                <td className="px-3 py-3 font-medium">{ETIQUETA_PRIORIDAD[s.prioridad]}</td>
                <td className="px-3 py-3"><Plazo nombre={`${s.prioridad}-respuesta`} minutos={s.minutosRespuesta} etiqueta={`${s.prioridad} primera respuesta`} /></td>
                <td className="px-3 py-3"><Plazo nombre={`${s.prioridad}-solucion`} minutos={s.minutosSolucion} etiqueta={`${s.prioridad} solución`} /></td>
                <td className="px-3 py-3">
                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" name={`${s.prioridad}-habil`} defaultChecked={s.soloHorarioHabil} className="size-4 accent-primary" />
                    <span className="sr-only">{s.prioridad}: solo horario escolar</span>
                  </label>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {estado.error && <p role="alert" className="text-sm text-destructive">{estado.error}</p>}
      {estado.ok && !estado.error && <p role="status" className="text-sm text-emerald-700">SLA guardados. Se aplican a los tickets nuevos y a los que se reclasifiquen.</p>}
      <div>
        <Button type="submit" disabled={guardando}>{guardando ? "Guardando…" : "Guardar SLA"}</Button>
      </div>
    </form>
  );
}
