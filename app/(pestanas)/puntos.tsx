/**
 * Mis puntos (captura «Programa de lealtad»): el saldo, el nivel con su barra,
 * el código de cliente para sumar puntos en caja, los canjes listos para usar,
 * el catálogo de beneficios con «Canjear» y el historial.
 *
 * El saldo y el nivel los calcula el servidor (`GET /puntos`): la app no
 * suma nada. Sin cuenta se ve el catálogo y cómo se ganan los puntos.
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { ApiError } from '../../src/api/client';
import { cancelarCanje, canjear, listarBeneficios, listarCanjes, obtenerPuntos } from '../../src/api/puntos';
import type { Beneficio, Canje, MisPuntos } from '../../src/api/types';
import { Boton } from '../../src/components/boton';
import { Aviso, Cargando, ErrorCarga } from '../../src/components/estados';
import { Gift, Medal, SignIn, Ticket } from '../../src/components/iconos';
import { Imagen } from '../../src/components/imagen';
import { Texto } from '../../src/components/texto';
import { useSesion } from '../../src/cuenta/sesion';
import { confirmar } from '../../src/lib/confirmar';
import { fechaHora, pesos } from '../../src/lib/formato';
import { useCarga } from '../../src/lib/useCarga';
import { useConfig, useParador } from '../../src/parador/contexto';
import { colors, fonts, GUTTER, radius, size, space } from '../../src/theme';

/** «1,250». Sin `Intl`: no todos los Android traen los datos de idioma. */
const miles = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export default function Puntos() {
  const { cuenta, cargando: cargandoSesion } = useSesion();
  const parador = useParador();
  const config = useConfig();
  const slug = parador.data?.slug ?? null;

  const puntos = useCarga(cuenta ? `puntos:${cuenta.uuid}` : null, obtenerPuntos);
  const canjes = useCarga(cuenta ? `canjes:${cuenta.uuid}` : null, listarCanjes);
  const beneficios = useCarga(slug ? `beneficios:${slug}` : null, () => listarBeneficios(slug ?? ''));
  const [mensaje, setMensaje] = useState<{ tono: 'info' | 'error'; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);

  const recargarPuntos = puntos.recargar;
  const recargarCanjes = canjes.recargar;
  const recargarBeneficios = beneficios.recargar;
  const recargarTodo = useCallback(() => {
    recargarPuntos();
    recargarCanjes();
    recargarBeneficios();
  }, [recargarPuntos, recargarCanjes, recargarBeneficios]);

  useFocusEffect(
    useCallback(() => {
      recargarPuntos();
      recargarCanjes();
    }, [recargarPuntos, recargarCanjes]),
  );

  const p = puntos.data;
  const lealtad = config.data?.loyalty;
  const listos = (canjes.data ?? []).filter((c) => c.status === 'issued');

  const pedirCanje = async (b: Beneficio) => {
    setMensaje(null);
    const donde = b.business ? ` en ${b.business.name}` : ' en el negocio';
    const si = await confirmar(`¿Canjear «${b.name}»?`, `Se descuentan ${miles(b.cost_points)} puntos. Te damos un código para enseñarlo${donde}.`, 'Canjear');
    if (!si) return;

    setOcupado(b.uuid);
    try {
      const c = await canjear(b.uuid);
      setMensaje({ tono: 'info', texto: `Listo: tu código es ${c.code}. Enséñalo${donde}.` });
    } catch (e) {
      setMensaje({ tono: 'error', texto: (e as ApiError).message });
    } finally {
      setOcupado(null);
      recargarTodo();
    }
  };

  const deshacer = async (c: Canje) => {
    if (!(await confirmar('¿Cancelar este canje?', `Te regresamos ${miles(c.cost_points)} puntos.`, 'Sí, cancelar', true))) return;
    setOcupado(c.uuid);
    try {
      await cancelarCanje(c.uuid);
    } catch (e) {
      setMensaje({ tono: 'error', texto: (e as ApiError).message });
    } finally {
      setOcupado(null);
      recargarTodo();
    }
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: space[4], paddingBottom: space[2] }}>
        <Texto variante="h1" accessibilityRole="header">
          Mis puntos
        </Texto>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: GUTTER, paddingBottom: space[8], gap: space[6], flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={puntos.actualizando || beneficios.actualizando} onRefresh={recargarTodo} tintColor={colors.primary} colors={[colors.primary]} />}
      >
        {lealtad && !lealtad.enabled ? <Aviso texto="El programa de puntos está en pausa. Los puntos que tienes se quedan." /> : null}

        {!cuenta && !cargandoSesion ? (
          <View style={{ gap: space[4], padding: space[4], borderRadius: radius.card, backgroundColor: colors.ink }}>
            <Medal size={36} color={colors.primaryAdorno} weight="fill" />
            <Texto variante="titulo" tono="onPrimary">
              Junta puntos en cada parada
            </Texto>
            <Texto variante="chico" tono="onPrimary">
              {lealtad
                ? `Ganas 1 punto por cada ${pesos(lealtad.cents_per_point)} en pedidos, noches de hotel y compras en caja. Cámbialos por beneficios o úsalos para pagar.`
                : 'Gana puntos con tus pedidos, noches de hotel y compras, y cámbialos por beneficios.'}
            </Texto>
            <Boton titulo="Entrar o crear cuenta" icono={SignIn} onPress={() => router.push('/cuenta/entrar')} />
          </View>
        ) : null}

        {cuenta && puntos.cargando && !p ? <Cargando texto="Cargando tus puntos…" /> : null}
        {cuenta && puntos.error && !p ? <ErrorCarga error={puntos.error} onReintentar={puntos.recargar} /> : null}

        {p ? <Tarjeta puntos={p} /> : null}

        {mensaje ? <Aviso tono={mensaje.tono} texto={mensaje.texto} /> : null}

        {listos.length > 0 ? (
          <View style={{ gap: space[3] }}>
            <Texto variante="subtitulo" accessibilityRole="header">
              Listos para usar
            </Texto>
            {listos.map((c) => (
              <View key={c.uuid} style={{ gap: space[2], padding: space[4], borderRadius: radius.card, borderWidth: 1.5, borderColor: colors.primary }}>
                <Texto variante="cuerpoFuerte">{c.name}</Texto>
                <Texto variante="chico" tono="muted">
                  {`Enséñalo${c.business ? ` en ${c.business.name}` : ' en el negocio'}:`}
                </Texto>
                <Texto cifra accessibilityLabel={`Código ${c.code.split('').join(' ')}`} style={{ fontFamily: fonts.bold, fontSize: size.h1, lineHeight: size.h1 * 1.25, letterSpacing: 2 }}>
                  {c.code}
                </Texto>
                <Boton titulo="Ya no lo quiero" variante="texto" cargando={ocupado === c.uuid} onPress={() => void deshacer(c)} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
              </View>
            ))}
          </View>
        ) : null}

        <View style={{ gap: space[3] }}>
          <Texto variante="subtitulo" accessibilityRole="header">
            Beneficios
          </Texto>
          {beneficios.cargando && !beneficios.data ? <Cargando /> : null}
          {beneficios.error && !beneficios.data ? <ErrorCarga error={beneficios.error} onReintentar={beneficios.recargar} /> : null}
          {beneficios.data && beneficios.data.length === 0 ? <Aviso texto="Todavía no hay beneficios en este parador." /> : null}
          {(beneficios.data ?? []).map((b) => (
            <TarjetaBeneficio
              key={b.uuid}
              beneficio={b}
              saldo={p?.balance ?? null}
              cargando={ocupado === b.uuid}
              onCanjear={cuenta && (lealtad?.enabled ?? true) ? () => void pedirCanje(b) : undefined}
            />
          ))}
        </View>

        {p && p.history.length > 0 ? (
          <View style={{ gap: space[2] }}>
            <Texto variante="subtitulo" accessibilityRole="header">
              Historial
            </Texto>
            {p.history.map((m, i) => (
              <View key={`${m.created_at}-${i}`} style={{ flexDirection: 'row', gap: space[3], paddingVertical: space[2], borderTopWidth: i === 0 ? 0 : 1, borderTopColor: colors.border }}>
                <View style={{ flex: 1 }}>
                  <Texto>{m.label}</Texto>
                  <Texto variante="chico" tono="muted" cifra>
                    {fechaHora(m.created_at)}
                  </Texto>
                </View>
                <Texto variante="cuerpoFuerte" cifra tono={m.points > 0 ? 'success' : 'ink'}>
                  {`${m.points > 0 ? '+' : '−'}${miles(Math.abs(m.points))}`}
                </Texto>
              </View>
            ))}
          </View>
        ) : null}

        {p ? (
          <Texto variante="chico" tono="muted">
            {`Ganas 1 punto por cada ${pesos(p.cents_per_point)} en pedidos entregados, noches de hotel y compras en caja con tu código. Al pagar un pedido, cada punto vale ${pesos(p.point_value_cents)} (hasta el ${p.max_discount_percent} % del pedido). Tu nivel sube con los puntos que ganas: canjear no lo baja.`}
          </Texto>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

/** El saldo, el nivel con su barra y el código de cliente. */
function Tarjeta({ puntos: p }: { puntos: MisPuntos }) {
  const avance = Math.round(Math.max(0, Math.min(1, p.progress)) * 100);

  return (
    <View style={{ gap: space[4] }}>
      <View style={{ alignItems: 'center', gap: space[1], paddingVertical: space[6], paddingHorizontal: space[4], borderRadius: radius.card, backgroundColor: colors.ink }}>
        <Texto variante="etiqueta" tono="onPrimary">
          Tienes
        </Texto>
        <Texto tono="onPrimary" cifra style={{ fontFamily: fonts.bold, fontSize: size.h1 * 1.7, lineHeight: size.h1 * 2 }}>
          {miles(p.balance)}
        </Texto>
        <Texto variante="cuerpoFuerte" tono="onPrimary">
          puntos
        </Texto>
        <Texto variante="chico" tono="onPrimary">
          {`Valen ${pesos(p.balance * p.point_value_cents)} al pagar un pedido`}
        </Texto>
      </View>

      <View style={{ gap: space[2], padding: space[4], borderRadius: radius.card, backgroundColor: colors.surface }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
          <Medal size={22} color={colors.primary} weight="fill" />
          <Texto variante="chico" tono="muted">
            Nivel actual
          </Texto>
        </View>
        <Texto variante="subtitulo">{p.level?.name ?? 'Cliente'}</Texto>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Avance al siguiente nivel"
          accessibilityValue={{ min: 0, max: 100, now: avance }}
          style={{ height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' }}
        >
          <View style={{ width: `${avance}%`, height: 8, backgroundColor: colors.primary }} />
        </View>
        <Texto variante="chico" tono="muted" cifra>
          {p.next_level && p.to_next_level !== null ? `Te faltan ${miles(p.to_next_level)} puntos para «${p.next_level.name}»` : 'Estás en el nivel más alto'}
        </Texto>
        {p.level && p.level.perks.length > 0 ? (
          <View style={{ gap: 2, paddingTop: space[1] }}>
            {p.level.perks.map((x) => (
              <Texto key={x} variante="chico">
                {`• ${x}`}
              </Texto>
            ))}
          </View>
        ) : null}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderRadius: radius.card, borderWidth: 1, borderColor: colors.border }}>
        <Ticket size={28} color={colors.primary} />
        <View style={{ flex: 1, gap: 2 }}>
          <Texto variante="chico" tono="muted">
            Tu código de cliente
          </Texto>
          <Texto cifra accessibilityLabel={`Tu código de cliente: ${p.member_code.split('').join(' ')}`} style={{ fontFamily: fonts.bold, fontSize: size.xl, lineHeight: size.xl * 1.3, letterSpacing: 2 }}>
            {p.member_code}
          </Texto>
          <Texto variante="chico" tono="muted">
            Díselo en caja (gasolinera, tiendas) para sumar los puntos de tu compra.
          </Texto>
        </View>
      </View>
    </View>
  );
}

function TarjetaBeneficio({ beneficio: b, saldo, cargando, onCanjear }: { beneficio: Beneficio; saldo: number | null; cargando: boolean; onCanjear?: () => void }) {
  const falta = saldo !== null ? b.cost_points - saldo : null;

  return (
    <View style={{ flexDirection: 'row', gap: space[3], padding: space[3], borderRadius: radius.card, borderWidth: 1, borderColor: colors.border }}>
      <Imagen url={b.photo_url} iconoVacio={Gift} descripcion={b.name} style={{ width: 72, height: 72, borderRadius: radius.control }} />
      <View style={{ flex: 1, gap: 4 }}>
        <Texto variante="cuerpoFuerte">{b.name}</Texto>
        {b.description ? (
          <Texto variante="chico" tono="muted" numberOfLines={2}>
            {b.description}
          </Texto>
        ) : null}
        <Texto variante="chico" tono="primary" cifra>
          {`${miles(b.cost_points)} puntos${b.business ? ` · ${b.business.name}` : ''}`}
        </Texto>
        {!b.available ? (
          <Texto variante="chico" tono="muted">
            Agotado por ahora
          </Texto>
        ) : onCanjear && falta !== null && falta > 0 ? (
          <Texto variante="chico" tono="muted" cifra>
            {`Te faltan ${miles(falta)} puntos`}
          </Texto>
        ) : onCanjear ? (
          <Boton titulo="Canjear" variante="borde" cargando={cargando} onPress={onCanjear} style={{ alignSelf: 'flex-start', minHeight: 40, marginTop: space[1] }} />
        ) : null}
      </View>
    </View>
  );
}
