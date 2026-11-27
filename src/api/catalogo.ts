/**
 * El catálogo (fase 1): rutas públicas de solo lectura, sin sesión.
 * Una función por endpoint de ParadorTuristico-WEB/docs/03-API.md §2.
 */

import { api } from './client';
import type { Album, ConfigGeneral, Negocio, Parador, ParadorDetalle, Status } from './types';

export const obtenerStatus = () => api.get<Status>('/status');

export const obtenerConfig = () => api.get<ConfigGeneral>('/config');

export const listarParadores = () => api.get<Parador[]>('/paradores');

/** `404 not_found` si no existe. */
export const obtenerParador = (slug: string) => api.get<ParadorDetalle>(`/paradores/${encodeURIComponent(slug)}`);

/** `404 not_found` si no existe o está apagado. */
export const obtenerNegocio = (uuid: string) => api.get<Negocio>(`/negocios/${encodeURIComponent(uuid)}`);

export const obtenerGaleria = (slug: string) => api.get<Album[]>(`/paradores/${encodeURIComponent(slug)}/galeria`);
