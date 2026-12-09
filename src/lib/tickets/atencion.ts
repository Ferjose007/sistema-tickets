import "server-only";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { ESTADOS_FINALES, esTecnico, validarTransicion, type EstadoTicket } from "@/lib/negocio/estados";
import { calcularPrioridad, type Impacto, type Urgencia } from "@/lib/negocio/prioridad";
import { resumenSla } from "@/lib/negocio/sla";
import {
  cambiosPorTransicion,
  puedeAtender,
  TRANSICIONES_DE_TECNICO,
  vencimientosTrasReclasificar,
} from "@/lib/negocio/atencion";
import { ErrorDeNegocio } from "./servicio";
import { avisar } from "@/lib/notificaciones";
import type { UsuarioActual } from "./permisos";

export const TICKETS_POR_PAGINA_BANDEJA = 25;

async function configSla() {
  const slas = await db.sLA.findMany();
  return new Map(slas.map((s) => [s.prioridad, s]));
}

// ---------------------------------------------------------------- Bandeja (HU-04)

export interface FiltrosBandeja {
  /** "abiertos" (por defecto), "todos" o un estado */
  vista?: string;
  categoriaId?: string;
  /** "" (todos), "mios", "sin" (sin asignar) o el id de un técnico */
  asignado?: string;
  q?: string;
  pagina?: number;
}

/** El N2 solo ve los tickets escalados o asignados a él; N1 y jefe ven todos. */
function alcance(usuario: UsuarioActual): Prisma.TicketWhereInput {
  return usuario.rol === "TECNICO_N2" ? { OR: [{ nivelSoporte: "N2" }, { tecnicoId: usuario.id }] } : {};
}

export async function listarBandeja(usuario: UsuarioActual, f: FiltrosBandeja) {
  const pagina = Math.max(1, f.pagina ?? 1);
  const filtros: Prisma.TicketWhereInput[] = [alcance(usuario)];

  if (!f.vista || f.vista === "abiertos") filtros.push({ estado: { notIn: ESTADOS_FINALES } });
  else if (f.vista !== "todos") filtros.push({ estado: f.vista as EstadoTicket });
  if (f.categoriaId) filtros.push({ categoriaId: f.categoriaId });
  if (f.asignado === "mios") filtros.push({ tecnicoId: usuario.id });
  else if (f.asignado === "sin") filtros.push({ tecnicoId: null });
  else if (f.asignado) filtros.push({ tecnicoId: f.asignado });
  const q = f.q?.trim();
  if (q) filtros.push({ OR: [{ codigo: { contains: q.toUpperCase() } }, { titulo: { contains: q } }] });

  const where: Prisma.TicketWhereInput = { AND: filtros };
  const [tickets, total, slas] = await Promise.all([
    db.ticket.findMany({
      where,
      // Prioridad primero (P1 → P4) y luego el vencimiento más próximo (HU-04)
      orderBy: [{ prioridad: "asc" }, { venceSolucionEn: { sort: "asc", nulls: "last" } }, { creadoEn: "asc" }],
      skip: (pagina - 1) * TICKETS_POR_PAGINA_BANDEJA,
      take: TICKETS_POR_PAGINA_BANDEJA,
      select: {
        id: true,
        codigo: true,
        titulo: true,
        tipo: true,
        estado: true,
        prioridad: true,
        nivelSoporte: true,
        tecnicoId: true,
        aulaUbicacion: true,
        creadoEn: true,
        venceRespuestaEn: true,
        venceSolucionEn: true,
        primeraRespuestaEn: true,
        resueltoEn: true,
        enEsperaDesde: true,
        categoria: { select: { nombre: true } },
        solicitante: { select: { nombre: true } },
        tecnico: { select: { nombre: true } },
      },
    }),
    db.ticket.count({ where }),
    configSla(),
  ]);

  const ahora = new Date();
  return {
    total,
    pagina,
    paginas: Math.max(1, Math.ceil(total / TICKETS_POR_PAGINA_BANDEJA)),
    tickets: tickets.map((t) => {
      const semaforo = resumenSla(t, ahora, slas.get(t.prioridad)?.soloHorarioHabil ?? true).solucion;
      return { ...t, semaforo, puedoAsignarme: !t.tecnicoId && puedeAtender(usuario, t) && !ESTADOS_FINALES.includes(t.estado) };
    }),
  };
}

