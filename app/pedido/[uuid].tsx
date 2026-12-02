/**
 * El detalle de un pedido (`GET /pedidos/{uuid}`): el folio en grande (es lo
 * que se dice en el mostrador), los pasos del estado, la hora estimada, los
 * productos, el negocio con «Llamar» y «Cancelar» mientras se pueda.
 *
 * Mientras esta pantalla está a la vista y el pedido sigue abierto, se vuelve
 * a pedir cada 20 s: el push puede no llegar (docs/03-API.md §4). Con pago en
 * línea, «Falta tu pago» abre el cobro dentro de la app (solo, si el pedido es
 * nuevo) y al terminar se pone al día.
 */

import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { ApiError } from '../../src/api/client';
import { cancelarPedido, obtenerPedido } from '../../src/api/pedidos';
import type { Order } from '../../src/api/types';
import { Boton } from '../../src/components/boton';
import { Encabezado } from '../../src/components/encabezado';
import { Aviso, Cargando, ErrorCarga } from '../../src/components/estados';
import { CheckCircle, Clock, Door, Phone, Receipt, ShoppingBag, Storefront } from '../../src/components/iconos';
import { FaltaPago, ResumenPago, useAlVolver } from '../../src/components/pago';
import { ABIERTOS, Cancelado, EtiquetaEstado, PasosPedido } from '../../src/components/pedido';
import { Texto } from '../../src/components/texto';
import { useSesion } from '../../src/cuenta/sesion';
import { abrir } from '../../src/lib/abrir';
import { confirmar } from '../../src/lib/confirmar';
import { enlaceTelefono, fechaHora, hora, pesos, telefono } from '../../src/lib/formato';
import { useCarga } from '../../src/lib/useCarga';
import { colors, fonts, GUTTER, radius, size, space } from '../../src/theme';

const CADA = 20_000;

export default function PantallaPedido() {
  const { uuid, nuevo } = useLocalSearchParams<{ uuid: string; nuevo?: string }>();
  const { cuenta, cargando: cargandoSesion } = useSesion();
  const pedido = useCarga(uuid && cuenta ? `pedido:${uuid}` : null, () => obtenerPedido(uuid));
  const p = pedido.data;
  const abierto = p ? ABIERTOS.includes(p.status) : true;
  const { recargar } = pedido;

  useFocusEffect(
    useCallback(() => {
      if (!abierto) return;
      const reloj = setInterval(recargar, CADA);
      return () => clearInterval(reloj);
    }, [abierto, recargar]),
  );
  useAlVolver(recargar);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Encabezado titulo={p ? `Pedido ${p.folio}` : 'Tu pedido'} />

      {!cuenta && !cargandoSesion ? (
        <View style={{ flex: 1, paddingHorizontal: GUTTER, justifyContent: 'center', gap: space[4] }}>
          <Aviso texto="Entra a tu cuenta para ver este pedido." />
          <Boton titulo="Entrar" onPress={() => router.push('/cuenta/entrar')} />
        </View>
      ) : null}

      {pedido.cargando || (cargandoSesion && !p) ? <Cargando /> : null}

      {pedido.error ? (
        <View style={{ flex: 1, paddingHorizontal: GUTTER }}>
          <ErrorCarga error={pedido.error} onReintentar={pedido.recargar} />
        </View>
      ) : null}

      {p ? <Detalle pedido={p} nuevo={nuevo === '1'} recargar={pedido.recargar} actualizando={pedido.actualizando} /> : null}
    </SafeAreaView>
  );
}

