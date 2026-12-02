/**
 * La hoja de pago de Stripe dentro de la app (fase 4c). docs/03-API.md §6.
 */

import { api } from './client';
import type { HojaDePago } from './types';

/**
 * Lo que hace falta para abrir la hoja. Errores: `already_paid` (ya se pagó),
 * `payment_expired` (se acabó el tiempo), `sheet_unavailable` (se paga en la
 * página: usar `checkout_url`), `payment_unavailable` (Stripe no respondió).
 */
export const hojaDePago = (uuid: string) => api.post<HojaDePago>(`/pagos/${encodeURIComponent(uuid)}/hoja`, {});
