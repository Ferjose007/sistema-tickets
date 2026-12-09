"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requerirUsuario } from "@/lib/sesion";
import { TECNICOS } from "@/lib/navegacion";

export interface EstadoArticulo {
  errores?: Partial<Record<"titulo" | "contenido" | "categoriaId", string>>;
  valores?: { titulo?: string; contenido?: string; categoriaId?: string; publicado?: boolean };
}

const esquema = z.object({
  titulo: z.string().trim().min(5, { error: "El título debe tener al menos 5 caracteres." }).max(120, { error: "Máximo 120 caracteres." }),
  contenido: z.string().trim().min(20, { error: "Explica la solución en al menos 20 caracteres." }).max(10_000, { error: "Máximo 10 000 caracteres." }),
  categoriaId: z.string().min(1, { error: "Elige una categoría." }),
  publicado: z.boolean(),
});

/** Crea (id vacío) o actualiza un artículo. Solo técnicos y jefe de TI. */
export async function guardarArticulo(id: string | null, _prev: EstadoArticulo, formData: FormData): Promise<EstadoArticulo> {
  const usuario = await requerirUsuario(TECNICOS);
  const crudo = {
    titulo: String(formData.get("titulo") ?? ""),
    contenido: String(formData.get("contenido") ?? ""),
    categoriaId: String(formData.get("categoriaId") ?? ""),
    publicado: formData.get("publicado") === "on",
  };
  const r = esquema.safeParse(crudo);
  if (!r.success) {
    const errores: EstadoArticulo["errores"] = {};
    for (const i of r.error.issues) {
      const campo = i.path[0] as keyof NonNullable<EstadoArticulo["errores"]>;
      errores[campo] ??= i.message;
    }
    return { errores, valores: crudo };
  }
  const categoria = await db.categoria.findFirst({ where: { id: r.data.categoriaId, activa: true }, select: { id: true } });
  if (!categoria) return { errores: { categoriaId: "La categoría ya no está disponible." }, valores: crudo };

  let articuloId = id;
  if (id) {
    const res = await db.articuloConocimiento.updateMany({ where: { id }, data: r.data });
    if (res.count === 0) redirect("/conocimiento");
  } else {
    articuloId = (await db.articuloConocimiento.create({ data: { ...r.data, autorId: usuario.id } })).id;
  }
  revalidatePath("/conocimiento");
  redirect(`/conocimiento/${articuloId}?guardado=1`);
}
