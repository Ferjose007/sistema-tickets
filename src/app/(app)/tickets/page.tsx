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
import { ArrowRight, BookOpen, LayoutGrid, TriangleAlert } from "lucide-react";

const ACCESOS = [
  { href: "/tickets/nuevo", icono: TriangleAlert, titulo: "Reportar incidente", texto: "Algo dejó de funcionar" },
  { href: "/catalogo", icono: LayoutGrid, titulo: "Pedir un servicio", texto: "Instalaciones, préstamos, cuentas" },
  { href: "/conocimiento", icono: BookOpen, titulo: "Buscar una solución", texto: "Guías paso a paso" },
];
const EN_CURSO: EstadoTicket[] = ["NUEVO", "ASIGNADO", "EN_PROCESO", "EN_ESPERA", "ESCALADO_N2", "REABIERTO"];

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
  const enCurso = EN_CURSO.reduce((a, e) => a + (conteo[e] ?? 0), 0);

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
      {/* Bienvenida con resumen y accesos rápidos */}
      <section className="relative overflow-hidden rounded-3xl bg-sidebar p-6 text-sidebar-foreground shadow-lg md:p-8">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-primary/50 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-28 left-1/3 size-64 rounded-full bg-dorado/15 blur-3xl" />
        <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="grid gap-2">
            <p className="text-sm font-medium text-dorado">Mis tickets</p>
            <h1 className="text-2xl font-bold text-white md:text-3xl">¿En qué te ayudamos hoy, {usuario.name.split(" ")[0]}?</h1>
            <p className="max-w-xl">Reporta lo que falla en tu aula, pide un servicio o busca una solución rápida.</p>
          </div>
          <dl className="flex gap-3">
            <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/10">
              <dt className="text-xs">En atención</dt>
              <dd className="text-2xl font-bold text-white">{enCurso}</dd>
            </div>
            <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/10">
              <dt className="text-xs">Por confirmar</dt>
              <dd className="text-2xl font-bold text-dorado">{conteo.RESUELTO ?? 0}</dd>
            </div>
          </dl>
        </div>
        <div className="relative mt-6 grid gap-3 sm:grid-cols-3">
          {ACCESOS.map(({ href, icono: Icono, titulo, texto }) => (
            <Link key={href} href={href} className="group flex items-center gap-3 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10 transition-colors hover:bg-white/[0.12]">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-dorado text-dorado-foreground"><Icono className="size-5" aria-hidden /></span>
              <span className="grid min-w-0 leading-tight">
                <span className="font-semibold text-white">{titulo}</span>
                <span className="text-xs">{texto}</span>
              </span>
              <ArrowRight className="ml-auto size-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
            </Link>
          ))}
        </div>
      </section>

      <h2 className="text-lg font-bold">Historial de pedidos</h2>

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
                  "rounded-full border bg-card px-3.5 py-1.5 font-medium text-sm transition-colors hover:bg-muted",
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
        <div className="rounded-2xl border border-dashed bg-card p-10 text-center">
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
                className="grid gap-2 rounded-2xl border bg-card shadow-[0_1px_2px_rgb(15_23_42/0.04)] p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md sm:grid-cols-[1fr_auto] sm:items-center"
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