export function tecnicosActivos() {
  return db.usuario.findMany({
    where: { activo: true, rol: { in: ["TECNICO_N1", "TECNICO_N2", "JEFE_TI"] } },
    orderBy: { nombre: "asc" },
    select: { id: true, nombre: true, rol: true },
  });
}

// ---------------------------------------------------------------- Acciones del técnico

async function buscarTicket(codigo: string) {
  const t = await db.ticket.findUnique({ where: { codigo } });
  if (!t) throw new ErrorDeNegocio("El ticket no existe.");
  return t;
}

/** El técnico toma el ticket. Si es nuevo, pasa a ASIGNADO. */
export async function asignarme(usuario: UsuarioActual, codigo: string) {
  if (!esTecnico(usuario.rol)) throw new ErrorDeNegocio("Solo los técnicos pueden asignarse tickets.");
  const t = await buscarTicket(codigo);
  if (!puedeAtender(usuario, t)) throw new ErrorDeNegocio("Este ticket le corresponde a otro nivel de soporte.");
  if (ESTADOS_FINALES.includes(t.estado)) throw new ErrorDeNegocio("El ticket ya está cerrado.");
  if (t.tecnicoId === usuario.id) return;
  if (t.tecnicoId) throw new ErrorDeNegocio("Otro técnico ya tomó este ticket.");

  if (t.estado === "NUEVO") {
    await cambiarEstado(usuario, codigo, "ASIGNADO", {});
    return;
  }
  const ahora = new Date();
  // Solo actualiza si sigue sin técnico (evita que dos técnicos lo tomen a la vez)
  const r = await db.ticket.updateMany({
    where: { id: t.id, tecnicoId: null },
    data: { tecnicoId: usuario.id, primeraRespuestaEn: t.primeraRespuestaEn ?? ahora },
  });
  if (r.count === 0) throw new ErrorDeNegocio("Otro técnico ya tomó este ticket.");
  await db.historialTicket.create({
    data: { ticketId: t.id, usuarioId: usuario.id, campo: "tecnico", valorNuevo: usuario.id, detalle: "Se asignó el ticket", creadoEn: ahora },
  });
  await avisar({ tipo: "ASIGNADO", tecnico: await nombreDe(usuario.id) }, t.id, usuario.id);
}

async function nombreDe(id: string) {
  return (await db.usuario.findUnique({ where: { id }, select: { nombre: true } }))?.nombre ?? "Un técnico";
}

export async function cambiarEstado(
  usuario: UsuarioActual,
  codigo: string,
  a: EstadoTicket,
  extra: { solucion?: string; motivo?: string },
) {
  const t = await buscarTicket(codigo);
  const esSolicitante = t.solicitanteId === usuario.id;

  if (TRANSICIONES_DE_TECNICO.includes(a) && !puedeAtender(usuario, t)) {
    throw new ErrorDeNegocio("No atiendes este ticket.");
  }
  if (!esSolicitante && !esTecnico(usuario.rol)) throw new ErrorDeNegocio("El ticket no existe.");

  const v = validarTransicion({ de: t.estado, a, rol: usuario.rol, esSolicitante, ...extra });
  if (!v.ok) throw new ErrorDeNegocio(v.error);

  const ahora = new Date();
  const sla = await db.sLA.findUnique({ where: { prioridad: t.prioridad } });
  const cambios = cambiosPorTransicion(t, a, {
    usuarioId: usuario.id,
    ahora,
    soloHorarioHabil: sla?.soloHorarioHabil ?? true,
    solucion: extra.solucion,
  });

  const detalle =
    a === "ESCALADO_N2" ? `Motivo: ${extra.motivo?.trim()}` : a === "RESUELTO" ? "Solución registrada" : null;

  // updateMany con el estado anterior: si otro usuario lo cambió antes, no se pisa
  await db.$transaction(async (tx) => {
    const r = await tx.ticket.updateMany({ where: { id: t.id, estado: t.estado }, data: cambios });
    if (r.count === 0) throw new ErrorDeNegocio("El ticket cambió mientras lo editabas. Recarga la página.");
    await tx.historialTicket.create({
      data: { ticketId: t.id, usuarioId: usuario.id, campo: "estado", valorAnterior: t.estado, valorNuevo: a, detalle, creadoEn: ahora },
    });
  });

  // Avisos (HU-06): al docente cuando le asignan técnico, se resuelve o se cierra; a técnicos en el resto
  if (cambios.tecnicoId && cambios.tecnicoId !== t.tecnicoId) {
    await avisar({ tipo: "ASIGNADO", tecnico: await nombreDe(cambios.tecnicoId) }, t.id, usuario.id);
  }
  if (a === "RESUELTO") await avisar({ tipo: "RESUELTO", solucion: cambios.solucion ?? "" }, t.id, usuario.id);
  if (a === "CERRADO") await avisar({ tipo: "CERRADO" }, t.id, usuario.id);
  if (a === "REABIERTO") await avisar({ tipo: "REABIERTO" }, t.id, usuario.id);
  if (a === "ESCALADO_N2") await avisar({ tipo: "ESCALADO" }, t.id, usuario.id);
}

