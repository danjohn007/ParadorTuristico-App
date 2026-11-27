/**
 * Directorio (captura «Directorio de negocios»): buscador, filtro por tipo y
 * la cuadrícula de negocios del parador elegido. Tocar uno abre su ficha.
 *
 * Los tipos del filtro salen de los negocios que llegaron, en el orden del
 * panel: si el panel agrega un tipo nuevo, aparece solo.
 */

import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { BusinessSummary } from '../src/api/types';
import { Encabezado } from '../src/components/encabezado';
import { Cargando, ErrorCarga } from '../src/components/estados';
import { MagnifyingGlass, Storefront } from '../src/components/iconos';
import { TarjetaNegocio } from '../src/components/negocio';
import { EstadoVacio } from '../src/components/pantalla';
import { Texto } from '../src/components/texto';
import { normalizar } from '../src/lib/formato';
import { useParador } from '../src/parador/contexto';
import { colors, fonts, GUTTER, radius, size, space } from '../src/theme';

const COLUMNAS = 3;

type Celda = BusinessSummary | { relleno: string };

export default function Directorio() {
  const parador = useParador();
  const [busqueda, setBusqueda] = useState('');
  const [tipo, setTipo] = useState<string | null>(null);

  const negocios = parador.data?.businesses ?? [];

  const tipos = useMemo(() => {
    const vistos = new Map<string, string>();
    for (const b of negocios) if (!vistos.has(b.type.key)) vistos.set(b.type.key, b.type.name);
    return [...vistos.entries()];
  }, [negocios]);

  const celdas = useMemo<Celda[]>(() => {
    const q = normalizar(busqueda);
    const lista = negocios.filter(
      (b) => (!tipo || b.type.key === tipo) && (!q || normalizar(`${b.name} ${b.type.name} ${b.description ?? ''}`).includes(q)),
    );
    // Relleno para que el último renglón no estire sus tarjetas.
    const faltan = (COLUMNAS - (lista.length % COLUMNAS)) % COLUMNAS;
    return [...lista, ...Array.from({ length: faltan }, (_, i) => ({ relleno: `relleno-${i}` }))];
  }, [negocios, busqueda, tipo]);

  const cabecera = (
    <View style={{ gap: space[4], paddingBottom: space[4] }}>
      <Texto tono="muted">Descubre todos nuestros negocios y servicios{parador.data ? ` en ${parador.data.name}` : ''}.</Texto>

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

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Encabezado titulo="Directorio" />

      {parador.cargando ? <Cargando /> : null}

      {parador.error ? (
        <View style={{ flex: 1, paddingHorizontal: GUTTER }}>
          <ErrorCarga error={parador.error} onReintentar={parador.recargar} />
        </View>
      ) : null}

      {parador.data ? (
        <FlatList
          data={celdas}
          numColumns={COLUMNAS}
          keyExtractor={(c) => ('uuid' in c ? c.uuid : c.relleno)}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={cabecera}
          contentContainerStyle={{ paddingHorizontal: GUTTER, paddingBottom: space[8] }}
          columnWrapperStyle={{ gap: space[3] }}
          ItemSeparatorComponent={() => <View style={{ height: space[3] }} />}
          refreshControl={<RefreshControl refreshing={parador.actualizando} onRefresh={parador.recargar} tintColor={colors.primary} colors={[colors.primary]} />}
          renderItem={({ item }) =>
            'uuid' in item ? (
              <TarjetaNegocio negocio={item} onPress={() => router.push({ pathname: '/negocio/[uuid]', params: { uuid: item.uuid } })} />
            ) : (
              <View style={{ flex: 1 }} />
            )
          }
          ListEmptyComponent={
            <View style={{ paddingTop: space[8] }}>
              <EstadoVacio
                icono={Storefront}
                titulo={negocios.length === 0 ? 'Todavía no hay negocios' : 'Sin resultados'}
                detalle={negocios.length === 0 ? 'Este parador aún no tiene negocios en la app.' : `No encontramos negocios con «${busqueda.trim()}».`}
              />
            </View>
          }
        />
      ) : null}
    </SafeAreaView>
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
