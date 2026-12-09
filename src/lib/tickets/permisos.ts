// Quién puede ver y comentar un ticket (sección 3). Sin dependencias del servidor.

import { esTecnico, ESTADOS_FINALES, type EstadoTicket, type Rol } from "@/lib/negocio/estados";

export interface UsuarioActual {
  id: string;
  rol: Rol;
}

/** El docente solo ve sus propios tickets; los técnicos y el jefe de TI ven todos. */
export function puedeVerTicket(usuario: UsuarioActual, ticket: { solicitanteId: string }): boolean {
  return esTecnico(usuario.rol) || ticket.solicitanteId === usuario.id;
}

export function puedeComentar(
  usuario: UsuarioActual,
  ticket: { solicitanteId: string; estado: EstadoTicket },
): boolean {
  return puedeVerTicket(usuario, ticket) && !ESTADOS_FINALES.includes(ticket.estado);
}

/** Los comentarios internos solo los ven los técnicos. */
export function puedeVerComentario(usuario: UsuarioActual, comentario: { esInterno: boolean }): boolean {
  return !comentario.esInterno || esTecnico(usuario.rol);
}
