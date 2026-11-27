/**
 * Raíz de la app: letras, splash, el parador elegido, la sesión, el carrito,
 * la pila de navegación y la portada.
 *
 * Las pantallas del catálogo (directorio, ficha, menú, ubicación, galería) se
 * abren en esta pila, encima de las pestañas, con su flecha para regresar.
 *
 * El splash nativo se queda hasta que Montserrat cargó; en ese momento ya está
 * montada la portada encima, con el mismo fondo carbón.
 */

import { Montserrat_400Regular } from '@expo-google-fonts/montserrat/400Regular';
import { Montserrat_500Medium } from '@expo-google-fonts/montserrat/500Medium';
import { Montserrat_600SemiBold } from '@expo-google-fonts/montserrat/600SemiBold';
import { Montserrat_700Bold } from '@expo-google-fonts/montserrat/700Bold';
import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import type { ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { Boton } from '../src/components/boton';
import { Portada } from '../src/components/portada';
import { CarritoProvider } from '../src/carrito/contexto';
import { SesionProvider } from '../src/cuenta/sesion';
import { ParadorProvider } from '../src/parador/contexto';
import { Texto } from '../src/components/texto';
import { colors, GUTTER, space } from '../src/theme';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  // Cada peso por su ruta, no el paquete entero: el índice arrastra los 18
  // pesos al paquete aunque se usen cuatro.
  const [letras, errorLetras] = useFonts({
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
  });

  // Si las letras no cargan, se sigue con la del sistema: mejor eso que un splash eterno.
  const listo = letras || errorLetras !== null;

  useEffect(() => {
    if (listo) void SplashScreen.hideAsync().catch(() => undefined);
  }, [listo]);

  if (!listo) return null;

  return (
    <SafeAreaProvider>
      <ParadorProvider>
        {/* Dentro del parador: la sesión guarda en la cuenta el parador elegido. */}
        <SesionProvider>
          <CarritoProvider>
            <StatusBar style="dark" />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
              <Stack.Screen name="(pestanas)" />
              <Stack.Screen name="elegir-parador" options={{ gestureEnabled: false }} />
            </Stack>
            <Portada />
          </CarritoProvider>
        </SesionProvider>
      </ParadorProvider>
    </SafeAreaProvider>
  );
}

/**
 * Si una pantalla truena al pintarse, esto se enseña en su lugar. Sin él, en un
 * build de release un error al pintar CIERRA la app sin decir nada.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  console.error('Una pantalla tronó', error);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, paddingHorizontal: GUTTER, justifyContent: 'center', gap: space[4] }}>
      <Texto variante="etiqueta" tono="muted">
        Algo salió mal
      </Texto>
      <Texto variante="h1">No pudimos abrir esta pantalla</Texto>
      <Texto tono="muted">Inténtalo de nuevo. Si vuelve a pasar, cierra la app y ábrela otra vez.</Texto>
      {/* El motivo, chico y al final: en un build no hay consola, y una captura de esta pantalla es lo único que llega. */}
      <Texto variante="chico" tono="muted" selectable>
        {`${error.name}: ${error.message}`.slice(0, 400)}
      </Texto>
      <Boton titulo="Intentar de nuevo" onPress={() => void retry()} />
      <Boton
        titulo="Volver al inicio"
        variante="texto"
        onPress={() => {
          router.replace('/');
          void retry();
        }}
      />
    </SafeAreaView>
  );
}
