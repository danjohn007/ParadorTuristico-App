/**
 * La marca SanPedro: todos los colores, letras y medidas de la app viven aquí y
 * en ningún otro lado (ParadorTuristico-WEB/docs/01-PANTALLAS.md, «Marca»).
 *
 * Los colores se midieron del PNG del logotipo (2026-11-26). Cuando llegue el
 * vectorial se confirman aquí. Solo modo claro, como las capturas.
 */

import type { TextStyle } from 'react-native';

export const colors = {
  /** Rojo SanPedro: botones, pestaña activa, texto rojo. Blanco encima da 5.1:1. */
  primary: '#DD0613',
  /**
   * El rojo puro del logotipo. Solo adornos e íconos grandes: con texto blanco
   * encima da 4.2:1 y no alcanza para leer.
   */
  primaryAdorno: '#F80615',
  onPrimary: '#FFFFFF',
  /** Carbón: texto y fondos oscuros. */
  ink: '#1E1F21',
  /** Texto secundario. 5.3:1 sobre blanco, 4.9:1 sobre `surface`. */
  muted: '#6B6B6E',
  bg: '#FFFFFF',
  /** Tarjetas y áreas hundidas. */
  surface: '#F5F5F5',
  border: '#E6E6E6',
  /** Velo sobre las fotos para que el texto blanco se lea. */
  velo: 'rgba(30, 31, 33, 0.55)',
  /** Fondo del contador de fotos sobre una foto. */
  veloFuerte: 'rgba(30, 31, 33, 0.7)',
  /** Botones y etiquetas blancos encima de una foto (la flecha de regresar). */
  blancoSobreFoto: 'rgba(255, 255, 255, 0.94)',
  // Solo para estados (Confirmada, En preparación, Cancelada). Fase 2.
  success: '#15803D',
  warning: '#B45309',
  danger: '#B91C1C',
  /** Fondo de «¡Tu pedido está listo!» en el Inicio. */
  exitoSuave: '#EAF6EE',
} as const;

export type Colors = typeof colors;

// ---------------------------------------------------------------------------
//  Tipografía
// ---------------------------------------------------------------------------

/**
 * Montserrat: es la sans geométrica de Google Fonts que más se parece a la
 * palabra «SanPedro» del logotipo (redonda, de trazo grueso) y a la letra de
 * las capturas, y trae todos los pesos y acentos que se ocupan.
 *
 * Son los nombres con los que `useFonts` registra cada peso en app/_layout.tsx:
 * si se cambia uno allá, se cambia aquí.
 */
export const fonts = {
  regular: 'Montserrat_400Regular',
  medium: 'Montserrat_500Medium',
  semibold: 'Montserrat_600SemiBold',
  bold: 'Montserrat_700Bold',
} as const;

/** 12 · 14 · 16 · 18 · 22 · 28. */
export const size = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 22,
  h1: 28,
} as const;

/** Para cifras: que los precios y los puntos no bailen. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

// ---------------------------------------------------------------------------
//  Forma
// ---------------------------------------------------------------------------

/** Escala de 4. */
export const space = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  6: 24,
  8: 32,
  12: 48,
} as const;

/** Margen lateral de las pantallas. */
export const GUTTER = 20;

export const radius = {
  control: 10,
  card: 16,
  pill: 999,
} as const;

/** Lo mínimo que mide algo que se toca. */
export const TOUCH = 48;
