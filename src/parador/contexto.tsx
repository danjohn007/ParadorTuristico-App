/**
 * En qué parador está la persona. Se elige la primera vez, se guarda en el
 * teléfono y todo lo demás se filtra por él (docs/00-PLAN.md §3, «Un solo
 * sistema»). Se cambia desde Inicio y desde Perfil.
 *
 * Solo se guarda el `slug`: nombre, fotos y negocios vienen siempre de la API.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { obtenerConfig, obtenerParador } from '../api/catalogo';
import { getItem, setItem } from '../api/storage';
import { useCarga } from '../lib/useCarga';

const CLAVE = 'sanpedro.parador';

interface ParadorElegido {
  /** `null` mientras no se elige. */
  slug: string | null;
  /** Ya se leyó lo guardado en el teléfono. */
  listo: boolean;
  elegir: (slug: string) => Promise<void>;
}

const Contexto = createContext<ParadorElegido | null>(null);

export function ParadorProvider({ children }: { children: ReactNode }) {
  const [slug, setSlug] = useState<string | null>(null);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    void getItem(CLAVE).then((guardado) => {
      setSlug(guardado);
      setListo(true);
    });
  }, []);

  const elegir = useCallback(async (nuevo: string) => {
    setSlug(nuevo);
    try {
      await setItem(CLAVE, nuevo);
    } catch {
      // Si el teléfono no deja guardar, se queda elegido mientras la app siga abierta.
    }
  }, []);

  const valor = useMemo(() => ({ slug, listo, elegir }), [slug, listo, elegir]);

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useParadorElegido(): ParadorElegido {
  const c = useContext(Contexto);

  if (!c) throw new Error('useParadorElegido fuera de <ParadorProvider>');

  return c;
}

/** El parador elegido con sus negocios, su hotel y sus fotos (`GET /paradores/{slug}`). */
export function useParador() {
  const { slug } = useParadorElegido();

  return useCarga(slug ? `parador:${slug}` : null, () => obtenerParador(slug as string));
}

/** Contacto general, redes y textos de la portada (`GET /config`). */
export function useConfig() {
  return useCarga('config', obtenerConfig);
}
