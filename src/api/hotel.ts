/**
 * El hotel (fase 3). Una función por endpoint de
 * ParadorTuristico-WEB/docs/03-API.md §5. La disponibilidad es sin sesión;
 * reservar, ver y cancelar, con sesión.
 */

import { api } from './client';
import type { Disponibilidad, NuevaReservacion, Reservation, ReservationSummary } from './types';

/** `422 validation_failed` con `fields.check_in`, `check_out` o `guests` si las fechas no sirven. */
export const disponibilidad = (hotel: string, check_in: string, check_out: string, guests: number) =>
  api.get<Disponibilidad>(`/negocios/${encodeURIComponent(hotel)}/disponibilidad`, { check_in, check_out, guests });

/**
 * `201 Reservation`. Los errores que hay que saber pintar (`error.code`):
 * `no_availability`, `reservations_disabled`, `too_many_open_reservations` y
 * `validation_failed` (con `error.fields`: `phone`, `guests`, `check_in`…).
 */
export const reservar = (r: NuevaReservacion) => api.post<Reservation>('/reservaciones', r);

/** Las por venir primero (la más próxima arriba), luego las pasadas. */
export const listarReservaciones = (offset = 0, limit = 30) => api.get<ReservationSummary[]>('/reservaciones', { limit, offset });

/** La de otra cuenta da `404`. */
export const obtenerReservacion = (uuid: string) => api.get<Reservation>(`/reservaciones/${encodeURIComponent(uuid)}`);

/** `409 reservation_locked` si ya es el día de la llegada o ya no está por venir. */
export const cancelarReservacion = (uuid: string) => api.post<Reservation>(`/reservaciones/${encodeURIComponent(uuid)}/cancelar`);
