import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import type { Rol } from "@/lib/navegacion";

/**
 * Usuario de la sesión, verificado contra la base de datos: si fue desactivado o eliminado,
 * la sesión deja de valer, y el rol es siempre el actual (no el que tenía al iniciar sesión).
 * `cache` evita repetir la consulta dentro de un mismo request (layout + página).
 */
const usuarioActual = cache(async () => {
  const sesion = await auth();
  if (!sesion?.user?.id) return null;
  const u = await db.usuario.findUnique({
    where: { id: sesion.user.id },
    select: { id: true, nombre: true, email: true, rol: true, activo: true },
  });
  if (!u || !u.activo) return "invalido" as const;
  return { id: u.id, name: u.nombre, email: u.email, rol: u.rol as Rol };
});

/**
 * Control de acceso en el servidor (no solo en la UI): úsalo al inicio de cada página
 * y de cada Server Action.
 */
export async function requerirUsuario(roles?: Rol[]) {
  const usuario = await usuarioActual();
  if (!usuario) redirect("/login");
  if (usuario === "invalido") redirect("/api/salir");
  if (roles && !roles.includes(usuario.rol)) redirect("/sin-acceso");
  return usuario;
}
