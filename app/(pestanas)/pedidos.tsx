/**
 * Pedidos: el carrito pendiente, «Hacer un pedido» y mis pedidos
 * (`GET /pedidos`), los abiertos arriba como los manda el servidor.
 *
 * Sin cuenta se puede armar el carrito; para ver pedidos hay que entrar. La
 * lista se vuelve a pedir cada vez que se abre la pestaña y, mientras hay uno
 * en curso, cada 15 segundos.
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '../../src/api/client';
import { listarPedidos } from '../../src/api/pedidos';
import type { OrderSummary } from '../../src/api/types';
import { useCarrito } from '../../src/carrito/contexto';
import { Boton } from '../../src/components/boton';
import { Aviso, Cargando, ErrorCarga } from '../../src/components/estados';
import { CaretRight, Receipt, ShoppingCart, SignIn, Storefront } from '../../src/components/iconos';
import { EstadoVacio } from '../../src/components/pantalla';
import { ABIERTOS, TarjetaPedido } from '../../src/components/pedido';
import { Texto } from '../../src/components/texto';
import { useSesion } from '../../src/cuenta/sesion';
import { pesos, productos } from '../../src/lib/formato';
import { colors, GUTTER, radius, space } from '../../src/theme';

const POR_PAGINA = 30;

/** Con un pedido en curso, la lista se vuelve a pedir cada tanto para ver el cambio de estado. */
const CADA = 15_000;

