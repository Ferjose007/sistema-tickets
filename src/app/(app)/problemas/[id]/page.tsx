import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requerirUsuario } from "@/lib/sesion";
import { candidatosParaVincular, obtenerProblema } from "@/lib/problemas";
import { formatearFecha } from "@/lib/formato";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InsigniaEstado, InsigniaPrioridad } from "@/components/insignias";
import { InsigniaProblema } from "../insignia-problema";
import { FormularioAnalisis, FormularioVincular } from "../formularios";
import { desvincular } from "../actions";

export const metadata: Metadata = { title: "Problema" };

export default async function PaginaProblema({ params, searchParams }: PageProps<"/problemas/[id]">) {
  await requerirUsuario(["JEFE_TI"]);
  const { id } = await params;
  const [p, candidatos] = await Promise.all([obtenerProblema(id), candidatosParaVincular(id)]);
  if (!p) notFound();
  const creado = (await searchParams).creado === "1";

  return (
    <div className="grid gap-6">
      <Link href="/problemas" className="text-sm text-muted-foreground hover:text-foreground">← Problemas</Link>
      {creado && <Alert><AlertDescription>Problema creado. Vincula los incidentes relacionados y registra la causa raíz cuando la encuentres.</AlertDescription></Alert>}
      <div className="grid gap-2">
        <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold md:text-3xl">{p.titulo}<InsigniaProblema estado={p.estado} /></h1>
        <p className="text-xs text-muted-foreground">Creado por {p.creadoPor.nombre} el {formatearFecha(p.creadoEn)}</p>
        <p className="max-w-3xl whitespace-pre-wrap">{p.descripcion}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Card>
          <CardHeader>
            <CardTitle>Incidentes vinculados ({p.tickets.length})</CardTitle>
            <CardDescription>Los incidentes siguen su propio ciclo; el problema registra la causa común.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5">
            {p.tickets.length === 0 ? (
              <p className="text-sm text-muted-foreground">Todavía no hay incidentes vinculados.</p>
            ) : (
              <ul className="divide-y rounded-lg border">
                {p.tickets.map((t) => (
                  <li key={t.id} className="grid gap-2 p-3 text-sm sm:grid-cols-[1fr_auto] sm:items-center">
                    <div className="min-w-0">
                      <Link href={`/tickets/${t.codigo}`} className="font-medium text-primary underline-offset-4 hover:underline">{t.codigo}</Link>
                      <span> · {t.titulo}</span>
                      <span className="block text-xs text-muted-foreground">{t.categoria.nombre}{t.aulaUbicacion ? ` · ${t.aulaUbicacion}` : ""} · {formatearFecha(t.creadoEn)}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <InsigniaPrioridad prioridad={t.prioridad} />
                      <InsigniaEstado estado={t.estado} />
                      <form action={desvincular.bind(null, p.id, t.id)}>
                        <Button type="submit" variant="ghost" size="sm" aria-label={`Desvincular ${t.codigo}`}>Quitar</Button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <FormularioVincular id={p.id} />
            {candidatos.length > 0 && (
              <div className="grid gap-1 text-sm">
                <p className="text-muted-foreground">Incidentes parecidos sin problema asociado:</p>
                <ul className="flex flex-wrap gap-2">
                  {candidatos.map((c) => (
                    <li key={c.codigo}><Link href={`/tickets/${c.codigo}`} className="inline-flex rounded-full border px-2.5 py-0.5 text-xs hover:bg-muted" title={c.titulo}>{c.codigo} · {c.titulo}</Link></li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="content-start">
          <CardHeader><CardTitle>Análisis</CardTitle></CardHeader>
          <CardContent><FormularioAnalisis id={p.id} estado={p.estado} causaRaiz={p.causaRaiz} /></CardContent>
        </Card>
      </div>
    </div>
  );
}
