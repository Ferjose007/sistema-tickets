// Atención de tickets por técnicos (HU-04, HU-07): quién puede atender y qué cambia en cada transición.
// Funciones puras: no tocan la base de datos, se prueban con Vitest.

import { transicionesPosibles, validarTransicion, type EstadoTicket, type Rol } from "./estados";
import { calcularVencimientos, extenderPorPausa, type ConfigSla } from "./sla";
import { sumarMinutosHabiles } from "./horario";

export type NivelSoporte = "N1" | "N2";

export interface TicketAtencion {
  estado: EstadoTicket;
  solicitanteId: string;
  tecnicoId: string | null;
  nivelSoporte: NivelSoporte;
  creadoEn: Date;
  venceSolucionEn: Date | null;
  enEsperaDesde: Date | null;
  minutosEnEspera: number;
  primeraRespuestaEn: Date | null;
}

/**
 * N1 y el jefe de TI atienden los tickets de primer nivel; los escalados (N2) los atienden
 * el técnico N2 y el jefe de TI. El N2 también atiende los que tenga asignados.
 */
export function puedeAtender(usuario: { id: string; rol: Rol }, t: Pick<TicketAtencion, "nivelSoporte" | "tecnicoId">): boolean {
  switch (usuario.rol) {
    case "JEFE_TI":
      return true;
    case "TECNICO_N1":
      return t.nivelSoporte === "N1";
    case "TECNICO_N2":
      return t.nivelSoporte === "N2" || t.tecnicoId === usuario.id;
    default:
      return false;
  }
}

/** Transiciones que solo hace quien atiende el ticket (las demás las decide el docente). */
export const TRANSICIONES_DE_TECNICO: EstadoTicket[] = ["ASIGNADO", "EN_PROCESO", "EN_ESPERA", "ESCALADO_N2", "RESUELTO"];

/** Estados a los que este usuario puede llevar el ticket ahora (para mostrar solo los botones válidos). */
export function transicionesDisponibles(usuario: { id: string; rol: Rol }, t: TicketAtencion): EstadoTicket[] {
  const esSolicitante = t.solicitanteId === usuario.id;
  return transicionesPosibles(t.estado).filter((a) => {
    if (TRANSICIONES_DE_TECNICO.includes(a) && !puedeAtender(usuario, t)) return false;
    // solución y motivo se piden en el formulario; aquí solo importa si el cambio está permitido
    return validarTransicion({ de: t.estado, a, rol: usuario.rol, esSolicitante, solucion: "-", motivo: "-" }).ok;
  });
}

export interface CambiosTicket {
  estado: EstadoTicket;
  tecnicoId?: string | null;
  nivelSoporte?: NivelSoporte;
  fueEscalado?: boolean;
  primeraRespuestaEn?: Date;
  enEsperaDesde?: Date | null;
  minutosEnEspera?: number;
  venceSolucionEn?: Date;
  resueltoEn?: Date | null;
  cerradoEn?: Date;
  solucion?: string;
}

/** Calcula qué campos cambian al pasar el ticket al estado `a` (la transición ya debe estar validada). */
export function cambiosPorTransicion(
  t: TicketAtencion,
  a: EstadoTicket,
  ctx: { usuarioId: string; ahora: Date; soloHorarioHabil: boolean; solucion?: string },
): CambiosTicket {
  const { usuarioId, ahora } = ctx;
  const c: CambiosTicket = { estado: a };
  const esTrabajoTecnico = TRANSICIONES_DE_TECNICO.includes(a) && a !== "ESCALADO_N2";

  // Al tomar el ticket, queda a nombre del técnico y cuenta como primera respuesta (5.2)
  if (esTrabajoTecnico && !t.tecnicoId) c.tecnicoId = usuarioId;
  if (esTrabajoTecnico && !t.primeraRespuestaEn) c.primeraRespuestaEn = ahora;

  // Salir de EN_ESPERA: el SLA se detuvo, así que el vencimiento se corre lo que duró la pausa
  if (t.estado === "EN_ESPERA" && t.enEsperaDesde) {
    const { nuevoVence, minutosPausa } = extenderPorPausa(
      t.venceSolucionEn ?? ahora,
      t.enEsperaDesde,
      ahora,
      ctx.soloHorarioHabil,
    );
    if (t.venceSolucionEn) c.venceSolucionEn = nuevoVence;
    c.minutosEnEspera = t.minutosEnEspera + minutosPausa;
    c.enEsperaDesde = null;
  }

  switch (a) {
    case "EN_ESPERA":
      c.enEsperaDesde = ahora;
      break;
    case "ESCALADO_N2":
      // Pasa a la cola de N2: queda sin técnico hasta que un N2 lo tome
      c.nivelSoporte = "N2";
      c.fueEscalado = true;
      c.tecnicoId = null;
      break;
    case "EN_PROCESO":
      if (t.estado === "ESCALADO_N2") c.tecnicoId = usuarioId;
      break;
    case "RESUELTO":
      c.resueltoEn = ahora;
      c.solucion = ctx.solucion?.trim();
      break;
    case "REABIERTO":
      c.resueltoEn = null;
      break;
    case "CERRADO":
      c.cerradoEn = ahora;
      break;
  }
  return c;
}

/** Vencimientos recalculados al reclasificar (nueva prioridad), respetando el tiempo que estuvo en pausa. */
export function vencimientosTrasReclasificar(creadoEn: Date, sla: ConfigSla, minutosEnEspera: number) {
  const v = calcularVencimientos(creadoEn, sla);
  if (minutosEnEspera <= 0) return v;
  const correr = (d: Date) =>
    sla.soloHorarioHabil ? sumarMinutosHabiles(d, minutosEnEspera) : new Date(d.getTime() + minutosEnEspera * 60_000);
  return { venceRespuestaEn: correr(v.venceRespuestaEn), venceSolucionEn: correr(v.venceSolucionEn) };
}
