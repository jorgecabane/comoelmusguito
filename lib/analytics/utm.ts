/**
 * Origen de la visita (parámetros UTM de la campaña) para saber qué campaña trajo cada venta.
 *
 * Al llegar al sitio desde un enlace con `utm_*` (o desde otro sitio) se guarda en la cookie
 * propia `cem_utm` por 30 días; gana la última campaña. Al crear el pedido el servidor la lee
 * y la guarda en la orden. No depende de ninguna herramienta de analítica.
 */

export const UTM_COOKIE = 'cem_utm';
export const UTM_MAX_AGE_DAYS = 30;

const UTM_KEYS = ['source', 'medium', 'campaign', 'content', 'term'] as const;
/** Valores acotados: vienen del cliente y se guardan en la base de datos */
const MAX_LEN = 150;

export type OrderUtm = Partial<Record<(typeof UTM_KEYS)[number] | 'referrer', string>>;

/**
 * Valor para la cookie a partir de la URL de llegada, o null si la visita no trae campaña
 * ni viene de otro sitio (así una visita directa no borra la campaña anterior).
 */
export function utmCookieValue(search: string, referrer: string, ownHost: string): string | null {
  const params = new URLSearchParams(search);
  const out = new URLSearchParams();
  for (const key of UTM_KEYS) {
    const value = params.get(`utm_${key}`)?.trim();
    if (value) out.set(key, value.slice(0, MAX_LEN));
  }
  const refHost = URL.canParse(referrer) ? new URL(referrer).hostname : '';
  if (refHost && refHost !== ownHost) out.set('referrer', refHost.slice(0, MAX_LEN));
  return out.size ? out.toString() : null;
}

/** Lee la cookie en el servidor; ignora claves desconocidas */
export function parseUtmCookie(value: string | undefined): OrderUtm | undefined {
  if (!value) return undefined;
  const params = new URLSearchParams(value);
  const utm: OrderUtm = {};
  for (const key of [...UTM_KEYS, 'referrer'] as const) {
    const v = params.get(key)?.trim();
    if (v) utm[key] = v.slice(0, MAX_LEN);
  }
  return Object.keys(utm).length ? utm : undefined;
}
