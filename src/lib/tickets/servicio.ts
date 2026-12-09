import "server-only";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { almacenamiento } from "@/lib/almacenamiento";
import { calcularPrioridad } from "@/lib/negocio/prioridad";
import { calcularVencimientos } from "@/lib/negocio/sla";
import { formatearCodigo } from "@/lib/negocio/codigo";
import { esTecnico, type EstadoTicket } from "@/lib/negocio/estados";
import type { Prisma } from "@/generated/prisma/client";
import {
  limpiarNombreArchivo,
  TIPOS_PERMITIDOS,
  validarAdjuntos,
  type NuevoIncidente,
  type NuevaSolicitud,
  type TipoPermitido,
} from "./validacion";
import { avisar } from "@/lib/notificaciones";
import { puedeCalificar } from "@/lib/negocio/calificacion";
import { puedeComentar, puedeVerComentario, puedeVerTicket, type UsuarioActual } from "./permisos";

export const TICKETS_POR_PAGINA = 20;

function anioEnLima(fecha: Date): number {
  return Number(new Intl.DateTimeFormat("en", { timeZone: "America/Lima", year: "numeric" }).format(fecha));
}

export class ErrorDeNegocio extends Error {}

// ---------------------------------------------------------------- Crear (HU-02, HU-05)

/** Incidente: algo dejó de funcionar (HU-02). */
export async function crearIncidente(usuario: UsuarioActual, datos: NuevoIncidente, archivos: File[]) {
  const categoria = await db.categoria.findFirst({ where: { id: datos.categoriaId, activa: true } });
  if (!categoria) throw new ErrorDeNegocio("La categoría elegida no existe.");
  return crearTicket(usuario, { ...datos, tipo: "INCIDENTE", servicioId: null }, archivos);
}

/** Solicitud de un servicio del catálogo (HU-05). El impacto inicial es bajo; el técnico N1 lo ajusta. */
export async function crearSolicitud(usuario: UsuarioActual, datos: NuevaSolicitud, archivos: File[]) {
  const servicio = await db.servicioCatalogo.findFirst({
    where: { id: datos.servicioId, activo: true, categoria: { activa: true } },
  });
  if (!servicio) throw new ErrorDeNegocio("El servicio elegido no está disponible.");
  return crearTicket(
    usuario,
    {
      tipo: "SOLICITUD",
      titulo: servicio.nombre,
      descripcion: datos.descripcion,
      categoriaId: servicio.categoriaId,
      servicioId: servicio.id,
      aulaUbicacion: datos.aulaUbicacion,
      impacto: "BAJO",
      urgencia: datos.urgencia,
    },
    archivos,
  );
}

interface DatosTicket {
  tipo: "INCIDENTE" | "SOLICITUD";
  titulo: string;
  descripcion: string;
  categoriaId: string;
  servicioId: string | null;
  aulaUbicacion: string;
  impacto: NuevoIncidente["impacto"];
  urgencia: NuevoIncidente["urgencia"];
}

