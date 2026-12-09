"use server";

import { revalidatePath } from "next/cache";
import { requerirUsuario } from "@/lib/sesion";
import { esquemaCalificacion, esquemaComentario } from "@/lib/tickets/validacion";
import { agregarComentario, calificarTicket, ErrorDeNegocio } from "@/lib/tickets/servicio";

export interface EstadoComentario {
  error?: string;
  ok?: number;
}

export async function comentar(codigo: string, _prev: EstadoComentario, formData: FormData): Promise<EstadoComentario> {
  const usuario = await requerirUsuario();
  const datos = esquemaComentario.safeParse({ texto: formData.get("texto") });
  if (!datos.success) return { error: datos.error.issues[0].message };
  try {
    await agregarComentario(usuario, codigo, datos.data.texto, formData.get("interno") === "on");
  } catch (e) {
    if (e instanceof ErrorDeNegocio) return { error: e.message };
    throw e;
  }
  revalidatePath(`/tickets/${codigo}`);
  return { ok: Date.now() };
}

export async function calificar(codigo: string, _prev: EstadoComentario, formData: FormData): Promise<EstadoComentario> {
  const usuario = await requerirUsuario(["DOCENTE"]);
  const datos = esquemaCalificacion.safeParse({ nota: formData.get("nota") ?? undefined, comentario: formData.get("comentario") ?? "" });
  if (!datos.success) return { error: datos.error.issues[0].message };
  try {
    await calificarTicket(usuario, codigo, datos.data.nota, datos.data.comentario);
  } catch (e) {
    if (e instanceof ErrorDeNegocio) return { error: e.message };
    throw e;
  }
  revalidatePath(`/tickets/${codigo}`);
  return { ok: Date.now() };
}
