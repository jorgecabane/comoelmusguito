/**
 * API Route (cron diario, 10:00 Chile): correos programados
 * GET /api/cron/emails
 *
 * Avisa a los suscriptores de los proyectos marcados «Avisar a los suscriptores».
 * Protegido por CRON_SECRET.
 */

import { NextResponse } from 'next/server';
import { rejectUnlessCron } from '@/lib/cron/auth';
import { getActiveSubscriberEmails, getPostsToAnnounce, markPostAnnounced } from '@/lib/sanity/newsletter';
import { sendNewPostEmails } from '@/lib/resend/newsletter';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const rejected = rejectUnlessCron(request);
  if (rejected) return rejected;

  try {
    const posts = await getPostsToAnnounce();
    const emails = posts.length ? await getActiveSubscriberEmails() : [];
    for (const post of posts) {
      await sendNewPostEmails(post, emails);
      await markPostAnnounced(post._id);
    }
    console.log(`[cron] Aviso de ${posts.length} proyecto(s) a ${emails.length} suscriptor(es)`);
    return NextResponse.json({ success: true, posts: posts.length, recipients: emails.length });
  } catch (error) {
    console.error('[cron] Error enviando correos programados:', error);
    return NextResponse.json({ error: 'Error enviando correos programados' }, { status: 500 });
  }
}
