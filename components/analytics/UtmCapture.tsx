/**
 * Guarda el origen de la visita (UTM / sitio de referencia) al llegar al sitio.
 * Ver lib/analytics/utm.ts.
 */

'use client';

import { useEffect } from 'react';
import { UTM_COOKIE, UTM_MAX_AGE_DAYS, utmCookieValue } from '@/lib/analytics/utm';

export function UtmCapture() {
  useEffect(() => {
    const { search, hostname, protocol } = window.location;
    const value = utmCookieValue(search, document.referrer, hostname);
    if (!value) return;
    const secure = protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${UTM_COOKIE}=${encodeURIComponent(value)}; Max-Age=${UTM_MAX_AGE_DAYS * 86400}; Path=/; SameSite=Lax${secure}`;
  }, []);

  return null;
}
