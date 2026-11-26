# San Pedro · app

La app del **Parador Turístico San Pedro** (Expo SDK 54, expo-router, TypeScript), para los dos
paradores. El plan y el servidor viven en el repo `ParadorTuristico-WEB`: el plan en
`ParadorTuristico-WEB/docs/00-PLAN.md` y las fases en `09-FASES.md`.

Hoy está en la **fase 0**: splash, portada con la foto del parador y las pestañas Inicio ·
Pedidos · Puntos · Perfil, sin datos del servidor.

## Probar en local

```bash
npm install
npx expo start --go          # y abrir con Expo Go en el celular
```

Cuando haya endpoints, el servidor se levanta desde `ParadorTuristico-WEB`:

```bash
php -S 0.0.0.0:8098 index.php
```

En desarrollo la app busca la API en `http://<ip de tu computadora>:8098/api/v1` (en web,
`http://127.0.0.1:8098/api/v1`). Para forzar otra:

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.20:8098/api/v1 npx expo start --go
```

El teléfono y la computadora en la misma red, y el PHP escuchando en `0.0.0.0`, no en `127.0.0.1`.

## Antes de subir algo

```bash
npx tsc --noEmit
npx expo-doctor
```

## Revisar en la computadora

La web no es producto; solo sirve para ver las pantallas sin teléfono:

```bash
WEB=1 npx expo export -p web --output-dir dist
```

## Cómo editar

- No corras `prettier`: reformatea archivos enteros.
- Python con heredoc de bash rompe los acentos: escribe el script a un archivo y córrelo.
- Colores, letras y medidas solo en `src/theme/index.ts`.
