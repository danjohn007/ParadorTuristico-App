/**
 * Elegir una opción de una lista (el negocio del ticket, el régimen fiscal):
 * un renglón con lo elegido que se abre en la lista ahí mismo. Sin modales ni
 * módulos nativos: funciona igual en iOS, Android y la web.
 */

import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { colors, radius, space } from '../theme';
import { CaretRight, Check } from './iconos';
import { Texto } from './texto';

export interface Opcion {
  valor: string;
  texto: string;
  detalle?: string;
}

export function Selector({
  etiqueta,
  opciones,
  valor,
  onCambio,
  vacio = 'Elige una opción',
  error,
}: {
  etiqueta: string;
  opciones: Opcion[];
  valor: string | null;
  onCambio: (valor: string) => void;
  vacio?: string;
  error?: string | null;
}) {
  const [abierto, setAbierto] = useState(false);
  const elegida = opciones.find((o) => o.valor === valor) ?? null;

  return (
    <View style={{ gap: space[2] }}>
      <Texto variante="chico">{etiqueta}</Texto>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${etiqueta}: ${elegida?.texto ?? vacio}`}
        accessibilityState={{ expanded: abierto }}
        onPress={() => setAbierto((a) => !a)}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: space[2],
          minHeight: 52,
          paddingHorizontal: space[4],
          borderRadius: radius.control,
          backgroundColor: pressed ? colors.border : colors.surface,
          borderWidth: 1.5,
          borderColor: error ? colors.danger : abierto ? colors.primary : 'transparent',
        })}
      >
        <Texto style={{ flex: 1 }} tono={elegida ? 'ink' : 'muted'} numberOfLines={2}>
          {elegida?.texto ?? vacio}
        </Texto>
        <View style={{ transform: [{ rotate: abierto ? '90deg' : '0deg' }] }}>
          <CaretRight size={16} color={colors.muted} />
        </View>
      </Pressable>

      {abierto ? (
        <View accessibilityRole="radiogroup" style={{ borderRadius: radius.control, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }}>
          {opciones.map((o, i) => {
            const activa = o.valor === valor;
            return (
              <Pressable
                key={o.valor}
                accessibilityRole="radio"
                accessibilityState={{ checked: activa }}
                onPress={() => {
                  onCambio(o.valor);
                  setAbierto(false);
                }}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space[3],
                  minHeight: 48,
                  paddingHorizontal: space[4],
                  paddingVertical: space[2],
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopColor: colors.border,
                  backgroundColor: pressed ? colors.surface : colors.bg,
                })}
              >
                <View style={{ flex: 1 }}>
                  <Texto variante={activa ? 'cuerpoFuerte' : 'cuerpo'}>{o.texto}</Texto>
                  {o.detalle ? (
                    <Texto variante="chico" tono="muted">
                      {o.detalle}
                    </Texto>
                  ) : null}
                </View>
                {activa ? <Check size={18} weight="bold" color={colors.primary} /> : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {error ? (
        <Texto variante="chico" tono="danger">
          {error}
        </Texto>
      ) : null}
    </View>
  );
}
