import { signOut } from "@/auth";

// Cierra una sesión que ya no es válida (usuario desactivado o eliminado) y vuelve al login.
export async function GET() {
  await signOut({ redirectTo: "/login" });
}
