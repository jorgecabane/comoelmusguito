import { beforeEach, describe, expect, it, vi } from 'vitest';

const send = vi.hoisted(() => vi.fn());
vi.mock('resend', () => ({ Resend: class { batch = { send }; emails = { send: vi.fn() }; } }));
vi.mock('@/sanity/lib/image', () => ({
  urlFor: () => { const b: any = { url: () => 'https://cdn.test/img.jpg' }; b.width = b.height = b.fit = b.auto = () => b; return b; },
  getSanityImageUrl: vi.fn(),
}));

async function load() {
  vi.resetModules();
  vi.stubEnv('RESEND_API_KEY', 're_test');
  vi.stubEnv('NEXTAUTH_SECRET', 'secreto');
  return import('./newsletter');
}

const post = { _id: 'p1', name: 'Musgo <y> agua', slug: 'musgo-agua', excerpt: 'Cómo & cuándo', image: { asset: { _ref: 'x' } } };

beforeEach(() => send.mockReset().mockResolvedValue({ data: {}, error: null }));

describe('correo de proyecto nuevo', () => {
  it('escapa el contenido y enlaza al proyecto y a las preferencias', async () => {
    const { newPostEmail } = await load();
    const { subject, html } = newPostEmail(post, 'ana@x.cl');
    expect(subject).toBe('Musgo <y> agua');
    expect(html).toContain('Musgo &lt;y&gt; agua');
    expect(html).toContain('Cómo &amp; cuándo');
    expect(html).toContain('/proyectos/musgo-agua');
    expect(html).toContain('https://cdn.test/img.jpg');
    expect(html).toMatch(/\/preferencias-correo\?e=ana%40x\.cl&amp;t=|\/preferencias-correo\?e=ana%40x\.cl&t=/);
  });

  it('envía en lotes de 100 con la baja con un clic de cada destinatario', async () => {
    const { sendNewPostEmails } = await load();
    const emails = Array.from({ length: 150 }, (_, i) => `p${i}@x.cl`);
    await sendNewPostEmails(post, emails);
    expect(send).toHaveBeenCalledTimes(2);
    const first = send.mock.calls[0][0];
    expect(first).toHaveLength(100);
    expect(first[0].to).toBe('p0@x.cl');
    expect(first[0].headers['List-Unsubscribe']).toMatch(/^<https:.+e=p0%40x\.cl.+&lista=blog>$/);
    expect(first[0].headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
  });

  it('lanza si Resend rechaza un lote', async () => {
    const { sendNewPostEmails } = await load();
    send.mockResolvedValue({ data: null, error: { message: 'límite' } });
    await expect(sendNewPostEmails(post, ['a@x.cl'])).rejects.toThrow('límite');
  });
});
