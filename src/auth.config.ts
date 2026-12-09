// Configuración de Auth.js sin dependencias de base de datos (la usa el proxy).
import type { NextAuthConfig } from "next-auth";
import { inicioSegunRol, puedeEntrar, type Rol } from "@/lib/navegacion";

export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 10 }, // una jornada
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.rol = (user as { rol: Rol }).rol;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id as string;
      session.user.rol = token.rol as Rol;
      return session;
    },
    // Control optimista en el proxy; cada página vuelve a verificar el rol en el servidor.
    authorized({ auth, request }) {
      const ruta = request.nextUrl.pathname;
      const rol = auth?.user?.rol as Rol | undefined;
      if (ruta === "/login") {
        return rol ? Response.redirect(new URL(inicioSegunRol(rol), request.nextUrl)) : true;
      }
      if (!rol) return false; // redirige a /login
      if (!puedeEntrar(ruta, rol)) {
        return Response.redirect(new URL("/sin-acceso", request.nextUrl));
      }
      return true;
    },
  },
} satisfies NextAuthConfig;
