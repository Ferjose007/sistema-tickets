import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requerirUsuario } from "@/lib/sesion";
import { servicioActivo } from "@/lib/tickets/servicio";
import { IconoServicio } from "@/components/icono-servicio";
import { FormularioSolicitud } from "./formulario-solicitud";

export async function generateMetadata({ params }: PageProps<"/catalogo/[servicioId]">): Promise<Metadata> {
  const s = await servicioActivo((await params).servicioId);
  return { title: s ? `Solicitar: ${s.nombre}` : "Catálogo de servicios" };
}

export default async function PaginaSolicitud({ params }: PageProps<"/catalogo/[servicioId]">) {
  await requerirUsuario(["DOCENTE"]);
  const servicio = await servicioActivo((await params).servicioId);
  if (!servicio) notFound();

  return (
    <div className="grid max-w-3xl gap-6">
      <Link href="/catalogo" className="text-sm text-muted-foreground hover:text-foreground">← Catálogo de servicios</Link>
      <div className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <IconoServicio nombre={servicio.nombre} className="size-6" />
        </span>
        <div>
          <p className="text-xs text-muted-foreground">Solicitud · {servicio.categoria.nombre}</p>
          <h1 className="text-2xl font-bold md:text-3xl">{servicio.nombre}</h1>
          {servicio.descripcion && <p className="text-muted-foreground">{servicio.descripcion}</p>}
        </div>
      </div>
      <FormularioSolicitud servicioId={servicio.id} />
    </div>
  );
}
