"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const PESTANAS = [
  { href: "/admin", texto: "SLA" },
  { href: "/admin/usuarios", texto: "Usuarios" },
  { href: "/admin/categorias", texto: "Categorías" },
  { href: "/admin/catalogo", texto: "Catálogo de servicios" },
];

export function PestanasAdmin() {
  const ruta = usePathname();
  // La pestaña activa es la de prefijo más largo que coincide (así /admin no marca las demás)
  const activa = PESTANAS.filter((p) => ruta === p.href || ruta.startsWith(p.href + "/")).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav aria-label="Secciones de administración" className="flex flex-wrap gap-2">
      {PESTANAS.map((p) => (
        <Link
          key={p.href}
          href={p.href}
          aria-current={activa === p.href ? "page" : undefined}
          className={cn(
            "rounded-full border px-3.5 py-1.5 text-sm font-medium",
            activa === p.href ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/40 hover:text-primary",
          )}
        >
          {p.texto}
        </Link>
      ))}
    </nav>
  );
}
