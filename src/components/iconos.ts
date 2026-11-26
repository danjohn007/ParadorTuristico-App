/**
 * Los íconos de la app: Phosphor, Regular para todo y Fill para la pestaña
 * activa (como en docs/capturas/04-app.png).
 *
 * Se importan uno por uno desde su archivo y se juntan aquí. Importar desde
 * `phosphor-react-native` a secas mete los 1,500 íconos al paquete: Metro no
 * descarta lo que no se usa. (Igual que en ID Gym.)
 *
 * Para agregar uno: búscalo en phosphoricons.com y súmalo abajo.
 */

export type { Icon, IconProps } from 'phosphor-react-native';

export { BedIcon as Bed } from 'phosphor-react-native/src/icons/Bed';
export { HouseIcon as House } from 'phosphor-react-native/src/icons/House';
export { MedalIcon as Medal } from 'phosphor-react-native/src/icons/Medal';
export { ShoppingCartIcon as ShoppingCart } from 'phosphor-react-native/src/icons/ShoppingCart';
export { StarIcon as Star } from 'phosphor-react-native/src/icons/Star';
export { StorefrontIcon as Storefront } from 'phosphor-react-native/src/icons/Storefront';
export { UserIcon as User } from 'phosphor-react-native/src/icons/User';
