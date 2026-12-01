import { beforeEach, describe, expect, it, vi } from 'vitest';
import { oneClickUnsubscribeUrl, preferencesParams, preferencesUrl, resumeOrderUrl, verifyPreferencesParams, verifyResumeOrder } from './links';

beforeEach(() => vi.stubEnv('NEXTAUTH_SECRET', 'secreto'));

describe('enlace de preferencias', () => {
  it('firma el correo normalizado y la firma se verifica', () => {
    const p = preferencesParams(' Ana@X.cl ');
    expect(p.get('e')).toBe('ana@x.cl');
    expect(verifyPreferencesParams(p.get('e'), p.get('t'))).toBe('ana@x.cl');
  });

  it('rechaza otra persona, firma alterada o faltante y secreto ausente', () => {
    const t = preferencesParams('ana@x.cl').get('t');
    expect(verifyPreferencesParams('otra@x.cl', t)).toBeNull();
    expect(verifyPreferencesParams('ana@x.cl', `${t}x`)).toBeNull();
    expect(verifyPreferencesParams('ana@x.cl', null)).toBeNull();
    vi.stubEnv('NEXTAUTH_SECRET', '');
    expect(verifyPreferencesParams('ana@x.cl', t)).toBeNull();
  });

  it('arma las URLs de la página y de la baja con un clic', () => {
    expect(preferencesUrl('ana@x.cl')).toMatch(/\/preferencias-correo\?e=ana%40x\.cl&t=/);
    expect(oneClickUnsubscribeUrl('ana@x.cl', 'blog')).toMatch(/\/api\/email\/preferences\?e=ana%40x\.cl&t=.+&lista=blog$/);
  });
});

describe('enlace para retomar un pedido', () => {
  it('se verifica solo para ese pedido y no sirve como enlace de preferencias', () => {
    const url = new URL(resumeOrderUrl('ORD-1'));
    expect(url.pathname).toBe('/carrito/retomar');
    const t = url.searchParams.get('t');
    expect(verifyResumeOrder('ORD-1', t)).toBe('ORD-1');
    expect(verifyResumeOrder('ORD-2', t)).toBeNull();
    expect(verifyPreferencesParams('ORD-1', t)).toBeNull();
  });
});
