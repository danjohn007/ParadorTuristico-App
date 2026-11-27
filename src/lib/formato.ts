/**
 * Cómo se escriben precios, teléfonos y enlaces de contacto.
 *
 * El dinero llega en centavos (docs/03-API.md §1) y se pinta sin `Intl`: no
 * todos los Android traen los datos de idioma completos en Hermes.
 */

/** 12000 → «$120.00»; 185050 → «$1,850.50». */
export function pesos(centavos: number): string {
  const negativo = centavos < 0;
  const abs = Math.abs(Math.round(centavos));
  const enteros = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const decimales = (abs % 100).toString().padStart(2, '0');

  return `${negativo ? '-' : ''}$${enteros}.${decimales}`;
}

/** "4425381601" → «442 538 1601». Si no son 10 dígitos, tal cual. */
export function telefono(numero: string): string {
  const d = numero.replace(/\D/g, '');

  return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : numero;
}

export function enlaceTelefono(numero: string): string {
  return `tel:${numero.replace(/[^\d+]/g, '')}`;
}

/** El WhatsApp llega con lada de país ("524425381601"); `wa.me` abre la app o el navegador. */
export function enlaceWhatsApp(numero: string, mensaje?: string): string {
  const base = `https://wa.me/${numero.replace(/\D/g, '')}`;

  return mensaje ? `${base}?text=${encodeURIComponent(mensaje)}` : base;
}

/** «1 persona», «4 personas». */
export function personas(n: number): string {
  return n === 1 ? '1 persona' : `${n} personas`;
}

/** Para buscar sin que importen acentos ni mayúsculas: «Cafetería» y «cafeteria» son lo mismo. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

// ---------------------------------------------------------------------------
//  Horas en hora del centro de México
// ---------------------------------------------------------------------------

/**
 * El centro de México es UTC−6 todo el año desde octubre de 2022 (se quitó el
 * horario de verano). Se calcula a mano, sin `Intl` ni zona del teléfono: quien
 * viaja con el celular en otra zona ve la hora del parador, que es la que
 * importa para recoger.
 */
const UTC_MEXICO = -6;

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function enMexico(iso: string): Date | null {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : new Date(t + UTC_MEXICO * 3600_000);
}

/** "2026-11-27T18:05:00Z" → «12:05 p. m.». */
export function hora(iso: string | null | undefined): string {
  const d = iso ? enMexico(iso) : null;
  if (!d) return '';

  const h = d.getUTCHours();
  const m = d.getUTCMinutes().toString().padStart(2, '0');

  // Con espacios que no se parten: «12:08 p.» en un renglón y «m.» en otro no se lee.
  return `${h % 12 === 0 ? 12 : h % 12}:${m} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

/** «Hoy, 12:05 p. m.», «Ayer, 9:10 a. m.» o «25 nov, 9:10 a. m.». */
export function fechaHora(iso: string | null | undefined, ahora: Date = new Date()): string {
  const d = iso ? enMexico(iso) : null;
  if (!d) return '';

  const hoy = new Date(ahora.getTime() + UTC_MEXICO * 3600_000);
  const dia = (x: Date) => Math.floor(x.getTime() / 86_400_000);
  const diferencia = dia(hoy) - dia(d);

  const cuando =
    diferencia === 0
      ? 'Hoy'
      : diferencia === 1
        ? 'Ayer'
        : `${d.getUTCDate()} ${MESES[d.getUTCMonth()]}${d.getUTCFullYear() !== hoy.getUTCFullYear() ? ` ${d.getUTCFullYear()}` : ''}`;

  return `${cuando}, ${hora(iso)}`;
}

/** «1 producto», «3 productos». */
export function productos(n: number): string {
  return n === 1 ? '1 producto' : `${n} productos`;
}
