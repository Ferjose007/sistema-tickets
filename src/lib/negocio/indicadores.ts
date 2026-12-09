// Indicadores del panel (HU-10, sección 11). Funciones puras sobre los tickets del periodo.

import { format } from "date-fns";
import { TZDate } from "@date-fns/tz";

export const ZONA = "America/Lima";

/** Mes AAAA-MM de una fecha, en hora de Lima. */
export const mesDe = (d: Date) => format(new TZDate(d, ZONA), "yyyy-MM");

export interface TicketIndicador {
  estado: string;
  categoria: string;
  creadoEn: Date;
  primeraRespuestaEn: Date | null;
  resueltoEn: Date | null;
  venceSolucionEn: Date | null;
  minutosEnEspera: number;
  fueEscalado: boolean;
  calificacion: number | null;
}

export interface Mes {
  mes: string; // "2026-12"
  creados: number;
  resueltos: number;
  pctSla: number | null;
  mttrHoras: number | null;
  satisfaccion: number | null;
}

export interface Indicadores {
  total: number;
  porEstado: Record<string, number>;
  porCategoria: { categoria: string; cantidad: number }[];
  resueltos: number;
  pctSla: number | null;
  pctN1: number | null;
  mttrHoras: number | null;
  primeraRespuestaMin: number | null;
  satisfaccion: number | null;
  calificados: number;
  tendencia: Mes[];
}

export const METAS = { pctSla: 90, pctN1: 70, satisfaccion: 4 } as const;

const promedio = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const pct = (parte: number, total: number) => (total ? (parte / total) * 100 : null);
const redondear = (x: number | null, d = 1) => (x === null ? null : Math.round(x * 10 ** d) / 10 ** d);

/** Un ticket cuenta como resuelto si tiene fecha de solución (RESUELTO o CERRADO). */
const fueResuelto = (t: TicketIndicador) => t.resueltoEn !== null && (t.estado === "RESUELTO" || t.estado === "CERRADO");

function resumen(ts: TicketIndicador[]) {
  const resueltos = ts.filter(fueResuelto);
  const dentroSla = resueltos.filter((t) => t.venceSolucionEn && t.resueltoEn! <= t.venceSolucionEn).length;
  const conVencimiento = resueltos.filter((t) => t.venceSolucionEn).length;
  const mttr = promedio(resueltos.map((t) => Math.max(0, (t.resueltoEn!.getTime() - t.creadoEn.getTime()) / 60_000 - t.minutosEnEspera) / 60));
  const notas = ts.map((t) => t.calificacion).filter((c): c is number => c !== null);
  return {
    resueltos: resueltos.length,
    pctSla: redondear(pct(dentroSla, conVencimiento)),
    pctN1: redondear(pct(resueltos.filter((t) => !t.fueEscalado).length, resueltos.length)),
    mttrHoras: redondear(mttr),
    satisfaccion: redondear(promedio(notas), 2),
    calificados: notas.length,
  };
}

/** Meses (AAAA-MM, hora de Lima) entre dos fechas, ambos incluidos. */
export function mesesEntre(desde: Date, hasta: Date): string[] {
  const meses: string[] = [];
  let [a, m] = mesDe(desde).split("-").map(Number);
  const fin = mesDe(hasta);
  for (let i = 0; i < 120; i++) {
    const clave = `${a}-${String(m).padStart(2, "0")}`;
    meses.push(clave);
    if (clave >= fin) break;
    m++;
    if (m > 12) { m = 1; a++; }
  }
  return meses;
}

export function calcularIndicadores(tickets: TicketIndicador[], desde: Date, hasta: Date): Indicadores {
  const porEstado: Record<string, number> = {};
  const categorias = new Map<string, number>();
  for (const t of tickets) {
    porEstado[t.estado] = (porEstado[t.estado] ?? 0) + 1;
    categorias.set(t.categoria, (categorias.get(t.categoria) ?? 0) + 1);
  }
  const conRespuesta = tickets.filter((t) => t.primeraRespuestaEn);
  const primeraRespuestaMin = promedio(conRespuesta.map((t) => (t.primeraRespuestaEn!.getTime() - t.creadoEn.getTime()) / 60_000));

  const porMes = new Map<string, TicketIndicador[]>(mesesEntre(desde, hasta).map((m) => [m, []]));
  for (const t of tickets) porMes.get(mesDe(t.creadoEn))?.push(t);
  const tendencia: Mes[] = [...porMes].map(([mes, ts]) => {
    const r = resumen(ts);
    return { mes, creados: ts.length, resueltos: r.resueltos, pctSla: r.pctSla, mttrHoras: r.mttrHoras, satisfaccion: r.satisfaccion };
  });

  return {
    total: tickets.length,
    porEstado,
    porCategoria: [...categorias].map(([categoria, cantidad]) => ({ categoria, cantidad })).sort((a, b) => b.cantidad - a.cantidad || a.categoria.localeCompare(b.categoria)),
    ...resumen(tickets),
    primeraRespuestaMin: redondear(primeraRespuestaMin, 0),
    tendencia,
  };
}
