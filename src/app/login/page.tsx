import type { Metadata } from "next";
import { BellRing, BookOpen, ShieldCheck, TimerReset } from "lucide-react";
import { Marca } from "@/components/marca";
import { FormularioLogin } from "./formulario-login";

export const metadata: Metadata = { title: "Iniciar sesión" };

const BENEFICIOS = [
  { icono: TimerReset, titulo: "Atención con plazos claros", texto: "Cada pedido tiene prioridad y un tiempo máximo de atención." },
  { icono: BellRing, titulo: "Siempre informado", texto: "Te avisamos por correo cuando tu ticket avanza." },
  { icono: BookOpen, titulo: "Soluciones al instante", texto: "Consulta la base de conocimiento antes de reportar." },
];

export default function PaginaLogin() {
  return (
    <main className="grid flex-1 lg:grid-cols-[1.1fr_1fr]">
      {/* Panel de marca */}
      <section className="relative hidden overflow-hidden bg-sidebar p-12 text-sidebar-foreground lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="pointer-events-none absolute -top-32 -right-24 size-[28rem] rounded-full bg-primary/40 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-20 size-[26rem] rounded-full bg-dorado/20 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(255_255_255/0.07)_1px,transparent_0)] [background-size:22px_22px]" />
        <Marca claro className="relative" />
        <div className="relative grid max-w-lg gap-8">
          <h1 className="text-4xl leading-tight font-bold text-white xl:text-5xl">
            Soporte de TI para el aula, <span className="text-dorado">en un solo lugar.</span>
          </h1>
          <ul className="grid gap-5">
            {BENEFICIOS.map(({ icono: Icono, titulo, texto }) => (
              <li key={titulo} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-dorado"><Icono className="size-5" aria-hidden /></span>
                <span><span className="block font-semibold text-white">{titulo}</span><span className="text-sm">{texto}</span></span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative flex items-center gap-2 text-xs text-sidebar-foreground/70"><ShieldCheck className="size-4" aria-hidden /> Acceso exclusivo para el personal de Euroamerican College</p>
      </section>

      {/* Formulario */}
      <section className="flex items-center justify-center p-6 sm:p-10">
        <div className="grid w-full max-w-sm gap-8">
          <Marca className="lg:hidden" />
          <div className="grid gap-2">
            <h2 className="text-2xl font-bold">Bienvenido</h2>
            <p className="text-muted-foreground">Ingresa con tu cuenta institucional para reportar y seguir tus pedidos de soporte.</p>
          </div>
          <div className="rounded-2xl bg-card p-6 shadow-[0_1px_2px_rgb(15_23_42/0.04),0_12px_32px_-12px_rgb(15_23_42/0.15)] ring-1 ring-slate-900/[0.07]">
            <FormularioLogin />
          </div>
          <p className="text-center text-xs text-muted-foreground">¿Problemas para ingresar? Acércate a la oficina de TI.</p>
        </div>
      </section>
    </main>
  );
}
