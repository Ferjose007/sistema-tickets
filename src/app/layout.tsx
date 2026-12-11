import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Mesa de Servicio TI", template: "%s · Mesa de Servicio TI" },
  description: "Sistema de gestión de tickets de TI para docentes de Euroamerican College",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1c2a4f" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${jakarta.variable} ${geistMono.variable} h-full bg-fondo antialiased`}>
      <body className="min-h-dvh flex flex-col">{children}</body>
    </html>
  );
}
