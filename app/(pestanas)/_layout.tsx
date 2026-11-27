/**
 * La barra de abajo: Inicio · Pedidos · Puntos · Perfil (docs/01-PANTALLAS.md).
 * Blanca, con la pestaña activa en rojo e ícono relleno, como en la captura 04.
 *
 * Sin parador elegido no hay pestañas: la primera vez se manda a elegirlo.
 */

import { Redirect, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { House, Medal, ShoppingCart, User } from '../../src/components/iconos';
import type { Icon } from '../../src/components/iconos';
import { useParadorElegido } from '../../src/parador/contexto';
import { colors, fonts } from '../../src/theme';

function icono(IconoPestana: Icon) {
  return function IconoDePestana({ color, focused, size }: { color: string; focused: boolean; size: number }) {
    return <IconoPestana size={size} color={color} weight={focused ? 'fill' : 'regular'} />;
  };
}

export default function PestanasLayout() {
  const { slug, listo } = useParadorElegido();
  const insets = useSafeAreaInsets();

  // Mientras se lee lo guardado, la portada tapa la pantalla.
  if (!listo) return null;

  if (!slug) return <Redirect href="/elegir-parador" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 16 },
        // Más alta que la de fábrica (49): ícono de 28 + etiqueta de 16 no cabían, y la
        // etiqueta se cortaba por abajo (visto en web, 2026-11-27).
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.border, height: 60 + insets.bottom, paddingBottom: insets.bottom },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Inicio', tabBarIcon: icono(House) }} />
      <Tabs.Screen name="pedidos" options={{ title: 'Pedidos', tabBarIcon: icono(ShoppingCart) }} />
      <Tabs.Screen name="puntos" options={{ title: 'Puntos', tabBarIcon: icono(Medal) }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', tabBarIcon: icono(User) }} />
    </Tabs>
  );
}
