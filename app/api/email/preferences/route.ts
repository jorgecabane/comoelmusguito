/**
 * POST /api/email/preferences
 *
 * - Formulario de /preferencias-correo (e, t, blog, recordatorios, accion) → vuelve a la página.
 * - Baja con un clic desde Gmail/Yahoo (RFC 8058): ?e&t&lista=blog|recordatorios → 200.
 * El enlace va firmado (ver lib/email/preferences-link.ts): sin firma válida no se cambia nada.
 */

import { NextRequest, NextResponse } from 'next/server';
import { preferencesParams, verifyPreferencesParams } from '@/lib/email/preferences-link';
import { getEmailPreferences, setEmailPreferences } from '@/lib/sanity/newsletter';

export async function POST(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const list = query.get('lista');

  try {
    if (list === 'blog' || list === 'recordatorios') {
      const email = verifyPreferencesParams(query.get('e'), query.get('t'));
      if (!email) return NextResponse.json({ error: 'Enlace inválido' }, { status: 400 });
      const prefs = await getEmailPreferences(email);
      await setEmailPreferences(email, { ...prefs, [list === 'blog' ? 'blog' : 'reminders']: false });
      return NextResponse.json({ success: true });
    }

    const form = await request.formData();
    const email = verifyPreferencesParams(form.get('e')?.toString(), form.get('t')?.toString());
    if (!email) return NextResponse.json({ error: 'Enlace inválido' }, { status: 400 });

    const all = form.get('accion') === 'baja';
    await setEmailPreferences(email, {
      blog: !all && form.get('blog') === 'on',
      reminders: !all && form.get('recordatorios') === 'on',
    });
    const back = new URL(`/preferencias-correo?${preferencesParams(email)}&estado=${all ? 'baja' : 'guardado'}`, request.url);
    return NextResponse.redirect(back, 303);
  } catch (error) {
    console.error('[email/preferences] Error guardando preferencias:', error);
    return NextResponse.json({ error: 'No pudimos guardar tus preferencias' }, { status: 500 });
  }
}