async function crearTicket(usuario: UsuarioActual, datos: DatosTicket, archivos: File[]): Promise<{ codigo: string }> {

  // 1. Validar adjuntos (tipo, tamaño y firma real del archivo)
  const leidos = await Promise.all(
    archivos.map(async (f) => ({ archivo: f, bytes: new Uint8Array(await f.arrayBuffer()) })),
  );
  const error = validarAdjuntos(
    leidos.map(({ archivo, bytes }) => ({
      nombre: archivo.name,
      tipo: archivo.type,
      tamano: archivo.size,
      cabecera: bytes.subarray(0, 16),
    })),
  );
  if (error) throw new ErrorDeNegocio(error);

  // 2. Prioridad y vencimientos del SLA
  const ahora = new Date();
  const prioridad = calcularPrioridad(datos.impacto, datos.urgencia);
  const sla = await db.sLA.findUnique({ where: { prioridad } });
  const vencimientos = sla ? calcularVencimientos(ahora, sla) : { venceRespuestaEn: null, venceSolucionEn: null };

  // 3. Guardar los archivos (si algo falla después, se borran)
  const anio = anioEnLima(ahora);
  const guardados = leidos.map(({ archivo, bytes }) => ({
    clave: `${anio}/${randomUUID()}.${TIPOS_PERMITIDOS[archivo.type as TipoPermitido]}`,
    nombre: limpiarNombreArchivo(archivo.name),
    tipo: archivo.type,
    bytes,
  }));
  await Promise.all(guardados.map((g) => almacenamiento.guardar(g.clave, g.bytes)));

  try {
    return await db.$transaction(async (tx) => {
      // Correlativo anual: se reinicia cada año (5.6)
      const { ultimo } = await tx.correlativoTicket.upsert({
        where: { anio },
        create: { anio, ultimo: 1 },
        update: { ultimo: { increment: 1 } },
      });
      const codigo = formatearCodigo(anio, ultimo);

      await tx.ticket.create({
        data: {
          codigo,
          tipo: datos.tipo,
          titulo: datos.titulo,
          descripcion: datos.descripcion,
          categoriaId: datos.categoriaId,
          servicioId: datos.servicioId,
          aulaUbicacion: datos.aulaUbicacion,
          impacto: datos.impacto,
          urgencia: datos.urgencia,
          prioridad,
          estado: "NUEVO",
          solicitanteId: usuario.id,
          ...vencimientos,
          creadoEn: ahora,
          adjuntos: {
            create: guardados.map((g) => ({
              nombreArchivo: g.nombre,
              ruta: g.clave,
              tipoMime: g.tipo,
              tamano: g.bytes.byteLength,
              subidoPorId: usuario.id,
            })),
          },
          historial: {
            create: { usuarioId: usuario.id, campo: "estado", valorNuevo: "NUEVO", detalle: "Ticket creado", creadoEn: ahora },
          },
        },
      });
      return { codigo };
    });
  } catch (e) {
    await Promise.all(guardados.map((g) => almacenamiento.eliminar(g.clave)));
    throw e;
  }
}

// ---------------------------------------------------------------- Listar (HU-03)

export async function listarMisTickets(
  usuario: UsuarioActual,
  opciones: { estado?: EstadoTicket; pagina?: number },
) {
  const pagina = Math.max(1, opciones.pagina ?? 1);
  const base: Prisma.TicketWhereInput = { solicitanteId: usuario.id };
  const where: Prisma.TicketWhereInput = opciones.estado ? { ...base, estado: opciones.estado } : base;

  const [tickets, total, porEstado] = await Promise.all([
    db.ticket.findMany({
      where,
      orderBy: { creadoEn: "desc" },
      skip: (pagina - 1) * TICKETS_POR_PAGINA,
      take: TICKETS_POR_PAGINA,
      select: {
        codigo: true,
        titulo: true,
        tipo: true,
        estado: true,
        prioridad: true,
        creadoEn: true,
        actualizadoEn: true,
        categoria: { select: { nombre: true } },
        servicio: { select: { nombre: true } },
      },
    }),
    db.ticket.count({ where }),
    db.ticket.groupBy({ by: ["estado"], where: base, _count: { _all: true } }),
  ]);

  const conteo = Object.fromEntries(porEstado.map((g) => [g.estado, g._count._all])) as Partial<Record<EstadoTicket, number>>;
  return { tickets, total, pagina, paginas: Math.max(1, Math.ceil(total / TICKETS_POR_PAGINA)), conteo };
}

// ---------------------------------------------------------------- Detalle (HU-03)

export async function obtenerDetalle(usuario: UsuarioActual, codigo: string) {
  const ticket = await db.ticket.findUnique({
    where: { codigo },
    include: {
      categoria: { select: { nombre: true } },
      servicio: { select: { nombre: true } },
      solicitante: { select: { nombre: true, nivel: true } },
      tecnico: { select: { nombre: true } },
      problema: { select: { id: true, titulo: true } },
      adjuntos: { orderBy: { creadoEn: "asc" }, select: { id: true, nombreArchivo: true, tipoMime: true, tamano: true } },
      comentarios: {
        orderBy: { creadoEn: "asc" },
        include: { autor: { select: { nombre: true, rol: true } } },
      },
      historial: {
        orderBy: { creadoEn: "asc" },
        include: { usuario: { select: { nombre: true } } },
      },
    },
  });
  // Si no puede verlo, se responde igual que si no existiera (no se revela que existe)
  if (!ticket || !puedeVerTicket(usuario, ticket)) return null;

  return {
    ...ticket,
    comentarios: ticket.comentarios.filter((c) => puedeVerComentario(usuario, c)),
    puedeComentar: puedeComentar(usuario, ticket),
  };
}

