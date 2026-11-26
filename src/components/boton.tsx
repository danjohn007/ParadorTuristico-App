/**
 * Los botones.
 *
 *  · `principal`: rojo SanPedro con letra blanca (5.1:1).
 *  · `texto`: solo letra roja. Enlaces y acciones menores.
 *
 * Miden al menos 48 de alto.
 */

import { Pressable } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { colors, radius, space, TOUCH } from '../theme';
import { Texto } from './texto';

interface Props {
  titulo: string;
  onPress: () => void;
  variante?: 'principal' | 'texto';
  style?: StyleProp<ViewStyle>;
}

export function Boton({ titulo, onPress, variante = 'principal', style }: Props) {
  const principal = variante === 'principal';

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: principal ? 52 : TOUCH,
          borderRadius: radius.control,
          backgroundColor: principal ? colors.primary : 'transparent',
          paddingHorizontal: space[6],
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      <Texto variante="cuerpoFuerte" tono={principal ? 'onPrimary' : 'primary'}>
        {titulo}
      </Texto>
    </Pressable>
  );
}
