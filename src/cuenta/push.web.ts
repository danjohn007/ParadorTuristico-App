/**
 * En la web (solo para revisar en la computadora) no hay avisos push. Metro
 * toma este archivo en vez de push.ts: no se llama nada de
 * `expo-notifications`, que en la web no está soportado. (El aviso «Listening
 * to push token changes is not yet fully supported on web» que sale igual en
 * la consola lo dispara el propio paquete al instalarse, no esta app.)
 */

export async function registrarAvisos(): Promise<string | null> {
  return null;
}

export async function darDeBajaAvisos(): Promise<void> {}

export function useAbrirAvisos(_activo: boolean): void {}
