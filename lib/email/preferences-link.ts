/**
 * Enlace firmado a /preferencias-correo: identifica el correo sin cuenta ni login.
 * La firma (HMAC con NEXTAUTH_SECRET) impide cambiar las preferencias de otra persona.
 */

import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://comoelmusguito.cl';

const sign = (email: string) =>
  createHmac('sha256', `email-preferences:${process.env.NEXTAUTH_SECRET}`).update(email).digest('base64url');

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
export function verifyPreferencesParams(e: string | null | undefined, t: string | null | undefined): string | null {
  if (!e || !t || !process.env.NEXTAUTH_SECRET) return null;
  const expected = Buffer.from(sign(e));
  const given = Buffer.from(t);
  return given.length === expected.length && timingSafeEqual(given, expected) ? e : null;
}
