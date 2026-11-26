/* ===========================================================================
 *  EL SERVIDOR
 * ===========================================================================
 *  Este es el ÚNICO archivo de la app que sabe dónde vive el servidor
 *  (ParadorTuristico-WEB). En orden:
 *
 *   1. `EXPO_PUBLIC_API_URL`, si está puesta: la API completa, con `/api/v1`.
 *      Manda también en un build. Sirve para probar un teléfono contra tu PHP
 *      (`EXPO_PUBLIC_API_URL=http://192.168.1.20:8098/api/v1`) o el modo de
 *      desarrollo contra el servidor de pruebas.
 *   2. En desarrollo, el PHP local en el puerto 8098 (8099 es de ID Gym).
 *   3. En un build de release, `extra.apiUrl` de app.config.js.
 *
 *  ⚠ Cambiar la de release cuesta un build: una app instalada no se reapunta en
 *    caliente.
 * =========================================================================== */

import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** El PHP de desarrollo: `php -S 0.0.0.0:8098 index.php` desde ParadorTuristico-WEB. */
const DEV_PORT = 8098;

const API_PATH = '/api/v1';

const sinDiagonal = (url: string) => url.replace(/\/+$/, '');

/**
 * Ojo con `127.0.0.1` en el celular: ahí es el propio teléfono. Por eso se
 * deduce la IP de la computadora que está sirviendo Metro.
 */
function guessDevHost(): string | null {
  const hostUri =
    Constants.expoConfig?.hostUri ?? (Constants.expoGoConfig as { debuggerHost?: string } | undefined)?.debuggerHost;
  const host = hostUri?.split(':')[0];

  return host ? `http://${host}:${DEV_PORT}` : null;
}

function resolveApi(): string {
  // Se lee con punto, no con corchetes: Metro solo sustituye `process.env.EXPO_PUBLIC_…` escrito así.
  const forzada = process.env.EXPO_PUBLIC_API_URL;

  if (forzada) {
    return sinDiagonal(forzada);
  }

  const produccion = sinDiagonal(((Constants.expoConfig?.extra ?? {}) as { apiUrl?: string }).apiUrl ?? '');

  if (!__DEV__) {
    return produccion;
  }

  const local = Platform.OS === 'web' ? `http://127.0.0.1:${DEV_PORT}` : guessDevHost();

  return local ? `${local}${API_PATH}` : produccion;
}

/** La API sin diagonal al final: `http://127.0.0.1:8098/api/v1`. Vacía si no hay servidor configurado. */
export const API_BASE_URL = resolveApi();

export const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';
