import { NextResponse } from "next/server";
import { requerirUsuario } from "@/lib/sesion";
import { abrirNotificacion } from "@/lib/notificaciones";

// Abrir un aviso: lo marca como leído y lleva al ticket
export async function GET(req: Request, ctx: RouteContext<"/notificaciones/[id]">) {
  const usuario = await requerirUsuario();
  const destino = (await abrirNotificacion(usuario.id, (await ctx.params).id)) ?? "/notificaciones";
  return NextResponse.redirect(new URL(destino, req.url));
}
