/**
 * Los botones.
 *
 *  · `principal`: rojo SanPedro con letra blanca (5.1:1).
 *  · `borde`: blanco con borde y letra roja («Llamar» en Mapa y ubicación).
 *  · `texto`: solo letra roja. Enlaces y acciones menores.
 *
 * Miden al menos 48 de alto. Con `cargando` enseñan la ruedita y no se dejan
 * tocar otra vez (el doble toque al pedir); con `desactivado`, se apagan.
 */

import { ActivityIndicator, Pressable, View } from 'react-native';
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
  cargando?: boolean;
  desactivado?: boolean;
  /** Rojo de peligro en vez del de la marca: «Borrar mi cuenta». */
  peligro?: boolean;
}

export function Boton({ titulo, onPress, variante = 'principal', icono: IconoBoton, descripcion, style, cargando, desactivado, peligro }: Props) {
  const principal = variante === 'principal';
  const color = peligro ? colors.danger : colors.primary;
  const tinta = principal ? colors.onPrimary : color;
  const apagado = !!desactivado || !!cargando;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={descripcion}
      accessibilityState={{ disabled: apagado, busy: !!cargando }}
      disabled={apagado}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: variante === 'texto' ? TOUCH : 52,
          borderRadius: radius.control,
          backgroundColor: principal ? color : variante === 'borde' ? colors.bg : 'transparent',
          borderWidth: variante === 'borde' ? 1.5 : 0,
          borderColor: color,
          paddingHorizontal: space[4],
          alignItems: 'center',
          justifyContent: 'center',
          opacity: desactivado ? 0.45 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        {cargando ? (
          <ActivityIndicator size="small" color={tinta} />
        ) : IconoBoton ? (
          <IconoBoton size={20} color={tinta} weight={principal ? 'bold' : 'regular'} />
        ) : null}
        <Texto variante="cuerpoFuerte" tono={principal ? 'onPrimary' : peligro ? 'danger' : 'primary'} numberOfLines={1}>
          {titulo}
        </Texto>
      </View>
    </Pressable>
  );
}
