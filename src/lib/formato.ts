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
