/**
 * El menú de un negocio por categorías: foto, nombre, descripción y precio.
 *
 * Es el mismo `GET /negocios/{uuid}` de la ficha, que ya está en memoria. Los
 * productos de ejemplo (`sample`) se enseñan tal cual: el aviso de que son de
 * ejemplo es cosa del panel.
 *
 * Pedir (fase 2, captura «Restaurante» con + y −): solo si el negocio recibe
 * pedidos (`accepts_orders`) y está abierto (`open_now`, lo calcula el
 * servidor). Cerrado, el menú se ve igual y arriba dice su horario. Un
 * producto agotado no tiene botón. Abajo, «Ver carrito» con el total.
 */

import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, SectionList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { obtenerNegocio } from '../../../src/api/catalogo';
import type { Negocio, Product } from '../../../src/api/types';
import { MAX_CANTIDAD, useCarrito } from '../../../src/carrito/contexto';
import { Contador } from '../../../src/components/contador';
import { Encabezado } from '../../../src/components/encabezado';
import { Aviso, Cargando, ErrorCarga } from '../../../src/components/estados';
import { Clock, ForkKnife, Plus, ShoppingCart } from '../../../src/components/iconos';
import { Imagen } from '../../../src/components/imagen';
import { EstadoVacio } from '../../../src/components/pantalla';
import { Texto } from '../../../src/components/texto';
import { confirmar } from '../../../src/lib/confirmar';
import { pesos, productos } from '../../../src/lib/formato';
import { useCarga } from '../../../src/lib/useCarga';
import { colors, GUTTER, radius, space, TOUCH } from '../../../src/theme';

export default function Menu() {
  const { uuid } = useLocalSearchParams<{ uuid: string }>();
  const negocio = useCarga(uuid ? `negocio:${uuid}` : null, () => obtenerNegocio(uuid));
  const lista = useRef<SectionList<Product>>(null);
  const [activa, setActiva] = useState(0);
  const carrito = useCarrito();

  const n = negocio.data;
  const puedePedir = !!n && n.accepts_orders && n.open_now;
  const delCarrito = !!n && carrito.carrito?.negocio.uuid === n.uuid;

  const secciones = (n?.menu ?? []).filter((c) => c.products.length > 0).map((c) => ({ title: c.category, data: c.products }));

  const irA = (i: number) => {
    setActiva(i);
    lista.current?.scrollToLocation({ sectionIndex: i, itemIndex: 0, viewPosition: 0, animated: true });
  };

  const agregar = async (p: Product) => {
    if (!n) return;

    if (carrito.esDeOtro(n.uuid)) {
      const otro = carrito.carrito?.negocio.nombre ?? 'otro negocio';
      const si = await confirmar(
        '¿Empezar un carrito nuevo?',
        `Tu carrito tiene productos de ${otro}. Un pedido es de un solo negocio: si agregas de ${n.name}, se vacía el de ${otro}.`,
        'Vaciar y agregar',
        true,
      );
      if (!si) return;
    }

    carrito.agregar(n, p);
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Encabezado titulo={n ? `Menú · ${n.name}` : 'Menú'} />

      {n && n.accepts_orders && !n.open_now ? <AvisoCerrado negocio={n} /> : null}

      {negocio.cargando ? <Cargando /> : null}

      {negocio.error ? (
        <View style={{ flex: 1, paddingHorizontal: GUTTER }}>
          <ErrorCarga error={negocio.error} onReintentar={negocio.recargar} />
        </View>
      ) : null}

      {n && secciones.length === 0 ? <EstadoVacio icono={ForkKnife} titulo="Sin menú" detalle={`${n.name} todavía no tiene productos en la app.`} /> : null}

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
          renderItem={({ item }) => (
            <RenglonProducto
              producto={item}
              pedir={
                puedePedir && item.available
                  ? {
                      cantidad: delCarrito ? carrito.cantidadDe(item.uuid) : 0,
                      onMas: () => void agregar(item),
                      onMenos: () => carrito.cambiar(item.uuid, -1),
                    }
                  : null
              }
            />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: colors.border }} />}
          ListFooterComponent={
            n && !n.accepts_orders ? (
              <View style={{ paddingTop: space[6] }}>
                <Aviso texto={`${n.name} no recibe pedidos en la app. Pide directo en su mostrador.`} />
              </View>
            ) : null
          }
        />
      ) : null}

      {delCarrito && carrito.piezas > 0 ? <BarraCarrito piezas={carrito.piezas} total={carrito.total_cents} /> : null}
    </SafeAreaView>
  );
}

