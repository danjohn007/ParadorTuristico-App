/**
 * Mapa y ubicación (captura 04): dirección, horario del parador, «Cómo llegar»,
 * «Llamar», WhatsApp y compartir.
 *
 * Sin mapa dibujado: react-native-maps pide llave de Google en Android. En su
 * lugar va la foto del parador, y «Cómo llegar» abre Google Maps (`maps_url`),
 * que en el teléfono ya da la ruta desde donde estás.
 *
 * Teléfono y WhatsApp: los del parador; si no tiene, los generales de `/config`.
 */

import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { ConfigGeneral, ParadorDetalle } from '../src/api/types';
import { Boton } from '../src/components/boton';
import { Seccion } from '../src/components/catalogo';
import { Encabezado } from '../src/components/encabezado';
import { Cargando, ErrorCarga } from '../src/components/estados';
import { Clock, Envelope, MapPin, NavigationArrow, Phone, ShareNetwork, WhatsappLogo } from '../src/components/iconos';
import type { Icon } from '../src/components/iconos';
import { Imagen } from '../src/components/imagen';
import { Texto } from '../src/components/texto';
import { abrir, compartir } from '../src/lib/abrir';
import { enlaceTelefono, enlaceWhatsApp, telefono } from '../src/lib/formato';
import { useConfig, useParador } from '../src/parador/contexto';
import { colors, GUTTER, radius, space } from '../src/theme';

export default function Ubicacion() {
  const parador = useParador();
  const config = useConfig();

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Encabezado titulo="Mapa y ubicación" />

      {parador.cargando ? <Cargando /> : null}

      {parador.error ? (
        <View style={{ flex: 1, paddingHorizontal: GUTTER }}>
          <ErrorCarga error={parador.error} onReintentar={parador.recargar} />
        </View>
      ) : null}

      {parador.data ? <Contenido parador={parador.data} config={config.data} /> : null}
    </SafeAreaView>
  );
}

function Contenido({ parador, config }: { parador: ParadorDetalle; config: ConfigGeneral | null }) {
  const tel = parador.phone ?? config?.phone ?? null;
  const whatsapp = parador.whatsapp ?? config?.whatsapp ?? null;
  const correo = parador.email ?? config?.email ?? null;
  const lugar = [parador.city, parador.state].filter(Boolean).join(', ');
  const direccion = parador.address ?? (lugar || null);

  const comoLlegar = () => void abrir(parador.maps_url, 'Google Maps');

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: space[2], paddingBottom: space[8], gap: space[6] }}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Abrir la ubicación del Parador ${parador.name} en Google Maps`}
        onPress={comoLlegar}
        style={({ pressed }) => ({ height: 190, borderRadius: radius.card, overflow: 'hidden', opacity: pressed ? 0.9 : 1 })}
      >
        <Imagen url={parador.cover_url} style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.velo }]} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space[1] }}>
          <MapPin size={40} weight="fill" color={colors.primaryAdorno} />
          <Texto variante="cuerpoFuerte" tono="onPrimary" centro>
            Parador {parador.name}
          </Texto>
          <Texto variante="chico" tono="onPrimary" centro>
            Toca para abrir en Google Maps
          </Texto>
        </View>
      </Pressable>

      <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'flex-start' }}>
        <MapPin size={24} weight="fill" color={colors.primary} />
        <Texto style={{ flex: 1 }}>{direccion ?? `Parador ${parador.name}`}</Texto>
      </View>

      <View style={{ gap: space[3] }}>
        <View style={{ flexDirection: 'row', gap: space[3] }}>
          <Boton titulo="Cómo llegar" icono={NavigationArrow} onPress={comoLlegar} style={{ flex: 1 }} />
          {tel ? (
            <Boton titulo="Llamar" icono={Phone} variante="borde" onPress={() => void abrir(enlaceTelefono(tel), 'el teléfono')} style={{ flex: 1 }} />
          ) : null}
        </View>
        {whatsapp ? (
          <Boton
            titulo="WhatsApp"
            icono={WhatsappLogo}
            variante="borde"
            onPress={() => void abrir(enlaceWhatsApp(whatsapp, `Hola, tengo una pregunta sobre el Parador ${parador.name}.`), 'WhatsApp')}
          />
        ) : null}
        <Boton
          titulo="Compartir ubicación"
          icono={ShareNetwork}
          variante="texto"
          onPress={() => void compartir(`Parador Turístico San Pedro, ${parador.name}${direccion ? `: ${direccion}` : ''}`, parador.maps_url)}
        />
      </View>

      {parador.hours_text ? (
        <Seccion titulo="Horarios">
          <Renglon icono={Clock} texto={parador.hours_text} />
        </Seccion>
      ) : null}

      {tel || correo ? (
        <Seccion titulo="Contacto">
          <View style={{ gap: space[3] }}>
            {tel ? <Renglon icono={Phone} texto={telefono(tel)} onPress={() => void abrir(enlaceTelefono(tel), 'el teléfono')} /> : null}
            {correo ? <Renglon icono={Envelope} texto={correo} onPress={() => void abrir(`mailto:${correo}`, 'el correo')} /> : null}
          </View>
        </Seccion>
      ) : null}
    </ScrollView>
  );
}

function Renglon({ icono: IconoRenglon, texto, onPress }: { icono: Icon; texto: string; onPress?: () => void }) {
  const contenido = (
    <>
      <IconoRenglon size={20} color={colors.muted} />
      <Texto tono={onPress ? 'primary' : 'muted'} cifra style={{ flex: 1 }}>
        {texto}
      </Texto>
    </>
  );

  if (!onPress) {
    return <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>{contenido}</View>;
  }

  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 44 }}>
      {contenido}
    </Pressable>
  );
}
