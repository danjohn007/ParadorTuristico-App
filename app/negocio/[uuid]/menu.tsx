/**
 * El menú de un negocio por categorías: foto, nombre, descripción y precio.
 *
 * Es el mismo `GET /negocios/{uuid}` de la ficha, que ya está en memoria. Los
 * productos de ejemplo (`sample`) se enseñan tal cual: el aviso de que son de
 * ejemplo es cosa del panel. Agregar al carrito llega en la fase 2.
 */

import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, SectionList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { obtenerNegocio } from '../../../src/api/catalogo';
import type { Product } from '../../../src/api/types';
import { Encabezado } from '../../../src/components/encabezado';
import { Aviso, Cargando, ErrorCarga } from '../../../src/components/estados';
import { ForkKnife } from '../../../src/components/iconos';
import { Imagen } from '../../../src/components/imagen';
import { EstadoVacio } from '../../../src/components/pantalla';
import { Texto } from '../../../src/components/texto';
import { pesos } from '../../../src/lib/formato';
import { useCarga } from '../../../src/lib/useCarga';
import { colors, GUTTER, radius, space } from '../../../src/theme';

export default function Menu() {
  const { uuid } = useLocalSearchParams<{ uuid: string }>();
  const negocio = useCarga(uuid ? `negocio:${uuid}` : null, () => obtenerNegocio(uuid));
  const lista = useRef<SectionList<Product>>(null);
  const [activa, setActiva] = useState(0);

  const secciones = (negocio.data?.menu ?? [])
    .filter((c) => c.products.length > 0)
    .map((c) => ({ title: c.category, data: c.products }));

  const irA = (i: number) => {
    setActiva(i);
    lista.current?.scrollToLocation({ sectionIndex: i, itemIndex: 0, viewPosition: 0, animated: true });
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Encabezado titulo={negocio.data ? `Menú · ${negocio.data.name}` : 'Menú'} />

      {negocio.cargando ? <Cargando /> : null}

      {negocio.error ? (
        <View style={{ flex: 1, paddingHorizontal: GUTTER }}>
          <ErrorCarga error={negocio.error} onReintentar={negocio.recargar} />
        </View>
      ) : null}

      {negocio.data && secciones.length === 0 ? (
        <EstadoVacio icono={ForkKnife} titulo="Sin menú" detalle={`${negocio.data.name} todavía no tiene productos en la app.`} />
      ) : null}

      {secciones.length > 1 ? (
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: GUTTER, paddingBottom: space[3], gap: space[2] }}>
            {secciones.map((s, i) => (
              <Pressable
                key={s.title}
                accessibilityRole="button"
                accessibilityState={{ selected: activa === i }}
                onPress={() => irA(i)}
                style={{
                  minHeight: 36,
                  justifyContent: 'center',
                  paddingHorizontal: space[4],
                  borderRadius: radius.pill,
                  backgroundColor: activa === i ? colors.primary : colors.surface,
                }}
              >
                <Texto variante="chico" tono={activa === i ? 'onPrimary' : 'ink'}>
                  {s.title}
                </Texto>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {secciones.length > 0 ? (
        <SectionList
          ref={lista}
          sections={secciones}
          keyExtractor={(p) => p.uuid}
          stickySectionHeadersEnabled
          contentContainerStyle={{ paddingHorizontal: GUTTER, paddingBottom: space[8] }}
          onScrollToIndexFailed={() => undefined}
          renderSectionHeader={({ section }) => (
            <View style={{ backgroundColor: colors.bg, paddingTop: space[4], paddingBottom: space[2] }}>
              <Texto variante="subtitulo" accessibilityRole="header">
                {section.title}
              </Texto>
            </View>
          )}
          renderItem={({ item }) => <RenglonProducto producto={item} />}
          ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: colors.border }} />}
          ListFooterComponent={
            <View style={{ paddingTop: space[6] }}>
              <Aviso texto="Pedir desde la app llega en la fase 2. Por ahora, pide en el mostrador del negocio." />
            </View>
          }
        />
      ) : null}
    </SafeAreaView>
  );
}

function RenglonProducto({ producto }: { producto: Product }) {
  const agotado = !producto.available;

  return (
    <View
      accessible
      accessibilityLabel={`${producto.name}. ${producto.description ?? ''} ${pesos(producto.price_cents)}${agotado ? '. Agotado hoy' : ''}`}
      style={{ flexDirection: 'row', gap: space[3], paddingVertical: space[3], opacity: agotado ? 0.55 : 1 }}
    >
      <Imagen url={producto.photo_url} iconoVacio={ForkKnife} style={{ width: 84, height: 84, borderRadius: radius.control }} />
      <View style={{ flex: 1, gap: 2 }}>
        <Texto variante="cuerpoFuerte">{producto.name}</Texto>
        {producto.description ? (
          <Texto variante="chico" tono="muted" numberOfLines={3}>
            {producto.description}
          </Texto>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], marginTop: 2 }}>
          <Texto variante="cuerpoFuerte" tono="primary" cifra>
            {pesos(producto.price_cents)}
          </Texto>
          {agotado ? (
            <Texto variante="chico" tono="muted" style={{ fontSize: 12 }}>
              Agotado hoy
            </Texto>
          ) : null}
        </View>
      </View>
    </View>
  );
}
