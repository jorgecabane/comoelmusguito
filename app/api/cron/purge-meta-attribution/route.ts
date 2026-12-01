/**
 * API Route (cron): purga de datos de atribución de Meta
 * GET /api/cron/purge-meta-attribution
 *
 * Borra la IP, el navegador y las cookies de Meta guardadas en pedidos que nunca
 * se pagaron (7 días). Es lo que respalda lo que dice /privacidad, sección 8.
 * Protegido por CRON_SECRET: Vercel Cron envía `Authorization: Bearer ${CRON_SECRET}`.
 */

import { NextResponse } from 'next/server';
import { purgeStaleMetaAttribution } from '@/lib/sanity/orders';
import { rejectUnlessCron } from '@/lib/cron/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const rejected = rejectUnlessCron(request);
  if (rejected) return rejected;

  try {
    const purged = await purgeStaleMetaAttribution();
    console.log(`[cron] metaAttribution borrada en ${purged} pedido(s) pendientes`);
    return NextResponse.json({ success: true, purged });
  } catch (error) {
    console.error('[cron] Error purgando metaAttribution:', error);
    return NextResponse.json({ error: 'Error al purgar los datos de atribución' }, { status: 500 });
  }
}
