"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MensajeError } from "@/components/campos-formulario";
import { ETIQUETA_ROL, type Rol } from "@/lib/navegacion";
import { ETIQUETA_NIVEL, NIVELES, ROLES } from "@/lib/negocio/administracion";
import {
  accionCrearUsuario,
  accionEditarUsuario,
  accionGuardarCategoria,
  accionGuardarServicio,
  type EstadoFormAdmin,
} from "./acciones-catalogos";

type Valores = Record<string, string | undefined>;

const claseSelect =
  "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";

function Avisos({ estado }: { estado: EstadoFormAdmin }) {
  if (estado.error) return <p role="alert" className="text-sm text-destructive">{estado.error}</p>;
  if (estado.ok && estado.mensaje) return <p role="status" className="text-sm text-emerald-700">{estado.mensaje}</p>;
  return null;
}

function Casilla({ nombre, etiqueta, ayuda, marcada }: { nombre: string; etiqueta: string; ayuda?: string; marcada: boolean }) {
  return (
    <label className="flex items-start gap-2 text-sm">
      <input type="checkbox" name={nombre} defaultChecked={marcada} className="mt-0.5 size-4 accent-primary" />
      <span>
        <span className="font-medium">{etiqueta}</span>
        {ayuda && <span className="block text-muted-foreground">{ayuda}</span>}
      </span>
    </label>
  );
}

// ---------- Usuarios ----------

export interface UsuarioForm {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  nivel: string | null;
  activo: boolean;
}

export function FormularioUsuario({ usuario, esPropio = false }: { usuario?: UsuarioForm; esPropio?: boolean }) {
  const accionBase = usuario ? accionEditarUsuario.bind(null, usuario.id) : accionCrearUsuario;
  const [estado, accion, enviando] = useActionState<EstadoFormAdmin, FormData>(accionBase, {});
  const v: Valores =
    estado.valores ??
    (usuario
      ? { nombre: usuario.nombre, email: usuario.email, rol: usuario.rol, nivel: usuario.nivel ?? "", activo: usuario.activo ? "on" : "" }
      : { activo: "on" });
  const e = estado.errores ?? {};
  // El rol decide si se muestra el nivel. React reinicia el formulario tras cada envío,
  // así que el estado se vuelve a tomar de lo que devolvió el servidor.
  const [rol, setRol] = useState<string>(v.rol ?? "DOCENTE");
  const [estadoPrevio, setEstadoPrevio] = useState(estado);
  const [respuestas, setRespuestas] = useState(0);
  if (estadoPrevio !== estado) {
    setEstadoPrevio(estado);
    setRol(v.rol ?? "DOCENTE");
    setRespuestas((n) => n + 1);
  }

  return (
    <form action={accion} className="grid gap-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="nombre">Nombre completo</Label>
          <Input id="nombre" name="nombre" defaultValue={v.nombre} maxLength={80} autoComplete="off" aria-invalid={!!e.nombre} aria-describedby="err-nombre" />
          <MensajeError id="err-nombre" texto={e.nombre} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="email">Correo institucional</Label>
          <Input id="email" name="email" type="email" defaultValue={v.email} maxLength={120} autoComplete="off" aria-invalid={!!e.email} aria-describedby="err-email" />
          <MensajeError id="err-email" texto={e.email} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="rol">Rol</Label>
          <select key={respuestas} id="rol" name="rol" defaultValue={rol} onChange={(ev) => setRol(ev.target.value)} className={claseSelect} aria-invalid={!!e.rol} aria-describedby="err-rol" disabled={esPropio}>
            {ROLES.map((r) => <option key={r} value={r}>{ETIQUETA_ROL[r]}</option>)}
          </select>
          {/* Un select deshabilitado no se envía: el propio jefe conserva su rol */}
          {esPropio && <input type="hidden" name="rol" value={rol} />}
          <MensajeError id="err-rol" texto={e.rol} />
        </div>
        {rol === "DOCENTE" && (
          <div className="grid gap-2">
            <Label htmlFor="nivel">Nivel educativo</Label>
            <select id="nivel" name="nivel" defaultValue={v.nivel ?? ""} className={claseSelect}>
              <option value="">Sin nivel</option>
              {NIVELES.map((n) => <option key={n} value={n}>{ETIQUETA_NIVEL[n]}</option>)}
            </select>
          </div>
        )}
        <div className="grid gap-2 sm:col-span-2">
          <Label htmlFor="password">{usuario ? "Nueva contraseña (opcional)" : "Contraseña inicial"}</Label>
          <Input id="password" name="password" type="password" autoComplete="new-password" maxLength={72} className="sm:max-w-sm" aria-invalid={!!e.password} aria-describedby="err-password ayuda-password" />
          <p id="ayuda-password" className="text-sm text-muted-foreground">
            Mínimo 8 caracteres, con letras y números.{usuario && " Déjala vacía para mantener la actual."} Entrégala al usuario por un canal seguro.
          </p>
          <MensajeError id="err-password" texto={e.password} />
        </div>
      </div>

      {esPropio ? (
        <input type="hidden" name="activo" value="on" />
      ) : (
        <Casilla
          nombre="activo"
          etiqueta="Cuenta activa"
          ayuda="Una cuenta inactiva no puede iniciar sesión. Sus tickets abiertos vuelven a la cola para que otro técnico los tome."
          marcada={v.activo === "on"}
        />
      )}

      <Avisos estado={estado} />
      <div>
        <Button type="submit" disabled={enviando}>{enviando ? "Guardando…" : usuario ? "Guardar cambios" : "Crear usuario"}</Button>
      </div>
    </form>
  );
}

