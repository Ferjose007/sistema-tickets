"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function MenuPrincipal({ enlaces }: { enlaces: { href: string; texto: string }[] }) {
  const ruta = usePathname();
  // El enlace activo es el más largo que coincide con la ruta (así /tickets/nuevo no marca /tickets)
  const activo = enlaces
    .filter((e) => ruta === e.href || ruta.startsWith(e.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  // En el celular el menú es una barra horizontal: deja visible la opción activa
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    navRef.current
      ?.querySelector<HTMLElement>("[aria-current=page]")
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [activo]);

  return (
    <nav
      ref={navRef}
      aria-label="Menú principal"
      className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-col md:overflow-visible md:px-0"
    >
      {enlaces.map((e) => (
        <Link
          key={e.href}
          href={e.href}
          aria-current={activo === e.href ? "page" : undefined}
          className={cn(
            "whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
            activo === e.href && "bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary",
          )}
        >
          {e.texto}
        </Link>
      ))}
    </nav>
  );
}
