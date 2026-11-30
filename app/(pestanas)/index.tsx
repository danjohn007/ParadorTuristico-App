/**
 * Inicio (docs/capturas/04-app.png, segunda pantalla): logotipo, foto del
 * parador con la frase de `/config`, los cuatro accesos y los negocios
 * destacados.
 *
 * «Ver directorio» y «Reservar hotel» llevan a su pantalla. «Hacer pedido»
 * abre el directorio con solo los negocios que reciben pedidos (fase 2). «Mis
 * puntos» abre la pestaña Puntos, y las promociones vigentes del parador salen
 * en un carrusel (fase 5).
 *
 * Con sesión, debajo de la foto sale lo que el cliente tiene en curso: su
 * pedido abierto y su próxima estancia (src/components/en-curso.tsx).
 */

import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { ParadorDetalle } from '../../src/api/types';
import { Boton } from '../../src/components/boton';
import { Aviso, Cargando, ErrorCarga } from '../../src/components/estados';
import { Fila } from '../../src/components/fila';
import { Bed, ChatCircleDots, Images, MapPin, ShoppingCart, Star, Storefront, Swap } from '../../src/components/iconos';
import type { Icon } from '../../src/components/iconos';
import { EnCurso } from '../../src/components/en-curso';
import { Imagen } from '../../src/components/imagen';
import { TarjetaDestacado } from '../../src/components/negocio';
import { TarjetaPromocion } from '../../src/components/promocion';
import { Texto } from '../../src/components/texto';
import { useConfig, useParador } from '../../src/parador/contexto';
import { colors, GUTTER, radius, space } from '../../src/theme';

const LOGO = require('../../assets/logo.png');

/** Proporción de assets/logo.png (758 × 173). */
const PROPORCION_LOGO = 173 / 758;

