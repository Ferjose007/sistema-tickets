import "server-only";
import { db } from "@/lib/db";
import { debeCerrarseSolo, DIAS_CIERRE_AUTOMATICO } from "@/lib/negocio/sla";
import { avisar } from "@/lib/notificaciones";

export const ACTOR_SISTEMA = "sistema";

/**
 * Cierra los tickets RESUELTOS cuyo docente no respondió en 3 días escolares (5.3).
 * Es idempotente: se puede ejecutar cuantas veces se quiera.
 */
export async function cerrarResueltosSinRespuesta(ahora = new Date()): Promise<string[]> {
  const resueltos = await db.ticket.findMany({
    where: { estado: "RESUELTO", resueltoEn: { not: null } },
    select: { id: true, codigo: true, resueltoEn: true },
  });
  const cerrados: string[] = [];
  for (const t of resueltos) {
    if (!t.resueltoEn || !debeCerrarseSolo(t.resueltoEn, ahora)) continue;
    const ok = await db.$transaction(async (tx) => {
      const r = await tx.ticket.updateMany({ where: { id: t.id, estado: "RESUELTO" }, data: { estado: "CERRADO", cerradoEn: ahora } });
      if (r.count === 0) return false; // el docente respondió mientras tanto
      await tx.historialTicket.create({
        data: {
          ticketId: t.id,
          usuarioId: null,
          campo: "estado",
          valorAnterior: "RESUELTO",
          valorNuevo: "CERRADO",
          detalle: `Cierre automático: ${DIAS_CIERRE_AUTOMATICO} días escolares sin respuesta del docente`,
          creadoEn: ahora,
        },
      });
      return true;
    });
    if (ok) {
      cerrados.push(t.codigo);
      await avisar({ tipo: "CERRADO" }, t.id, ACTOR_SISTEMA);
    }
  }
  return cerrados;
}
