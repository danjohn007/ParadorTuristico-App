/**
 * Ficha de negocio (captura «Restaurante»): portada grande con el logotipo
 * encima, nombre, descripción, horario de hoy y ubicación, «Ver menú»,
 * platillos destacados, horario de la semana y fotos.
 *
 * Sin productos (la gasolinera, una tienda sin catálogo) no hay botón de menú
 * ni platillos destacados. El favorito de la captura llega con las cuentas
 * (fase 2): sin cuenta no hay dónde guardarlo. Si el negocio recibe pedidos y
 * está abierto, el botón dice «Ver menú y pedir».
 */

import { router } from 'expo-router';
import { Image, RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Negocio } from '../api/types';
import { Boton } from '../components/boton';
import { Dato, HorarioSemana, Seccion, TarjetaProducto, TiraFotos } from '../components/catalogo';
import { BotonAtras } from '../components/encabezado';
import { Clock, ForkKnife, MapPin, Phone } from '../components/iconos';
import { Imagen } from '../components/imagen';
import { EstadoAbierto, iconoDeTipo } from '../components/negocio';
import { Texto } from '../components/texto';
import { abrir } from '../lib/abrir';
import { useBarraClara } from '../lib/barraClara';
import { urlImagen } from '../config/server';
import { enlaceTelefono, normalizar, telefono } from '../lib/formato';
import { colors, GUTTER, radius, space } from '../theme';

const EMBLEMA = require('../../assets/emblema.png');

const LOGO = 84;

export function FichaNegocio({ negocio, recargar, actualizando }: { negocio: Negocio; recargar: () => void; actualizando: boolean }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  useBarraClara();
  const tieneMenu = negocio.menu.some((c) => c.products.length > 0);
  const anchoProducto = Math.min(200, Math.round((width - GUTTER * 2 - space[3]) / 2));
  const altoPortada = 240 + insets.top;
  const logo = urlImagen(negocio.logo_url);
  const IconoTipo = iconoDeTipo(negocio.type.key);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + space[8] }}
        refreshControl={<RefreshControl refreshing={actualizando} onRefresh={recargar} tintColor={colors.primary} colors={[colors.primary]} />}
      >
        <Imagen url={negocio.cover_url} iconoVacio={IconoTipo} descripcion={`Foto de ${negocio.name}`} style={{ width: '100%', height: altoPortada }} />

        <View style={{ marginTop: -radius.card * 1.5, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: colors.bg, paddingTop: LOGO / 2 + space[3], gap: space[6] }}>
          <View
            style={{
              position: 'absolute',
              top: -LOGO / 2,
              alignSelf: 'center',
              width: LOGO,
              height: LOGO,
              borderRadius: LOGO / 2,
              backgroundColor: colors.bg,
              borderWidth: 4,
              borderColor: colors.bg,
              overflow: 'hidden',
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: colors.ink,
              shadowOpacity: 0.15,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 2 },
              elevation: 4,
            }}
          >
            {logo ? (
              <Imagen url={negocio.logo_url} style={{ width: '100%', height: '100%' }} />
            ) : (
              <Image source={EMBLEMA} resizeMode="contain" style={{ width: LOGO - 18, height: LOGO - 18 }} />
            )}
          </View>

          <View style={{ paddingHorizontal: GUTTER, gap: space[2] }}>
            {/* «Restaurante» de tipo restaurante: no se repite. */}
            {normalizar(negocio.type.name) !== normalizar(negocio.name) ? (
              <Texto variante="etiqueta" tono="primary">
                {negocio.type.name}
              </Texto>
            ) : null}
            <Texto variante="titulo" accessibilityRole="header">
              {negocio.name}
            </Texto>
            {negocio.description ? <Texto tono="muted">{negocio.description}</Texto> : null}
          </View>

          <View style={{ flexDirection: 'row', gap: space[4], paddingHorizontal: GUTTER }}>
            <Dato icono={Clock} titulo="Horario de hoy">
              <Texto variante="chico" cifra>
                {negocio.hours_today}
              </Texto>
              <EstadoAbierto negocio={negocio} compacto />
            </Dato>
            <Dato icono={MapPin} titulo="Ubicación">
              <Texto variante="chico">{negocio.location_hint ?? `Parador ${negocio.parador.name}`}</Texto>
            </Dato>
          </View>

          {tieneMenu || negocio.phone ? (
            <View style={{ paddingHorizontal: GUTTER, gap: space[2] }}>
              {tieneMenu ? (
                <Boton
                  titulo={negocio.accepts_orders && negocio.open_now ? 'Ver menú y pedir' : 'Ver menú'}
                  icono={ForkKnife}
                  onPress={() => router.push({ pathname: '/negocio/[uuid]/menu', params: { uuid: negocio.uuid } })}
                />
              ) : null}
              {negocio.phone ? (
                <Boton
                  titulo={`Llamar · ${telefono(negocio.phone)}`}
                  descripcion={`Llamar a ${negocio.name}`}
                  icono={Phone}
                  variante="borde"
                  onPress={() => void abrir(enlaceTelefono(negocio.phone as string), 'el teléfono')}
                />
              ) : null}
            </View>
          ) : null}

          {negocio.featured_products.length > 0 ? (
            <Seccion titulo="Platillos destacados" sinMargen>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: space[3] }}>
                {negocio.featured_products.map((p) => (
                  <TarjetaProducto key={p.uuid} producto={p} ancho={anchoProducto} />
                ))}
              </ScrollView>
            </Seccion>
          ) : null}

          <View style={{ paddingHorizontal: GUTTER }}>
            <Seccion titulo="Horario">
              <HorarioSemana horas={negocio.hours} siempre={negocio.always_open} />
            </Seccion>
          </View>

          {negocio.photos.length > 1 ? (
            <Seccion titulo="Fotos" sinMargen>
              <TiraFotos fotos={negocio.photos} nombre={negocio.name} />
            </Seccion>
          ) : null}
        </View>
      </ScrollView>

      <BotonAtras sobreFoto style={[styles.atras, { top: insets.top + space[2] }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  atras: { position: 'absolute', left: GUTTER - space[2] },
});
