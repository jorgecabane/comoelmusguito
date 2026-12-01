import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getActiveSubscriberEmails, getPostsToAnnounce, markPostAnnounced } from '@/lib/sanity/newsletter';
import { sendNewPostEmails } from '@/lib/resend/newsletter';
import { GET } from './route';

vi.mock('@/lib/sanity/newsletter', () => ({
  getActiveSubscriberEmails: vi.fn(),
  getPostsToAnnounce: vi.fn(),
  markPostAnnounced: vi.fn(),
}));
vi.mock('@/lib/resend/newsletter', () => ({ sendNewPostEmails: vi.fn() }));
const m = <T,>(f: T) => f as unknown as ReturnType<typeof vi.fn>;
const req = (authorization = 'Bearer cron-secret') => new Request('https://musgo.test/api/cron/emails', { headers: { authorization } });

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('CRON_SECRET', 'cron-secret');
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('GET /api/cron/emails', () => {
  it('401 sin el secreto del cron', async () => {
    expect((await GET(req('Bearer otro'))).status).toBe(401);
    expect(m(getPostsToAnnounce)).not.toHaveBeenCalled();
  });

  it('sin proyectos por avisar no consulta suscriptores', async () => {
    m(getPostsToAnnounce).mockResolvedValue([]);
    expect(await (await GET(req())).json()).toEqual({ success: true, posts: 0, recipients: 0 });
    expect(m(getActiveSubscriberEmails)).not.toHaveBeenCalled();
  });

  it('envía cada proyecto y recién entonces lo marca como avisado', async () => {
    const post = { _id: 'p1', name: 'Terrario', slug: 'terrario' };
    m(getPostsToAnnounce).mockResolvedValue([post]);
    m(getActiveSubscriberEmails).mockResolvedValue(['a@x.cl', 'b@x.cl']);
    expect((await GET(req())).status).toBe(200);
    expect(m(sendNewPostEmails)).toHaveBeenCalledWith(post, ['a@x.cl', 'b@x.cl']);
    expect(m(markPostAnnounced)).toHaveBeenCalledWith('p1');
  });

  it('si el envío falla no lo marca (se reintenta mañana) y responde 500', async () => {
    m(getPostsToAnnounce).mockResolvedValue([{ _id: 'p1', name: 'x', slug: 'x' }]);
    m(getActiveSubscriberEmails).mockResolvedValue(['a@x.cl']);
    m(sendNewPostEmails).mockRejectedValue(new Error('resend'));
    expect((await GET(req())).status).toBe(500);
    expect(m(markPostAnnounced)).not.toHaveBeenCalled();
  });
});
