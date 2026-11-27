/**
 * Regresar a la pantalla anterior, o al Inicio si no hay a dónde (un enlace
 * abierto directo, la web).
 */

import { router } from 'expo-router';

export function regresar(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
