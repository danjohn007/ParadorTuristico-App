/**
 * Facturación y preguntas del asistente (fase 6). Una función por endpoint de
 * ParadorTuristico-WEB/docs/03-API.md §8.
 */

import { api } from './client';
import type { CamposFiscales, CatalogoFacturacion, DatosFiscales, Factura, FacturaResumen, NuevaFactura, PreguntaFrecuente } from './types';

/** Regímenes, usos del CFDI y los negocios que facturan. Sin sesión. */
export const catalogoFacturacion = (parador: string) => api.get<CatalogoFacturacion>('/facturacion', { parador });

/** Las preguntas frecuentes del parador. Sin sesión. */
export const preguntasFrecuentes = (parador: string) => api.get<PreguntaFrecuente[]>(`/paradores/${encodeURIComponent(parador)}/preguntas`);

export const listarDatosFiscales = () => api.get<DatosFiscales[]>('/datos-fiscales');

/** `422` con `fields` (rfc, legal_name, tax_regime, zip_code, cfdi_use, email). El mismo RFC se actualiza. */
export const guardarDatosFiscales = (d: CamposFiscales) => api.post<DatosFiscales>('/datos-fiscales', d);

export const borrarDatosFiscales = (uuid: string) => api.delete<{ deleted: true }>(`/datos-fiscales/${encodeURIComponent(uuid)}`);

/**
 * `201 Factura`. Errores: `already_requested`, `business_no_invoices`, `too_late`,
 * `not_invoiceable`, `invoices_disabled` y `validation_failed` (`fields`).
 */
export const pedirFactura = (f: NuevaFactura) => api.post<Factura>('/facturas', f);

/** Las abiertas primero. */
export const listarFacturas = (offset = 0, limit = 30) => api.get<FacturaResumen[]>('/facturas', { limit, offset });

export const obtenerFactura = (uuid: string) => api.get<Factura>(`/facturas/${encodeURIComponent(uuid)}`);
