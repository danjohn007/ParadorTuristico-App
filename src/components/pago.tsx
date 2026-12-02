/**
 * Pagar en línea (fase 4: tarjeta; 4b: PayPal; 4c: sin salir de la app):
 * elegir cómo pagar, el aviso de «Falta tu pago» con su botón, y ponerse al
 * día al terminar.
 *
 * Desde la 1.1.0 se paga dentro de la app (`src/lib/pagar`): la tarjeta en la
 * hoja de Stripe que sube desde abajo, y PayPal en una ventana sobre la app
 * que se cierra sola al terminar. Los datos de la tarjeta nunca pasan por
 * nosotros. Al terminar se vuelve a pedir el pedido o la reservación: el
 * servidor es el que dice si quedó pagado.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, View } from 'react-native';

import type { Payment, PaymentMethod } from '../api/types';
import { hora, pesos } from '../lib/formato';
import { pagar } from '../lib/pagar';
import { colors, radius, space } from '../theme';
import { Boton } from './boton';
import { CreditCard, HandCoins, PaypalLogo } from './iconos';
import type { Icon } from './iconos';
import { Texto } from './texto';

/** Lo que se manda al pedir o reservar para pagar dentro de la app (en la web, no). */
export const EN_APP = Platform.OS === 'ios' || Platform.OS === 'android';

const NOMBRE: Record<string, string> = { card: 'tarjeta', paypal: 'PayPal' };

/** Vuelve a pedir cuando la app regresa al frente (por ejemplo, de la página de pago). */
export function useAlVolver(recargar: () => void): void {
  const ref = useRef(recargar);
  ref.current = recargar;

  useEffect(() => {
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') ref.current();
    });
    return () => sub.remove();
  }, []);
}

/** Las opciones: con tarjeta y con PayPal (las que estén encendidas) y en el lugar. */
export function OpcionesPago({
  metodo,
  onCambio,
  enLugar,
  conTarjeta,
  conPaypal,
}: {
  metodo: PaymentMethod;
  onCambio: (m: PaymentMethod) => void;
  /** «Pagas al recoger tu pedido en el mostrador.» */
  enLugar: { titulo: string; detalle: string };
  conTarjeta?: { titulo: string; detalle: string };
  conPaypal?: { titulo: string; detalle: string };
}) {
  return (
    <View accessibilityRole="radiogroup" style={{ gap: space[2] }}>
      {conTarjeta ? <Opcion icono={CreditCard} {...conTarjeta} activa={metodo === 'card'} onPress={() => onCambio('card')} /> : null}
      {conPaypal ? <Opcion icono={PaypalLogo} {...conPaypal} activa={metodo === 'paypal'} onPress={() => onCambio('paypal')} /> : null}
      <Opcion icono={HandCoins} {...enLugar} activa={metodo === 'in_store'} onPress={() => onCambio('in_store')} />
    </View>
  );
}

/**
 * La forma de pago que vale: la elegida si sigue encendida; si no, `inicial`
 * (si está encendida) o pagar en el lugar.
 */
export function metodoValido(elegido: PaymentMethod, tarjeta: boolean, paypal: boolean, inicial: PaymentMethod = 'in_store'): PaymentMethod {
  const sirve = (m: PaymentMethod) => m === 'in_store' || (m === 'card' && tarjeta) || (m === 'paypal' && paypal);
  if (sirve(elegido)) return elegido;
  if (sirve(inicial)) return inicial;
  return tarjeta ? 'card' : paypal ? 'paypal' : 'in_store';
}

