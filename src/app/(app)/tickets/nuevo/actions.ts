"use server";

import { redirect } from "next/navigation";
import { requerirUsuario } from "@/lib/sesion";
import { esquemaNuevoIncidente } from "@/lib/tickets/validacion";
import { crearIncidente, ErrorDeNegocio } from "@/lib/tickets/servicio";

export interface EstadoFormulario {
  error?: string;
  errores?: Partial<Record<string, string>>;
  valores?: Record<string, string>;
}

export async function registrarIncidente(_prev: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  const usuario = await requerirUsuario(["DOCENTE"]);

  const valores = Object.fromEntries(
    ["titulo", "descripcion", "categoriaId", "aulaUbicacion", "urgencia", "impacto"].map((k) => [k, String(formData.get(k) ?? "")]),
  );
  const datos = esquemaNuevoIncidente.safeParse(valores);
  if (!datos.success) {
    const errores: Record<string, string> = {};
    for (const issue of datos.error.issues) errores[String(issue.path[0])] ??= issue.message;
    return { errores, valores };
  }

  const archivos = formData.getAll("adjuntos").filter((f): f is File => f instanceof File && f.size > 0);

  let codigo: string;
  try {
    ({ codigo } = await crearIncidente(usuario, datos.data, archivos));
  } catch (e) {
    if (e instanceof ErrorDeNegocio) return { error: e.message, valores };
    console.error(e);
    return { error: "No se pudo registrar el ticket. Inténtalo de nuevo.", valores };
  }
  redirect(`/tickets/${codigo}?creado=1`);
}
