# San Pedro · app

La app del **Parador Turístico San Pedro** (Expo SDK 54, expo-router, TypeScript), para los dos
paradores. El plan y el servidor viven en el repo `ParadorTuristico-WEB`: el plan en
`ParadorTuristico-WEB/docs/00-PLAN.md` y las fases en `09-FASES.md`.

Hoy está en la **fase 2** (pedidos), sobre la 1 (catálogo):

- **Catálogo:** elegir parador, Inicio con negocios destacados, Directorio, ficha de negocio con
  menú, Hotel (se reserva por WhatsApp), Mapa y ubicación, Galería.
- **Cuenta** (`app/cuenta/`, `src/cuenta/sesion.tsx`): entrar o crear cuenta con correo y
  contraseña, recuperar la contraseña, confirmar el correo con el código de 6 dígitos, mis datos,
  cerrar sesión y borrar la cuenta. Sesión en SecureStore. Sin Google ni Apple todavía.
- **Pedir:** + y − en el menú de un negocio abierto que recibe pedidos; el carrito es de un solo
  negocio y se guarda en el teléfono (`src/carrito/contexto.tsx`, AsyncStorage). «Tu pedido»
  (`app/carrito.tsx`): para recoger o a la habitación, notas, pago en el negocio.
- **Pedidos:** la pestaña con el carrito pendiente y mis pedidos; el detalle con el folio, los
  pasos del estado (se vuelve a pedir cada 20 s) y «Cancelar».
- **Avisos push** (`src/cuenta/push.ts`): solo en un build con `EAS_PROJECT_ID`; en Expo Go, en
  la web o sin proyecto de EAS no se registra nada.

Todo sale de la API (`ParadorTuristico-WEB/docs/03-API.md`); los tipos están en
`src/api/types.ts` y una función por endpoint en `src/api/catalogo.ts`, `cuenta.ts` y
`pedidos.ts`.

## Probar en local

```bash
npm install
npx expo start --go          # y abrir con Expo Go en el celular
```

El servidor se levanta desde `ParadorTuristico-WEB`:

```bash
php -S 0.0.0.0:8098 index.php
```

En desarrollo la app busca la API en `http://<ip de tu computadora>:8098/api/v1` (en web,
`http://127.0.0.1:8098/api/v1`). Para forzar otra:

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.20:8098/api/v1 npx expo start --go
```

El teléfono y la computadora en la misma red, y el PHP escuchando en `0.0.0.0`, no en `127.0.0.1`.

Las fotos que manda el servidor local llevan su `app.url` (`http://127.0.0.1:8098/...`); en
desarrollo `urlImagen` (`src/config/server.ts`) les cambia ese origen por el de la API para que
el teléfono las alcance.

## El APK de pruebas (`preview`)

```bash
eas init                                   # una sola vez: crea el proyecto en impactos-digitales
eas build -p android --profile preview     # APK instalable, no Expo Go
```

- **Servidor:** un build usa `extra.apiUrl` de `app.config.js`, que sale de `API_RELEASE`:
  `https://idactivos.digital/parador/api/v1` (pruebas). Si el perfil pone `API_URL`
  en su `env` de `eas.json`, esa gana: así se apuntará `production` cuando exista ese servidor.
  `EXPO_PUBLIC_API_URL`, si está puesta al compilar, gana sobre todo (`src/config/server.ts`).
- **Proyecto de EAS:** `owner: 'impactos-digitales'`. `eas init` no puede escribir en un
  `app.config.js`: copia el id que imprime en `EAS_PROJECT_ID` de `app.config.js`.
- **versionCode:** lo lleva EAS (`appVersionSource: remote`).
- **HTTP sin cifrar:** el APK no lo permite (no hay `usesCleartextTraffic`): solo habla HTTPS.
  En Expo Go y en builds de desarrollo el http al PHP local sí funciona. Un APK de release
  contra un PHP local por http no.

## Antes de subir algo

```bash
npx tsc --noEmit
npx expo-doctor
```

## Revisar en la computadora

La web no es producto; solo sirve para ver las pantallas sin teléfono:

```bash
WEB=1 npx expo start --web     # o: WEB=1 npx expo export -p web --output-dir dist
```

La app guarda el parador elegido en `localStorage` (`sanpedro.parador`), y en la web también la
sesión y el carrito (`sanpedro.carrito`). Para pedir, el negocio tiene que estar abierto en hora
de México; los códigos de 6 dígitos del servidor local se escriben en
`ParadorTuristico-WEB/storage/logs/correos-<fecha>.log`. Chrome sin ventana no
baja de 500 px de ancho: para ver 390 px usa `Emulation.setDeviceMetricsOverride` por DevTools
o mete la página en un `<iframe width=390>`.

## Cómo editar

- No corras `prettier`: reformatea archivos enteros.
- Python con heredoc de bash rompe los acentos: escribe el script a un archivo y córrelo.
- Colores, letras y medidas solo en `src/theme/index.ts`.
