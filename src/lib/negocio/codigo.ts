// Código del ticket: TK-AAAA-NNNNN (sección 5.6). El correlativo se reinicia cada año.

export function formatearCodigo(anio: number, correlativo: number): string {
  if (!Number.isInteger(correlativo) || correlativo < 1 || correlativo > 99999) {
    throw new Error(`Correlativo fuera de rango: ${correlativo}`);
  }
  return `TK-${anio}-${String(correlativo).padStart(5, "0")}`;
}

const PATRON = /^TK-(\d{4})-(\d{5})$/;

export function esCodigoValido(codigo: string): boolean {
  return PATRON.test(codigo);
}