// ---------------------------------------------------------------- Comentar

export async function agregarComentario(
  usuario: UsuarioActual,
  codigo: string,
  texto: string,
  esInterno = false,
) {
  const ticket = await db.ticket.findUnique({
    where: { codigo },
    select: { id: true, solicitanteId: true, estado: true, primeraRespuestaEn: true },
  });
  if (!ticket || !puedeVerTicket(usuario, ticket)) throw new ErrorDeNegocio("El ticket no existe.");
  if (!puedeComentar(usuario, ticket)) throw new ErrorDeNegocio("Este ticket ya no admite comentarios.");

  const tecnico = esTecnico(usuario.rol);
  const ahora = new Date();
  await db.$transaction([
    db.comentario.create({
      data: { ticketId: ticket.id, autorId: usuario.id, texto, esInterno: tecnico && esInterno, creadoEn: ahora },
    }),
    // El primer comentario público de un técnico cuenta como primera respuesta (5.2)
    ...(tecnico && !esInterno && !ticket.primeraRespuestaEn
      ? [db.ticket.update({ where: { id: ticket.id }, data: { primeraRespuestaEn: ahora } })]
      : [db.ticket.update({ where: { id: ticket.id }, data: { actualizadoEn: ahora } })]),
  ]);

  // Los comentarios internos no generan avisos
  if (!(tecnico && esInterno)) {
    const autor = await db.usuario.findUnique({ where: { id: usuario.id }, select: { nombre: true } });
    await avisar(
      { tipo: "COMENTARIO", autor: autor?.nombre ?? "Alguien", texto, autorEsSolicitante: usuario.id === ticket.solicitanteId },
      ticket.id,
      usuario.id,
    );
  }
}

// ---------------------------------------------------------------- Adjuntos

export async function obtenerAdjunto(usuario: UsuarioActual, id: string) {
  const adjunto = await db.adjunto.findUnique({
    where: { id },
    include: { ticket: { select: { solicitanteId: true } } },
  });
  if (!adjunto || !puedeVerTicket(usuario, adjunto.ticket)) return null;
  return { ...adjunto, datos: await almacenamiento.leer(adjunto.ruta) };
}

export function categoriasActivas() {
  return db.categoria.findMany({ where: { activa: true }, orderBy: { nombre: "asc" }, select: { id: true, nombre: true, descripcion: true } });
}

export function serviciosDelCatalogo() {
  return db.servicioCatalogo.findMany({
    where: { activo: true, categoria: { activa: true } },
    orderBy: { nombre: "asc" },
    select: { id: true, nombre: true, descripcion: true, categoria: { select: { nombre: true } } },
  });
}

export function servicioActivo(id: string) {
  return db.servicioCatalogo.findFirst({
    where: { id, activo: true, categoria: { activa: true } },
    select: { id: true, nombre: true, descripcion: true, categoria: { select: { nombre: true } } },
  });
}

// ---------------------------------------------------------------- Calificar (HU-11)

/** El docente califica su ticket cerrado, de 1 a 5, una sola vez (lo garantiza el filtro calificacion: null). */
export async function calificarTicket(usuario: UsuarioActual, codigo: string, nota: number, comentario: string | null) {
  const ticket = await db.ticket.findUnique({ where: { codigo }, select: { id: true, estado: true, solicitanteId: true, calificacion: true } });
  if (!ticket || !puedeVerTicket(usuario, ticket)) throw new ErrorDeNegocio("El ticket no existe.");
  if (!puedeCalificar(usuario, ticket)) throw new ErrorDeNegocio(ticket.calificacion !== null ? "Este ticket ya fue calificado." : "Solo puedes calificar tus tickets cerrados.");
  await db.$transaction(async (tx) => {
    const r = await tx.ticket.updateMany({
      where: { id: ticket.id, estado: "CERRADO", solicitanteId: usuario.id, calificacion: null },
      data: { calificacion: nota, comentarioCalificacion: comentario },
    });
    if (r.count === 0) throw new ErrorDeNegocio("Este ticket ya fue calificado.");
    await tx.historialTicket.create({
      data: { ticketId: ticket.id, usuarioId: usuario.id, campo: "calificacion", valorAnterior: null, valorNuevo: String(nota) },
    });
  });
}
