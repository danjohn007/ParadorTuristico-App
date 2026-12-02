/**
 * Una reservación (`GET /reservaciones/{uuid}`): el folio en grande (es lo que
 * se dice en recepción), el estado, las fechas, la habitación y el cuarto
 * cuando recepción lo asigna, «Llamar» y «Cancelar» mientras se pueda.
 *
 * Al abrir la pantalla (y al regresar de la página de pago) se vuelve a pedir:
 * recepción confirma desde el panel y el push puede no llegar.
 */

import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { ApiError } from '../../src/api/client';
import { cancelarReservacion, obtenerReservacion } from '../../src/api/hotel';
import type { Reservation } from '../../src/api/types';
import { Boton } from '../../src/components/boton';
import { Encabezado } from '../../src/components/encabezado';
import { Aviso, Cargando, ErrorCarga } from '../../src/components/estados';
import { Bed, CheckCircle, Clock, Door, MapPin, NavigationArrow, Phone, Receipt, Users, XCircle } from '../../src/components/iconos';
import type { Icon } from '../../src/components/iconos';
import { FaltaPago, ResumenPago, useAlVolver } from '../../src/components/pago';
import { EtiquetaReservacion } from '../../src/components/reservacion';
import { Texto } from '../../src/components/texto';
import { useSesion } from '../../src/cuenta/sesion';
import { abrir } from '../../src/lib/abrir';
import { confirmar } from '../../src/lib/confirmar';
import { diaLargo, noches } from '../../src/lib/fechas';
import { enlaceTelefono, fechaHora, personas, pesos, telefono } from '../../src/lib/formato';
import { useCarga } from '../../src/lib/useCarga';
import { useParador } from '../../src/parador/contexto';
import { colors, fonts, GUTTER, radius, size, space } from '../../src/theme';

export default function PantallaReservacion() {
  const { uuid, nueva } = useLocalSearchParams<{ uuid: string; nueva?: string }>();
  const { cuenta, cargando: cargandoSesion } = useSesion();
  const reservacion = useCarga(uuid && cuenta ? `reservacion:${uuid}` : null, () => obtenerReservacion(uuid));
  const r = reservacion.data;
  const { recargar } = reservacion;

  useFocusEffect(
    useCallback(() => {
      recargar();
    }, [recargar]),
  );
  useAlVolver(recargar);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Encabezado titulo={r ? `Reservación ${r.folio}` : 'Tu reservación'} />

      {!cuenta && !cargandoSesion ? (
        <View style={{ flex: 1, paddingHorizontal: GUTTER, justifyContent: 'center', gap: space[4] }}>
          <Aviso texto="Entra a tu cuenta para ver esta reservación." />
          <Boton titulo="Entrar" onPress={() => router.push('/cuenta/entrar')} />
        </View>
      ) : null}

      {reservacion.cargando || (cargandoSesion && !r) ? <Cargando /> : null}

      {reservacion.error && !r ? (
        <View style={{ flex: 1, paddingHorizontal: GUTTER }}>
          <ErrorCarga error={reservacion.error} onReintentar={reservacion.recargar} />
        </View>
      ) : null}

      {r ? <Detalle reservacion={r} nueva={nueva === '1'} recargar={reservacion.recargar} actualizando={reservacion.actualizando} /> : null}
    </SafeAreaView>
  );
}

