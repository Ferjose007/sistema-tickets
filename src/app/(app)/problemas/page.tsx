import type { Metadata } from "next";
import Link from "next/link";
import { requerirUsuario } from "@/lib/sesion";
import { incidentesRepetidos, listarProblemas } from "@/lib/problemas";
import { formatearFecha } from "@/lib/formato";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { InsigniaProblema } from "./insignia-problema";

export const metadata: Metadata = { title: "Problemas" };

export default async function PaginaProblemas({ searchParams }: PageProps<"/problemas">) {
  await requerirUsuario(["JEFE_TI"]);
  const todos = (await searchParams).ver === "todos";
  const [problemas, repetidos] = await Promise.all([listarProblemas(!todos), incidentesRepetidos()]);
  const pestana = (activo: boolean) => cn("rounded-full border px-3.5 py-1.5 text-sm font-medium", activo ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/40 hover:text-primary");

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Problemas</h1>
          <p className="text-muted-foreground">Agrupa incidentes repetidos para encontrar y eliminar su causa raíz.</p>
        </div>
        <Link href="/problemas/nuevo" className={buttonVariants()}>Nuevo problema</Link>
      </div>

      {repetidos.length > 0 && (
        <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm">
          <p className="font-medium text-sky-900">Incidentes que se repiten (últimos 30 días, sin problema asociado)</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {repetidos.map((r) => (
              <li key={r.categoriaId}>
                <Link href={`/bandeja?categoria=${r.categoriaId}&vista=todos`} className="inline-flex rounded-full border border-sky-300 bg-background px-3 py-1 hover:bg-sky-100">
                  {r.categoria}: {r.cantidad} incidentes
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <nav aria-label="Filtro" className="flex gap-2">
        <Link href="/problemas" className={pestana(!todos)} aria-current={!todos ? "page" : undefined}>Abiertos</Link>
        <Link href="/problemas?ver=todos" className={pestana(todos)} aria-current={todos ? "page" : undefined}>Todos</Link>
      </nav>

      {problemas.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-card p-10 text-center text-muted-foreground">{todos ? "Todavía no hay problemas registrados." : "No hay problemas abiertos."}</p>
      ) : (
        <ul className="grid gap-3">
          {problemas.map((p) => (
            <li key={p.id}>
              <Link href={`/problemas/${p.id}`} className="grid gap-1 rounded-2xl border bg-card shadow-[0_1px_2px_rgb(15_23_42/0.04)] p-4 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                <span className="flex flex-wrap items-center gap-2"><span className="font-medium">{p.titulo}</span><InsigniaProblema estado={p.estado} /></span>
                <span className="text-sm text-muted-foreground">
                  {p._count.tickets} {p._count.tickets === 1 ? "incidente vinculado" : "incidentes vinculados"}
                  {p.tickets.length > 0 && ` (${p.tickets.length} sin resolver)`} · Creado el {formatearFecha(p.creadoEn)}
                </span>
                {p.causaRaiz && <span className="text-sm">Causa raíz: {p.causaRaiz}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
