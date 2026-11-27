# CLAUDE.md

## Instrucción de verificación de hilo

Empieza cada respuesta con el nombre "Luis"

Siempre habla en español a menos que te lo pida explicitamente que hables en inglés o otro idioma.

Esto aplica a toda respuesta en este repositorio, una vez que ya se haya hecho el trabajo o lo
que se haya pedido — es una verificación de que las instrucciones de este archivo se están
siguiendo.

## Sobre este repo

**Parador Turístico San Pedro · app**: la app (Expo SDK 54, expo-router, TypeScript) para el
viajero de los dos paradores de carretera San Pedro (San Juan del Río, Qro. y Galeana, N.L.).
Una sola marca y una sola app para los dos paradores: la app pregunta en qué parador estás y todo
se filtra por él.

El servidor (API, panel y sitio en PHP) y **el plan** viven en el repo `ParadorTuristico-WEB`
(`C:\Users\angel\Documents\GitHub\ParadorTuristico-WEB`). Lee primero
`ParadorTuristico-WEB/docs/00-PLAN.md`, `01-PANTALLAS.md` y `09-FASES.md` para saber en qué fase
va. Cuando un comentario de aquí dice `docs/…`, es `ParadorTuristico-WEB/docs/…`.

**No hay documento de requerimientos.** La especificación son las capturas de
`ParadorTuristico-WEB/docs/capturas/` (la app es `04-app.png`). Lo que suponemos está en
`00-PLAN.md` §4: si algo no está ahí, se decide, se anota ahí y se sigue.

La base es la app de **ID Gym** (`C:\Users\angel\Documents\GitHub\ID-Gym-App`): de ahí se copia
estructura, configuración y el cliente de API, nunca su lógica de gimnasio.

Las reglas que no se rompen:

- **Paradores y negocios son datos**, no código. Nunca un `if` con el nombre de un parador o un
  negocio: lo que cambia viene de la API.
- Toda la marca (colores, letras, medidas) vive en `src/theme/index.ts`. Rojo SanPedro
  `#DD0613` para botones, pestaña activa y texto rojo; el rojo puro del logotipo (`#F80615`) solo
  en adornos e íconos grandes, porque con texto blanco no alcanza el contraste.
- La dirección del servidor vive solo en `src/config/server.ts`. Toda petición pasa por
  `src/api/client.ts`.
- Cuando exista el contrato de la API en `ParadorTuristico-WEB/docs/`, si cambia una respuesta,
  cambia ahí y en los tipos de `src/api/` en el mismo trabajo. Campos nuevos: opcionales, porque
  la app y el servidor se suben por separado.
- Dinero en centavos, enteros. Fechas en hora del centro de México.
- Ninguna llave en el repo. Nuestra cuenta de Apple está marcada como spam: antes de mandar algo
  a revisión de Apple, se avisa del riesgo.

## Ramas

Todo va **directo en `desarrollo`**, igual que en el servidor. **No se abren ramas por fase ni
por tarea** (lo pidió Angel el 2026-11-27). Al terminar, `desarrollo` pasa a `main`.

## Probar en local

- El servidor: `php -S 0.0.0.0:8098 index.php` desde `ParadorTuristico-WEB/` (8099 es de ID Gym).
- `npx expo start --go` y abrir en Expo Go. En desarrollo la app busca el PHP en el puerto 8098
  de la computadora que sirve Metro; `EXPO_PUBLIC_API_URL=http://<ip>:8098/api/v1` lo fuerza.
- Verifica con `npx tsc --noEmit` y `npx expo-doctor`.
- `"platforms": ["ios", "android"]` en la configuración: la web solo se agrega con `WEB=1` para
  revisar en la computadora (`WEB=1 npx expo export -p web`), porque `eas update` exporta todas
  las plataformas declaradas.
- Cómo levantar el servidor y crear una cuenta del panel: `ParadorTuristico-WEB/docs/04-SERVIDOR.md` §2.

## Cómo editar

- Python con heredoc de bash rompe los acentos. Escribe el script a un archivo y córrelo.
- No corras `prettier` ni formateadores sobre archivos enteros.

## Idioma

La interfaz y la documentación van en **español de México**, no de España.

| | España | Aquí |
|---|---|---|
| Conjugación | «¿vais más de uno?», «si sois un grupo» | «¿son más de uno?», «si son un grupo» |
| Ortografía | «vídeo» | «video», sin tilde |
| Léxico | coche, móvil, ascensor, ordenador, piso | carro, celular, elevador, computadora, departamento |
