// Horario escolar y cálculo de minutos hábiles (sección 5.2).
// Horario: lunes a viernes de 08:40 a 15:50, hora de Lima (America/Lima).
// Nota: todavía no se consideran feriados ni vacaciones escolares.

import { TZDate } from "@date-fns/tz";

export const ZONA_HORARIA = "America/Lima";
export const APERTURA = { hora: 8, minuto: 40 };
export const CIERRE = { hora: 15, minuto: 50 };
/** Minutos de un día escolar: 08:40 → 15:50 = 430 */
export const MINUTOS_DIA_ESCOLAR =
  CIERRE.hora * 60 + CIERRE.minuto - (APERTURA.hora * 60 + APERTURA.minuto);

const MS_MINUTO = 60_000;

function enLima(fecha: Date): TZDate {
  return new TZDate(fecha.getTime(), ZONA_HORARIA);
}

function aLaHora(base: TZDate, h: { hora: number; minuto: number }): TZDate {
  return new TZDate(
    base.getFullYear(),
    base.getMonth(),
    base.getDate(),
    h.hora,
    h.minuto,
    0,
    0,
    ZONA_HORARIA,
  );
}

function esDiaEscolar(d: TZDate): boolean {
  const dia = d.getDay();
  return dia >= 1 && dia <= 5;
}

function inicioDelSiguienteDiaEscolar(d: TZDate): TZDate {
  let sig = new TZDate(d.getFullYear(), d.getMonth(), d.getDate() + 1, 12, 0, 0, 0, ZONA_HORARIA);
  while (!esDiaEscolar(sig)) {
    sig = new TZDate(sig.getFullYear(), sig.getMonth(), sig.getDate() + 1, 12, 0, 0, 0, ZONA_HORARIA);
  }
  return aLaHora(sig, APERTURA);
}

/** Devuelve el mismo instante si está dentro del horario escolar, o la siguiente apertura. */
export function siguienteMomentoHabil(fecha: Date): Date {
  const d = enLima(fecha);
  if (!esDiaEscolar(d)) return new Date(inicioDelSiguienteDiaEscolar(d).getTime());
  const apertura = aLaHora(d, APERTURA);
  const cierre = aLaHora(d, CIERRE);
  if (d.getTime() < apertura.getTime()) return new Date(apertura.getTime());
  if (d.getTime() >= cierre.getTime()) return new Date(inicioDelSiguienteDiaEscolar(d).getTime());
  return new Date(d.getTime());
}

export function esHorarioEscolar(fecha: Date): boolean {
  return siguienteMomentoHabil(fecha).getTime() === fecha.getTime();
}

/** Suma minutos contando solo el horario escolar. */
export function sumarMinutosHabiles(inicio: Date, minutos: number): Date {
  let restante = minutos;
  let actual = siguienteMomentoHabil(inicio);
  for (;;) {
    const cierre = aLaHora(enLima(actual), CIERRE).getTime();
    const disponibles = (cierre - actual.getTime()) / MS_MINUTO;
    if (restante <= disponibles) {
      return new Date(actual.getTime() + restante * MS_MINUTO);
    }
    restante -= disponibles;
    actual = new Date(inicioDelSiguienteDiaEscolar(enLima(actual)).getTime());
  }
}

/** Minutos de horario escolar transcurridos entre dos instantes (0 si fin <= inicio). */
export function minutosHabilesEntre(inicio: Date, fin: Date): number {
  if (fin.getTime() <= inicio.getTime()) return 0;
  let total = 0;
  let actual = siguienteMomentoHabil(inicio);
  while (actual.getTime() < fin.getTime()) {
    const cierre = aLaHora(enLima(actual), CIERRE).getTime();
    const tope = Math.min(cierre, fin.getTime());
    total += (tope - actual.getTime()) / MS_MINUTO;
    if (tope === fin.getTime()) break;
    actual = new Date(inicioDelSiguienteDiaEscolar(enLima(actual)).getTime());
  }
  return Math.round(total);
}
