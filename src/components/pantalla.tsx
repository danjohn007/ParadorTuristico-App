/**
 * El armazón de cada pantalla: fondo blanco, área segura arriba y scroll.
 *
 * Dentro de las pestañas la barra de abajo ya cubre el borde inferior, por eso
 * por omisión solo se respeta el de arriba. Con `fija` no hay scroll.
 */

import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Edge } from 'react-native-safe-area-context';

import { colors, GUTTER, radius, space } from '../theme';
import type { Icon } from './iconos';
import { Texto } from './texto';

interface Props {
  children: ReactNode;
  fija?: boolean;
  bordes?: Edge[];
  contenido?: StyleProp<ViewStyle>;
}

export function Pantalla({ children, fija, bordes = ['top'], contenido }: Props) {
  const relleno: ViewStyle = { paddingHorizontal: GUTTER, paddingTop: space[4], paddingBottom: space[8], gap: space[6] };

  return (
    <SafeAreaView edges={bordes} style={{ flex: 1, backgroundColor: colors.bg }}>
      {fija ? (
        <View style={[{ flex: 1 }, relleno, contenido]}>{children}</View>
      ) : (
        <ScrollView contentContainerStyle={[relleno, contenido]}>{children}</ScrollView>
      )}
    </SafeAreaView>
  );
}

/** Para lo que todavía no hay. */
export function EstadoVacio({ icono: IconoVacio, titulo, texto, detalle }: { icono: Icon; titulo: string; texto?: string; detalle?: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space[3], paddingHorizontal: space[4] }}>
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: radius.card,
          backgroundColor: colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: space[2],
        }}
      >
        <IconoVacio size={34} color={colors.primary} />
      </View>
      <Texto variante="titulo" centro accessibilityRole="header">
        {titulo}
      </Texto>
      {texto ? (
        <Texto variante="cuerpoFuerte" tono="primary" centro>
          {texto}
        </Texto>
      ) : null}
      {detalle ? (
        <Texto tono="muted" centro style={{ maxWidth: 320 }}>
          {detalle}
        </Texto>
      ) : null}
    </View>
  );
}
