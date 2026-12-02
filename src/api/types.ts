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
  /** Fase 4: si se puede pagar con tarjeta. Sin el campo (servidor viejo), no. */
  card_payments?: { orders: boolean; reservations: boolean };
  /** Fase 4b: si se puede pagar con PayPal. Sin el campo, no. */
  paypal_payments?: { orders: boolean; reservations: boolean };
  /** Fase 5: cómo se ganan y valen los puntos. Sin el campo, no hay puntos. */
  loyalty?: { enabled: boolean; cents_per_point: number; point_value_cents: number; max_discount_percent: number };
  /** Fase 7: las páginas legales del sitio. Sin el campo (servidor viejo), no se enlazan. */
  legal?: { privacy_url: string; terms_url: string; delete_account_url: string; updated_on: string };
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
  /** Fase 5: las promociones vigentes hoy. */
  promotions?: Promocion[];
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
  /**
   * Lleva pedidos a la habitación: true solo si el negocio lo hace Y su
   * parador tiene hotel. Opcional: un servidor anterior no lo manda, y sin él
   * solo se ofrece «Para recoger».
   */
  accepts_room_delivery?: boolean;
}

/** `GET /paradores/{slug}/galeria` (cada álbum). Solo salen los álbumes con fotos. */
export interface Album {
  key: string;
  name: string;
  photos: (Photo & { business: string | null })[];
}

// ---------------------------------------------------------------------------
//  Cuenta del cliente (fase 2, docs/03-API.md §3)
// ---------------------------------------------------------------------------

export interface Account {
  uuid: string;
  full_name: string;
  email: string;
  /** 10 dígitos. */
  phone: string | null;
  email_verified: boolean;
  /** `false` = entró con Google o Apple. */
  has_password: boolean;
  /** Slug del último parador que eligió. */
  home_parador: string | null;
  /** Fase 7: aceptó recibir promociones por push. Sin el campo (servidor viejo), no. */
  promo_push?: boolean;
}

// ---------------------------------------------------------------------------
//  Fase 7 · Avisos y textos legales (docs/03-API.md §9)
// ---------------------------------------------------------------------------

/** Un aviso de `GET /avisos`: lo mismo que llegó por push. */
export interface Aviso {
  id: number;
  /** `order`, `reservation`, `invoice`, `promo`… */
  kind: string;
  title: string;
  body: string;
  /** Lo que abre la pantalla: `{ type, order | reservation | invoice | promotion }`. */
  data: Record<string, unknown>;
  read: boolean;
  /** ISO en UTC. */
  created_at: string;
}

export interface Avisos {
  items: Aviso[];
  unread: number;
}

/** `GET /legal/{doc}`. */
export interface DocumentoLegal {
  key: 'privacidad' | 'terminos';
  title: string;
  /** YYYY-MM-DD. */
  updated_on: string;
  /** La misma página en el sitio. */
  url: string;
  /** `h` subtítulo, `p` párrafo, `li` punto de una lista. */
  blocks: { type: 'h' | 'p' | 'li'; text: string }[];
}

export interface Tokens {
  access_token: string;
  refresh_token: string;
  /** Segundos. */
  expires_in: number;
}

/** Lo que contestan `register`, `login`, `social` y `refresh`. */
export interface Session {
  account: Account;
  tokens: Tokens;
  needs_email_verification: boolean;
}

/** `POST /auth/check-email`. */
export interface CheckEmail {
  exists: boolean;
  next: 'login' | 'register';
}

// ---------------------------------------------------------------------------
//  Pedidos (fase 2, docs/03-API.md §4)
// ---------------------------------------------------------------------------

/** `pending_payment` (fase 4): pidió con tarjeta y todavía no paga; el negocio aún no lo ve. */
export type OrderStatus = 'pending_payment' | 'received' | 'preparing' | 'ready' | 'delivered' | 'cancelled';

/** `paypal`: fase 4b. */
export type PaymentMethod = 'in_store' | 'card' | 'paypal';

