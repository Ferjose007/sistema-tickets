import type { Metadata } from "next";
import Link from "next/link";
import { requerirUsuario } from "@/lib/sesion";
import { FormularioNuevoProblema } from "../formularios";

export const metadata: Metadata = { title: "Nuevo problema" };

/** ?tickets=TK-…,TK-… precarga los incidentes a vincular. */
export default async function PaginaNuevoProblema({ searchParams }: PageProps<"/problemas/nuevo">) {
  await requerirUsuario(["JEFE_TI"]);
  const tickets = (await searchParams).tickets;
  return (
    <div className="grid max-w-3xl gap-6">
      <Link href="/problemas" className="text-sm text-muted-foreground hover:text-foreground">← Problemas</Link>
      <h1 className="text-2xl font-bold md:text-3xl">Nuevo problema</h1>
      <FormularioNuevoProblema codigosIniciales={typeof tickets === "string" ? tickets.slice(0, 500) : ""} />
    </div>
  );
}
