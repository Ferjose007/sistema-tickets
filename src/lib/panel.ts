import "server-only";
import { format } from "date-fns";
import { TZDate } from "@date-fns/tz";
import { db } from "@/lib/db";
import { calcularIndicadores, ZONA } from "@/lib/negocio/indicadores";

export interface Rango {
  desde: Date;
  hasta: Date;
  /** yyyy-MM-dd, para los campos del formulario */
  desdeTexto: string;
  hastaTexto: string;
}

const dia = (d: Date) => format(new TZDate(d, ZONA), "yyyy-MM-dd");

function leerFecha(texto: unknown, finDelDia: boolean): Date | null {
  if (typeof texto !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return null;
  const [a, m, d] = texto.split("-").map(Number);
  const f = finDelDia ? new TZDate(a, m - 1, d, 23, 59, 59, 999, ZONA) : new TZDate(a, m - 1, d, 0, 0, 0, 0, ZONA);
  return Number.isNaN(f.getTime()) ? null : new Date(f.getTime());
}

/** Atajos del filtro de fechas, en hora de Lima. */
export function atajos(ahora = new Date()) {
  const hoy = new TZDate(ahora, ZONA);
  const inicioMes = (mesesAtras: number) => dia(new TZDate(hoy.getFullYear(), hoy.getMonth() - mesesAtras, 1, ZONA));
  const h = dia(ahora);
  return [
    { texto: "Este mes", desde: inicioMes(0), hasta: h },
    { texto: "Últimos 3 meses", desde: inicioMes(2), hasta: h },
    { texto: "Últimos 6 meses", desde: inicioMes(5), hasta: h },
    { texto: "Este año", desde: dia(new TZDate(hoy.getFullYear(), 0, 1, ZONA)), hasta: h },
  ];
}

/** Rango pedido; por defecto, los últimos 6 meses. Si vienen al revés, se ordenan. */
export function leerRango(sp: Record<string, string | string[] | undefined>, ahora = new Date()): Rango {
  const def = atajos(ahora)[2];
  let desde = leerFecha(sp.desde, false) ?? leerFecha(def.desde, false)!;
  let hasta = leerFecha(sp.hasta, true) ?? leerFecha(def.hasta, true)!;
  if (desde > hasta) [desde, hasta] = [new Date(hasta.getTime() - 86_400_000 + 1), new Date(desde.getTime() + 86_400_000 - 1)];
  return { desde, hasta, desdeTexto: dia(desde), hastaTexto: dia(hasta) };
}

/** Indicadores de los tickets creados dentro del rango (sección 11). */
export async function indicadoresDelPeriodo(r: Rango) {
  const tickets = await db.ticket.findMany({
    where: { creadoEn: { gte: r.desde, lte: r.hasta } },
    select: {
      estado: true, creadoEn: true, primeraRespuestaEn: true, resueltoEn: true, venceSolucionEn: true,
      minutosEnEspera: true, fueEscalado: true, calificacion: true, categoria: { select: { nombre: true } },
    },
  });
  return calcularIndicadores(tickets.map((t) => ({ ...t, categoria: t.categoria.nombre })), r.desde, r.hasta);
}
