"use client";

import { useActionState } from "react";
import { iniciarSesion, type EstadoLogin } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function FormularioLogin() {
  const [estado, accion, enviando] = useActionState<EstadoLogin, FormData>(iniciarSesion, {});

  return (
    <form action={accion} className="grid gap-4">
      {estado.error && (
        <Alert variant="destructive">
          <AlertDescription>{estado.error}</AlertDescription>
        </Alert>
      )}
      <div className="grid gap-2">
        <Label htmlFor="email">Correo institucional</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={estado.email} placeholder="Tu correo del colegio" className="h-11" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password">Contraseña</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required className="h-11" />
      </div>
      <Button type="submit" size="lg" disabled={enviando} className="h-11">
        {enviando ? "Ingresando…" : "Iniciar sesión"}
      </Button>
    </form>
  );
}
