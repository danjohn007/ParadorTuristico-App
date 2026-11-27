/**
 * El hotel (capturas «Hotel» y «Reservaciones de hotel»): fotos, descripción,
 * «Reservar ahora», servicios, check-in y check-out, y las habitaciones con su
 * precio por noche.
 *
 * «Reservar ahora» lleva a reservar en la app (fase 3): fechas, disponibilidad
 * y pago en recepción. Si el hotel apagó las reservaciones en línea, esa
 * pantalla ofrece WhatsApp o llamar; aquí queda «Escribir por WhatsApp» como
 * segunda opción, al número del parador (o al general de `/config`).
 */

import { router } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { obtenerParador } from '../api/catalogo';
import type { Negocio, RoomType } from '../api/types';
import { Boton } from '../components/boton';
import { Dato, Seccion } from '../components/catalogo';
import { BotonAtras } from '../components/encabezado';
import { Aviso } from '../components/estados';
import { Bed, Clock, Users, WhatsappLogo } from '../components/iconos';
import { Imagen } from '../components/imagen';
import { EstadoAbierto, iconoDeServicio } from '../components/negocio';
import { Texto } from '../components/texto';
import { abrir } from '../lib/abrir';
import { useBarraClara } from '../lib/barraClara';
import { enlaceTelefono, enlaceWhatsApp, personas, pesos } from '../lib/formato';
import { useCarga } from '../lib/useCarga';
import { useConfig } from '../parador/contexto';
import { colors, GUTTER, radius, space } from '../theme';

export function FichaHotel({ negocio, recargar, actualizando }: { negocio: Negocio; recargar: () => void; actualizando: boolean }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [foto, setFoto] = useState(0);
  useBarraClara();

  // Normalmente ya está en memoria: es el parador elegido.
  const parador = useCarga(`parador:${negocio.parador.slug}`, () => obtenerParador(negocio.parador.slug));
  const config = useConfig();

  const whatsapp = parador.data?.whatsapp ?? config.data?.whatsapp ?? null;
  const tel = negocio.phone ?? parador.data?.phone ?? config.data?.phone ?? null;

  const fotos = negocio.photos.length > 0 ? negocio.photos.map((p) => p.url) : [negocio.cover_url];
  const altoFotos = 260 + insets.top;

  const reservar = (habitacion?: RoomType) => {
    router.push({ pathname: '/negocio/[uuid]/reservar', params: { uuid: negocio.uuid, ...(habitacion ? { tipo: habitacion.uuid } : {}) } });
  };

  const escribir = () => {
    const mensaje = `Hola, quiero reservar una habitación en el ${negocio.name} del Parador ${negocio.parador.name}. ¿Me pueden dar disponibilidad?`;

    if (whatsapp) void abrir(enlaceWhatsApp(whatsapp, mensaje), 'WhatsApp');
    else if (tel) void abrir(enlaceTelefono(tel), 'el teléfono');
  };

  const alDeslizar = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setFoto(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  const puedeReservar = negocio.room_types.length > 0;
  const hayContacto = whatsapp !== null || tel !== null;
  const columnas = width >= 360 ? 2 : 1;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + space[8], gap: space[6] }}
        refreshControl={<RefreshControl refreshing={actualizando} onRefresh={recargar} tintColor={colors.primary} colors={[colors.primary]} />}
      >
        <View style={{ height: altoFotos }}>
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={alDeslizar} onScroll={alDeslizar} scrollEventThrottle={64}>
            {fotos.map((url, i) => (
              <Imagen key={`${url}-${i}`} url={url} iconoVacio={Bed} descripcion={`Foto ${i + 1} de ${fotos.length} del ${negocio.name}`} style={{ width, height: altoFotos }} />
            ))}
          </ScrollView>
          {fotos.length > 1 ? (
            <View style={[styles.contador, { bottom: space[3] }]}>
              <Texto variante="chico" tono="onPrimary" cifra style={{ fontSize: 12 }}>
                {foto + 1} / {fotos.length}
              </Texto>
            </View>
          ) : null}
        </View>

        <View style={{ paddingHorizontal: GUTTER, gap: space[2] }}>
          <Texto variante="h1" accessibilityRole="header">
            {negocio.name}
          </Texto>
          <EstadoAbierto negocio={negocio} />
          {negocio.description ? <Texto tono="muted">{negocio.description}</Texto> : null}
        </View>

        <View style={{ paddingHorizontal: GUTTER, gap: space[2] }}>
          {puedeReservar ? (
            <>
              <Boton titulo="Reservar ahora" icono={Bed} onPress={() => reservar()} />
              <Texto variante="chico" tono="muted" centro>
                Elige tus fechas y ve qué habitaciones quedan. Pagas al llegar.
              </Texto>
            </>
          ) : hayContacto ? (
            <Boton titulo={whatsapp ? 'Reservar por WhatsApp' : 'Llamar para reservar'} icono={WhatsappLogo} onPress={escribir} />
          ) : (
            <Aviso texto="Este hotel todavía no tiene habitaciones en la app ni teléfono registrado." />
          )}
          {puedeReservar && whatsapp ? <Boton titulo="Preguntar por WhatsApp" icono={WhatsappLogo} variante="texto" onPress={escribir} /> : null}
        </View>

        {negocio.amenities.length > 0 ? (
          <View style={{ paddingHorizontal: GUTTER }}>
            <Seccion titulo="Servicios">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space[3] }}>
                {negocio.amenities.map((a) => {
                  const IconoServicio = iconoDeServicio(a);
                  return (
                    <View key={a} style={{ width: `${100 / columnas}%`, flexDirection: 'row', alignItems: 'center', gap: space[2], paddingRight: space[2] }}>
                      <View style={styles.iconoServicio}>
                        <IconoServicio size={20} color={colors.ink} />
                      </View>
                      <Texto variante="chico" style={{ flex: 1 }}>
                        {a}
                      </Texto>
                    </View>
                  );
                })}
              </View>
            </Seccion>
          </View>
        ) : null}

        {negocio.check_in || negocio.check_out ? (
          <View style={{ flexDirection: 'row', gap: space[4], paddingHorizontal: GUTTER }}>
            {negocio.check_in ? (
              <Dato icono={Clock} titulo="Check-in">
                <Texto variante="cuerpoFuerte" cifra>
                  Desde las {negocio.check_in}
                </Texto>
              </Dato>
            ) : null}
            {negocio.check_out ? (
              <Dato icono={Clock} titulo="Check-out">
                <Texto variante="cuerpoFuerte" cifra>
                  Hasta las {negocio.check_out}
                </Texto>
              </Dato>
            ) : null}
          </View>
        ) : null}

        {negocio.room_types.length > 0 ? (
          <View style={{ paddingHorizontal: GUTTER }}>
            <Seccion titulo="Habitaciones">
              <View style={{ gap: space[4] }}>
                {negocio.room_types.map((h) => (
                  <TarjetaHabitacion key={h.uuid} habitacion={h} onReservar={puedeReservar ? () => reservar(h) : undefined} />
                ))}
              </View>
            </Seccion>
          </View>
        ) : null}
      </ScrollView>

      <BotonAtras sobreFoto style={[styles.atras, { top: insets.top + space[2] }]} />
    </View>
  );
}

