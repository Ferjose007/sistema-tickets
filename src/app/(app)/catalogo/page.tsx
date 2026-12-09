import type { Metadata } from "next";
import Link from "next/link";
import { requerirUsuario } from "@/lib/sesion";
import { serviciosDelCatalogo } from "@/lib/tickets/servicio";
import { IconoServicio } from "@/components/icono-servicio";

export const metadata: Metadata = { title: "Catálogo de servicios" };

export default async function PaginaCatalogo() {
  await requerirUsuario(["DOCENTE"]);
  const servicios = await serviciosDelCatalogo();

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Catálogo de servicios</h1>
        <p className="text-muted-foreground">
          Pide lo que necesitas a la Mesa de Servicio TI. Si algo dejó de funcionar,{" "}
          <Link href="/tickets/nuevo" className="text-primary underline-offset-4 hover:underline">reporta un incidente</Link>.
        </p>
      </div>

      {servicios.length === 0 ? (
        <p className="rounded-xl border bg-background p-8 text-center text-muted-foreground">No hay servicios disponibles por ahora.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {servicios.map((s) => (
            <li key={s.id}>
              <Link
                href={`/catalogo/${s.id}`}
                className="group flex h-full flex-col gap-3 rounded-xl border bg-background p-5 transition-colors hover:border-primary/50 hover:shadow-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <IconoServicio nombre={s.nombre} className="size-5" />
                </span>
                <span className="grid gap-1">
                  <span className="font-medium group-hover:text-primary">{s.nombre}</span>
                  {s.descripcion && <span className="text-sm text-muted-foreground">{s.descripcion}</span>}
                </span>
                <span className="mt-auto text-xs text-muted-foreground">{s.categoria.nombre}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
