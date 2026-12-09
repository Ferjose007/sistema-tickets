import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Protege todas las rutas salvo la API de Auth.js y los archivos estáticos.
export default NextAuth(authConfig).auth;

export const config = {
  matcher: ["/((?!api/auth|api/tareas|_next/static|_next/image|favicon.ico|.*\.(?:png|jpg|svg|ico)$).*)"],
};
