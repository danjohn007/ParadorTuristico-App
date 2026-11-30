/**
 * Mis datos fiscales: los RFC guardados para pedir factura más rápido. Se
 * agregan al pedir una factura («Guardar estos datos»); aquí se ven y se
 * borran.
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { ApiError } from '../src/api/client';
import { borrarDatosFiscales, listarDatosFiscales } from '../src/api/facturas';
import { Boton } from '../src/components/boton';
import { Encabezado } from '../src/components/encabezado';
import { Aviso, Cargando, ErrorCarga } from '../src/components/estados';
import { IdentificationCard, Trash } from '../src/components/iconos';
import { EstadoVacio } from '../src/components/pantalla';
import { Texto } from '../src/components/texto';
import { useSesion } from '../src/cuenta/sesion';
import { confirmar } from '../src/lib/confirmar';
import { useCarga } from '../src/lib/useCarga';
import { colors, GUTTER, radius, space } from '../src/theme';

export default function DatosFiscalesPantalla() {
  const { cuenta } = useSesion();
  const lista = useCarga(cuenta ? `datos-fiscales:${cuenta.uuid}` : null, listarDatosFiscales);
  const { recargar } = lista;
  const [error, setError] = useState<string | null>(null);
  const [borrando, setBorrando] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      recargar();
    }, [recargar]),
  );

  const borrar = async (uuid: string, rfc: string) => {
    if (!(await confirmar('¿Borrar estos datos?', `Se borra ${rfc} de tus datos guardados. Tus facturas pedidas no cambian.`, 'Borrar', true))) return;
    setBorrando(uuid);
    setError(null);
    try {
      await borrarDatosFiscales(uuid);
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setBorrando(null);
      recargar();
    }
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Encabezado titulo="Mis datos fiscales" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: space[2], paddingBottom: space[8], gap: space[4], flexGrow: 1 }}>
        {lista.cargando && !lista.data ? <Cargando /> : null}
        {lista.error && !lista.data ? <ErrorCarga error={lista.error} onReintentar={recargar} /> : null}
        {error ? <Aviso tono="error" texto={error} /> : null}
        {lista.data && lista.data.length === 0 ? (
          <View style={{ gap: space[4], paddingTop: space[4] }}>
            <EstadoVacio icono={IdentificationCard} titulo="Sin datos guardados" detalle="Al pedir una factura, marca «Guardar estos datos» y la próxima vez ya no los escribes." />
            <Boton titulo="Pedir factura" onPress={() => router.push('/facturas/nueva')} />
          </View>
        ) : null}
        {(lista.data ?? []).map((d) => (
          <View key={d.uuid} style={{ gap: space[1], padding: space[4], borderRadius: radius.card, borderWidth: 1, borderColor: colors.border }}>
            <Texto variante="cuerpoFuerte">{d.legal_name}</Texto>
            <Texto cifra>{d.rfc}</Texto>
            <Texto variante="chico" tono="muted">{`${d.tax_regime} · ${d.tax_regime_name}`}</Texto>
            <Texto variante="chico" tono="muted">{`CP ${d.zip_code} · ${d.cfdi_use} ${d.cfdi_use_name} · ${d.email}`}</Texto>
            <Boton titulo="Borrar" icono={Trash} variante="texto" peligro cargando={borrando === d.uuid} onPress={() => void borrar(d.uuid, d.rfc)} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
