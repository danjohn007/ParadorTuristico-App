/**
 * Abrir otra app: WhatsApp, el teléfono, Google Maps, una red social.
 *
 * Si el teléfono no tiene con qué abrirlo (una tablet sin línea, un WhatsApp
 * que no está instalado y sin navegador), se dice en vez de no hacer nada.
 */

import { Alert, Linking, Platform, Share } from 'react-native';

export async function abrir(url: string, queEs: string): Promise<void> {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('No se pudo abrir', `Este teléfono no pudo abrir ${queEs}.`);
  }
}

/** El menú de compartir del sistema. En web (solo revisión) no hay: se abre el enlace. */
export async function compartir(mensaje: string, url: string): Promise<void> {
  if (Platform.OS === 'web') {
    await abrir(url, 'el enlace');
    return;
  }

  try {
    // En iOS el enlace va aparte para que salga como tarjeta; en Android solo cuenta `message`.
    await Share.share(Platform.OS === 'ios' ? { message: mensaje, url } : { message: `${mensaje}\n${url}` });
  } catch {
    /* La persona cerró el menú. */
  }
}
