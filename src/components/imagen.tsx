/**
 * Las fotos que manda la API. `expo-image` guarda en caché (memoria y disco):
 * volver a una ficha no vuelve a bajar las fotos, y en carretera la señal es
 * poca.
 *
 * Sin foto (`null`) se pinta un recuadro gris con un ícono, del mismo tamaño,
 * para que la cuadrícula no brinque.
 */

import { Image } from 'expo-image';
import type { ImageStyle, StyleProp } from 'react-native';
import { View } from 'react-native';

import { urlImagen } from '../config/server';
import { colors } from '../theme';
import { Images } from './iconos';
import type { Icon } from './iconos';

interface Props {
  url: string | null | undefined;
  style?: StyleProp<ImageStyle>;
  /** Texto para lectores de pantalla. Las fotos de adorno no llevan. */
  descripcion?: string;
  /** El ícono del recuadro cuando no hay foto. */
  iconoVacio?: Icon;
}

export function Imagen({ url, style, descripcion, iconoVacio: IconoVacio = Images }: Props) {
  const fuente = urlImagen(url);

  if (!fuente) {
    return (
      <View
        accessible={!!descripcion}
        accessibilityLabel={descripcion}
        style={[{ backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, style as object]}
      >
        <IconoVacio size={28} color={colors.muted} />
      </View>
    );
  }

  return (
    <Image
      source={fuente}
      contentFit="cover"
      transition={150}
      cachePolicy="memory-disk"
      accessible={!!descripcion}
      accessibilityLabel={descripcion}
      style={[{ backgroundColor: colors.surface }, style]}
    />
  );
}
