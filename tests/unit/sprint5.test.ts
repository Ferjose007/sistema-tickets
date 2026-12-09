import { describe, expect, it } from "vitest";
import { calcularIndicadores, mesesEntre, type TicketIndicador } from "@/lib/negocio/indicadores";
import { puedeVincular, validarProblema } from "@/lib/negocio/problemas";
import { puedeCalificar } from "@/lib/negocio/calificacion";

const lima = (s: string) => new Date(`${s}-05:00`);
const t = (p: Partial<TicketIndicador>): TicketIndicador => ({
  estado: "NUEVO",
  categoria: "Red e internet",
  creadoEn: lima("2026-11-10T09:00"),
  primeraRespuestaEn: null,
  resueltoEn: null,
  venceSolucionEn: lima("2026-11-11T09:00"),
  minutosEnEspera: 0,
  fueEscalado: false,
  calificacion: null,
  ...p,
});

describe("indicadores del panel (HU-10)", () => {
  const tickets = [
    // resuelto a tiempo en N1, 2 h, con 30 min en espera
    t({ estado: "CERRADO", primeraRespuestaEn: lima("2026-11-10T09:10"), resueltoEn: lima("2026-11-10T11:00"), minutosEnEspera: 30, calificacion: 5 }),
    // resuelto fuera de plazo y escalado, 26 h
    t({ estado: "CERRADO", categoria: "Plataformas", primeraRespuestaEn: lima("2026-11-10T09:30"), resueltoEn: lima("2026-11-11T11:00"), fueEscalado: true, calificacion: 3 }),
    // resuelto a tiempo en diciembre
    t({ estado: "RESUELTO", creadoEn: lima("2026-12-01T09:00"), venceSolucionEn: lima("2026-12-02T09:00"), resueltoEn: lima("2026-12-01T13:00") }),
    // abiertos
    t({ estado: "EN_PROCESO", creadoEn: lima("2026-12-02T09:00"), primeraRespuestaEn: lima("2026-12-02T09:20") }),
    t({ estado: "NUEVO", creadoEn: lima("2026-12-03T09:00") }),
  ];
  const r = calcularIndicadores(tickets, lima("2026-11-01T00:00"), lima("2026-12-31T23:00"));

  it("cuenta por estado y por categoría", () => {
    expect(r.total).toBe(5);
    expect(r.porEstado).toEqual({ CERRADO: 2, RESUELTO: 1, EN_PROCESO: 1, NUEVO: 1 });
    expect(r.porCategoria[0]).toEqual({ categoria: "Red e internet", cantidad: 4 });
  });

  it("calcula % dentro del SLA, % en N1, MTTR (sin la espera), primera respuesta y satisfacción", () => {
    expect(r.resueltos).toBe(3);
    expect(r.pctSla).toBeCloseTo(66.7);
    expect(r.pctN1).toBeCloseTo(66.7);
    expect(r.mttrHoras).toBeCloseTo((1.5 + 26 + 4) / 3, 1);
    expect(r.primeraRespuestaMin).toBe(20);
    expect(r.satisfaccion).toBe(4);
    expect(r.calificados).toBe(2);
  });

  it("arma la tendencia mensual, incluidos los meses sin tickets", () => {
    expect(r.tendencia.map((m) => [m.mes, m.creados, m.resueltos])).toEqual([["2026-11", 2, 2], ["2026-12", 3, 1]]);
    expect(r.tendencia[1].pctSla).toBe(100);
    expect(mesesEntre(lima("2026-11-15T00:00"), lima("2027-02-01T00:00"))).toEqual(["2026-11", "2026-12", "2027-01", "2027-02"]);
  });

  it("sin datos devuelve indicadores vacíos y no divide entre cero", () => {
    const v = calcularIndicadores([], lima("2026-12-01T00:00"), lima("2026-12-31T00:00"));
    expect(v).toMatchObject({ total: 0, pctSla: null, pctN1: null, mttrHoras: null, satisfaccion: null });
  });
});

describe("problemas (HU-12)", () => {
  it("exige causa raíz para resolver", () => {
    expect(validarProblema("RESUELTO", "  ")).toMatch(/causa raíz/);
    expect(validarProblema("RESUELTO", "Switch del pabellón B dañado")).toBeNull();
    expect(validarProblema("EN_ANALISIS", null)).toBeNull();
  });

  it("solo vincula incidentes que no estén en otro problema", () => {
    expect(puedeVincular({ tipo: "SOLICITUD", problemaId: null }, "p1")).toMatch(/incidentes/);
    expect(puedeVincular({ tipo: "INCIDENTE", problemaId: "p2" }, "p1")).toMatch(/otro problema/);
    expect(puedeVincular({ tipo: "INCIDENTE", problemaId: "p1" }, "p1")).toMatch(/ya está/);
    expect(puedeVincular({ tipo: "INCIDENTE", problemaId: null }, "p1")).toBeNull();
  });
});

describe("calificación (HU-11)", () => {
  const docente = { id: "d1" };
  it("solo el solicitante, con el ticket cerrado y una sola vez", () => {
    expect(puedeCalificar(docente, { estado: "CERRADO", solicitanteId: "d1", calificacion: null })).toBe(true);
    expect(puedeCalificar(docente, { estado: "CERRADO", solicitanteId: "d1", calificacion: 4 })).toBe(false);
    expect(puedeCalificar(docente, { estado: "RESUELTO", solicitanteId: "d1", calificacion: null })).toBe(false);
    expect(puedeCalificar(docente, { estado: "CERRADO", solicitanteId: "otro", calificacion: null })).toBe(false);
  });
});
