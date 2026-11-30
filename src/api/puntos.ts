/**
 * Puntos, beneficios y promociones (fase 5). Una función por endpoint de
 * ParadorTuristico-WEB/docs/03-API.md §7.
 */

import { api } from './client';
import type { Beneficio, Canje, MisPuntos, Promocion } from './types';

/** Saldo, nivel, código de cliente e historial. Con sesión. */
export const obtenerPuntos = () => api.get<MisPuntos>('/puntos');

/** El catálogo del parador. Sin sesión. */
export const listarBeneficios = (parador: string) => api.get<Beneficio[]>('/beneficios', { parador });

/** `201 Canje`. `409 not_enough_points`, `reward_out_of_stock` o `loyalty_disabled`. */
export const canjear = (beneficio: string) => api.post<Canje>(`/beneficios/${encodeURIComponent(beneficio)}/canjear`);

/** Los listos para usar primero. */
export const listarCanjes = () => api.get<Canje[]>('/canjes');

/** Solo mientras no se usa: regresa los puntos. `409 redemption_used`. */
export const cancelarCanje = (uuid: string) => api.post<Canje>(`/canjes/${encodeURIComponent(uuid)}/cancelar`);

/** Las vigentes hoy en el parador (también vienen en `GET /paradores/{slug}`). */
export const listarPromociones = (parador: string) => api.get<Promocion[]>(`/paradores/${encodeURIComponent(parador)}/promociones`);
