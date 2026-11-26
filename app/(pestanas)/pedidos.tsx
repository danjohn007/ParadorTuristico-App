import { ShoppingCart } from '../../src/components/iconos';
import { Pronto } from '../../src/screens/pronto';

export default function Pedidos() {
  return (
    <Pronto
      icono={ShoppingCart}
      titulo="Pedidos"
      fase={2}
      detalle="Aquí vas a pedir en los negocios del parador para recoger o a tu habitación, y a seguir tu pedido."
    />
  );
}
