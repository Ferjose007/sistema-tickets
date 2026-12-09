import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Mesa de Servicio TI", template: "%s · Mesa de Servicio TI" },
  description: "Sistema de gestión de tickets de TI para docentes de Euroamerican College",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable} h-full bg-muted antialiased`}>
      <body className="min-h-dvh flex flex-col">{children}</body>
    </html>
  );
}
