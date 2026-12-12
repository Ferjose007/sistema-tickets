import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requerirUsuario } from "@/lib/sesion";
import { obtenerUsuario } from "@/lib/administracion";
import type { Rol } from "@/lib/navegacion";
import { formatearFecha } from "@/lib/formato";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormularioUsuario } from "../../formularios-admin";

export const metadata: Metadata = { title: "Usuario" };

export default async function PaginaUsuario({ params, searchParams }: PageProps<"/admin/usuarios/[id]">) {
  const actor = await requerirUsuario(["JEFE_TI"]);
  const { id } = await params;
  const u = await obtenerUsuario(id);
  if (!u) notFound();
  const creado = (await searchParams).creado === "1";
  const esPropio = actor.id === u.id;

  return (
    <div className="grid max-w-3xl gap-4">
      <Link href="/admin/usuarios" className="text-sm text-muted-foreground hover:text-foreground">← Usuarios</Link>
      {creado && <Alert><AlertDescription>Usuario creado. Ya puede iniciar sesión con su correo y la contraseña inicial.</AlertDescription></Alert>}
      <Card>
        <CardHeader>
          <CardTitle>{u.nombre}</CardTitle>
          <CardDescription>
            Registrado el {formatearFecha(u.creadoEn)}.
            {esPropio && " Es tu cuenta: no puedes desactivarla ni cambiar tu rol."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FormularioUsuario usuario={{ ...u, rol: u.rol as Rol }} esPropio={esPropio} />
        </CardContent>
      </Card>
    </div>
  );
}
