/**
 * Correos que no son de una compra (aviso de proyecto nuevo, y más adelante
 * recordatorios): llevan siempre el enlace a /preferencias-correo y la baja con
 * un clic que piden Gmail y Yahoo (cabeceras List-Unsubscribe).
 */

import 'server-only';
import { BRAND, EMAIL_FROM, resend } from '@/lib/resend/client';
import { escapeHtml } from '@/lib/utils/sanitize';
import { oneClickUnsubscribeUrl, preferencesUrl, type EmailList } from '@/lib/email/preferences-link';
import { urlFor } from '@/sanity/lib/image';
import type { PostToAnnounce } from '@/lib/sanity/newsletter';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://comoelmusguito.cl';
/** Máximo de correos por llamada a la API de lotes de Resend */
const BATCH_SIZE = 100;

export const listUnsubscribeHeaders = (email: string, list: EmailList) => ({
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

/** Envía el aviso a todos; lanza si Resend rechaza un lote (el post queda sin marcar y se reintenta mañana) */
export async function sendNewPostEmails(post: PostToAnnounce, emails: string[]): Promise<void> {
  if (!resend) throw new Error('RESEND_API_KEY no configurada');
  for (let i = 0; i < emails.length; i += BATCH_SIZE) {
    const batch = emails.slice(i, i + BATCH_SIZE).map((to) => ({
      from: EMAIL_FROM,
      to,
      ...newPostEmail(post, to),
      headers: listUnsubscribeHeaders(to, 'blog'),
    }));
    const { error } = await resend.batch.send(batch);
    if (error) throw new Error(`Resend rechazó el lote: ${error.message}`);
  }
}