// ---------- Categorías ----------

export interface CategoriaForm {
  id: string;
  nombre: string;
  descripcion: string | null;
  activa: boolean;
}

export function FormularioCategoria({ categoria }: { categoria?: CategoriaForm }) {
  const [estado, accion, enviando] = useActionState<EstadoFormAdmin, FormData>(accionGuardarCategoria.bind(null, categoria?.id ?? null), {});
  const v: Valores = estado.valores ?? (categoria ? { nombre: categoria.nombre, descripcion: categoria.descripcion ?? "", activa: categoria.activa ? "on" : "" } : { activa: "on" });
  const e = estado.errores ?? {};
  const pre = categoria ? `cat-${categoria.id}` : "cat-nueva";

  return (
    <form action={accion} className="grid gap-3" noValidate aria-label={categoria ? `Categoría ${categoria.nombre}` : "Nueva categoría"}>
      <div className="grid gap-3 md:grid-cols-[14rem_1fr]">
        <div className="grid gap-1.5">
          <Label htmlFor={`${pre}-nombre`}>Nombre</Label>
          <Input id={`${pre}-nombre`} name="nombre" defaultValue={v.nombre} maxLength={60} aria-invalid={!!e.nombre} aria-describedby={`${pre}-err-nombre`} />
          <MensajeError id={`${pre}-err-nombre`} texto={e.nombre} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`${pre}-descripcion`}>Descripción (opcional)</Label>
          <Input id={`${pre}-descripcion`} name="descripcion" defaultValue={v.descripcion} maxLength={500} placeholder="Qué incluye esta categoría" aria-invalid={!!e.descripcion} aria-describedby={`${pre}-err-descripcion`} />
          <MensajeError id={`${pre}-err-descripcion`} texto={e.descripcion} />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Casilla nombre="activa" etiqueta="Activa" marcada={v.activa === "on"} />
        <Button type="submit" size="sm" variant={categoria ? "outline" : "default"} disabled={enviando}>
          {enviando ? "Guardando…" : categoria ? "Guardar" : "Agregar categoría"}
        </Button>
      </div>
      <Avisos estado={estado} />
    </form>
  );
}

// ---------- Catálogo de servicios ----------

export interface ServicioForm {
  id: string;
  nombre: string;
  descripcion: string | null;
  categoriaId: string;
  activo: boolean;
}

export function FormularioServicio({ servicio, categorias }: { servicio?: ServicioForm; categorias: { id: string; nombre: string; activa: boolean }[] }) {
  const [estado, accion, enviando] = useActionState<EstadoFormAdmin, FormData>(accionGuardarServicio.bind(null, servicio?.id ?? null), {});
  const v: Valores =
    estado.valores ??
    (servicio
      ? { nombre: servicio.nombre, descripcion: servicio.descripcion ?? "", categoriaId: servicio.categoriaId, activo: servicio.activo ? "on" : "" }
      : { activo: "on", categoriaId: "" });
  const e = estado.errores ?? {};
  const pre = servicio ? `srv-${servicio.id}` : "srv-nuevo";

  return (
    <form action={accion} className="grid gap-3" noValidate aria-label={servicio ? `Servicio ${servicio.nombre}` : "Nuevo servicio"}>
      <div className="grid gap-3 md:grid-cols-[1fr_14rem]">
        <div className="grid gap-1.5">
          <Label htmlFor={`${pre}-nombre`}>Nombre del servicio</Label>
          <Input id={`${pre}-nombre`} name="nombre" defaultValue={v.nombre} maxLength={80} aria-invalid={!!e.nombre} aria-describedby={`${pre}-err-nombre`} />
          <MensajeError id={`${pre}-err-nombre`} texto={e.nombre} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`${pre}-categoria`}>Categoría</Label>
          <select id={`${pre}-categoria`} name="categoriaId" defaultValue={v.categoriaId} className={claseSelect} aria-invalid={!!e.categoriaId} aria-describedby={`${pre}-err-categoria`}>
            <option value="" disabled>Elige una categoría</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}{c.activa ? "" : " (inactiva)"}</option>
            ))}
          </select>
          <MensajeError id={`${pre}-err-categoria`} texto={e.categoriaId} />
        </div>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={`${pre}-descripcion`}>Descripción para el docente (opcional)</Label>
        <Textarea id={`${pre}-descripcion`} name="descripcion" defaultValue={v.descripcion} rows={2} maxLength={500} placeholder="Qué incluye y qué debe indicar el docente al pedirlo" aria-invalid={!!e.descripcion} aria-describedby={`${pre}-err-descripcion`} />
        <MensajeError id={`${pre}-err-descripcion`} texto={e.descripcion} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Casilla nombre="activo" etiqueta="Visible en el catálogo" marcada={v.activo === "on"} />
        <Button type="submit" size="sm" variant={servicio ? "outline" : "default"} disabled={enviando}>
          {enviando ? "Guardando…" : servicio ? "Guardar" : "Agregar servicio"}
        </Button>
      </div>
      <Avisos estado={estado} />
    </form>
  );
}
