/**
 * La portada al abrir la app: la foto del parador con el logotipo en blanco,
 * como el primer cuadro de docs/capturas/04-app.png.
 *
 * El splash nativo no puede llevar foto (Android 12+ solo deja un ícono), así
 * que ese es carbón con el logotipo y esta portada se monta encima con el mismo
 * fondo. Se queda un momento y se desvanece; tocarla la quita antes.
 */

import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, GUTTER, space } from '../theme';
import { Texto } from './texto';

const FOTO = require('../../assets/parador.jpg');
const LOGO_BLANCO = require('../../assets/logo-blanco.png');

/** Proporción de assets/logo-blanco.png (758 × 173). */
const PROPORCION_LOGO = 173 / 758;

const ESPERA_MS = 1400;
const DESVANECER_MS = 350;

export function Portada() {
  const [visible, setVisible] = useState(true);
  const opacidad = useRef(new Animated.Value(1)).current;
  const insets = useSafeAreaInsets();
  const cerrando = useRef(false);

  const cerrar = () => {
    if (cerrando.current) return;
    cerrando.current = true;
    Animated.timing(opacidad, { toValue: 0, duration: DESVANECER_MS, useNativeDriver: true }).start(() => setVisible(false));
  };

  useEffect(() => {
    const t = setTimeout(cerrar, ESPERA_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!visible) return null;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: opacidad, backgroundColor: colors.ink }]}>
      <StatusBar style="light" />
      <Pressable accessibilityLabel="Parador Turístico San Pedro. Toca para continuar" onPress={cerrar} style={{ flex: 1 }}>
        {/* Image suelta y no ImageBackground: en web, ImageBackground no llenaba el alto completo. */}
        <Image source={FOTO} resizeMode="cover" style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.velo }]} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: GUTTER }}>
          <Image source={LOGO_BLANCO} resizeMode="contain" style={{ width: 260, height: 260 * PROPORCION_LOGO }} />
        </View>
        <Texto variante="cuerpoFuerte" tono="onPrimary" centro style={{ paddingHorizontal: GUTTER, paddingBottom: insets.bottom + space[12] }}>
          Más que un descanso,{'\n'}una gran experiencia
        </Texto>
      </Pressable>
    </Animated.View>
  );
}
