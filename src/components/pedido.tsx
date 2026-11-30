/**
 * Piezas de los pedidos: la etiqueta de estado, los pasos (Recibido → En
 * preparación → Listo → Entregado) y la tarjeta de la lista.
 *
 * El texto del estado lo manda el servidor (`status_label`); aquí solo se
 * escoge el color.
 */

import { Pressable, View } from 'react-native';

import type { Order, OrderStatus, OrderSummary } from '../api/types';
import { fechaHora, hora, pesos } from '../lib/formato';
import { colors, radius, space } from '../theme';
import { CaretRight, Check, XCircle } from './iconos';
import { Imagen } from './imagen';
import { Texto } from './texto';

export const ABIERTOS: OrderStatus[] = ['pending_payment', 'received', 'preparing', 'ready'];

const COLOR: Record<OrderStatus, string> = {
  pending_payment: colors.warning,
  received: colors.ink,
  preparing: colors.warning,
  ready: colors.success,
  delivered: colors.muted,
  cancelled: colors.danger,
};

export function EtiquetaEstado({ status, label }: { status: OrderStatus; label: string }) {
  const color = COLOR[status] ?? colors.ink;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[1], alignSelf: 'flex-start', paddingHorizontal: space[2], paddingVertical: 2, borderRadius: radius.pill, borderWidth: 1, borderColor: color }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
      <Texto variante="chico" style={{ color, fontSize: 12 }}>
        {label}
      </Texto>
    </View>
  );
}

const PASOS: { status: OrderStatus; titulo: string; cuando: (p: Order) => string | null }[] = [
  { status: 'received', titulo: 'Recibido', cuando: (p) => p.created_at },
  { status: 'preparing', titulo: 'En preparación', cuando: (p) => p.preparing_at },
  { status: 'ready', titulo: 'Listo', cuando: (p) => p.ready_at },
  { status: 'delivered', titulo: 'Entregado', cuando: (p) => p.delivered_at },
];

const ORDEN: Record<OrderStatus, number> = { pending_payment: -1, received: 0, preparing: 1, ready: 2, delivered: 3, cancelled: -1 };

/** Los cuatro pasos, con palomita y hora en los que ya pasaron. Cancelado no se pinta aquí. */
export function PasosPedido({ pedido }: { pedido: Order }) {
  const actual = ORDEN[pedido.status] ?? 0;

  return (
    <View accessibilityLabel={`Estado: ${pedido.status_label}`}>
      {PASOS.map((p, i) => {
        // Un pedido puede saltarse «En preparación» (el negocio lo marca listo directo).
        const hecho = i <= actual;
        const es = i === actual;
        const t = p.cuando(pedido);
        // A la habitación, «Listo» es que ya va en camino.
        const titulo = p.status === 'ready' && pedido.fulfillment === 'room' ? 'Listo, va en camino' : p.titulo;

        return (
          <View key={p.status} style={{ flexDirection: 'row', gap: space[3] }}>
            <View style={{ alignItems: 'center', width: 28 }}>
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: hecho ? colors.primary : colors.bg,
                  borderWidth: hecho ? 0 : 2,
                  borderColor: colors.border,
                }}
              >
                {hecho ? <Check size={16} weight="bold" color={colors.onPrimary} /> : null}
              </View>
              {i < PASOS.length - 1 ? <View style={{ width: 2, flex: 1, minHeight: 16, backgroundColor: i < actual ? colors.primary : colors.border }} /> : null}
            </View>
            <View style={{ flex: 1, paddingBottom: space[4], paddingTop: 3 }}>
              <Texto variante={es ? 'cuerpoFuerte' : 'cuerpo'} tono={hecho ? 'ink' : 'muted'}>
                {titulo}
              </Texto>
              {hecho && t ? (
                <Texto variante="chico" tono="muted" cifra>
                  {hora(t)}
                </Texto>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** El aviso de un pedido cancelado: quién y por qué. */
export function Cancelado({ pedido }: { pedido: Order }) {
  const quien =
    pedido.cancelled_by === 'customer'
      ? 'Lo cancelaste tú'
      : pedido.cancelled_by === 'staff'
        ? `Lo canceló ${pedido.business.name}`
        : pedido.cancelled_by === 'system'
          ? 'Se canceló porque no se completó el pago'
          : 'Se canceló';

  return (
    <View style={{ flexDirection: 'row', gap: space[3], padding: space[4], borderRadius: radius.card, borderWidth: 1.5, borderColor: colors.danger }}>
      <XCircle size={26} color={colors.danger} />
      <View style={{ flex: 1, gap: 2 }}>
        <Texto variante="cuerpoFuerte" tono="danger">
          Pedido cancelado
        </Texto>
        <Texto variante="chico">
          {quien}
          {pedido.cancelled_at ? ` (${fechaHora(pedido.cancelled_at)})` : ''}.
        </Texto>
        {pedido.cancel_reason ? <Texto variante="chico">Motivo: {pedido.cancel_reason}</Texto> : null}
      </View>
    </View>
  );
}

/** Un pedido en la lista de «Pedidos». */
export function TarjetaPedido({ pedido, onPress }: { pedido: OrderSummary; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Pedido ${pedido.folio} en ${pedido.business.name}. ${pedido.status_label}. ${pesos(pedido.total_cents)}. ${fechaHora(pedido.created_at)}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space[3],
        padding: space[3],
        borderRadius: radius.card,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: pressed ? colors.surface : colors.bg,
      })}
    >
      <Imagen url={pedido.business.cover_url} style={{ width: 56, height: 56, borderRadius: radius.control }} />
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[2] }}>
          <Texto variante="cuerpoFuerte" numberOfLines={1} style={{ flex: 1 }}>
            {pedido.business.name}
          </Texto>
          <Texto variante="cuerpoFuerte" cifra>
            {pesos(pedido.total_cents)}
          </Texto>
        </View>
        <EtiquetaEstado status={pedido.status} label={pedido.status_label} />
        <Texto variante="chico" tono="muted" cifra numberOfLines={1}>
          {pedido.folio} · {fechaHora(pedido.created_at)}
        </Texto>
      </View>
      <CaretRight size={16} color={colors.muted} />
    </Pressable>
  );
}
