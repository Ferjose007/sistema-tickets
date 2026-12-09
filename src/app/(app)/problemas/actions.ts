"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requerirUsuario } from "@/lib/sesion";
import { ErrorDeNegocio } from "@/lib/tickets/servicio";
import { actualizarProblema, crearProblema, desvincularTicket, vincularTicket } from "@/lib/problemas";

export interface EstadoProblemaForm {
  error?: string;
  errores?: Partial<Record<"titulo" | "descripcion", string>>;
  valores?: { titulo?: string; descripcion?: string; codigos?: string };
  ok?: number;
}

const esquemaNuevo = z.object({
  titulo: z.string().trim().min(5, { error: "El título debe tener al menos 5 caracteres." }).max(120, { error: "Máximo 120 caracteres." }),
  descripcion: z.string().trim().min(10, { error: "Describe el problema en al menos 10 caracteres." }).max(4000, { error: "Máximo 4000 caracteres." }),
});

export async function registrarProblema(_prev: EstadoProblemaForm, formData: FormData): Promise<EstadoProblemaForm> {
  const usuario = await requerirUsuario(["JEFE_TI"]);
  const valores = { titulo: String(formData.get("titulo") ?? ""), descripcion: String(formData.get("descripcion") ?? ""), codigos: String(formData.get("codigos") ?? "") };
  const r = esquemaNuevo.safeParse(valores);
  if (!r.success) {
    const errores: EstadoProblemaForm["errores"] = {};
    for (const i of r.error.issues) errores[i.path[0] as "titulo" | "descripcion"] ??= i.message;
    return { errores, valores };
  }
  const codigos = valores.codigos.split(/[\s,;]+/).filter(Boolean).slice(0, 50);
  let id: string;
  try {
    id = await crearProblema(usuario.id, r.data, codigos);
  } catch (e) {
    if (e instanceof ErrorDeNegocio) return { error: e.message, valores };
    throw e;
  }
  revalidatePath("/problemas");
  redirect(`/problemas/${id}?creado=1`);
}

const esquemaEstado = z.object({
  estado: z.enum(["ABIERTO", "EN_ANALISIS", "RESUELTO"]),
  causaRaiz: z.string().trim().max(4000, { error: "Máximo 4000 caracteres." }).transform((s) => s || null),
});

async function ejecutar(id: string, accion: () => Promise<void>): Promise<EstadoProblemaForm> {
  try {
    await accion();
  } catch (e) {
    if (e instanceof ErrorDeNegocio) return { error: e.message };
    throw e;
  }
  revalidatePath(`/problemas/${id}`);
  revalidatePath("/problemas");
  return { ok: Date.now() };
}

export async function guardarAnalisis(id: string, _prev: EstadoProblemaForm, formData: FormData): Promise<EstadoProblemaForm> {
  await requerirUsuario(["JEFE_TI"]);
  const r = esquemaEstado.safeParse({ estado: formData.get("estado"), causaRaiz: formData.get("causaRaiz") ?? "" });
  if (!r.success) return { error: r.error.issues[0].message };
  return ejecutar(id, () => actualizarProblema(id, r.data));
}

export async function vincular(id: string, _prev: EstadoProblemaForm, formData: FormData): Promise<EstadoProblemaForm> {
  await requerirUsuario(["JEFE_TI"]);
  const codigo = String(formData.get("codigo") ?? "").trim();
  if (!codigo) return { error: "Escribe el código del ticket, por ejemplo TK-2026-00012." };
  return ejecutar(id, () => vincularTicket(id, codigo));
}

export async function desvincular(id: string, ticketId: string) {
  await requerirUsuario(["JEFE_TI"]);
  await desvincularTicket(id, ticketId);
  revalidatePath(`/problemas/${id}`);
  revalidatePath("/problemas");
}
