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
        <h1 className="text-2xl font-bold md:text-3xl">Catálogo de servicios</h1>
        <p className="text-muted-foreground">
          Pide lo que necesitas a la Mesa de Servicio TI. Si algo dejó de funcionar,{" "}
          <Link href="/tickets/nuevo" className="text-primary underline-offset-4 hover:underline">reporta un incidente</Link>.
        </p>
      </div>

      {servicios.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-card p-10 text-center text-muted-foreground">No hay servicios disponibles por ahora.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {servicios.map((s) => (
            <li key={s.id}>
              <Link
                href={`/catalogo/${s.id}`}
                className="group flex h-full flex-col gap-3 rounded-2xl border bg-card shadow-[0_1px_2px_rgb(15_23_42/0.04)] p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <span className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/15 to-primary/5 text-primary ring-1 ring-primary/10 transition-colors group-hover:from-primary group-hover:to-primary group-hover:text-primary-foreground">
                  <IconoServicio nombre={s.nombre} className="size-6" />
                </span>
                <span className="grid gap-1">
                  <span className="font-semibold group-hover:text-primary">{s.nombre}</span>
                  {s.descripcion && <span className="text-sm text-muted-foreground">{s.descripcion}</span>}
                </span>
                <span className="mt-auto flex items-center justify-between pt-1 text-xs text-muted-foreground"><span className="rounded-full bg-muted px-2 py-0.5">{s.categoria.nombre}</span><span className="font-semibold text-primary opacity-0 transition-opacity group-hover:opacity-100">Solicitar →</span></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
