import type { Metadata } from "next";
import Link from "next/link";
import { requerirUsuario } from "@/lib/sesion";
import { TECNICOS } from "@/lib/navegacion";
import { alertasSla, listarBandeja, tecnicosActivos } from "@/lib/tickets/atencion";
import { categoriasActivas } from "@/lib/tickets/servicio";
import { ETIQUETA_ESTADO, type EstadoTicket } from "@/lib/negocio/estados";
import { formatearFechaHora } from "@/lib/formato";
import { InsigniaEstado, InsigniaPrioridad, Semaforo } from "@/components/insignias";
import { BotonAsignarme } from "@/components/boton-asignarme";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const metadata: Metadata = { title: "Bandeja de tickets" };

const ESTADOS = Object.keys(ETIQUETA_ESTADO) as EstadoTicket[];
const claseSelect =
  "h-9 w-full rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

function texto(v: string | string[] | undefined) {
  return typeof v === "string" ? v : "";
}

export default async function PaginaBandeja({ searchParams }: PageProps<"/bandeja">) {
  const usuario = await requerirUsuario(TECNICOS);
  const sp = await searchParams;
  const filtros = {
    vista: texto(sp.vista) || "abiertos",
    categoriaId: texto(sp.categoria),
    asignado: texto(sp.asignado),
    q: texto(sp.q),
    pagina: Math.max(1, Number(sp.pagina) || 1),
  };

  const [{ tickets, total, pagina, paginas }, alertas, categorias, tecnicos] = await Promise.all([
    listarBandeja(usuario, filtros),
    alertasSla(usuario),
    categoriasActivas(),
    tecnicosActivos(),
  ]);

  const enlacePagina = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ vista: filtros.vista, categoria: filtros.categoriaId, asignado: filtros.asignado, q: filtros.q })) {
      if (v) q.set(k, v);
    }
    if (p > 1) q.set("pagina", String(p));
    return `/bandeja?${q}`;
  };

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">Bandeja de tickets</h1>
        <p className="text-muted-foreground">
          Ordenada por prioridad y por el vencimiento más próximo.
          {usuario.rol === "TECNICO_N2" && " Ves los tickets escalados a N2 y los que tienes asignados."}
        </p>
      </div>

      {(alertas.vencidos > 0 || alertas.porVencer > 0) && (
        <div role="status" className="flex flex-wrap gap-x-6 gap-y-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm">
          <span className="font-medium">Alertas de SLA</span>
          {alertas.vencidos > 0 && (
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-red-600" aria-hidden />{alertas.vencidos} {alertas.vencidos === 1 ? "ticket vencido" : "tickets vencidos"}</span>
          )}
          {alertas.porVencer > 0 && (
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-amber-400" aria-hidden />{alertas.porVencer} por vencer (75 % del plazo)</span>
          )}
        </div>
      )}

      {/* Filtros: formulario GET, funciona sin JavaScript y deja la URL compartible */}
      <form method="get" className="grid gap-3 rounded-2xl border bg-card shadow-[0_1px_2px_rgb(15_23_42/0.04)] p-4 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1fr_auto] xl:items-end">
        <label className="grid gap-1 text-sm">
          <span className="text-muted-foreground">Buscar</span>
          <Input name="q" defaultValue={filtros.q} placeholder="Código o título" />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-muted-foreground">Estado</span>
          <select name="vista" defaultValue={filtros.vista} className={claseSelect}>
            <option value="abiertos">Abiertos</option>
            <option value="todos">Todos</option>
            {ESTADOS.map((e) => <option key={e} value={e}>{ETIQUETA_ESTADO[e]}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-muted-foreground">Categoría</span>
          <select name="categoria" defaultValue={filtros.categoriaId} className={claseSelect}>
            <option value="">Todas</option>
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-muted-foreground">Asignado a</span>
          <select name="asignado" defaultValue={filtros.asignado} className={claseSelect}>
            <option value="">Cualquiera</option>
            <option value="mios">Mis tickets</option>
            <option value="sin">Sin asignar</option>
            {tecnicos.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
          </select>
        </label>
        <div className="flex gap-2">
          <Button type="submit">Filtrar</Button>
          <Link href="/bandeja" className={buttonVariants({ variant: "ghost" })}>Limpiar</Link>
        </div>
      </form>

      <p className="text-sm text-muted-foreground">{total} {total === 1 ? "ticket" : "tickets"}</p>

      {tickets.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card p-10 text-center">
          <p className="font-medium">No hay tickets con estos filtros</p>
        </div>
      ) : (
        <>
          {/* Escritorio: tabla */}
          <div className="hidden overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgb(15_23_42/0.04)] xl:block">
            <table className="w-full text-sm">
              <thead className="bg-muted/70 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Prioridad</th>
                  <th className="px-3 py-2 font-medium">Ticket</th>
                  <th className="px-3 py-2 font-medium">Estado</th>
                  <th className="px-3 py-2 font-medium">SLA solución</th>
                  <th className="px-3 py-2 font-medium">Asignado</th>
                  <th className="px-3 py-2"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {tickets.map((t) => (
                  <tr key={t.id} className="align-top hover:bg-muted/30">
                    <td className="px-3 py-3"><InsigniaPrioridad prioridad={t.prioridad} /></td>
                    <td className="max-w-xs px-3 py-3">
                      <Link href={`/tickets/${t.codigo}`} className="font-medium hover:text-primary hover:underline">{t.titulo}</Link>
                      <p className="text-xs text-muted-foreground">
                        <span className="font-mono">{t.codigo}</span> · {t.categoria.nombre} · {t.aulaUbicacion ?? "—"} · {t.solicitante.nombre}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <InsigniaEstado estado={t.estado} />
                      {t.nivelSoporte === "N2" && <p className="mt-1 text-xs text-muted-foreground">Nivel N2</p>}
                    </td>
                    <td className="px-3 py-3">
                      <Semaforo valor={t.semaforo} />
                      {t.venceSolucionEn && <p className="text-xs text-muted-foreground">{formatearFechaHora(t.venceSolucionEn)}</p>}
                    </td>
                    <td className="px-3 py-3">{t.tecnico?.nombre ?? <span className="text-muted-foreground">Sin asignar</span>}</td>
                    <td className="px-3 py-3 text-right">{t.puedoAsignarme && <BotonAsignarme codigo={t.codigo} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Celular: tarjetas */}
          <ul className="grid gap-3 md:grid-cols-2 xl:hidden">
            {tickets.map((t) => (
              <li key={t.id} className="grid gap-2 rounded-2xl border bg-card shadow-[0_1px_2px_rgb(15_23_42/0.04)] p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <InsigniaPrioridad prioridad={t.prioridad} />
                  <InsigniaEstado estado={t.estado} />
                  <Semaforo valor={t.semaforo} />
                </div>
                <Link href={`/tickets/${t.codigo}`} className="font-semibold hover:text-primary">{t.titulo}</Link>
                <p className="text-xs text-muted-foreground">
                  <span className="font-mono">{t.codigo}</span> · {t.categoria.nombre} · {t.aulaUbicacion ?? "—"}
                </p>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-muted-foreground">{t.tecnico?.nombre ?? "Sin asignar"}</span>
                  {t.puedoAsignarme && <BotonAsignarme codigo={t.codigo} />}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {paginas > 1 && (
        <nav aria-label="Páginas" className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Página {pagina} de {paginas}</span>
          <div className="flex gap-2">
            {pagina > 1 && <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={enlacePagina(pagina - 1)}>Anterior</Link>}
            {pagina < paginas && <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={enlacePagina(pagina + 1)}>Siguiente</Link>}
          </div>
        </nav>
      )}
    </div>
  );
}
