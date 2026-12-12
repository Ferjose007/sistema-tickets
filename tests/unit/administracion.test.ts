import { describe, expect, it } from "vitest";
import {
  debeLiberarTicket,
  esquemaCategoria,
  esquemaEditarUsuario,
  esquemaNuevoUsuario,
  esquemaServicio,
  motivoRechazoCambioUsuario,
  type CambioUsuario,
} from "@/lib/negocio/administracion";

const usuario = {
  nombre: "Elena Paredes",
  email: "  Elena.Paredes@Euroamerican.TEST ",
  rol: "DOCENTE",
  nivel: "PRIMARIA",
  activo: true,
  password: "Clave2026",
};

describe("validación de usuarios", () => {
  it("acepta un docente nuevo y normaliza el correo", () => {
    const r = esquemaNuevoUsuario.safeParse(usuario);
    expect(r.success).toBe(true);
    expect(r.data?.email).toBe("elena.paredes@euroamerican.test");
    expect(r.data?.nivel).toBe("PRIMARIA");
  });

  it("exige contraseña segura al crear", () => {
    expect(esquemaNuevoUsuario.safeParse({ ...usuario, password: "" }).success).toBe(false);
    expect(esquemaNuevoUsuario.safeParse({ ...usuario, password: "corta1" }).success).toBe(false);
    expect(esquemaNuevoUsuario.safeParse({ ...usuario, password: "sinnumeros" }).success).toBe(false);
    expect(esquemaNuevoUsuario.safeParse({ ...usuario, password: "12345678" }).success).toBe(false);
  });

  it("al editar, la contraseña vacía mantiene la actual", () => {
    const r = esquemaEditarUsuario.safeParse({ ...usuario, password: "" });
    expect(r.success).toBe(true);
    expect(r.data?.password).toBeNull();
    expect(esquemaEditarUsuario.safeParse({ ...usuario, password: "abc" }).success).toBe(false);
  });

  it("solo los docentes guardan nivel", () => {
    expect(esquemaNuevoUsuario.parse({ ...usuario, rol: "TECNICO_N1" }).nivel).toBeNull();
    expect(esquemaNuevoUsuario.parse({ ...usuario, nivel: "" }).nivel).toBeNull();
  });

  it("rechaza correo y rol inválidos", () => {
    expect(esquemaNuevoUsuario.safeParse({ ...usuario, email: "no-es-correo" }).success).toBe(false);
    expect(esquemaNuevoUsuario.safeParse({ ...usuario, rol: "ADMIN" }).success).toBe(false);
  });
});

describe("validación de categorías y servicios", () => {
  it("la descripción vacía se guarda como null", () => {
    expect(esquemaCategoria.parse({ nombre: "Impresoras", descripcion: "  ", activa: true }).descripcion).toBeNull();
  });
  it("exige nombre y categoría", () => {
    expect(esquemaCategoria.safeParse({ nombre: "X", descripcion: "", activa: true }).success).toBe(false);
    expect(esquemaServicio.safeParse({ nombre: "Préstamo de tablet", descripcion: "", categoriaId: "", activo: true }).success).toBe(false);
    expect(esquemaServicio.safeParse({ nombre: "Préstamo de tablet", descripcion: "", categoriaId: "c1", activo: true }).success).toBe(true);
  });
});

describe("cambios de usuario permitidos", () => {
  const base: CambioUsuario = {
    actorId: "jefe",
    actual: { id: "otro", rol: "TECNICO_N1", activo: true },
    nuevo: { rol: "TECNICO_N1", activo: false },
    jefesActivos: 1,
  };

  it("permite desactivar a otro usuario", () => {
    expect(motivoRechazoCambioUsuario(base)).toBeNull();
  });
  it("nadie se desactiva a sí mismo", () => {
    expect(motivoRechazoCambioUsuario({ ...base, actual: { id: "jefe", rol: "JEFE_TI", activo: true }, jefesActivos: 2 })).toMatch(/propia cuenta/);
  });
  it("el jefe no se quita su rol", () => {
    expect(
      motivoRechazoCambioUsuario({ ...base, actual: { id: "jefe", rol: "JEFE_TI", activo: true }, nuevo: { rol: "TECNICO_N1", activo: true }, jefesActivos: 2 }),
    ).toMatch(/Jefe de TI/);
  });
  it("siempre queda un jefe activo", () => {
    const otroJefe = { ...base, actual: { id: "jefe2", rol: "JEFE_TI" as const, activo: true } };
    expect(motivoRechazoCambioUsuario({ ...otroJefe, jefesActivos: 1 })).toMatch(/al menos un Jefe/);
    expect(motivoRechazoCambioUsuario({ ...otroJefe, jefesActivos: 2 })).toBeNull();
  });
});

describe("tickets que vuelven a la cola", () => {
  const n1 = { nivelSoporte: "N1" as const, tecnicoId: "u1" };
  const n2 = { nivelSoporte: "N2" as const, tecnicoId: "u1" };

  it("se liberan al desactivar al técnico", () => {
    expect(debeLiberarTicket({ id: "u1", rol: "TECNICO_N1", activo: false }, n1)).toBe(true);
  });
  it("se liberan si el nuevo rol no atiende ese nivel", () => {
    expect(debeLiberarTicket({ id: "u1", rol: "TECNICO_N1", activo: true }, n2)).toBe(true);
    expect(debeLiberarTicket({ id: "u1", rol: "DOCENTE", activo: true }, n1)).toBe(true);
  });
  it("se mantienen si puede seguir atendiéndolos", () => {
    expect(debeLiberarTicket({ id: "u1", rol: "TECNICO_N2", activo: true }, n1)).toBe(false);
    expect(debeLiberarTicket({ id: "u1", rol: "JEFE_TI", activo: true }, n2)).toBe(false);
    expect(debeLiberarTicket({ id: "u1", rol: "TECNICO_N1", activo: false }, { ...n1, tecnicoId: "otro" })).toBe(false);
  });
});
