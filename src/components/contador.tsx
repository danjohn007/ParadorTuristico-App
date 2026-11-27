/**
 * El «− 1 +» de la captura (menú del restaurante y «Tu pedido»). Los botones
 * miden 44 aunque se vean chicos: es lo mínimo para tocarlos sin fallar.
 */

import { Pressable, View } from 'react-native';

import { colors, radius, space } from '../theme';
import { Minus, Plus, Trash } from './iconos';
import type { Icon } from './iconos';
import { Texto } from './texto';

const LADO = 44;

function BotonRedondo({ icono: IconoBoton, onPress, descripcion, desactivado, relleno }: { icono: Icon; onPress: () => void; descripcion: string; desactivado?: boolean; relleno?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={descripcion}
      accessibilityState={{ disabled: !!desactivado }}
      disabled={desactivado}
      onPress={onPress}
      style={({ pressed }) => ({ width: LADO, height: LADO, alignItems: 'center', justifyContent: 'center', opacity: desactivado ? 0.35 : pressed ? 0.6 : 1 })}
    >
      <View
        style={{
          width: 30,
          height: 30,
          borderRadius: radius.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: relleno ? colors.primary : colors.bg,
          borderWidth: relleno ? 0 : 1.5,
          borderColor: colors.border,
        }}
      >
        <IconoBoton size={16} weight="bold" color={relleno ? colors.onPrimary : colors.ink} />
      </View>
    </Pressable>
  );
}

/**
 * Con `cantidad` 1, el «−» se vuelve bote de basura si `conBasura`: en el
 * carrito queda claro que bajar de 1 quita el producto.
 */
export function Contador({
  cantidad,
  nombre,
  onMas,
  onMenos,
  maximo,
  conBasura,
}: {
  cantidad: number;
  nombre: string;
  onMas: () => void;
  onMenos: () => void;
  maximo: number;
  conBasura?: boolean;
}) {
  const quita = conBasura && cantidad <= 1;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: -space[2] }}>
      <BotonRedondo icono={quita ? Trash : Minus} descripcion={quita ? `Quitar ${nombre}` : `Uno menos de ${nombre}`} onPress={onMenos} />
      <Texto variante="cuerpoFuerte" cifra centro accessibilityLabel={`${cantidad} de ${nombre}`} style={{ minWidth: 22 }}>
        {cantidad}
      </Texto>
      <BotonRedondo icono={Plus} relleno descripcion={`Uno más de ${nombre}`} onPress={onMas} desactivado={cantidad >= maximo} />
    </View>
  );
}
