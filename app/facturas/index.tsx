/**
 * Mis facturas (captura «Perfil / Más»): las solicitudes, las abiertas
 * primero, y «Pedir factura». También los datos fiscales guardados.
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { listarFacturas } from '../../src/api/facturas';
import { Boton } from '../../src/components/boton';
import { Encabezado } from '../../src/components/encabezado';
import { Cargando, ErrorCarga } from '../../src/components/estados';
import { COLOR_FACTURA } from '../../src/components/factura';
import { Fila } from '../../src/components/fila';
import { CaretRight, IdentificationCard, Receipt, SignIn } from '../../src/components/iconos';
import { EstadoVacio } from '../../src/components/pantalla';
import { Texto } from '../../src/components/texto';
import { useSesion } from '../../src/cuenta/sesion';
import { diaCorto } from '../../src/lib/fechas';
import { pesos } from '../../src/lib/formato';
import { useCarga } from '../../src/lib/useCarga';
import { colors, GUTTER, radius, space } from '../../src/theme';

export default function MisFacturas() {
  const { cuenta, cargando: cargandoSesion } = useSesion();
  const lista = useCarga(cuenta ? `facturas:${cuenta.uuid}` : null, () => listarFacturas(0, 50));
  const { recargar } = lista;

  useFocusEffect(
    useCallback(() => {
      recargar();
    }, [recargar]),
  );

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Encabezado titulo="Mis facturas" />
      {!cuenta ? (
        <View style={{ flex: 1, paddingHorizontal: GUTTER, justifyContent: 'center', gap: space[4] }}>
          {cargandoSesion ? (
            <Cargando />
          ) : (
            <>
              <EstadoVacio icono={Receipt} titulo="Tus facturas" detalle="Entra a tu cuenta para pedir la factura de tus compras y bajarla aquí." />
              <Boton titulo="Entrar o crear cuenta" icono={SignIn} variante="borde" onPress={() => router.push({ pathname: '/cuenta/entrar', params: { motivo: 'factura' } })} />
            </>
          )}
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: space[2], paddingBottom: space[8], gap: space[4], flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={lista.actualizando} onRefresh={recargar} tintColor={colors.primary} colors={[colors.primary]} />}
        >
          <Boton titulo="Pedir factura" icono={Receipt} onPress={() => router.push('/facturas/nueva')} />
          <Fila icono={IdentificationCard} titulo="Mis datos fiscales" detalle="RFC y razón social guardados" onPress={() => router.push('/datos-fiscales')} />

          {lista.cargando && !lista.data ? <Cargando texto="Cargando tus facturas…" /> : null}
          {lista.error && !lista.data ? <ErrorCarga error={lista.error} onReintentar={recargar} /> : null}
          {lista.data && lista.data.length === 0 ? (
            <View style={{ paddingTop: space[4] }}>
              <EstadoVacio icono={Receipt} titulo="Todavía no pides facturas" detalle="Con el folio de tu ticket, o desde un pedido entregado, te la mandamos a tu correo." />
            </View>
          ) : null}

          {(lista.data ?? []).map((f) => (
            <Pressable
              key={f.uuid}
              accessibilityRole="button"
              accessibilityLabel={`Factura ${f.folio}, ${f.business.name}, ${pesos(f.ticket_amount_cents)}. ${f.status_label}`}
              onPress={() => router.push({ pathname: '/facturas/[uuid]', params: { uuid: f.uuid } })}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, backgroundColor: pressed ? colors.surface : colors.bg })}
            >
              <View style={{ flex: 1, gap: 4 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[2] }}>
                  <Texto variante="cuerpoFuerte" numberOfLines={1} style={{ flex: 1 }}>
                    {f.business.name}
                  </Texto>
                  <Texto variante="cuerpoFuerte" cifra>
                    {pesos(f.ticket_amount_cents)}
                  </Texto>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[1], alignSelf: 'flex-start', paddingHorizontal: space[2], paddingVertical: 2, borderRadius: radius.pill, borderWidth: 1, borderColor: COLOR_FACTURA[f.status] }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: COLOR_FACTURA[f.status] }} />
                  <Texto variante="chico" style={{ color: COLOR_FACTURA[f.status], fontSize: 12 }}>
                    {f.status_label}
                  </Texto>
                </View>
                <Texto variante="chico" tono="muted" cifra numberOfLines={1}>
                  {`${f.folio} · ${diaCorto(f.ticket_date)} · ${f.rfc}`}
                </Texto>
              </View>
              <CaretRight size={16} color={colors.muted} />
            </Pressable>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
