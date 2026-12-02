/**
 * `paradorsanpedro://regreso`: a donde regresa un pago hecho dentro de la app
 * (la ventana de PayPal, o una verificación del banco en la hoja de Stripe).
 * En iOS la ventana se lo queda y esta pantalla ni se ve; en Android el enlace
 * llega como navegación: se le pasa a Stripe y se regresa a donde estaba.
 */

import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import { atenderRegreso } from '../src/lib/pagar';
import { colors } from '../src/theme';

export default function Regreso() {
  const url = Linking.useLinkingURL();

  useEffect(() => {
    if (url) atenderRegreso(url);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [url]);

  return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
}
