import "server-only";
import { db } from "@/lib/db";
import { buscarArticulos } from "@/lib/negocio/busqueda";
import { esTecnico } from "@/lib/negocio/estados";
import type { UsuarioActual } from "@/lib/tickets/permisos";

// Base de conocimiento (HU-09). Los docentes solo ven artículos publicados;
// los técnicos y el jefe de TI también ven los borradores y pueden editarlos.

const seleccion = {
  id: true,
  titulo: true,
  contenido: true,
  publicado: true,
  vistas: true,
  creadoEn: true,
  categoria: { select: { id: true, nombre: true } },
  autor: { select: { nombre: true } },
} as const;

export async function listarArticulos(usuario: UsuarioActual, filtros: { q?: string; categoriaId?: string }) {
  const articulos = await db.articuloConocimiento.findMany({
    where: {
      ...(esTecnico(usuario.rol) ? {} : { publicado: true }),
      ...(filtros.categoriaId ? { categoriaId: filtros.categoriaId } : {}),
    },
    orderBy: [{ vistas: "desc" }, { creadoEn: "desc" }],
    select: seleccion,
  });
  // La base es pequeña (decenas de artículos), así que la búsqueda por relevancia se hace en memoria.
  return filtros.q?.trim() ? buscarArticulos(articulos, filtros.q, 50) : articulos;
}

/** Devuelve el artículo y suma una vista si lo abre un docente. Null si no existe o no lo puede ver. */
export async function abrirArticulo(usuario: UsuarioActual, id: string) {
  const tecnico = esTecnico(usuario.rol);
  const a = await db.articuloConocimiento.findUnique({ where: { id }, select: seleccion });
  if (!a || (!a.publicado && !tecnico)) return null;
  if (!tecnico) await db.articuloConocimiento.update({ where: { id }, data: { vistas: { increment: 1 } } });
  return a;
}

/** Hasta 3 artículos publicados relacionados con lo que escribe el docente. */
export async function sugerirArticulos(texto: string) {
  if (texto.trim().length < 4) return [];
  const publicados = await db.articuloConocimiento.findMany({
    where: { publicado: true },
    select: { id: true, titulo: true, contenido: true },
  });
  return buscarArticulos(publicados, texto, 3).map(({ id, titulo }) => ({ id, titulo }));
}

export function articuloParaEditar(id: string) {
  return db.articuloConocimiento.findUnique({ where: { id }, select: { id: true, titulo: true, contenido: true, categoriaId: true, publicado: true } });
}