/** Arriba del menú cuando el negocio recibe pedidos pero ahora está cerrado. */
function AvisoCerrado({ negocio }: { negocio: Negocio }) {
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: 'row',
        gap: space[3],
        alignItems: 'center',
        marginHorizontal: GUTTER,
        marginBottom: space[3],
        padding: space[3],
        borderRadius: radius.card,
        backgroundColor: colors.surface,
      }}
    >
      <Clock size={24} color={colors.primary} />
      <View style={{ flex: 1 }}>
        <Texto variante="cuerpoFuerte">Ahora no recibe pedidos</Texto>
        <Texto variante="chico" tono="muted" cifra>
          En este momento está cerrado. Horario de hoy: {negocio.hours_today}
        </Texto>
      </View>
    </View>
  );
}

/** «🛒 3 productos · $470.00   [Ver carrito]», abajo, como en la captura. */
function BarraCarrito({ piezas, total }: { piezas: number; total: number }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space[3],
        paddingHorizontal: GUTTER,
        paddingVertical: space[3],
        borderTopWidth: 1,
        borderTopColor: colors.border,
        backgroundColor: colors.bg,
      }}
    >
      <ShoppingCart size={28} color={colors.primary} />
      <View style={{ flex: 1 }}>
        <Texto variante="chico" tono="muted">
          {productos(piezas)}
        </Texto>
        <Texto variante="cuerpoFuerte" cifra>
          {pesos(total)}
        </Texto>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Ver carrito: ${productos(piezas)}, ${pesos(total)}`}
        onPress={() => router.push('/carrito')}
        style={({ pressed }) => ({
          minHeight: TOUCH,
          justifyContent: 'center',
          paddingHorizontal: space[6],
          borderRadius: radius.control,
          backgroundColor: colors.primary,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <Texto variante="cuerpoFuerte" tono="onPrimary">
          Ver carrito
        </Texto>
      </Pressable>
    </View>
  );
}

interface Pedir {
  cantidad: number;
  onMas: () => void;
  onMenos: () => void;
}

function RenglonProducto({ producto, pedir }: { producto: Product; pedir: Pedir | null }) {
  const agotado = !producto.available;

  return (
    <View style={{ flexDirection: 'row', gap: space[3], paddingVertical: space[3] }}>
      <Imagen url={producto.photo_url} iconoVacio={ForkKnife} style={{ width: 84, height: 84, borderRadius: radius.control, opacity: agotado ? 0.55 : 1 }} />
      <View style={{ flex: 1, gap: space[2] }}>
        <View
          accessible
          accessibilityLabel={`${producto.name}. ${producto.description ?? ''} ${pesos(producto.price_cents)}${agotado ? '. Agotado hoy' : ''}`}
          style={{ gap: 2, opacity: agotado ? 0.55 : 1 }}
        >
          <Texto variante="cuerpoFuerte">{producto.name}</Texto>
          {producto.description ? (
            <Texto variante="chico" tono="muted" numberOfLines={3}>
              {producto.description}
            </Texto>
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[2], minHeight: pedir ? TOUCH : undefined }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], opacity: agotado ? 0.55 : 1 }}>
            <Texto variante="cuerpoFuerte" tono="primary" cifra>
              {pesos(producto.price_cents)}
            </Texto>
            {agotado ? (
              <Texto variante="chico" tono="muted" style={{ fontSize: 12 }}>
                Agotado hoy
              </Texto>
            ) : null}
          </View>

          {pedir ? (
            pedir.cantidad > 0 ? (
              <Contador cantidad={pedir.cantidad} nombre={producto.name} onMas={pedir.onMas} onMenos={pedir.onMenos} maximo={MAX_CANTIDAD} />
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Agregar ${producto.name}, ${pesos(producto.price_cents)}`}
                onPress={pedir.onMas}
                hitSlop={4}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space[1],
                  minHeight: 40,
                  paddingHorizontal: space[4],
                  borderRadius: radius.pill,
                  borderWidth: 1.5,
                  borderColor: colors.primary,
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <Plus size={16} weight="bold" color={colors.primary} />
                <Texto variante="chico" tono="primary">
                  Agregar
                </Texto>
              </Pressable>
            )
          ) : null}
        </View>
      </View>
    </View>
  );
}
