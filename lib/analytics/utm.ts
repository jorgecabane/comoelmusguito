/**
 * Origen de la visita (parámetros UTM de la campaña) para saber qué campaña trajo cada venta.
 *
 * Al llegar al sitio desde un enlace con `utm_*` (o desde otro sitio) se guarda en la cookie
 * propia `cem_utm` por 30 días; gana la última campaña. La primera visita (con o sin campaña)
 * se guarda una sola vez en `cem_first` por 90 días. Al crear el pedido el servidor lee ambas
 * y las guarda en la orden. No depende de ninguna herramienta de analítica.
 */

export const UTM_COOKIE = 'cem_utm';
export const UTM_MAX_AGE_DAYS = 30;
export const FIRST_TOUCH_COOKIE = 'cem_first';
export const FIRST_TOUCH_MAX_AGE_DAYS = 90;

const UTM_KEYS = ['source', 'medium', 'campaign', 'content', 'term'] as const;
/** Valores acotados: vienen del cliente y se guardan en la base de datos */
const MAX_LEN = 150;

export type OrderUtm = Partial<Record<(typeof UTM_KEYS)[number] | 'referrer' | 'landing', string>>;
export type OrderFirstTouch = OrderUtm & { firstVisitAt?: string };

/** Campaña (utm_*) y sitio de referencia externo de la URL de llegada */
function touch(search: string, referrer: string, ownHost: string): URLSearchParams {
  const params = new URLSearchParams(search);
  const out = new URLSearchParams();
  for (const key of UTM_KEYS) {
    const value = params.get(`utm_${key}`)?.trim();
    if (value) out.set(key, value.slice(0, MAX_LEN));
  }
  const refHost = URL.canParse(referrer) ? new URL(referrer).hostname : '';
  if (refHost && refHost !== ownHost) out.set('referrer', refHost.slice(0, MAX_LEN));
  return out;
}

/**
 * Valor para la cookie a partir de la URL de llegada, o null si la visita no trae campaña
 * ni viene de otro sitio (así una visita directa no borra la campaña anterior).
 */
export function utmCookieValue(search: string, referrer: string, ownHost: string, pathname = ''): string | null {
  const out = touch(search, referrer, ownHost);
  if (!out.size) return null;
  if (pathname) out.set('landing', pathname.slice(0, MAX_LEN));
  return out.toString();
}

/** Valor para la cookie de primera visita: se escribe aunque sea una visita directa */
export function firstTouchCookieValue(search: string, referrer: string, ownHost: string, pathname: string, now: Date): string {
  const out = touch(search, referrer, ownHost);
  out.set('landing', pathname.slice(0, MAX_LEN));
  out.set('at', now.toISOString());
  return out.toString();
}

/** Lee la cookie en el servidor; ignora claves desconocidas */
export function parseUtmCookie(value: string | undefined): OrderUtm | undefined {
  if (!value) return undefined;
  const params = new URLSearchParams(value);
  const utm: OrderUtm = {};
  for (const key of [...UTM_KEYS, 'referrer', 'landing'] as const) {
    const v = params.get(key)?.trim();
    if (v) utm[key] = v.slice(0, MAX_LEN);
  }
  return Object.keys(utm).length ? utm : undefined;
}

/** Lee la cookie de primera visita; descarta una fecha inválida */
export function parseFirstTouchCookie(value: string | undefined): OrderFirstTouch | undefined {
  const at = Date.parse(new URLSearchParams(value ?? '').get('at') ?? '');
  const firstTouch: OrderFirstTouch = { ...parseUtmCookie(value) };
  if (!Number.isNaN(at)) firstTouch.firstVisitAt = new Date(at).toISOString();
  return Object.keys(firstTouch).length ? firstTouch : undefined;
}
