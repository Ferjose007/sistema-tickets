// Duraciones de SLA expresadas en minutos, horas o días escolares (1 día escolar = 430 min).

import { MINUTOS_DIA_ESCOLAR } from "./horario";

export type Unidad = "MIN" | "H" | "DIA";

export const MINUTOS_POR_UNIDAD: Record<Unidad, number> = { MIN: 1, H: 60, DIA: MINUTOS_DIA_ESCOLAR };
export const NOMBRE_UNIDAD: Record<Unidad, string> = { MIN: "minutos", H: "horas", DIA: "días escolares" };

export function aMinutos(valor: number, unidad: Unidad): number {
  return Math.round(valor * MINUTOS_POR_UNIDAD[unidad]);
}

/** La unidad más grande que expresa los minutos como número entero. */
export function desdeMinutos(minutos: number): { valor: number; unidad: Unidad } {
  if (minutos >= MINUTOS_DIA_ESCOLAR && minutos % MINUTOS_DIA_ESCOLAR === 0) return { valor: minutos / MINUTOS_DIA_ESCOLAR, unidad: "DIA" };
  if (minutos >= 60 && minutos % 60 === 0) return { valor: minutos / 60, unidad: "H" };
  return { valor: minutos, unidad: "MIN" };
}

export function describirMinutos(minutos: number): string {
  const { valor, unidad } = desdeMinutos(minutos);
  if (unidad === "DIA") return `${valor} ${valor === 1 ? "día escolar" : "días escolares"}`;
  if (unidad === "H") return `${valor} h`;
  return `${valor} min`;
}
