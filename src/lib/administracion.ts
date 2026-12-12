import "server-only";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import type { Rol } from "@/lib/navegacion";
import { ErrorDeNegocio } from "@/lib/tickets/servicio";
import { ESTADOS_FINALES } from "@/lib/negocio/estados";
import { debeLiberarTicket, motivoRechazoCambioUsuario, type Nivel } from "@/lib/negocio/administracion";

// Consultas y cambios de la administración (usuarios, categorías y catálogo). Solo los usa el JEFE_TI;
// el control de acceso se hace en cada página y acción con requerirUsuario(["JEFE_TI"]).

export interface FiltrosUsuarios {
  q?: string;
  rol?: string;
  estado?: "activos" | "inactivos" | "todos";
}

const ORDEN_ROL: Record<Rol, number> = { JEFE_TI: 0, TECNICO_N2: 1, TECNICO_N1: 2, DOCENTE: 3 };

/** Activos primero; luego jefatura, técnicos y docentes; y por nombre. */
export async function listarUsuarios(f: FiltrosUsuarios) {
  const q = f.q?.trim();
  const usuarios = await db.usuario.findMany({
    where: {
      ...(q ? { OR: [{ nombre: { contains: q } }, { email: { contains: q.toLowerCase() } }] } : {}),
      ...(f.rol ? { rol: f.rol as Rol } : {}),
      ...(f.estado === "inactivos" ? { activo: false } : f.estado === "todos" ? {} : { activo: true }),
    },
    orderBy: { nombre: "asc" },
    select: { id: true, nombre: true, email: true, rol: true, nivel: true, activo: true, creadoEn: true },
    take: 500,
  });
  return usuarios.sort((a, b) => Number(b.activo) - Number(a.activo) || ORDEN_ROL[a.rol as Rol] - ORDEN_ROL[b.rol as Rol]);
}

export function obtenerUsuario(id: string) {
  return db.usuario.findUnique({
    where: { id },
    select: { id: true, nombre: true, email: true, rol: true, nivel: true, activo: true, creadoEn: true },
  });
}

interface DatosUsuario {
  nombre: string;
  email: string;
  rol: Rol;
  nivel: Nivel | null;
  activo: boolean;
}

async function correoEnUso(email: string, salvoId?: string) {
  const u = await db.usuario.findUnique({ where: { email }, select: { id: true } });
  return !!u && u.id !== salvoId;
}

export async function crearUsuario(datos: DatosUsuario & { password: string }) {
  if (await correoEnUso(datos.email)) throw new ErrorDeNegocio("Ya existe un usuario con ese correo.");
  const { password, ...resto } = datos;
  const u = await db.usuario.create({ data: { ...resto, passwordHash: await bcrypt.hash(password, 10) }, select: { id: true } });
  return u.id;
}

/**
 * Guarda los cambios de un usuario. Si deja de poder atender alguno de sus tickets abiertos
 * (se desactivó o cambió de rol), esos tickets vuelven a la cola sin técnico y queda constancia en el historial.
 * Devuelve cuántos tickets se liberaron.
 */
export async function actualizarUsuario(actorId: string, id: string, datos: DatosUsuario & { password: string | null }): Promise<number> {
  const actual = await db.usuario.findUnique({ where: { id }, select: { id: true, rol: true, activo: true, nombre: true } });
  if (!actual) throw new ErrorDeNegocio("El usuario no existe.");
  if (await correoEnUso(datos.email, id)) throw new ErrorDeNegocio("Ya existe un usuario con ese correo.");

  const jefesActivos = await db.usuario.count({ where: { rol: "JEFE_TI", activo: true } });
  const motivo = motivoRechazoCambioUsuario({
    actorId,
    actual: { id: actual.id, rol: actual.rol as Rol, activo: actual.activo },
    nuevo: { rol: datos.rol, activo: datos.activo },
    jefesActivos,
  });
  if (motivo) throw new ErrorDeNegocio(motivo);

  const nuevo = { id, rol: datos.rol, activo: datos.activo };
  const abiertos = await db.ticket.findMany({
    where: { tecnicoId: id, estado: { notIn: ESTADOS_FINALES } },
    select: { id: true, nivelSoporte: true, tecnicoId: true },
  });
  const liberar = abiertos.filter((t) => debeLiberarTicket(nuevo, t));
  const { password, ...resto } = datos;
  const passwordHash = password ? await bcrypt.hash(password, 10) : undefined;
  const ahora = new Date();
  const detalle = datos.activo
    ? `Vuelve a la cola: ${actual.nombre} cambió de rol y ya no atiende este nivel`
    : `Vuelve a la cola: se desactivó la cuenta de ${actual.nombre}`;

  await db.$transaction([
    db.usuario.update({ where: { id }, data: { ...resto, ...(passwordHash ? { passwordHash } : {}) } }),
    ...(liberar.length
      ? [
          db.ticket.updateMany({ where: { id: { in: liberar.map((t) => t.id) } }, data: { tecnicoId: null } }),
          db.historialTicket.createMany({
            data: liberar.map((t) => ({ ticketId: t.id, usuarioId: actorId, campo: "tecnico", valorAnterior: id, valorNuevo: null, detalle, creadoEn: ahora })),
          }),
        ]
      : []),
  ]);
  return liberar.length;
}