/** El técnico confirma o ajusta impacto y urgencia; la prioridad se recalcula con la matriz (5.1). */
export async function reclasificar(usuario: UsuarioActual, codigo: string, impacto: Impacto, urgencia: Urgencia) {
  const t = await buscarTicket(codigo);
  if (!puedeAtender(usuario, t)) throw new ErrorDeNegocio("No atiendes este ticket.");
  if (ESTADOS_FINALES.includes(t.estado)) throw new ErrorDeNegocio("El ticket ya está cerrado.");
  if (t.impacto === impacto && t.urgencia === urgencia) return;

  const prioridad = calcularPrioridad(impacto, urgencia);
  const ahora = new Date();
  const data: Prisma.TicketUpdateInput = { impacto, urgencia, prioridad };
  if (prioridad !== t.prioridad) {
    const sla = await db.sLA.findUnique({ where: { prioridad } });
    if (sla) Object.assign(data, vencimientosTrasReclasificar(t.creadoEn, sla, t.minutosEnEspera));
  }

  const historial = (campo: string, antes: string, despues: string) =>
    antes === despues
      ? []
      : [{ ticketId: t.id, usuarioId: usuario.id, campo, valorAnterior: antes, valorNuevo: despues, creadoEn: ahora }];

  await db.$transaction([
    db.ticket.update({ where: { id: t.id }, data }),
    db.historialTicket.createMany({
      data: [
        ...historial("impacto", t.impacto, impacto),
        ...historial("urgencia", t.urgencia, urgencia),
        ...historial("prioridad", t.prioridad, prioridad),
      ],
    }),
  ]);
}

// ---------------------------------------------------------------- Alertas de SLA (HU-08)

/** Tickets en curso del alcance del usuario con algún plazo vencido o por vencer (≥ 75 %). */
export async function alertasSla(usuario: UsuarioActual) {
  const [tickets, slas] = await Promise.all([
    db.ticket.findMany({
      where: { AND: [alcance(usuario), { estado: { notIn: [...ESTADOS_FINALES, "RESUELTO"] } }] },
      select: {
        estado: true, prioridad: true, creadoEn: true, venceRespuestaEn: true, venceSolucionEn: true,
        primeraRespuestaEn: true, resueltoEn: true, enEsperaDesde: true,
      },
    }),
    configSla(),
  ]);
  const ahora = new Date();
  let vencidos = 0;
  let porVencer = 0;
  for (const t of tickets) {
    const r = resumenSla(t, ahora, slas.get(t.prioridad)?.soloHorarioHabil ?? true);
    if (r.respuesta === "ROJO" || r.solucion === "ROJO") vencidos++;
    else if (r.respuesta === "AMARILLO" || r.solucion === "AMARILLO") porVencer++;
  }
  return { vencidos, porVencer };
}
