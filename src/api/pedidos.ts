/**
 * Los pedidos (fase 2). Una función por endpoint de
 * ParadorTuristico-WEB/docs/03-API.md §4. Todo con sesión.
 */

import { api } from './client';
import type { NuevoPedido, Order, OrderSummary } from './types';

/**
 * `201 Order`. Los errores que hay que saber pintar (`error.code`):
 * `business_closed`, `business_no_orders`, `products_unavailable` (con
 * `error.products`), `too_many_open_orders`, `orders_disabled` y
 * `validation_failed` (con `error.fields`). Los pinta app/carrito.tsx.
 */
export const pedir = (pedido: NuevoPedido) => api.post<Order>('/pedidos', pedido);

/** Los abiertos primero, luego del más nuevo al más viejo. */
export const listarPedidos = (offset = 0, limit = 30) => api.get<OrderSummary[]>('/pedidos', { limit, offset });

/** El de otra cuenta da `404`. */
export const obtenerPedido = (uuid: string) => api.get<Order>(`/pedidos/${encodeURIComponent(uuid)}`);

/** `409 order_in_progress` si el negocio ya lo empezó. */
export const cancelarPedido = (uuid: string) => api.post<Order>(`/pedidos/${encodeURIComponent(uuid)}/cancelar`);
