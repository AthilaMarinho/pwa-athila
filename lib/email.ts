/**
 * Envio de e-mails transacionais (códigos de autenticação).
 *
 * Com RESEND_API_KEY configurada, envia de verdade via Resend
 * (EMAIL_FROM define o remetente; sem domínio verificado, o Resend só
 * entrega para o e-mail dono da conta usando onboarding@resend.dev).
 * Sem a chave, roda em modo demonstração: o código é exibido na tela
 * para o fluxo poder ser testado, e nada é enviado.
 */
export interface SendCodeResult {
  delivered: boolean
  demoCode?: string
}

export async function sendAuthCodeEmail(
  email: string,
  code: string,
  purpose: 'verify-email' | 'reset-password',
): Promise<SendCodeResult> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    console.log(`[auth] código ${purpose} para ${email}: ${code} (modo demonstração)`)
    return { delivered: false, demoCode: code }
  }
  const subject =
    purpose === 'verify-email'
      ? 'Confirme seu e-mail — SmartMarket Delivery'
      : 'Redefina sua senha — SmartMarket Delivery'
  const action =
    purpose === 'verify-email' ? 'confirmar seu e-mail' : 'redefinir sua senha'
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? 'SmartMarket Delivery <onboarding@resend.dev>',
      to: [email],
      subject,
      html: `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:24px">
        <h2 style="color:#142D27">SmartMarket Delivery</h2>
        <p>Use o código abaixo para ${action}. Ele vale por 10 minutos.</p>
        <p style="font-size:32px;font-weight:700;letter-spacing:8px;color:#107A50">${code}</p>
        <p style="color:#666;font-size:13px">Se você não pediu este código, ignore este e-mail.</p>
      </div>`,
      text: `Seu código para ${action} é ${code}. Ele vale por 10 minutos.`,
    }),
  })
  if (!response.ok) {
    console.error('[auth] falha ao enviar e-mail via Resend:', response.status)
    return { delivered: false }
  }
  return { delivered: true }
}
