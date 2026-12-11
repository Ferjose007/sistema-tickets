import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requerirUsuario } from "@/lib/sesion";
import { TECNICOS } from "@/lib/navegacion";
import { articuloParaEditar } from "@/lib/conocimiento";
import { categoriasActivas } from "@/lib/tickets/servicio";
import { FormularioArticulo } from "../../formulario-articulo";

export const metadata: Metadata = { title: "Editar artículo" };

export default async function PaginaEditar({ params }: PageProps<"/conocimiento/[id]/editar">) {
  await requerirUsuario(TECNICOS);
  const { id } = await params;
  const [a, categorias] = await Promise.all([articuloParaEditar(id), categoriasActivas()]);
  if (!a) notFound();
  return (
    <div className="grid max-w-3xl gap-6">
      <Link href={`/conocimiento/${id}`} className="text-sm text-muted-foreground hover:text-foreground">← Volver al artículo</Link>
      <h1 className="text-2xl font-bold md:text-3xl">Editar artículo</h1>
      <FormularioArticulo id={a.id} categorias={categorias} inicial={a} />
    </div>
  );
}
