/**
 * Dónde se guardan los tokens de sesión y lo poco que la app recuerda.
 *
 * En teléfono, `expo-secure-store`: Keychain en iOS, EncryptedSharedPreferences
 * en Android. Un refresh token es la llave de la cuenta; no va en almacenamiento
 * plano. (Copiado de ID Gym, que lo tomó de Fumigación.)
 *
 * En web no existe SecureStore, así que cae a `localStorage`. **La web es solo
 * para revisar en la computadora**; el producto son las apps.
 */

import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const isWeb = Platform.OS === 'web';

export async function getItem(key: string): Promise<string | null> {
  if (isWeb) {
    try {
      return globalThis.localStorage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    // Un Keychain corrupto o bloqueado no debe tumbar el arranque: se trata
    // como «no hay nada guardado».
    return null;
  }
}

export async function setItem(key: string, value: string): Promise<void> {
  if (isWeb) {
    try {
      globalThis.localStorage?.setItem(key, value);
    } catch {
      /* modo incógnito con cuota a cero */
    }
    return;
  }

  await SecureStore.setItemAsync(key, value);
}

export async function removeItem(key: string): Promise<void> {
  if (isWeb) {
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
      /* nada que hacer */
    }
    return;
  }

  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    /* ya no estaba */
  }
}
