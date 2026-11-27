/**
 * Arriba de las pantallas que se abren encima de las pestañas: la flecha para
 * regresar y el título al centro, como «‹ Directorio» en la captura 04.
 *
 * `BotonAtras` es la misma flecha en un círculo blanco, para ponerla encima de
 * una foto (ficha de negocio, hotel).
 */

import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { colors, fonts, GUTTER, radius, space, TOUCH } from '../theme';
import { CaretLeft } from './iconos';
import { Texto } from './texto';

function regresar() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export function BotonAtras({ sobreFoto, style }: { sobreFoto?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Regresar"
      onPress={regresar}
      hitSlop={8}
      style={({ pressed }) => [
        {
          width: 40,
          height: 40,
          borderRadius: radius.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: sobreFoto ? colors.blancoSobreFoto : 'transparent',
          opacity: pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      <CaretLeft size={22} weight="bold" color={colors.ink} />
    </Pressable>
  );
}

export function Encabezado({ titulo }: { titulo: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: TOUCH + space[2], paddingHorizontal: GUTTER - space[2] }}>
      <BotonAtras />
      <Texto variante="subtitulo" centro accessibilityRole="header" numberOfLines={1} style={{ flex: 1, fontFamily: fonts.bold }}>
        {titulo}
      </Texto>
      {/* Del ancho de la flecha, para que el título quede centrado de verdad. */}
      <View style={{ width: 40 }} />
    </View>
  );
}
