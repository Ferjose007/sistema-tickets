import { describe, expect, it } from "vitest";
import { aMinutos, describirMinutos, desdeMinutos } from "@/lib/negocio/duracion";

describe("duraciones de SLA editables (HU-08)", () => {
  it("convierte a minutos", () => {
    expect(aMinutos(2, "DIA")).toBe(860);
    expect(aMinutos(1.5, "H")).toBe(90);
    expect(aMinutos(15, "MIN")).toBe(15);
  });

  it("elige la unidad más clara para mostrar", () => {
    expect(desdeMinutos(860)).toEqual({ valor: 2, unidad: "DIA" });
    expect(desdeMinutos(480)).toEqual({ valor: 8, unidad: "H" });
    expect(desdeMinutos(90)).toEqual({ valor: 90, unidad: "MIN" });
    expect(describirMinutos(430)).toBe("1 día escolar");
    expect(describirMinutos(240)).toBe("4 h");
  });
});