function Opcion({ icono: IconoOpcion, titulo, detalle, activa, onPress }: { icono: Icon; titulo: string; detalle: string; activa: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: activa }}
      accessibilityLabel={`${titulo}. ${detalle}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: space[3],
        alignItems: 'center',
        padding: space[4],
        borderRadius: radius.card,
        borderWidth: activa ? 2 : 1,
        borderColor: activa ? colors.primary : colors.border,
        backgroundColor: pressed ? colors.surface : colors.bg,
      })}
    >
      <IconoOpcion size={26} color={activa ? colors.primary : colors.muted} />
      <View style={{ flex: 1, gap: 2 }}>
        <Texto variante="cuerpoFuerte">{titulo}</Texto>
        <Texto variante="chico" tono="muted">
          {detalle}
        </Texto>
      </View>
      <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: activa ? colors.primary : colors.border, alignItems: 'center', justifyContent: 'center' }}>
        {activa ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary }} /> : null}
      </View>
    </Pressable>
  );
}

/**
 * «Falta tu pago»: el botón que abre el pago (hoja de Stripe o ventana de
 * PayPal) y hasta qué hora se puede. Con `auto`, lo abre solo una vez al
 * llegar (recién hecho el pedido o la reservación).
 */
export function FaltaPago({ pago, que, metodo, alTerminar, auto }: { pago: Payment; que: string; metodo?: PaymentMethod; alTerminar: () => void; auto?: boolean }) {
  const [pagando, setPagando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const yaAbierto = useRef(false);
  const pendiente = pago.status === 'pending' && (Boolean(pago.checkout_url) || pago.in_app_sheet === true);

  const abrirPago = useCallback(async () => {
    setError(null);
    setPagando(true);
    try {
      const r = await pagar(pago);
      if (r.tipo === 'error') setError(r.mensaje);
    } finally {
      setPagando(false);
      alTerminar();
    }
  }, [pago, alTerminar]);

  useEffect(() => {
    if (auto && pendiente && !yaAbierto.current) {
      yaAbierto.current = true;
      void abrirPago();
    }
  }, [auto, pendiente, abrirPago]);

  if (!pendiente) return null;

  return (
    <View style={{ gap: space[3], padding: space[4], borderRadius: radius.card, borderWidth: 1.5, borderColor: colors.warning }}>
      <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center' }}>
        <CreditCard size={26} color={colors.warning} />
        <View style={{ flex: 1 }}>
          <Texto variante="cuerpoFuerte">Falta tu pago</Texto>
          <Texto variante="chico" tono="muted">
            {`Tu ${que} se aparta mientras pagas${pago.expires_at ? `, hasta las ${hora(pago.expires_at)}` : ''}. Si no pagas, se cancela sola y no se cobra nada.`}
          </Texto>
        </View>
      </View>
      {error ? (
        <Texto variante="chico" tono="primary">
          {error}
        </Texto>
      ) : null}
      <Boton
        titulo={`Pagar ${pesos(pago.amount_cents)} con ${NOMBRE[metodo ?? 'card'] ?? 'tarjeta'}`}
        icono={metodo === 'paypal' ? PaypalLogo : CreditCard}
        cargando={pagando}
        onPress={() => void abrirPago()}
      />
    </View>
  );
}

/** Cómo quedó lo pagado: «Pagado con tarjeta», o lo que se devolvió. */
export function ResumenPago({ pago, enLugar, metodo }: { pago: Payment | null | undefined; enLugar: string; metodo?: PaymentMethod }) {
  if (!pago) {
    return (
      <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center' }}>
        <HandCoins size={20} color={colors.primary} />
        <Texto variante="chico" style={{ flex: 1 }}>
          {enLugar}
        </Texto>
      </View>
    );
  }

  const con = NOMBRE[metodo ?? 'card'] ?? 'tarjeta';
  const texto =
    pago.status === 'refunded'
      ? `Te devolvimos ${pesos(pago.refunded_cents)} a tu ${metodo === 'paypal' ? 'cuenta de PayPal' : 'tarjeta'}. Se ve en unos días.`
      : pago.status === 'partially_refunded'
        ? `Pagado con ${con}. Te devolvimos ${pesos(pago.refunded_cents)}.`
        : pago.status === 'paid'
          ? `Pagado con ${con}. No pagas nada más.`
          : pago.status === 'pending'
            ? `Pago con ${con} pendiente.`
            : 'No se completó el pago: no se cobró nada.';

  return (
    <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center' }}>
      <CreditCard size={20} color={pago.status === 'paid' || pago.status === 'partially_refunded' ? colors.success : colors.primary} />
      <Texto variante="chico" style={{ flex: 1 }}>
        {texto}
      </Texto>
    </View>
  );
}
