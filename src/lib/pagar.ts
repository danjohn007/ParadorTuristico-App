/**
 * Pagar, en la web (solo para revisar la app en la computadora): la página de
 * pago se abre en otra pestaña. En el teléfono manda `pagar.native.ts`, que
 * paga sin salir de la app.
 */

import type { Payment } from '../api/types';
import { abrir } from './abrir';

export const REGRESO = 'paradorsanpedro://regreso';

export type ResultadoPago = { tipo: 'pagado' } | { tipo: 'cancelado' } | { tipo: 'error'; mensaje: string };

export async function pagar(pago: Payment): Promise<ResultadoPago> {
  if (!pago.checkout_url) return { tipo: 'error', mensaje: 'Este pago se hace desde la app en el teléfono.' };
  await abrir(pago.checkout_url, 'la página de pago');

  return { tipo: 'cancelado' };
}

export function atenderRegreso(_url: string): void {
  // En la web no hay a quién avisar.
}
