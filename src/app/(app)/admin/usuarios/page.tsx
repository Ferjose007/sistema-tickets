import type { Metadata } from "next";
import Link from "next/link";
import { requerirUsuario } from "@/lib/sesion";
import { listarUsuarios, type FiltrosUsuarios } from "@/lib/administracion";
import { ETIQUETA_ROL, type Rol } from "@/lib/navegacion";
import { ETIQUETA_NIVEL, ROLES, type Nivel } from "@/lib/negocio/administracion";
import { formatearFecha } from "@/lib/formato";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const metadata: Metadata = { title: "Usuarios" };

const claseSelect =
  "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export default async function PaginaUsuarios({ searchParams }: PageProps<"/admin/usuarios">) {
  await requerirUsuario(["JEFE_TI"]);
  const sp = await searchParams;
  const texto = (v: string | string[] | undefined) => (typeof v === "string" ? v.slice(0, 100) : "");
  const rol = ROLES.includes(texto(sp.rol) as Rol) ? texto(sp.rol) : "";
  const estado = (["activos", "inactivos", "todos"] as const).find((e) => e === sp.estado) ?? "activos";
  const filtros: FiltrosUsuarios = { q: texto(sp.q), rol, estado };
  const usuarios = await listarUsuarios(filtros);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-muted-foreground">Cuentas de docentes, técnicos y jefatura. Desactiva una cuenta en lugar de borrarla: su historial se conserva.</p>
        <Link href="/admin/usuarios/nuevo" className={buttonVariants()}>Nuevo usuario</Link>
      </div>

      <form className="grid gap-3 rounded-2xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[1fr_12rem_10rem_auto] lg:items-end" role="search">
        <div className="grid gap-1.5">
          <Label htmlFor="q">Buscar</Label>
          <Input id="q" name="q" defaultValue={filtros.q} placeholder="Nombre o correo" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="rol">Rol</Label>
          <select id="rol" name="rol" defaultValue={rol} className={claseSelect}>
            <option value="">Todos</option>
            {ROLES.map((r) => <option key={r} value={r}>{ETIQUETA_ROL[r]}</option>)}
          </select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="estado">Estado</Label>
          <select id="estado" name="estado" defaultValue={estado} className={claseSelect}>
            <option value="activos">Activos</option>
            <option value="inactivos">Inactivos</option>
            <option value="todos">Todos</option>
          </select>
        </div>
        <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
          <Button type="submit">Filtrar</Button>
          <Link href="/admin/usuarios" className={buttonVariants({ variant: "ghost" })}>Limpiar</Link>
        </div>
      </form>

      <p className="text-sm text-muted-foreground">{usuarios.length} {usuarios.length === 1 ? "usuario" : "usuarios"}</p>

      {usuarios.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-card p-10 text-center text-muted-foreground">No hay usuarios con esos filtros.</p>
      ) : (
        <ul className="grid gap-2">
          {usuarios.map((u) => (
            <li key={u.id}>
              <Link
                href={`/admin/usuarios/${u.id}`}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-2xl border bg-card p-4 shadow-[0_1px_2px_rgb(15_23_42/0.04)] hover:border-primary/40 hover:shadow-md"
              >
                <span className="grid">
                  <span className="font-medium">{u.nombre}</span>
                  <span className="text-sm text-muted-foreground">{u.email}</span>
                </span>
                <span className="flex flex-wrap items-center gap-2 text-sm">
                  <Badge variant="secondary">{ETIQUETA_ROL[u.rol as Rol]}</Badge>
                  {u.nivel && <Badge variant="outline">{ETIQUETA_NIVEL[u.nivel as Nivel]}</Badge>}
                  {!u.activo && <Badge variant="destructive">Inactivo</Badge>}
                  <span className="text-xs text-muted-foreground">Desde {formatearFecha(u.creadoEn)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
