import { describe, expect, it } from "vitest";
import { esCodigoValido, formatearCodigo } from "@/lib/negocio/codigo";

describe("código del ticket (5.6)", () => {
  it("formatea TK-AAAA-NNNNN con ceros a la izquierda", () => {
    expect(formatearCodigo(2026, 1)).toBe("TK-2026-00001");
    expect(formatearCodigo(2027, 12345)).toBe("TK-2027-12345");
  });
  it("rechaza correlativos fuera de rango", () => {
    expect(() => formatearCodigo(2026, 0)).toThrow();
    expect(() => formatearCodigo(2026, 100000)).toThrow();
  });
  it("valida el formato", () => {
    expect(esCodigoValido("TK-2026-00001")).toBe(true);
    expect(esCodigoValido("TK-26-1")).toBe(false);
  });
});
