/**
 * Inicio (docs/capturas/04-app.png, segunda pantalla): logotipo, foto del
 * parador y los cuatro accesos.
 *
 * Fase 0: los accesos todavía no llevan a ningún lado; al tocarlos se dice en
 * qué fase llegan. El banner de promoción y los negocios destacados llegan con
 * el catálogo (fase 1).
 */

import { useState } from 'react';
import { Image, ImageBackground, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Bed, ShoppingCart, Star, Storefront } from '../../src/components/iconos';
import type { Icon } from '../../src/components/iconos';
import { Texto } from '../../src/components/texto';
import { colors, GUTTER, radius, space } from '../../src/theme';

const LOGO = require('../../assets/logo.png');
const FOTO = require('../../assets/parador.jpg');

/** Proporción de assets/logo.png (758 × 173). */
const PROPORCION_LOGO = 173 / 758;

interface Acceso {
  titulo: string;
  icono: Icon;
  fase: number;
}

const ACCESOS: Acceso[] = [
  { titulo: 'Reservar hotel', icono: Bed, fase: 3 },
  { titulo: 'Hacer pedido', icono: ShoppingCart, fase: 2 },
  { titulo: 'Ver directorio', icono: Storefront, fase: 1 },
  { titulo: 'Mis puntos', icono: Star, fase: 5 },
];

export default function Inicio() {
  const [aviso, setAviso] = useState<string | null>(null);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ alignItems: 'center', paddingVertical: space[3] }}>
        <Image
          source={LOGO}
          resizeMode="contain"
          accessibilityRole="header"
          accessibilityLabel="San Pedro, Parador Turístico"
          style={{ width: 190, height: 190 * PROPORCION_LOGO }}
        />
      </View>

      <View style={{ flex: 1 }}>
        <ImageBackground source={FOTO} resizeMode="cover" style={{ height: 220, justifyContent: 'flex-end' }}>
          <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.velo }]} />
          <View style={{ paddingHorizontal: GUTTER, paddingBottom: space[4], gap: space[1] }}>
            <Texto variante="titulo" tono="onPrimary">
              Tu parada ideal en el camino
            </Texto>
            <Texto variante="chico" tono="onPrimary">
              Restaurantes, hotel, servicios y mucho más.
            </Texto>
          </View>
        </ImageBackground>

        <View style={{ flexDirection: 'row', paddingHorizontal: GUTTER - space[2], paddingTop: space[6] }}>
          {ACCESOS.map((a) => (
            <AccesoRapido key={a.titulo} acceso={a} onPress={() => setAviso(`«${a.titulo}» llega en la fase ${a.fase}.`)} />
          ))}
        </View>

        {aviso ? (
          <View
            accessibilityLiveRegion="polite"
            style={{ marginHorizontal: GUTTER, marginTop: space[6], padding: space[4], borderRadius: radius.card, backgroundColor: colors.surface }}
          >
            <Texto variante="chico" tono="muted" centro>
              {aviso}
            </Texto>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

function AccesoRapido({ acceso, onPress }: { acceso: Acceso; onPress: () => void }) {
  const { icono: IconoAcceso, titulo } = acceso;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityHint="Todavía no está disponible"
      onPress={onPress}
      style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: space[2], paddingHorizontal: space[1], opacity: pressed ? 0.7 : 1 })}
    >
      <View style={{ width: 56, height: 56, borderRadius: radius.card, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
        <IconoAcceso size={28} color={colors.onPrimary} />
      </View>
      <Texto variante="chico" centro style={{ fontSize: 12, lineHeight: 15 }}>
        {titulo}
      </Texto>
    </Pressable>
  );
}
