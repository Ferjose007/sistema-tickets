import { describe, expect, it } from "vitest";
import { puedeComentar, puedeVerComentario, puedeVerTicket } from "@/lib/tickets/permisos";

const docente = { id: "d1", rol: "DOCENTE" as const };
const otroDocente = { id: "d2", rol: "DOCENTE" as const };
const tecnico = { id: "t1", rol: "TECNICO_N1" as const };
const ticket = { solicitanteId: "d1", estado: "NUEVO" as const };

describe("acceso a tickets (HU-03)", () => {
  it("el docente solo ve sus propios tickets", () => {
    expect(puedeVerTicket(docente, ticket)).toBe(true);
    expect(puedeVerTicket(otroDocente, ticket)).toBe(false);
  });

  it("los técnicos ven todos los tickets", () => {
    expect(puedeVerTicket(tecnico, ticket)).toBe(true);
  });

  it("no se comenta un ticket cerrado o cancelado", () => {
    expect(puedeComentar(docente, ticket)).toBe(true);
    expect(puedeComentar(docente, { ...ticket, estado: "CERRADO" })).toBe(false);
    expect(puedeComentar(otroDocente, ticket)).toBe(false);
  });

  it("los comentarios internos no los ve el docente", () => {
    expect(puedeVerComentario(docente, { esInterno: true })).toBe(false);
    expect(puedeVerComentario(docente, { esInterno: false })).toBe(true);
    expect(puedeVerComentario(tecnico, { esInterno: true })).toBe(true);
  });
});
