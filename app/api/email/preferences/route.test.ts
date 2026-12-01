import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { preferencesParams } from '@/lib/email/preferences-link';
import { getEmailPreferences, setEmailPreferences } from '@/lib/sanity/newsletter';
import { POST } from './route';

vi.mock('@/lib/sanity/newsletter', () => ({ getEmailPreferences: vi.fn(), setEmailPreferences: vi.fn() }));
const m = <T,>(f: T) => f as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('NEXTAUTH_SECRET', 'secreto');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

const signed = () => preferencesParams('ana@x.cl');
const form = (fields: Record<string, string>) =>
  new NextRequest('https://musgo.test/api/email/preferences', { method: 'POST', body: new URLSearchParams(fields) });

describe('POST /api/email/preferences (formulario)', () => {
  it('guarda lo marcado y vuelve a la página', async () => {
    const res = await POST(form({ ...Object.fromEntries(signed()), blog: 'on', accion: 'guardar' }));
    expect(m(setEmailPreferences)).toHaveBeenCalledWith('ana@x.cl', { blog: true, reminders: false });
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toMatch(/\/preferencias-correo\?e=ana%40x\.cl&t=.+&estado=guardado$/);
  });

  it('«Darme de baja de todo» ignora las casillas', async () => {
    const res = await POST(form({ ...Object.fromEntries(signed()), blog: 'on', recordatorios: 'on', accion: 'baja' }));
    expect(m(setEmailPreferences)).toHaveBeenCalledWith('ana@x.cl', { blog: false, reminders: false });
    expect(res.headers.get('location')).toMatch(/estado=baja$/);
  });

  it('400 con una firma que no corresponde', async () => {
    const res = await POST(form({ e: 'otra@x.cl', t: signed().get('t')!, accion: 'baja' }));
    expect(res.status).toBe(400);
    expect(m(setEmailPreferences)).not.toHaveBeenCalled();
  });

  it('500 si Sanity falla', async () => {
    m(setEmailPreferences).mockRejectedValue(new Error('x'));
    expect((await POST(form({ ...Object.fromEntries(signed()), accion: 'guardar' }))).status).toBe(500);
  });
});

describe('POST /api/email/preferences?lista= (baja con un clic)', () => {
  const oneClick = (lista: string, params = signed()) =>
    POST(new NextRequest(`https://musgo.test/api/email/preferences?${params}&lista=${lista}`, {
      method: 'POST',
      body: 'List-Unsubscribe=One-Click',
    }));

  it('quita solo esa lista y deja la otra como estaba', async () => {
    m(getEmailPreferences).mockResolvedValue({ blog: true, reminders: true });
    expect((await oneClick('blog')).status).toBe(200);
    expect(m(setEmailPreferences)).toHaveBeenCalledWith('ana@x.cl', { blog: false, reminders: true });
    await oneClick('recordatorios');
    expect(m(setEmailPreferences)).toHaveBeenLastCalledWith('ana@x.cl', { blog: true, reminders: false });
  });

  it('400 sin firma válida', async () => {
    const bad = new URLSearchParams({ e: 'ana@x.cl', t: 'malo' });
    expect((await oneClick('blog', bad)).status).toBe(400);
  });
});
