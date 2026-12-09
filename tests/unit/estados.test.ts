import { describe, expect, it } from "vitest";
import { validarTransicion, type SolicitudTransicion } from "@/lib/negocio/estados";

const base: SolicitudTransicion = { de: "NUEVO", a: "ASIGNADO", rol: "TECNICO_N1", esSolicitante: false };
const ok = (s: Partial<SolicitudTransicion>) => validarTransicion({ ...base, ...s }).ok;

describe("transiciones de estado (5.3)", () => {
  it("permite el flujo normal de atención", () => {
    expect(ok({ de: "NUEVO", a: "ASIGNADO" })).toBe(true);
    expect(ok({ de: "ASIGNADO", a: "EN_PROCESO" })).toBe(true);
    expect(ok({ de: "EN_PROCESO", a: "EN_ESPERA" })).toBe(true);
    expect(ok({ de: "EN_ESPERA", a: "EN_PROCESO" })).toBe(true);
    expect(ok({ de: "EN_PROCESO", a: "RESUELTO", solucion: "Se cambió el cable HDMI" })).toBe(true);
  });

  it("no permite saltos inválidos", () => {
    expect(ok({ de: "NUEVO", a: "RESUELTO", solucion: "x" })).toBe(false);
    expect(ok({ de: "CERRADO", a: "EN_PROCESO" })).toBe(false);
    expect(ok({ de: "EN_PROCESO", a: "CANCELADO", rol: "JEFE_TI" })).toBe(false);
  });

  it("exige la solución para resolver", () => {
    const r = validarTransicion({ ...base, de: "EN_PROCESO", a: "RESUELTO", solucion: "  " });
    expect(r.ok).toBe(false);
  });

  it("escalar exige motivo y solo lo hace N1 o el jefe", () => {
    expect(ok({ de: "EN_PROCESO", a: "ESCALADO_N2" })).toBe(false);
    expect(ok({ de: "EN_PROCESO", a: "ESCALADO_N2", motivo: "Falla de placa" })).toBe(true);
    expect(ok({ de: "EN_PROCESO", a: "ESCALADO_N2", motivo: "x", rol: "TECNICO_N2" })).toBe(false);
    expect(ok({ de: "ESCALADO_N2", a: "EN_PROCESO", rol: "TECNICO_N2" })).toBe(true);
  });

  it("cancelar: solo el docente dueño o el jefe, y solo desde NUEVO o ASIGNADO", () => {
    expect(ok({ de: "NUEVO", a: "CANCELADO", rol: "DOCENTE", esSolicitante: true })).toBe(true);
    expect(ok({ de: "ASIGNADO", a: "CANCELADO", rol: "JEFE_TI" })).toBe(true);
    expect(ok({ de: "NUEVO", a: "CANCELADO", rol: "DOCENTE", esSolicitante: false })).toBe(false);
    expect(ok({ de: "NUEVO", a: "CANCELADO", rol: "TECNICO_N1" })).toBe(false);
  });

  it("cerrar o reabrir lo decide el docente que creó el ticket", () => {
    expect(ok({ de: "RESUELTO", a: "CERRADO", rol: "DOCENTE", esSolicitante: true })).toBe(true);
    expect(ok({ de: "RESUELTO", a: "REABIERTO", rol: "DOCENTE", esSolicitante: true })).toBe(true);
    expect(ok({ de: "RESUELTO", a: "CERRADO", rol: "TECNICO_N1" })).toBe(false);
    expect(ok({ de: "REABIERTO", a: "EN_PROCESO" })).toBe(true);
  });

  it("un docente no puede mover el ticket como técnico", () => {
    expect(ok({ de: "NUEVO", a: "ASIGNADO", rol: "DOCENTE", esSolicitante: true })).toBe(false);
  });
});
