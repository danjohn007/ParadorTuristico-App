/**
 * Un campo de formulario: etiqueta arriba, caja gris y el error debajo.
 *
 * El error va debajo del campo y no en una alerta: el servidor manda `fields`
 * con un mensaje por campo (docs/03-API.md) y así se ve junto a lo que hay que
 * corregir. (Copiado de ID Gym.)
 *
 * `CampoCodigo` es el del código de 6 dígitos: grande, con el autocompletado
 * del sistema, que lo lee del correo.
 */

import { forwardRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import type { TextInputProps } from 'react-native';

import { colors, fonts, radius, size, space, TOUCH } from '../theme';
import { Eye, EyeSlash } from './iconos';
import { Texto } from './texto';

interface Props extends TextInputProps {
  etiqueta: string;
  error?: string | null;
  ayuda?: string;
  /** Contraseña: con el ojo para verla. */
  secreto?: boolean;
}

export const Campo = forwardRef<TextInput, Props>(function Campo({ etiqueta, error, ayuda, secreto, style, onFocus, onBlur, multiline, ...props }, ref) {
  const [foco, setFoco] = useState(false);
  const [ver, setVer] = useState(false);

  const borde = error ? colors.danger : foco ? colors.primary : 'transparent';

  return (
    <View style={{ gap: space[2] }}>
      <Texto variante="chico">{etiqueta}</Texto>

      <View
        style={{
          flexDirection: 'row',
          alignItems: multiline ? 'flex-start' : 'center',
          minHeight: 52,
          borderRadius: radius.control,
          backgroundColor: colors.surface,
          borderWidth: 1.5,
          borderColor: borde,
        }}
      >
        <TextInput
          ref={ref}
          placeholderTextColor={colors.muted}
          selectionColor={colors.primary}
          secureTextEntry={secreto && !ver}
          accessibilityLabel={etiqueta}
          multiline={multiline}
          {...props}
          onFocus={(e) => {
            setFoco(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFoco(false);
            onBlur?.(e);
          }}
          style={[
            {
              flex: 1,
              minHeight: multiline ? 80 : undefined,
              paddingHorizontal: space[4],
              paddingVertical: space[3],
              fontFamily: fonts.regular,
              fontSize: size.md,
              color: colors.ink,
              textAlignVertical: multiline ? 'top' : 'center',
            },
            style,
          ]}
        />

        {secreto ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={ver ? 'Ocultar contraseña' : 'Ver contraseña'}
            onPress={() => setVer((v) => !v)}
            style={{ width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' }}
          >
            {ver ? <EyeSlash size={22} color={colors.muted} /> : <Eye size={22} color={colors.muted} />}
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <Texto variante="chico" tono="danger" accessibilityLiveRegion="polite">
          {error}
        </Texto>
      ) : ayuda ? (
        <Texto variante="chico" tono="muted">
          {ayuda}
        </Texto>
      ) : null}
    </View>
  );
});

export function CampoCodigo({
  valor,
  onChange,
  onListo,
  error,
}: {
  valor: string;
  onChange: (codigo: string) => void;
  onListo?: (codigo: string) => void;
  error?: string | null;
}) {
  return (
    <Campo
      etiqueta="Código de 6 dígitos"
      value={valor}
      onChangeText={(t) => {
        const limpio = t.replace(/\D/g, '').slice(0, 6);
        onChange(limpio);
        if (limpio.length === 6) onListo?.(limpio);
      }}
      error={error}
      placeholder="000000"
      keyboardType="number-pad"
      autoComplete="one-time-code"
      textContentType="oneTimeCode"
      maxLength={6}
      style={{ letterSpacing: 10, fontSize: 24, fontVariant: ['tabular-nums'] }}
    />
  );
}
