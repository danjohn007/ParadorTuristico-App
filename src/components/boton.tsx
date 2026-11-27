/**
 * Los botones.
 *
 *  · `principal`: rojo SanPedro con letra blanca (5.1:1).
 *  · `borde`: blanco con borde y letra roja («Llamar» en Mapa y ubicación).
 *  · `texto`: solo letra roja. Enlaces y acciones menores.
 *
 * Miden al menos 48 de alto.
 */

import { Pressable, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { colors, radius, space, TOUCH } from '../theme';
import type { Icon } from './iconos';
import { Texto } from './texto';

interface Props {
  titulo: string;
  onPress: () => void;
  variante?: 'principal' | 'borde' | 'texto';
  icono?: Icon;
  /** Lo que lee el lector de pantalla si el título no basta. */
  descripcion?: string;
  style?: StyleProp<ViewStyle>;
}

export function Boton({ titulo, onPress, variante = 'principal', icono: IconoBoton, descripcion, style }: Props) {
  const principal = variante === 'principal';
  const tinta = principal ? colors.onPrimary : colors.primary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={descripcion}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: variante === 'texto' ? TOUCH : 52,
          borderRadius: radius.control,
          backgroundColor: principal ? colors.primary : variante === 'borde' ? colors.bg : 'transparent',
          borderWidth: variante === 'borde' ? 1.5 : 0,
          borderColor: colors.primary,
          paddingHorizontal: space[4],
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        {IconoBoton ? <IconoBoton size={20} color={tinta} weight={principal ? 'bold' : 'regular'} /> : null}
        <Texto variante="cuerpoFuerte" tono={principal ? 'onPrimary' : 'primary'} numberOfLines={1}>
          {titulo}
        </Texto>
      </View>
    </Pressable>
  );
}