export default function Inicio() {
  const parador = useParador();
  const config = useConfig();
  const [aviso, setAviso] = useState<string | null>(null);

  const recargar = () => {
    parador.recargar();
    config.recargar();
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: space[8], flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={parador.actualizando} onRefresh={recargar} tintColor={colors.primary} colors={[colors.primary]} />}
      >
        <View style={{ alignItems: 'center', paddingVertical: space[3] }}>
          <Image
            source={LOGO}
            resizeMode="contain"
            accessibilityRole="header"
            accessibilityLabel="San Pedro, Parador Turístico"
            style={{ width: 190, height: 190 * PROPORCION_LOGO }}
          />
        </View>

        {parador.cargando ? <Cargando /> : null}

        {parador.error ? (
          <View style={{ flex: 1, paddingHorizontal: GUTTER }}>
            <ErrorCarga
              error={parador.error}
              onReintentar={parador.recargar}
              extra={
                parador.error.code === 'not_found' ? (
                  <Boton titulo="Elegir otro parador" onPress={() => router.push('/elegir-parador')} style={{ alignSelf: 'center', minWidth: 200 }} />
                ) : null
              }
            />
          </View>
        ) : null}

        {parador.data ? (
          <Contenido
            parador={parador.data}
            tagline={config.data?.tagline ?? null}
            subtitle={config.data?.subtitle ?? null}
            aviso={aviso}
            setAviso={setAviso}
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

interface Acceso {
  titulo: string;
  icono: Icon;
  onPress: () => void;
}

function Contenido({
  parador,
  tagline,
  subtitle,
  aviso,
  setAviso,
}: {
  parador: ParadorDetalle;
  tagline: string | null;
  subtitle: string | null;
  aviso: string | null;
  setAviso: (a: string | null) => void;
}) {
  const { width } = useWindowDimensions();
  const destacados = parador.businesses.filter((b) => b.featured);
  const anchoDestacado = Math.min(240, Math.round(width * 0.58));

  const accesos: Acceso[] = [
    {
      titulo: 'Reservar hotel',
      icono: Bed,
      onPress: () => {
        if (parador.hotel) {
          setAviso(null);
          router.push({ pathname: '/negocio/[uuid]', params: { uuid: parador.hotel.uuid } });
        } else {
          setAviso(`El parador ${parador.name} todavía no tiene hotel en la app.`);
        }
      },
    },
    {
      titulo: 'Hacer pedido',
      icono: ShoppingCart,
      onPress: () => {
        setAviso(null);
        router.push({ pathname: '/directorio', params: { pedidos: '1' } });
      },
    },
    {
      titulo: 'Ver directorio',
      icono: Storefront,
      onPress: () => {
        setAviso(null);
        router.push('/directorio');
      },
    },
    {
      titulo: 'Mis puntos',
      icono: Star,
      onPress: () => {
        setAviso(null);
        router.navigate('/puntos');
      },
    },
  ];

  return (
    <View style={{ gap: space[6] }}>
      <View style={{ height: 230 }}>
        <Imagen url={parador.cover_url} style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.velo }]} />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Parador ${parador.name}. Cambiar parador`}
          onPress={() => router.push('/elegir-parador')}
          style={({ pressed }) => ({
            position: 'absolute',
            top: space[3],
            left: GUTTER,
            flexDirection: 'row',
            alignItems: 'center',
            gap: space[1],
            minHeight: 36,
            paddingHorizontal: space[3],
            borderRadius: radius.pill,
            backgroundColor: colors.blancoSobreFoto,
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <MapPin size={16} weight="fill" color={colors.primary} />
          <Texto variante="chico" numberOfLines={1}>
            {parador.name}
          </Texto>
          <Swap size={14} color={colors.muted} />
        </Pressable>

        <View style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: GUTTER, paddingBottom: space[4], gap: space[1] }}>
          <Texto variante="titulo" tono="onPrimary">
            {tagline ?? `Parador ${parador.name}`}
          </Texto>
          {subtitle ? (
            <Texto variante="chico" tono="onPrimary">
              {subtitle}
            </Texto>
          ) : null}
        </View>
      </View>

      <EnCurso />

      <View style={{ flexDirection: 'row', paddingHorizontal: GUTTER - space[2] }}>
        {accesos.map((a) => (
          <AccesoRapido key={a.titulo} acceso={a} />
        ))}
      </View>

      {aviso ? (
        <View style={{ paddingHorizontal: GUTTER, marginTop: -space[2] }}>
          <Aviso texto={aviso} />
        </View>
      ) : null}

      {(parador.promotions ?? []).length > 0 ? (
        <View style={{ gap: space[3] }}>
          <Texto variante="subtitulo" accessibilityRole="header" style={{ paddingHorizontal: GUTTER }}>
            Promociones
          </Texto>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: space[3] }}>
            {(parador.promotions ?? []).map((pr) => {
              const negocio = pr.business;
              return (
                <TarjetaPromocion
                  key={pr.uuid}
                  promocion={pr}
                  ancho={Math.min(340, Math.round(width * 0.82))}
                  onPress={negocio ? () => router.push({ pathname: '/negocio/[uuid]', params: { uuid: negocio.uuid } }) : undefined}
                />
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {destacados.length > 0 ? (
        <View style={{ gap: space[3] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: GUTTER, paddingRight: GUTTER - space[3] }}>
            <Texto variante="subtitulo" accessibilityRole="header">
              Negocios destacados
            </Texto>
            <Boton titulo="Ver todos" variante="texto" onPress={() => router.push('/directorio')} style={{ paddingHorizontal: space[3] }} />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: space[3] }}>
            {destacados.map((b) => (
              <TarjetaDestacado
                key={b.uuid}
                negocio={b}
                ancho={anchoDestacado}
                onPress={() => router.push({ pathname: '/negocio/[uuid]', params: { uuid: b.uuid } })}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}

      <View style={{ paddingHorizontal: GUTTER, gap: space[2] }}>
        <Fila icono={MapPin} titulo="Ubicación y contacto" detalle={parador.hours_text ?? parador.address ?? undefined} onPress={() => router.push('/ubicacion')} />
        <Fila icono={Images} titulo="Galería" detalle="Fotos del parador y sus negocios" onPress={() => router.push('/galeria')} />
        <Fila icono={ChatCircleDots} titulo="¿Necesitas ayuda?" detalle="El asistente te contesta y pide tu factura" onPress={() => router.push('/asistente')} />
      </View>
    </View>
  );
}

function AccesoRapido({ acceso }: { acceso: Acceso }) {
  const { icono: IconoAcceso, titulo, onPress } = acceso;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      onPress={onPress}
      style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: space[2], paddingHorizontal: space[1], opacity: pressed ? 0.7 : 1 })}
    >
      <View style={{ width: 56, height: 56, borderRadius: radius.card, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
        <IconoAcceso size={28} color={colors.onPrimary} />
      </View>
      <Texto variante="chico" centro style={{ fontSize: 12, lineHeight: 15 }}>
        {titulo}
      </Texto>
    </Pressable>
  );
}
