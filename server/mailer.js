/**
 * Envío de correos.
 *  - MAIL_MODE=console (por defecto): el correo se escribe en el registro del servidor.
 *  - MAIL_MODE=resend: envío real con la API de Resend (RESEND_API_KEY y MAIL_FROM).
 */
export async function sendMail(config, { to, subject, text }) {
  if (config.mailMode === 'console') {
    console.log(`\n[correo] Para: ${to}\n[correo] Asunto: ${subject}\n${text}\n`);
    return;
  }
  if (config.mailMode === 'resend') {
    if (!config.resendKey) throw new Error('Falta RESEND_API_KEY.');
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: config.mailFrom, to: [to], subject, text }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`Resend respondió ${res.status}`);
    return;
  }
  throw new Error(`MAIL_MODE "${config.mailMode}" no está implementado.`);
}
