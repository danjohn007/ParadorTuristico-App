/**
 * Cargar algo del servidor con sus tres estados: cargando, error y listo.
 *
 * Lo último que llegó de cada `clave` se queda en memoria: al volver a una
 * pantalla se enseña al instante y se vuelve a pedir por detrás, para que un
 * cambio de precio en el panel aparezca sin cerrar la app (docs/09-FASES.md,
 * «Terminada cuando» de la fase 1).
 */

import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError } from '../api/client';

const memoria = new Map<string, unknown>();

export interface Carga<T> {
  data: T | null;
  error: ApiError | null;
  /** Primera carga, sin nada que enseñar todavía. */
  cargando: boolean;
  /** «Reintentar» y jalar para actualizar. */
  recargar: () => void;
  /** Se está volviendo a pedir con algo ya en pantalla. */
  actualizando: boolean;
}

function comoApiError(e: unknown): ApiError {
  if (e instanceof ApiError) return e;

  return new ApiError(0, 'app_error', e instanceof Error ? e.message : 'Algo salió mal.');
}

/** Con `clave` nula no se pide nada (por ejemplo, mientras no hay parador elegido). */
export function useCarga<T>(clave: string | null, cargar: () => Promise<T>): Carga<T> {
  const [data, setData] = useState<T | null>(() => (clave ? ((memoria.get(clave) as T | undefined) ?? null) : null));
  const [error, setError] = useState<ApiError | null>(null);
  const [pidiendo, setPidiendo] = useState(clave !== null);
  const [vuelta, setVuelta] = useState(0);

  // La función cambia en cada render; lo que manda es la clave.
  const cargarRef = useRef(cargar);
  cargarRef.current = cargar;

  useEffect(() => {
    if (!clave) {
      setData(null);
      setPidiendo(false);
      return;
    }

    let vigente = true;
    const previo = memoria.get(clave) as T | undefined;

    setData(previo ?? null);
    setError(null);
    setPidiendo(true);

    cargarRef.current().then(
      (r) => {
        if (!vigente) return;
        memoria.set(clave, r);
        setData(r);
        setPidiendo(false);
      },
      (e: unknown) => {
        if (!vigente) return;
        setError(comoApiError(e));
        setPidiendo(false);
      },
    );

    return () => {
      vigente = false;
    };
  }, [clave, vuelta]);

  const recargar = useCallback(() => setVuelta((v) => v + 1), []);

  return {
    data,
    // Con datos viejos en pantalla, un error al actualizar no los tapa.
    error: data ? null : error,
    cargando: pidiendo && data === null,
    actualizando: pidiendo && data !== null,
    recargar,
  };
}
