import { Medal } from '../../src/components/iconos';
import { Pronto } from '../../src/screens/pronto';

export default function Puntos() {
  return (
    <Pronto
      icono={Medal}
      titulo="Puntos"
      fase={5}
      detalle="Aquí vas a juntar puntos con tus compras y noches de hotel, y a canjearlos por beneficios."
    />
  );
}
