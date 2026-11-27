/**
 * Piezas de la ficha de negocio y del hotel: título de sección, tira de fotos,
 * horario de la semana, tarjeta de producto y el dato con ícono («Horario»,
 * «Ubicación»).
 */

import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import type { HorarioDia, Photo, Product } from '../api/types';
import { pesos } from '../lib/formato';
import { colors, GUTTER, radius, space } from '../theme';
import { ForkKnife } from './iconos';
import type { Icon } from './iconos';
import { Imagen } from './imagen';
import { Texto } from './texto';

export function Seccion({ titulo, children, sinMargen }: { titulo: string; children: ReactNode; sinMargen?: boolean }) {
  return (
    <View style={{ gap: space[3] }}>
      <Texto variante="subtitulo" accessibilityRole="header" style={{ paddingHorizontal: sinMargen ? GUTTER : 0 }}>
        {titulo}
      </Texto>
      {children}
    </View>
  );
}

/** «⏰ Horario / 6:00 a. m. – 11:00 p. m.», como debajo del nombre del restaurante en la captura. */
export function Dato({ icono: IconoDato, titulo, children }: { icono: Icon; titulo: string; children: ReactNode }) {
  return (
    <View style={{ flex: 1, flexDirection: 'row', gap: space[2], alignItems: 'flex-start' }}>
      <IconoDato size={22} color={colors.primary} weight="fill" style={{ marginTop: 2 }} />
      <View style={{ flex: 1, gap: 2 }}>
        <Texto variante="chico" tono="muted" style={{ fontSize: 12 }}>
          {titulo}
        </Texto>
        {children}
      </View>
    </View>
  );
}

/** Las fotos del negocio en una tira que se desliza de lado. */
export function TiraFotos({ fotos, nombre }: { fotos: Photo[]; nombre: string }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: space[2] }}>
      {fotos.map((f, i) => (
        <Imagen
          key={`${f.url}-${i}`}
          url={f.url}
          descripcion={f.caption ?? `Foto ${i + 1} de ${nombre}`}
          style={{ width: 200, height: 140, borderRadius: radius.control }}
        />
      ))}
    </ScrollView>
  );
}

/** De lunes a domingo. Si abre siempre, una sola línea. */
export function HorarioSemana({ horas, siempre }: { horas: HorarioDia[]; siempre: boolean }) {
  if (siempre) {
    return <Texto tono="muted">Abierto las 24 horas, todos los días.</Texto>;
  }

  return (
    <View style={{ borderRadius: radius.card, backgroundColor: colors.surface, paddingHorizontal: space[4], paddingVertical: space[2] }}>
      {horas.map((h, i) => (
        <View
          key={h.weekday}
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            gap: space[3],
            paddingVertical: space[2],
            borderTopWidth: i === 0 ? 0 : 1,
            borderTopColor: colors.border,
          }}
        >
          <Texto variante="chico">{h.day}</Texto>
          <Texto variante="chico" tono="muted" cifra style={{ textAlign: 'right', flexShrink: 1 }}>
            {h.hours}
          </Texto>
        </View>
      ))}
    </View>
  );
}

/** «Platillos destacados»: foto, nombre y precio (captura «Restaurante»). */
export function TarjetaProducto({ producto, ancho }: { producto: Product; ancho: number }) {
  return (
    <View
      accessible
      accessibilityLabel={`${producto.name}, ${pesos(producto.price_cents)}${producto.available ? '' : ', agotado hoy'}`}
      style={{ width: ancho, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', backgroundColor: colors.bg }}
    >
      <Imagen url={producto.photo_url} iconoVacio={ForkKnife} style={{ width: '100%', height: ancho * 0.72, opacity: producto.available ? 1 : 0.5 }} />
      <View style={{ padding: space[3], gap: 2 }}>
        <Texto variante="chico" numberOfLines={2}>
          {producto.name}
        </Texto>
        <Texto variante="cuerpoFuerte" tono="primary" cifra>
          {pesos(producto.price_cents)}
        </Texto>
        {!producto.available ? (
          <Texto variante="chico" tono="muted" style={{ fontSize: 12 }}>
            Agotado hoy
          </Texto>
        ) : null}
      </View>
    </View>
  );
}
