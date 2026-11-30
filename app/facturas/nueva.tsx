/**
 * Pedir factura (captura «ChatBot / Facturación»): el ticket (negocio, folio,
 * total y fecha) o un pedido o estancia de la app (`?pedido=` / `?reservacion=`:
 * el folio y el total salen de ahí), y los datos fiscales: los guardados o
 * escritos aquí (y se guardan para la próxima).
 *
 * La foto del ticket se sube desde el sitio (aquí haría falta un módulo nativo
 * de cámara: un build nuevo). Las reglas las pone el servidor: mismo mes,
 * días máximos, un ticket una vez (docs/03-API.md §8).
 */

import * as Crypto from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { ApiError } from '../../src/api/client';
import { catalogoFacturacion, listarDatosFiscales, pedirFactura } from '../../src/api/facturas';
import { obtenerReservacion } from '../../src/api/hotel';
import { obtenerPedido } from '../../src/api/pedidos';
import type { CamposFiscales, NuevaFactura } from '../../src/api/types';
import { Boton } from '../../src/components/boton';
import { Calendario } from '../../src/components/calendario';
import { Campo } from '../../src/components/campo';
import { Aviso, Cargando } from '../../src/components/estados';
import { Formulario } from '../../src/components/formulario';
import { Check, Receipt } from '../../src/components/iconos';
import { Selector } from '../../src/components/selector';
import { Texto } from '../../src/components/texto';
import { useSesion } from '../../src/cuenta/sesion';
import { diaCorto, diaLargo, hoyEnMexico, sumarDias } from '../../src/lib/fechas';
import { pesos } from '../../src/lib/formato';
import { useCarga } from '../../src/lib/useCarga';
import { useParador } from '../../src/parador/contexto';
import { colors, radius, space } from '../../src/theme';

const VACIOS: CamposFiscales = { rfc: '', legal_name: '', tax_regime: '', zip_code: '', cfdi_use: 'G03', email: '' };

