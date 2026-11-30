import { describe, expect, it } from 'vitest';
import { firstTouchCookieValue, parseFirstTouchCookie, parseUtmCookie, utmCookieValue } from './utm';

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

  it('guarda la página de llegada (sin query) junto a la campaña', () => {
    const v = utmCookieValue('?utm_source=newsletter', '', HOST, '/talleres/kokedamas');
    expect(parseUtmCookie(v!)).toEqual({ source: 'newsletter', landing: '/talleres/kokedamas' });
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

describe('primera visita', () => {
  const now = new Date('2026-11-30T15:00:00.000Z');

  it('se guarda incluso en una visita directa, con página de llegada y fecha', () => {
    const v = firstTouchCookieValue('', '', HOST, '/', now);
    expect(parseFirstTouchCookie(v)).toEqual({ landing: '/', firstVisitAt: '2026-11-30T15:00:00.000Z' });
  });

  it('incluye la campaña y el sitio de referencia de esa primera visita', () => {
    const v = firstTouchCookieValue('?utm_source=instagram&utm_medium=bio', 'https://l.instagram.com/', HOST, '/terrarios', now);
    expect(parseFirstTouchCookie(v)).toEqual({
      source: 'instagram',
      medium: 'bio',
      referrer: 'l.instagram.com',
      landing: '/terrarios',
      firstVisitAt: '2026-11-30T15:00:00.000Z',
    });
  });

  it('descarta fechas inválidas y cookies vacías', () => {
    expect(parseFirstTouchCookie('landing=%2F&at=ayer')).toEqual({ landing: '/' });
    expect(parseFirstTouchCookie('at=ayer')).toBeUndefined();
    expect(parseFirstTouchCookie(undefined)).toBeUndefined();
  });
});
