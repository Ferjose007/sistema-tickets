import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Dónde se guardan los adjuntos. En desarrollo es una carpeta local (UPLOADS_DIR);
 * para pasar a la nube (S3, Azure Blob, Google Cloud Storage) basta con otra
 * implementación de esta interfaz.
 */
export interface Almacenamiento {
  guardar(clave: string, datos: Uint8Array): Promise<void>;
  leer(clave: string): Promise<Buffer>;
  eliminar(clave: string): Promise<void>;
}

class AlmacenamientoLocal implements Almacenamiento {
  private readonly raiz = path.resolve(/*turbopackIgnore: true*/ process.env.UPLOADS_DIR ?? "./uploads");

  private ruta(clave: string) {
    const destino = path.resolve(/*turbopackIgnore: true*/ this.raiz, clave);
    if (!destino.startsWith(this.raiz + path.sep)) throw new Error("Clave de archivo inválida");
    return destino;
  }

  async guardar(clave: string, datos: Uint8Array) {
    const destino = this.ruta(clave);
    await mkdir(path.dirname(destino), { recursive: true });
    await writeFile(destino, datos);
  }

  leer(clave: string) {
    return readFile(this.ruta(clave));
  }

  async eliminar(clave: string) {
    await rm(this.ruta(clave), { force: true });
  }
}

export const almacenamiento: Almacenamiento = new AlmacenamientoLocal();
