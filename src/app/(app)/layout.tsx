import Link from "next/link";
import { Bell } from "lucide-react";
import { signOut } from "@/auth";
import { requerirUsuario } from "@/lib/sesion";
import { ETIQUETA_ROL, MENU } from "@/lib/navegacion";
import { contarNoLeidas } from "@/lib/notificaciones";
import { MenuLateral, MenuMovil } from "@/components/menu-principal";
import { Avatar, Marca } from "@/components/marca";

const fechaHoy = () =>
  new Intl.DateTimeFormat("es-PE", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Lima" }).format(new Date());

export default async function LayoutApp({ children }: LayoutProps<"/">) {
  const usuario = await requerirUsuario();
  const noLeidas = await contarNoLeidas(usuario.id);
  const enlaces = MENU.filter((m) => m.roles.includes(usuario.rol)).map(({ href, texto }) => ({ href, texto }));
  const datos = { nombre: usuario.name, rol: ETIQUETA_ROL[usuario.rol] };

  async function cerrarSesion() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <div className="flex min-h-dvh">
      <MenuLateral enlaces={enlaces} usuario={datos} cerrarSesion={cerrarSesion} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border/70 bg-fondo/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 md:px-8">
            <div className="flex items-center gap-2 md:hidden">
              <MenuMovil enlaces={enlaces} usuario={datos} cerrarSesion={cerrarSesion} />
              <Link href="/" className="[&_span.grid>span:first-child]:hidden"><Marca /></Link>
            </div>
            <p className="hidden text-sm text-muted-foreground md:block">
              Hola, <span className="font-semibold text-foreground">{usuario.name.split(" ")[0]}</span> · <span className="first-letter:uppercase inline-block">{fechaHoy()}</span>
            </p>
            <div className="flex items-center gap-2">
              <Link
                href="/notificaciones"
                className="relative flex size-10 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-card hover:text-foreground hover:shadow-sm"
                aria-label={noLeidas > 0 ? `Notificaciones: ${noLeidas} sin leer` : "Notificaciones"}
              >
                <Bell className="size-5" aria-hidden />
                {noLeidas > 0 && (
                  <span className="absolute top-1 right-1 flex min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] leading-[18px] font-bold text-white ring-2 ring-fondo">
                    {noLeidas > 99 ? "99+" : noLeidas}
                  </span>
                )}
              </Link>
              <Avatar nombre={usuario.name} className="md:hidden" />
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
