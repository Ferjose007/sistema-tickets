// SLA por prioridad (sección 5.2)

import type { Prioridad } from "./prioridad";
import {
  MINUTOS_DIA_ESCOLAR,
  minutosHabilesEntre,
  siguienteMomentoHabil,
  sumarMinutosHabiles,
} from "./horario";

export interface ConfigSla {
  prioridad: Prioridad;
  minutosRespuesta: number;
  minutosSolucion: number;
  /**
   * true  → el reloj cuenta solo minutos dentro del horario escolar (P3, P4).
   * false → el reloj corre en tiempo real desde que empieza el horario escolar (P1, P2).
   */
  soloHorarioHabil: boolean;
}

/** Valores iniciales de la sección 5.2 (editables luego por el JEFE_TI). */
export const SLA_INICIALES: ConfigSla[] = [
  { prioridad: "P1", minutosRespuesta: 15, minutosSolucion: 4 * 60, soloHorarioHabil: false },
  { prioridad: "P2", minutosRespuesta: 30, minutosSolucion: 8 * 60, soloHorarioHabil: false },
  { prioridad: "P3", minutosRespuesta: 2 * 60, minutosSolucion: 2 * MINUTOS_DIA_ESCOLAR, soloHorarioHabil: true },
  { prioridad: "P4", minutosRespuesta: MINUTOS_DIA_ESCOLAR, minutosSolucion: 5 * MINUTOS_DIA_ESCOLAR, soloHorarioHabil: true },
];

function sumar(inicio: Date, minutos: number, soloHabil: boolean): Date {
  if (soloHabil) return sumarMinutosHabiles(inicio, minutos);
  return new Date(siguienteMomentoHabil(inicio).getTime() + minutos * 60_000);
}

export function calcularVencimientos(creadoEn: Date, sla: ConfigSla) {
  return {
    venceRespuestaEn: sumar(creadoEn, sla.minutosRespuesta, sla.soloHorarioHabil),
    venceSolucionEn: sumar(creadoEn, sla.minutosSolucion, sla.soloHorarioHabil),
  };
}

/** Al salir de EN_ESPERA, el vencimiento se corre lo que duró la pausa (el reloj se detiene). */
export function extenderPorPausa(
  vence: Date,
  inicioPausa: Date,
  finPausa: Date,
  soloHabil: boolean,
): { nuevoVence: Date; minutosPausa: number } {
  const minutosPausa = soloHabil
    ? minutosHabilesEntre(inicioPausa, finPausa)
    : Math.max(0, Math.round((finPausa.getTime() - inicioPausa.getTime()) / 60_000));
  return {
    nuevoVence: soloHabil
      ? sumarMinutosHabiles(vence, minutosPausa)
      : new Date(vence.getTime() + minutosPausa * 60_000),
    minutosPausa,
  };
}

export type SemaforoSla = "VERDE" | "AMARILLO" | "ROJO";

/** Verde hasta el 75 % del plazo, amarillo desde el 75 % y rojo al vencer. */
export function semaforoSla(inicio: Date, vence: Date, ahora: Date, soloHabil: boolean): SemaforoSla {
  if (ahora.getTime() >= vence.getTime()) return "ROJO";
  const total = soloHabil
    ? minutosHabilesEntre(inicio, vence)
    : (vence.getTime() - inicio.getTime()) / 60_000;
  const usado = soloHabil
    ? minutosHabilesEntre(inicio, ahora)
    : (ahora.getTime() - inicio.getTime()) / 60_000;
  if (total <= 0) return "ROJO";
  return usado / total >= 0.75 ? "AMARILLO" : "VERDE";
}

// ---------------------------------------------------------------- Resumen para mostrar (HU-08)

export type EstadoPlazo = SemaforoSla | "CUMPLIDO" | "INCUMPLIDO" | "PAUSA" | "SIN_PLAZO";

export interface TicketSla {
  estado: string;
  creadoEn: Date;
  venceRespuestaEn: Date | null;
  venceSolucionEn: Date | null;
  primeraRespuestaEn: Date | null;
  resueltoEn: Date | null;
  enEsperaDesde: Date | null;
}

/**
 * Estado de los dos plazos del SLA: primera respuesta y solución.
 * Un plazo ya alcanzado queda CUMPLIDO o INCUMPLIDO; uno en curso muestra el semáforo
 * (o PAUSA si el ticket está EN_ESPERA). Un ticket cancelado no tiene plazos.
 */
export function resumenSla(t: TicketSla, ahora: Date, soloHabil: boolean): { respuesta: EstadoPlazo; solucion: EstadoPlazo } {
  const cancelado = t.estado === "CANCELADO";
  const plazo = (vence: Date | null, logradoEn: Date | null, pausado: boolean): EstadoPlazo => {
    if (!vence || (cancelado && !logradoEn)) return "SIN_PLAZO";
    if (logradoEn) return logradoEn.getTime() <= vence.getTime() ? "CUMPLIDO" : "INCUMPLIDO";
    if (pausado) return "PAUSA";
    return semaforoSla(t.creadoEn, vence, ahora, soloHabil);
  };
  return {
    respuesta: plazo(t.venceRespuestaEn, t.primeraRespuestaEn, false),
    solucion: plazo(t.venceSolucionEn, t.resueltoEn, !!t.enEsperaDesde),
  };
}

// ---------------------------------------------------------------- Cierre automático (5.3)

/** Días escolares sin respuesta del docente tras resolver, para cerrar el ticket solo. */
export const DIAS_CIERRE_AUTOMATICO = 3;

export function debeCerrarseSolo(resueltoEn: Date, ahora: Date): boolean {
  return minutosHabilesEntre(resueltoEn, ahora) >= DIAS_CIERRE_AUTOMATICO * MINUTOS_DIA_ESCOLAR;
}
