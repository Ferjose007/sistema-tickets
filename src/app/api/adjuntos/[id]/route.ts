import { requerirUsuario } from "@/lib/sesion";
import { obtenerAdjunto } from "@/lib/tickets/servicio";

// Descarga de adjuntos: solo para quien puede ver el ticket.
export async function GET(_req: Request, ctx: RouteContext<"/api/adjuntos/[id]">) {
  const usuario = await requerirUsuario();
  const { id } = await ctx.params;
  const adjunto = await obtenerAdjunto(usuario, id).catch(() => null);
  if (!adjunto) return new Response("No encontrado", { status: 404 });

  return new Response(new Uint8Array(adjunto.datos), {
    headers: {
      "Content-Type": adjunto.tipoMime,
      "Content-Length": String(adjunto.datos.byteLength),
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(adjunto.nombreArchivo)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
