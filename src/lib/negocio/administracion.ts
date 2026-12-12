// Reglas de la administración de usuarios, categorías y catálogo (sección 3: el JEFE_TI los administra).
// Sin dependencias del servidor: se prueba con Vitest.

import { z } from "zod";
import type { Rol } from "@/lib/navegacion";
import { puedeAtender, type TicketAtencion } from "./atencion";

export const ROLES = ["DOCENTE", "TECNICO_N1", "TECNICO_N2", "JEFE_TI"] as const satisfies readonly Rol[];
export const NIVELES = ["EARLY_YEARS", "PRIMARIA", "SECUNDARIA", "IB"] as const;
export type Nivel = (typeof NIVELES)[number];

export const ETIQUETA_NIVEL: Record<Nivel, string> = {
  EARLY_YEARS: "Early Years",
  PRIMARIA: "Primaria",
  SECUNDARIA: "Secundaria",
  IB: "Diploma IB",
};

const texto = (min: number, max: number, campo: string) =>
  z
    .string()
    .trim()
    .min(min, { error: `${campo} debe tener al menos ${min} caracteres.` })
    .max(max, { error: `${campo} puede tener hasta ${max} caracteres.` });

const descripcion = z
  .string()
  .trim()
  .max(500, { error: "La descripción puede tener hasta 500 caracteres." })
  .transform((s) => s || null);

/** Contraseña: 8 o más caracteres con al menos una letra y un número. */
export const esquemaContrasena = z
  .string()
  .min(8, { error: "La contraseña debe tener al menos 8 caracteres." })
  .max(72, { error: "La contraseña puede tener hasta 72 caracteres." })
  .regex(/[A-Za-zÁÉÍÓÚÑáéíóúñ]/, { error: "La contraseña debe tener al menos una letra." })
  .regex(/\d/, { error: "La contraseña debe tener al menos un número." });

const baseUsuario = z.object({
  nombre: texto(3, 80, "El nombre"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "Escribe un correo válido." }).max(120, { error: "El correo puede tener hasta 120 caracteres." })),
  rol: z.enum(ROLES, { error: "Elige un rol." }),
  // Solo los docentes tienen nivel; para los demás roles se guarda null.
  nivel: z
    .union([z.enum(NIVELES), z.literal("")])
    .optional()
    .transform((n) => (n ? n : null)),
  activo: z.boolean(),
});

const normalizarNivel = <T extends { rol: Rol; nivel: Nivel | null }>(u: T): T => (u.rol === "DOCENTE" ? u : { ...u, nivel: null });

/** Alta: la contraseña inicial es obligatoria. */
export const esquemaNuevoUsuario = baseUsuario.extend({ password: esquemaContrasena }).transform(normalizarNivel);

/** Edición: la contraseña es opcional; vacía, se mantiene la actual. */
export const esquemaEditarUsuario = baseUsuario
  .extend({ password: z.union([z.literal(""), esquemaContrasena]).transform((p) => p || null) })
  .transform(normalizarNivel);

export const esquemaCategoria = z.object({
  nombre: texto(2, 60, "El nombre"),
  descripcion,
  activa: z.boolean(),
});

export const esquemaServicio = z.object({
  nombre: texto(3, 80, "El nombre"),
  descripcion,
  categoriaId: z.string().min(1, { error: "Elige una categoría." }),
  activo: z.boolean(),
});

export interface CambioUsuario {
  /** Quien hace el cambio */
  actorId: string;
  /** Usuario que se modifica, tal como está ahora */
  actual: { id: string; rol: Rol; activo: boolean };
  /** Cómo quedaría */
  nuevo: { rol: Rol; activo: boolean };
  /** Jefes de TI activos hoy (incluido el actual si lo es) */
  jefesActivos: number;
}

/**
 * Devuelve el motivo por el que el cambio no se permite, o null si se puede guardar.
 * - Nadie se desactiva ni se quita el rol de jefe a sí mismo (evita quedarse fuera).
 * - Siempre queda al menos un JEFE_TI activo.
 */
export function motivoRechazoCambioUsuario(c: CambioUsuario): string | null {
  const { actual, nuevo } = c;
  const propio = c.actorId === actual.id;
  if (propio && !nuevo.activo) return "No puedes desactivar tu propia cuenta.";
  if (propio && actual.rol === "JEFE_TI" && nuevo.rol !== "JEFE_TI") return "No puedes quitarte el rol de Jefe de TI.";

  const dejaDeSerJefeActivo = actual.rol === "JEFE_TI" && actual.activo && (nuevo.rol !== "JEFE_TI" || !nuevo.activo);
  if (dejaDeSerJefeActivo && c.jefesActivos <= 1) return "Debe quedar al menos un Jefe de TI activo.";
  return null;
}

/**
 * Un ticket abierto vuelve a la cola sin técnico cuando quien lo tenía ya no puede atenderlo:
 * se desactivó su cuenta o su nuevo rol no atiende ese nivel (por ejemplo, un N2 que pasa a N1
 * con un ticket escalado, o un técnico que pasa a docente).
 */
export function debeLiberarTicket(
  usuario: { id: string; rol: Rol; activo: boolean },
  t: Pick<TicketAtencion, "nivelSoporte" | "tecnicoId">,
): boolean {
  if (t.tecnicoId !== usuario.id) return false;
  return !usuario.activo || !puedeAtender(usuario, t);
}

/** Primer mensaje de error por campo, para mostrarlo junto a cada campo del formulario. */
export function erroresPorCampo<K extends string>(error: z.ZodError): Partial<Record<K, string>> {
  const errores: Partial<Record<K, string>> = {};
  for (const i of error.issues) {
    const campo = String(i.path[0] ?? "") as K;
    errores[campo] ??= i.message;
  }
  return errores;
}
