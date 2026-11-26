/**
 * Una pestaña cuyo contenido todavía no existe. Dice en qué fase llega y qué va
 * a tener, en vez de enseñar una pantalla en blanco (ParadorTuristico-WEB/docs/09-FASES.md).
 */

import type { Icon } from '../components/iconos';
import { EstadoVacio, Pantalla } from '../components/pantalla';

export function Pronto({ icono, titulo, fase, detalle }: { icono: Icon; titulo: string; fase: number; detalle: string }) {
  return (
    <Pantalla fija>
      <EstadoVacio icono={icono} titulo={titulo} texto={`Llega en la fase ${fase}`} detalle={detalle} />
    </Pantalla>
  );
}
