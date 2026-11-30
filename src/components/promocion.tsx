/**
 * El banner de una promoción en el Inicio (captura «Inicio»: «Disfruta
 * nuestros restaurantes · Ver menú»): la foto con un velo, el título y, si es
 * de un negocio, el botón para ir a él.
 */

import { Pressable, StyleSheet, View } from 'react-native';

import type { Promocion } from '../api/types';
import { colors, radius, space } from '../theme';
import { Imagen } from './imagen';
import { Texto } from './texto';

export function TarjetaPromocion({ promocion: p, ancho, onPress }: { promocion: Promocion; ancho: number; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${p.title}.${p.description ? ` ${p.description}` : ''}${p.business ? ` En ${p.business.name}.` : ''}`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => ({ width: ancho, height: 150, borderRadius: radius.card, overflow: 'hidden', backgroundColor: colors.ink, opacity: pressed ? 0.9 : 1 })}
    >
      <Imagen url={p.image_url} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.veloFuerte }]} />
      <View style={{ flex: 1, justifyContent: 'flex-end', padding: space[4], gap: space[1] }}>
        {p.multiplier ? (
          <View style={{ alignSelf: 'flex-start', paddingHorizontal: space[2], paddingVertical: 2, borderRadius: radius.pill, backgroundColor: colors.primary }}>
            <Texto variante="chico" tono="onPrimary" style={{ fontSize: 12 }}>
              {`Puntos ×${p.multiplier}`}
            </Texto>
          </View>
        ) : null}
        <Texto variante="subtitulo" tono="onPrimary" numberOfLines={2}>
          {p.title}
        </Texto>
        {p.description ? (
          <Texto variante="chico" tono="onPrimary" numberOfLines={2}>
            {p.description}
          </Texto>
        ) : null}
        {p.business && onPress ? (
          <View style={{ alignSelf: 'flex-start', marginTop: space[1], paddingHorizontal: space[3], paddingVertical: space[1], borderRadius: radius.control, backgroundColor: colors.primary }}>
            <Texto variante="chico" tono="onPrimary">{`Ver ${p.business.name}`}</Texto>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}
