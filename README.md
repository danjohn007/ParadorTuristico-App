# San Pedro · app

La app del **Parador Turístico San Pedro** (Expo SDK 54, expo-router, TypeScript), para los dos
paradores. El plan y el servidor viven en el repo `ParadorTuristico-WEB`: el plan en
`ParadorTuristico-WEB/docs/00-PLAN.md` y las fases en `09-FASES.md`.

Hoy está en la **fase 1** (catálogo): elegir parador, Inicio con negocios destacados,
Directorio, ficha de negocio con menú, Hotel (se reserva por WhatsApp), Mapa y ubicación,
Galería y Perfil. Todo sale de la API pública (`ParadorTuristico-WEB/docs/03-API.md`); los tipos
están en `src/api/types.ts` y una función por endpoint en `src/api/catalogo.ts`.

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
  `https://idactivos.digital/paradorturistico/v2/api/v1` (pruebas). Si el perfil pone `API_URL`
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

La app guarda el parador elegido en `localStorage` (`sanpedro.parador`). Chrome sin ventana no
baja de 500 px de ancho: para ver 390 px usa `Emulation.setDeviceMetricsOverride` por DevTools
o mete la página en un `<iframe width=390>`.

## Cómo editar

- No corras `prettier`: reformatea archivos enteros.
- Python con heredoc de bash rompe los acentos: escribe el script a un archivo y córrelo.
- Colores, letras y medidas solo en `src/theme/index.ts`.
