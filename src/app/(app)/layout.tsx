import { signOut } from "@/auth";
import { requerirUsuario } from "@/lib/sesion";
import { ETIQUETA_ROL, MENU } from "@/lib/navegacion";
import { MenuPrincipal } from "@/components/menu-principal";
import Link from "next/link";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { contarNoLeidas } from "@/lib/notificaciones";

export default async function LayoutApp({ children }: LayoutProps<"/">) {
  const usuario = await requerirUsuario();
  const noLeidas = await contarNoLeidas(usuario.id);
  const enlaces = MENU.filter((m) => m.roles.includes(usuario.rol)).map(({ href, texto }) => ({ href, texto }));

  async function cerrarSesion() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-primary">Euroamerican College</p>
            <p className="font-semibold">Mesa de Servicio TI</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/notificaciones"
              className="relative flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label={noLeidas > 0 ? `Notificaciones: ${noLeidas} sin leer` : "Notificaciones"}
            >
              <Bell className="size-5" aria-hidden />
              {noLeidas > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-semibold text-white">
                  {noLeidas > 99 ? "99+" : noLeidas}
                </span>
              )}
            </Link>
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium">{usuario.name}</p>
              <p className="text-xs text-muted-foreground">{ETIQUETA_ROL[usuario.rol]}</p>
            </div>
            <form action={cerrarSesion}>
              <Button type="submit" variant="outline" size="sm">Cerrar sesión</Button>
            </form>
          </div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-4 py-4 md:flex-row md:gap-8 md:py-8">
        <aside className="md:w-56 md:shrink-0">
          <MenuPrincipal enlaces={enlaces} />
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
