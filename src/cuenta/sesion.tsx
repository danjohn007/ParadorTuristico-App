/**
 * La sesión del cliente: quién es, si le falta confirmar el correo, entrar y
 * salir. La app se usa sin cuenta (el catálogo es público); la cuenta se pide
 * para pedir y para ver tus pedidos.
 *
 * Copiado de ID Gym (src/auth/session.tsx, 2026-11-27) sin dos pasos ni «Ya
 * soy socio». Lo que se conservó a propósito es cómo se porta sin señal: en
 * carretera eso es lo normal, y no debe sacar a nadie de su cuenta.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { clearTokens, currentRefreshToken, loadTokens, saveTokens, setSessionExpiredHandler } from '../api/client';
import { borrarCuenta, editarCuenta, salir, yo } from '../api/cuenta';
import type { Account, Session } from '../api/types';
import { useParadorElegido } from '../parador/contexto';
import { darDeBajaAvisos, registrarAvisos, useAbrirAvisos } from './push';

interface Estado {
  /** Mientras es true no se decide nada: aún se lee el token guardado. */
  cargando: boolean;
  /**
   * Hay sesión guardada pero no se pudo preguntar quién es (sin red, el
   * servidor no contestó). NO es «no hay sesión».
   */
  sinConexion: boolean;
  cuenta: Account | null;
}

interface Acciones {
  /** Guarda lo que devolvió login o registro, y entra. */
  iniciar: (sesion: Session) => Promise<void>;
  cerrar: () => Promise<void>;
  /** `DELETE /me` y cerrar la sesión en el teléfono. Lanza si el servidor no la borró. */
  borrar: () => Promise<void>;
  /** Vuelve a preguntar quién es (`GET /me`). */
  recargar: () => Promise<void>;
  /** Reemplaza la cuenta en memoria tras editarla o confirmar el correo. */
  setCuenta: (cuenta: Account) => void;
}

const SIN_SESION: Estado = { cargando: false, sinConexion: false, cuenta: null };

const Contexto = createContext<(Estado & Acciones) | null>(null);

export function SesionProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>({ cargando: true, sinConexion: false, cuenta: null });
  const montado = useRef(true);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  const preguntar = useCallback(async () => {
    const { account } = await yo();

    // En cada arranque con sesión: si no, tras reinstalar o renovar el token
    // de push, el teléfono se queda sin avisos.
    void registrarAvisos();

    if (montado.current) setEstado({ cargando: false, sinConexion: false, cuenta: account });
  }, []);

  useEffect(() => {
    let cancelado = false;

    void (async () => {
      setSessionExpiredHandler(() => {
        if (montado.current) setEstado(SIN_SESION);
      });

      const hayToken = await loadTokens();
      if (cancelado) return;

      if (!hayToken) {
        setEstado(SIN_SESION);
        return;
      }

      try {
        await preguntar();
      } catch (e) {
        // ⚠ SIN SEÑAL NO SE CIERRA LA SESIÓN. Solo se tiran los tokens si el
        // servidor CONTESTA que no valen.
        const status = (e as { status?: number }).status;

        if (cancelado || !montado.current) return;

        if (status === 401 || status === 403) {
          await clearTokens();
          setEstado(SIN_SESION);
        } else {
          setEstado((antes) => ({ ...antes, cargando: false, sinConexion: true }));
        }
      }
    })();

    return () => {
      cancelado = true;
    };
  }, [preguntar]);

  const iniciar = useCallback(async (sesion: Session) => {
    await saveTokens(sesion.tokens);
    setEstado({ cargando: false, sinConexion: false, cuenta: sesion.account });

    // Sin `await`: no puede retrasar la entrada, y nunca lanza.
    void registrarAvisos();
  }, []);

  const olvidar = useCallback(async () => {
    await clearTokens();
    if (montado.current) setEstado(SIN_SESION);
  }, []);

  const cerrar = useCallback(async () => {
    // Antes de tirar los tokens: `DELETE /devices` necesita la sesión.
    await darDeBajaAvisos();

    try {
      await salir(currentRefreshToken());
    } catch {
      // Si el servidor no contesta, la sesión se cierra igual en el teléfono.
    }

    await olvidar();
  }, [olvidar]);

  const borrar = useCallback(async () => {
    await darDeBajaAvisos();
    await borrarCuenta();
    await olvidar();
  }, [olvidar]);

  const setCuenta = useCallback((cuenta: Account) => {
    setEstado((antes) => ({ ...antes, cuenta }));
  }, []);

  const valor = useMemo(
    () => ({ ...estado, iniciar, cerrar, borrar, recargar: preguntar, setCuenta }),
    [estado, iniciar, cerrar, borrar, preguntar, setCuenta],
  );

  return (
    <Contexto.Provider value={valor}>
      <SincronizarParador />
      <AbrirAvisos />
      {children}
    </Contexto.Provider>
  );
}

export function useSesion() {
  const c = useContext(Contexto);

  if (!c) throw new Error('useSesion fuera de <SesionProvider>');

  return c;
}

/**
 * El parador elegido en el teléfono se guarda también en la cuenta
 * (`home_parador`): al entrar y cada vez que se cambia. Si falla no pasa nada:
 * se intenta otra vez en el siguiente cambio.
 */
function SincronizarParador() {
  const { slug } = useParadorElegido();
  const { cuenta, setCuenta } = useSesion();
  const enviado = useRef<string | null>(null);

  const actual = cuenta?.home_parador ?? null;
  const uuid = cuenta?.uuid ?? null;

  useEffect(() => {
    if (!uuid || !slug || actual === slug || enviado.current === `${uuid}:${slug}`) return;

    enviado.current = `${uuid}:${slug}`;
    editarCuenta({ home_parador: slug }).then(
      (r) => setCuenta(r.account),
      () => {
        enviado.current = null;
      },
    );
  }, [uuid, slug, actual, setCuenta]);

  return null;
}

function AbrirAvisos() {
  const { cuenta } = useSesion();
  useAbrirAvisos(cuenta !== null);
  return null;
}
