// Avisos por cambios en un ticket (HU-06): a quién se avisa y qué dice el mensaje.
// Funciones puras: se prueban con Vitest.

export type EventoAviso =
  | { tipo: "ASIGNADO"; tecnico: string }
  | { tipo: "RESUELTO"; solucion: string }
  | { tipo: "CERRADO" }
  | { tipo: "REABIERTO" }
  | { tipo: "ESCALADO" }
  | { tipo: "COMENTARIO"; autor: string; texto: string; autorEsSolicitante: boolean };

export interface TicketAviso {
  codigo: string;
  titulo: string;
  solicitanteId: string;
  tecnicoId: string | null;
}

export interface Destinatario {
  usuarioId: string;
  /** Además del aviso en el sistema, se envía un correo */
  correo: boolean;
}

/**
 * Al docente se le avisa por correo y en el sistema cuando le asignan el ticket, cuando se resuelve,
 * cuando se cierra y cuando un técnico le comenta. A los técnicos se les avisa solo en el sistema.
 * Quien hizo el cambio nunca recibe su propio aviso.
 */
export function destinatariosAviso(
  evento: EventoAviso,
  ticket: TicketAviso,
  actorId: string,
  tecnicosN2: string[] = [],
): Destinatario[] {
  const docente = (correo = true): Destinatario => ({ usuarioId: ticket.solicitanteId, correo });
  const tecnico = (): Destinatario[] => (ticket.tecnicoId ? [{ usuarioId: ticket.tecnicoId, correo: false }] : []);

  let lista: Destinatario[];
  switch (evento.tipo) {
    case "ASIGNADO":
    case "RESUELTO":
      lista = [docente()];
      break;
    case "CERRADO":
      lista = [docente(), ...tecnico()];
      break;
    case "REABIERTO":
      lista = tecnico();
      break;
    case "ESCALADO":
      lista = tecnicosN2.map((id) => ({ usuarioId: id, correo: false }));
      break;
    case "COMENTARIO":
      lista = evento.autorEsSolicitante ? tecnico() : [docente()];
      break;
  }
  const vistos = new Set<string>();
  return lista.filter((d) => d.usuarioId !== actorId && !vistos.has(d.usuarioId) && vistos.add(d.usuarioId));
}

function recortar(texto: string, max = 300) {
  const t = texto.trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

export interface MensajeAviso {
  /** Una línea, para la lista de notificaciones */
  resumen: string;
  asunto: string;
  /** Cuerpo del correo en texto plano (sin el enlace) */
  cuerpo: string;
}

export function mensajeAviso(evento: EventoAviso, t: TicketAviso): MensajeAviso {
  const ref = `${t.codigo} «${t.titulo}»`;
  switch (evento.tipo) {
    case "ASIGNADO":
      return {
        resumen: `${evento.tecnico} está atendiendo tu ticket ${t.codigo}.`,
        asunto: `[${t.codigo}] Tu ticket ya tiene técnico asignado`,
        cuerpo: `${evento.tecnico} de la Mesa de Servicio TI tomó tu ticket ${ref} y lo está atendiendo.`,
      };
    case "RESUELTO":
      return {
        resumen: `Tu ticket ${t.codigo} fue resuelto. Confirma si quedó solucionado.`,
        asunto: `[${t.codigo}] Tu ticket fue resuelto`,
        cuerpo: `Tu ticket ${ref} fue marcado como resuelto.\n\nSolución aplicada:\n${recortar(evento.solucion, 1000)}\n\nEntra al sistema para confirmar que quedó solucionado o reabrirlo si sigue fallando.`,
      };
    case "CERRADO":
      return {
        resumen: `El ticket ${t.codigo} se cerró.`,
        asunto: `[${t.codigo}] Tu ticket se cerró`,
        cuerpo: `El ticket ${ref} quedó cerrado. Si aún no lo hiciste, entra al ticket y califica la atención de 1 a 5: nos ayuda a mejorar.`,
      };
    case "REABIERTO":
      return {
        resumen: `El docente reabrió el ticket ${t.codigo}: el problema sigue.`,
        asunto: `[${t.codigo}] Ticket reabierto`,
        cuerpo: `El docente indicó que el problema del ticket ${ref} sigue sin resolverse.`,
      };
    case "ESCALADO":
      return {
        resumen: `El ticket ${t.codigo} fue escalado a N2.`,
        asunto: `[${t.codigo}] Ticket escalado a N2`,
        cuerpo: `El ticket ${ref} fue escalado a soporte N2 y está esperando que alguien lo tome.`,
      };
    case "COMENTARIO":
      return {
        resumen: `${evento.autor} comentó en ${t.codigo}: «${recortar(evento.texto, 80)}»`,
        asunto: `[${t.codigo}] Nuevo comentario de ${evento.autor}`,
        cuerpo: `${evento.autor} escribió en el ticket ${ref}:\n\n${recortar(evento.texto, 1500)}`,
      };
  }
}
