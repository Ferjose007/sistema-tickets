// Estados del ticket y transiciones permitidas (sección 5.3)

export type EstadoTicket =
  | "NUEVO"
  | "ASIGNADO"
  | "EN_PROCESO"
  | "EN_ESPERA"
  | "ESCALADO_N2"
  | "RESUELTO"
  | "REABIERTO"
  | "CERRADO"
  | "CANCELADO";

export type Rol = "DOCENTE" | "TECNICO_N1" | "TECNICO_N2" | "JEFE_TI";

export const ETIQUETA_ESTADO: Record<EstadoTicket, string> = {
  NUEVO: "Nuevo",
  ASIGNADO: "Asignado",
  EN_PROCESO: "En proceso",
  EN_ESPERA: "En espera",
  ESCALADO_N2: "Escalado a N2",
  RESUELTO: "Resuelto",
  REABIERTO: "Reabierto",
  CERRADO: "Cerrado",
  CANCELADO: "Cancelado",
};

const TRANSICIONES: Record<EstadoTicket, EstadoTicket[]> = {
  NUEVO: ["ASIGNADO", "CANCELADO"],
  ASIGNADO: ["EN_PROCESO", "CANCELADO"],
  EN_PROCESO: ["EN_ESPERA", "ESCALADO_N2", "RESUELTO"],
  EN_ESPERA: ["EN_PROCESO"],
  ESCALADO_N2: ["EN_PROCESO"],
  RESUELTO: ["CERRADO", "REABIERTO"],
  REABIERTO: ["EN_PROCESO"],
  CERRADO: [],
  CANCELADO: [],
};

export const ESTADOS_FINALES: EstadoTicket[] = ["CERRADO", "CANCELADO"];

export function esTecnico(rol: Rol): boolean {
  return rol === "TECNICO_N1" || rol === "TECNICO_N2" || rol === "JEFE_TI";
}

export function transicionesPosibles(de: EstadoTicket): EstadoTicket[] {
  return TRANSICIONES[de];
}

export interface SolicitudTransicion {
  de: EstadoTicket;
  a: EstadoTicket;
  rol: Rol;
  /** El usuario que pide el cambio es quien creó el ticket */
  esSolicitante: boolean;
  /** Obligatoria para pasar a RESUELTO */
  solucion?: string | null;
  /** Obligatorio para escalar a N2 */
  motivo?: string | null;
}

export type ResultadoTransicion = { ok: true } | { ok: false; error: string };

function rolPuede(s: SolicitudTransicion): boolean {
  const { a, rol, esSolicitante } = s;
  switch (a) {
    case "CANCELADO":
      // Lo cancela el docente (dueño del ticket) o el JEFE_TI
      return rol === "JEFE_TI" || (rol === "DOCENTE" && esSolicitante);
    case "CERRADO":
    case "REABIERTO":
      // El docente confirma o rechaza la solución; el JEFE_TI puede intervenir
      return esSolicitante || rol === "JEFE_TI";
    case "ESCALADO_N2":
      return rol === "TECNICO_N1" || rol === "JEFE_TI";
    default:
      return esTecnico(rol);
  }
}

export function validarTransicion(s: SolicitudTransicion): ResultadoTransicion {
  if (s.de === s.a) {
    return { ok: false, error: "El ticket ya está en ese estado." };
  }
  if (!TRANSICIONES[s.de].includes(s.a)) {
    return {
      ok: false,
      error: `No se puede pasar de "${ETIQUETA_ESTADO[s.de]}" a "${ETIQUETA_ESTADO[s.a]}".`,
    };
  }
  if (!rolPuede(s)) {
    return { ok: false, error: "No tienes permiso para hacer este cambio de estado." };
  }
  if (s.a === "RESUELTO" && !s.solucion?.trim()) {
    return { ok: false, error: "Debes escribir la solución aplicada para resolver el ticket." };
  }
  if (s.a === "ESCALADO_N2" && !s.motivo?.trim()) {
    return { ok: false, error: "Debes indicar el motivo del escalamiento." };
  }
  return { ok: true };
}
