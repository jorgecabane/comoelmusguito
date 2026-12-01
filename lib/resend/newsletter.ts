/**
 * Correos que no son de una compra (aviso de proyecto nuevo, recordatorio de pago
 * sin terminar): llevan siempre el enlace a /preferencias-correo y la baja con
 * un clic que piden Gmail y Yahoo (cabeceras List-Unsubscribe).
 */

import 'server-only';
import { BRAND, EMAIL_FROM, resend } from '@/lib/resend/client';
import { escapeHtml } from '@/lib/utils/sanitize';
import { oneClickUnsubscribeUrl, preferencesUrl, resumeOrderUrl, type EmailList } from '@/lib/email/links';
import { formatDateLong, formatPrice } from '@/lib/sanity/utils';
import { urlFor } from '@/sanity/lib/image';
import type { PostToAnnounce } from '@/lib/sanity/newsletter';
import type { OrderToRemind } from '@/lib/sanity/orders';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://comoelmusguito.cl';
/** Máximo de correos por llamada a la API de lotes de Resend */
const BATCH_SIZE = 100;

const listUnsubscribeHeaders = (email: string, list: EmailList) => ({
  'List-Unsubscribe': `<${oneClickUnsubscribeUrl(email, list)}>`,
  'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
});

/** Marco común: cabecera con la marca, contenido y pie con el motivo del correo y los enlaces de baja */
export function emailLayout({ title, body, footer, email }: { title: string; body: string; footer: string; email: string }) {
  const link = `color: ${BRAND.terracotaClaro};`;
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${escapeHtml(title)}</title></head>
<body style="margin: 0; padding: 0; background-color: ${BRAND.crema}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; color: ${BRAND.bosque};">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: ${BRAND.crema}; padding: 32px 16px;"><tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: ${BRAND.blanco}; border-radius: 16px; overflow: hidden;">
      <tr><td style="background: ${BRAND.bosque}; padding: 32px 30px; text-align: center;">
        <div style="color: ${BRAND.crema}; font-family: Georgia, 'Times New Roman', serif; font-size: 30px;">Como el musguito</div>
      </td></tr>
      ${body}
      <tr><td style="background: ${BRAND.bosque}; padding: 24px 30px; text-align: center; font-size: 13px; line-height: 1.6; color: ${BRAND.crema};">
        <p style="margin: 0 0 10px 0;">${footer}</p>
        <p style="margin: 0;"><a href="${preferencesUrl(email)}" style="${link}">Darme de baja o elegir qué correos recibo</a></p>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
}

const button = (href: string, text: string) =>
  `<a href="${href}" style="display: inline-block; background: ${BRAND.terracota}; color: ${BRAND.crema}; text-decoration: none; font-weight: 600; font-size: 16px; padding: 14px 28px; border-radius: 10px;">${text}</a>`;

export function newPostEmail(post: PostToAnnounce, email: string) {
  const url = `${SITE_URL}/proyectos/${encodeURIComponent(post.slug)}`;
  const image = post.image
    ? `<tr><td><img src="${urlFor(post.image).width(1200).height(600).fit('crop').auto('format').url()}" width="600" alt="" style="display: block; width: 100%; height: auto;"></td></tr>`
    : '';
  const body = `${image}
      <tr><td style="padding: 32px 30px;">
        <p style="margin: 0 0 12px 0; font-size: 13px; letter-spacing: 0.06em; text-transform: uppercase; color: ${BRAND.textoSuave};">Nuevo en el blog</p>
        <h1 style="margin: 0 0 16px 0; font-family: Georgia, 'Times New Roman', serif; font-size: 28px; line-height: 1.25; font-weight: normal; color: ${BRAND.bosque};">${escapeHtml(post.name)}</h1>
        ${post.excerpt ? `<p style="margin: 0 0 24px 0; font-size: 16px; line-height: 1.65; color: ${BRAND.texto};">${escapeHtml(post.excerpt)}</p>` : ''}
        ${button(url, 'Leer el artículo')}
      </td></tr>`;
  return {
    subject: post.name,
    html: emailLayout({
      title: post.name,
      body,
      email,
      footer: 'Recibes este correo porque te suscribiste a las novedades de Como el musguito.',
    }),
  };
}

