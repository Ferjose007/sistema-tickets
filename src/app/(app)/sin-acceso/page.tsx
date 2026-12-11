import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function SinAcceso() {
  return (
    <div className="grid max-w-lg gap-3">
      <h1 className="text-2xl font-bold md:text-3xl">No tienes acceso a esta sección</h1>
      <p className="text-muted-foreground">
        Tu rol no tiene permiso para ver esta página. Si crees que es un error, comunícate con la Jefatura de TI.
      </p>
      <div>
        <Link href="/" className={buttonVariants()}>Volver al inicio</Link>
      </div>
    </div>
  );
}
