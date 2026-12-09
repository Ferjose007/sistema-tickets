// Calificación de la atención (HU-11).

export const ETIQUETA_CALIFICACION: Record<number, string> = {
  1: "Muy mala",
  2: "Mala",
  3: "Regular",
  4: "Buena",
  5: "Excelente",
};

/** Solo el docente que pidió el ticket, con el ticket CERRADO y una sola vez. */
export function puedeCalificar(
  usuario: { id: string },
  ticket: { estado: string; solicitanteId: string; calificacion: number | null },
): boolean {
  return ticket.estado === "CERRADO" && ticket.solicitanteId === usuario.id && ticket.calificacion === null;
}
