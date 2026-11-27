/**
 * Todo el texto de la app pasa por aquí. Montserrat en todos sus pesos
 * (src/theme/index.ts). Mayúsculas solo en `etiqueta`.
 */

import type { ReactNode } from 'react';
import { Text } from 'react-native';
import type { StyleProp, TextProps, TextStyle } from 'react-native';

import { colors, fonts, size, tabular } from '../theme';
import type { Colors } from '../theme';

export type Variante = 'h1' | 'titulo' | 'subtitulo' | 'cuerpo' | 'cuerpoFuerte' | 'chico' | 'etiqueta';

const VARIANTES: Record<Variante, TextStyle> = {
  h1: { fontFamily: fonts.bold, fontSize: size.h1, lineHeight: size.h1 * 1.15, letterSpacing: -0.4 },
  titulo: { fontFamily: fonts.bold, fontSize: size.xl, lineHeight: size.xl * 1.2, letterSpacing: -0.2 },
  subtitulo: { fontFamily: fonts.semibold, fontSize: size.lg, lineHeight: size.lg * 1.3 },
  cuerpo: { fontFamily: fonts.regular, fontSize: size.md, lineHeight: size.md * 1.45 },
  cuerpoFuerte: { fontFamily: fonts.semibold, fontSize: size.md, lineHeight: size.md * 1.45 },
  chico: { fontFamily: fonts.medium, fontSize: size.sm, lineHeight: size.sm * 1.4 },
  etiqueta: { fontFamily: fonts.semibold, fontSize: size.xs, lineHeight: size.xs * 1.4, letterSpacing: 1, textTransform: 'uppercase' },
};

export type Tono = 'ink' | 'muted' | 'primary' | 'onPrimary' | 'danger' | 'success';

const TONOS: Record<Tono, keyof Colors> = {
  ink: 'ink',
  muted: 'muted',
  primary: 'primary',
  onPrimary: 'onPrimary',
  danger: 'danger',
  success: 'success',
};

interface Props extends Omit<TextProps, 'style'> {
  variante?: Variante;
  tono?: Tono;
  /** Números tabulares: precios, horas, puntos. */
  cifra?: boolean;
  centro?: boolean;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
}

export function Texto({ variante = 'cuerpo', tono = 'ink', cifra, centro, style, children, ...props }: Props) {
  return (
    <Text
      {...props}
      style={[VARIANTES[variante], { color: colors[TONOS[tono]] }, cifra ? tabular : null, centro ? { textAlign: 'center' } : null, style]}
    >
      {children}
    </Text>
  );
}
