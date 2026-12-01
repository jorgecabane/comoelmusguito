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

describe('recordatorio de pago sin terminar', () => {
  const order = {
    _id: 'o1', orderId: 'ORD-1', customerEmail: 'ana@x.cl', customerName: 'Ana <b>', total: 53990, currency: 'CLP' as const,
    createdAt: '2026-11-28T21:12:00.000Z',
    items: [{ id: 'w1', type: 'workshop' as const, name: 'Taller & musgo', slug: 'taller', price: 45000, currency: 'CLP' as const, quantity: 1 }],
  };

  it('lista los productos, lleva a retomar en el sitio (no a Flow) y escapa los datos', async () => {
    const { reminderEmail } = await load();
    const { html } = reminderEmail(order);
    expect(html).toContain('Hola Ana &lt;b&gt;');
    expect(html).toContain('Taller &amp; musgo');
    expect(html).toContain('$45.000');
    expect(html).toMatch(/\/carrito\/retomar\?pedido=ORD-1&(amp;)?t=/);
    expect(html).not.toContain('flow.cl');
    expect(html).toContain('Es el único recordatorio');
  });

  it('se envía con la baja con un clic de la lista de recordatorios', async () => {
    const { sendReminderEmails } = await load();
    await sendReminderEmails([order]);
    const [msg] = send.mock.calls[0][0];
    expect(msg.to).toBe('ana@x.cl');
    expect(msg.headers['List-Unsubscribe']).toMatch(/&lista=recordatorios>$/);
  });
});
