/**
 * API Route (cron diario, 10:00 Chile): correos programados
 * GET /api/cron/emails
 *
 * - Aviso a los suscriptores de los proyectos marcados «Avisar a los suscriptores».
 * - Recordatorio de pago sin terminar (ver getOrdersToRemind).
 * Cada tarea es independiente: si una falla, la otra igual se envía. Protegido por CRON_SECRET.
 */

import { NextResponse } from 'next/server';
import { rejectUnlessCron } from '@/lib/cron/auth';
import { getActiveSubscriberEmails, getPostsToAnnounce, markPostAnnounced } from '@/lib/sanity/newsletter';
import { getOrdersToRemind, markRemindersSent } from '@/lib/sanity/orders';
import { sendNewPostEmails, sendReminderEmails } from '@/lib/resend/newsletter';

export const dynamic = 'force-dynamic';

async function announcePosts() {
  const posts = await getPostsToAnnounce();
  const emails = posts.length ? await getActiveSubscriberEmails() : [];
  for (const post of posts) {
    await sendNewPostEmails(post, emails);
    await markPostAnnounced(post._id);
  }
  return { posts: posts.length, recipients: emails.length };
}

async function remindUnpaidOrders() {
  const { toSend, skipped } = await getOrdersToRemind();
  await sendReminderEmails(toSend);
  await markRemindersSent([...toSend.map((o) => o._id), ...skipped]);
  return { reminders: toSend.length };
}

export async function GET(request: Request) {
  const rejected = rejectUnlessCron(request);
  if (rejected) return rejected;

  const [blog, reminders] = await Promise.allSettled([announcePosts(), remindUnpaidOrders()]);
  const failed = [blog, reminders].filter((r) => r.status === 'rejected');
  for (const r of failed) console.error('[cron] Error enviando correos programados:', (r as PromiseRejectedResult).reason);

  const result = {
    blog: blog.status === 'fulfilled' ? blog.value : 'error',
    reminders: reminders.status === 'fulfilled' ? reminders.value : 'error',
  };
  console.log('[cron] Correos programados:', JSON.stringify(result));
  return NextResponse.json(result, { status: failed.length ? 500 : 200 });
}
