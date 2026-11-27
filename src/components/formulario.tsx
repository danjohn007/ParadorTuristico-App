/**
 * El armazón de las pantallas con teclado (entrar, crear cuenta, confirmar el
 * correo, tus datos, el carrito): la flecha para regresar, scroll que no se
 * esconde detrás del teclado y que deja tocar un botón con el teclado abierto.
 *
 * En Android el teclado ya encoge la pantalla (`softwareKeyboardLayoutMode:
 * 'resize'` en app.config.js); en iOS lo hace el KeyboardAvoidingView.
 */

import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, GUTTER, space } from '../theme';
import { Encabezado } from './encabezado';

export function Formulario({ titulo, children, pie }: { titulo: string; children: ReactNode; pie?: ReactNode }) {
  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Encabezado titulo={titulo} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: space[2], paddingBottom: space[8], gap: space[6] }}>
          {children}
        </ScrollView>
        {pie ? <View style={{ paddingHorizontal: GUTTER, paddingTop: space[3], paddingBottom: space[3], borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg }}>{pie}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
