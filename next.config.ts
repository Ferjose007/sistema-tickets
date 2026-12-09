import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components queda desactivado: todas las páginas leen la sesión en cada request,
  // que es el modelo más simple para un sistema interno con control de acceso por rol.
  experimental: {
    // Adjuntos: hasta 3 archivos de 10 MB por ticket (HU-02), más el resto del formulario
    serverActions: { bodySizeLimit: "32mb" },
    proxyClientMaxBodySize: "32mb",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
