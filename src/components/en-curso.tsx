/**
 * «Lo tuyo» en el Inicio: el pedido que está en curso y la próxima estancia,
 * para que quien abre la app vea de inmediato «¡Tu pedido está listo!» sin
 * buscarlo en otra pestaña.
 *
 * Se vuelve a pedir al entrar a la pantalla y, mientras hay un pedido abierto,
 * cada 15 segundos: así el cambio que hace el negocio en el panel se ve solo
 * (el aviso push llega aparte, si el teléfono lo permite).
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { listarReservaciones } from '../api/hotel';
import { listarPedidos } from '../api/pedidos';
import type { OrderStatus, OrderSummary, ReservationSummary } from '../api/types';
import { useSesion } from '../cuenta/sesion';
import { diaCorto, hoyEnMexico, noches } from '../lib/fechas';
import { hora } from '../lib/formato';
import { colors, GUTTER, radius, space } from '../theme';
import { Bed, CaretRight, CheckCircle, Clock, CookingPot, CreditCard } from './iconos';
import type { Icon } from './iconos';
import { ABIERTOS } from './pedido';
import { Texto } from './texto';

const CADA = 15_000;

const PEDIDO: Partial<Record<OrderStatus, { titulo: string; icono: Icon; color: string; fondo: string }>> = {
  ready: { titulo: '¡Tu pedido está listo!', icono: CheckCircle, color: colors.success, fondo: colors.exitoSuave },
  preparing: { titulo: 'Están preparando tu pedido', icono: CookingPot, color: colors.warning, fondo: colors.surface },
  received: { titulo: 'Recibimos tu pedido', icono: Clock, color: colors.ink, fondo: colors.surface },
  pending_payment: { titulo: 'Falta pagar tu pedido', icono: CreditCard, color: colors.warning, fondo: colors.surface },
};

/** Estados de una estancia que todavía va a pasar o está pasando. */
const VIGENTE = ['pending_payment', 'pending', 'confirmed', 'checked_in'];

export function EnCurso() {
  const { cuenta } = useSesion();
  const [pedidos, setPedidos] = useState<OrderSummary[]>([]);
  const [estancia, setEstancia] = useState<ReservationSummary | null>(null);
  const enPantalla = useRef(false);

  const cargar = useCallback(async () => {
    if (!cuenta) return;
    const [p, r] = await Promise.allSettled([listarPedidos(0, 10), listarReservaciones(0, 10)]);
    if (p.status === 'fulfilled') setPedidos(p.value.filter((x) => ABIERTOS.includes(x.status)).slice(0, 2));
    if (r.status === 'fulfilled') {
      const hoy = hoyEnMexico();
      const proximas = r.value
        .filter((x) => VIGENTE.includes(x.status) && x.check_out >= hoy)
        .sort((a, b) => a.check_in.localeCompare(b.check_in));
      setEstancia(proximas[0] ?? null);
    }
  }, [cuenta]);

  // Otra cuenta (o salió): se limpia.
  useEffect(() => {
    setPedidos([]);
    setEstancia(null);
  }, [cuenta?.uuid]);

  useFocusEffect(
    useCallback(() => {
      enPantalla.current = true;
      void cargar();
      return () => {
        enPantalla.current = false;
      };
    }, [cargar]),
  );

  const hayAbiertos = pedidos.length > 0;
  useEffect(() => {
    if (!hayAbiertos) return;
    const reloj = setInterval(() => {
      if (enPantalla.current) void cargar();
    }, CADA);
    return () => clearInterval(reloj);
  }, [hayAbiertos, cargar]);

  if (!cuenta || (pedidos.length === 0 && !estancia)) return null;

  const nombre = cuenta.full_name.split(' ')[0];

  return (
    <View style={{ paddingHorizontal: GUTTER, gap: space[3] }}>
      <Texto variante="subtitulo" accessibilityRole="header">
        {`Hola, ${nombre}`}
      </Texto>
      {pedidos.map((p) => (
        <TarjetaPedidoEnCurso key={p.uuid} pedido={p} />
      ))}
      {estancia ? <TarjetaEstancia estancia={estancia} /> : null}
    </View>
  );
}

function TarjetaPedidoEnCurso({ pedido: p }: { pedido: OrderSummary }) {
  const estilo = PEDIDO[p.status] ?? PEDIDO.received!;
  const { icono: Icono } = estilo;
  const detalle =
    p.status === 'ready'
      ? `Pasa al mostrador de ${p.business.name} y di tu folio ${p.folio}.`
      : p.status === 'pending_payment'
        ? `${p.business.name} · ${p.folio}. Termina el pago para que lo empiecen.`
        : `${p.business.name} · ${p.folio}${p.estimated_ready_at ? ` · listo como a las ${hora(p.estimated_ready_at)}` : ''}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${estilo.titulo}. ${detalle} Ver pedido`}
      onPress={() => router.push({ pathname: '/pedido/[uuid]', params: { uuid: p.uuid } })}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space[3],
        padding: space[4],
        borderRadius: radius.card,
        borderWidth: p.status === 'ready' ? 1.5 : 1,
        borderColor: p.status === 'ready' ? colors.success : colors.border,
        backgroundColor: estilo.fondo,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Icono size={32} weight="fill" color={estilo.color} />
      <View style={{ flex: 1, gap: 2 }}>
        <Texto variante="cuerpoFuerte" style={{ color: p.status === 'ready' ? colors.success : colors.ink }}>
          {estilo.titulo}
        </Texto>
        <Texto variante="chico" tono="muted">
          {detalle}
        </Texto>
      </View>
      <CaretRight size={18} color={colors.muted} />
    </Pressable>
  );
}

function TarjetaEstancia({ estancia: r }: { estancia: ReservationSummary }) {
  const hoy = hoyEnMexico();
  const titulo =
    r.status === 'checked_in'
      ? 'Estás hospedado'
      : r.check_in === hoy
        ? 'Llegas hoy al hotel'
        : `Tu estancia: ${diaCorto(r.check_in)}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${titulo}. ${r.room_type.name}, ${noches(r.nights)}. ${r.status_label}. Ver reservación`}
      onPress={() => router.push({ pathname: '/reservacion/[uuid]', params: { uuid: r.uuid } })}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space[3],
        padding: space[4],
        borderRadius: radius.card,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Bed size={32} weight={r.status === 'checked_in' ? 'fill' : 'regular'} color={colors.primary} />
      <View style={{ flex: 1, gap: 2 }}>
        <Texto variante="cuerpoFuerte">{titulo}</Texto>
        <Texto variante="chico" tono="muted">
          {`${r.room_type.name} · ${noches(r.nights)} · ${r.status_label}`}
        </Texto>
      </View>
      <CaretRight size={18} color={colors.muted} />
    </Pressable>
  );
}
