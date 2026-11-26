/**
 * La app del Parador Turístico San Pedro: una sola marca, una sola app para los
 * dos paradores (ParadorTuristico-WEB/docs/00-PLAN.md §3).
 *
 *     npx expo start
 *     WEB=1 npx expo export -p web     (solo para revisar en la computadora)
 *
 * ⚠ La dirección del servidor NO vive aquí en desarrollo: ver src/config/server.ts.
 */

const pkg = require('./package.json');

/** Rojo SanPedro y carbón. Los mismos que src/theme/index.ts. */
const ROJO = '#DD0613';
const CARBON = '#1E1F21';

module.exports = () => ({
  name: 'San Pedro',
  slug: 'parador-san-pedro',
  scheme: 'paradorsanpedro',
  version: pkg.version,
  // `eas update` exporta todas las plataformas declaradas, y la web no es
  // producto: solo se agrega con `WEB=1` para revisar en la computadora.
  platforms: process.env.WEB === '1' ? ['ios', 'android', 'web'] : ['ios', 'android'],
  orientation: 'portrait',
  // Solo modo claro, como las capturas (docs/capturas/04-app.png).
  userInterfaceStyle: 'light',
  newArchEnabled: true,
  icon: './assets/icon.png',
  primaryColor: ROJO,
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'digital.idactivos.paradorsanpedro',
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
    // Siempre un objeto: con `config: undefined`, el @expo/config que trae EAS
    // truena (visto en ID Gym, 2026-11-10). Solo HTTPS estándar.
    config: {
      usesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'digital.idactivos.paradorsanpedro',
    softwareKeyboardLayoutMode: 'resize',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#FFFFFF',
    },
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-font',
    /*
      El splash nativo: carbón con el logotipo en blanco. Encima se monta la
      portada con la foto del parador (src/components/portada.tsx), del mismo
      color de fondo, para que el paso de uno a otro no se note.

      En Android 12+ el sistema recorta la imagen del splash a un círculo: un
      logotipo ancho se cortaría, así que ahí va solo el emblema.
    */
    [
      'expo-splash-screen',
      {
        backgroundColor: CARBON,
        image: './assets/logo-blanco.png',
        imageWidth: 240,
        resizeMode: 'contain',
        android: {
          image: './assets/adaptive-icon.png',
          imageWidth: 200,
          backgroundColor: CARBON,
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  runtimeVersion: {
    policy: 'appVersion',
  },
  extra: {
    router: {},
    /**
     * La API del servidor de pruebas o de producción, con `/api/v1`. Vacía
     * mientras no exista (docs/00-PLAN.md §6). Solo la usa un build de release;
     * en desarrollo manda src/config/server.ts.
     */
    apiUrl: '',
  },
});
