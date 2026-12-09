"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";

export interface EstadoLogin {
  error?: string;
  email?: string;
}

export async function iniciarSesion(_prev: EstadoLogin, formData: FormData): Promise<EstadoLogin> {
  const email = String(formData.get("email") ?? "");
  try {
    await signIn("credentials", {
      email,
      password: String(formData.get("password") ?? ""),
      redirectTo: "/",
    });
    return {};
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Correo o contraseña incorrectos.", email };
    }
    throw error; // la redirección de Next.js también llega como excepción
  }
}
