import type { Metadata } from "next";
import { requerirUsuario } from "@/lib/sesion";
import { db } from "@/lib/db";
import { APERTURA, CIERRE, MINUTOS_DIA_ESCOLAR } from "@/lib/negocio/horario";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormularioSla } from "./formulario-sla";

export const metadata: Metadata = { title: "Administración" };

const hhmm = (h: { hora: number; minuto: number }) => `${String(h.hora).padStart(2, "0")}:${String(h.minuto).padStart(2, "0")}`;

export default async function PaginaAdmin() {
  await requerirUsuario(["JEFE_TI"]);
  const slas = await db.sLA.findMany({ orderBy: { prioridad: "asc" } });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Acuerdos de nivel de servicio (SLA)</CardTitle>
        <CardDescription>
          Tiempos máximos por prioridad. El horario escolar es de lunes a viernes, de {hhmm(APERTURA)} a {hhmm(CIERRE)} (hora de Lima);
          un día escolar equivale a {MINUTOS_DIA_ESCOLAR} minutos. Con «Solo horario escolar» desmarcado, el reloj corre en tiempo real
          desde que empieza el horario escolar. Un ticket en espera no consume plazo.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FormularioSla slas={slas.map(({ prioridad, minutosRespuesta, minutosSolucion, soloHorarioHabil }) => ({ prioridad, minutosRespuesta, minutosSolucion, soloHorarioHabil }))} />
      </CardContent>
    </Card>
  );
}
