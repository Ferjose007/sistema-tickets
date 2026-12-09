import { requerirUsuario } from "@/lib/sesion";
import { sugerirArticulos } from "@/lib/conocimiento";

// Sugerencias de artículos mientras el docente escribe el título del ticket (HU-09)
export async function GET(req: Request) {
  await requerirUsuario();
  const q = new URL(req.url).searchParams.get("q")?.slice(0, 200) ?? "";
  return Response.json(await sugerirArticulos(q));
}
