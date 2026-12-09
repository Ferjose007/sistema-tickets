// Navegación y permisos por rol (sección 3). Este archivo no toca la base de datos,
// así que lo puede usar también el proxy.

export type Rol = "DOCENTE" | "TECNICO_N1" | "TECNICO_N2" | "JEFE_TI";

export const TECNICOS: Rol[] = ["TECNICO_N1", "TECNICO_N2", "JEFE_TI"];
export const TODOS: Rol[] = ["DOCENTE", ...TECNICOS];

export const ETIQUETA_ROL: Record<Rol, string> = {
  DOCENTE: "Docente",
  TECNICO_N1: "Técnico N1",
  TECNICO_N2: "Técnico N2",
  JEFE_TI: "Jefe de TI",
};

export interface EnlaceMenu {
  href: string;
  texto: string;
  roles: Rol[];
}

export const MENU: EnlaceMenu[] = [
  { href: "/tickets", texto: "Mis tickets", roles: ["DOCENTE"] },
  { href: "/tickets/nuevo", texto: "Reportar incidente", roles: ["DOCENTE"] },
  { href: "/catalogo", texto: "Catálogo de servicios", roles: ["DOCENTE"] },
  { href: "/bandeja", texto: "Bandeja de tickets", roles: TECNICOS },
  { href: "/conocimiento", texto: "Base de conocimiento", roles: TODOS },
  { href: "/problemas", texto: "Problemas", roles: ["JEFE_TI"] },
  { href: "/panel", texto: "Indicadores", roles: ["JEFE_TI"] },
  { href: "/admin", texto: "Administración", roles: ["JEFE_TI"] },
];

/** Prefijos de ruta y los roles que pueden entrar. El más específico va primero. */
const REGLAS: { prefijo: string; roles: Rol[] }[] = [
  { prefijo: "/tickets/nuevo", roles: ["DOCENTE"] },
  { prefijo: "/tickets", roles: TODOS },
  { prefijo: "/catalogo", roles: ["DOCENTE"] },
  { prefijo: "/bandeja", roles: TECNICOS },
  { prefijo: "/conocimiento/nuevo", roles: TECNICOS },
  { prefijo: "/conocimiento", roles: TODOS },
  { prefijo: "/notificaciones", roles: TODOS },
  { prefijo: "/problemas", roles: ["JEFE_TI"] },
  { prefijo: "/panel", roles: ["JEFE_TI"] },
  { prefijo: "/admin", roles: ["JEFE_TI"] },
];

export function puedeEntrar(ruta: string, rol: Rol): boolean {
  const regla = REGLAS.find((r) => ruta === r.prefijo || ruta.startsWith(r.prefijo + "/"));
  return regla ? regla.roles.includes(rol) : true;
}

export function inicioSegunRol(rol: Rol): string {
  return rol === "DOCENTE" ? "/tickets" : "/bandeja";
}
