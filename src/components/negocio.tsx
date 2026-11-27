/**
 * Piezas del catálogo que se repiten: el ícono de cada tipo de negocio y de
 * cada servicio, «Abierto ahora», y las tarjetas de negocio del Directorio y
 * del Inicio.
 *
 * «Abierto ahora» y el horario de hoy los calcula el servidor en hora del
 * centro de México (docs/03-API.md §1); aquí solo se pintan.
 */

import { Pressable, View } from 'react-native';

import type { BusinessSummary, BusinessTypeKey } from '../api/types';
import { normalizar } from '../lib/formato';
import { colors, radius, space } from '../theme';
import {
  Basket,
  Bed,
  CallBell,
  CaretRight,
  Check,
  Coffee,
  ForkKnife,
  GasPump,
  Hamburger,
  IceCream,
  LetterCircleP,
  ShieldCheck,
  Shower,
  Snowflake,
  Storefront,
  Television,
  WifiHigh,
} from './iconos';
import type { Icon } from './iconos';
import { Imagen } from './imagen';
import { Texto } from './texto';

const ICONO_TIPO: Record<string, Icon> = {
  restaurante: ForkKnife,
  comida_rapida: Hamburger,
  cafeteria: Coffee,
  postres: IceCream,
  tienda: Storefront,
  minisuper: Basket,
  gasolinera: GasPump,
  hotel: Bed,
};

/** Un tipo que la app todavía no conoce se pinta como tienda (docs/03-API.md: «la app la trata como genérica»). */
export function iconoDeTipo(tipo: BusinessTypeKey): Icon {
  return ICONO_TIPO[tipo] ?? Storefront;
}

/**
 * Los servicios del hotel llegan como texto libre del panel («WiFi gratuito»,
 * «Recepción 24/7»). El ícono se escoge por palabras; lo que no se reconoce
 * lleva una palomita.
 */
const ICONO_SERVICIO: [RegExp, Icon][] = [
  [/wi-?fi|internet/, WifiHigh],
  [/estacionamiento|parking/, LetterCircleP],
  [/\btv\b|television|pantalla/, Television],
  [/aire|clima/, Snowflake],
  [/recepcion|24\/7/, CallBell],
  [/agua caliente|regadera|bano/, Shower],
  [/seguridad|vigilancia/, ShieldCheck],
  [/restaurante|desayuno|comida/, ForkKnife],
];

export function iconoDeServicio(servicio: string): Icon {
  const t = normalizar(servicio);

  return ICONO_SERVICIO.find(([patron]) => patron.test(t))?.[1] ?? Check;
}

/** «● Abierto ahora · 6:00 a. m. – 11:00 p. m.» o «● Cerrado · Hoy cerrado». */
export function EstadoAbierto({ negocio, compacto }: { negocio: Pick<BusinessSummary, 'open_now' | 'hours_today'>; compacto?: boolean }) {
  const abierto = negocio.open_now;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[1], flexWrap: 'wrap' }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: abierto ? colors.success : colors.muted }} />
      <Texto variante="chico" style={{ color: abierto ? colors.success : colors.muted, fontSize: compacto ? 12 : undefined }}>
        {abierto ? 'Abierto ahora' : 'Cerrado'}
      </Texto>
      {!compacto ? (
        <Texto variante="chico" tono="muted" cifra>
          · {negocio.hours_today}
        </Texto>
      ) : null}
    </View>
  );
}

/** Cuadro del Directorio: foto, nombre y flechita (captura «Directorio de negocios»). */
export function TarjetaNegocio({ negocio, onPress }: { negocio: BusinessSummary; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${negocio.name}, ${negocio.type.name}. ${negocio.open_now ? 'Abierto ahora' : 'Cerrado'}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        borderRadius: radius.control,
        backgroundColor: colors.bg,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Imagen url={negocio.cover_url} iconoVacio={iconoDeTipo(negocio.type.key)} style={{ width: '100%', aspectRatio: 1.15 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[2], paddingVertical: space[2], gap: 2, minHeight: 44 }}>
        <Texto variante="chico" numberOfLines={2} style={{ flex: 1, fontSize: 12, lineHeight: 15 }}>
          {negocio.name}
        </Texto>
        <CaretRight size={12} weight="bold" color={colors.ink} />
      </View>
    </Pressable>
  );
}

/** Tarjeta de «Negocios destacados» en el Inicio: foto, nombre y si está abierto. */
export function TarjetaDestacado({ negocio, onPress, ancho }: { negocio: BusinessSummary; onPress: () => void; ancho: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${negocio.name}. ${negocio.open_now ? 'Abierto ahora' : 'Cerrado'}, ${negocio.hours_today}`}
      onPress={onPress}
      style={({ pressed }) => ({
        width: ancho,
        borderRadius: radius.card,
        backgroundColor: colors.bg,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Imagen url={negocio.cover_url} iconoVacio={iconoDeTipo(negocio.type.key)} style={{ width: '100%', height: ancho * 0.62 }} />
      <View style={{ padding: space[3], gap: 2 }}>
        <Texto variante="cuerpoFuerte" numberOfLines={1}>
          {negocio.name}
        </Texto>
        <EstadoAbierto negocio={negocio} compacto />
        <Texto variante="chico" tono="muted" numberOfLines={1} cifra style={{ fontSize: 12 }}>
          {negocio.hours_today}
        </Texto>
      </View>
    </Pressable>
  );
}
