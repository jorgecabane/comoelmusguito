/**
 * Preferencias de correo: se llega desde el enlace firmado al pie de cada correo
 * que no es de una compra. Formulario sin JavaScript (POST a /api/email/preferences).
 */

import { verifyPreferencesParams } from '@/lib/email/preferences-link';
import { getEmailPreferences } from '@/lib/sanity/newsletter';

export const metadata = {
  title: 'Preferencias de correo | comoelmusguito',
  robots: { index: false, follow: false },
};

const STATUS = {
  guardado: { title: 'Preferencias guardadas', text: 'Recibirás solo los correos que elegiste.' },
  baja: {
    title: 'Listo, no te escribiremos más',
    text: 'Ya no recibirás novedades ni recordatorios. Puedes volver a suscribirte cuando quieras desde el pie del sitio.',
  },
} as const;

const OPTIONS = [
  {
    name: 'blog',
    key: 'blog',
    label: 'Novedades del blog y talleres',
    help: 'Un correo cuando publicamos un proyecto nuevo o abrimos fechas de talleres.',
  },
  { name: 'recordatorios', key: 'reminders', label: 'Recordatorios de compra', help: 'Un único aviso si un pago queda sin terminar.' },
] as const;

export default async function PreferenciasCorreoPage({
  searchParams,
}: {
  searchParams: Promise<{ e?: string; t?: string; estado?: string }>;
}) {
  const { e, t, estado } = await searchParams;
  const email = verifyPreferencesParams(e, t);

  if (!email) {
    return (
      <div className="pt-32 pb-16 container">
        <div className="mx-auto max-w-xl">
          <h1 className="font-display text-3xl font-semibold text-fg mb-4">Enlace no válido</h1>
          <p className="text-muted">
            Usa el enlace «Darme de baja o elegir qué correos recibo» que aparece al final de nuestros correos.
          </p>
        </div>
      </div>
    );
  }

  const prefs = await getEmailPreferences(email);
  const status = STATUS[estado as keyof typeof STATUS];

  return (
    <div className="pt-32 pb-16 container">
      <div className="mx-auto max-w-xl space-y-6">
        {status && (
          <div role="status" className="rounded-2xl border border-line bg-surface p-6">
            <h2 className="font-display text-2xl font-semibold text-fg mb-2">{status.title}</h2>
            <p className="text-muted">{status.text}</p>
          </div>
        )}

        <div>
          <h1 className="font-display text-4xl font-semibold text-fg mb-2">Preferencias de correo</h1>
          <p className="text-muted">Para {email}. Elige qué correos quieres recibir.</p>
        </div>

        <form method="post" action="/api/email/preferences" className="space-y-6">
          <input type="hidden" name="e" value={email} />
          <input type="hidden" name="t" value={t} />
          <fieldset className="rounded-2xl border border-line bg-surface px-6 divide-y divide-line">
            <legend className="sr-only">Correos que quiero recibir</legend>
            {OPTIONS.map((o) => (
              <label key={o.name} htmlFor={`pref-${o.name}`} className="flex gap-4 items-start py-5 cursor-pointer">
                <input
                  id={`pref-${o.name}`}
                  type="checkbox"
                  name={o.name}
                  defaultChecked={prefs[o.key]}
                  className="mt-1 h-5 w-5 accent-accent"
                />
                <span>
                  <span className="block font-semibold text-fg">{o.label}</span>
                  <span className="block text-sm text-muted">{o.help}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <div className="flex flex-wrap gap-3">
            <button type="submit" name="accion" value="guardar" className="min-h-12 px-6 rounded-lg bg-accent text-on-accent font-semibold hover:bg-accent-hover">
              Guardar preferencias
            </button>
            <button type="submit" name="accion" value="baja" className="min-h-12 px-5 rounded-lg border border-line text-fg hover:bg-surface-raised">
              Darme de baja de todo
            </button>
          </div>
          <p className="text-sm text-muted">
            Los correos de tus compras (confirmación, acceso a cursos, despacho) siempre te llegarán, porque son parte del servicio.
          </p>
        </form>
      </div>
    </div>
  );
}
