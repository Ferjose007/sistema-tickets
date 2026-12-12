import type { Metadata } from "next";
import { requerirUsuario } from "@/lib/sesion";
import { listarCategorias } from "@/lib/administracion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormularioCategoria } from "../formularios-admin";

export const metadata: Metadata = { title: "Categorías" };

export default async function PaginaCategorias() {
  await requerirUsuario(["JEFE_TI"]);
  const categorias = await listarCategorias();

  return (
    <div className="grid gap-5">
      <Card>
        <CardHeader>
          <CardTitle>Nueva categoría</CardTitle>
          <CardDescription>Las categorías clasifican los incidentes y agrupan los servicios del catálogo.</CardDescription>
        </CardHeader>
        <CardContent>
          <FormularioCategoria />
        </CardContent>
      </Card>

      <div className="grid gap-3">
        <h2 className="text-lg font-semibold">Categorías ({categorias.length})</h2>
        <p className="text-sm text-muted-foreground">
          Una categoría inactiva deja de aparecer al reportar incidentes y al escribir artículos, y sus servicios salen del catálogo; los tickets que ya la usan no cambian.
        </p>
        <ul className="grid gap-3">
          {categorias.map((c) => (
            <li key={c.id} className="grid gap-2 rounded-2xl border bg-card p-4 shadow-[0_1px_2px_rgb(15_23_42/0.04)]">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {!c.activa && <Badge variant="destructive">Inactiva</Badge>}
                <span>{c._count.tickets} {c._count.tickets === 1 ? "ticket" : "tickets"} · {c._count.servicios} {c._count.servicios === 1 ? "servicio" : "servicios"}</span>
              </div>
              <FormularioCategoria categoria={c} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
