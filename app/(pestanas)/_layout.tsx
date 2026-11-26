/**
 * La barra de abajo: Inicio · Pedidos · Puntos · Perfil (docs/01-PANTALLAS.md).
 * Blanca, con la pestaña activa en rojo e ícono relleno, como en la captura 04.
 */

import { Tabs } from 'expo-router';

import { House, Medal, ShoppingCart, User } from '../../src/components/iconos';
import type { Icon } from '../../src/components/iconos';
import { colors, fonts } from '../../src/theme';

function icono(IconoPestana: Icon) {
  return function IconoDePestana({ color, focused, size }: { color: string; focused: boolean; size: number }) {
    return <IconoPestana size={size} color={color} weight={focused ? 'fill' : 'regular'} />;
  };
}

export default function PestanasLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 14 },
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.border },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Inicio', tabBarIcon: icono(House) }} />
      <Tabs.Screen name="pedidos" options={{ title: 'Pedidos', tabBarIcon: icono(ShoppingCart) }} />
      <Tabs.Screen name="puntos" options={{ title: 'Puntos', tabBarIcon: icono(Medal) }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', tabBarIcon: icono(User) }} />
    </Tabs>
  );
}
