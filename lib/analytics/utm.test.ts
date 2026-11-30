import { describe, expect, it } from 'vitest';
import { parseUtmCookie, utmCookieValue } from './utm';

const HOST = 'comoelmusguito.cl';

describe('utmCookieValue', () => {
  it('guarda los utm_* y el sitio de referencia externo', () => {
    const v = utmCookieValue('?utm_source=facebook&utm_campaign=Navidad 2026&x=1', 'https://l.instagram.com/abc', HOST);
    expect(parseUtmCookie(v!)).toEqual({ source: 'facebook', campaign: 'Navidad 2026', referrer: 'l.instagram.com' });
  });

  it('no pisa la campaña anterior en visitas directas o internas', () => {
    expect(utmCookieValue('', '', HOST)).toBeNull();
    expect(utmCookieValue('?a=1', `https://${HOST}/terrarios`, HOST)).toBeNull();
  });

  it('acota el largo y descarta referrers inválidos', () => {
    const v = utmCookieValue(`?utm_term=${'x'.repeat(500)}`, 'no es url', HOST);
    expect(parseUtmCookie(v!)).toEqual({ term: 'x'.repeat(150) });
  });
});

describe('parseUtmCookie', () => {
  it('ignora claves desconocidas y valores vacíos', () => {
    expect(parseUtmCookie('source=google&evil=1&medium=')).toEqual({ source: 'google' });
    expect(parseUtmCookie('evil=1')).toBeUndefined();
    expect(parseUtmCookie(undefined)).toBeUndefined();
  });
});
