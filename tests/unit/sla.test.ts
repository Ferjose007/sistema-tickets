import { describe, expect, it } from "vitest";
import { minutosHabilesEntre, siguienteMomentoHabil, sumarMinutosHabiles } from "@/lib/negocio/horario";
import { calcularVencimientos, extenderPorPausa, semaforoSla, SLA_INICIALES } from "@/lib/negocio/sla";

// Fechas en hora de Lima (UTC-5). 7/12/2026 es lunes; 11/12/2026 es viernes.
const lima = (s: string) => new Date(`${s}-05:00`);
const sla = (p: string) => SLA_INICIALES.find((s) => s.prioridad === p)!;

describe("horario escolar (lun–vie 08:40–15:50, America/Lima)", () => {
  it("mueve a la siguiente apertura si es antes, después o fin de semana", () => {
    expect(siguienteMomentoHabil(lima("2026-12-07T07:00"))).toEqual(lima("2026-12-07T08:40"));
    expect(siguienteMomentoHabil(lima("2026-12-07T16:00"))).toEqual(lima("2026-12-08T08:40"));
    expect(siguienteMomentoHabil(lima("2026-12-12T10:00"))).toEqual(lima("2026-12-14T08:40"));
    expect(siguienteMomentoHabil(lima("2026-12-07T10:00"))).toEqual(lima("2026-12-07T10:00"));
  });

  it("suma minutos hábiles saltando la noche y el fin de semana", () => {
    expect(sumarMinutosHabiles(lima("2026-12-11T15:00"), 120)).toEqual(lima("2026-12-14T09:50"));
  });

  it("cuenta minutos hábiles entre dos fechas", () => {
    expect(minutosHabilesEntre(lima("2026-12-11T15:00"), lima("2026-12-14T09:50"))).toBe(120);
    expect(minutosHabilesEntre(lima("2026-12-07T08:40"), lima("2026-12-07T15:50"))).toBe(430);
  });
});

describe("vencimientos por prioridad (5.2)", () => {
  it("P3: 2 h de respuesta y 2 días escolares de solución", () => {
    const v = calcularVencimientos(lima("2026-12-07T10:00"), sla("P3"));
    expect(v.venceRespuestaEn).toEqual(lima("2026-12-07T12:00"));
    expect(v.venceSolucionEn).toEqual(lima("2026-12-09T10:00"));
  });

  it("P4: 1 día escolar de respuesta y 5 de solución", () => {
    const v = calcularVencimientos(lima("2026-12-07T10:00"), sla("P4"));
    expect(v.venceRespuestaEn).toEqual(lima("2026-12-08T10:00"));
    expect(v.venceSolucionEn).toEqual(lima("2026-12-14T10:00"));
  });

  it("P1: tiempo real desde que empieza el horario escolar", () => {
    const v = calcularVencimientos(lima("2026-12-07T14:00"), sla("P1"));
    expect(v.venceRespuestaEn).toEqual(lima("2026-12-07T14:15"));
    expect(v.venceSolucionEn).toEqual(lima("2026-12-07T18:00"));
    const domingo = calcularVencimientos(lima("2026-12-13T20:00"), sla("P1"));
    expect(domingo.venceRespuestaEn).toEqual(lima("2026-12-14T08:55"));
  });
});

describe("pausa y semáforo", () => {
  it("la pausa en EN_ESPERA corre el vencimiento", () => {
    const r = extenderPorPausa(lima("2026-12-09T10:00"), lima("2026-12-07T15:00"), lima("2026-12-08T09:40"), true);
    expect(r.minutosPausa).toBe(110);
    expect(r.nuevoVence).toEqual(lima("2026-12-09T11:50"));
  });

  it("verde antes del 75 %, amarillo desde el 75 %, rojo al vencer", () => {
    const ini = lima("2026-12-07T10:00");
    const fin = lima("2026-12-07T14:00");
    expect(semaforoSla(ini, fin, lima("2026-12-07T12:00"), false)).toBe("VERDE");
    expect(semaforoSla(ini, fin, lima("2026-12-07T13:00"), false)).toBe("AMARILLO");
    expect(semaforoSla(ini, fin, lima("2026-12-07T14:00"), false)).toBe("ROJO");
  });
});
