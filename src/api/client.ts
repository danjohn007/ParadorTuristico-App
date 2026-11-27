/**
 * Cliente HTTP.
 *
 * Toda petición al servidor pasa por aquí: las pantallas no saben nada de
 * cabeceras, envolturas ni renovación de tokens.
 *
 * Copiado de ID Gym (2026-11-26), que lo tomó de Fumigación y Home FIX: una sola
 * renovación de token a la vez, y no cerrar la sesión por falta de señal. Se le
 * quitó lo del QR de acceso y el reloj del gimnasio.
 *
 * El sobre `{ ok, data, meta, error }`, `POST /auth/refresh` y la cabecera
 * `X-HTTP-Method-Override` son los del núcleo de ID Gym, que ParadorTuristico-WEB
 * copia en la fase 0. El contrato es ParadorTuristico-WEB/docs/03-API.md; los
 * tipos están en ./types.ts y una función por endpoint en ./catalogo.ts,
 * ./cuenta.ts y ./pedidos.ts.
 */

import { API_BASE_URL, APP_VERSION } from '../config/server';
import { getItem, removeItem, setItem } from './storage';

const ACCESS_KEY = 'sanpedro.access_token';
const REFRESH_KEY = 'sanpedro.refresh_token';

/** Respuesta del servidor: { ok: true, data, meta? } o { ok: false, error }. */
interface Envelope<T> {
  ok: boolean;
  data?: T;
  meta?: Record<string, unknown>;
  error?: { code: string; message: string; fields?: Record<string, string> };
}

/**
 * Error de API con el `code` estable del contrato.
 *
 * El `code` es lo que se debe mirar en el código; el `message` es texto para la
 * persona y puede cambiar sin avisar.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string>;
  /** Lo que el servidor manda para poder ACTUAR sobre el error, no solo pintarlo. */
  readonly extra: Record<string, unknown>;

  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}, extra: Record<string, unknown> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
    this.extra = extra;
  }

  /** ¿Es un problema de red, no del servidor? */
  get isNetwork(): boolean {
    return this.code === 'network_error';
  }
}

const SIN_RED = 'No pudimos conectar con el servidor. Revisa tu conexión.';

// ---------------------------------------------------------------------------
//  Tokens
// ---------------------------------------------------------------------------

let accessToken: string | null = null;
let refreshToken: string | null = null;

/** Se llama una vez al arrancar, antes de pintar nada que dependa de la sesión. */
export async function loadTokens(): Promise<boolean> {
  accessToken = await getItem(ACCESS_KEY);
  refreshToken = await getItem(REFRESH_KEY);

  return accessToken !== null;
}

export async function saveTokens(tokens: { access_token: string; refresh_token: string }): Promise<void> {
  accessToken = tokens.access_token;
  refreshToken = tokens.refresh_token;

  await setItem(ACCESS_KEY, tokens.access_token);
  await setItem(REFRESH_KEY, tokens.refresh_token);
}

export async function clearTokens(): Promise<void> {
  accessToken = null;
  refreshToken = null;

  await removeItem(ACCESS_KEY);
  await removeItem(REFRESH_KEY);
}

export function hasSession(): boolean {
  return accessToken !== null;
}

/** Para `POST /auth/logout`, que revoca este refresh token y no los de otros teléfonos. */
export function currentRefreshToken(): string | null {
  return refreshToken;
}

/**
 * Qué hacer cuando la sesión muere sin arreglo posible. Lo pone el proveedor
 * de sesión (src/cuenta/sesion.tsx). Vive aquí como callback para que este archivo no dependa
 * de React ni del router.
 */
let onSessionExpired: (() => void) | null = null;

export function setSessionExpiredHandler(handler: () => void): void {
  onSessionExpired = handler;
}

// ---------------------------------------------------------------------------
//  Renovación de token — una sola a la vez
// ---------------------------------------------------------------------------

/**
 * Si tres peticiones caducan a la vez, tienen que compartir UNA sola renovación.
 * Sin esto se disparan tres `/auth/refresh` con el mismo token; el servidor
 * rota en la primera y las otras dos llegan con un token ya revocado, y la
 * sesión se cierra sola.
 */
let refreshInFlight: Promise<RefreshOutcome> | null = null;

/**
 *  · `renewed`  — hay tokens nuevos.
 *  · `rejected` — el servidor CONTESTÓ que ese refresh ya no vale. Solo esto
 *    cierra la sesión.
 *  · `unreachable` — sin red, un 5xx, un 429, HTML de un proxy. La sesión NO se
 *    cierra: abrir la app sin señal no debe sacar a nadie de su cuenta.
 */
type RefreshOutcome = 'renewed' | 'rejected' | 'unreachable';

