"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requerirUsuario } from "@/lib/sesion";
import { ErrorDeNegocio } from "@/lib/tickets/servicio";
import {
  esquemaCategoria,
  esquemaEditarUsuario,
  esquemaNuevoUsuario,
  esquemaServicio,
  erroresPorCampo,
} from "@/lib/negocio/administracion";
import {
  actualizarCategoria,
  actualizarServicio,
  actualizarUsuario,
  crearCategoria,
  crearServicio,
  crearUsuario,
} from "@/lib/administracion";

// Acciones de la administración de usuarios, categorías y catálogo (solo JEFE_TI).

export interface EstadoFormAdmin {
  error?: string;
  errores?: Record<string, string | undefined>;
  valores?: Record<string, string>;
  ok?: number;
  mensaje?: string;
}

const textoDe = (f: FormData, k: string) => String(f.get(k) ?? "");
const marcado = (f: FormData, k: string) => f.get(k) === "on";

async function intentar(fn: () => Promise<void>, valores?: Record<string, string>): Promise<EstadoFormAdmin | null> {
  try {
    await fn();
    return null;
  } catch (e) {
    if (e instanceof ErrorDeNegocio) return { error: e.message, valores };
    throw e;
  }
}

function refrescar() {
  revalidatePath("/admin", "layout");
  revalidatePath("/catalogo", "layout");
  revalidatePath("/tickets/nuevo");
  revalidatePath("/bandeja");
}

// ---------- Usuarios ----------

function leerUsuario(f: FormData) {
  return {
    nombre: textoDe(f, "nombre"),
    email: textoDe(f, "email"),
    rol: textoDe(f, "rol"),
    nivel: textoDe(f, "nivel"),
    activo: marcado(f, "activo"),
    password: textoDe(f, "password"),
  };
}

/** Lo que se devuelve al formulario para no perder lo escrito; nunca la contraseña. */
function valoresUsuario(d: ReturnType<typeof leerUsuario>) {
  return { nombre: d.nombre, email: d.email, rol: d.rol, nivel: d.nivel, activo: d.activo ? "on" : "" };
}

export async function accionCrearUsuario(_prev: EstadoFormAdmin, formData: FormData): Promise<EstadoFormAdmin> {
  await requerirUsuario(["JEFE_TI"]);
  const d = leerUsuario(formData);
  const r = esquemaNuevoUsuario.safeParse(d);
  if (!r.success) return { errores: erroresPorCampo(r.error), valores: valoresUsuario(d) };
  let id = "";
  const fallo = await intentar(async () => {
    id = await crearUsuario(r.data);
  }, valoresUsuario(d));
  if (fallo) return fallo;
  refrescar();
  redirect(`/admin/usuarios/${id}?creado=1`);
}

export async function accionEditarUsuario(id: string, _prev: EstadoFormAdmin, formData: FormData): Promise<EstadoFormAdmin> {
  const actor = await requerirUsuario(["JEFE_TI"]);
  const d = leerUsuario(formData);
  const r = esquemaEditarUsuario.safeParse(d);
  if (!r.success) return { errores: erroresPorCampo(r.error), valores: valoresUsuario(d) };
  let liberados = 0;
  const fallo = await intentar(async () => {
    liberados = await actualizarUsuario(actor.id, id, r.data);
  }, valoresUsuario(d));
  if (fallo) return fallo;
  refrescar();
  const partes = ["Cambios guardados."];
  if (r.data.password) partes.push("La contraseña se actualizó.");
  if (liberados) partes.push(`${liberados} ${liberados === 1 ? "ticket volvió" : "tickets volvieron"} a la cola sin técnico.`);
  return { ok: Date.now(), mensaje: partes.join(" "), valores: valoresUsuario(d) };
}

// ---------- Categorías ----------

function leerCategoria(f: FormData) {
  return { nombre: textoDe(f, "nombre"), descripcion: textoDe(f, "descripcion"), activa: marcado(f, "activa") };
}

export async function accionGuardarCategoria(id: string | null, _prev: EstadoFormAdmin, formData: FormData): Promise<EstadoFormAdmin> {
  await requerirUsuario(["JEFE_TI"]);
  const d = leerCategoria(formData);
  const valores = { nombre: d.nombre, descripcion: d.descripcion, activa: d.activa ? "on" : "" };
  const r = esquemaCategoria.safeParse(d);
  if (!r.success) return { errores: erroresPorCampo(r.error), valores };
  const fallo = await intentar(() => (id ? actualizarCategoria(id, r.data) : crearCategoria(r.data)), valores);
  if (fallo) return fallo;
  refrescar();
  // Al crear, el formulario se vacía para la siguiente; al editar, conserva lo guardado.
  return { ok: Date.now(), mensaje: id ? "Categoría guardada." : `Se creó la categoría «${r.data.nombre}».`, valores: id ? valores : undefined };
}

// ---------- Catálogo de servicios ----------

function leerServicio(f: FormData) {
  return {
    nombre: textoDe(f, "nombre"),
    descripcion: textoDe(f, "descripcion"),
    categoriaId: textoDe(f, "categoriaId"),
    activo: marcado(f, "activo"),
  };
}

export async function accionGuardarServicio(id: string | null, _prev: EstadoFormAdmin, formData: FormData): Promise<EstadoFormAdmin> {
  await requerirUsuario(["JEFE_TI"]);
  const d = leerServicio(formData);
  const valores = { ...d, activo: d.activo ? "on" : "" };
  const r = esquemaServicio.safeParse(d);
  if (!r.success) return { errores: erroresPorCampo(r.error), valores };
  const fallo = await intentar(() => (id ? actualizarServicio(id, r.data) : crearServicio(r.data)), valores);
  if (fallo) return fallo;
  refrescar();
  return { ok: Date.now(), mensaje: id ? "Servicio guardado." : `Se agregó «${r.data.nombre}» al catálogo.`, valores: id ? valores : undefined };
}
