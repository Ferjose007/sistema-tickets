import type { DefaultSession } from "next-auth";
import type { Rol } from "@/lib/navegacion";

declare module "next-auth" {
  interface User {
    rol?: Rol;
  }
  interface Session {
    user: { id: string; rol: Rol } & DefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id?: string;
    rol?: Rol;
  }
}
