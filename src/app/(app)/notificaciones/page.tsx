import type { Metadata } from "next";
import Link from "next/link";
import { requerirUsuario } from "@/lib/sesion";
import { listarNotificaciones } from "@/lib/notificaciones";
import { formatearFechaHora } from "@/lib/formato";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { accionMarcarTodasLeidas } from "./actions";

export const metadata: Metadata = { title: "Notificaciones" };

export default async function PaginaNotificaciones({ searchParams }: PageProps<"/notificaciones">) {
  const usuario = await requerirUsuario();
  const pagina = Math.max(1, Number((await searchParams).pagina) || 1);
  const { items, paginas } = await listarNotificaciones(usuario.id, pagina);
  const hayNoLeidas = items.some((n) => !n.leida);

  return (
    <div className="grid max-w-3xl gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Notificaciones</h1>
          <p className="text-muted-foreground">Los cambios en tus tickets. Los más importantes también te llegan por correo.</p>
        </div>
        {hayNoLeidas && (
          <form action={accionMarcarTodasLeidas}>
            <Button type="submit" variant="outline" size="sm">Marcar todas como leídas</Button>
          </form>
        )}
      </div>

      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-card p-10 text-center text-muted-foreground">No tienes notificaciones.</p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgb(15_23_42/0.04)]">
          {items.map((n) => (
            <li key={n.id}>
              <a
                href={`/notificaciones/${n.id}`}
                className={cn("flex gap-3 p-4 transition-colors hover:bg-muted/50", !n.leida && "bg-primary/5")}
              >
                <span
                  className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.leida ? "bg-transparent" : "bg-primary")}
                  aria-label={n.leida ? undefined : "No leída"}
                />
                <span className="grid gap-0.5">
                  <span className={cn("text-sm", !n.leida && "font-medium")}>{n.mensaje}</span>
                  <span className="text-xs text-muted-foreground">{formatearFechaHora(n.creadoEn)}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}

      {paginas > 1 && (
        <nav aria-label="Páginas" className="flex justify-end gap-2">
          {pagina > 1 && <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={`/notificaciones?pagina=${pagina - 1}`}>Anterior</Link>}
          {pagina < paginas && <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={`/notificaciones?pagina=${pagina + 1}`}>Siguiente</Link>}
        </nav>
      )}
    </div>
  );
}
