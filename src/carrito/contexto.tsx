/**
 * El carrito: productos de UN negocio (docs/00-PLAN.md §4.5). Si se agrega de
 * otro negocio, quien llama pregunta antes si se vacía el anterior.
 *
 * Sobrevive a cerrar la app (AsyncStorage): en un parador de carretera es
 * normal armar el pedido, guardar el teléfono y volver al rato. No lleva nada
 * de la cuenta, así que no va en SecureStore.
 *
 * Nombre y precio se copian al agregar para poder pintar el carrito sin red.
 * El precio que vale es el que calcula el servidor al pedir; el carrito se
 * pone al día con el menú cada vez que se abre (`actualizar`).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import type { Negocio, Product } from '../api/types';

const CLAVE = 'sanpedro.carrito';

/** Lo que permite el contrato (docs/03-API.md §4). */
export const MAX_CANTIDAD = 20;
export const MAX_LINEAS = 30;

export interface LineaCarrito {
  producto: string;
  nombre: string;
  precio_cents: number;
  foto: string | null;
  cantidad: number;
  nota: string;
}

export interface Carrito {
  negocio: { uuid: string; nombre: string; parador: string };
  lineas: LineaCarrito[];
}

interface Acciones {
  carrito: Carrito | null;
  /** Ya se leyó lo guardado. */
  listo: boolean;
  /** Unidades en total. */
  piezas: number;
  total_cents: number;
  cantidadDe: (producto: string) => number;
  /** ¿Agregar de este negocio obliga a vaciar el carrito de otro? */
  esDeOtro: (negocio: string) => boolean;
  /** Agrega una unidad. Si el carrito era de otro negocio, lo reemplaza: pregunta antes. */
  agregar: (negocio: Pick<Negocio, 'uuid' | 'name' | 'parador'>, producto: Product) => void;
  cambiar: (producto: string, delta: number) => void;
  quitar: (producto: string) => void;
  /** Quita varios a la vez (`products_unavailable`). Devuelve los nombres que quitó. */
  quitarVarios: (productos: string[]) => string[];
  anotar: (producto: string, nota: string) => void;
  /** Nombre y precio al día con el menú; quita lo que ya no existe o se agotó. Devuelve los nombres quitados. */
  actualizar: (negocio: Negocio) => string[];
  vaciar: () => void;
}

const Contexto = createContext<Acciones | null>(null);

function limpio(c: Carrito | null): Carrito | null {
  return c && c.lineas.length > 0 ? c : null;
}