/** El pago con tarjeta (fase 4, docs/03-API.md §6). */
export interface Payment {
  status: 'pending' | 'paid' | 'failed' | 'expired' | 'partially_refunded' | 'refunded';
  status_label: string;
  amount_cents: number;
  refunded_cents: number;
  /** La página de pago de Stripe, solo mientras `pending`. */
  checkout_url: string | null;
  expires_at: string | null;
  paid_at: string | null;
  /** Fase 4c (servidor 0.8.1+): el pago, para `POST /pagos/{uuid}/hoja`. */
  uuid?: string;
  /** Fase 4c: se paga en la hoja de Stripe dentro de la app, no en `checkout_url`. */
  in_app_sheet?: boolean;
}

/** `POST /pagos/{uuid}/hoja`: lo que abre la hoja de pago de Stripe. */
export interface HojaDePago {
  client_secret: string;
  publishable_key: string;
  merchant_name: string;
  amount_cents: number;
}

export type Fulfillment = 'pickup' | 'room';

export interface OrderSummary {
  uuid: string;
  /** "PD-1005": el que se dice en el mostrador. */
  folio: string;
  status: OrderStatus;
  /** «Recibido», «En preparación», «Listo», «Entregado», «Cancelado». */
  status_label: string;
  business: { uuid: string; name: string; cover_url: string | null };
  parador: { slug: string; name: string };
  fulfillment: Fulfillment;
  room_number: string | null;
  total_cents: number;
  /** ISO 8601 en UTC. */
  created_at: string;
  estimated_ready_at: string | null;
  /** Mientras está «received» (o «pending_payment»). */
  can_cancel: boolean;
  /** Fase 4. Sin el campo, `in_store`. */
  payment_method?: PaymentMethod;
  paid?: boolean;
}

export interface OrderItem {
  name: string;
  quantity: number;
  unit_price_cents: number;
  line_total_cents: number;
  notes: string | null;
}

export interface Order extends OrderSummary {
  notes: string | null;
  items: OrderItem[];
  subtotal_cents: number;
  /** Fase 5: puntos usados y lo que descontaron (total = subtotal − descuento). */
  points_used?: number;
  discount_cents?: number;
  payment_method?: PaymentMethod;
  /** Solo con tarjeta. */
  payment?: Payment | null;
  /** Fase 6: su solicitud de factura, si ya la pidió. */
  invoice_request?: FacturaDeCompra | null;
  business_phone: string | null;
  preparing_at: string | null;
  ready_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  cancelled_by: 'customer' | 'staff' | 'system' | null;
  /** El negocio siempre da motivo. */
  cancel_reason: string | null;
}

/** El cuerpo de `POST /pedidos`. */
export interface NuevoPedido {
  business: string;
  /** 1–30 líneas; `quantity` de 1 a 20; `notes` hasta 200. */
  items: { product: string; quantity: number; notes?: string }[];
  fulfillment?: Fulfillment;
  /** Obligatorio con `'room'`. */
  room_number?: string;
  /** Hasta 500. */
  notes?: string;
  /** uuid v4 por intento de compra: el mismo intento dos veces es el mismo pedido. */
  client_ref?: string;
  /** Fase 5: cuántos puntos usar. El servidor usa los que quepan (`points_used`). */
  points?: number;
  /** Por omisión `in_store`. Con `card` llega `payment.checkout_url`. */
  payment_method?: PaymentMethod;
  /** Fase 4c: se paga dentro de la app (hoja de Stripe, o ventana que regresa sola). */
  in_app?: boolean;
}

// ---------------------------------------------------------------------------
//  Hotel (fase 3, docs/03-API.md §5)
// ---------------------------------------------------------------------------

/** Una habitación con lo que queda libre para las fechas buscadas. */
export interface RoomTypeDisponible extends RoomType {
  /** Cuartos libres en TODAS las noches (manda la más llena). 0 = sin lugar. */
  available: number;
  /** Caben las personas buscadas. */
  fits: boolean;
  /** Precio por noche × noches. */
  total_cents: number;
}

