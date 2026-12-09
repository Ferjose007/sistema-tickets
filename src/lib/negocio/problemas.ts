// Gestión de problemas (HU-12): reglas para cambiar de estado y vincular tickets.

export type EstadoProblema = "ABIERTO" | "EN_ANALISIS" | "RESUELTO";

export const ETIQUETA_ESTADO_PROBLEMA: Record<EstadoProblema, string> = {
  ABIERTO: "Abierto",
  EN_ANALISIS: "En análisis",
  RESUELTO: "Resuelto",
};

/** Un problema solo puede marcarse RESUELTO con su causa raíz registrada. Se puede reabrir. */
export function validarProblema(estado: EstadoProblema, causaRaiz: string | null): string | null {
  if (estado === "RESUELTO" && !causaRaiz?.trim()) return "Para marcar el problema como resuelto, registra la causa raíz.";
  return null;
}

/** Solo se agrupan incidentes, y un incidente pertenece a un único problema. */
export function puedeVincular(ticket: { tipo: string; problemaId: string | null }, problemaId: string): string | null {
  if (ticket.tipo !== "INCIDENTE") return "Solo se pueden vincular incidentes, no solicitudes.";
  if (ticket.problemaId === problemaId) return "El ticket ya está vinculado a este problema.";
  if (ticket.problemaId) return "El ticket ya está vinculado a otro problema. Desvincúlalo primero.";
  return null;
}
