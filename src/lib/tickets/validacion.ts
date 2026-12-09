// Validación de entradas de tickets (HU-02, HU-03). Sin dependencias del servidor: se prueba con Vitest.

import { z } from "zod";

export const MAX_ADJUNTOS = 3;
export const MAX_BYTES_ADJUNTO = 10 * 1024 * 1024; // 10 MB

export const TIPOS_PERMITIDOS = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
} as const;
export type TipoPermitido = keyof typeof TIPOS_PERMITIDOS;

export const esquemaNuevoIncidente = z.object({
  titulo: z
    .string()
    .trim()
    .min(5, { error: "El título debe tener al menos 5 caracteres." })
    .max(120, { error: "El título puede tener hasta 120 caracteres." }),
  descripcion: z
    .string()
    .trim()
    .min(10, { error: "Describe el problema con al menos 10 caracteres." })
    .max(4000, { error: "La descripción puede tener hasta 4000 caracteres." }),
  categoriaId: z.string().min(1, { error: "Elige una categoría." }),
  aulaUbicacion: z
    .string()
    .trim()
    .min(2, { error: "Indica el aula o el lugar." })
    .max(80, { error: "El aula o el lugar puede tener hasta 80 caracteres." }),
  urgencia: z.enum(["ALTA", "MEDIA", "BAJA"], { error: "Elige la urgencia." }),
  // El docente indica a quiénes afecta; el técnico N1 confirma o ajusta el impacto (5.1)
  impacto: z.enum(["ALTO", "MEDIO", "BAJO"], { error: "Indica a quiénes afecta el problema." }),
});
export type NuevoIncidente = z.infer<typeof esquemaNuevoIncidente>;

// Solicitud del catálogo (HU-05): el título y la categoría salen del servicio elegido
export const esquemaNuevaSolicitud = z.object({
  servicioId: z.string().min(1, { error: "Elige un servicio." }),
  descripcion: z
    .string()
    .trim()
    .min(10, { error: "Cuéntanos qué necesitas con al menos 10 caracteres." })
    .max(4000, { error: "El detalle puede tener hasta 4000 caracteres." }),
  aulaUbicacion: esquemaNuevoIncidente.shape.aulaUbicacion,
  urgencia: z.enum(["ALTA", "MEDIA", "BAJA"], { error: "Indica para cuándo lo necesitas." }),
});
export type NuevaSolicitud = z.infer<typeof esquemaNuevaSolicitud>;

export const esquemaComentario = z.object({
  texto: z
    .string()
    .trim()
    .min(1, { error: "Escribe un comentario." })
    .max(2000, { error: "El comentario puede tener hasta 2000 caracteres." }),
});

/** Primeros bytes de cada formato: así no basta con renombrar un archivo para subirlo. */
function coincideFirma(tipo: TipoPermitido, b: Uint8Array): boolean {
  const empieza = (...bytes: number[]) => bytes.every((v, i) => b[i] === v);
  switch (tipo) {
    case "application/pdf":
      return empieza(0x25, 0x50, 0x44, 0x46); // %PDF
    case "image/jpeg":
      return empieza(0xff, 0xd8, 0xff);
    case "image/png":
      return empieza(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
    case "image/gif":
      return empieza(0x47, 0x49, 0x46, 0x38); // GIF8
    case "image/webp":
      return empieza(0x52, 0x49, 0x46, 0x46) && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50;
  }
}

export interface ArchivoAValidar {
  nombre: string;
  tipo: string;
  tamano: number;
  /** Primeros bytes del archivo (con 16 basta) */
  cabecera: Uint8Array;
}

/** Devuelve el mensaje de error, o null si los archivos son válidos. */
export function validarAdjuntos(archivos: ArchivoAValidar[]): string | null {
  if (archivos.length > MAX_ADJUNTOS) {
    return `Puedes adjuntar hasta ${MAX_ADJUNTOS} archivos.`;
  }
  for (const a of archivos) {
    if (!(a.tipo in TIPOS_PERMITIDOS)) {
      return `"${a.nombre}" no es una imagen ni un PDF.`;
    }
    if (a.tamano > MAX_BYTES_ADJUNTO) {
      return `"${a.nombre}" pesa más de 10 MB.`;
    }
    if (a.tamano === 0 || !coincideFirma(a.tipo as TipoPermitido, a.cabecera)) {
      return `"${a.nombre}" está dañado o no es realmente una imagen o un PDF.`;
    }
  }
  return null;
}

/** Nombre seguro para mostrar y guardar: sin rutas ni caracteres raros. */
export function limpiarNombreArchivo(nombre: string): string {
  const base = nombre.split(/[\\/]/).pop() ?? "archivo";
  const limpio = base.normalize("NFKC").replace(/[^\p{L}\p{N}._ -]/gu, "_").replace(/^\.+/, "").trim();
  return (limpio || "archivo").slice(0, 120);
}

export const esquemaCalificacion = z.object({
  nota: z.coerce.number({ error: "Elige de 1 a 5 estrellas." }).int().min(1, { error: "Elige de 1 a 5 estrellas." }).max(5, { error: "Elige de 1 a 5 estrellas." }),
  comentario: z.string().trim().max(1000, { error: "Máximo 1000 caracteres." }).transform((s) => s || null),
});
