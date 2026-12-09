import "server-only";
import { after } from "next/server";
import { db } from "@/lib/db";
import { armarCorreo, enviarCorreo } from "@/lib/correo";
import { destinatariosAviso, mensajeAviso, type EventoAviso } from "@/lib/negocio/avisos";

function urlTicket(codigo: string) {
  const base = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return `${base}/tickets/${codigo}`;
}

/** Corre la tarea después de responder (no hace esperar al usuario); fuera de un request, la corre directo. */
function despues(tarea: () => Promise<void>) {
  const segura = () => tarea().catch((e) => console.error("[avisos] No se pudo enviar el correo:", e));
  try {
    after(segura);
  } catch {
    void segura();
  }
}

/**
 * Registra los avisos de un evento del ticket (HU-06): una notificación en el sistema para cada
 * destinatario y, si corresponde, un correo. Un fallo al avisar nunca deshace el cambio del ticket.
 */
export async function avisar(evento: EventoAviso, ticketId: string, actorId: string) {
  try {
    const ticket = await db.ticket.findUnique({
      where: { id: ticketId },
      select: { id: true, codigo: true, titulo: true, solicitanteId: true, tecnicoId: true },
    });
    if (!ticket) return;

    const n2 =
      evento.tipo === "ESCALADO"
        ? (await db.usuario.findMany({ where: { rol: "TECNICO_N2", activo: true }, select: { id: true } })).map((u) => u.id)
        : [];
    const destinatarios = destinatariosAviso(evento, ticket, actorId, n2);
    if (destinatarios.length === 0) return;

    const mensaje = mensajeAviso(evento, ticket);
    await db.notificacion.createMany({
      data: destinatarios.map((d) => ({ usuarioId: d.usuarioId, ticketId: ticket.id, mensaje: mensaje.resumen })),
    });

    const conCorreo = destinatarios.filter((d) => d.correo).map((d) => d.usuarioId);
    if (conCorreo.length === 0) return;
    const usuarios = await db.usuario.findMany({
      where: { id: { in: conCorreo }, activo: true },
      select: { email: true },
    });
    despues(async () => {
      for (const u of usuarios) {
        await enviarCorreo(armarCorreo(u.email, mensaje.asunto, mensaje.cuerpo, urlTicket(ticket.codigo)));
      }
    });
  } catch (e) {
    console.error("[avisos] No se pudo registrar el aviso:", e);
  }
}

// ---------------------------------------------------------------- Lectura

export async function contarNoLeidas(usuarioId: string) {
  return db.notificacion.count({ where: { usuarioId, leida: false } });
}

export async function listarNotificaciones(usuarioId: string, pagina = 1, porPagina = 30) {
  const [items, total] = await Promise.all([
    db.notificacion.findMany({
      where: { usuarioId },
      orderBy: { creadoEn: "desc" },
      skip: (pagina - 1) * porPagina,
      take: porPagina,
      select: { id: true, mensaje: true, leida: true, creadoEn: true, ticket: { select: { codigo: true } } },
    }),
    db.notificacion.count({ where: { usuarioId } }),
  ]);
  return { items, total, paginas: Math.max(1, Math.ceil(total / porPagina)) };
}

/** Marca como leída y devuelve a dónde ir. Solo el dueño de la notificación puede marcarla. */
export async function abrirNotificacion(usuarioId: string, id: string) {
  const n = await db.notificacion.findFirst({
    where: { id, usuarioId },
    select: { id: true, ticket: { select: { codigo: true } } },
  });
  if (!n) return null;
  await db.notificacion.update({ where: { id: n.id }, data: { leida: true } });
  return n.ticket ? `/tickets/${n.ticket.codigo}` : "/notificaciones";
}

export async function marcarTodasLeidas(usuarioId: string) {
  await db.notificacion.updateMany({ where: { usuarioId, leida: false }, data: { leida: true } });
}
