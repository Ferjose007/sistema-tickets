import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requerirUsuario } from "@/lib/sesion";
import { obtenerDetalle } from "@/lib/tickets/servicio";
import { esTecnico, ETIQUETA_ESTADO } from "@/lib/negocio/estados";
import { ETIQUETA_IMPACTO, ETIQUETA_PRIORIDAD, ETIQUETA_URGENCIA } from "@/lib/negocio/prioridad";
import { ETIQUETA_ROL } from "@/lib/navegacion";
import { formatearFechaHora, formatearTamano } from "@/lib/formato";
import { InsigniaEstado, InsigniaPrioridad, Semaforo } from "@/components/insignias";
import { Estrellas } from "@/components/estrellas";
import { LineaEstados } from "@/components/linea-estados";
import { puedeCalificar } from "@/lib/negocio/calificacion";
import { FormularioCalificacion } from "./formulario-calificacion";
import { resumenSla } from "@/lib/negocio/sla";
import { db } from "@/lib/db";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormularioComentario } from "./formulario-comentario";
import { PanelAcciones } from "./panel-acciones";
import { puedeAtender, transicionesDisponibles } from "@/lib/negocio/atencion";
import { ESTADOS_FINALES } from "@/lib/negocio/estados";

export async function generateMetadata({ params }: PageProps<"/tickets/[codigo]">): Promise<Metadata> {
  return { title: (await params).codigo };
}

