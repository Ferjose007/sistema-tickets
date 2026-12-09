// Tareas periódicas del servidor (se inician desde src/instrumentation.ts).
// En un hosting sin servidor permanente, usa en su lugar POST /api/tareas/cierre-automatico desde un cron.
import { cerrarResueltosSinRespuesta } from "@/lib/tickets/tareas";

const CADA_MINUTOS = 15;
const global_ = globalThis as unknown as { tareasIniciadas?: boolean };

async function ejecutar() {
  try {
    const cerrados = await cerrarResueltosSinRespuesta();
    if (cerrados.length) console.info(`[tareas] Cierre automático: ${cerrados.join(", ")}`);
  } catch (e) {
    console.error("[tareas] Falló el cierre automático:", e);
  }
}

export function iniciarTareasProgramadas() {
  if (global_.tareasIniciadas) return; // evita duplicarlas al recargar en desarrollo
  global_.tareasIniciadas = true;
  setTimeout(ejecutar, 10_000);
  setInterval(ejecutar, CADA_MINUTOS * 60_000).unref();
}
