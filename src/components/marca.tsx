import { Headset } from "lucide-react";
import { cn } from "@/lib/utils";

/** Logotipo del sistema: ícono en un cuadro dorado + nombre. */
export function Marca({ claro = false, className }: { claro?: boolean; className?: string }) {
  return (
    <span className={cn("flex items-center gap-3", className)}>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-dorado text-dorado-foreground shadow-sm">
        <Headset className="size-5" aria-hidden />
      </span>
      <span className="grid leading-tight">
        <span className={cn("text-[10px] font-semibold uppercase tracking-[0.12em] whitespace-nowrap", claro ? "text-sidebar-foreground/70" : "text-primary")}>Euroamerican College</span>
        <span className={cn("font-bold whitespace-nowrap", claro ? "text-white" : "text-foreground")}>Mesa de Servicio TI</span>
      </span>
    </span>
  );
}

export function Avatar({ nombre, className }: { nombre: string; className?: string }) {
  const iniciales = nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
  return (
    <span aria-hidden className={cn("flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary", className)}>
      {iniciales}
    </span>
  );
}
