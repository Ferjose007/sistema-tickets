import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { requerirUsuario } from "@/lib/sesion";
import { atajos, indicadoresDelPeriodo, leerRango } from "@/lib/panel";
import { METAS } from "@/lib/negocio/indicadores";
import { ETIQUETA_ESTADO, type EstadoTicket } from "@/lib/negocio/estados";
import { Estrellas } from "@/components/estrellas";
import { BarrasHorizontales, ColumnasMensuales } from "@/components/graficos/graficos";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Indicadores" };

const num = (v: number, dec = 1) => v.toLocaleString("es-PE", { maximumFractionDigits: dec });
const horas = (h: number) => (h >= 48 ? `${num(h / 24)} días` : `${num(h)} h`);
const minutos = (m: number) => (m >= 120 ? `${num(m / 60)} h` : `${num(m, 0)} min`);
const ORDEN_ESTADOS: EstadoTicket[] = ["NUEVO", "ASIGNADO", "EN_PROCESO", "EN_ESPERA", "ESCALADO_N2", "RESUELTO", "REABIERTO", "CERRADO", "CANCELADO"];

function nombreMes(clave: string) {
  const [a, m] = clave.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, 15)).toLocaleDateString("es-PE", { month: "long", year: "numeric", timeZone: "UTC" });
}

function Kpi({ titulo, valor, detalle, meta }: { titulo: string; valor: React.ReactNode; detalle?: React.ReactNode; meta?: { cumple: boolean | null; texto: string } }) {
  return (
    <Card size="sm">
      <CardContent className="grid gap-1">
        <span className="text-sm text-muted-foreground">{titulo}</span>
        <span className="text-3xl font-semibold tabular-nums">{valor}</span>
        {detalle && <span className="text-xs text-muted-foreground">{detalle}</span>}
        {meta && meta.cumple !== null && (
          <span className={cn("inline-flex items-center gap-1 text-xs font-medium", meta.cumple ? "text-emerald-700" : "text-amber-700")}>
            {meta.cumple ? <CheckCircle2 className="size-3.5" aria-hidden /> : <AlertTriangle className="size-3.5" aria-hidden />}
            {meta.cumple ? "Cumple la meta" : "Bajo la meta"} ({meta.texto})
          </span>
        )}
      </CardContent>
    </Card>
  );
}