function Dato({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{titulo}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

const NOMBRE_VALOR: Record<string, Record<string, string>> = {
  impacto: { ALTO: "Alto", MEDIO: "Medio", BAJO: "Bajo" },
  urgencia: { ALTA: "Alta", MEDIA: "Media", BAJA: "Baja" },
  prioridad: ETIQUETA_PRIORIDAD,
  estado: ETIQUETA_ESTADO,
};
const NOMBRE_CAMPO: Record<string, string> = { impacto: "el impacto", urgencia: "la urgencia", prioridad: "la prioridad", estado: "el estado" };

function textoHistorial(h: { campo: string; valorAnterior: string | null; valorNuevo: string | null; detalle: string | null }) {
  const nombre = (v: string | null) => (v ? NOMBRE_VALOR[h.campo]?.[v] ?? v : "—");
  if (h.campo === "estado" && !h.valorAnterior) return h.detalle ?? `Estado: ${nombre(h.valorNuevo)}`;
  if (h.campo === "calificacion") return `Calificó la atención con ${h.valorNuevo} de 5`;
  if (h.campo in NOMBRE_CAMPO) {
    const base = `Cambió ${NOMBRE_CAMPO[h.campo]} de «${nombre(h.valorAnterior)}» a «${nombre(h.valorNuevo)}»`;
    return h.detalle ? `${base}. ${h.detalle}` : base;
  }
  return h.detalle ?? `${h.campo}: ${nombre(h.valorAnterior)} → ${nombre(h.valorNuevo)}`;
}

export default async function PaginaDetalleTicket({ params, searchParams }: PageProps<"/tickets/[codigo]">) {
  const usuario = await requerirUsuario();
  const { codigo } = await params;
  const { creado } = await searchParams;
  const t = await obtenerDetalle(usuario, codigo);
  if (!t) notFound();
  const tecnico = esTecnico(usuario.rol);
  const atiende = puedeAtender(usuario, t);
  const abierto = !ESTADOS_FINALES.includes(t.estado);
  const sla = await db.sLA.findUnique({ where: { prioridad: t.prioridad }, select: { soloHorarioHabil: true } });
  const plazos = resumenSla(t, new Date(), sla?.soloHorarioHabil ?? true);

  return (
    <div className="grid gap-6">
      <Link href={tecnico ? "/bandeja" : "/tickets"} className="text-sm text-muted-foreground hover:text-foreground">
        ← {tecnico ? "Bandeja de tickets" : "Mis tickets"}
      </Link>

      {creado && (
        <Alert>
          <AlertTitle>Ticket registrado</AlertTitle>
          <AlertDescription>
            Tu {t.tipo === "INCIDENTE" ? "incidente" : "solicitud"} quedó registrad{t.tipo === "INCIDENTE" ? "o" : "a"} con el código <strong className="font-mono">{t.codigo}</strong>. La mesa de servicio {t.tipo === "INCIDENTE" ? "lo" : "la"} atenderá según su prioridad.
          </AlertDescription>
        </Alert>
      )}

      <section className="grid gap-5 rounded-3xl border bg-card p-5 shadow-[0_1px_2px_rgb(15_23_42/0.04),0_8px_24px_-12px_rgb(15_23_42/0.10)] md:p-6">
        <div className="grid gap-2">
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs font-medium text-foreground">{t.codigo}</span>
            {t.tipo === "INCIDENTE" ? "Incidente" : "Solicitud"} · {t.servicio?.nombre ?? t.categoria.nombre}
          </p>
          <h1 className="text-2xl font-bold md:text-3xl">{t.titulo}</h1>
          <div className="flex flex-wrap gap-2">
            <InsigniaEstado estado={t.estado} />
            <InsigniaPrioridad prioridad={t.prioridad} />
          </div>
        </div>
        <LineaEstados estado={t.estado} />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div className="grid content-start gap-6">
          <Card>
            <CardHeader><CardTitle>Descripción</CardTitle></CardHeader>
            <CardContent className="whitespace-pre-wrap text-sm">{t.descripcion}</CardContent>
          </Card>

          {t.solucion && (
            <Card className="ring-emerald-300">
              <CardHeader><CardTitle>Solución aplicada</CardTitle></CardHeader>
              <CardContent className="whitespace-pre-wrap text-sm">{t.solucion}</CardContent>
              {tecnico && (
                <CardContent className="pt-0">
                  <Link href={`/conocimiento/nuevo?ticket=${t.codigo}`} className="text-sm text-primary underline-offset-4 hover:underline">Crear artículo con esta solución</Link>
                </CardContent>
              )}
            </Card>
          )}

          {puedeCalificar(usuario, t) && (
            <Card className="ring-amber-300">
              <CardHeader><CardTitle>Califica la atención</CardTitle></CardHeader>
              <CardContent><FormularioCalificacion codigo={t.codigo} /></CardContent>
            </Card>
          )}

          {t.calificacion !== null && (
            <Card>
              <CardHeader><CardTitle>Calificación del docente</CardTitle></CardHeader>
              <CardContent className="grid gap-2 text-sm">
                <Estrellas valor={t.calificacion} tamano="size-5" />
                {t.comentarioCalificacion && <p className="whitespace-pre-wrap text-muted-foreground">«{t.comentarioCalificacion}»</p>}
              </CardContent>
            </Card>
          )}

          {t.adjuntos.length > 0 && (
            <Card>
              <CardHeader><CardTitle>Adjuntos</CardTitle></CardHeader>
              <CardContent>
                <ul className="grid gap-1 text-sm">
                  {t.adjuntos.map((a) => (
                    <li key={a.id}>
                      <a href={`/api/adjuntos/${a.id}`} target="_blank" rel="noopener" className="text-primary underline-offset-4 hover:underline">
                        {a.nombreArchivo}
                      </a>{" "}
                      <span className="text-muted-foreground">· {formatearTamano(a.tamano)}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle>Comentarios</CardTitle></CardHeader>
            <CardContent className="grid gap-4">
              {t.comentarios.length === 0 && <p className="text-sm text-muted-foreground">Todavía no hay comentarios.</p>}
              <ol className="grid gap-3">
                {t.comentarios.map((c) => (
                  <li key={c.id} className={c.esInterno ? "rounded-lg border border-dashed border-amber-400 bg-amber-50 p-3" : "rounded-lg bg-muted/60 p-3"}>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">{c.autor.nombre}</span> · {ETIQUETA_ROL[c.autor.rol]} · {formatearFechaHora(c.creadoEn)}
                      {c.esInterno && " · Nota interna"}
                    </p>
                    <p className="whitespace-pre-wrap text-sm">{c.texto}</p>
                  </li>
                ))}
              </ol>
              {t.puedeComentar ? (
                <FormularioComentario codigo={t.codigo} esTecnico={tecnico} />
              ) : (
                <p className="text-sm text-muted-foreground">Este ticket está {ETIQUETA_ESTADO[t.estado].toLowerCase()} y ya no admite comentarios.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid content-start gap-6">
          <PanelAcciones
            codigo={t.codigo}
            estado={t.estado}
            impacto={t.impacto}
            urgencia={t.urgencia}
            transiciones={transicionesDisponibles(usuario, t)}
            puedoAsignarme={tecnico && atiende && abierto && !t.tecnicoId}
            puedoClasificar={tecnico && atiende && abierto && t.estado !== "RESUELTO"}
            esDocente={!tecnico}
          />
          <Card>
            <CardHeader><CardTitle>Plazos (SLA {t.prioridad})</CardTitle></CardHeader>
            <CardContent>
              <dl className="grid gap-3">
                <Dato titulo="Primera respuesta">
                  <Semaforo valor={plazos.respuesta} />
                  {t.venceRespuestaEn && <span className="block text-xs text-muted-foreground">Vence: {formatearFechaHora(t.venceRespuestaEn)}</span>}
                </Dato>
                <Dato titulo="Solución">
                  <Semaforo valor={plazos.solucion} />
                  {t.venceSolucionEn && <span className="block text-xs text-muted-foreground">Vence: {formatearFechaHora(t.venceSolucionEn)}</span>}
                  {t.minutosEnEspera > 0 && <span className="block text-xs text-muted-foreground">Tiempo en espera: {t.minutosEnEspera} min</span>}
                </Dato>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Datos</CardTitle></CardHeader>
            <CardContent>
              <dl className="grid gap-3">
                <Dato titulo={t.servicio ? "Servicio" : "Categoría"}>{t.servicio?.nombre ?? t.categoria.nombre}</Dato>
                <Dato titulo="Aula o lugar">{t.aulaUbicacion ?? "—"}</Dato>
                <Dato titulo="Urgencia">{ETIQUETA_URGENCIA[t.urgencia]}</Dato>
                <Dato titulo="Impacto">{ETIQUETA_IMPACTO[t.impacto]}</Dato>
                {tecnico && t.problema && (
                  <Dato titulo="Problema">
                    {usuario.rol === "JEFE_TI" ? <Link href={`/problemas/${t.problema.id}`} className="text-primary underline-offset-4 hover:underline">{t.problema.titulo}</Link> : t.problema.titulo}
                  </Dato>
                )}
                <Dato titulo="Atiende">{t.tecnico ? `${t.tecnico.nombre} (${t.nivelSoporte})` : "Sin asignar"}</Dato>
                {tecnico && <Dato titulo="Solicitante">{t.solicitante.nombre}</Dato>}
                <Dato titulo="Creado">{formatearFechaHora(t.creadoEn)}</Dato>
                <Dato titulo="Última actualización">{formatearFechaHora(t.actualizadoEn)}</Dato>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Historial</CardTitle></CardHeader>
            <CardContent>
              <ol className="grid gap-3 border-l pl-4">
                {t.historial.map((h) => (
                  <li key={h.id} className="relative text-sm">
                    <span className="absolute top-1.5 -left-[1.3rem] size-2 rounded-full bg-primary" aria-hidden />
                    <p>{textoHistorial(h)}</p>
                    <p className="text-xs text-muted-foreground">{h.usuario?.nombre ?? "Sistema"} · {formatearFechaHora(h.creadoEn)}</p>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