function Detalle({ reservacion: r, nueva, recargar, actualizando }: { reservacion: Reservation; nueva: boolean; recargar: () => void; actualizando: boolean }) {
  const parador = useParador();
  const [cancelando, setCancelando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mapa = parador.data?.slug === r.parador.slug ? parador.data.maps_url : null;

  const cancelar = async () => {
    setError(null);
    const si = await confirmar(
      '¿Cancelar tu reservación?',
      `Se libera tu habitación del ${diaLargo(r.check_in)}. ${r.paid ? 'Te devolvemos todo lo que pagaste.' : 'No tiene costo.'}`,
      'Sí, cancelar',
      true,
    );
    if (!si) return;

    setCancelando(true);

    try {
      await cancelarReservacion(r.uuid);
    } catch (e) {
      const err = e as ApiError;
      setError(err.message);
    } finally {
      setCancelando(false);
      recargar();
    }
  };

  const mensaje =
    r.status === 'pending_payment'
      ? 'Tu habitación está apartada mientras pagas.'
      : r.status === 'pending'
      ? 'Tu habitación ya está apartada. Recepción la confirma y te avisamos.'
      : r.status === 'confirmed'
        ? 'Confirmada. Dilo en recepción al llegar.'
        : r.status === 'checked_in'
          ? `Bienvenido. Estás en el cuarto ${r.room_number ?? ''}.`
          : r.status === 'checked_out'
            ? 'Gracias por quedarte con nosotros.'
            : r.status === 'no_show'
              ? 'Esta reservación se cerró porque no llegaste.'
              : 'Esta reservación se canceló.';

  return (
    <ScrollView
      contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: space[2], paddingBottom: space[8], gap: space[6] }}
      refreshControl={<RefreshControl refreshing={actualizando} onRefresh={recargar} tintColor={colors.primary} colors={[colors.primary]} />}
    >
      {r.payment ? <FaltaPago pago={r.payment} que="reservación" metodo={r.payment_method} alTerminar={recargar} auto={nueva} /> : null}

      {nueva && r.status !== 'cancelled' && r.status !== 'pending_payment' ? (
        <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center', padding: space[4], borderRadius: radius.card, backgroundColor: colors.surface }}>
          <CheckCircle size={28} weight="fill" color={colors.success} />
          <View style={{ flex: 1 }}>
            <Texto variante="cuerpoFuerte">¡Reservación hecha!</Texto>
            <Texto variante="chico" tono="muted">
              Te mandamos los datos a tu correo. Aquí ves cuando recepción la confirme.
            </Texto>
          </View>
        </View>
      ) : null}

      <View accessible accessibilityLabel={`Folio ${r.folio.split('').join(' ')}. ${mensaje}`} style={{ alignItems: 'center', gap: space[1], paddingVertical: space[6], borderRadius: radius.card, backgroundColor: colors.ink }}>
        <Texto variante="etiqueta" tono="onPrimary" style={{ opacity: 0.8 }}>
          Folio
        </Texto>
        <Texto tono="onPrimary" cifra style={{ fontFamily: fonts.bold, fontSize: size.h1 * 1.6, lineHeight: size.h1 * 1.9, letterSpacing: 1 }}>
          {r.folio}
        </Texto>
        <Texto variante="chico" tono="onPrimary" centro style={{ opacity: 0.85, paddingHorizontal: space[4] }}>
          {mensaje}
        </Texto>
      </View>

      <View style={{ gap: space[4] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[3] }}>
          <Texto variante="subtitulo" accessibilityRole="header">
            Tu estancia
          </Texto>
          <EtiquetaReservacion status={r.status} label={r.status_label} />
        </View>

        {r.status === 'cancelled' && r.cancelled_by === 'system' ? <Aviso texto="Se canceló porque no se completó el pago. No se cobró nada." /> : null}

        {r.status === 'cancelled' && r.cancelled_by === 'staff' && r.cancel_reason ? (
          <View style={{ flexDirection: 'row', gap: space[3], padding: space[4], borderRadius: radius.card, borderWidth: 1.5, borderColor: colors.danger }}>
            <XCircle size={24} color={colors.danger} />
            <View style={{ flex: 1 }}>
              <Texto variante="cuerpoFuerte">El hotel canceló tu reservación</Texto>
              <Texto variante="chico">{r.cancel_reason}</Texto>
            </View>
          </View>
        ) : null}

        <Renglon icono={Bed} titulo={r.room_type.name} detalle={`${r.hotel.name} · Parador ${r.parador.name}`} />
        <Renglon icono={Clock} titulo={`Llegada: ${diaLargo(r.check_in)}`} detalle={`Desde las ${r.check_in_time}`} />
        <Renglon icono={Clock} titulo={`Salida: ${diaLargo(r.check_out)}`} detalle={`Hasta las ${r.check_out_time} · ${noches(r.nights)}`} />
        <Renglon icono={Users} titulo={personas(r.guests)} detalle={`A nombre de ${r.guest_name}`} />
        <Renglon icono={Door} titulo={r.room_number ? `Cuarto ${r.room_number}` : 'Cuarto por asignar'} detalle={r.room_number ? undefined : 'Recepción te lo da al llegar.'} />
        {r.notes ? (
          <View style={{ padding: space[3], borderRadius: radius.control, backgroundColor: colors.surface }}>
            <Texto variante="chico" tono="muted">
              Tu nota para el hotel
            </Texto>
            <Texto>{r.notes}</Texto>
          </View>
        ) : null}
      </View>

      <View style={{ gap: space[2], borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space[4] }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Texto tono="muted" cifra>
            {noches(r.nights)} × {pesos(r.price_night_cents)}
          </Texto>
          <Texto cifra>{pesos(r.total_cents)}</Texto>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Texto variante="subtitulo">Total</Texto>
          <Texto variante="titulo" cifra>
            {pesos(r.total_cents)}
          </Texto>
        </View>
        <ResumenPago metodo={r.payment_method} pago={r.payment_method && r.payment_method !== 'in_store' ? (r.payment ?? null) : null} enLugar="Pagas en recepción al llegar." />
        <Texto variante="chico" tono="muted" cifra>
          Reservaste: {fechaHora(r.created_at)}
        </Texto>
      </View>

      <View style={{ gap: space[3] }}>
        {r.hotel.phone ? (
          <Boton
            titulo={`Llamar a recepción · ${telefono(r.hotel.phone)}`}
            descripcion={`Llamar a recepción del ${r.hotel.name}`}
            icono={Phone}
            variante="borde"
            onPress={() => void abrir(enlaceTelefono(r.hotel.phone as string), 'el teléfono')}
          />
        ) : null}
        {mapa ? <Boton titulo="Cómo llegar" icono={NavigationArrow} variante="borde" onPress={() => void abrir(mapa, 'el mapa')} /> : <Boton titulo="Ubicación del parador" icono={MapPin} variante="texto" onPress={() => router.push('/ubicacion')} />}
      </View>

      {r.status === 'checked_out' ? (
        r.invoice_request ? (
          <Boton
            titulo={`Factura ${r.invoice_request.folio} · ${r.invoice_request.status_label}`}
            icono={Receipt}
            variante="borde"
            onPress={() => router.push({ pathname: '/facturas/[uuid]', params: { uuid: r.invoice_request?.uuid ?? '' } })}
          />
        ) : (
          <Boton titulo="Pedir factura" icono={Receipt} variante="borde" onPress={() => router.push({ pathname: '/facturas/nueva', params: { reservacion: r.uuid } })} />
        )
      ) : null}

      {error ? <Aviso tono="error" texto={error} /> : null}

      {r.can_cancel ? (
        <View style={{ gap: space[1] }}>
          <Boton titulo="Cancelar reservación" variante="borde" peligro cargando={cancelando} onPress={() => void cancelar()} />
          <Texto variante="chico" tono="muted" centro>
            {r.status === 'pending_payment' ? 'Todavía no pagas: no se cobra nada.' : r.paid ? 'Te devolvemos todo lo que pagaste.' : 'Sin costo hasta un día antes de tu llegada.'}
          </Texto>
        </View>
      ) : null}
    </ScrollView>
  );
}

function Renglon({ icono: IconoRenglon, titulo, detalle }: { icono: Icon; titulo: string; detalle?: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center' }}>
      <IconoRenglon size={24} color={colors.primary} />
      <View style={{ flex: 1 }}>
        <Texto variante="cuerpoFuerte">{titulo}</Texto>
        {detalle ? (
          <Texto variante="chico" tono="muted">
            {detalle}
          </Texto>
        ) : null}
      </View>
    </View>
  );
}
