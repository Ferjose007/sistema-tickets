// Matriz de prioridades impacto × urgencia (sección 5.1)

export type Impacto = "ALTO" | "MEDIO" | "BAJO";
export type Urgencia = "ALTA" | "MEDIA" | "BAJA";
export type Prioridad = "P1" | "P2" | "P3" | "P4";

const MATRIZ: Record<Impacto, Record<Urgencia, Prioridad>> = {
  ALTO: { ALTA: "P1", MEDIA: "P2", BAJA: "P3" },
  MEDIO: { ALTA: "P2", MEDIA: "P3", BAJA: "P4" },
  BAJO: { ALTA: "P3", MEDIA: "P4", BAJA: "P4" },
};

export function calcularPrioridad(impacto: Impacto, urgencia: Urgencia): Prioridad {
  return MATRIZ[impacto][urgencia];
}

export const ETIQUETA_PRIORIDAD: Record<Prioridad, string> = {
  P1: "P1 Crítica",
  P2: "P2 Alta",
  P3: "P3 Media",
  P4: "P4 Baja",
};

export const ETIQUETA_IMPACTO: Record<Impacto, string> = {
  ALTO: "Alto (un nivel o todo el colegio)",
  MEDIO: "Medio (un aula o un grupo de docentes)",
  BAJO: "Bajo (un solo docente)",
};

export const ETIQUETA_URGENCIA: Record<Urgencia, string> = {
  ALTA: "Alta (la clase está detenida)",
  MEDIA: "Media (hay alternativa)",
  BAJA: "Baja (puede esperar)",
};
