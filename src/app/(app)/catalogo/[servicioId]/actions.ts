"use server";

import { redirect } from "next/navigation";
import { requerirUsuario } from "@/lib/sesion";
import { esquemaNuevaSolicitud } from "@/lib/tickets/validacion";
import { crearSolicitud, ErrorDeNegocio } from "@/lib/tickets/servicio";
import type { EstadoFormulario } from "@/app/(app)/tickets/nuevo/actions";

export async function registrarSolicitud(servicioId: string, _prev: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  const usuario = await requerirUsuario(["DOCENTE"]);

  const valores = {
    servicioId,
    descripcion: String(formData.get("descripcion") ?? ""),
    aulaUbicacion: String(formData.get("aulaUbicacion") ?? ""),
    urgencia: String(formData.get("urgencia") ?? ""),
  };
  const datos = esquemaNuevaSolicitud.safeParse(valores);
  if (!datos.success) {
    const errores: Record<string, string> = {};
    for (const issue of datos.error.issues) errores[String(issue.path[0])] ??= issue.message;
    return { errores, valores };
  }

  const archivos = formData.getAll("adjuntos").filter((f): f is File => f instanceof File && f.size > 0);
  let codigo: string;
  try {
    ({ codigo } = await crearSolicitud(usuario, datos.data, archivos));
  } catch (e) {
    if (e instanceof ErrorDeNegocio) return { error: e.message, valores };
    console.error(e);
    return { error: "No se pudo registrar la solicitud. Inténtalo de nuevo.", valores };
  }
  redirect(`/tickets/${codigo}?creado=1`);
}
