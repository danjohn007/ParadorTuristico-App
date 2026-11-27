/**
 * La barra de estado (hora, batería) en blanco mientras la pantalla está a la
 * vista: sobre una foto o sobre el rojo de Perfil, la oscura no se lee. Al salir
 * vuelve a la oscura del resto de la app.
 *
 * Con `useFocusEffect` y no con `<StatusBar>`: las pestañas se quedan montadas
 * al cambiar, y un `<StatusBar>` montado seguiría mandando.
 */

import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback } from 'react';

export function useBarraClara(): void {
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, []),
  );
}
