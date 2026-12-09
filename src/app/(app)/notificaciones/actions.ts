"use server";

import { revalidatePath } from "next/cache";
import { requerirUsuario } from "@/lib/sesion";
import { marcarTodasLeidas } from "@/lib/notificaciones";

export async function accionMarcarTodasLeidas() {
  const usuario = await requerirUsuario();
  await marcarTodasLeidas(usuario.id);
  revalidatePath("/", "layout");
}
