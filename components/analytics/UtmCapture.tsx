/**
 * Guarda el origen de la visita (UTM / sitio de referencia) al llegar al sitio.
 * Ver lib/analytics/utm.ts.
 */

'use client';

import { useEffect } from 'react';
import {
  FIRST_TOUCH_COOKIE,
  FIRST_TOUCH_MAX_AGE_DAYS,
  firstTouchCookieValue,
  UTM_COOKIE,
  UTM_MAX_AGE_DAYS,
  utmCookieValue,
} from '@/lib/analytics/utm';

export function UtmCapture() {
  useEffect(() => {
    const { search, hostname, pathname, protocol } = window.location;
    const secure = protocol === 'https:' ? '; Secure' : '';
    const setCookie = (name: string, value: string, days: number) => {
      document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${days * 86400}; Path=/; SameSite=Lax${secure}`;
    };

    if (!document.cookie.split('; ').some((c) => c.startsWith(`${FIRST_TOUCH_COOKIE}=`))) {
      setCookie(FIRST_TOUCH_COOKIE, firstTouchCookieValue(search, document.referrer, hostname, pathname, new Date()), FIRST_TOUCH_MAX_AGE_DAYS);
    }
    const value = utmCookieValue(search, document.referrer, hostname, pathname);
    if (value) setCookie(UTM_COOKIE, value, UTM_MAX_AGE_DAYS);
  }, []);

  return null;
}
