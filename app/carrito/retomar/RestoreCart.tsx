'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCartStore } from '@/lib/store/useCartStore';
import { useCartHydrated } from '@/lib/store/useCartHydrated';
import type { CartItem } from '@/types/cart';

/** Agrega al carrito lo que falte del pedido y lleva al carrito (que revalida stock y precios) */
export function RestoreCart({ items }: { items: CartItem[] }) {
  const hydrated = useCartHydrated();
  const router = useRouter();

  useEffect(() => {
    if (!hydrated) return;
    const { items: current, addItem, closeCart } = useCartStore.getState();
    const inCart = (i: CartItem) =>
      current.some((c) => c.id === i.id && c.type === i.type && c.selectedDate?.date === i.selectedDate?.date);
    // Solo lo que falta: abrir el enlace dos veces no duplica cantidades
    for (const item of items) if (!inCart(item)) addItem(item);
    closeCart();
    router.replace('/carrito');
  }, [hydrated, items, router]);

  return <p className="pt-32 pb-16 container text-muted" role="status">Armando tu carrito…</p>;
}
