/**
 * Piezas de las reservaciones del hotel: la etiqueta de estado y la tarjeta de
 * la lista. El texto del estado lo manda el servidor (`status_label`); aquí
 * solo se escoge el color.
 */

import { Pressable, View } from 'react-native';

import type { ReservationStatus, ReservationSummary } from '../api/types';
import { diaCorto, noches } from '../lib/fechas';
import { pesos } from '../lib/formato';
import { colors, radius, space } from '../theme';
import { CaretRight } from './iconos';
import { Imagen } from './imagen';
import { Texto } from './texto';

/** Las que todavía no pasan: van arriba en la lista. */
export const POR_VENIR: ReservationStatus[] = ['pending_payment', 'pending', 'confirmed', 'checked_in'];

const COLOR: Record<ReservationStatus, string> = {
  pending_payment: colors.warning,
  pending: colors.warning,
  confirmed: colors.success,
  checked_in: colors.ink,
  checked_out: colors.muted,
  cancelled: colors.danger,
  no_show: colors.danger,
};

export function EtiquetaReservacion({ status, label }: { status: ReservationStatus; label: string }) {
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

/** Una reservación en «Mis reservaciones». */
export function TarjetaReservacion({ reservacion: r, onPress }: { reservacion: ReservationSummary; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Reservación ${r.folio}, ${r.room_type.name}, del ${diaCorto(r.check_in)} al ${diaCorto(r.check_out)}. ${r.status_label}. ${pesos(r.total_cents)}`}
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
      <Imagen url={r.room_type.photo_url ?? r.hotel.cover_url} style={{ width: 56, height: 56, borderRadius: radius.control }} />
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[2] }}>
          <Texto variante="cuerpoFuerte" numberOfLines={1} style={{ flex: 1 }}>
            {r.room_type.name}
          </Texto>
          <Texto variante="cuerpoFuerte" cifra>
            {pesos(r.total_cents)}
          </Texto>
        </View>
        <EtiquetaReservacion status={r.status} label={r.status_label} />
        <Texto variante="chico" tono="muted" cifra numberOfLines={1}>
          {diaCorto(r.check_in)} → {diaCorto(r.check_out)} · {noches(r.nights)}
        </Texto>
      </View>
      <CaretRight size={16} color={colors.muted} />
    </Pressable>
  );
}
