"use server";

import { Resend } from "resend";

export interface ContactInput {
  name: string; // 1..60 caracteres tras trim
  email: string; // formato de correo válido, máx. 120
  msg: string; // 1..2000 caracteres tras trim
  website: string; // honeypot: debe llegar vacío
}

export type ContactResult =
  | { ok: true }
  | { ok: false; reason: "invalid" | "failed" };

const DEFAULT_FROM = "Arcade Vault <onboarding@resend.dev>";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function sendContactMessage(input: ContactInput): Promise<ContactResult> {
  // Una acción es un punto de entrada público: no se confía en el cliente.
  if (!input || typeof input !== "object") return { ok: false, reason: "invalid" };

  const name = String(input.name ?? "").trim();
  const email = String(input.email ?? "").trim();
  const msg = String(input.msg ?? "").trim();
  const website = String(input.website ?? "");

  // Honeypot lleno: se finge éxito para no dar pistas al bot.
  if (website !== "") return { ok: true };

  if (
    name.length < 1 || name.length > 60 ||
    email.length > 120 || !EMAIL_RE.test(email) ||
    msg.length < 1 || msg.length > 2000
  ) {
    return { ok: false, reason: "invalid" };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!apiKey || !to) {
    console.error(
      "[contacto] Falta configuración: define RESEND_API_KEY y CONTACT_TO_EMAIL en .env.local",
    );
    return { ok: false, reason: "failed" };
  }
  const from = process.env.CONTACT_FROM_EMAIL || DEFAULT_FROM;

  // Sin saltos de línea en el asunto, para evitar inyección de cabeceras.
  const subjectName = name.replace(/[\r\n]+/g, " ");

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to,
      replyTo: email,
      subject: `[Arcade Vault] Mensaje de ${subjectName}`,
      text: `Nombre: ${subjectName}\nCorreo: ${email}\n\n${msg}`,
    });
    if (error) {
      console.error("[contacto] Resend rechazó el envío:", error.name, error.message);
      return { ok: false, reason: "failed" };
    }
    return { ok: true };
  } catch (err) {
    console.error("[contacto] Error al llamar a Resend:", err);
    return { ok: false, reason: "failed" };
  }
}