export function CarritoProvider({ children }: { children: ReactNode }) {
  const [carrito, setCarrito] = useState<Carrito | null>(null);
  const [listo, setListo] = useState(false);
  const ref = useRef<Carrito | null>(null);
  ref.current = carrito;

  useEffect(() => {
    AsyncStorage.getItem(CLAVE)
      .then((guardado) => {
        if (!guardado) return;
        const c = JSON.parse(guardado) as Carrito;
        // Lo que no tenga la forma esperada (otra versión de la app) se descarta.
        if (c?.negocio?.uuid && Array.isArray(c.lineas)) setCarrito(limpio(c));
      })
      .catch(() => undefined)
      .finally(() => setListo(true));
  }, []);

  /** Cambia el carrito y lo guarda. */
  const poner = useCallback((siguiente: Carrito | null) => {
    const c = limpio(siguiente);
    ref.current = c;
    setCarrito(c);
    (c ? AsyncStorage.setItem(CLAVE, JSON.stringify(c)) : AsyncStorage.removeItem(CLAVE)).catch(() => undefined);
  }, []);

  const conLineas = useCallback(
    (cambio: (lineas: LineaCarrito[]) => LineaCarrito[]) => {
      const c = ref.current;
      if (c) poner({ ...c, lineas: cambio(c.lineas) });
    },
    [poner],
  );

  const agregar = useCallback<Acciones['agregar']>(
    (negocio, producto) => {
      const c = ref.current;
      const base: Carrito =
        c && c.negocio.uuid === negocio.uuid ? c : { negocio: { uuid: negocio.uuid, nombre: negocio.name, parador: negocio.parador.slug }, lineas: [] };
      const ya = base.lineas.find((l) => l.producto === producto.uuid);

      if (ya) {
        poner({ ...base, lineas: base.lineas.map((l) => (l.producto === producto.uuid ? { ...l, cantidad: Math.min(MAX_CANTIDAD, l.cantidad + 1) } : l)) });
        return;
      }

      if (base.lineas.length >= MAX_LINEAS) return;

      poner({
        ...base,
        lineas: [...base.lineas, { producto: producto.uuid, nombre: producto.name, precio_cents: producto.price_cents, foto: producto.photo_url, cantidad: 1, nota: '' }],
      });
    },
    [poner],
  );

  const cambiar = useCallback<Acciones['cambiar']>(
    (producto, delta) =>
      conLineas((lineas) =>
        lineas
          .map((l) => (l.producto === producto ? { ...l, cantidad: Math.min(MAX_CANTIDAD, l.cantidad + delta) } : l))
          .filter((l) => l.cantidad > 0),
      ),
    [conLineas],
  );

  const quitar = useCallback<Acciones['quitar']>((producto) => conLineas((lineas) => lineas.filter((l) => l.producto !== producto)), [conLineas]);

  const quitarVarios = useCallback<Acciones['quitarVarios']>(
    (productos) => {
      const nombres = (ref.current?.lineas ?? []).filter((l) => productos.includes(l.producto)).map((l) => l.nombre);
      conLineas((lineas) => lineas.filter((l) => !productos.includes(l.producto)));
      return nombres;
    },
    [conLineas],
  );

  const anotar = useCallback<Acciones['anotar']>(
    (producto, nota) => conLineas((lineas) => lineas.map((l) => (l.producto === producto ? { ...l, nota: nota.slice(0, 200) } : l))),
    [conLineas],
  );

  const actualizar = useCallback<Acciones['actualizar']>(
    (negocio) => {
      const c = ref.current;
      if (!c || c.negocio.uuid !== negocio.uuid) return [];

      const menu = new Map<string, Product>();
      for (const cat of negocio.menu) for (const p of cat.products) menu.set(p.uuid, p);

      const quitados: string[] = [];
      let cambio = false;
      const lineas = c.lineas.flatMap((l) => {
        const p = menu.get(l.producto);
        if (!p || !p.available) {
          quitados.push(l.nombre);
          cambio = true;
          return [];
        }
        if (p.name !== l.nombre || p.price_cents !== l.precio_cents || p.photo_url !== l.foto) {
          cambio = true;
          return [{ ...l, nombre: p.name, precio_cents: p.price_cents, foto: p.photo_url }];
        }
        return [l];
      });

      if (cambio || c.negocio.nombre !== negocio.name) poner({ ...c, negocio: { ...c.negocio, nombre: negocio.name }, lineas });

      return quitados;
    },
    [poner],
  );

  const vaciar = useCallback(() => poner(null), [poner]);

  const valor = useMemo<Acciones>(() => {
    const lineas = carrito?.lineas ?? [];

    return {
      carrito,
      listo,
      piezas: lineas.reduce((s, l) => s + l.cantidad, 0),
      total_cents: lineas.reduce((s, l) => s + l.cantidad * l.precio_cents, 0),
      cantidadDe: (producto) => lineas.find((l) => l.producto === producto)?.cantidad ?? 0,
      esDeOtro: (negocio) => carrito !== null && carrito.negocio.uuid !== negocio,
      agregar,
      cambiar,
      quitar,
      quitarVarios,
      anotar,
      actualizar,
      vaciar,
    };
  }, [carrito, listo, agregar, cambiar, quitar, quitarVarios, anotar, actualizar, vaciar]);

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useCarrito(): Acciones {
  const c = useContext(Contexto);

  if (!c) throw new Error('useCarrito fuera de <CarritoProvider>');

  return c;
}
