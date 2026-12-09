import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

export interface Correo {
  para: string;
  asunto: string;
  texto: string;
  html: string;
}

let transporte: Transporter | null | undefined;

/** Transporte SMTP según el .env. Sin SMTP_HOST, los correos se muestran en la consola (modo desarrollo). */
function obtenerTransporte(): Transporter | null {
  if (transporte !== undefined) return transporte;
  const host = process.env.SMTP_HOST;
  transporte = host
    ? nodemailer.createTransport({
        host,
        port: Number(process.env.SMTP_PORT ?? 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      })
    : null;
  return transporte;
}

export async function enviarCorreo(c: Correo): Promise<void> {
  const t = obtenerTransporte();
  if (!t) {
    console.info(`[correo simulado] Para: ${c.para} · Asunto: ${c.asunto}\n${c.texto}\n`);
    return;
  }
  await t.sendMail({
    from: process.env.SMTP_FROM ?? "Mesa de Servicio TI <no-responder@localhost>",
    to: c.para,
    subject: c.asunto,
    text: c.texto,
    html: c.html,
  });
}

const escapar = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Correo simple y legible en cualquier cliente: párrafos y un botón con el enlace al ticket. */
export function armarCorreo(para: string, asunto: string, cuerpo: string, enlace: string): Correo {
  const parrafos = cuerpo
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 12px">${escapar(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  return {
    para,
    asunto,
    texto: `${cuerpo}\n\nVer el ticket: ${enlace}\n\n— Mesa de Servicio TI`,
    html: `<div style="font-family:Arial,sans-serif;font-size:15px;color:#1f2937;max-width:560px">
<p style="margin:0 0 16px;font-size:12px;color:#1d4ed8;text-transform:uppercase;letter-spacing:.05em">Mesa de Servicio TI</p>
${parrafos}
<p style="margin:20px 0"><a href="${escapar(enlace)}" style="background:#1d4ed8;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Ver el ticket</a></p>
<p style="margin:0;font-size:12px;color:#6b7280">Este es un mensaje automático; responde desde el sistema, no a este correo.</p>
</div>`,
  };
}
