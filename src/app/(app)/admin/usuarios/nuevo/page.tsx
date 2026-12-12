import type { Metadata } from "next";
import Link from "next/link";
import { requerirUsuario } from "@/lib/sesion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormularioUsuario } from "../../formularios-admin";

export const metadata: Metadata = { title: "Nuevo usuario" };

export default async function PaginaNuevoUsuario() {
  await requerirUsuario(["JEFE_TI"]);
  return (
    <div className="grid max-w-3xl gap-4">
      <Link href="/admin/usuarios" className="text-sm text-muted-foreground hover:text-foreground">← Usuarios</Link>
      <Card>
        <CardHeader>
          <CardTitle>Nuevo usuario</CardTitle>
        </CardHeader>
        <CardContent>
          <FormularioUsuario />
        </CardContent>
      </Card>
    </div>
  );
}
