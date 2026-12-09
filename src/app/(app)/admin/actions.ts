"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requerirUsuario } from "@/lib/sesion";
import { aMinutos, MINUTOS_POR_UNIDAD } from "@/lib/negocio/duracion";
import { MINUTOS_DIA_ESCOLAR } from "@/lib/negocio/horario";

export interface EstadoSla {
  error?: string;
  ok?: number;
}

const PRIORIDADES = ["P1", "P2", "P3", "P4"] as const;
const unidad = z.enum(Object.keys(MINUTOS_POR_UNIDAD) as ["MIN", "H", "DIA"]);
const numero = z.coerce.number({ error: "Escribe un número." }).positive({ error: "Los plazos deben ser mayores que cero." });
const TOPE = 30 * MINUTOS_DIA_ESCOLAR; // 30 días escolares

export async function guardarSlas(_prev: EstadoSla, formData: FormData): Promise<EstadoSla> {
  await requerirUsuario(["JEFE_TI"]);
  const datos = [];
  for (const p of PRIORIDADES) {
    const r = z
      .object({ respuesta: numero, unidadRespuesta: unidad, solucion: numero, unidadSolucion: unidad })
      .safeParse({
        respuesta: formData.get(`${p}-respuesta`),
        unidadRespuesta: formData.get(`${p}-unidadRespuesta`),
        solucion: formData.get(`${p}-solucion`),
        unidadSolucion: formData.get(`${p}-unidadSolucion`),
      });
    if (!r.success) return { error: `${p}: ${r.error.issues[0].message}` };
    const minutosRespuesta = aMinutos(r.data.respuesta, r.data.unidadRespuesta);
    const minutosSolucion = aMinutos(r.data.solucion, r.data.unidadSolucion);
    if (minutosRespuesta < 1) return { error: `${p}: la primera respuesta debe ser de al menos 1 minuto.` };
    if (minutosSolucion < minutosRespuesta) return { error: `${p}: la solución no puede vencer antes que la primera respuesta.` };
    if (minutosSolucion > TOPE) return { error: `${p}: el plazo de solución puede ser de hasta 30 días escolares.` };
    datos.push({ prioridad: p, minutosRespuesta, minutosSolucion, soloHorarioHabil: formData.get(`${p}-habil`) === "on" });
  }
  await db.$transaction(
    datos.map((d) =>
      db.sLA.upsert({ where: { prioridad: d.prioridad }, create: d, update: d }),
    ),
  );
  revalidatePath("/admin");
  return { ok: Date.now() };
}
