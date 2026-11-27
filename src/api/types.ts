/**
 * Los tipos de la API, copiados de ParadorTuristico-WEB/docs/03-API.md, que es
 * la fuente de verdad. Si el contrato cambia, cambia allá y aquí en el mismo
 * trabajo.
 *
 * Campos que el contrato agregue después: opcionales aquí, porque la app y el
 * servidor se suben por separado.
 *
 * Dinero en centavos (`price_cents: 12000` = $120.00). Imágenes: URL absolutas
 * o `null`; antes de pintarlas pasan por `urlImagen` (src/config/server.ts).
 */

/** `GET /status`. */
export interface Status {
  app: string;
  version: string;
  /** ISO 8601 en UTC. */
  time: string;
}

/** `GET /config`: contacto general, redes y textos de la portada. Todo puede ser `null`. */
export interface ConfigGeneral {
  /** 10 dígitos: "4425381601". */
  phone: string | null;
  /** Con lada de país: "524425381601" → https://wa.me/524425381601. */
  whatsapp: string | null;
  email: string | null;
  /** URL completa. */
  facebook: string | null;
  instagram: string | null;
  tiktok: string | null;
  /** «Más que un descanso, una gran experiencia». */
  tagline: string | null;
  subtitle: string | null;
}

/** `GET /paradores` (cada elemento). */
export interface Parador {
  uuid: string;
  /** "san-juan-del-rio", "galeana". Es como viaja el parador en la API. */
  slug: string;
  name: string;
  city: string | null;
  state: string | null;
  address: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  /** «24 horas, todos los días». */
  hours_text: string | null;
  cover_url: string | null;
  /** Google Maps con la dirección (o el nombre si no hay dirección): «Cómo llegar». */
  maps_url: string;
}

/**
 * Los tipos de negocio que hoy conoce el contrato. Puede llegar otra clave en
 * el futuro: la app la trata como genérica, por eso el `string` al final.
 */
export type BusinessTypeKey =
  | 'restaurante'
  | 'comida_rapida'
  | 'cafeteria'
  | 'postres'
  | 'tienda'
  | 'minisuper'
  | 'gasolinera'
  | 'hotel'
  | (string & {});

export interface Photo {
  url: string;
  caption: string | null;
  album: string;
}

export interface BusinessSummary {
  uuid: string;
  slug: string;
  name: string;
  type: { key: BusinessTypeKey; name: string };
  description: string | null;
  /** «Interior del parador». */
  location_hint: string | null;
  cover_url: string | null;
  logo_url: string | null;
  /** Se puede pedir (fase 2). */
  accepts_orders: boolean;
  /** «Negocios destacados» del Inicio. */
  featured: boolean;
  /** Lo calcula el servidor en hora del centro de México; la app no lo recalcula. */
  open_now: boolean;
  /** «6:00 a. m. – 11:00 p. m.», «Abierto 24 horas», «Hoy cerrado». */
  hours_today: string;
}

/** `GET /paradores/{slug}`. */
export interface ParadorDetalle extends Parador {
  /** En el orden del panel; incluye al hotel. */
  businesses: BusinessSummary[];
  /** El negocio de tipo "hotel", si hay. */
  hotel: BusinessSummary | null;
  /** Hasta 8, exteriores primero. */
  photos: Photo[];
}

export interface Product {
  uuid: string;
  name: string;
  description: string | null;
  price_cents: number;
  photo_url: string | null;
  /** `false` = agotado hoy: se enseña, no se pide. */
  available: boolean;
  featured: boolean;
  /** De ejemplo (demo 1): nombre y precio inventados. El aviso es cosa del panel. */
  sample: boolean;
}

export interface RoomType {
  uuid: string;
  name: string;
  description: string | null;
  /** Personas. */
  capacity: number;
  features: string[];
  price_night_cents: number;
  photo_url: string | null;
  sample: boolean;
}

export interface HorarioDia {
  /** 0 = domingo. */
  weekday: number;
  /** «Lunes». */
  day: string;
  hours: string;
}

export interface CategoriaMenu {
  category: string;
  products: Product[];
}

/** `GET /negocios/{uuid}`. */
export interface Negocio extends BusinessSummary {
  parador: { slug: string; name: string };
  phone: string | null;
  /** Tiempo estimado de un pedido. */
  prep_minutes: number;
  /** «WiFi gratuito», «Estacionamiento»… (sobre todo el hotel). */
  amenities: string[];
  always_open: boolean;
  /** De lunes a domingo. */
  hours: HorarioDia[];
  photos: Photo[];
  /** Vacío si no tiene productos. */
  menu: CategoriaMenu[];
  /** «Platillos destacados». */
  featured_products: Product[];
  /** Solo el hotel; si no, []. */
  room_types: RoomType[];
  /** "14:00", solo el hotel. */
  check_in: string | null;
  check_out: string | null;
}

/** `GET /paradores/{slug}/galeria` (cada álbum). Solo salen los álbumes con fotos. */
export interface Album {
  key: string;
  name: string;
  photos: (Photo & { business: string | null })[];
}