export default function Pedidos() {
  const { cuenta, cargando: cargandoSesion, sinConexion, recargar: recargarSesion } = useSesion();
  const carrito = useCarrito();

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: space[4], paddingBottom: space[2] }}>
        <Texto variante="h1" accessibilityRole="header">
          Pedidos
        </Texto>
      </View>

      {cuenta ? (
        <MisPedidos cuentaUuid={cuenta.uuid} />
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingBottom: space[8], gap: space[6] }}>
          <Arriba />
          {cargandoSesion ? <Cargando /> : null}
          {sinConexion ? (
            <ErrorCarga error={new ApiError(0, 'network_error', '')} onReintentar={() => void recargarSesion().catch(() => undefined)} />
          ) : null}
          {!cargandoSesion && !sinConexion ? (
            <View style={{ gap: space[4], paddingTop: space[4] }}>
              <EstadoVacio
                icono={Receipt}
                titulo="Tus pedidos"
                detalle={
                  carrito.carrito
                    ? 'Para mandar tu carrito y seguir tus pedidos, entra a tu cuenta o crea una.'
                    : 'Pide en los negocios del parador y recoge sin hacer fila. Para seguir tus pedidos, entra a tu cuenta.'
                }
              />
              <Boton titulo="Entrar o crear cuenta" icono={SignIn} variante="borde" onPress={() => router.push('/cuenta/entrar')} />
            </View>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

/** El carrito pendiente (si hay) y el acceso a hacer un pedido. */
function Arriba() {
  const carrito = useCarrito();
  const c = carrito.carrito;

  return (
    <View style={{ gap: space[3] }}>
      {c ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Tu carrito en ${c.negocio.nombre}: ${productos(carrito.piezas)}, ${pesos(carrito.total_cents)}. Ver carrito`}
          onPress={() => router.push('/carrito')}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: space[3],
            padding: space[4],
            borderRadius: radius.card,
            backgroundColor: colors.primary,
            opacity: pressed ? 0.9 : 1,
          })}
        >
          <ShoppingCart size={28} color={colors.onPrimary} />
          <View style={{ flex: 1 }}>
            <Texto variante="cuerpoFuerte" tono="onPrimary">
              Tu carrito · {c.negocio.nombre}
            </Texto>
            <Texto variante="chico" tono="onPrimary" cifra>
              {productos(carrito.piezas)} · {pesos(carrito.total_cents)}
            </Texto>
          </View>
          <CaretRight size={18} weight="bold" color={colors.onPrimary} />
        </Pressable>
      ) : null}
      <Boton titulo="Hacer un pedido" icono={Storefront} variante={c ? 'borde' : 'principal'} onPress={() => router.push({ pathname: '/directorio', params: { pedidos: '1' } })} />
    </View>
  );
}

function MisPedidos({ cuentaUuid }: { cuentaUuid: string }) {
  const [pedidos, setPedidos] = useState<OrderSummary[] | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [cargando, setCargando] = useState(false);
  const [hayMas, setHayMas] = useState(false);
  const [masError, setMasError] = useState<string | null>(null);
  const [cargandoMas, setCargandoMas] = useState(false);
  const vuelta = useRef(0);

  // Otra cuenta, otra lista.
  useEffect(() => {
    setPedidos(null);
  }, [cuentaUuid]);

  const cargar = useCallback(async () => {
    const mia = ++vuelta.current;
    setCargando(true);
    setError(null);

    try {
      const r = await listarPedidos(0, POR_PAGINA);
      if (mia !== vuelta.current) return;
      setPedidos(r);
      setHayMas(r.length === POR_PAGINA);
    } catch (e) {
      if (mia !== vuelta.current) return;
      setError(e instanceof ApiError ? e : new ApiError(0, 'app_error', 'Algo salió mal.'));
    } finally {
      if (mia === vuelta.current) setCargando(false);
    }
  }, []);

  const hayAbiertos = (pedidos ?? []).some((p) => ABIERTOS.includes(p.status));

  useFocusEffect(
    useCallback(() => {
      void cargar();
      if (!hayAbiertos) return undefined;
      const reloj = setInterval(() => void cargar(), CADA);
      return () => clearInterval(reloj);
    }, [cargar, hayAbiertos]),
  );

  const masAntiguos = async () => {
    if (!pedidos) return;
    setCargandoMas(true);
    setMasError(null);

    try {
      const r = await listarPedidos(pedidos.length, POR_PAGINA);
      const vistos = new Set(pedidos.map((p) => p.uuid));
      setPedidos([...pedidos, ...r.filter((p) => !vistos.has(p.uuid))]);
      setHayMas(r.length === POR_PAGINA);
    } catch (e) {
      setMasError((e as ApiError).message);
    } finally {
      setCargandoMas(false);
    }
  };

  const abiertos = (pedidos ?? []).filter((p) => ABIERTOS.includes(p.status));
  const anteriores = (pedidos ?? []).filter((p) => !ABIERTOS.includes(p.status));
  const abrir = (p: OrderSummary) => router.push({ pathname: '/pedido/[uuid]', params: { uuid: p.uuid } });

  return (
    <ScrollView
      contentContainerStyle={{ paddingHorizontal: GUTTER, paddingBottom: space[8], gap: space[6], flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={cargando && pedidos !== null} onRefresh={() => void cargar()} tintColor={colors.primary} colors={[colors.primary]} />}
    >
      <Arriba />

      {pedidos === null && cargando ? <Cargando texto="Cargando tus pedidos…" /> : null}
      {pedidos === null && error ? <ErrorCarga error={error} onReintentar={() => void cargar()} /> : null}
      {pedidos !== null && error ? <Aviso tono="error" texto={`No pudimos actualizar la lista. ${error.message}`} /> : null}

      {pedidos && pedidos.length === 0 ? (
        <View style={{ paddingTop: space[4] }}>
          <EstadoVacio icono={Receipt} titulo="Todavía no tienes pedidos" detalle="Elige un negocio abierto, arma tu pedido y recógelo sin hacer fila." />
        </View>
      ) : null}

      {abiertos.length > 0 ? (
        <View style={{ gap: space[3] }}>
          <Texto variante="subtitulo" accessibilityRole="header">
            En curso
          </Texto>
          {abiertos.map((p) => (
            <TarjetaPedido key={p.uuid} pedido={p} onPress={() => abrir(p)} />
          ))}
        </View>
      ) : null}

      {anteriores.length > 0 ? (
        <View style={{ gap: space[3] }}>
          <Texto variante="subtitulo" accessibilityRole="header">
            Anteriores
          </Texto>
          {anteriores.map((p) => (
            <TarjetaPedido key={p.uuid} pedido={p} onPress={() => abrir(p)} />
          ))}
        </View>
      ) : null}

      {masError ? <Aviso tono="error" texto={masError} /> : null}
      {hayMas ? <Boton titulo="Ver pedidos más antiguos" variante="texto" cargando={cargandoMas} onPress={() => void masAntiguos()} /> : null}
    </ScrollView>
  );
}
