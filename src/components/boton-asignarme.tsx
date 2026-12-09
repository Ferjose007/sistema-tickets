"use client";

import { useActionState } from "react";
import { accionAsignarme, type EstadoAccion } from "@/app/(app)/tickets/[codigo]/acciones-atencion";
import { Button } from "@/components/ui/button";

export function BotonAsignarme({ codigo, size = "sm" }: { codigo: string; size?: "sm" | "default" }) {
  const [estado, accion, enviando] = useActionState<EstadoAccion>(accionAsignarme.bind(null, codigo), {});
  return (
    <form action={accion} className="grid justify-items-end gap-1">
      <Button type="submit" size={size} variant="outline" disabled={enviando}>
        {enviando ? "Asignando…" : "Asignarme"}
      </Button>
      {estado.error && <p role="alert" className="text-xs text-destructive">{estado.error}</p>}
    </form>
  );
}
