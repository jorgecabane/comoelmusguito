/**
 * Funciones para gestionar suscriptores del newsletter
 */

import 'server-only';
import { client, newPrivateId, writeClient } from '@/sanity/lib/client';

export interface NewsletterSubscriber {
  _id?: string;
  _type: 'newsletterSubscriber';
  email: string;
  name?: string;
  source: 'footer-home' | 'footer-general' | 'contact-page' | 'other';
  subscribedAt: string;
  active: boolean;
  unsubscribedAt?: string;
  /** No quiere recordatorios de compra (pago sin terminar) */
  remindersOptOut?: boolean;
  tags?: string[];
}

/**
 * Verificar si un email ya está suscrito
 */
export async function isEmailSubscribed(email: string): Promise<boolean> {
  try {
    const query = `*[_type == "newsletterSubscriber" && email == $email && active == true][0]`;
    const subscriber = await client.fetch(query, { email: email.toLowerCase() });
    return !!subscriber;
  } catch (error) {
    console.error('Error verificando suscripción:', error);
    return false;
  }
}

/**
 * Obtener suscriptor por email
 */
export async function getSubscriberByEmail(email: string): Promise<NewsletterSubscriber | null> {
  try {
    const query = `*[_type == "newsletterSubscriber" && email == $email][0]`;
    const subscriber = await client.fetch<NewsletterSubscriber | null>(query, {
      email: email.toLowerCase(),
    });
    return subscriber;
  } catch (error) {
    console.error('Error obteniendo suscriptor:', error);
    return null;
  }
}

/**
 * Suscribir email al newsletter
 * Es idempotente: si ya existe, actualiza la suscripción
 */
export async function subscribeToNewsletter(data: {
  email: string;
  name?: string;
  source?: 'footer-home' | 'footer-general' | 'contact-page' | 'other';
}): Promise<{ success: boolean; alreadySubscribed: boolean; subscriberId?: string }> {
  try {
    const email = data.email.toLowerCase();
    const existing = await getSubscriberByEmail(email);

    if (existing) {
      // Si ya existe pero está inactivo, reactivarlo
      if (!existing.active) {
        await writeClient
          .patch(existing._id!)
          .set({
            active: true,
            subscribedAt: new Date().toISOString(),
            unsubscribedAt: undefined,
            name: data.name || existing.name,
            source: data.source || existing.source,
            updatedAt: new Date().toISOString(),
          })
          .commit();

        return {
          success: true,
          alreadySubscribed: false, // Se reactivó
          subscriberId: existing._id,
        };
      }

      // Si ya está activo, solo actualizar nombre si se proporciona
      if (data.name && data.name !== existing.name) {
        await writeClient
          .patch(existing._id!)
          .set({
            name: data.name,
            updatedAt: new Date().toISOString(),
          })
          .commit();
      }

      return {
        success: true,
        alreadySubscribed: true,
        subscriberId: existing._id,
      };
    }

    // Crear nuevo suscriptor
    const now = new Date().toISOString();
    const subscriber: Omit<NewsletterSubscriber, '_id'> = {
      _type: 'newsletterSubscriber',
      email,
      name: data.name,
      source: data.source || 'footer-home',
      subscribedAt: now,
      active: true,
    };

    const result = await writeClient.create({ _id: newPrivateId(), ...subscriber });

    return {
      success: true,
      alreadySubscribed: false,
      subscriberId: result._id,
    };
  } catch (error) {
    console.error('Error suscribiendo al newsletter:', error);
    throw error;
  }
}

/**
 * Correos de los suscriptores activos. Lanza si falla: quien envía no debe
 * confundir un error con "no hay suscriptores".
 */
export async function getActiveSubscriberEmails(): Promise<string[]> {
  return client.fetch<string[]>(`*[_type == "newsletterSubscriber" && active == true].email`);
}

export interface EmailPreferences {
  /** Novedades del blog y talleres (= suscriptor activo) */
  blog: boolean;
  /** Recordatorios de compra */
  reminders: boolean;
}

export async function getEmailPreferences(email: string): Promise<EmailPreferences> {
  const subscriber = await getSubscriberByEmail(email);
  return { blog: subscriber?.active ?? false, reminders: !subscriber?.remindersOptOut };
}

/** Guarda lo elegido en /preferencias-correo (crea el registro si hace falta) */
export async function setEmailPreferences(email: string, prefs: EmailPreferences): Promise<void> {
  const now = new Date().toISOString();
  const existing = await getSubscriberByEmail(email);
  const fields = { active: prefs.blog, remindersOptOut: !prefs.reminders };

  if (!existing) {
    // Sin registro, lo que no se guarda ya equivale a "blog no, recordatorios sí"
    if (!prefs.blog && prefs.reminders) return;
    await writeClient.create({
      _id: newPrivateId(),
      _type: 'newsletterSubscriber',
      email: email.toLowerCase(),
      source: 'other',
      subscribedAt: now,
      ...fields,
      ...(prefs.blog ? {} : { unsubscribedAt: now }),
    });
    return;
  }

  let patch = writeClient.patch(existing._id!).set(fields);
  if (prefs.blog && !existing.active) patch = patch.set({ subscribedAt: now }).unset(['unsubscribedAt']);
  if (!prefs.blog && existing.active) patch = patch.set({ unsubscribedAt: now });
  await patch.commit();
}

/**
 * Obtener estadísticas del newsletter
 */
export async function getNewsletterStats(): Promise<{
  total: number;
  active: number;
  inactive: number;
  recentSubscriptions: number; // Últimos 30 días
}> {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const query = `{
      "total": count(*[_type == "newsletterSubscriber"]),
      "active": count(*[_type == "newsletterSubscriber" && active == true]),
      "inactive": count(*[_type == "newsletterSubscriber" && active == false]),
      "recentSubscriptions": count(*[_type == "newsletterSubscriber" && subscribedAt >= $date])
    }`;

    const stats = await client.fetch(query, {
      date: thirtyDaysAgo.toISOString(),
    });

    return stats;
  } catch (error) {
    console.error('Error obteniendo estadísticas:', error);
    return {
      total: 0,
      active: 0,
      inactive: 0,
      recentSubscriptions: 0,
    };
  }
}

export interface PostToAnnounce {
  _id: string;
  name: string;
  slug: string;
  excerpt?: string;
  image?: unknown;
}

/** Proyectos publicados marcados «Avisar a los suscriptores» que aún no se avisaron */
export async function getPostsToAnnounce(): Promise<PostToAnnounce[]> {
  return client.fetch(
    `*[_type == "blogPost" && notifySubscribers == true && !defined(subscribersNotifiedAt) && !(_id in path("drafts.**"))]{
      _id, name, "slug": slug.current, excerpt, "image": featuredImage
    }`
  );
}

/**
 * Marca el aviso como enviado, también en el borrador si existe: al publicar el
 * borrador reemplaza al documento publicado y sin la marca se volvería a enviar.
 */
export async function markPostAnnounced(postId: string): Promise<void> {
  const now = new Date().toISOString();
  const draftId = `drafts.${postId}`;
  const hasDraft = await client.fetch<boolean>(`defined(*[_id == $draftId][0]._id)`, { draftId });
  const tx = writeClient.transaction().patch(postId, { set: { subscribersNotifiedAt: now } });
  if (hasDraft) tx.patch(draftId, { set: { subscribersNotifiedAt: now } });
  await tx.commit();
}
