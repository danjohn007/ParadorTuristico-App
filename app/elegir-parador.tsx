/**
 * Elegir parador: la primera vez que se abre la app, y desde Inicio o Perfil
 * con «Cambiar parador». Cada parador con su foto de portada (`cover_url`).
 *
 * Lo elegido se guarda en el teléfono (src/parador/contexto.tsx).
 */

import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { listarParadores } from '../src/api/catalogo';
import type { Parador } from '../src/api/types';
import { BotonAtras } from '../src/components/encabezado';
import { Cargando, ErrorCarga } from '../src/components/estados';
import { Check, MapPin } from '../src/components/iconos';
import { Imagen } from '../src/components/imagen';
import { Pantalla } from '../src/components/pantalla';
import { Texto } from '../src/components/texto';
import { useCarga } from '../src/lib/useCarga';
import { useParadorElegido } from '../src/parador/contexto';
import { colors, radius, space } from '../src/theme';

const LOGO = require('../assets/logo.png');

/** Proporción de assets/logo.png (758 × 173). */
const PROPORCION_LOGO = 173 / 758;

export default function ElegirParador() {
  const { slug, elegir } = useParadorElegido();
  const paradores = useCarga('paradores', listarParadores);

  // Si ya había uno, se vino a cambiarlo: se puede regresar sin elegir.
  const cambiando = slug !== null;

  const alElegir = async (p: Parador) => {
    await elegir(p.slug);
    if (cambiando && router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <Pantalla bordes={['top', 'bottom']}>
      {cambiando ? <BotonAtras style={{ marginLeft: -space[2], marginBottom: -space[4] }} /> : null}

      <View style={{ alignItems: 'center', gap: space[4] }}>
        <Image
          source={LOGO}
          resizeMode="contain"
          accessibilityLabel="San Pedro, Parador Turístico"
          style={{ width: 200, height: 200 * PROPORCION_LOGO }}
        />
        <View style={{ gap: space[1] }}>
          <Texto variante="titulo" centro accessibilityRole="header">
            ¿En qué parador estás?
          </Texto>
          <Texto tono="muted" centro>
            Te enseñamos sus negocios, su hotel y cómo llegar. Puedes cambiarlo cuando quieras.
          </Texto>
        </View>
      </View>

      {paradores.cargando ? <Cargando /> : null}

      {paradores.error ? <ErrorCarga error={paradores.error} onReintentar={paradores.recargar} /> : null}

      {paradores.data?.map((p) => (
        <TarjetaParador key={p.slug} parador={p} elegido={p.slug === slug} onPress={() => void alElegir(p)} />
      ))}
    </Pantalla>
  );
}

function TarjetaParador({ parador, elegido, onPress }: { parador: Parador; elegido: boolean; onPress: () => void }) {
  const lugar = [parador.city, parador.state].filter(Boolean).join(', ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Parador ${parador.name}${lugar ? `, ${lugar}` : ''}`}
      accessibilityState={{ selected: elegido }}
      onPress={onPress}
      style={({ pressed }) => ({
        height: 180,
        borderRadius: radius.card,
        overflow: 'hidden',
        borderWidth: elegido ? 3 : 0,
        borderColor: colors.primary,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Imagen url={parador.cover_url} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.velo }]} />
      <View style={{ flex: 1, justifyContent: 'flex-end', padding: space[4], gap: 2 }}>
        <Texto variante="titulo" tono="onPrimary">
          {parador.name}
        </Texto>
        {lugar ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[1] }}>
            <MapPin size={16} color={colors.onPrimary} />
            <Texto variante="chico" tono="onPrimary">
              {lugar}
            </Texto>
          </View>
        ) : null}
      </View>
      {elegido ? (
        <View
          style={{
            position: 'absolute',
            top: space[3],
            right: space[3],
            flexDirection: 'row',
            alignItems: 'center',
            gap: space[1],
            paddingHorizontal: space[3],
            paddingVertical: space[1],
            borderRadius: radius.pill,
            backgroundColor: colors.primary,
          }}
        >
          <Check size={14} weight="bold" color={colors.onPrimary} />
          <Texto variante="chico" tono="onPrimary" style={{ fontSize: 12 }}>
            Estás aquí
          </Texto>
        </View>
      ) : null}
    </Pressable>
  );
}
