import { describe, expect, it } from "vitest";
import { destinatariosAviso, mensajeAviso, type TicketAviso } from "@/lib/negocio/avisos";

const t: TicketAviso = { codigo: "TK-2026-00007", titulo: "Proyector no enciende", solicitanteId: "doc", tecnicoId: "tec" };

describe("a quién se avisa (HU-06)", () => {
  it("al docente, con correo, en asignación, resolución y cierre", () => {
    expect(destinatariosAviso({ tipo: "ASIGNADO", tecnico: "Lucía" }, t, "tec")).toEqual([{ usuarioId: "doc", correo: true }]);
    expect(destinatariosAviso({ tipo: "RESUELTO", solucion: "x" }, t, "tec")).toEqual([{ usuarioId: "doc", correo: true }]);
    expect(destinatariosAviso({ tipo: "CERRADO" }, t, "jefe")).toEqual([
      { usuarioId: "doc", correo: true },
      { usuarioId: "tec", correo: false },
    ]);
  });

  it("el comentario público de un técnico le llega al docente; el del docente, al técnico", () => {
    expect(destinatariosAviso({ tipo: "COMENTARIO", autor: "Lucía", texto: "x", autorEsSolicitante: false }, t, "tec"))
      .toEqual([{ usuarioId: "doc", correo: true }]);
    expect(destinatariosAviso({ tipo: "COMENTARIO", autor: "Ana", texto: "x", autorEsSolicitante: true }, t, "doc"))
      .toEqual([{ usuarioId: "tec", correo: false }]);
  });

  it("nadie recibe el aviso de su propio cambio", () => {
    // El docente cierra su ticket: solo se entera el técnico
    expect(destinatariosAviso({ tipo: "CERRADO" }, t, "doc")).toEqual([{ usuarioId: "tec", correo: false }]);
  });

  it("al escalar se avisa a los técnicos N2, sin repetir", () => {
    expect(destinatariosAviso({ tipo: "ESCALADO" }, t, "tec", ["n2a", "n2b", "n2a"])).toEqual([
      { usuarioId: "n2a", correo: false },
      { usuarioId: "n2b", correo: false },
    ]);
  });

  it("si no hay técnico asignado, el comentario del docente no avisa a nadie", () => {
    expect(destinatariosAviso({ tipo: "COMENTARIO", autor: "Ana", texto: "x", autorEsSolicitante: true }, { ...t, tecnicoId: null }, "doc")).toEqual([]);
  });
});

describe("mensajes", () => {
  it("el asunto lleva el código del ticket", () => {
    expect(mensajeAviso({ tipo: "RESUELTO", solucion: "Se cambió el cable" }, t).asunto).toBe("[TK-2026-00007] Tu ticket fue resuelto");
  });

  it("incluye la solución y recorta comentarios largos en el resumen", () => {
    expect(mensajeAviso({ tipo: "RESUELTO", solucion: "Se cambió el cable" }, t).cuerpo).toContain("Se cambió el cable");
    const largo = "a".repeat(200);
    const r = mensajeAviso({ tipo: "COMENTARIO", autor: "Lucía", texto: largo, autorEsSolicitante: false }, t).resumen;
    expect(r.length).toBeLessThan(140);
    expect(r).toContain("…");
  });
});