function TarjetaHabitacion({ habitacion, onReservar }: { habitacion: RoomType; onReservar?: () => void }) {
  return (
    <View style={{ borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', backgroundColor: colors.bg }}>
      <Imagen url={habitacion.photo_url} iconoVacio={Bed} descripcion={habitacion.name} style={{ width: '100%', aspectRatio: 16 / 9 }} />
      <View style={{ padding: space[4], gap: space[2] }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space[3] }}>
          <Texto variante="subtitulo" style={{ flex: 1 }}>
            {habitacion.name}
          </Texto>
          <View style={{ alignItems: 'flex-end' }}>
            <Texto variante="subtitulo" tono="primary" cifra>
              {pesos(habitacion.price_night_cents)}
            </Texto>
            <Texto variante="chico" tono="muted" style={{ fontSize: 12 }}>
              por noche
            </Texto>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[1] }}>
          <Users size={18} color={colors.muted} />
          <Texto variante="chico" tono="muted">
            Hasta {personas(habitacion.capacity)}
          </Texto>
        </View>

        {habitacion.description ? <Texto variante="chico" tono="muted">{habitacion.description}</Texto> : null}

        {habitacion.features.length > 0 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
            {habitacion.features.map((f) => (
              <View key={f} style={{ paddingHorizontal: space[3], paddingVertical: space[1], borderRadius: radius.pill, backgroundColor: colors.surface }}>
                <Texto variante="chico" style={{ fontSize: 12 }}>
                  {f}
                </Texto>
              </View>
            ))}
          </View>
        ) : null}

        {onReservar ? <Boton titulo="Reservar esta habitación" variante="borde" onPress={onReservar} style={{ marginTop: space[2] }} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  atras: { position: 'absolute', left: GUTTER - space[2] },
  contador: {
    position: 'absolute',
    right: GUTTER,
    paddingHorizontal: space[3],
    paddingVertical: space[1],
    borderRadius: radius.pill,
    backgroundColor: colors.veloFuerte,
  },
  iconoServicio: {
    width: 36,
    height: 36,
    borderRadius: radius.control,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
