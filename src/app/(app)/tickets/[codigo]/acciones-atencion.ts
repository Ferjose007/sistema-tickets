"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requerirUsuario } from "@/lib/sesion";
import { TECNICOS } from "@/lib/navegacion";
import { asignarme, cambiarEstado, reclasificar } from "@/lib/tickets/atencion";
import { ErrorDeNegocio } from "@/lib/tickets/servicio";

export interface EstadoAccion {
  error?: string;
  ok?: number;
}

const ESTADOS = ["NUEVO", "ASIGNADO", "EN_PROCESO", "EN_ESPERA", "ESCALADO_N2", "RESUELTO", "REABIERTO", "CERRADO", "CANCELADO"] as const;

async function ejecutar(codigo: string, fn: () => Promise<void>): Promise<EstadoAccion> {
  try {
    await fn();
  } catch (e) {
    if (e instanceof ErrorDeNegocio) return { error: e.message };
    throw e;
  }
  revalidatePath(`/tickets/${codigo}`);
  revalidatePath("/bandeja");
  revalidatePath("/tickets");
  return { ok: Date.now() };
}

export async function accionAsignarme(codigo: string): Promise<EstadoAccion> {
  const usuario = await requerirUsuario(TECNICOS);
  return ejecutar(codigo, () => asignarme(usuario, codigo));
}

const esquemaEstado = z.object({
  estado: z.enum(ESTADOS),
  solucion: z.string().trim().max(4000).optional(),
  motivo: z.string().trim().max(1000).optional(),
});

/** Cambio de estado: lo usan técnicos (atender, resolver, escalar) y docentes (cancelar, cerrar, reabrir). */
export async function accionCambiarEstado(codigo: string, _prev: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const usuario = await requerirUsuario();
  const datos = esquemaEstado.safeParse({
    estado: formData.get("estado"),
    solucion: formData.get("solucion") ?? undefined,
    motivo: formData.get("motivo") ?? undefined,
  });
  if (!datos.success) return { error: "Datos inválidos." };
  const { estado, ...extra } = datos.data;
  return ejecutar(codigo, () => cambiarEstado(usuario, codigo, estado, extra));
}

const esquemaClasificar = z.object({
  impacto: z.enum(["ALTO", "MEDIO", "BAJO"]),
  urgencia: z.enum(["ALTA", "MEDIA", "BAJA"]),
});

export async function accionReclasificar(codigo: string, _prev: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const usuario = await requerirUsuario(TECNICOS);
  const datos = esquemaClasificar.safeParse({ impacto: formData.get("impacto"), urgencia: formData.get("urgencia") });
  if (!datos.success) return { error: "Elige impacto y urgencia." };
  return ejecutar(codigo, () => reclasificar(usuario, codigo, datos.data.impacto, datos.data.urgencia));
}
