import { timingSafeEqual } from "node:crypto";
import { cerrarResueltosSinRespuesta } from "@/lib/tickets/tareas";

// Para un cron externo: POST con "Authorization: Bearer <CRON_SECRET>". Sin CRON_SECRET, la ruta no existe.
export async function POST(req: Request) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto) return new Response("No encontrado", { status: 404 });
  const recibido = Buffer.from(req.headers.get("authorization") ?? "");
  const esperado = Buffer.from(`Bearer ${secreto}`);
  if (recibido.length !== esperado.length || !timingSafeEqual(recibido, esperado)) {
    return new Response("No autorizado", { status: 401 });
  }
  const cerrados = await cerrarResueltosSinRespuesta();
  return Response.json({ cerrados });
}
