import { requerirUsuario } from "@/lib/sesion";
import { PestanasAdmin } from "./pestanas-admin";

export default async function LayoutAdmin({ children }: LayoutProps<"/admin">) {
  await requerirUsuario(["JEFE_TI"]);
  return (
    <div className="grid gap-6">
      <div className="grid gap-4">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Administración</h1>
          <p className="text-muted-foreground">Configuración de la Mesa de Servicio TI.</p>
        </div>
        <PestanasAdmin />
      </div>
      {children}
    </div>
  );
}
