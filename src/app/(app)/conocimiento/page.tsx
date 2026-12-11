import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { requerirUsuario } from "@/lib/sesion";
import { esTecnico } from "@/lib/negocio/estados";
import { listarArticulos } from "@/lib/conocimiento";
import { categoriasActivas } from "@/lib/tickets/servicio";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Base de conocimiento" };

const extracto = (texto: string) => (texto.length > 160 ? texto.slice(0, 157).trimEnd() + "…" : texto).replace(/\s+/g, " ");

export default async function PaginaConocimiento({ searchParams }: PageProps<"/conocimiento">) {
  const usuario = await requerirUsuario();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 200) : "";
  const categoriaId = typeof sp.categoria === "string" ? sp.categoria : "";
  const [articulos, categorias] = await Promise.all([listarArticulos(usuario, { q, categoriaId }), categoriasActivas()]);
  const tecnico = esTecnico(usuario.rol);
  const enlace = (c: string) => `/conocimiento?${new URLSearchParams({ ...(q ? { q } : {}), ...(c ? { categoria: c } : {}) })}`;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Base de conocimiento</h1>
          <p className="text-muted-foreground">Soluciones a los problemas más frecuentes. Revisa aquí antes de reportar un incidente.</p>
        </div>
        {tecnico && <Link href="/conocimiento/nuevo" className={buttonVariants()}>Nuevo artículo</Link>}
      </div>

      <form role="search" className="flex gap-2" action="/conocimiento">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input name="q" type="search" defaultValue={q} placeholder="Ej.: proyector sin imagen, contraseña del correo" className="pl-8" aria-label="Buscar en la base de conocimiento" />
        </div>
        {categoriaId && <input type="hidden" name="categoria" value={categoriaId} />}
        <Button type="submit">Buscar</Button>
      </form>

      <nav aria-label="Categorías" className="flex flex-wrap gap-2">
        {[{ id: "", nombre: "Todas" }, ...categorias].map((c) => (
          <Link key={c.id} href={enlace(c.id)} aria-current={c.id === categoriaId ? "page" : undefined}
            className={cn("rounded-full border px-3.5 py-1.5 text-sm font-medium", c.id === categoriaId ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/40 hover:text-primary")}>
            {c.nombre}
          </Link>
        ))}
      </nav>

      {articulos.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card p-10 text-center">
          <p className="text-muted-foreground">{q ? `No encontramos artículos sobre «${q}».` : "Todavía no hay artículos en esta categoría."}</p>
          {usuario.rol === "DOCENTE" && <Link href="/tickets/nuevo" className={cn(buttonVariants({ variant: "outline" }), "mt-4")}>Reportar un incidente</Link>}
        </div>
      ) : (
        <ul className="grid gap-3">
          {articulos.map((a) => (
            <li key={a.id}>
              <Link href={`/conocimiento/${a.id}`} className="grid gap-1 rounded-2xl border bg-card shadow-[0_1px_2px_rgb(15_23_42/0.04)] p-4 transition-colors hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{a.titulo}</span>
                  {!a.publicado && <Badge variant="outline">Borrador</Badge>}
                </span>
                <span className="text-sm text-muted-foreground">{extracto(a.contenido)}</span>
                <span className="text-xs text-muted-foreground">{a.categoria.nombre} · {a.vistas} {a.vistas === 1 ? "consulta" : "consultas"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
