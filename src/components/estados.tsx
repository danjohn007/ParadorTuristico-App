/**
 * Los estados de una pantalla que carga del servidor: cargando, error con
 * «Reintentar» y el aviso de «llega en la fase N».
 *
 * El error dice la verdad: sin señal no es lo mismo que el servidor caído, ni
 * que algo que ya no existe.
 */

import type { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';

import type { ApiError } from '../api/client';
import { colors, radius, space } from '../theme';
import { Boton } from './boton';
import { Info, WifiSlash } from './iconos';
import { EstadoVacio } from './pantalla';
import { Texto } from './texto';

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <View accessibilityLiveRegion="polite" style={{ flex: 1, minHeight: 240, alignItems: 'center', justifyContent: 'center', gap: space[3] }}>
      <ActivityIndicator color={colors.primary} size="large" />
      <Texto tono="muted">{texto}</Texto>
    </View>
  );
}

/** Qué decirle a la persona según el `code` del error. */
function explicar(error: ApiError): { titulo: string; detalle: string } {
  if (error.isNetwork) {
    return { titulo: 'Sin conexión', detalle: 'No pudimos llegar al servidor. Revisa tu señal o tu WiFi e inténtalo de nuevo.' };
  }

  if (error.code === 'not_found') {
    return { titulo: 'Ya no está disponible', detalle: error.message };
  }

  if (error.code === 'no_server') {
    return { titulo: 'Sin servidor', detalle: 'Esta versión de la app no tiene servidor configurado.' };
  }

  if (error.status === 429) {
    return { titulo: 'Demasiadas consultas', detalle: 'Espera un momento y vuelve a intentar.' };
  }

  return { titulo: 'El servidor no respondió bien', detalle: error.message };
}

export function ErrorCarga({ error, onReintentar, extra }: { error: ApiError; onReintentar: () => void; extra?: ReactNode }) {
  const { titulo, detalle } = explicar(error);

  return (
    <View style={{ flex: 1, minHeight: 320, justifyContent: 'center', gap: space[4] }}>
      {/* Sin flex: el botón va pegado al mensaje, no al fondo de la pantalla. */}
      <View>
        <EstadoVacio icono={error.isNetwork ? WifiSlash : Info} titulo={titulo} detalle={detalle} />
      </View>
      {error.code !== 'not_found' ? <Boton titulo="Reintentar" onPress={onReintentar} style={{ alignSelf: 'center', minWidth: 200 }} /> : null}
      {extra}
    </View>
  );
}

/**
 * El recuadro con un aviso corto: «“Puntos” llega en la fase 5», «Tu pedido no
 * se mandó». `error` lleva borde rojo y el texto en tinta, a la izquierda, para
 * que se lea como algo que hay que atender; lo que va en `children` (un botón)
 * queda debajo.
 */
export function Aviso({ texto, tono = 'info', titulo, children }: { texto: string; tono?: 'info' | 'error'; titulo?: string; children?: ReactNode }) {
  const error = tono === 'error';

  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityRole={error ? 'alert' : undefined}
      style={{
        padding: space[4],
        gap: space[2],
        borderRadius: radius.card,
        backgroundColor: error ? colors.bg : colors.surface,
        borderWidth: error ? 1.5 : 0,
        borderColor: colors.danger,
      }}
    >
      {titulo ? <Texto variante="cuerpoFuerte" tono={error ? 'danger' : 'ink'}>{titulo}</Texto> : null}
      <Texto variante="chico" tono={error ? 'ink' : 'muted'} centro={!error && !titulo}>
        {texto}
      </Texto>
      {children}
    </View>
  );
}
