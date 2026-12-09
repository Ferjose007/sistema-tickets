import { redirect } from "next/navigation";
import { requerirUsuario } from "@/lib/sesion";
import { inicioSegunRol } from "@/lib/navegacion";

export default async function Inicio() {
  const usuario = await requerirUsuario();
  redirect(inicioSegunRol(usuario.rol));
}
