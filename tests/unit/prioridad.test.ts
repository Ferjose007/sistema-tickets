import { describe, expect, it } from "vitest";
import { calcularPrioridad, type Impacto, type Urgencia } from "@/lib/negocio/prioridad";

describe("matriz de prioridades (5.1)", () => {
  const casos: [Impacto, Urgencia, string][] = [
    ["ALTO", "ALTA", "P1"], ["ALTO", "MEDIA", "P2"], ["ALTO", "BAJA", "P3"],
    ["MEDIO", "ALTA", "P2"], ["MEDIO", "MEDIA", "P3"], ["MEDIO", "BAJA", "P4"],
    ["BAJO", "ALTA", "P3"], ["BAJO", "MEDIA", "P4"], ["BAJO", "BAJA", "P4"],
  ];
  it.each(casos)("impacto %s × urgencia %s = %s", (i, u, p) => {
    expect(calcularPrioridad(i, u)).toBe(p);
  });
});
