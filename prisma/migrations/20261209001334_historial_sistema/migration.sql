-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_historial_ticket" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ticket_id" TEXT NOT NULL,
    "usuario_id" TEXT,
    "campo" TEXT NOT NULL,
    "valor_anterior" TEXT,
    "valor_nuevo" TEXT,
    "detalle" TEXT,
    "creado_en" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "historial_ticket_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "tickets" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "historial_ticket_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_historial_ticket" ("campo", "creado_en", "detalle", "id", "ticket_id", "usuario_id", "valor_anterior", "valor_nuevo") SELECT "campo", "creado_en", "detalle", "id", "ticket_id", "usuario_id", "valor_anterior", "valor_nuevo" FROM "historial_ticket";
DROP TABLE "historial_ticket";
ALTER TABLE "new_historial_ticket" RENAME TO "historial_ticket";
CREATE INDEX "historial_ticket_ticket_id_idx" ON "historial_ticket"("ticket_id");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
