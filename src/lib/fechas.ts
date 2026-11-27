/**
 * Fechas de calendario («YYYY-MM-DD») para el hotel: llegada y salida son días
 * del centro de México, sin hora (docs/03-API.md §5).
 *
 * Se cuentan en UTC a propósito: con días sin hora, la zona del teléfono no
 * mueve nada. «Hoy» sí depende de la hora: es el día en el parador (UTC−6,
 * como en src/lib/formato.ts), no el del teléfono de quien viaja.
 */

const UTC_MEXICO = -6;

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function aFecha(ymd: string): Date {
  const [a, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

function aTexto(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

/** El día de hoy en el parador. */
export function hoyEnMexico(ahora: Date = new Date()): string {
  return aTexto(new Date(ahora.getTime() + UTC_MEXICO * 3600_000));
}

export function sumarDias(ymd: string, dias: number): string {
  const d = aFecha(ymd);
  d.setUTCDate(d.getUTCDate() + dias);
  return aTexto(d);
}

/** Noches de `desde` a `hasta` (negativo si `hasta` va antes). */
export function nochesEntre(desde: string, hasta: string): number {
  return Math.round((aFecha(hasta).getTime() - aFecha(desde).getTime()) / 86_400_000);
}

/** «jue 10 dic». */
export function diaCorto(ymd: string): string {
  const d = aFecha(ymd);
  return `${DIAS_CORTOS[d.getUTCDay()]} ${d.getUTCDate()} ${MESES_CORTOS[d.getUTCMonth()]}`;
}

/** «jueves 10 de diciembre». Con el año si no es el de `hoy`. */
export function diaLargo(ymd: string, hoy: string = hoyEnMexico()): string {
  const d = aFecha(ymd);
  const anio = d.getUTCFullYear() !== aFecha(hoy).getUTCFullYear() ? ` de ${d.getUTCFullYear()}` : '';
  return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}${anio}`;
}

/** «Diciembre 2026». */
export function nombreMes(anio: number, mes: number): string {
  const n = MESES[mes];
  return `${n.charAt(0).toUpperCase()}${n.slice(1)} ${anio}`;
}

/** Los días de un mes como cuadrícula de semanas que empiezan en lunes; `null` = hueco. */
export function semanasDelMes(anio: number, mes: number): (string | null)[][] {
  const primero = new Date(Date.UTC(anio, mes, 1));
  const total = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
  const hueco = (primero.getUTCDay() + 6) % 7; // lunes = 0

  const celdas: (string | null)[] = Array.from({ length: hueco }, () => null);
  for (let dia = 1; dia <= total; dia++) celdas.push(aTexto(new Date(Date.UTC(anio, mes, dia))));
  while (celdas.length % 7 !== 0) celdas.push(null);

  const semanas: (string | null)[][] = [];
  for (let i = 0; i < celdas.length; i += 7) semanas.push(celdas.slice(i, i + 7));
  return semanas;
}

/** «1 noche», «3 noches». */
export function noches(n: number): string {
  return n === 1 ? '1 noche' : `${n} noches`;
}
