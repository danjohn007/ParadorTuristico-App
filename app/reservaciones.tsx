/**
 * Mis reservaciones (captura «Perfil / Más»): las por venir arriba, la más
 * próxima primero, como las manda el servidor; luego las pasadas. Se vuelve a
 * pedir cada vez que se abre la pantalla.
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '../src/api/client';
import { listarReservaciones } from '../src/api/hotel';
import type { ReservationSummary } from '../src/api/types';
import { Boton } from '../src/components/boton';
import { Encabezado } from '../src/components/encabezado';
import { Aviso, Cargando, ErrorCarga } from '../src/components/estados';
import { Bed, SignIn } from '../src/components/iconos';
import { EstadoVacio } from '../src/components/pantalla';
import { POR_VENIR, TarjetaReservacion } from '../src/components/reservacion';
import { Texto } from '../src/components/texto';
import { useSesion } from '../src/cuenta/sesion';
import { useParador } from '../src/parador/contexto';
import { colors, GUTTER, space } from '../src/theme';

export default function MisReservaciones() {
  const { cuenta, cargando: cargandoSesion } = useSesion();
  const parador = useParador();
  const hotel = parador.data?.hotel ?? null;
  const [lista, setLista] = useState<ReservationSummary[] | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);

    try {
      setLista(await listarReservaciones(0, 50));
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, 'app_error', 'Algo salió mal.'));
    } finally {
      setCargando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (cuenta) void cargar();
    }, [cuenta, cargar]),
  );

  const porVenir = (lista ?? []).filter((r) => POR_VENIR.includes(r.status));
  const pasadas = (lista ?? []).filter((r) => !POR_VENIR.includes(r.status));
  const abrir = (r: ReservationSummary) => router.push({ pathname: '/reservacion/[uuid]', params: { uuid: r.uuid } });
  const reservar = hotel ? () => router.push({ pathname: '/negocio/[uuid]/reservar', params: { uuid: hotel.uuid } }) : null;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Encabezado titulo="Mis reservaciones" />

      {!cuenta ? (
        <View style={{ flex: 1, paddingHorizontal: GUTTER, justifyContent: 'center', gap: space[4] }}>
          {cargandoSesion ? (
            <Cargando />
          ) : (
            <>
              <EstadoVacio icono={Bed} titulo="Tus reservaciones" detalle="Entra a tu cuenta para reservar el hotel y ver tus reservaciones." />
              <Boton titulo="Entrar o crear cuenta" icono={SignIn} variante="borde" onPress={() => router.push({ pathname: '/cuenta/entrar', params: { motivo: 'reservar' } })} />
            </>
          )}
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: space[2], paddingBottom: space[8], gap: space[6], flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={cargando && lista !== null} onRefresh={() => void cargar()} tintColor={colors.primary} colors={[colors.primary]} />}
        >
          {lista === null && cargando ? <Cargando texto="Cargando tus reservaciones…" /> : null}
          {lista === null && error ? <ErrorCarga error={error} onReintentar={() => void cargar()} /> : null}
          {lista !== null && error ? <Aviso tono="error" texto={`No pudimos actualizar la lista. ${error.message}`} /> : null}

          {lista && lista.length === 0 ? (
            <View style={{ gap: space[4], paddingTop: space[4] }}>
              <EstadoVacio icono={Bed} titulo="Todavía no tienes reservaciones" detalle="Aparta tu habitación para tu próxima parada y paga al llegar." />
              {reservar ? <Boton titulo="Reservar habitación" icono={Bed} onPress={reservar} /> : null}
            </View>
          ) : null}

          {porVenir.length > 0 ? (
            <View style={{ gap: space[3] }}>
              <Texto variante="subtitulo" accessibilityRole="header">
                Por venir
              </Texto>
              {porVenir.map((r) => (
                <TarjetaReservacion key={r.uuid} reservacion={r} onPress={() => abrir(r)} />
              ))}
            </View>
          ) : null}

          {pasadas.length > 0 ? (
            <View style={{ gap: space[3] }}>
              <Texto variante="subtitulo" accessibilityRole="header">
                Anteriores
              </Texto>
              {pasadas.map((r) => (
                <TarjetaReservacion key={r.uuid} reservacion={r} onPress={() => abrir(r)} />
              ))}
            </View>
          ) : null}

          {lista && lista.length > 0 && reservar ? <Boton titulo="Reservar otra habitación" variante="texto" onPress={reservar} /> : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
