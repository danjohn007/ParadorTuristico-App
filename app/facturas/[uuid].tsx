/**
 * Una solicitud de factura (`GET /facturas/{uuid}`): cómo va, lo que se
 * factura, los datos fiscales y, ya emitida, el PDF y el XML (enlaces
 * firmados que se abren en el navegador). Rechazada, dice por qué y deja
 * pedirla otra vez.
 */

import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { obtenerFactura } from '../../src/api/facturas';
import type { Factura } from '../../src/api/types';
import { Boton } from '../../src/components/boton';
import { Encabezado } from '../../src/components/encabezado';
import { COLOR_FACTURA } from '../../src/components/factura';
import { Aviso, Cargando, ErrorCarga } from '../../src/components/estados';
import { CheckCircle, Receipt, XCircle } from '../../src/components/iconos';
import { Texto } from '../../src/components/texto';
import { useSesion } from '../../src/cuenta/sesion';
import { abrir } from '../../src/lib/abrir';
import { diaLargo } from '../../src/lib/fechas';
import { fechaHora, pesos } from '../../src/lib/formato';
import { useCarga } from '../../src/lib/useCarga';
import { colors, GUTTER, radius, space } from '../../src/theme';

export default function PantallaFactura() {
  const { uuid, nueva } = useLocalSearchParams<{ uuid: string; nueva?: string }>();
  const { cuenta, cargando: cargandoSesion } = useSesion();
  const factura = useCarga(uuid && cuenta ? `factura:${uuid}` : null, () => obtenerFactura(uuid));
  const { recargar } = factura;

  useFocusEffect(
    useCallback(() => {
      recargar();
    }, [recargar]),
  );

  const f = factura.data;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Encabezado titulo={f ? `Factura ${f.folio}` : 'Tu factura'} />
      {!cuenta && !cargandoSesion ? (
        <View style={{ flex: 1, paddingHorizontal: GUTTER, justifyContent: 'center', gap: space[4] }}>
          <Aviso texto="Entra a tu cuenta para ver esta factura." />
          <Boton titulo="Entrar" onPress={() => router.push('/cuenta/entrar')} />
        </View>
      ) : null}
      {factura.cargando && !f ? <Cargando /> : null}
      {factura.error && !f ? (
        <View style={{ flex: 1, paddingHorizontal: GUTTER }}>
          <ErrorCarga error={factura.error} onReintentar={factura.recargar} />
        </View>
      ) : null}
      {f ? <Detalle factura={f} nueva={nueva === '1'} recargar={factura.recargar} actualizando={factura.actualizando} /> : null}
    </SafeAreaView>
  );
}

function Detalle({ factura: f, nueva, recargar, actualizando }: { factura: Factura; nueva: boolean; recargar: () => void; actualizando: boolean }) {
  const origen = f.source === 'order' ? `Pedido ${f.ticket_folio}` : f.source === 'reservation' ? `Estancia ${f.ticket_folio}` : `Ticket ${f.ticket_folio}`;

  return (
    <ScrollView
      contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: space[2], paddingBottom: space[8], gap: space[6] }}
      refreshControl={<RefreshControl refreshing={actualizando} onRefresh={recargar} tintColor={colors.primary} colors={[colors.primary]} />}
    >
      {nueva && f.status === 'received' ? (
        <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center', padding: space[4], borderRadius: radius.card, backgroundColor: colors.surface }}>
          <CheckCircle size={28} weight="fill" color={colors.success} />
          <View style={{ flex: 1 }}>
            <Texto variante="cuerpoFuerte">¡Solicitud enviada!</Texto>
            <Texto variante="chico" tono="muted">{`Te llega a ${f.email} y aquí la ves cuando esté lista.`}</Texto>
          </View>
        </View>
      ) : null}

      <View style={{ gap: space[2] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: COLOR_FACTURA[f.status] }} />
          <Texto variante="subtitulo" style={{ color: COLOR_FACTURA[f.status] }}>
            {f.status_label}
          </Texto>
        </View>
        <Texto tono="muted">
          {f.status === 'issued'
            ? 'Tu factura está lista. También te llegó por correo.'
            : f.status === 'rejected'
              ? 'No se pudo hacer tu factura.'
              : 'La estamos haciendo. Te avisamos cuando esté lista.'}
        </Texto>
      </View>

      {f.status === 'rejected' && f.reject_reason ? (
        <View style={{ flexDirection: 'row', gap: space[3], padding: space[4], borderRadius: radius.card, borderWidth: 1.5, borderColor: colors.danger }}>
          <XCircle size={24} color={colors.danger} />
          <View style={{ flex: 1, gap: space[2] }}>
            <Texto variante="chico">{f.reject_reason}</Texto>
            <Boton titulo="Pedirla otra vez" variante="borde" onPress={() => router.replace('/facturas/nueva')} />
          </View>
        </View>
      ) : null}

      {f.status === 'issued' ? (
        <View style={{ gap: space[2] }}>
          {f.pdf_url ? <Boton titulo="Ver el PDF" icono={Receipt} onPress={() => void abrir(f.pdf_url as string, 'la factura')} /> : null}
          {f.xml_url ? <Boton titulo="Bajar el XML" variante="borde" onPress={() => void abrir(f.xml_url as string, 'el XML')} /> : null}
          {f.cfdi_uuid ? (
            <Texto variante="chico" tono="muted" cifra>
              {`Folio fiscal: ${f.cfdi_uuid}`}
            </Texto>
          ) : null}
        </View>
      ) : null}

      <Bloque titulo="Lo que se factura" filas={[
        ['Negocio', f.business.name],
        ['Folio', origen],
        ['Fecha', diaLargo(f.ticket_date)],
        ['Total', pesos(f.ticket_amount_cents)],
      ]} />

      <Bloque titulo="Datos fiscales" filas={[
        ['RFC', f.rfc],
        ['A nombre de', f.legal_name],
        ['Código postal', f.zip_code],
        ['Uso del CFDI', `${f.cfdi_use} · ${f.cfdi_use_name}`],
        ['Correo', f.email],
      ]} />

      <Texto variante="chico" tono="muted" cifra>
        {`Solicitud ${f.folio} · ${fechaHora(f.created_at)}`}
      </Texto>
    </ScrollView>
  );
}

function Bloque({ titulo, filas }: { titulo: string; filas: [string, string][] }) {
  return (
    <View style={{ gap: space[2] }}>
      <Texto variante="subtitulo" accessibilityRole="header">
        {titulo}
      </Texto>
      {filas.map(([k, v], i) => (
        <View key={k} style={{ flexDirection: 'row', gap: space[3], paddingVertical: space[2], borderTopWidth: i === 0 ? 0 : 1, borderTopColor: colors.border }}>
          <Texto tono="muted" style={{ width: 110 }}>
            {k}
          </Texto>
          <Texto style={{ flex: 1 }}>{v}</Texto>
        </View>
      ))}
    </View>
  );
}
