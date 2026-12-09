"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { formatearTamano } from "@/lib/formato";
import { MAX_ADJUNTOS, MAX_BYTES_ADJUNTO, TIPOS_PERMITIDOS } from "@/lib/tickets/validacion";

export function MensajeError({ texto, id }: { texto?: string; id: string }) {
  return texto ? <p id={id} className="text-sm text-destructive">{texto}</p> : null;
}

export interface Opcion {
  valor: string;
  titulo: string;
  ayuda: string;
}

/** Grupo de opciones en tarjetas (radio). Cómodo de tocar en el celular. */
export function OpcionesTarjeta({ nombre, opciones, valor, error }: { nombre: string; opciones: Opcion[]; valor?: string; error?: string }) {
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {opciones.map((o) => (
        <label
          key={o.valor}
          className={cn(
            "flex cursor-pointer gap-3 rounded-lg border bg-background p-3 text-sm transition-colors has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
            error && "border-destructive",
          )}
        >
          <input type="radio" name={nombre} value={o.valor} defaultChecked={valor === o.valor} className="mt-0.5 accent-primary" />
          <span>
            <span className="block font-medium">{o.titulo}</span>
            <span className="block text-muted-foreground">{o.ayuda}</span>
          </span>
        </label>
      ))}
    </div>
  );
}

/**
 * Campo de adjuntos con validación inmediata (tipo, tamaño y cantidad).
 * El servidor vuelve a validar todo, incluido el contenido real del archivo.
 */
export function CampoAdjuntos({
  ayuda,
  huboError,
  onCambioValidez,
}: {
  ayuda: string;
  /** El formulario volvió con error: el navegador borra los archivos elegidos */
  huboError: boolean;
  onCambioValidez: (valido: boolean) => void;
}) {
  const [archivos, setArchivos] = useState<File[]>([]);
  const [error, setError] = useState<string>();

  function alElegir(ev: React.ChangeEvent<HTMLInputElement>) {
    const lista = Array.from(ev.target.files ?? []);
    setArchivos(lista);
    const malo =
      lista.length > MAX_ADJUNTOS
        ? `Puedes adjuntar hasta ${MAX_ADJUNTOS} archivos.`
        : lista.find((f) => !(f.type in TIPOS_PERMITIDOS))
          ? "Solo se aceptan imágenes (JPG, PNG, WEBP, GIF) o PDF."
          : lista.find((f) => f.size > MAX_BYTES_ADJUNTO)
            ? "Cada archivo puede pesar hasta 10 MB."
            : undefined;
    setError(malo);
    onCambioValidez(!malo);
  }

  return (
    <div className="grid gap-2">
      <Label htmlFor="adjuntos">Adjuntos (opcional)</Label>
      <Input
        id="adjuntos"
        name="adjuntos"
        type="file"
        multiple
        accept={Object.keys(TIPOS_PERMITIDOS).join(",")}
        onChange={alElegir}
        aria-describedby="ayuda-adjuntos err-adjuntos"
      />
      <p id="ayuda-adjuntos" className="text-sm text-muted-foreground">
        Hasta {MAX_ADJUNTOS} imágenes o PDF de 10 MB cada uno. {ayuda}
        {huboError ? " Si había archivos, vuelve a elegirlos." : ""}
      </p>
      {archivos.length > 0 && (
        <ul className="text-sm text-muted-foreground">
          {archivos.map((f) => (
            <li key={f.name + f.size}>{f.name} · {formatearTamano(f.size)}</li>
          ))}
        </ul>
      )}
      <MensajeError id="err-adjuntos" texto={error} />
    </div>
  );
}
