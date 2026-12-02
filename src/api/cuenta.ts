/**
 * La cuenta del cliente (fase 2). Una función por endpoint de
 * ParadorTuristico-WEB/docs/03-API.md §3.
 *
 * Solo correo y contraseña: Google y Apple esperan a que el servidor tenga sus
 * client IDs (y si se ofrece Google, Apple exige ofrecer Apple).
 */

import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { api } from './client';
import type { Account, CheckEmail, Session } from './types';

/** Con qué teléfono se entra: el servidor lo enseña en las sesiones de la cuenta. */
function dispositivo(): { device_name?: string; platform?: 'ios' | 'android' } {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return {};

  return { device_name: Device.modelName ?? undefined, platform: Platform.OS };
}

export const revisarCorreo = (email: string) => api.post<CheckEmail>('/auth/check-email', { email });

/** `409 email_taken` si ya hay cuenta con ese correo. */
export const registrarse = (datos: { full_name: string; email: string; password: string; phone?: string }) =>
  api.post<Session>('/auth/register', { ...datos, ...dispositivo() });

/** `401 invalid_credentials`; `429` tras 5 fallos (15 min). */
export const entrar = (email: string, password: string) => api.post<Session>('/auth/login', { email, password, ...dispositivo() });

/** Contesta igual exista o no la cuenta. */
export const olvideContrasena = (email: string) => api.post<{ sent: true }>('/auth/forgot-password', { email });

/** Cierra las demás sesiones de la cuenta. */
export const nuevaContrasena = (datos: { email: string; code: string; password: string }) =>
  api.post<{ reset: true }>('/auth/reset-password', datos);

export const salir = (refresh_token: string | null) => api.post<{ logged_out: true }>('/auth/logout', refresh_token ? { refresh_token } : {});

export const confirmarCorreo = (code: string) => api.post<{ account: Account }>('/auth/verify-email', { code });

export const reenviarCodigo = () => api.post<{ sent: boolean; already_verified: boolean }>('/auth/verify-email/resend');

export const yo = () => api.get<{ account: Account; needs_email_verification: boolean }>('/me');

export const editarCuenta = (cambios: { full_name?: string; phone?: string; home_parador?: string; promo_push?: boolean }) =>
  api.patch<{ account: Account }>('/me', cambios);

/** Anonimiza la cuenta; sus pedidos se quedan sin su nombre. */
export const borrarCuenta = () => api.delete<{ deleted: true }>('/me');

/** Se llama en cada arranque con sesión. */
export const registrarTelefono = (token: string, platform: 'ios' | 'android') => api.post<unknown>('/devices', { token, platform });

/** Al cerrar sesión, antes del logout. */
export const darDeBajaTelefono = (token: string) => api.delete<unknown>('/devices', { token });