/** `GET /negocios/{uuid}/disponibilidad`. */
export interface Disponibilidad {
  /** "2026-12-10": fechas de calendario en hora del centro de México. */
  check_in: string;
  check_out: string;
  nights: number;
  guests: number;
  /** `false` = el hotel apagó las reservaciones en línea: mandar a WhatsApp o llamar. */
  enabled: boolean;
  room_types: RoomTypeDisponible[];
}

export type ReservationStatus = 'pending_payment' | 'pending' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled' | 'no_show';

export interface ReservationSummary {
  uuid: string;
  /** "RS-1004": el que se dice en recepción. */
  folio: string;
  status: ReservationStatus;
  /** «Por confirmar», «Confirmada», «Hospedado», «Terminada», «Cancelada», «No llegó». */
  status_label: string;
  hotel: { uuid: string; name: string; cover_url: string | null };
  parador: { slug: string; name: string };
  room_type: { uuid: string; name: string; photo_url: string | null };
  check_in: string;
  check_out: string;
  nights: number;
  guests: number;
  total_cents: number;
  created_at: string;
  /** Mientras no paga; o por venir y antes del día de la llegada. */
  can_cancel: boolean;
  payment_method?: PaymentMethod;
  paid?: boolean;
}

export interface Reservation extends ReservationSummary {
  hotel: { uuid: string; name: string; cover_url: string | null; phone: string | null };
  /** Lo asigna recepción; puede llegar hasta el día de la llegada. */
  room_number: string | null;
  price_night_cents: number;
  payment_method?: PaymentMethod;
  payment?: Payment | null;
  /** Fase 6: su solicitud de factura, si ya la pidió. */
  invoice_request?: FacturaDeCompra | null;
  guest_name: string;
  guest_email: string | null;
  guest_phone: string | null;
  notes: string | null;
  /** "14:00". */
  check_in_time: string;
  check_out_time: string;
  confirmed_at: string | null;
  cancelled_at: string | null;
  cancelled_by: 'customer' | 'staff' | 'system' | null;
  cancel_reason: string | null;
}

/** El cuerpo de `POST /reservaciones`. */
export interface NuevaReservacion {
  room_type: string;
  check_in: string;
  check_out: string;
  guests: number;
  /** 10 dígitos. Obligatorio si la cuenta no tiene teléfono. */
  phone?: string;
  /** Hasta 500. */
  notes?: string;
  /** uuid v4 por intento: el mismo intento dos veces es la misma reservación. */
  client_ref?: string;
  /** Por omisión `in_store`. Con `card` llega `payment.checkout_url`. */
  payment_method?: PaymentMethod;
  /** Fase 4c: se paga dentro de la app. */
  in_app?: boolean;
}

// ---------------------------------------------------------------------------
//  Lealtad y promociones (fase 5, docs/03-API.md §7)
// ---------------------------------------------------------------------------

export interface Promocion {
  uuid: string;
  title: string;
  description: string | null;
  image_url: string | null;
  /** El negocio donde aplica; `null` = todo el parador (o los dos). */
  business: { uuid: string; name: string; slug: string } | null;
  /** "YYYY-MM-DD", hora del centro de México. */
  starts_on: string;
  ends_on: string;
  /** `info`: aviso que el negocio aplica en su mostrador. `points_multiplier`: puntos ×`multiplier`. */
  kind: 'info' | 'points_multiplier' | string;
  multiplier: number | null;
  sample: boolean;
}

export interface NivelLealtad {
  name: string;
  min_points: number;
  perks: string[];
}

export interface MovimientoPuntos {
  kind: 'earn' | 'redeem' | 'refund' | 'adjust';
  /** Con signo. */
  points: number;
  /** «Pedido PD-1005 · Cafetería», «Canje: Helado gratis». */
  label: string;
  created_at: string;
}

/** `GET /puntos`. */
export interface MisPuntos {
  enabled: boolean;
  balance: number;
  /** Los ganados en total: deciden el nivel. */
  lifetime: number;
  /** «SP-7K3Q9M»: se enseña en caja para sumar los puntos de un ticket. */
  member_code: string;
  level: NivelLealtad | null;
  next_level: NivelLealtad | null;
  to_next_level: number | null;
  /** 0 a 1, hacia el siguiente nivel. */
  progress: number;
  cents_per_point: number;
  point_value_cents: number;
  max_discount_percent: number;
  history: MovimientoPuntos[];
}

