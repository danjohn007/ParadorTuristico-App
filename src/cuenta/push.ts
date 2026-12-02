/**
 * Avisos push: pedir permiso, registrar el teléfono, darlo de baja y abrir el
 * pedido al tocar un aviso.
 *
 * Copiado de ID Gym (src/push.ts, 2026-11-27) sin sus avisos de gimnasio. Los
 * del parador (docs/03-API.md §4 y §5) llegan con `data: { type: 'order', order }`
 * al pasar a «En preparación», a «Listo» y si el negocio cancela; y con
 * `{ type: 'reservation', reservation }` cuando recepción confirma o cancela, y
 * `{ type: 'invoice', invoice }` cuando la factura está lista o se rechaza.
 * Fase 7: `{ type: 'promo', promotion, parador }` cuando el parador avisa de una
 * promoción (solo a quien lo aceptó en Perfil → Notificaciones). Todos quedan
 * también en Perfil → Notificaciones (`GET /avisos`).
 *
 * ⚠ No funciona en Expo Go, ni en emuladores, ni en la web, ni sin el
 *   `projectId` de EAS (`EAS_PROJECT_ID` en app.config.js, hoy vacío): hace
 *   falta un build. En todos esos casos no se registra nada y no truena nada.
 */

import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { darDeBajaTelefono, registrarTelefono } from '../api/cuenta';

const MOVIL = Platform.OS === 'ios' || Platform.OS === 'android';

// Con la app ABIERTA el aviso se enseña igual, pero sin sonido: ya está en
// pantalla, sonar sería el doble.
if (MOVIL) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** El token de este teléfono, para darlo de baja al cerrar sesión. */
let tokenActual: string | null = null;

/**
 * Pide permiso, consigue el token y lo registra (`POST /devices`).
 *
 * Se llama al entrar y en cada arranque con sesión, nunca antes: `POST
 * /devices` exige sesión, e iOS pregunta el permiso UNA vez en la vida de la
 * instalación; pedirlo al abrir la app por primera vez es la forma más rápida
 * de que digan «no» para siempre.
 *
 * Nunca lanza: sin permiso, sin proyecto de EAS o sin red, devuelve null.
 */
export async function registrarAvisos(): Promise<string | null> {
  try {
    if (!MOVIL || !Device.isDevice) return null;

    // Expo Go ya no da tokens de push (SDK 53+).
    if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return null;

    // Obligatorio para el token; sin él: «No projectId found». Hoy está vacío.
    const projectId: string | undefined =
      (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ?? Constants.easConfig?.projectId;

    if (!projectId) return null;

    // En Android el canal va ANTES del token. Su nombre es el que la persona ve en los ajustes.
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Tus pedidos',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
      });
    }

    const actual = await Notifications.getPermissionsAsync();
    let concedido = actual.granted;

    if (!concedido && actual.canAskAgain) {
      concedido = (await Notifications.requestPermissionsAsync()).granted;
    }

    if (!concedido) return null;

    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });

    tokenActual = token;
    await registrarTelefono(token, Platform.OS === 'ios' ? 'ios' : 'android');

    return token;
  } catch {
    return null;
  }
}

/** Da de baja este teléfono (`DELETE /devices`). Si el servidor no contesta, se sigue igual. */
export async function darDeBajaAvisos(): Promise<void> {
  if (tokenActual === null) return;

  try {
    await darDeBajaTelefono(tokenActual);
  } catch {
    // Cerrar sesión nunca se queda a medias.
  } finally {
    tokenActual = null;
  }
}

// ---------------------------------------------------------------------------
//  Al tocar un aviso
// ---------------------------------------------------------------------------

/**
 * A dónde lleva cada aviso, al tocar el push o en Perfil → Notificaciones.
 * Lo que no se conoce abre la pestaña de pedidos.
 */
export function abrirAviso(data: Record<string, unknown> | undefined): void {
  if (data?.type === 'order' && typeof data.order === 'string' && data.order !== '') {
    router.push({ pathname: '/pedido/[uuid]', params: { uuid: data.order } });
    return;
  }

  if (data?.type === 'invoice' && typeof data.invoice === 'string' && data.invoice !== '') {
    router.push({ pathname: '/facturas/[uuid]', params: { uuid: data.invoice } });
    return;
  }

  if (data?.type === 'reservation' && typeof data.reservation === 'string' && data.reservation !== '') {
    router.push({ pathname: '/reservacion/[uuid]', params: { uuid: data.reservation } });
    return;
  }

  // Las promociones salen en el carrusel del Inicio.
  if (data?.type === 'promo') {
    router.navigate('/');
    return;
  }

  router.navigate('/pedidos');
}

/** Para no abrir dos veces el mismo aviso (el del arranque y el del oyente). */
let ultimoAbierto: string | null = null;

function alTocar(r: Notifications.NotificationResponse | null): void {
  if (!r || r.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;

  const id = r.notification.request.identifier;
  if (id === ultimoAbierto) return;
  ultimoAbierto = id;

  abrirAviso(r.notification.request.content.data as Record<string, unknown> | undefined);
}

/**
 * Abre el pedido del aviso que se tocó, también el que abrió la app. Se activa
 * cuando ya se sabe que hay sesión: sin ella, el pedido no se puede pedir.
 */
export function useAbrirAvisos(activo: boolean): void {
  useEffect(() => {
    if (!activo || !MOVIL) return;

    let vigente = true;
    // Un respiro para que el router termine de montar antes de navegar.
    const espera = setTimeout(() => {
      Notifications.getLastNotificationResponseAsync()
        .then((r) => {
          if (vigente) alTocar(r);
        })
        .catch(() => undefined);
    }, 400);

    const sub = Notifications.addNotificationResponseReceivedListener(alTocar);

    return () => {
      vigente = false;
      clearTimeout(espera);
      sub.remove();
    };
  }, [activo]);
}
