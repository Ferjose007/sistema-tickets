import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authConfig } from "@/auth.config";
import { db } from "@/lib/db";

const esquemaLogin = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    // Correo y contraseña. Más adelante se puede agregar Google Workspace o Microsoft Entra ID
    // (cuentas institucionales) como otro proveedor aquí.
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credenciales) {
        const datos = esquemaLogin.safeParse(credenciales);
        if (!datos.success) return null;
        const usuario = await db.usuario.findUnique({ where: { email: datos.data.email } });
        if (!usuario || !usuario.activo) return null;
        const valida = await bcrypt.compare(datos.data.password, usuario.passwordHash);
        if (!valida) return null;
        return { id: usuario.id, name: usuario.nombre, email: usuario.email, rol: usuario.rol };
      },
    }),
  ],
});
