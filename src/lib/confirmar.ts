/**
 * Preguntar antes de algo que no se deshace: vaciar el carrito, cancelar un
 * pedido, borrar la cuenta.
 *
 * En la web (solo para revisar en la computadora) `Alert` no tiene botones:
 * ahí se usa el `confirm` del navegador.
 */

import { Alert, Platform } from 'react-native';

export function confirmar(titulo: string, mensaje: string, boton: string, destructivo = false): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(typeof globalThis.confirm === 'function' ? globalThis.confirm(`${titulo}\n\n${mensaje}`) : true);
  }

  return new Promise((resolve) => {
    Alert.alert(
      titulo,
      mensaje,
      [
        { text: 'No', style: 'cancel', onPress: () => resolve(false) },
        { text: boton, style: destructivo ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
