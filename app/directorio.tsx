/**
 * Directorio (captura «Directorio de negocios»): buscador, filtro por tipo y
 * la cuadrícula de negocios del parador elegido. Tocar uno abre su ficha.
 *
 * Con `?pedidos=1` es «Hacer pedido» (captura «Pedidos»): solo los negocios
 * que reciben pedidos, en lista, los abiertos primero, y tocar uno abre
 * directo su menú.
 *
 * Los tipos del filtro salen de los negocios que llegaron, en el orden del
 * panel: si el panel agrega un tipo nuevo, aparece solo.
 */

import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { BusinessSummary } from '../src/api/types';
import { Encabezado } from '../src/components/encabezado';
import { Cargando, ErrorCarga } from '../src/components/estados';
import { CaretRight, MagnifyingGlass, Storefront } from '../src/components/iconos';
import { Imagen } from '../src/components/imagen';
import { EstadoAbierto, iconoDeTipo, TarjetaNegocio } from '../src/components/negocio';
import { EstadoVacio } from '../src/components/pantalla';
import { Texto } from '../src/components/texto';
import { normalizar } from '../src/lib/formato';
import { useParador } from '../src/parador/contexto';
import { colors, fonts, GUTTER, radius, size, space } from '../src/theme';

const COLUMNAS = 3;

type Celda = BusinessSummary | { relleno: string };

export default function Directorio() {
  const parador = useParador();
  const params = useLocalSearchParams<{ pedidos?: string }>();
  const paraPedir = params.pedidos === '1';
  const [busqueda, setBusqueda] = useState('');
  const [tipo, setTipo] = useState<string | null>(null);

  const negocios = useMemo(() => {
    const todos = parador.data?.businesses ?? [];
    if (!paraPedir) return todos;
    // Abiertos primero, sin perder el orden del panel dentro de cada grupo.
    const piden = todos.filter((b) => b.accepts_orders);
    return [...piden.filter((b) => b.open_now), ...piden.filter((b) => !b.open_now)];
  }, [parador.data, paraPedir]);

  const tipos = useMemo(() => {
    const vistos = new Map<string, string>();
    for (const b of negocios) if (!vistos.has(b.type.key)) vistos.set(b.type.key, b.type.name);
    return [...vistos.entries()];
  }, [negocios]);

  const columnas = paraPedir ? 1 : COLUMNAS;

  const celdas = useMemo<Celda[]>(() => {
    const q = normalizar(busqueda);
    const lista = negocios.filter(
      (b) => (!tipo || b.type.key === tipo) && (!q || normalizar(`${b.name} ${b.type.name} ${b.description ?? ''}`).includes(q)),
    );
    // Relleno para que el último renglón no estire sus tarjetas.
    const faltan = (columnas - (lista.length % columnas)) % columnas;
    return [...lista, ...Array.from({ length: faltan }, (_, i) => ({ relleno: `relleno-${i}` }))];
  }, [negocios, busqueda, tipo, columnas]);

  const cabecera = (
    <View style={{ gap: space[4], paddingBottom: space[4] }}>
      <Texto tono="muted">
        {paraPedir
          ? 'Elige un negocio, arma tu pedido y recógelo sin hacer fila.'
          : `Descubre todos nuestros negocios y servicios${parador.data ? ` en ${parador.data.name}` : ''}.`}
      </Texto>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space[2],
          minHeight: 48,
          paddingHorizontal: space[3],
          borderRadius: radius.control,
          backgroundColor: colors.surface,
        }}
      >
        <MagnifyingGlass size={20} color={colors.muted} />
        <TextInput
          value={busqueda}
          onChangeText={setBusqueda}
          placeholder="Buscar negocio…"
          placeholderTextColor={colors.muted}
          accessibilityLabel="Buscar negocio"
          returnKeyType="search"
          autoCorrect={false}
          style={{ flex: 1, minHeight: 48, fontFamily: fonts.regular, fontSize: size.md, color: colors.ink }}
        />
      </View>

      {tipos.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -GUTTER }} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: space[2] }}>
          <Chip texto="Todos" activo={tipo === null} onPress={() => setTipo(null)} />
          {tipos.map(([key, nombre]) => (
            <Chip key={key} texto={nombre} activo={tipo === key} onPress={() => setTipo(tipo === key ? null : key)} />
          ))}
        </ScrollView>
      ) : null}
    </View>
  );

  const abrir = (b: BusinessSummary) =>
    paraPedir ? router.push({ pathname: '/negocio/[uuid]/menu', params: { uuid: b.uuid } }) : router.push({ pathname: '/negocio/[uuid]', params: { uuid: b.uuid } });

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Encabezado titulo={paraPedir ? 'Hacer pedido' : 'Directorio'} />

      {parador.cargando ? <Cargando /> : null}

      {parador.error ? (
        <View style={{ flex: 1, paddingHorizontal: GUTTER }}>
          <ErrorCarga error={parador.error} onReintentar={parador.recargar} />
        </View>
      ) : null}

      {parador.data ? (
        <FlatList
          key={`columnas-${columnas}`}
          data={celdas}
          numColumns={columnas}
          keyExtractor={(c) => ('uuid' in c ? c.uuid : c.relleno)}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={cabecera}
          contentContainerStyle={{ paddingHorizontal: GUTTER, paddingBottom: space[8] }}
          columnWrapperStyle={columnas > 1 ? { gap: space[3] } : undefined}
          ItemSeparatorComponent={() => <View style={{ height: paraPedir ? space[2] : space[3] }} />}
          refreshControl={<RefreshControl refreshing={parador.actualizando} onRefresh={parador.recargar} tintColor={colors.primary} colors={[colors.primary]} />}
          renderItem={({ item }) =>
            'uuid' in item ? (
              paraPedir ? (
                <RenglonPedir negocio={item} onPress={() => abrir(item)} />
              ) : (
                <TarjetaNegocio negocio={item} onPress={() => abrir(item)} />
              )
            ) : (
              <View style={{ flex: 1 }} />
            )
          }
          ListEmptyComponent={
            <View style={{ paddingTop: space[8] }}>
              <EstadoVacio
                icono={Storefront}
                titulo={negocios.length === 0 ? (paraPedir ? 'Nadie recibe pedidos todavía' : 'Todavía no hay negocios') : 'Sin resultados'}
                detalle={
                  negocios.length === 0
                    ? paraPedir
                      ? 'En este parador ningún negocio recibe pedidos en la app por ahora. Puedes pedir directo en su mostrador.'
                      : 'Este parador aún no tiene negocios en la app.'
                    : `No encontramos negocios con «${busqueda.trim()}».`
                }
              />
            </View>
          }
        />
      ) : null}
    </SafeAreaView>
  );
}

