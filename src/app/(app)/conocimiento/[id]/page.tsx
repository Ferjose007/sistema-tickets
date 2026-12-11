import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requerirUsuario } from "@/lib/sesion";
import { esTecnico } from "@/lib/negocio/estados";
import { abrirArticulo } from "@/lib/conocimiento";
import { db } from "@/lib/db";
import { formatearFecha } from "@/lib/formato";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export async function generateMetadata({ params }: PageProps<"/conocimiento/[id]">): Promise<Metadata> {
  const a = await db.articuloConocimiento.findUnique({ where: { id: (await params).id }, select: { titulo: true, publicado: true } });
  return { title: a?.publicado ? a.titulo : "Base de conocimiento" };
}

export default async function PaginaArticulo({ params, searchParams }: PageProps<"/conocimiento/[id]">) {
  const usuario = await requerirUsuario();
  const a = await abrirArticulo(usuario, (await params).id);
  if (!a) notFound();
  const guardado = (await searchParams).guardado === "1";

  return (
    <div className="grid max-w-3xl gap-6">
      <Link href="/conocimiento" className="text-sm text-muted-foreground hover:text-foreground">← Base de conocimiento</Link>
      {guardado && <Alert><AlertDescription>Artículo guardado{a.publicado ? " y publicado." : " como borrador; los docentes todavía no lo ven."}</AlertDescription></Alert>}
      <div className="grid gap-2">
        <p className="text-sm text-muted-foreground">{a.categoria.nombre}</p>
        <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold md:text-3xl">{a.titulo}{!a.publicado && <Badge variant="outline">Borrador</Badge>}</h1>
        <p className="text-xs text-muted-foreground">Por {a.autor.nombre} · {formatearFecha(a.creadoEn)} · {a.vistas} consultas</p>
      </div>
      <Card><CardContent className="whitespace-pre-wrap leading-relaxed">{a.contenido}</CardContent></Card>
      <div className="flex flex-wrap items-center gap-3">
        {esTecnico(usuario.rol) ? (
          <Link href={`/conocimiento/${a.id}/editar`} className={buttonVariants({ variant: "outline" })}>Editar artículo</Link>
        ) : (
          <>
            <span className="text-sm text-muted-foreground">¿No se solucionó?</span>
            <Link href="/tickets/nuevo" className={buttonVariants({ variant: "outline" })}>Reportar un incidente</Link>
          </>
        )}
      </div>
    </div>
  );
}
