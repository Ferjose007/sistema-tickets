import "server-only";
import { db } from "@/lib/db";
import { puedeVincular, validarProblema, type EstadoProblema } from "@/lib/negocio/problemas";
import { ErrorDeNegocio } from "@/lib/tickets/servicio";

// Gestión de problemas (HU-12). Solo la usa el jefe de TI (se verifica en las páginas y acciones).

const ABIERTOS: EstadoProblema[] = ["ABIERTO", "EN_ANALISIS"];

export function listarProblemas(soloAbiertos: boolean) {
  return db.problema.findMany({
    where: soloAbiertos ? { estado: { in: ABIERTOS } } : {},
    orderBy: [{ creadoEn: "desc" }],
    select: {
      id: true, titulo: true, estado: true, causaRaiz: true, creadoEn: true,
      _count: { select: { tickets: true } },
      tickets: { where: { estado: { notIn: ["RESUELTO", "CERRADO", "CANCELADO"] } }, select: { id: true } },
    },
  });
}

/** Categorías con 3 o más incidentes sin problema en los últimos 30 días: candidatas a investigar. */
export async function incidentesRepetidos() {
  const desde = new Date(Date.now() - 30 * 86_400_000);
  const grupos = await db.ticket.groupBy({
    by: ["categoriaId"],
    where: { tipo: "INCIDENTE", problemaId: null, creadoEn: { gte: desde } },
    _count: { _all: true },
  });
  const frecuentes = grupos.filter((g) => g._count._all >= 3).sort((a, b) => b._count._all - a._count._all);
  const categorias = await db.categoria.findMany({ where: { id: { in: frecuentes.map((g) => g.categoriaId) } }, select: { id: true, nombre: true } });
  const nombre = new Map(categorias.map((c) => [c.id, c.nombre]));
  return frecuentes.map((g) => ({ categoriaId: g.categoriaId, categoria: nombre.get(g.categoriaId) ?? "", cantidad: g._count._all }));
}

export function obtenerProblema(id: string) {
  return db.problema.findUnique({
    where: { id },
    include: {
      creadoPor: { select: { nombre: true } },
      tickets: {
        orderBy: { creadoEn: "desc" },
        select: { id: true, codigo: true, titulo: true, estado: true, prioridad: true, creadoEn: true, aulaUbicacion: true, categoria: { select: { nombre: true } } },
      },
    },
  });
}

/** Incidentes sin problema, de las categorías ya vinculadas, para sugerirlos al vincular. */
export async function candidatosParaVincular(problemaId: string) {
  const categorias = await db.ticket.findMany({ where: { problemaId }, distinct: ["categoriaId"], select: { categoriaId: true } });
  if (categorias.length === 0) return [];
  return db.ticket.findMany({
    where: { tipo: "INCIDENTE", problemaId: null, categoriaId: { in: categorias.map((c) => c.categoriaId) } },
    orderBy: { creadoEn: "desc" },
    take: 8,
    select: { codigo: true, titulo: true, creadoEn: true, aulaUbicacion: true },
  });
}

/** Crea el problema y vincula los incidentes. Si algún código no sirve, no crea nada y dice cuáles fallan. */
export async function crearProblema(creadoPorId: string, datos: { titulo: string; descripcion: string }, codigos: string[]) {
  const unicos = [...new Set(codigos.map((c) => c.trim().toUpperCase()).filter(Boolean))];
  const tickets = await db.ticket.findMany({ where: { codigo: { in: unicos } }, select: { id: true, codigo: true, tipo: true, problemaId: true } });
  const porCodigo = new Map(tickets.map((t) => [t.codigo, t]));
  const errores = unicos.flatMap((c) => {
    const t = porCodigo.get(c);
    const error = !t ? "no existe" : puedeVincular(t, "")?.replace(/.$/, "").toLowerCase();
    return error ? [`${c}: ${error}`] : [];
  });
  if (errores.length) throw new ErrorDeNegocio(`No se creó el problema. Revisa los incidentes: ${errores.join("; ")}.`);
  return db.$transaction(async (tx) => {
    const p = await tx.problema.create({ data: { ...datos, creadoPorId } });
    if (tickets.length) await tx.ticket.updateMany({ where: { id: { in: tickets.map((t) => t.id) }, problemaId: null }, data: { problemaId: p.id } });
    return p.id;
  });
}

export async function actualizarProblema(id: string, datos: { estado: EstadoProblema; causaRaiz: string | null }) {
  const error = validarProblema(datos.estado, datos.causaRaiz);
  if (error) throw new ErrorDeNegocio(error);
  const r = await db.problema.updateMany({ where: { id }, data: datos });
  if (r.count === 0) throw new ErrorDeNegocio("El problema no existe.");
}

export async function vincularTicket(problemaId: string, codigo: string) {
  const ticket = await db.ticket.findUnique({ where: { codigo: codigo.trim().toUpperCase() }, select: { id: true, tipo: true, problemaId: true } });
  if (!ticket) throw new ErrorDeNegocio(`No existe el ticket ${codigo.trim().toUpperCase()}.`);
  const error = puedeVincular(ticket, problemaId);
  if (error) throw new ErrorDeNegocio(error);
  // updateMany con problemaId: null evita pisar un vínculo hecho al mismo tiempo
  const r = await db.ticket.updateMany({ where: { id: ticket.id, problemaId: null }, data: { problemaId } });
  if (r.count === 0) throw new ErrorDeNegocio("El ticket ya está vinculado a otro problema.");
}

export async function desvincularTicket(problemaId: string, ticketId: string) {
  await db.ticket.updateMany({ where: { id: ticketId, problemaId }, data: { problemaId: null } });
}
