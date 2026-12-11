import type { Metadata } from "next";
import { requerirUsuario } from "@/lib/sesion";
import { categoriasActivas } from "@/lib/tickets/servicio";
import { FormularioIncidente } from "./formulario-incidente";

export const metadata: Metadata = { title: "Reportar incidente" };

export default async function PaginaNuevoIncidente() {
  await requerirUsuario(["DOCENTE"]);
  const categorias = await categoriasActivas();

  return (
    <div className="grid max-w-3xl gap-6">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">Reportar incidente</h1>
        <p className="text-muted-foreground">Algo dejó de funcionar. Para pedidos como instalar software o reservar el laboratorio, usa el catálogo de servicios.</p>
      </div>
      <FormularioIncidente categorias={categorias} />
    </div>
  );
}
