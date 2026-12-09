import { describe, expect, it } from "vitest";
import { debeCerrarseSolo, resumenSla, type TicketSla } from "@/lib/negocio/sla";
import { buscarArticulos, normalizar, palabrasClave } from "@/lib/negocio/busqueda";

const lima = (s: string) => new Date(`${s}-05:00`);
const base: TicketSla = {
  estado: "EN_PROCESO",
  creadoEn: lima("2026-12-07T10:00"),
  venceRespuestaEn: lima("2026-12-07T12:00"),
  venceSolucionEn: lima("2026-12-09T10:00"),
  primeraRespuestaEn: null,
  resueltoEn: null,
  enEsperaDesde: null,
};

describe("resumen del SLA (HU-08)", () => {
  it("muestra el semáforo de los plazos en curso", () => {
    expect(resumenSla(base, lima("2026-12-07T10:30"), true)).toEqual({ respuesta: "VERDE", solucion: "VERDE" });
    expect(resumenSla(base, lima("2026-12-07T11:40"), true).respuesta).toBe("AMARILLO");
    expect(resumenSla(base, lima("2026-12-07T12:00"), true).respuesta).toBe("ROJO");
  });

  it("un plazo alcanzado queda cumplido o incumplido", () => {
    const r = resumenSla({ ...base, primeraRespuestaEn: lima("2026-12-07T11:00"), resueltoEn: lima("2026-12-09T11:00") }, lima("2026-12-10T09:00"), true);
    expect(r).toEqual({ respuesta: "CUMPLIDO", solucion: "INCUMPLIDO" });
  });

  it("EN_ESPERA pausa la solución y cancelar deja sin plazo", () => {
    expect(resumenSla({ ...base, enEsperaDesde: lima("2026-12-07T11:00") }, lima("2026-12-08T09:00"), true).solucion).toBe("PAUSA");
    expect(resumenSla({ ...base, estado: "CANCELADO" }, lima("2026-12-10T09:00"), true)).toEqual({ respuesta: "SIN_PLAZO", solucion: "SIN_PLAZO" });
  });
});

describe("cierre automático (5.3)", () => {
  it("se cierra tras 3 días escolares sin respuesta del docente", () => {
    // Resuelto el viernes 11/12 a las 10:00: los 3 días escolares se cumplen el miércoles 16/12 a las 10:00
    const resuelto = lima("2026-12-11T10:00");
    expect(debeCerrarseSolo(resuelto, lima("2026-12-16T09:59"))).toBe(false);
    expect(debeCerrarseSolo(resuelto, lima("2026-12-16T10:00"))).toBe(true);
  });
});

describe("búsqueda en la base de conocimiento (HU-09)", () => {
  const articulos = [
    { id: "1", titulo: "El proyector no muestra imagen", contenido: "Revisa el cable HDMI y presiona Windows + P." },
    { id: "2", titulo: "No puedo entrar al aula virtual", contenido: "Usa tu correo institucional y restablece la contraseña." },
    { id: "3", titulo: "El Wi-Fi del aula está lento", contenido: "Desconéctate y vuelve a conectarte a la red docente." },
  ];

  it("ignora acentos, mayúsculas y palabras vacías", () => {
    expect(normalizar("Contraseña ÁULA")).toBe("contrasena aula");
    expect(palabrasClave("No puedo ver la imagen del proyector")).toEqual(["ver", "imagen", "proyector"]);
  });

  it("ordena por relevancia, con más peso en el título", () => {
    expect(buscarArticulos(articulos, "proyector sin imagen").map((a) => a.id)).toEqual(["1"]);
    expect(buscarArticulos(articulos, "contrasena del correo").map((a) => a.id)).toEqual(["2"]);
    expect(buscarArticulos(articulos, "aula").map((a) => a.id)).toEqual(["2", "3"]);
  });

  it("encuentra por la raíz de palabras largas y no devuelve nada sin palabras útiles", () => {
    expect(buscarArticulos(articulos, "los proyectores").map((a) => a.id)).toEqual(["1"]);
    expect(buscarArticulos(articulos, "no de la")).toEqual([]);
  });
});