/** «$1,234.50», «350» → centavos; null si no es un monto. */
function centavos(texto: string): number | null {
  const limpio = texto.replace(/[$,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) return null;
  const [e, f = ''] = limpio.split('.');
  return Number(e) * 100 + Number(f.padEnd(2, '0'));
}

export default function PedirFactura() {
  const { pedido: pedidoUuid, reservacion: reservacionUuid } = useLocalSearchParams<{ pedido?: string; reservacion?: string }>();
  const { cuenta } = useSesion();
  const parador = useParador();
  const slug = parador.data?.slug ?? null;

  const catalogo = useCarga(slug ? `facturacion:${slug}` : null, () => catalogoFacturacion(slug ?? ''));
  const perfiles = useCarga(cuenta ? `datos-fiscales:${cuenta.uuid}` : null, listarDatosFiscales);
  const pedido = useCarga(pedidoUuid ? `pedido:${pedidoUuid}` : null, () => obtenerPedido(pedidoUuid ?? ''));
  const reservacion = useCarga(reservacionUuid ? `reservacion:${reservacionUuid}` : null, () => obtenerReservacion(reservacionUuid ?? ''));

  const hoy = hoyEnMexico();
  const [negocio, setNegocio] = useState<string | null>(null);
  const [folio, setFolio] = useState('');
  const [total, setTotal] = useState('');
  const [fecha, setFecha] = useState(hoy);
  const [verCalendario, setVerCalendario] = useState(false);
  const [perfil, setPerfil] = useState<string | null>(null);
  const [nuevos, setNuevos] = useState<CamposFiscales>({ ...VACIOS, email: cuenta?.email ?? '' });
  const [guardar, setGuardar] = useState(true);
  const [nota, setNota] = useState('');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [problema, setProblema] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const ref = useRef(Crypto.randomUUID());

  // Con datos guardados, el más reciente queda elegido.
  useEffect(() => {
    if (perfil === null && perfiles.data && perfiles.data.length > 0) setPerfil(perfiles.data[0].uuid);
  }, [perfiles.data, perfil]);

  const c = catalogo.data;
  const deLaApp = !!(pedidoUuid || reservacionUuid);
  const compra = pedidoUuid ? pedido.data : reservacionUuid ? reservacion.data : null;
  const primerDia = c ? (c.same_month_only ? [hoy.slice(0, 8) + '01', sumarDias(hoy, -c.max_days)].sort()[1] : sumarDias(hoy, -c.max_days)) : hoy;
  const usaNuevos = perfil === null;

  const cambiar = (campo: keyof CamposFiscales, valor: string) => {
    setNuevos((n) => ({ ...n, [campo]: valor }));
    if (errores[campo]) setErrores(({ [campo]: _x, ...resto }) => resto);
  };

  const mandar = async () => {
    setProblema(null);
    setErrores({});
    if (!cuenta) {
      router.push({ pathname: '/cuenta/entrar', params: { motivo: 'factura' } });
      return;
    }

    const cuerpo: NuevaFactura = { client_ref: ref.current, ...(nota.trim() ? { notes: nota.trim() } : {}) };
    if (pedidoUuid) cuerpo.order = pedidoUuid;
    else if (reservacionUuid) cuerpo.reservation = reservacionUuid;
    else {
      const monto = centavos(total);
      const locales: Record<string, string> = {};
      if (!negocio) locales.business = 'Elige dónde compraste.';
      if (!folio.trim()) locales.ticket_folio = 'Escribe el folio de tu ticket.';
      if (monto === null || monto < 1) locales.ticket_amount_cents = 'Escribe el total, por ejemplo 350.50.';
      if (Object.keys(locales).length) {
        setErrores(locales);
        return;
      }
      Object.assign(cuerpo, { business: negocio, ticket_folio: folio.trim(), ticket_amount_cents: monto, ticket_date: fecha });
    }
    if (usaNuevos) Object.assign(cuerpo, nuevos, { save_profile: guardar });
    else cuerpo.tax_profile = perfil ?? undefined;

    setEnviando(true);
    try {
      const f = await pedirFactura(cuerpo);
      router.replace({ pathname: '/facturas/[uuid]', params: { uuid: f.uuid, nueva: '1' } });
    } catch (e) {
      const err = e instanceof ApiError ? e : new ApiError(0, 'app_error', 'Algo salió mal. Inténtalo de nuevo.');
      if (!err.isNetwork) ref.current = Crypto.randomUUID();
      if (err.code === 'validation_failed') {
        setErrores(err.fields ?? {});
        // Lo que no tiene un campo en pantalla (p. ej. un dato fiscal guardado que ya no vale) va en el aviso.
        const visibles = ['business', 'ticket_folio', 'ticket_amount_cents', 'ticket_date', ...(usaNuevos ? ['rfc', 'legal_name', 'tax_regime', 'zip_code', 'cfdi_use', 'email'] : [])];
        const sueltos = Object.entries(err.fields ?? {}).filter(([k]) => !visibles.includes(k)).map(([, v]) => v);
        setProblema(sueltos.length ? sueltos.join(' ') : 'Revisa los datos marcados.');
      } else {
        setProblema(err.isNetwork ? 'No pudimos conectar con el servidor. Revisa tu señal e inténtalo de nuevo: si sí había llegado, no se repite.' : err.message);
      }
    } finally {
      setEnviando(false);
    }
  };

  const pie = (
    <View style={{ gap: space[3] }}>
      {problema ? <Aviso tono="error" titulo="Tu solicitud no se mandó" texto={problema} /> : null}
      <Boton titulo={!cuenta ? 'Entrar para pedir factura' : enviando ? 'Mandando…' : 'Pedir factura'} icono={Receipt} cargando={enviando} desactivado={c !== null && !c.enabled} onPress={() => void mandar()} />
    </View>
  );

  if (!c && catalogo.cargando) {
    return (
      <Formulario titulo="Pedir factura">
        <Cargando />
      </Formulario>
    );
  }

  return (
    <Formulario titulo="Pedir factura" pie={pie}>
      {c && !c.enabled ? <Aviso texto="Por ahora las facturas se piden directo en el negocio donde compraste." /> : null}

      <View style={{ gap: space[4] }}>
        <Texto variante="subtitulo" accessibilityRole="header">
          {deLaApp ? 'Lo que se factura' : 'Tu ticket'}
        </Texto>

        {deLaApp ? (
          compra ? (
            <View style={{ padding: space[4], borderRadius: radius.card, backgroundColor: colors.surface, gap: 2 }}>
              <Texto variante="cuerpoFuerte">{`${pedidoUuid ? 'Pedido' : 'Estancia'} ${compra.folio}`}</Texto>
              <Texto variante="chico" tono="muted">
                {'business' in compra ? compra.business.name : compra.hotel.name} · {pesos(compra.total_cents)}
              </Texto>
            </View>
          ) : (
            <Cargando />
          )
        ) : (
          <>
            <Selector
              etiqueta="Negocio"
              vacio="Elige dónde compraste"
              opciones={(c?.businesses ?? []).map((b) => ({ valor: b.uuid, texto: b.name }))}
              valor={negocio}
              onCambio={(v) => {
                setNegocio(v);
                setErrores(({ business: _b, ...r }) => r);
              }}
              error={errores.business}
            />
            <Campo etiqueta="Folio del ticket" value={folio} onChangeText={(t) => setFolio(t.slice(0, 40))} error={errores.ticket_folio} autoCapitalize="characters" autoCorrect={false} placeholder="Viene impreso en tu ticket" />
            <Campo etiqueta="Total del ticket" value={total} onChangeText={(t) => setTotal(t.replace(/[^\d.,$]/g, '').slice(0, 14))} error={errores.ticket_amount_cents} keyboardType="decimal-pad" placeholder="350.50" />
            <View style={{ gap: space[2] }}>
              <Texto variante="chico">Fecha del ticket</Texto>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Fecha del ticket: ${diaLargo(fecha)}. Cambiar`}
                onPress={() => setVerCalendario((v) => !v)}
                style={{ minHeight: 52, justifyContent: 'center', paddingHorizontal: space[4], borderRadius: radius.control, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: errores.ticket_date ? colors.danger : 'transparent' }}
              >
                <Texto>{fecha === hoy ? `Hoy, ${diaCorto(fecha)}` : diaCorto(fecha)}</Texto>
              </Pressable>
              {verCalendario ? (
                <Calendario
                  unDia
                  desde={primerDia}
                  diasAdelante={0}
                  llegada={fecha}
                  salida={null}
                  onCambio={(d) => {
                    if (d) setFecha(d);
                    setVerCalendario(false);
                  }}
                />
              ) : null}
              {errores.ticket_date ? <Texto variante="chico" tono="danger">{errores.ticket_date}</Texto> : null}
              {c ? (
                <Texto variante="chico" tono="muted">
                  {c.same_month_only ? 'Solo se facturan compras de este mes.' : `Hasta ${c.max_days} días después de tu compra.`} La gasolinera factura con su propio sistema.
                </Texto>
              ) : null}
            </View>
          </>
        )}
      </View>

      <View style={{ gap: space[4] }}>
        <Texto variante="subtitulo" accessibilityRole="header">
          Tus datos fiscales
        </Texto>

        {(perfiles.data ?? []).length > 0 ? (
          <View accessibilityRole="radiogroup" style={{ gap: space[2] }}>
            {(perfiles.data ?? []).map((p) => (
              <OpcionPerfil key={p.uuid} titulo={p.legal_name} detalle={`${p.rfc} · ${p.cfdi_use} ${p.cfdi_use_name}`} activa={perfil === p.uuid} onPress={() => setPerfil(p.uuid)} />
            ))}
            <OpcionPerfil titulo="Usar otros datos" detalle="Escríbelos aquí" activa={usaNuevos} onPress={() => setPerfil(null)} />
          </View>
        ) : null}

        {usaNuevos ? (
          <View style={{ gap: space[4] }}>
            <Campo etiqueta="RFC" value={nuevos.rfc} onChangeText={(t) => cambiar('rfc', t.toUpperCase().replace(/[^A-ZÑ&0-9]/g, '').slice(0, 13))} error={errores.rfc} autoCapitalize="characters" autoCorrect={false} />
            <Campo etiqueta="Nombre o razón social" value={nuevos.legal_name} onChangeText={(t) => cambiar('legal_name', t.slice(0, 254))} error={errores.legal_name} autoCapitalize="characters" ayuda="Como en tu constancia de situación fiscal, sin «S.A. de C.V.»." />
            <Selector
              etiqueta="Régimen fiscal"
              vacio="Elige tu régimen"
              opciones={(c?.tax_regimes ?? []).map((r) => ({ valor: r.code, texto: `${r.code} · ${r.name}` }))}
              valor={nuevos.tax_regime || null}
              onCambio={(v) => cambiar('tax_regime', v)}
              error={errores.tax_regime}
            />
            <Campo etiqueta="Código postal fiscal" value={nuevos.zip_code} onChangeText={(t) => cambiar('zip_code', t.replace(/\D/g, '').slice(0, 5))} error={errores.zip_code} keyboardType="number-pad" />
            <Selector
              etiqueta="Uso del CFDI"
              opciones={(c?.cfdi_uses ?? []).map((u) => ({ valor: u.code, texto: `${u.code} · ${u.name}` }))}
              valor={nuevos.cfdi_use}
              onCambio={(v) => cambiar('cfdi_use', v)}
              error={errores.cfdi_use}
            />
            <Campo etiqueta="Correo para recibirla" value={nuevos.email} onChangeText={(t) => cambiar('email', t.trim())} error={errores.email} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
            {cuenta ? <OpcionPerfil titulo="Guardar estos datos" detalle="Para la próxima factura" activa={guardar} casilla onPress={() => setGuardar((g) => !g)} /> : null}
          </View>
        ) : null}
      </View>

      <Campo etiqueta="Algo que debamos saber (opcional)" value={nota} onChangeText={(t) => setNota(t.slice(0, 500))} multiline placeholder="Por ejemplo: facturar solo la comida" />

      {!deLaApp ? (
        <Texto variante="chico" tono="muted">
          ¿Tienes la foto del ticket? Súbela pidiendo tu factura en el sitio del parador: ayuda a que salga más rápido.
        </Texto>
      ) : null}
    </Formulario>
  );
}

function OpcionPerfil({ titulo, detalle, activa, onPress, casilla }: { titulo: string; detalle: string; activa: boolean; onPress: () => void; casilla?: boolean }) {
  return (
    <Pressable
      accessibilityRole={casilla ? 'checkbox' : 'radio'}
      accessibilityState={{ checked: activa }}
      accessibilityLabel={`${titulo}. ${detalle}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space[3],
        padding: space[3],
        borderRadius: radius.card,
        borderWidth: activa && !casilla ? 2 : 1,
        borderColor: activa && !casilla ? colors.primary : colors.border,
        backgroundColor: pressed ? colors.surface : colors.bg,
      })}
    >
      <View style={{ flex: 1 }}>
        <Texto variante="cuerpoFuerte">{titulo}</Texto>
        <Texto variante="chico" tono="muted">
          {detalle}
        </Texto>
      </View>
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: casilla ? 6 : 11,
          borderWidth: 2,
          borderColor: activa ? colors.primary : colors.border,
          backgroundColor: casilla && activa ? colors.primary : colors.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {activa ? casilla ? <Check size={14} weight="bold" color={colors.onPrimary} /> : <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary }} /> : null}
      </View>
    </Pressable>
  );
}