export function reminderEmail(order: OrderToRemind) {
  const cell = `padding: 10px 0; border-bottom: 1px solid ${BRAND.linea}; font-size: 15px; color: ${BRAND.bosque};`;
  const rows = order.items
    .map((i) => `
          <tr>
            <td style="${cell}"><strong>${escapeHtml(i.name)}</strong><br><span style="font-size: 13px; color: ${BRAND.textoSuave};">${i.quantity} ${i.quantity === 1 ? 'unidad' : 'unidades'}</span></td>
            <td align="right" style="${cell} font-weight: 600; white-space: nowrap;">${formatPrice(i.price * i.quantity, i.currency)}</td>
          </tr>`)
    .join('');
  const p = `margin: 0 0 16px 0; font-size: 16px; line-height: 1.6; color: ${BRAND.texto};`;
  const body = `
      <tr><td style="padding: 32px 30px;">
        <h1 style="margin: 0 0 16px 0; font-size: 24px; color: ${BRAND.bosque};">Tu pedido quedó a medio camino</h1>
        <p style="${p}">Hola${order.customerName ? ` ${escapeHtml(order.customerName)}` : ''},</p>
        <p style="${p}">Vimos que empezaste una compra pero el pago no se completó. Guardamos tu pedido para que puedas retomarlo cuando quieras.</p>
        <table width="100%" cellpadding="0" cellspacing="0" style="background: ${BRAND.cremaPanel}; border-radius: 12px; padding: 8px 20px; margin: 8px 0 24px 0;">
          ${rows}
          <tr><td style="padding: 12px 0; font-size: 16px; font-weight: 600;">Total</td><td align="right" style="padding: 12px 0; font-size: 16px; font-weight: 600;">${formatPrice(order.total, order.currency)}</td></tr>
        </table>
        <p style="margin: 0 0 24px 0; text-align: center;">${button(resumeOrderUrl(order.orderId), 'Retomar mi compra')}</p>
        <p style="${p}">Los precios y los cupos se vuelven a confirmar al pagar: no podemos reservar un cupo de taller hasta que se complete el pago.</p>
        <p style="margin: 0; font-size: 15px; line-height: 1.6; color: ${BRAND.texto};">¿Tuviste un problema al pagar? Responde este correo y te ayudamos.</p>
      </td></tr>`;
  return {
    subject: 'Tu pedido en Como el musguito quedó a medio camino',
    html: emailLayout({
      title: 'Tu pedido quedó a medio camino',
      body,
      email: order.customerEmail,
      footer: `Te escribimos porque iniciaste una compra en comoelmusguito.cl el ${formatDateLong(order.createdAt)}. Es el único recordatorio que enviaremos por este pedido.`,
    }),
  };
}

/** Lanza si Resend rechaza un lote. ponytail: un fallo a mitad repite los lotes ya enviados al reintentar; con <100 destinatarios es un solo lote */
async function sendBatch(emails: { to: string; subject: string; html: string; list: EmailList }[]): Promise<void> {
  if (!resend) throw new Error('RESEND_API_KEY no configurada');
  for (let i = 0; i < emails.length; i += BATCH_SIZE) {
    const batch = emails
      .slice(i, i + BATCH_SIZE)
      .map(({ to, subject, html, list }) => ({ from: EMAIL_FROM, to, subject, html, headers: listUnsubscribeHeaders(to, list) }));
    const { error } = await resend.batch.send(batch);
    if (error) throw new Error(`Resend rechazó el lote: ${error.message}`);
  }
}

/** Aviso de proyecto nuevo a todos los suscriptores (el post queda sin marcar si falla y se reintenta mañana) */
export const sendNewPostEmails = (post: PostToAnnounce, emails: string[]) =>
  sendBatch(emails.map((to) => ({ to, list: 'blog' as const, ...newPostEmail(post, to) })));

export const sendReminderEmails = (orders: OrderToRemind[]) =>
  sendBatch(orders.map((o) => ({ to: o.customerEmail, list: 'recordatorios' as const, ...reminderEmail(o) })));
