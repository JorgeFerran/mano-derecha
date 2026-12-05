/**
 * Envío de correos. De momento solo hay modo "console": el correo se escribe en el
 * registro del servidor. Para producción, conecta aquí un proveedor (SMTP, Resend, SES…).
 */
export async function sendMail(config, { to, subject, text }) {
  if (config.mailMode === 'console') {
    console.log(`\n[correo] Para: ${to}\n[correo] Asunto: ${subject}\n${text}\n`);
    return;
  }
  throw new Error(`MAIL_MODE "${config.mailMode}" no está implementado.`);
}
