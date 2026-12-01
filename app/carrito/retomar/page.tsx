/**
 * /carrito/retomar?pedido&t — enlace del correo «Tu pedido quedó a medio camino».
 * Vuelve a armar el carrito con los productos del pedido sin pagar; el checkout
 * crea un pedido nuevo y revalida precios, stock y cupos.
 */

import Link from 'next/link';
import { verifyResumeOrder } from '@/lib/email/links';
import { getOrderByOrderId } from '@/lib/sanity/orders';
import type { CartItem } from '@/types/cart';
import { RestoreCart } from './RestoreCart';

export const metadata = { title: 'Retomar mi compra | comoelmusguito', robots: { index: false, follow: false } };

function Message({ title, text }: { title: string; text: string }) {
  return (
    <div className="pt-32 pb-16 container">
      <div className="mx-auto max-w-xl space-y-4">
        <h1 className="font-display text-3xl font-semibold text-fg">{title}</h1>
        <p className="text-muted">{text}</p>
        <Link href="/" className="inline-block text-accent-text underline">
          Ir a la tienda
        </Link>
      </div>
    </div>
  );
}

export default async function RetomarPage({ searchParams }: { searchParams: Promise<{ pedido?: string; t?: string }> }) {
  const { pedido, t } = await searchParams;
  const orderId = verifyResumeOrder(pedido, t);
  const order = orderId ? await getOrderByOrderId(orderId) : null;

  if (!order) return <Message title="Enlace no válido" text="No encontramos ese pedido. Puedes armar tu compra de nuevo desde la tienda." />;
  if (order.paymentStatus === 2) return <Message title="Este pedido ya está pagado" text="Te enviamos la confirmación por correo. ¡Gracias por tu compra!" />;

  const items: CartItem[] = order.items.map((i) => ({
    id: i.id,
    type: i.type,
    name: i.name,
    slug: i.slug,
    image: i.snapshot?.image ?? '',
    price: i.price,
    currency: i.currency,
    quantity: i.quantity,
    // Cupos y stock reales los revalida el carrito al cargar
    selectedDate: i.selectedDate ? { date: i.selectedDate.date, spotsAvailable: i.quantity, price: i.price } : undefined,
    shippingPreference: i.shippingPreference,
    inStock: true,
  }));

  return <RestoreCart items={items} />;
}
