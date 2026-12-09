import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requerirUsuario } from "@/lib/sesion";
import { listarMisTickets } from "@/lib/tickets/servicio";
import { esTecnico, ETIQUETA_ESTADO, type EstadoTicket } from "@/lib/negocio/estados";
import { formatearFecha } from "@/lib/formato";
import { InsigniaEstado, InsigniaPrioridad } from "@/components/insignias";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Mis tickets" };

const ESTADOS = Object.keys(ETIQUETA_ESTADO) as EstadoTicket[];

export default async function PaginaMisTickets({ searchParams }: PageProps<"/tickets">) {
  const usuario = await requerirUsuario();
  if (esTecnico(usuario.rol)) redirect("/bandeja");

  const params = await searchParams;
  const estado = ESTADOS.find((e) => e === params.estado);
  const pagina = Math.max(1, Number(params.pagina) || 1);
  const { tickets, total, paginas, conteo } = await listarMisTickets(usuario, { estado, pagina });
  const totalGeneral = Object.values(conteo).reduce((a, b) => a + (b ?? 0), 0);

  const enlace = (p: { estado?: EstadoTicket; pagina?: number }) => {
    const q = new URLSearchParams();
    if (p.estado) q.set("estado", p.estado);
    if (p.pagina && p.pagina > 1) q.set("pagina", String(p.pagina));
    const s = q.toString();
    return s ? `/tickets?${s}` : "/tickets";
  };

  const filtros: { texto: string; estado?: EstadoTicket; n: number }[] = [
    { texto: "Todos", n: totalGeneral },
    ...ESTADOS.filter((e) => conteo[e]).map((e) => ({ texto: ETIQUETA_ESTADO[e], estado: e, n: conteo[e]! })),
  ];

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Mis tickets</h1>
          <p className="text-muted-foreground">Sigue el estado de tus incidentes y solicitudes.</p>
        </div>
        <Link href="/tickets/nuevo" className={buttonVariants()}>Reportar incidente</Link>
      </div>

      {totalGeneral > 0 && (
        <nav aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
          {filtros.map((f) => {
            const activo = f.estado === estado;
            return (
              <Link
                key={f.texto}
                href={enlace({ estado: f.estado })}
                aria-current={activo ? "page" : undefined}
                className={cn(
                  "rounded-full border bg-background px-3 py-1 text-sm transition-colors hover:bg-muted",
                  activo && "border-primary bg-primary text-primary-foreground hover:bg-primary/90",
                )}
              >
                {f.texto} <span className="opacity-70">{f.n}</span>
              </Link>
            );
          })}
        </nav>
      )}

      {tickets.length === 0 ? (
        <div className="rounded-xl border bg-background p-8 text-center">
          <p className="font-medium">{totalGeneral === 0 ? "Todavía no tienes tickets" : "No hay tickets con este estado"}</p>
          <p className="text-sm text-muted-foreground">
            {totalGeneral === 0 ? "Cuando algo falle en tu aula, repórtalo aquí y podrás seguir su atención." : "Prueba con otro filtro."}
          </p>
        </div>
      ) : (
        <ul className="grid gap-2">
          {tickets.map((t) => (
            <li key={t.codigo}>
              <Link
                href={`/tickets/${t.codigo}`}
                className="grid gap-2 rounded-xl border bg-background p-4 transition-colors hover:border-primary/40 sm:grid-cols-[1fr_auto] sm:items-center"
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs text-muted-foreground">
                    {t.codigo} · {t.tipo === "INCIDENTE" ? "Incidente" : "Solicitud"} · {t.servicio?.nombre ?? t.categoria.nombre}
                  </p>
                  <p className="truncate font-medium">{t.titulo}</p>
                  <p className="text-xs text-muted-foreground">Creado el {formatearFecha(t.creadoEn)}</p>
                </div>
                <div className="flex gap-2 sm:justify-end">
                  <InsigniaPrioridad prioridad={t.prioridad} />
                  <InsigniaEstado estado={t.estado} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {paginas > 1 && (
        <nav aria-label="Páginas" className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Página {pagina} de {paginas} · {total} tickets</span>
          <div className="flex gap-2">
            {pagina > 1 && <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={enlace({ estado, pagina: pagina - 1 })}>Anterior</Link>}
            {pagina < paginas && <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={enlace({ estado, pagina: pagina + 1 })}>Siguiente</Link>}
          </div>
        </nav>
      )}
    </div>
  );
}
