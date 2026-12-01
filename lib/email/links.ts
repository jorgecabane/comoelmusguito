/**
 * Enlaces firmados de los correos (HMAC con NEXTAUTH_SECRET), sin cuenta ni login:
 * - /preferencias-correo: identifica el correo; impide cambiar las preferencias de otra persona.
 * - /carrito/retomar: identifica el pedido sin pagar; impide recorrer pedidos ajenos.
 */

import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://comoelmusguito.cl';

const sign = (value: string, purpose = 'email-preferences') =>
  createHmac('sha256', `${purpose}:${process.env.NEXTAUTH_SECRET}`).update(value).digest('base64url');

function verify(value: string | null | undefined, t: string | null | undefined, purpose?: string): string | null {
  if (!value || !t || !process.env.NEXTAUTH_SECRET) return null;
  const expected = Buffer.from(sign(value, purpose));
  const given = Buffer.from(t);
  return given.length === expected.length && timingSafeEqual(given, expected) ? value : null;
}

/** Parámetros `e` (correo) y `t` (firma) del enlace */
export function preferencesParams(email: string): URLSearchParams {
  const e = email.trim().toLowerCase();
  return new URLSearchParams({ e, t: sign(e) });
}

export const preferencesUrl = (email: string) => `${SITE_URL}/preferencias-correo?${preferencesParams(email)}`;

/** Baja con un clic desde el cliente de correo (RFC 8058) de una lista */
export const oneClickUnsubscribeUrl = (email: string, list: EmailList) =>
  `${SITE_URL}/api/email/preferences?${preferencesParams(email)}&lista=${list}`;

export type EmailList = 'blog' | 'recordatorios';

/** Devuelve el correo si la firma es válida */
export const verifyPreferencesParams = (e: string | null | undefined, t: string | null | undefined) => verify(e, t);

/** Retomar un pedido sin pagar: vuelve a armar el carrito y pasa de nuevo por el checkout */
export const resumeOrderUrl = (orderId: string) =>
  `${SITE_URL}/carrito/retomar?${new URLSearchParams({ pedido: orderId, t: sign(orderId, 'resume-order') })}`;

/** Devuelve el ID del pedido si la firma es válida */
export const verifyResumeOrder = (pedido: string | null | undefined, t: string | null | undefined) =>
  verify(pedido, t, 'resume-order');