function Detalle({ pedido: p, nuevo, recargar, actualizando }: { pedido: Order; nuevo: boolean; recargar: () => void; actualizando: boolean }) {
  const [cancelando, setCancelando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cuarto = p.fulfillment === 'room';
  const abierto = ABIERTOS.includes(p.status);
  const enLinea = !!p.payment_method && p.payment_method !== 'in_store';

  const cancelar = async () => {
    setError(null);
    const si = await confirmar(
      '¿Cancelar tu pedido?',
      p.status === 'pending_payment'
        ? 'Todavía no pagas: se cancela y no se cobra nada.'
        : `${p.business.name} todavía no lo empieza. Si lo cancelas, ya no lo prepara.${p.paid ? ' Te devolvemos tu pago a la tarjeta.' : ''}`,
      'Sí, cancelar',
      true,
    );
    if (!si) return;

    setCancelando(true);

    try {
      await cancelarPedido(p.uuid);
    } catch (e) {
      const err = e as ApiError;
      setError(err.code === 'order_in_progress' ? `${err.message} Si necesitas cambiar algo, llama al negocio.` : err.message);
    } finally {
      setCancelando(false);
      recargar();
    }
  };

  return (
    <ScrollView
      contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: space[2], paddingBottom: space[8], gap: space[6] }}
      refreshControl={<RefreshControl refreshing={actualizando} onRefresh={recargar} tintColor={colors.primary} colors={[colors.primary]} />}
    >
      {p.payment ? <FaltaPago pago={p.payment} que="pedido" metodo={p.payment_method} alTerminar={recargar} auto={nuevo} /> : null}

      {nuevo && p.status === 'received' ? (
        <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center', padding: space[4], borderRadius: radius.card, backgroundColor: colors.surface }}>
          <CheckCircle size={28} weight="fill" color={colors.success} />
          <View style={{ flex: 1 }}>
            <Texto variante="cuerpoFuerte">¡Pedido enviado!</Texto>
            <Texto variante="chico" tono="muted">
              {p.business.name} ya lo tiene. Aquí ves cómo va.
            </Texto>
          </View>
        </View>
      ) : null}

      <View accessible accessibilityLabel={`Folio ${p.folio.split('').join(' ')}`} style={{ alignItems: 'center', gap: space[1], paddingVertical: space[6], borderRadius: radius.card, backgroundColor: colors.ink }}>
        <Texto variante="etiqueta" tono="onPrimary" style={{ opacity: 0.8 }}>
          Folio
        </Texto>
        <Texto tono="onPrimary" cifra style={{ fontFamily: fonts.bold, fontSize: size.h1 * 1.6, lineHeight: size.h1 * 1.9, letterSpacing: 1 }}>
          {p.folio}
        </Texto>
        <Texto variante="chico" tono="onPrimary" centro style={{ opacity: 0.85, paddingHorizontal: space[4] }}>
          {p.status === 'pending_payment'
            ? 'El negocio lo empieza en cuanto pagas.'
            : p.status === 'cancelled'
            ? 'Este pedido se canceló.'
            : p.status === 'delivered'
              ? 'Pedido entregado.'
              : cuarto
                ? `Te lo llevan a la habitación ${p.room_number ?? ''}.`
                : 'Dilo en el mostrador al recoger tu pedido.'}
        </Texto>
      </View>

      <View style={{ gap: space[4] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[3] }}>
          <Texto variante="subtitulo" accessibilityRole="header">
            Estado
          </Texto>
          <EtiquetaEstado status={p.status} label={p.status_label} />
        </View>

        {p.status === 'cancelled' ? <Cancelado pedido={p} /> : <PasosPedido pedido={p} />}

        {abierto && p.estimated_ready_at && p.status !== 'ready' && p.status !== 'pending_payment' ? (
          <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center' }}>
            <Clock size={20} color={colors.primary} />
            <Texto cifra>
              Listo aproximadamente a las <Texto variante="cuerpoFuerte">{hora(p.estimated_ready_at)}</Texto>
            </Texto>
          </View>
        ) : null}

        {p.status === 'ready' ? (
          <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center', padding: space[4], borderRadius: radius.card, backgroundColor: colors.surface }}>
            <CheckCircle size={28} weight="fill" color={colors.success} />
            <Texto variante="cuerpoFuerte" style={{ flex: 1 }}>
              {cuarto ? 'Tu pedido va en camino a tu habitación.' : `¡Ya está listo! Pasa al mostrador de ${p.business.name} con tu folio.`}
            </Texto>
          </View>
        ) : null}

        {abierto ? (
          <Texto variante="chico" tono="muted">
            Se actualiza solo mientras tienes esta pantalla abierta.
          </Texto>
        ) : null}
      </View>

      <View style={{ gap: space[3] }}>
        <Texto variante="subtitulo" accessibilityRole="header">
          Negocio
        </Texto>
        <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center' }}>
          <Storefront size={24} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Texto variante="cuerpoFuerte">{p.business.name}</Texto>
            <Texto variante="chico" tono="muted">
              Parador {p.parador.name}
            </Texto>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center' }}>
          {cuarto ? <Door size={24} color={colors.primary} /> : <ShoppingBag size={24} color={colors.primary} />}
          <Texto style={{ flex: 1 }}>{cuarto ? `A la habitación ${p.room_number ?? ''}` : 'Para recoger en el mostrador'}</Texto>
        </View>
        {p.business_phone ? (
          <Boton
            titulo={`Llamar · ${telefono(p.business_phone)}`}
            descripcion={`Llamar a ${p.business.name}`}
            icono={Phone}
            variante="borde"
            onPress={() => void abrir(enlaceTelefono(p.business_phone as string), 'el teléfono')}
          />
        ) : null}
      </View>

      <View style={{ gap: space[3] }}>
        <Texto variante="subtitulo" accessibilityRole="header">
          Productos
        </Texto>
        <View>
          {p.items.map((it, i) => (
            <View key={`${it.name}-${i}`} style={{ flexDirection: 'row', gap: space[3], paddingVertical: space[2], borderTopWidth: i === 0 ? 0 : 1, borderTopColor: colors.border }}>
              <Texto variante="cuerpoFuerte" cifra style={{ width: 28 }}>
                {it.quantity}×
              </Texto>
              <View style={{ flex: 1 }}>
                <Texto>{it.name}</Texto>
                {it.notes ? (
                  <Texto variante="chico" tono="muted">
                    Nota: {it.notes}
                  </Texto>
                ) : null}
              </View>
              <Texto cifra>{pesos(it.line_total_cents)}</Texto>
            </View>
          ))}
        </View>
        {p.notes ? (
          <View style={{ padding: space[3], borderRadius: radius.control, backgroundColor: colors.surface }}>
            <Texto variante="chico" tono="muted">
              Nota del pedido
            </Texto>
            <Texto>{p.notes}</Texto>
          </View>
        ) : null}
        <View style={{ gap: space[1], borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space[3] }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Texto tono="muted">Subtotal</Texto>
            <Texto cifra>{pesos(p.subtotal_cents)}</Texto>
          </View>
          {(p.discount_cents ?? 0) > 0 ? (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Texto tono="muted">{`Pagado con ${p.points_used ?? 0} puntos`}</Texto>
              <Texto cifra>{`−${pesos(p.discount_cents ?? 0)}`}</Texto>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Texto variante="subtitulo">Total</Texto>
            <Texto variante="titulo" cifra>
              {pesos(p.total_cents)}
            </Texto>
          </View>
        </View>
        <ResumenPago metodo={p.payment_method} pago={enLinea ? (p.payment ?? null) : null} enLugar={cuarto ? 'Pagas en el negocio cuando te lo entreguen.' : 'Pagas en el negocio al recoger.'} />
        <Texto variante="chico" tono="muted" cifra>
          Pedido hecho: {fechaHora(p.created_at)}
        </Texto>
      </View>

      {p.status === 'delivered' ? (
        p.invoice_request ? (
          <Boton
            titulo={`Factura ${p.invoice_request.folio} · ${p.invoice_request.status_label}`}
            icono={Receipt}
            variante="borde"
            onPress={() => router.push({ pathname: '/facturas/[uuid]', params: { uuid: p.invoice_request?.uuid ?? '' } })}
          />
        ) : (
          <Boton titulo="Pedir factura" icono={Receipt} variante="borde" onPress={() => router.push({ pathname: '/facturas/nueva', params: { pedido: p.uuid } })} />
        )
      ) : null}

      {error ? <Aviso tono="error" texto={error} /> : null}

      {p.can_cancel ? <Boton titulo="Cancelar pedido" variante="borde" peligro cargando={cancelando} onPress={() => void cancelar()} /> : null}
    </ScrollView>
  );
}
