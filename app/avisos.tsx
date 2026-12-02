/**
 * Notificaciones (Perfil → Notificaciones, captura «Mi cuenta»): los avisos que
 * llegaron por push, que también se quedan aquí aunque el teléfono no tenga
 * permiso, y si quiere recibir promociones (fase 7).
 *
 * Las promociones nacen apagadas: Apple pide que el cliente lo acepte él
 * (guía 4.5.4). Los avisos de sus pedidos, reservaciones y facturas llegan
 * siempre. Al abrir la pantalla, lo que se ve queda como leído.
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { listarAvisos, marcarLeidos } from '../src/api/avisos';
import type { ApiError } from '../src/api/client';
import { editarCuenta } from '../src/api/cuenta';
import { Boton } from '../src/components/boton';
import { Encabezado } from '../src/components/encabezado';
import { Aviso, Cargando, ErrorCarga } from '../src/components/estados';
import { Bell, CaretRight, SignIn } from '../src/components/iconos';
import { EstadoVacio } from '../src/components/pantalla';
import { Texto } from '../src/components/texto';
import { abrirAviso, registrarAvisos } from '../src/cuenta/push';
import { useSesion } from '../src/cuenta/sesion';
import { diaCorto, hoyEnMexico } from '../src/lib/fechas';
import { useCarga } from '../src/lib/useCarga';
import { colors, GUTTER, radius, space } from '../src/theme';

/** «hace 5 min», «hace 3 h», «ayer» o «28 nov», en hora de México. */
function cuando(iso: string, ahora = Date.now()): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '';
  const min = Math.max(0, Math.round((ahora - t) / 60000));
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  if (min < 12 * 60) return `hace ${Math.round(min / 60)} h`;

  const dia = new Date(t - 6 * 3600 * 1000).toISOString().slice(0, 10);
  const hoy = hoyEnMexico();
  if (dia === hoy) return 'hoy';

  return diaCorto(dia);
}

export default function Avisos() {
  const { cuenta, cargando: cargandoSesion, setCuenta } = useSesion();
  const lista = useCarga(cuenta ? `avisos:${cuenta.uuid}` : null, listarAvisos);
  const { recargar } = lista;
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      recargar();
    }, [recargar]),
  );

  // Lo que se ve queda leído (hasta el más nuevo de la lista). Los puntos de
  // «sin leer» se quedan en pantalla hasta salir, para que se vea qué era nuevo.
  const masNuevo = lista.data?.items[0]?.id;
  const sinLeer = lista.data?.unread ?? 0;
  useEffect(() => {
    if (masNuevo !== undefined && sinLeer > 0) {
      marcarLeidos(masNuevo).catch(() => undefined);
    }
  }, [masNuevo, sinLeer]);

  const cambiarPromos = async (valor: boolean) => {
    setError(null);
    setGuardando(true);
    try {
      const r = await editarCuenta({ promo_push: valor });
      setCuenta(r.account);
      // Quien pide promociones quiere avisos: si el teléfono todavía no dio permiso, se pide ahora.
      if (valor) void registrarAvisos();
    } catch (e) {
      setError(`No pudimos guardar el cambio. ${(e as ApiError).message}`);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Encabezado titulo="Notificaciones" />
      {!cuenta ? (
        <View style={{ flex: 1, paddingHorizontal: GUTTER, justifyContent: 'center', gap: space[4] }}>
          {cargandoSesion ? (
            <Cargando />
          ) : (
            <>
              <EstadoVacio icono={Bell} titulo="Tus avisos" detalle="Entra a tu cuenta para ver los avisos de tus pedidos, reservaciones y facturas." />
              <Boton titulo="Entrar o crear cuenta" icono={SignIn} variante="borde" onPress={() => router.push('/cuenta/entrar')} />
            </>
          )}
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: space[2], paddingBottom: space[8], gap: space[4], flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={lista.actualizando} onRefresh={recargar} tintColor={colors.primary} colors={[colors.primary]} />}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderRadius: radius.card, backgroundColor: colors.surface }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Texto variante="cuerpoFuerte" nativeID="promos-titulo">
                Promociones
              </Texto>
              <Texto variante="chico" tono="muted">
                Avisos de las promociones de tu parador, de vez en cuando. Los de tus pedidos, reservaciones y facturas te llegan siempre.
              </Texto>
            </View>
            <Switch
              value={cuenta.promo_push ?? false}
              onValueChange={(v) => void cambiarPromos(v)}
              disabled={guardando}
              accessibilityLabel="Recibir promociones"
              accessibilityLabelledBy="promos-titulo"
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor={colors.onPrimary}
              ios_backgroundColor={colors.border}
            />
          </View>
          {error ? <Aviso tono="error" texto={error} /> : null}

          {lista.cargando && !lista.data ? <Cargando texto="Cargando tus avisos…" /> : null}
          {lista.error && !lista.data ? <ErrorCarga error={lista.error} onReintentar={recargar} /> : null}
          {lista.data && lista.data.items.length === 0 ? (
            <View style={{ paddingTop: space[4] }}>
              <EstadoVacio icono={Bell} titulo="Sin avisos por ahora" detalle="Aquí quedan los avisos de tus pedidos, tus reservaciones y tus facturas." />
            </View>
          ) : null}

          {(lista.data?.items ?? []).map((a) => (
            <Pressable
              key={a.id}
              accessibilityRole="button"
              accessibilityLabel={`${a.read ? '' : 'Nuevo. '}${a.title}. ${a.body}. ${cuando(a.created_at)}`}
              onPress={() => abrirAviso(a.data)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: space[3],
                padding: space[4],
                borderRadius: radius.card,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: pressed ? colors.surface : colors.bg,
              })}
            >
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: a.read ? 'transparent' : colors.primary }} />
              <View style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[2] }}>
                  <Texto variante="cuerpoFuerte" numberOfLines={2} style={{ flex: 1 }}>
                    {a.title}
                  </Texto>
                  <Texto variante="chico" tono="muted">
                    {cuando(a.created_at)}
                  </Texto>
                </View>
                <Texto variante="chico" tono="muted" numberOfLines={3}>
                  {a.body}
                </Texto>
              </View>
              <CaretRight size={16} color={colors.muted} />
            </Pressable>
          ))}

          {lista.data && lista.data.items.length > 0 ? (
            <Texto variante="chico" tono="muted" centro>
              ¿No te llegan al teléfono? Revisa que la app tenga permiso de notificaciones en los ajustes.
            </Texto>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
