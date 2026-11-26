import { User } from '../../src/components/iconos';
import { Pronto } from '../../src/screens/pronto';

export default function Perfil() {
  return (
    <Pronto
      icono={User}
      titulo="Perfil"
      fase={2}
      detalle="Aquí vas a crear tu cuenta y ver tus datos, pedidos, reservaciones y facturas."
    />
  );
}
