import { NextResponse } from 'next/server';

/** Vercel Cron envía `Authorization: Bearer ${CRON_SECRET}`; devuelve la respuesta de error o null si pasa */
export function rejectUnlessCron(request: Request): NextResponse | null {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json({ error: 'CRON_SECRET no configurado en variables de entorno' }, { status: 500 });
  }
  if (request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  return null;
}
