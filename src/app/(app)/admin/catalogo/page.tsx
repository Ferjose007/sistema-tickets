import type { Metadata } from "next";
import { requerirUsuario } from "@/lib/sesion";
import { listarCategorias, listarServicios } from "@/lib/administracion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormularioServicio } from "../formularios-admin";

export const metadata: Metadata = { title: "Catálogo de servicios" };

export default async function PaginaCatalogoAdmin() {
  await requerirUsuario(["JEFE_TI"]);
  const [servicios, todas] = await Promise.all([listarServicios(), listarCategorias()]);
  const categorias = todas.map(({ id, nombre, activa }) => ({ id, nombre, activa }));

  return (
    <div className="grid gap-5">
      <Card>
        <CardHeader>
          <CardTitle>Nuevo servicio</CardTitle>
          <CardDescription>Los docentes eligen estos servicios en el catálogo para crear una solicitud.</CardDescription>
        </CardHeader>
        <CardContent>
          <FormularioServicio categorias={categorias.filter((c) => c.activa)} />
        </CardContent>
      </Card>

      <div className="grid gap-3">
        <h2 className="text-lg font-semibold">Servicios ({servicios.length})</h2>
        <p className="text-sm text-muted-foreground">Un servicio oculto deja de aparecer en el catálogo; las solicitudes ya creadas no cambian.</p>
        <ul className="grid gap-3">
          {servicios.map((s) => (
            <li key={s.id} className="grid gap-2 rounded-2xl border bg-card p-4 shadow-[0_1px_2px_rgb(15_23_42/0.04)]">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {!s.activo && <Badge variant="destructive">Oculto</Badge>}
                {s.activo && !s.categoria.activa && <Badge variant="destructive">Su categoría está inactiva</Badge>}
                <span>{s._count.tickets} {s._count.tickets === 1 ? "solicitud" : "solicitudes"}</span>
              </div>
              <FormularioServicio servicio={s} categorias={categorias} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
