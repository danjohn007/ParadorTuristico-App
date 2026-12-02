/**
 * La app del Parador Turístico San Pedro: una sola marca, una sola app para los
 * dos paradores (ParadorTuristico-WEB/docs/00-PLAN.md §3).
 *
 *     npx expo start
 *     WEB=1 npx expo export -p web     (solo para revisar en la computadora)
 *     eas build -p android --profile preview      (el APK de pruebas)
 *
 * ⚠ La dirección del servidor NO vive aquí en desarrollo: ver src/config/server.ts.
 *   Aquí solo está la de un build (`API_RELEASE`).
 */

const pkg = require('./package.json');

/** Rojo SanPedro y carbón. Los mismos que src/theme/index.ts. */
const ROJO = '#DD0613';
const CARBON = '#1E1F21';

/**
 * La API que usa un build (el APK de `preview`, y un `eas update`): el servidor
 * de pruebas de docs/00-PLAN.md §6. En desarrollo no se usa: manda
 * src/config/server.ts (el PHP local en el puerto 8098).
 *
 * Producción todavía no existe. Cuando exista, el perfil `production` de
 * eas.json pone `API_URL` en su `env` y esa gana.
 */
const API_RELEASE = process.env.API_URL || 'https://idactivos.digital/parador/api/v1';

/**
 * El proyecto de EAS. Vacío hasta correr `eas init` (que no lo puede escribir
 * solo en un app.config.js): se copia aquí el id que imprime.
 */
const EAS_PROJECT_ID = '6406e279-85f1-4280-a53d-223f9b8f6c10';

/** La cuenta de Expo de la organización (la misma de ID Gym). */
const EAS_OWNER = 'impactos-digitales';

module.exports = () => ({
  name: 'Parador San Pedro',
  slug: 'parador-san-pedro',
  owner: EAS_OWNER,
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
      // La hoja de pago de Stripe (1.1.0) trae «escanear tarjeta» con la cámara.
      // Sin este texto Apple rechaza el build (ITMS-90683), aunque no se use.
      NSCameraUsageDescription: 'La cámara se usa para escanear tu tarjeta al pagar, si tú lo eliges.',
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
    // El emblema ocupa el 52 % del lienzo: cabe en el círculo seguro (66 %) de
    // cualquier máscara de Android, sobre blanco como el ícono de iOS.
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#FFFFFF',
    },
    // Sin `usesCleartextTraffic`: el APK habla solo HTTPS con el servidor de
    // pruebas. En desarrollo (Expo Go, o un build de desarrollo, cuyo
    // AndroidManifest de debug ya lo permite) el http al PHP local funciona sin
    // tocar nada. Un APK de release contra un PHP local por http NO funciona.
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-font',
    // Avisos de los pedidos (src/cuenta/push.ts). Sin `EAS_PROJECT_ID` no hay
    // token de push: la app no registra nada y sigue funcionando.
    ['expo-notifications', { color: ROJO, defaultChannel: 'default' }],
    // 1.1.0: pagar sin salir de la app (src/lib/pagar.native.ts). La hoja de
    // Stripe; Apple Pay necesita un Merchant ID (merchantIdentifier) y su
    // certificado en Stripe, y Google Pay `enableGooglePay`: los dos apagados
    // por ahora. expo-web-browser abre PayPal en una ventana sobre la app.
    ['@stripe/stripe-react-native', { merchantIdentifier: [], enableGooglePay: false }],
    'expo-web-browser',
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
  // EAS Update (canales `preview` y `production` de eas.json), como en ID Gym.
  updates: EAS_PROJECT_ID ? { url: `https://u.expo.dev/${EAS_PROJECT_ID}` } : undefined,
  extra: {
    router: {},
    /** La API de un build, con `/api/v1` (arriba, `API_RELEASE`). En desarrollo manda src/config/server.ts. */
    apiUrl: API_RELEASE,
    ...(EAS_PROJECT_ID ? { eas: { projectId: EAS_PROJECT_ID } } : {}),
  },
});
