"use client";

import { useEffect, useState } from "react";
import { BookOpen } from "lucide-react";

interface Sugerencia {
  id: string;
  titulo: string;
}

/** Artículos relacionados con lo que escribe el docente (HU-09). Se consultan 400 ms después de dejar de escribir. */
export function SugerenciasArticulos({ texto }: { texto: string }) {
  const [sugerencias, setSugerencias] = useState<Sugerencia[]>([]);
  const consulta = texto.trim();

  useEffect(() => {
    if (consulta.length < 4) return;
    const control = new AbortController();
    const espera = setTimeout(async () => {
      try {
        const r = await fetch(`/api/conocimiento/sugerencias?q=${encodeURIComponent(consulta)}`, { signal: control.signal });
        if (r.ok) setSugerencias(await r.json());
      } catch {
        // cancelada o sin conexión: las sugerencias son opcionales
      }
    }, 400);
    return () => {
      clearTimeout(espera);
      control.abort();
    };
  }, [consulta]);

  if (consulta.length < 4 || sugerencias.length === 0) return null;
  return (
    <div role="status" className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm">
      <p className="flex items-center gap-1.5 font-medium text-sky-900">
        <BookOpen className="size-4" aria-hidden /> Quizá esto te ayude a resolverlo ahora:
      </p>
      <ul className="mt-1.5 grid gap-1 pl-6">
        {sugerencias.map((s) => (
          <li key={s.id} className="list-disc text-sky-900">
            <a href={`/conocimiento/${s.id}`} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-sky-700">{s.titulo}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}
