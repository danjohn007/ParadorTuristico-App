/**
 * Galería del parador (`GET /paradores/{slug}/galeria`): las fotos por álbum,
 * en el orden que manda el servidor. Tocar una foto la abre grande.
 */

import { Image } from 'expo-image';
import { useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { obtenerGaleria } from '../src/api/catalogo';
import type { Album } from '../src/api/types';
import { Encabezado } from '../src/components/encabezado';
import { Cargando, ErrorCarga } from '../src/components/estados';
import { Images } from '../src/components/iconos';
import { Imagen } from '../src/components/imagen';
import { EstadoVacio } from '../src/components/pantalla';
import { Texto } from '../src/components/texto';
import { urlImagen } from '../src/config/server';
import { useCarga } from '../src/lib/useCarga';
import { useParadorElegido } from '../src/parador/contexto';
import { colors, GUTTER, radius, space } from '../src/theme';

const COLUMNAS = 3;
const SEPARACION = 4;

type Foto = Album['photos'][number];

export default function Galeria() {
  const { slug } = useParadorElegido();
  const galeria = useCarga(slug ? `galeria:${slug}` : null, () => obtenerGaleria(slug as string));
  const { width } = useWindowDimensions();
  const [album, setAlbum] = useState(0);
  const [abierta, setAbierta] = useState<Foto | null>(null);

  const albumes = galeria.data ?? [];
  const actual = albumes[Math.min(album, albumes.length - 1)];
  const lado = Math.floor((width - GUTTER * 2 - SEPARACION * (COLUMNAS - 1)) / COLUMNAS);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Encabezado titulo="Galería" />

      {galeria.cargando ? <Cargando /> : null}

      {galeria.error ? (
        <View style={{ flex: 1, paddingHorizontal: GUTTER }}>
          <ErrorCarga error={galeria.error} onReintentar={galeria.recargar} />
        </View>
      ) : null}

      {galeria.data && albumes.length === 0 ? <EstadoVacio icono={Images} titulo="Sin fotos" detalle="Este parador todavía no tiene fotos." /> : null}

      {actual ? (
        <>
          <View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: GUTTER, paddingBottom: space[3], gap: space[2] }}>
              {albumes.map((a, i) => (
                <Pressable
                  key={a.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: a.key === actual.key }}
                  accessibilityLabel={`${a.name}, ${a.photos.length} fotos`}
                  onPress={() => setAlbum(i)}
                  style={{
                    minHeight: 36,
                    justifyContent: 'center',
                    paddingHorizontal: space[4],
                    borderRadius: radius.pill,
                    backgroundColor: a.key === actual.key ? colors.primary : colors.surface,
                  }}
                >
                  <Texto variante="chico" tono={a.key === actual.key ? 'onPrimary' : 'ink'}>
                    {a.name} · {a.photos.length}
                  </Texto>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          <FlatList
            key={actual.key}
            data={actual.photos}
            numColumns={COLUMNAS}
            keyExtractor={(f, i) => `${f.url}-${i}`}
            contentContainerStyle={{ paddingHorizontal: GUTTER, paddingBottom: space[8] }}
            columnWrapperStyle={{ gap: SEPARACION }}
            ItemSeparatorComponent={() => <View style={{ height: SEPARACION }} />}
            renderItem={({ item, index }) => (
              <Pressable accessibilityRole="imagebutton" accessibilityLabel={item.caption ?? `Foto ${index + 1} de ${actual.name}`} onPress={() => setAbierta(item)}>
                <Imagen url={item.url} style={{ width: lado, height: lado, borderRadius: 6 }} />
              </Pressable>
            )}
          />
        </>
      ) : null}

      <Modal visible={abierta !== null} transparent animationType="fade" onRequestClose={() => setAbierta(null)}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cerrar foto" onPress={() => setAbierta(null)} style={{ flex: 1, backgroundColor: colors.ink, justifyContent: 'center' }}>
          {abierta ? (
            <>
              <Image source={urlImagen(abierta.url)} contentFit="contain" style={{ width: '100%', height: '80%' }} />
              {abierta.caption || abierta.business ? (
                <Texto tono="onPrimary" centro style={{ paddingHorizontal: GUTTER, paddingTop: space[3] }}>
                  {[abierta.caption, abierta.business].filter(Boolean).join(' · ')}
                </Texto>
              ) : null}
              <Texto variante="chico" tono="onPrimary" centro style={{ paddingTop: space[4], opacity: 0.8 }}>
                Toca para cerrar
              </Texto>
            </>
          ) : null}
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
