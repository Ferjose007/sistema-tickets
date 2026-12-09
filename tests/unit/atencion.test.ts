import { describe, expect, it } from "vitest";
import { cambiosPorTransicion, puedeAtender, transicionesDisponibles, vencimientosTrasReclasificar, type TicketAtencion } from "@/lib/negocio/atencion";
import { SLA_INICIALES } from "@/lib/negocio/sla";

const lima = (s: string) => new Date(`${s}-05:00`);
const base: TicketAtencion = {
  estado: "NUEVO",
  solicitanteId: "d1",
  tecnicoId: null,
  nivelSoporte: "N1",
  creadoEn: lima("2026-12-07T09:00"),
  venceSolucionEn: lima("2026-12-09T09:00"),
  enEsperaDesde: null,
  minutosEnEspera: 0,
  primeraRespuestaEn: null,
};
const ctx = { usuarioId: "t1", ahora: lima("2026-12-07T10:00"), soloHorarioHabil: true };

describe("quién atiende el ticket", () => {
  it("N1 atiende los de primer nivel, no los escalados", () => {
    expect(puedeAtender({ id: "t1", rol: "TECNICO_N1" }, base)).toBe(true);
    expect(puedeAtender({ id: "t1", rol: "TECNICO_N1" }, { ...base, nivelSoporte: "N2" })).toBe(false);
  });

  it("N2 atiende los escalados o los que tiene asignados", () => {
    expect(puedeAtender({ id: "n2", rol: "TECNICO_N2" }, base)).toBe(false);
    expect(puedeAtender({ id: "n2", rol: "TECNICO_N2" }, { ...base, nivelSoporte: "N2" })).toBe(true);
    expect(puedeAtender({ id: "n2", rol: "TECNICO_N2" }, { ...base, tecnicoId: "n2" })).toBe(true);
  });

  it("el jefe de TI atiende todo y el docente nada", () => {
    expect(puedeAtender({ id: "j", rol: "JEFE_TI" }, { ...base, nivelSoporte: "N2" })).toBe(true);
    expect(puedeAtender({ id: "d1", rol: "DOCENTE" }, base)).toBe(false);
  });
});

describe("cambios por transición", () => {
  it("asignarse un ticket lo pone a nombre del técnico y marca la primera respuesta", () => {
    const c = cambiosPorTransicion(base, "ASIGNADO", ctx);
    expect(c).toMatchObject({ estado: "ASIGNADO", tecnicoId: "t1", primeraRespuestaEn: ctx.ahora });
  });

  it("no pisa la primera respuesta ni el técnico ya asignado", () => {
    const t = { ...base, estado: "ASIGNADO" as const, tecnicoId: "t2", primeraRespuestaEn: lima("2026-12-07T09:30") };
    const c = cambiosPorTransicion(t, "EN_PROCESO", ctx);
    expect(c.tecnicoId).toBeUndefined();
    expect(c.primeraRespuestaEn).toBeUndefined();
  });

  it("escalar pasa el ticket a la cola de N2 sin técnico (HU-07)", () => {
    const t = { ...base, estado: "EN_PROCESO" as const, tecnicoId: "t1" };
    expect(cambiosPorTransicion(t, "ESCALADO_N2", ctx)).toMatchObject({
      estado: "ESCALADO_N2", nivelSoporte: "N2", fueEscalado: true, tecnicoId: null,
    });
  });

  it("el N2 que retoma un escalado queda como técnico", () => {
    const t = { ...base, estado: "ESCALADO_N2" as const, nivelSoporte: "N2" as const, primeraRespuestaEn: ctx.ahora };
    expect(cambiosPorTransicion(t, "EN_PROCESO", { ...ctx, usuarioId: "n2" }).tecnicoId).toBe("n2");
  });

  it("EN_ESPERA detiene el reloj y al volver corre el vencimiento", () => {
    const enEspera = cambiosPorTransicion({ ...base, estado: "EN_PROCESO", tecnicoId: "t1" }, "EN_ESPERA", ctx);
    expect(enEspera.enEsperaDesde).toEqual(ctx.ahora);

    const t = { ...base, estado: "EN_ESPERA" as const, tecnicoId: "t1", enEsperaDesde: lima("2026-12-07T10:00"), minutosEnEspera: 15 };
    const c = cambiosPorTransicion(t, "EN_PROCESO", { ...ctx, ahora: lima("2026-12-07T11:30") });
    expect(c.minutosEnEspera).toBe(105);
    expect(c.enEsperaDesde).toBeNull();
    expect(c.venceSolucionEn).toEqual(lima("2026-12-09T10:30"));
  });

  it("resolver guarda la solución y la fecha", () => {
    const c = cambiosPorTransicion({ ...base, estado: "EN_PROCESO", tecnicoId: "t1" }, "RESUELTO", { ...ctx, solucion: "  Se cambió el cable  " });
    expect(c).toMatchObject({ resueltoEn: ctx.ahora, solucion: "Se cambió el cable" });
  });
});

describe("reclasificar", () => {
  it("recalcula los vencimientos con la nueva prioridad y respeta la pausa", () => {
    const p3 = SLA_INICIALES.find((s) => s.prioridad === "P3")!;
    const v = vencimientosTrasReclasificar(lima("2026-12-07T10:00"), p3, 60);
    expect(v.venceRespuestaEn).toEqual(lima("2026-12-07T13:00"));
    expect(v.venceSolucionEn).toEqual(lima("2026-12-09T11:00"));
  });
});

describe("botones disponibles", () => {
  it("el N1 que atiende ve iniciar, esperar, escalar o resolver según el estado", () => {
    const n1 = { id: "t1", rol: "TECNICO_N1" as const };
    expect(transicionesDisponibles(n1, { ...base, estado: "ASIGNADO", tecnicoId: "t1" })).toEqual(["EN_PROCESO"]);
    expect(transicionesDisponibles(n1, { ...base, estado: "EN_PROCESO", tecnicoId: "t1" })).toEqual(["EN_ESPERA", "ESCALADO_N2", "RESUELTO"]);
  });

  it("el N1 no mueve un ticket escalado; el N2 sí", () => {
    const t = { ...base, estado: "ESCALADO_N2" as const, nivelSoporte: "N2" as const };
    expect(transicionesDisponibles({ id: "t1", rol: "TECNICO_N1" }, t)).toEqual([]);
    expect(transicionesDisponibles({ id: "n2", rol: "TECNICO_N2" }, t)).toEqual(["EN_PROCESO"]);
  });

  it("el docente solo cancela, cierra o reabre sus tickets", () => {
    const d = { id: "d1", rol: "DOCENTE" as const };
    expect(transicionesDisponibles(d, base)).toEqual(["CANCELADO"]);
    expect(transicionesDisponibles(d, { ...base, estado: "RESUELTO" })).toEqual(["CERRADO", "REABIERTO"]);
    expect(transicionesDisponibles(d, { ...base, estado: "EN_PROCESO" })).toEqual([]);
  });
});