/** Un renglón de «Hacer pedido»: foto, nombre, si está abierto y su horario de hoy. */
function RenglonPedir({ negocio, onPress }: { negocio: BusinessSummary; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${negocio.name}, ${negocio.type.name}. ${negocio.open_now ? 'Abierto ahora' : 'Cerrado'}, ${negocio.hours_today}. Ver menú`}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space[3],
        padding: space[2],
        borderRadius: radius.card,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: pressed ? colors.surface : colors.bg,
      })}
    >
      <Imagen url={negocio.cover_url} iconoVacio={iconoDeTipo(negocio.type.key)} style={{ width: 64, height: 64, borderRadius: radius.control, opacity: negocio.open_now ? 1 : 0.6 }} />
      <View style={{ flex: 1, gap: 2 }}>
        <Texto variante="cuerpoFuerte" numberOfLines={1}>
          {negocio.name}
        </Texto>
        {negocio.description ? (
          <Texto variante="chico" tono="muted" numberOfLines={1}>
            {negocio.description}
          </Texto>
        ) : null}
        <EstadoAbierto negocio={negocio} compacto />
        <Texto variante="chico" tono="muted" cifra numberOfLines={1} style={{ fontSize: 12 }}>
          {negocio.hours_today}
        </Texto>
      </View>
      <CaretRight size={16} color={colors.muted} />
    </Pressable>
  );
}

function Chip({ texto, activo, onPress }: { texto: string; activo: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: activo }}
      onPress={onPress}
      hitSlop={{ top: 6, bottom: 6 }}
      style={({ pressed }) => ({
        minHeight: 36,
        justifyContent: 'center',
        paddingHorizontal: space[4],
        borderRadius: radius.pill,
        backgroundColor: activo ? colors.primary : colors.surface,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Texto variante="chico" tono={activo ? 'onPrimary' : 'ink'}>
        {texto}
      </Texto>
    </Pressable>
  );
}
