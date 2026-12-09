import { describe, expect, it } from "vitest";
import {
  esquemaNuevaSolicitud,
  esquemaNuevoIncidente,
  limpiarNombreArchivo,
  MAX_BYTES_ADJUNTO,
  validarAdjuntos,
  type ArchivoAValidar,
} from "@/lib/tickets/validacion";

const valido = {
  titulo: "Proyector no enciende",
  descripcion: "El proyector del aula 3B no prende desde la mañana.",
  categoriaId: "cat1",
  aulaUbicacion: "Aula 3B",
  urgencia: "ALTA",
  impacto: "MEDIO",
};

describe("formulario de incidente (HU-02)", () => {
  it("acepta un incidente completo", () => {
    expect(esquemaNuevoIncidente.safeParse(valido).success).toBe(true);
  });

  it("exige título, descripción, categoría, aula y urgencia", () => {
    for (const campo of ["titulo", "descripcion", "categoriaId", "aulaUbicacion", "urgencia", "impacto"]) {
      const r = esquemaNuevoIncidente.safeParse({ ...valido, [campo]: "" });
      expect(r.success, campo).toBe(false);
    }
  });

  it("rechaza una urgencia que no existe y recorta espacios", () => {
    expect(esquemaNuevoIncidente.safeParse({ ...valido, urgencia: "URGENTISIMA" }).success).toBe(false);
    const r = esquemaNuevoIncidente.parse({ ...valido, titulo: "   Proyector no enciende   " });
    expect(r.titulo).toBe("Proyector no enciende");
  });
});

const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]);
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
const archivo = (a: Partial<ArchivoAValidar>): ArchivoAValidar => ({
  nombre: "foto.png", tipo: "image/png", tamano: 1000, cabecera: png, ...a,
});

describe("adjuntos (HU-02): imágenes o PDF de hasta 10 MB", () => {
  it("acepta PDF, PNG y JPG", () => {
    expect(validarAdjuntos([
      archivo({ nombre: "guia.pdf", tipo: "application/pdf", cabecera: pdf }),
      archivo({}),
      archivo({ nombre: "foto.jpg", tipo: "image/jpeg", cabecera: jpg }),
    ])).toBeNull();
  });

  it("rechaza archivos de más de 10 MB", () => {
    expect(validarAdjuntos([archivo({ tamano: MAX_BYTES_ADJUNTO + 1 })])).toMatch(/10 MB/);
    expect(validarAdjuntos([archivo({ tamano: MAX_BYTES_ADJUNTO })])).toBeNull();
  });

  it("rechaza otros tipos y archivos renombrados", () => {
    expect(validarAdjuntos([archivo({ nombre: "virus.exe", tipo: "application/x-msdownload" })])).not.toBeNull();
    expect(validarAdjuntos([archivo({ nombre: "falso.pdf", tipo: "application/pdf", cabecera: png })])).toMatch(/dañado/);
  });

  it("acepta hasta 3 archivos", () => {
    expect(validarAdjuntos([archivo({}), archivo({}), archivo({}), archivo({})])).toMatch(/hasta 3/);
  });

  it("limpia el nombre del archivo", () => {
    expect(limpiarNombreArchivo("C:\\fakepath\\foto aula.png")).toBe("foto aula.png");
    expect(limpiarNombreArchivo("../../etc/passwd")).toBe("passwd");
    expect(limpiarNombreArchivo("..oculto<>.pdf")).toBe("oculto__.pdf");
  });
});

describe("solicitud del catálogo (HU-05)", () => {
  const solicitud = { servicioId: "s1", descripcion: "Instalar Audacity en la PC del aula.", aulaUbicacion: "Aula 3B", urgencia: "BAJA" };
  it("acepta una solicitud completa", () => {
    expect(esquemaNuevaSolicitud.safeParse(solicitud).success).toBe(true);
  });
  it("exige servicio, detalle, lugar y urgencia", () => {
    for (const campo of ["servicioId", "descripcion", "aulaUbicacion", "urgencia"]) {
      expect(esquemaNuevaSolicitud.safeParse({ ...solicitud, [campo]: "" }).success, campo).toBe(false);
    }
  });
});