export default async function PaginaPanel({ searchParams }: PageProps<"/panel">) {
  await requerirUsuario(["JEFE_TI"]);
  const rango = leerRango(await searchParams);
  const r = await indicadoresDelPeriodo(rango);
  const tendencia = r.tendencia.map((m) => ({ ...m, etiqueta: nombreMes(m.mes) }));
  const estados = ORDEN_ESTADOS.filter((e) => r.porEstado[e]).map((e) => ({ etiqueta: ETIQUETA_ESTADO[e], valor: r.porEstado[e] }));
  const enlaceRango = (d: string, h: string) => `/panel?desde=${d}&hasta=${h}`;

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">Indicadores</h1>
        <p className="text-muted-foreground">Tickets creados entre el {rango.desdeTexto.split("-").reverse().join("/")} y el {rango.hastaTexto.split("-").reverse().join("/")}.</p>
      </div>

      {/* Filtro de fechas: una fila arriba de todo */}
      <form className="flex flex-wrap items-end gap-3 rounded-2xl border bg-card shadow-[0_1px_2px_rgb(15_23_42/0.04)] p-4" action="/panel">
        <div className="grid gap-1.5"><Label htmlFor="desde">Desde</Label><Input id="desde" name="desde" type="date" defaultValue={rango.desdeTexto} className="w-40" /></div>
        <div className="grid gap-1.5"><Label htmlFor="hasta">Hasta</Label><Input id="hasta" name="hasta" type="date" defaultValue={rango.hastaTexto} className="w-40" /></div>
        <Button type="submit">Aplicar</Button>
        <nav aria-label="Rangos rápidos" className="flex flex-wrap gap-2">
          {atajos().map((a) => {
            const activo = a.desde === rango.desdeTexto && a.hasta === rango.hastaTexto;
            return (
              <Link key={a.texto} href={enlaceRango(a.desde, a.hasta)} aria-current={activo ? "true" : undefined}
                className={cn("rounded-full border px-3.5 py-1.5 text-sm font-medium", activo ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}>
                {a.texto}
              </Link>
            );
          })}
        </nav>
      </form>

      {r.total === 0 ? (
        <p className="rounded-2xl border border-dashed bg-card p-10 text-center text-muted-foreground">No hay tickets en este periodo.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Kpi titulo="Tickets" valor={r.total} detalle={`${r.resueltos} resueltos`} />
            <Kpi titulo="Dentro del SLA" valor={r.pctSla === null ? "—" : `${num(r.pctSla)} %`} detalle="de los resueltos"
              meta={{ cumple: r.pctSla === null ? null : r.pctSla >= METAS.pctSla, texto: `≥ ${METAS.pctSla} %` }} />
            <Kpi titulo="Resuelto en N1" valor={r.pctN1 === null ? "—" : `${num(r.pctN1)} %`} detalle="sin escalar"
              meta={{ cumple: r.pctN1 === null ? null : r.pctN1 >= METAS.pctN1, texto: `≥ ${METAS.pctN1} %` }} />
            <Kpi titulo="MTTR" valor={r.mttrHoras === null ? "—" : horas(r.mttrHoras)} detalle="tiempo medio de solución, sin la espera" />
            <Kpi titulo="Primera respuesta" valor={r.primeraRespuestaMin === null ? "—" : minutos(r.primeraRespuestaMin)} detalle="tiempo medio" />
            <Kpi titulo="Satisfacción" valor={r.satisfaccion === null ? "—" : `${num(r.satisfaccion)} / 5`}
              detalle={r.satisfaccion === null ? "sin calificaciones" : <span className="inline-flex items-center gap-1.5"><Estrellas valor={r.satisfaccion} tamano="size-3" />{r.calificados} calificaciones</span>}
              meta={{ cumple: r.satisfaccion === null ? null : r.satisfaccion >= METAS.satisfaccion, texto: `≥ ${METAS.satisfaccion}` }} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Tickets por estado</CardTitle></CardHeader>
              <CardContent><BarrasHorizontales datos={estados} unidad={(v) => `${v} tickets`} /></CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Tickets por categoría</CardTitle>
                <CardDescription>Una categoría que crece puede esconder un problema: revísala en <Link href="/problemas" className="text-primary underline-offset-4 hover:underline">Problemas</Link>.</CardDescription>
              </CardHeader>
              <CardContent><BarrasHorizontales datos={r.porCategoria.map((c) => ({ etiqueta: c.categoria, valor: c.cantidad }))} unidad={(v) => `${v} tickets`} /></CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Tendencia mensual</CardTitle>
              <CardDescription>Cada medida en su propio gráfico. Pasa el mouse sobre una columna para ver el valor.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-8">
              <div className="grid gap-8 md:grid-cols-2">
                <section className="grid gap-2"><h3 className="text-sm font-medium">Tickets creados</h3>
                  <ColumnasMensuales datos={tendencia.map((m) => ({ ...m, valor: m.creados }))} formato={(v) => `${v} tickets`} /></section>
                <section className="grid gap-2"><h3 className="text-sm font-medium">% dentro del SLA</h3>
                  <ColumnasMensuales datos={tendencia.map((m) => ({ ...m, valor: m.pctSla }))} formato={(v) => `${num(v)} %`} maximo={100} meta={{ valor: METAS.pctSla, texto: `Meta ${METAS.pctSla} %` }} /></section>
                <section className="grid gap-2"><h3 className="text-sm font-medium">MTTR (horas)</h3>
                  <ColumnasMensuales datos={tendencia.map((m) => ({ ...m, valor: m.mttrHoras }))} formato={(v) => `${num(v)} h`} /></section>
                <section className="grid gap-2"><h3 className="text-sm font-medium">Satisfacción (de 1 a 5)</h3>
                  <ColumnasMensuales datos={tendencia.map((m) => ({ ...m, valor: m.satisfaccion }))} formato={(v) => `${num(v, 2)} / 5`} maximo={5} meta={{ valor: METAS.satisfaccion, texto: `Meta ${METAS.satisfaccion}` }} /></section>
              </div>
              <details className="text-sm">
                <summary className="cursor-pointer text-primary">Ver como tabla</summary>
                <div className="mt-3 overflow-x-auto rounded-lg border">
                  <table className="w-full min-w-[560px]">
                    <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
                      <tr><th className="px-3 py-2 font-medium">Mes</th><th className="px-3 py-2 text-right font-medium">Creados</th><th className="px-3 py-2 text-right font-medium">Resueltos</th><th className="px-3 py-2 text-right font-medium">Dentro del SLA</th><th className="px-3 py-2 text-right font-medium">MTTR (h)</th><th className="px-3 py-2 text-right font-medium">Satisfacción</th></tr>
                    </thead>
                    <tbody className="divide-y tabular-nums">
                      {tendencia.map((m) => (
                        <tr key={m.mes}>
                          <td className="px-3 py-2 capitalize">{m.etiqueta}</td>
                          <td className="px-3 py-2 text-right">{m.creados}</td>
                          <td className="px-3 py-2 text-right">{m.resueltos}</td>
                          <td className="px-3 py-2 text-right">{m.pctSla === null ? "—" : `${num(m.pctSla)} %`}</td>
                          <td className="px-3 py-2 text-right">{m.mttrHoras === null ? "—" : `${num(m.mttrHoras)} h`}</td>
                          <td className="px-3 py-2 text-right">{m.satisfaccion === null ? "—" : num(m.satisfaccion, 2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
