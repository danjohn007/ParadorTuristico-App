/**
 * Los avisos del cliente y los textos legales (fase 7). Una función por
 * endpoint de ParadorTuristico-WEB/docs/03-API.md §9.
 */

import { api } from './client';
import type { Avisos, DocumentoLegal } from './types';

/** Los últimos 50, del más nuevo al más viejo, y cuántos no ha leído. */
export const listarAvisos = () => api.get<Avisos>('/avisos');

/** Marca como leídos hasta `hasta` (el más nuevo que se vio), para no marcar uno que llegó mientras. */
export const marcarLeidos = (hasta?: number) => api.post<{ unread: number }>('/avisos/leidos', hasta !== undefined ? { until: hasta } : {});

/** El aviso de privacidad o los términos. Sin sesión. */
export const documentoLegal = (doc: 'privacidad' | 'terminos') => api.get<DocumentoLegal>(`/legal/${doc}`);
