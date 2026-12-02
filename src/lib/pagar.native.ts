/**
 * Pagar sin salir de la app (versión 1.1.0, docs/00-PLAN.md §4.40).
 *
 *   - Tarjeta con Stripe: la hoja de pago nativa de Stripe (PaymentSheet), que
 *     sube desde abajo. El servidor crea un PaymentIntent y aquí se confirma
 *     con el SDK; la tarjeta va del teléfono a Stripe, nunca a nosotros.
 *   - PayPal (y la tarjeta si el servidor no la ofrece en hoja): la página de
 *     pago en una ventana dentro de la app (ASWebAuthenticationSession en iOS,
 *     Custom Tabs en Android). El servidor regresa a
 *     `paradorsanpedro://regreso`, que la cierra sola.
 *
 * Quien llama vuelve a pedir el pedido o la reservación al terminar: el
 * servidor es el que dice si ya quedó pagado (le pregunta a Stripe o PayPal).
 *
 * En la web (solo para revisar en la computadora) está `pagar.ts`.
 */

import { handleURLCallback, initPaymentSheet, initStripe, presentPaymentSheet } from '@stripe/stripe-react-native';
import * as WebBrowser from 'expo-web-browser';

import { ApiError } from '../api/client';
import { hojaDePago } from '../api/pagos';
import type { Payment } from '../api/types';
import { colors } from '../theme';
import { pesos } from './formato';

/** A donde regresa el pago (el servidor y Stripe). Su pantalla, `app/regreso.tsx`, se cierra sola. */
export const REGRESO = 'paradorsanpedro://regreso';

export type ResultadoPago =
  /** Stripe o PayPal dicen que se pagó (el servidor lo confirma al recargar). */
  | { tipo: 'pagado' }
  /** Cerró la hoja o la ventana sin pagar. No se cobró nada. */
  | { tipo: 'cancelado' }
  /** No se pudo; `mensaje` se le enseña a la persona. */
  | { tipo: 'error'; mensaje: string };

export async function pagar(pago: Payment): Promise<ResultadoPago> {
  if (pago.in_app_sheet && pago.uuid) return hojaStripe(pago.uuid);
  if (pago.checkout_url) return ventana(pago.checkout_url);

  return { tipo: 'error', mensaje: 'Este pago ya no se puede hacer. Actualiza la pantalla.' };
}

/** Stripe regresa aquí después de una verificación del banco que abre otra app. */
export function atenderRegreso(url: string): void {
  void handleURLCallback(url).catch(() => undefined);
}

async function hojaStripe(uuid: string): Promise<ResultadoPago> {
  let hoja;
  try {
    hoja = await hojaDePago(uuid);
  } catch (e) {
    const err = e instanceof ApiError ? e : null;
    if (err?.code === 'already_paid') return { tipo: 'pagado' };

    return { tipo: 'error', mensaje: err?.message ?? 'No pudimos abrir el pago. Inténtalo de nuevo.' };
  }

  try {
    await initStripe({ publishableKey: hoja.publishable_key, urlScheme: 'paradorsanpedro' });

    const inicio = await initPaymentSheet({
      paymentIntentClientSecret: hoja.client_secret,
      merchantDisplayName: hoja.merchant_name,
      returnURL: REGRESO,
      primaryButtonLabel: `Pagar ${pesos(hoja.amount_cents)}`,
      appearance: {
        colors: { primary: colors.primary },
        shapes: { borderRadius: 12 },
        primaryButton: { colors: { background: colors.primary, text: colors.onPrimary } },
      },
    });
    if (inicio.error) return { tipo: 'error', mensaje: inicio.error.localizedMessage ?? inicio.error.message };

    const r = await presentPaymentSheet();
    if (r.error) {
      return r.error.code === 'Canceled' ? { tipo: 'cancelado' } : { tipo: 'error', mensaje: r.error.localizedMessage ?? r.error.message };
    }

    return { tipo: 'pagado' };
  } catch (e) {
    return { tipo: 'error', mensaje: e instanceof Error ? e.message : 'No pudimos abrir el pago.' };
  }
}

async function ventana(url: string): Promise<ResultadoPago> {
  try {
    // Efímera: así iOS no pregunta «¿Permitir que use … para iniciar sesión?».
    const r = await WebBrowser.openAuthSessionAsync(url, REGRESO, { preferEphemeralSession: true });
    if (r.type !== 'success') return { tipo: 'cancelado' };

    const estado = /[?&]estado=([a-z_]+)/.exec(r.url)?.[1];
    if (estado === 'paid') return { tipo: 'pagado' };

    return { tipo: 'cancelado' };
  } catch {
    return { tipo: 'error', mensaje: 'No pudimos abrir la página de pago. Inténtalo de nuevo.' };
  }
}
