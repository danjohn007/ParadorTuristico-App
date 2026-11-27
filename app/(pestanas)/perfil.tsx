/**
 * Perfil (captura «Perfil / Más»). La cuenta del cliente llega en la fase 2;
 * por ahora: el parador elegido y cambiarlo, ubicación y contacto, galería y
 * las redes de `/config`.
 */

import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Boton } from '../../src/components/boton';
import { Fila } from '../../src/components/fila';
import { FacebookLogo, Images, InstagramLogo, MapPin, Phone, Swap, TiktokLogo, User, WhatsappLogo } from '../../src/components/iconos';
import type { Icon } from '../../src/components/iconos';
import { Imagen } from '../../src/components/imagen';
import { Texto } from '../../src/components/texto';
import { abrir } from '../../src/lib/abrir';
import { useBarraClara } from '../../src/lib/barraClara';
import { enlaceTelefono, enlaceWhatsApp, telefono } from '../../src/lib/formato';
import { useConfig, useParador } from '../../src/parador/contexto';
import { colors, GUTTER, radius, space } from '../../src/theme';

export default function Perfil() {
  const parador = useParador();
  const config = useConfig();
  const p = parador.data;
  const c = config.data;
  useBarraClara();

  const redes: { icono: Icon; titulo: string; url: string }[] = [];
  if (c?.facebook) redes.push({ icono: FacebookLogo, titulo: 'Facebook', url: c.facebook });
  if (c?.instagram) redes.push({ icono: InstagramLogo, titulo: 'Instagram', url: c.instagram });
  if (c?.tiktok) redes.push({ icono: TiktokLogo, titulo: 'TikTok', url: c.tiktok });

  const whatsapp = c?.whatsapp ?? null;
  const tel = c?.phone ?? null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.primary }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[4], paddingHorizontal: GUTTER, paddingTop: space[4], paddingBottom: space[6] }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.onPrimary, alignItems: 'center', justifyContent: 'center' }}>
            <User size={34} weight="fill" color={colors.primary} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Texto variante="titulo" tono="onPrimary" accessibilityRole="header">
              Mi cuenta
            </Texto>
            <Texto variante="chico" tono="onPrimary">
              Crear tu cuenta, tus pedidos y tus reservaciones llegan en la fase 2.
            </Texto>
          </View>
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: space[6], paddingBottom: space[8], gap: space[6] }}>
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
      </ScrollView>
    </View>
  );
}
