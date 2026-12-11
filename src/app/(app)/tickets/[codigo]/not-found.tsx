import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function TicketNoEncontrado() {
  return (
    <div className="grid max-w-lg gap-3">
      <h1 className="text-2xl font-bold md:text-3xl">No encontramos ese ticket</h1>
      <p className="text-muted-foreground">El código no existe o no tienes permiso para verlo.</p>
      <div><Link href="/" className={buttonVariants()}>Volver al inicio</Link></div>
    </div>
  );
}