// ---------- Categorías ----------

export function listarCategorias() {
  return db.categoria.findMany({
    orderBy: [{ activa: "desc" }, { nombre: "asc" }],
    select: { id: true, nombre: true, descripcion: true, activa: true, _count: { select: { tickets: true, servicios: true } } },
  });
}

async function nombreCategoriaEnUso(nombre: string, salvoId?: string) {
  const c = await db.categoria.findFirst({ where: { nombre }, select: { id: true } });
  return !!c && c.id !== salvoId;
}

interface DatosCategoria {
  nombre: string;
  descripcion: string | null;
  activa: boolean;
}

export async function crearCategoria(datos: DatosCategoria) {
  if (await nombreCategoriaEnUso(datos.nombre)) throw new ErrorDeNegocio("Ya existe una categoría con ese nombre.");
  await db.categoria.create({ data: datos });
}

/** Desactivar una categoría la oculta en los formularios nuevos; los tickets que ya la usan no cambian. */
export async function actualizarCategoria(id: string, datos: DatosCategoria) {
  if (!(await db.categoria.findUnique({ where: { id }, select: { id: true } }))) throw new ErrorDeNegocio("La categoría no existe.");
  if (await nombreCategoriaEnUso(datos.nombre, id)) throw new ErrorDeNegocio("Ya existe una categoría con ese nombre.");
  if (!datos.activa && (await db.categoria.count({ where: { activa: true, id: { not: id } } })) === 0)
    throw new ErrorDeNegocio("Debe quedar al menos una categoría activa para que los docentes puedan reportar.");
  await db.categoria.update({ where: { id }, data: datos });
}

// ---------- Catálogo de servicios ----------

export function listarServicios() {
  return db.servicioCatalogo.findMany({
    orderBy: [{ activo: "desc" }, { nombre: "asc" }],
    select: {
      id: true,
      nombre: true,
      descripcion: true,
      activo: true,
      categoriaId: true,
      categoria: { select: { nombre: true, activa: true } },
      _count: { select: { tickets: true } },
    },
  });
}

interface DatosServicio {
  nombre: string;
  descripcion: string | null;
  categoriaId: string;
  activo: boolean;
}

async function validarServicio(datos: DatosServicio, salvoId?: string) {
  const otro = await db.servicioCatalogo.findFirst({ where: { nombre: datos.nombre }, select: { id: true } });
  if (otro && otro.id !== salvoId) throw new ErrorDeNegocio("Ya existe un servicio con ese nombre.");
  const categoria = await db.categoria.findUnique({ where: { id: datos.categoriaId }, select: { activa: true } });
  if (!categoria) throw new ErrorDeNegocio("La categoría elegida no existe.");
  if (datos.activo && !categoria.activa) throw new ErrorDeNegocio("La categoría elegida está inactiva: actívala primero o elige otra.");
}

export async function crearServicio(datos: DatosServicio) {
  await validarServicio(datos);
  await db.servicioCatalogo.create({ data: datos });
}

export async function actualizarServicio(id: string, datos: DatosServicio) {
  if (!(await db.servicioCatalogo.findUnique({ where: { id }, select: { id: true } }))) throw new ErrorDeNegocio("El servicio no existe.");
  await validarServicio(datos, id);
  await db.servicioCatalogo.update({ where: { id }, data: datos });
}
