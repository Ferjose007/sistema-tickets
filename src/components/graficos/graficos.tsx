// Gráficos simples del panel, sin librerías: barras HTML de un solo color (serie única → sin leyenda),
// extremos redondeados de 4 px, 2 px entre barras y un tooltip al pasar el mouse o enfocar con el teclado.

import { cn } from "@/lib/utils";

const SERIE = "bg-[#257de0]"; // azul de la paleta de referencia (validada para fondo claro)

function Tooltip({ children }: { children: React.ReactNode }) {
  return (
    <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-md bg-neutral-900 px-2 py-1 text-xs whitespace-nowrap text-white shadow group-hover:block group-focus:block">
      {children}
    </span>
  );
}

/** Barras horizontales: una fila por categoría, con la etiqueta a la izquierda y el valor al final. */
export function BarrasHorizontales({ datos, unidad }: { datos: { etiqueta: string; valor: number }[]; unidad: (v: number) => string }) {
  const max = Math.max(1, ...datos.map((d) => d.valor));
  const total = datos.reduce((s, d) => s + d.valor, 0);
  return (
    <ul className="grid gap-0.5">
      {datos.map((d) => (
        <li key={d.etiqueta} className="grid grid-cols-[minmax(7rem,10rem)_1fr] items-center gap-3 text-sm">
          <span className="truncate text-muted-foreground" title={d.etiqueta}>{d.etiqueta}</span>
          <span className="flex items-center gap-2">
            <span tabIndex={0} className="group relative h-5 rounded-r outline-none hover:brightness-90 focus-visible:ring-3 focus-visible:ring-ring/50" style={{ width: `${Math.max(1, (d.valor / max) * 85)}%` }}>
              <span className={cn("block h-full rounded-r-[4px]", SERIE)} />
              <Tooltip>{d.etiqueta}: {unidad(d.valor)}{total ? ` (${Math.round((d.valor / total) * 100)} %)` : ""}</Tooltip>
            </span>
            <span className="text-xs tabular-nums">{d.valor}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Columnas por mes para la tendencia (un gráfico por medida: nunca dos ejes). */
export function ColumnasMensuales({
  datos,
  formato,
  meta,
  maximo,
}: {
  datos: { mes: string; etiqueta: string; valor: number | null }[];
  formato: (v: number) => string;
  meta?: { valor: number; texto: string };
  maximo?: number;
}) {
  const max = maximo ?? Math.max(1, ...datos.map((d) => d.valor ?? 0), meta?.valor ?? 0);
  return (
    <div className="grid gap-1">
      <div className="relative flex h-32 items-end gap-0.5 border-b border-neutral-300">
        {meta && (
          <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-neutral-400" style={{ bottom: `${(meta.valor / max) * 100}%` }}>
            <span className="absolute -top-4 right-0 text-[10px] text-muted-foreground">{meta.texto}</span>
          </div>
        )}
        {datos.map((d) => (
          <div key={d.mes} tabIndex={0} className="group relative flex h-full flex-1 items-end justify-center outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            {d.valor === null ? (
              <span className="mb-1 text-[10px] text-muted-foreground">—</span>
            ) : (
              <span className={cn("w-full max-w-10 rounded-t-[4px] group-hover:brightness-90", SERIE)} style={{ height: `${Math.max(1, (d.valor / max) * 100)}%` }} />
            )}
            <Tooltip>{d.etiqueta}: {d.valor === null ? "sin datos" : formato(d.valor)}</Tooltip>
          </div>
        ))}
      </div>
      <div className="flex gap-0.5">
        {datos.map((d) => <span key={d.mes} className="flex-1 text-center text-[11px] text-muted-foreground">{d.etiqueta.slice(0, 3)}</span>)}
      </div>
    </div>
  );
}
