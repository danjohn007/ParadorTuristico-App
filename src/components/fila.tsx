/**
 * Un renglón tocable: ícono rojo, título, detalle y flechita. Inicio
 * («Ubicación y contacto», «Galería») y Perfil.
 */

import { Pressable, View } from 'react-native';

import { colors, radius, space, TOUCH } from '../theme';
import { CaretRight } from './iconos';
import type { Icon } from './iconos';
import { Texto } from './texto';

export function Fila({ icono: IconoFila, titulo, detalle, onPress }: { icono: Icon; titulo: string; detalle?: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detalle ? `${titulo}. ${detalle}` : titulo}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space[3],
        minHeight: TOUCH + space[3],
        paddingHorizontal: space[4],
        paddingVertical: space[2],
        borderRadius: radius.card,
        backgroundColor: pressed ? colors.border : colors.surface,
      })}
    >
      <IconoFila size={22} color={colors.primary} />
      <View style={{ flex: 1 }}>
        <Texto variante="cuerpoFuerte">{titulo}</Texto>
        {detalle ? (
          <Texto variante="chico" tono="muted" numberOfLines={2}>
            {detalle}
          </Texto>
        ) : null}
      </View>
      <CaretRight size={16} color={colors.muted} />
    </Pressable>
  );
}
