/**
 * Perfil / Mi cuenta (captura «Perfil / Más»): la cuenta (mis datos, mis
 * pedidos, mis reservaciones, confirmar el correo, cerrar sesión y borrar la cuenta), el parador
 * elegido y cambiarlo, ubicación y contacto, galería y las redes de `/config`.
 *
 * Sin sesión: un botón para entrar o crear cuenta; lo demás se ve igual.
 * «Borrar mi cuenta» lo exigen las tiendas (`DELETE /me`), igual que poder
 * leer el aviso de privacidad y los términos desde la app (fase 7).
 * Notificaciones dice cuántos avisos no ha leído.
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { listarAvisos } from '../../src/api/avisos';
import type { ApiError } from '../../src/api/client';
import { Boton } from '../../src/components/boton';
import { Aviso } from '../../src/components/estados';
import { Fila } from '../../src/components/fila';
import {
  Bed,
  Bell,
  ChatCircleDots,
  Envelope,
  FacebookLogo,
  FileText,
  Images,
  InstagramLogo,
  MapPin,
  Phone,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  SignIn,
  SignOut,
  Swap,
  TiktokLogo,
  Trash,
  User,
  WhatsappLogo,
} from '../../src/components/iconos';
import type { Icon } from '../../src/components/iconos';
import { Imagen } from '../../src/components/imagen';
import { Texto } from '../../src/components/texto';
import { useSesion } from '../../src/cuenta/sesion';
import { abrir } from '../../src/lib/abrir';
import { useBarraClara } from '../../src/lib/barraClara';
import { confirmar } from '../../src/lib/confirmar';
import { useCarga } from '../../src/lib/useCarga';
import { enlaceTelefono, enlaceWhatsApp, telefono } from '../../src/lib/formato';
import { useConfig, useParador } from '../../src/parador/contexto';
import { colors, GUTTER, radius, space } from '../../src/theme';

export default function Perfil() {
  const parador = useParador();
  const config = useConfig();
  const sesion = useSesion();
  const cuenta = sesion.cuenta;
  const p = parador.data;
  const c = config.data;
  const [saliendo, setSaliendo] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [borrada, setBorrada] = useState(false);
  useBarraClara();

  // Cuántos avisos sin leer, al volver a esta pestaña.
  const avisos = useCarga(cuenta ? `avisos:${cuenta.uuid}` : null, listarAvisos);
  const recargarAvisos = avisos.recargar;
  useFocusEffect(
    useCallback(() => {
      if (cuenta) recargarAvisos();
    }, [cuenta, recargarAvisos]),
  );
  const sinLeer = avisos.data?.unread ?? 0;

  const redes: { icono: Icon; titulo: string; url: string }[] = [];
  if (c?.facebook) redes.push({ icono: FacebookLogo, titulo: 'Facebook', url: c.facebook });
  if (c?.instagram) redes.push({ icono: InstagramLogo, titulo: 'Instagram', url: c.instagram });
  if (c?.tiktok) redes.push({ icono: TiktokLogo, titulo: 'TikTok', url: c.tiktok });

  const whatsapp = c?.whatsapp ?? null;
  const tel = c?.phone ?? null;

  const cerrarSesion = async () => {
    if (!(await confirmar('¿Cerrar sesión?', 'Tu carrito se queda en este teléfono. Para pedir, vuelves a entrar.', 'Cerrar sesión'))) return;
    setSaliendo(true);
    await sesion.cerrar();
    setSaliendo(false);
  };

  const borrarCuenta = async () => {
    setError(null);
    const si = await confirmar(
      '¿Borrar tu cuenta?',
      'Se borran tu nombre, tu correo y tu teléfono, y se cierra tu sesión en todos tus teléfonos. Los pedidos que hiciste se quedan en los negocios, sin tu nombre. Esto no se puede deshacer.',
      'Borrar mi cuenta',
      true,
    );
    if (!si) return;

    setBorrando(true);

    try {
      await sesion.borrar();
      setBorrada(true);
    } catch (e) {
      setError(`No pudimos borrar tu cuenta. ${(e as ApiError).message}`);
    } finally {
      setBorrando(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.primary }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[4], paddingHorizontal: GUTTER, paddingTop: space[4], paddingBottom: space[6] }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.onPrimary, alignItems: 'center', justifyContent: 'center' }}>
            <User size={34} weight="fill" color={colors.primary} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Texto variante="titulo" tono="onPrimary" accessibilityRole="header" numberOfLines={2}>
              {cuenta ? cuenta.full_name : 'Mi cuenta'}
            </Texto>
            <Texto variante="chico" tono="onPrimary" numberOfLines={1}>
              {cuenta ? cuenta.email : sesion.cargando ? 'Cargando…' : 'Entra para pedir y seguir tus pedidos.'}
            </Texto>
          </View>
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: space[6], paddingBottom: space[8], gap: space[6] }}>
        {borrada && !cuenta ? <Aviso titulo="Borramos tu cuenta" texto="Quitamos tu nombre, tu correo y tu teléfono, y cerramos tu sesión. Gracias por usar la app." /> : null}

        {!cuenta && !sesion.cargando ? (
          sesion.sinConexion ? (
            <Aviso texto="No pudimos revisar tu cuenta: sin conexión. Tu sesión sigue guardada.">
              <Boton titulo="Reintentar" variante="borde" onPress={() => void sesion.recargar().catch(() => undefined)} />
            </Aviso>
          ) : (
            <Boton titulo="Entrar o crear cuenta" icono={SignIn} onPress={() => router.push('/cuenta/entrar')} />
          )
        ) : null}

        {cuenta && !cuenta.email_verified ? (
          <Aviso titulo="Confirma tu correo" texto={`Te mandamos un código a ${cuenta.email}. Por ahí recuperas tu contraseña si la olvidas.`}>
            <Boton titulo="Confirmar mi correo" icono={Envelope} variante="borde" onPress={() => router.push('/cuenta/verificar')} />
          </Aviso>
        ) : null}

        {cuenta ? (
          <View style={{ gap: space[2] }}>
            <Fila icono={User} titulo="Mis datos" detalle={[cuenta.full_name, cuenta.phone ? telefono(cuenta.phone) : null].filter(Boolean).join(' · ')} onPress={() => router.push('/cuenta/datos')} />
            <Fila icono={ShoppingBag} titulo="Mis pedidos" onPress={() => router.navigate('/pedidos')} />
            <Fila icono={Bed} titulo="Mis reservaciones" detalle="Hotel" onPress={() => router.push('/reservaciones')} />
            <Fila icono={Receipt} titulo="Mis facturas" detalle="Pedir y bajar tus facturas" onPress={() => router.push('/facturas')} />
            <Fila
              icono={Bell}
              titulo="Notificaciones"
              detalle={sinLeer > 0 ? (sinLeer === 1 ? '1 aviso sin leer' : `${sinLeer} avisos sin leer`) : 'Tus avisos y si quieres promociones'}
              onPress={() => router.push('/avisos')}
            />
          </View>
        ) : null}

        <View style={{ gap: space[3] }}>
          <Texto variante="etiqueta" tono="muted">
            Tu parador
          </Texto>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[3], borderRadius: radius.card, backgroundColor: colors.surface }}>
            <Imagen url={p?.cover_url} style={{ width: 72, height: 72, borderRadius: radius.control }} />
            <View style={{ flex: 1, gap: 2 }}>
              <Texto variante="cuerpoFuerte">{p ? `Parador ${p.name}` : parador.error ? 'No pudimos cargar el parador' : 'Cargando…'}</Texto>
              {p ? (
                <Texto variante="chico" tono="muted">
                  {[p.city, p.state].filter(Boolean).join(', ')}
                </Texto>
              ) : null}
            </View>
          </View>
          <Boton titulo="Cambiar parador" icono={Swap} variante="borde" onPress={() => router.push('/elegir-parador')} />
        </View>

        <View style={{ gap: space[2] }}>
          <Fila icono={MapPin} titulo="Ubicación y contacto" detalle={p?.address ?? undefined} onPress={() => router.push('/ubicacion')} />
          <Fila icono={Images} titulo="Galería" detalle="Fotos del parador y sus negocios" onPress={() => router.push('/galeria')} />
          <Fila icono={ChatCircleDots} titulo="Ayuda" detalle="Asistente: horarios, facturas, preguntas frecuentes" onPress={() => router.push('/asistente')} />
        </View>

        {redes.length > 0 || whatsapp || tel ? (
          <View style={{ gap: space[2] }}>
            <Texto variante="etiqueta" tono="muted" style={{ marginBottom: space[1] }}>
              Contacto y redes
            </Texto>
            {whatsapp ? (
              <Fila icono={WhatsappLogo} titulo="WhatsApp" detalle={telefono(whatsapp.replace(/^52/, ''))} onPress={() => void abrir(enlaceWhatsApp(whatsapp), 'WhatsApp')} />
            ) : null}
            {tel ? <Fila icono={Phone} titulo="Llamar" detalle={telefono(tel)} onPress={() => void abrir(enlaceTelefono(tel), 'el teléfono')} /> : null}
            {redes.map((r) => (
              <Fila key={r.titulo} icono={r.icono} titulo={r.titulo} onPress={() => void abrir(r.url, r.titulo)} />
            ))}
          </View>
        ) : null}

        <View style={{ gap: space[2] }}>
          <Texto variante="etiqueta" tono="muted" style={{ marginBottom: space[1] }}>
            Legal
          </Texto>
          <Fila icono={ShieldCheck} titulo="Aviso de privacidad" detalle="Qué datos usamos y para qué" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacidad' } })} />
          <Fila icono={FileText} titulo="Términos y condiciones" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terminos' } })} />
        </View>

        {cuenta ? (
          <View style={{ gap: space[2], paddingTop: space[2] }}>
            {error ? <Aviso tono="error" texto={error} /> : null}
            <Boton titulo="Cerrar sesión" icono={SignOut} variante="texto" cargando={saliendo} onPress={() => void cerrarSesion()} />
            <Boton titulo="Borrar mi cuenta" icono={Trash} variante="texto" peligro cargando={borrando} onPress={() => void borrarCuenta()} />
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
