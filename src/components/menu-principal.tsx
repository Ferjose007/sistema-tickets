"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen, ChartColumnBig, Inbox, LayoutGrid, LogOut, Menu, Puzzle, Settings, Ticket, TriangleAlert, type LucideIcon,
} from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, Marca } from "@/components/marca";
import { cn } from "@/lib/utils";

export interface Enlace {
  href: string;
  texto: string;
}

const ICONOS: Record<string, LucideIcon> = {
  "/tickets": Ticket,
  "/tickets/nuevo": TriangleAlert,
  "/catalogo": LayoutGrid,
  "/bandeja": Inbox,
  "/conocimiento": BookOpen,
  "/problemas": Puzzle,
  "/panel": ChartColumnBig,
  "/admin": Settings,
};

/** El enlace activo es el más largo que coincide con la ruta (así /tickets/nuevo no marca /tickets). */
function useActivo(enlaces: Enlace[]) {
  const ruta = usePathname();
  return enlaces
    .filter((e) => ruta === e.href || ruta.startsWith(e.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

function Lista({ enlaces, activo, onNavegar }: { enlaces: Enlace[]; activo?: string; onNavegar?: () => void }) {
  return (
    <nav aria-label="Menú principal" className="grid gap-1">
      {enlaces.map((e) => {
        const Icono = ICONOS[e.href] ?? Ticket;
        const esActivo = activo === e.href;
        return (
          <Link
            key={e.href}
            href={e.href}
            aria-current={esActivo ? "page" : undefined}
            onClick={onNavegar}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-white",
              esActivo && "bg-sidebar-accent text-white shadow-[inset_3px_0_0_var(--dorado)]",
            )}
          >
            <Icono className={cn("size-[18px] shrink-0 opacity-70 group-hover:opacity-100", esActivo && "text-dorado opacity-100")} aria-hidden />
            {e.texto}
          </Link>
        );
      })}
    </nav>
  );
}

interface Props {
  enlaces: Enlace[];
  usuario: { nombre: string; rol: string };
  cerrarSesion: () => Promise<void>;
}

function PiePanel({ usuario, cerrarSesion }: Omit<Props, "enlaces">) {
  return (
    <div className="mt-auto grid gap-3 border-t border-sidebar-border pt-4">
      <div className="flex items-center gap-3 px-1">
        <Avatar nombre={usuario.nombre} className="bg-white/10 text-white" />
        <span className="grid min-w-0 leading-tight">
          <span className="truncate text-sm font-semibold text-white">{usuario.nombre}</span>
          <span className="text-xs text-sidebar-foreground/80">{usuario.rol}</span>
        </span>
      </div>
      <form action={cerrarSesion}>
        <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-white">
          <LogOut className="size-[18px] opacity-70" aria-hidden />
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}

/** Menú lateral fijo (escritorio). */
export function MenuLateral({ enlaces, usuario, cerrarSesion }: Props) {
  const activo = useActivo(enlaces);
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-8 bg-sidebar p-4 md:flex">
      <Link href="/" className="rounded-xl px-1 pt-2"><Marca claro /></Link>
      <Lista enlaces={enlaces} activo={activo} />
      <PiePanel usuario={usuario} cerrarSesion={cerrarSesion} />
    </aside>
  );
}

/** Botón y panel deslizable con el menú (celular). */
export function MenuMovil({ enlaces, usuario, cerrarSesion }: Props) {
  const activo = useActivo(enlaces);
  const [abierto, setAbierto] = useState(false);

  return (
    <Sheet open={abierto} onOpenChange={setAbierto}>
      <SheetTrigger className="flex size-10 items-center justify-center rounded-xl text-foreground hover:bg-muted md:hidden" aria-label="Abrir el menú">
        <Menu className="size-5" aria-hidden />
      </SheetTrigger>
      <SheetContent side="left" className="w-72 gap-8 border-none bg-sidebar p-4 text-sidebar-foreground [&_[data-slot=sheet-close]]:text-white">
        <SheetTitle className="sr-only">Menú</SheetTitle>
        <div className="px-1 pt-2"><Marca claro /></div>
        <Lista enlaces={enlaces} activo={activo} onNavegar={() => setAbierto(false)} />
        <PiePanel usuario={usuario} cerrarSesion={cerrarSesion} />
      </SheetContent>
    </Sheet>
  );
}