async function refreshSession(): Promise<RefreshOutcome> {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async (): Promise<RefreshOutcome> => {
    if (!refreshToken) {
      return 'rejected';
    }

    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: baseHeaders(false),
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      type RefreshBody = Envelope<{ tokens: { access_token: string; refresh_token: string } }>;

      let body: RefreshBody | null = null;

      try {
        body = (await response.json()) as RefreshBody;
      } catch {
        body = null;
      }

      if (response.ok && body?.ok && body.data?.tokens) {
        await saveTokens(body.data.tokens);
        return 'renewed';
      }

      // Un 4xx con respuesta del API es un «no» del servidor. Un 5xx, un 429
      // o algo que ni siquiera es JSON es que no se pudo preguntar.
      const answered = body !== null && response.status >= 400 && response.status < 500;

      return answered && response.status !== 408 && response.status !== 429 ? 'rejected' : 'unreachable';
    } catch {
      return 'unreachable';
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

// ---------------------------------------------------------------------------
//  Petición
// ---------------------------------------------------------------------------

function baseHeaders(multipart: boolean): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-App-Version': APP_VERSION,
    'Accept-Language': 'es-MX',
  };

  // Con FormData, el Content-Type lo pone fetch solo, con el boundary del
  // multipart: si lo fijamos a mano el servidor no encuentra las partes.
  if (!multipart) {
    headers['Content-Type'] = 'application/json';
  }

  return headers;
}

type Query = Record<string, string | number | boolean | undefined | null>;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Query;
  /** Uso interno: evita reintentar en bucle tras renovar el token. */
  retrying?: boolean;
  /** El body ya es un FormData listo para mandar tal cual. */
  multipart?: boolean;
}

function buildUrl(path: string, query?: Query): string {
  const url = `${API_BASE_URL}${path}`;

  if (!query) {
    return url;
  }

  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, String(value));
    }
  }

  const qs = params.toString();

  return qs ? `${url}?${qs}` : url;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  perPage: number;
  meta: Record<string, unknown>;
}

/** Igual que `request`, pero conserva el bloque `meta` de los listados paginados. */
export async function requestPaged<T>(path: string, query?: Query): Promise<Paged<T>> {
  const envelope = await requestRaw<T[]>(path, { method: 'GET', query });
  const meta = (envelope.meta ?? {}) as { total?: number; page?: number; per_page?: number };

  return {
    items: envelope.data ?? [],
    total: meta.total ?? 0,
    page: meta.page ?? 1,
    perPage: meta.per_page ?? 20,
    meta: envelope.meta ?? {},
  };
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return (await requestRaw<T>(path, options)).data as T;
}

async function requestRaw<T>(path: string, options: RequestOptions = {}): Promise<Envelope<T>> {
  const { method = 'GET', body, query, retrying = false, multipart = false } = options;

  if (!API_BASE_URL) {
    // Un build de release sin `extra.apiUrl` (src/config/server.ts).
    throw new ApiError(0, 'no_server', 'La app no tiene servidor configurado.');
  }

  const headers = baseHeaders(multipart);

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  /*
    PATCH, PUT y DELETE viajan como POST con `X-HTTP-Method-Override`: hay
    hostings de cPanel cuyo firewall (ModSecurity) tira los métodos que no son
    GET ni POST con un 403 en HTML, sin que la petición llegue a PHP.
  */
  let metodoReal: string = method;

  if (method === 'PATCH' || method === 'PUT' || method === 'DELETE') {
    headers['X-HTTP-Method-Override'] = method;
    metodoReal = 'POST';
  }

  let response: Response;

  try {
    response = await fetch(buildUrl(path, query), {
      method: metodoReal,
      headers,
      body: body === undefined ? undefined : multipart ? (body as FormData) : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'network_error', SIN_RED);
  }

  let payload: Envelope<T> | null = null;

  try {
    payload = (await response.json()) as Envelope<T>;
  } catch {
    // Un 500 de PHP puede llegar como HTML en vez de JSON.
    payload = null;
  }

  if (response.ok && payload?.ok) {
    return payload;
  }

  const code = payload?.error?.code ?? 'server_error';

  // Sin JSON, el código HTTP es lo único que queda: va entre paréntesis para
  // que un reporte de una línea ya diga dónde mirar.
  const message = payload?.error?.message ?? `Algo salió mal. Inténtalo de nuevo. (HTTP ${response.status})`;

  // Que el access token caduque a media sesión es lo NORMAL: se renueva y se
  // reintenta sin que nadie se entere.
  if (response.status === 401 && !retrying && refreshToken) {
    const outcome = await refreshSession();

    if (outcome === 'renewed') {
      return requestRaw<T>(path, { ...options, retrying: true });
    }

    if (outcome === 'unreachable') {
      // Los tokens se quedan: cuando vuelva la red, la próxima petición renueva.
      throw new ApiError(0, 'network_error', SIN_RED);
    }

    await clearTokens();
    onSessionExpired?.();
  }

  // Lo que no es `code`, `message` ni `fields` son datos para actuar.
  const { code: _c, message: _m, fields: _f, ...extra } = payload?.error ?? {};

  throw new ApiError(response.status, code, message, payload?.error?.fields ?? {}, extra as Record<string, unknown>);
}

export const api = {
  get: <T>(path: string, query?: Query) => request<T>(path, { method: 'GET', query }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  delete: <T>(path: string, body?: unknown) => request<T>(path, { method: 'DELETE', body }),
  /** Sube un FormData tal cual: fotos de tickets, cualquier archivo. */
  postMultipart: <T>(path: string, form: FormData) => request<T>(path, { method: 'POST', body: form, multipart: true }),
};
