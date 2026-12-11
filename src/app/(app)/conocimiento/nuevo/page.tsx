import type { Metadata } from "next";
import Link from "next/link";
import { requerirUsuario } from "@/lib/sesion";
import { TECNICOS } from "@/lib/navegacion";
import { db } from "@/lib/db";
import { categoriasActivas } from "@/lib/tickets/servicio";
import { FormularioArticulo } from "../formulario-articulo";

export const metadata: Metadata = { title: "Nuevo artículo" };

/** Con ?ticket=TK-… se precarga con el título, la categoría y la solución del ticket. */
export default async function PaginaNuevo({ searchParams }: PageProps<"/conocimiento/nuevo">) {
  await requerirUsuario(TECNICOS);
  const codigo = (await searchParams).ticket;
  const [categorias, ticket] = await Promise.all([
    categoriasActivas(),
    typeof codigo === "string" ? db.ticket.findUnique({ where: { codigo }, select: { codigo: true, titulo: true, categoriaId: true, solucion: true } }) : null,
  ]);
  return (
    <div className="grid max-w-3xl gap-6">
      <Link href="/conocimiento" className="text-sm text-muted-foreground hover:text-foreground">← Base de conocimiento</Link>
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">Nuevo artículo</h1>
        {ticket && <p className="text-muted-foreground">A partir de la solución del ticket {ticket.codigo}. Redáctalo para que un docente lo pueda seguir solo.</p>}
      </div>
      <FormularioArticulo
        id={null}
        categorias={categorias}
        inicial={{ titulo: ticket?.titulo ?? "", contenido: ticket?.solucion ?? "", categoriaId: ticket?.categoriaId ?? "", publicado: false }}
      />
    </div>
  );
}