export interface Beneficio {
  uuid: string;
  name: string;
  description: string | null;
  cost_points: number;
  photo_url: string | null;
  /** Dónde se entrega; `null` = en cualquier negocio. */
  business: { uuid: string; name: string } | null;
  /** `false` = se agotó. */
  available: boolean;
  sample: boolean;
}

export interface Canje {
  uuid: string;
  /** «CJ-7K3Q9M»: se enseña en el negocio. */
  code: string;
  name: string;
  cost_points: number;
  status: 'issued' | 'used' | 'cancelled';
  status_label: string;
  business: { uuid: string; name: string } | null;
  photo_url: string | null;
  created_at: string;
  used_at: string | null;
}

// ---------------------------------------------------------------------------
//  Facturación y asistente (fase 6, docs/03-API.md §8)
// ---------------------------------------------------------------------------

/** `GET /facturacion?parador=slug`. */
export interface CatalogoFacturacion {
  enabled: boolean;
  max_days: number;
  /** Solo compras de este mes (lo pasado ya entró en la factura global). */
  same_month_only: boolean;
  tax_regimes: { code: string; name: string; person: 'fisica' | 'moral' | 'ambas' }[];
  cfdi_uses: { code: string; name: string }[];
  /** Los negocios del parador que facturan con nosotros (la gasolinera no). */
  businesses: { uuid: string; name: string }[];
}

export interface DatosFiscales {
  uuid: string;
  rfc: string;
  legal_name: string;
  tax_regime: string;
  tax_regime_name: string;
  zip_code: string;
  cfdi_use: string;
  cfdi_use_name: string;
  email: string;
}

export type CamposFiscales = Pick<DatosFiscales, 'rfc' | 'legal_name' | 'tax_regime' | 'zip_code' | 'cfdi_use' | 'email'>;

export type InvoiceStatus = 'received' | 'in_process' | 'issued' | 'rejected';

export interface FacturaResumen {
  uuid: string;
  /** «FA-1004». */
  folio: string;
  status: InvoiceStatus;
  /** «Recibida», «En proceso», «Emitida», «Rechazada». */
  status_label: string;
  business: { uuid: string; name: string };
  source: 'order' | 'reservation' | 'ticket';
  ticket_folio: string;
  ticket_amount_cents: number;
  /** "YYYY-MM-DD". */
  ticket_date: string;
  rfc: string;
  created_at: string;
  issued_at: string | null;
}

export interface Factura extends FacturaResumen {
  legal_name: string;
  tax_regime: string;
  zip_code: string;
  cfdi_use: string;
  cfdi_use_name: string;
  email: string;
  notes: string | null;
  reject_reason: string | null;
  /** Folio fiscal del timbre, ya emitida. */
  cfdi_uuid: string | null;
  /** Enlaces firmados: se abren tal cual. */
  pdf_url: string | null;
  xml_url: string | null;
  has_photo: boolean;
  parador: { slug: string; name: string };
}

/** El cuerpo de `POST /facturas`: un ticket, o un pedido o estancia de la app. */
export interface NuevaFactura {
  business?: string;
  ticket_folio?: string;
  ticket_amount_cents?: number;
  ticket_date?: string;
  order?: string;
  reservation?: string;
  /** Datos guardados, o los campos escritos. */
  tax_profile?: string;
  rfc?: string;
  legal_name?: string;
  tax_regime?: string;
  zip_code?: string;
  cfdi_use?: string;
  email?: string;
  save_profile?: boolean;
  notes?: string;
  client_ref?: string;
}

/** Lo que un pedido o reservación dice de su factura (fase 6). */
export interface FacturaDeCompra {
  uuid: string;
  folio: string;
  status: InvoiceStatus;
  status_label: string;
}

export interface PreguntaFrecuente {
  question: string;
  answer: string;
}
