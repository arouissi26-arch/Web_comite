import nodemailer from "nodemailer";
const mode = process.env.EMAIL_TRANSPORT ?? "json";
if (!["json", "mailpit", "smtp"].includes(mode)) throw new Error("EMAIL_TRANSPORT debe ser json, mailpit o smtp.");
// Direcciones reservadas para pruebas: nunca se aceptan destinatarios reales en este comando.
const message = {
  from: "[EJEMPLO] Comissió <sender@example.invalid>",
  to: "recipient@example.invalid",
  subject: "[EJEMPLO] Confirmación de suscripción",
  text: "[EJEMPLO] Mensaje de prueba. No confirma una suscripción real. Enlace ficticio no válido: https://example.invalid/confirmar?token=EXEMPLO_NO_VALIDO.",
};
if (mode === "mailpit") {
  const transport = nodemailer.createTransport({ host:"127.0.0.1", port:1025, secure:false, ignoreTLS:true, connectionTimeout:3000 });
  await transport.sendMail(message);
  transport.close();
  console.log("[EJEMPLO] Entregado al servidor Mailpit local, no a destinatarios reales.");
} else {
  // Incluso en modo smtp este comando nunca conecta a un servidor externo.
  const transport = nodemailer.createTransport({ jsonTransport:true });
  const result = await transport.sendMail(message);
  transport.close();
  console.log(`[EJEMPLO] ${mode}: simulación sin envío.`, result.message);
}
