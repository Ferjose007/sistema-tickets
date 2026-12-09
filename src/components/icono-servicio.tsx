import { CalendarCheck, Download, KeyRound, LaptopMinimal, Megaphone, UserPlus, Wrench, type LucideIcon } from "lucide-react";

// Ícono por servicio según palabras de su nombre; los servicios nuevos usan uno genérico
const ICONOS: [RegExp, LucideIcon][] = [
  [/instal|software/i, Download],
  [/contrase/i, KeyRound],
  [/cuenta|correo/i, UserPlus],
  [/laborat|reserv/i, CalendarCheck],
  [/prést|prest|equipo/i, LaptopMinimal],
  [/evento|clase/i, Megaphone],
];

export function IconoServicio({ nombre, className }: { nombre: string; className?: string }) {
  const Icono = ICONOS.find(([re]) => re.test(nombre))?.[1] ?? Wrench;
  return <Icono className={className} aria-hidden />;
}
