/**
 * «Tu pedido» (capturas «Carrito de compra» y «Tu pedido»): los productos con
 * + y −, para recoger o a la habitación, nota, total y pago en el negocio.
 *
 *  · «A la habitación» solo si el negocio lo permite (`accepts_room_delivery`
 *    de la ficha). Si el servidor no lo manda, solo «Para recoger».
 *  · Se paga en el negocio (`in_store`) o con tarjeta en la página de Stripe
 *    (fase 4), si `/config` lo permite. Con tarjeta se abre esa página y se va
 *    al pedido, que dice «Falta tu pago» hasta que se paga. No se pinta PayPal
 *    ni Mercado Pago (docs/00-PLAN.md §4.7).
 *  · Pedir exige cuenta: sin sesión, manda a «Entrar» y regresa aquí.
 *  · Con puntos (fase 5) se paga una parte: los que quepan según `/config`
 *    (`max_discount_percent`). El servidor decide cuántos usa (`points_used`).
 *  · `client_ref`: uno por intento de compra. Se reusa si se reintenta tras
 *    una falla de red (el servidor devuelve el mismo pedido si el primero sí
 *    llegó); se cambia tras un «no» del servidor, que no creó nada.
 *
 * Los errores de docs/03-API.md §4 se pintan aquí, cada uno con qué hacer.
 */

import * as Crypto from 'expo-crypto';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { obtenerNegocio } from '../src/api/catalogo';
import { ApiError } from '../src/api/client';
import { pedir } from '../src/api/pedidos';
import { obtenerPuntos } from '../src/api/puntos';
import type { Fulfillment, Negocio, PaymentMethod } from '../src/api/types';
import { MAX_CANTIDAD, useCarrito } from '../src/carrito/contexto';
import type { LineaCarrito } from '../src/carrito/contexto';
import { Boton } from '../src/components/boton';
import { Campo } from '../src/components/campo';
import { Contador } from '../src/components/contador';
import { Aviso, Cargando } from '../src/components/estados';
import { Formulario } from '../src/components/formulario';
import { EN_APP, metodoValido, OpcionesPago } from '../src/components/pago';
import { Check, Clock, Door, ForkKnife, HandCoins, NotePencil, ShoppingBag, ShoppingCart, Star, Storefront } from '../src/components/iconos';
import type { Icon } from '../src/components/iconos';
import { Imagen } from '../src/components/imagen';
import { EstadoVacio } from '../src/components/pantalla';
import { Texto } from '../src/components/texto';
import { useSesion } from '../src/cuenta/sesion';
import { confirmar } from '../src/lib/confirmar';
import { pesos, productos } from '../src/lib/formato';
import { useCarga } from '../src/lib/useCarga';
import { useConfig } from '../src/parador/contexto';
import { colors, radius, space, TOUCH } from '../src/theme';

/** Lo que se le dice a la persona cuando el pedido no se mandó. */
interface Problema {
  /** El `error.code`, para no repetir lo que ya dice el aviso de arriba. */
  code?: string;
  titulo: string;
  texto: string;
  /** Un botón con lo que puede hacer al respecto. */
  accion?: { titulo: string; onPress: () => void };
}

export default function Carrito() {
  const carrito = useCarrito();
  const { cuenta } = useSesion();
  const c = carrito.carrito;
  const negocio = useCarga(c ? `negocio:${c.negocio.uuid}` : null, () => obtenerNegocio(c?.negocio.uuid ?? ''));
  const n = negocio.data;

  const config = useConfig();
  const conTarjeta = config.data?.card_payments?.orders === true;
  const conPaypal = config.data?.paypal_payments?.orders === true;
  const [metodo, setMetodo] = useState<PaymentMethod>('in_store');
  const pago = metodoValido(metodo, conTarjeta, conPaypal);
  const [usarPuntos, setUsarPuntos] = useState(false);
  const lealtad = config.data?.loyalty;
  const misPuntos = useCarga(cuenta && lealtad?.enabled ? `puntos:${cuenta.uuid}` : null, obtenerPuntos);
  const [entrega, setEntrega] = useState<Fulfillment>('pickup');
  const [habitacion, setHabitacion] = useState('');
  const [nota, setNota] = useState('');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [problema, setProblema] = useState<Problema | null>(null);
  const [quitados, setQuitados] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);
  const ref = useRef(Crypto.randomUUID());

  // Al llegar la ficha: nombres y precios al día, y fuera lo que ya no existe.
  useEffect(() => {
    if (!n) return;
    const fuera = carrito.actualizar(n);
    if (fuera.length) setQuitados((q) => [...q, ...fuera]);
    // `actualizar` es estable; solo importa cuando llega una ficha nueva.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  const aLaHabitacion = n?.accepts_room_delivery === true;

  // Si el negocio dejó de llevar a la habitación, se regresa a «Para recoger».
  useEffect(() => {
    if (n && !aLaHabitacion && entrega === 'room') setEntrega('pickup');
  }, [n, aLaHabitacion, entrega]);

  if (!carrito.listo) {
    return (
      <Formulario titulo="Tu pedido">
        <Cargando />
      </Formulario>
    );
  }

  if (!c) {
    return (
      <Formulario titulo="Tu pedido">
        <View style={{ paddingTop: space[8], gap: space[6] }}>
          <EstadoVacio icono={ShoppingCart} titulo="Tu carrito está vacío" detalle="Entra al menú de un negocio abierto y agrega lo que se te antoje." />
          {quitados.length ? <Aviso texto={`Quitamos ${quitados.join(', ')} de tu carrito: se agotó o ya no está en el menú.`} /> : null}
          <Boton titulo="Ver dónde pedir" icono={Storefront} onPress={() => router.replace({ pathname: '/directorio', params: { pedidos: '1' } })} />
        </View>
      </Formulario>
    );
  }

  const cerrado = n ? !n.open_now : false;
  const noRecibe = n ? !n.accepts_orders : false;

  const mandar = async () => {
    setProblema(null);
    setErrores({});

    if (!cuenta) {
      router.push({ pathname: '/cuenta/entrar', params: { motivo: 'pedir' } });
      return;
    }

    const cuarto = habitacion.trim().toUpperCase();
    if (entrega === 'room' && !cuarto) {
      setErrores({ room_number: 'Escribe el número de tu habitación.' });
      return;
    }

    setEnviando(true);

    try {
      const pedido = await pedir({
        business: c.negocio.uuid,
        items: c.lineas.map((l) => ({ product: l.producto, quantity: l.cantidad, ...(l.nota.trim() ? { notes: l.nota.trim() } : {}) })),
        fulfillment: entrega,
        ...(entrega === 'room' ? { room_number: cuarto } : {}),
        ...(nota.trim() ? { notes: nota.trim() } : {}),
        client_ref: ref.current,
        ...(pago !== 'in_store' ? { payment_method: pago, in_app: EN_APP } : {}),
        ...(puntosUsados > 0 ? { points: puntosUsados } : {}),
      });

      carrito.vaciar();
      // Con pago en línea, la pantalla del pedido abre el pago sola (`FaltaPago auto`).
      router.replace({ pathname: '/pedido/[uuid]', params: { uuid: pedido.uuid, nuevo: '1' } });
    } catch (e) {
      const err = e instanceof ApiError ? e : new ApiError(0, 'app_error', 'Algo salió mal. Inténtalo de nuevo.');

      // Sin red el pedido pudo haber llegado: el mismo `client_ref` lo encuentra al reintentar.
      if (!err.isNetwork) ref.current = Crypto.randomUUID();

      explicar(err);
    } finally {
      setEnviando(false);
    }
  };

  const explicar = (err: ApiError) => {
    switch (err.code) {
      case 'network_error':
        setProblema({ titulo: 'Tu pedido no se mandó', texto: 'No pudimos conectar con el servidor. Revisa tu señal e inténtalo de nuevo: si sí había llegado, no se repite.' });
        return;
      case 'business_closed':
        setProblema({ code: err.code, titulo: 'El negocio está cerrado', texto: err.message });
        negocio.recargar();
        return;
      case 'business_no_orders':
        setProblema({ code: err.code, titulo: 'No recibe pedidos en la app', texto: `${err.message} Puedes pedir directo en su mostrador.` });
        negocio.recargar();
        return;
      case 'orders_disabled':
        setProblema({ titulo: 'Pedidos en pausa', texto: err.message });
        return;
      case 'not_enough_points':
      case 'loyalty_disabled':
        setUsarPuntos(false);
        misPuntos.recargar();
        setProblema({ titulo: 'No se usaron tus puntos', texto: `${err.message} Quitamos el descuento: vuelve a mandarlo.` });
        return;
      case 'card_unavailable':
      case 'paypal_unavailable':
      case 'payment_unavailable':
        setMetodo('in_store');
        setProblema({ titulo: 'No se pudo pagar en línea', texto: `${err.message} Lo cambiamos a «Pagar en el negocio»: vuelve a mandarlo.` });
        return;
      case 'products_unavailable': {
        const lista = Array.isArray(err.extra.products) ? (err.extra.products as unknown[]).filter((x): x is string => typeof x === 'string') : [];
        const nombres = carrito.quitarVarios(lista);
        negocio.recargar();
        // Si se agotó todo, el carrito queda vacío y esta pantalla enseña el vacío: el aviso va ahí.
        if (nombres.length > 0 && nombres.length === c.lineas.length) setQuitados((q) => [...q, ...nombres]);
        setProblema({
          titulo: 'Algo se agotó',
          texto: nombres.length
            ? `Quitamos de tu carrito: ${nombres.join(', ')}. Revisa tu pedido y vuelve a mandarlo.`
            : 'Uno de tus productos ya no está disponible. Revisa el menú y vuelve a intentar.',
        });
        return;
      }
      case 'too_many_open_orders':
        setProblema({
          titulo: 'Ya tienes pedidos en curso',
          texto: err.message,
          accion: { titulo: 'Ver mis pedidos', onPress: () => router.navigate('/pedidos') },
        });
        return;
      case 'validation_failed': {
        const campos = err.fields ?? {};
        setErrores(campos);
        // Lo que no tiene un campo en pantalla (items, fulfillment) va en el aviso.
        const sueltos = Object.entries(campos)
          .filter(([k]) => k !== 'room_number' && k !== 'notes')
          .map(([, v]) => v);
        if (sueltos.length) setProblema({ titulo: 'Revisa tu pedido', texto: sueltos.join(' ') });
        return;
      }
      case 'not_found':
        setProblema({
          titulo: 'Ese negocio ya no está en la app',
          texto: err.message,
          accion: { titulo: 'Vaciar carrito', onPress: carrito.vaciar },
        });
        return;
      default:
        if (err.status === 401) {
          setProblema({
            titulo: 'Tu sesión se cerró',
            texto: 'Entra de nuevo para mandar tu pedido. Tu carrito sigue aquí.',
            accion: { titulo: 'Entrar', onPress: () => router.push({ pathname: '/cuenta/entrar', params: { motivo: 'pedir' } }) },
          });
          return;
        }
        setProblema({ titulo: 'Tu pedido no se mandó', texto: err.message });
    }
  };

  const vaciar = async () => {
    if (await confirmar('¿Vaciar el carrito?', `Se quitan todos los productos de ${c.negocio.nombre}.`, 'Vaciar', true)) carrito.vaciar();
  };

  const bloqueado = cerrado || noRecibe;

  // Los puntos que caben: hasta `max_discount_percent` del pedido y hasta el saldo.
  const saldo = misPuntos.data?.balance ?? 0;
  const valor = lealtad?.point_value_cents ?? 0;
  const caben = lealtad?.enabled && valor > 0 ? Math.min(saldo, Math.floor(Math.floor((carrito.total_cents * lealtad.max_discount_percent) / 100) / valor)) : 0;
  const puntosUsados = usarPuntos ? caben : 0;
  const descuento = puntosUsados * valor;
  const aPagar = carrito.total_cents - descuento;

  // El problema va abajo, junto al botón: al final del scroll no se veía (revisión a 390 px).
  const pie = (
    <View style={{ gap: space[3] }}>
      {problema && !(problema.code === 'business_closed' && cerrado) && !(problema.code === 'business_no_orders' && noRecibe) ? (
        <Aviso tono="error" titulo={problema.titulo} texto={problema.texto}>
          {problema.accion ? <Boton titulo={problema.accion.titulo} variante="borde" onPress={problema.accion.onPress} /> : null}
        </Aviso>
      ) : null}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Texto variante="subtitulo">Total</Texto>
        <Texto variante="titulo" cifra accessibilityLabel={`Total ${pesos(aPagar)}`}>
          {pesos(aPagar)}
        </Texto>
      </View>
      <Boton
        titulo={!cuenta ? 'Entrar para pedir' : enviando ? 'Mandando tu pedido…' : pago !== 'in_store' ? 'Pedir y pagar' : 'Mandar pedido'}
        icono={ShoppingBag}
        cargando={enviando}
        desactivado={bloqueado}
        onPress={() => void mandar()}
      />
    </View>
  );

  return (
    <Formulario titulo="Tu pedido" pie={pie}>
      <View style={{ gap: space[1] }}>
        <Texto variante="etiqueta" tono="primary">
          Pedido en
        </Texto>
        <Texto variante="titulo" accessibilityRole="header">
          {c.negocio.nombre}
        </Texto>
        {n ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[1] }}>
            <Clock size={16} color={colors.muted} />
            <Texto variante="chico" tono="muted" cifra>
              Listo en unos {n.prep_minutes} min{n.location_hint ? ` · ${n.location_hint}` : ''}
            </Texto>
          </View>
        ) : null}
      </View>

      {cerrado && n ? <Aviso tono="error" titulo="Ahora está cerrado" texto={`Tu carrito se queda guardado para cuando abra. Horario de hoy: ${n.hours_today}`} /> : null}
      {noRecibe && n ? <Aviso tono="error" titulo="No recibe pedidos en la app" texto={`${n.name} no recibe pedidos en línea. Puedes pedir directo en su mostrador.`} /> : null}
      {quitados.length ? <Aviso texto={`Quitamos ${quitados.join(', ')} de tu carrito: se agotó o ya no está en el menú.`} /> : null}

      {aLaHabitacion ? (
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: space[2] }}>
          <OpcionEntrega icono={ShoppingBag} titulo="Para recoger" activa={entrega === 'pickup'} onPress={() => setEntrega('pickup')} />
          <OpcionEntrega icono={Door} titulo="A la habitación" activa={entrega === 'room'} onPress={() => setEntrega('room')} />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], padding: space[3], borderRadius: radius.control, backgroundColor: colors.surface }}>
          <ShoppingBag size={20} color={colors.primary} />
          <Texto variante="chico" style={{ flex: 1 }}>
            Para recoger en el mostrador del negocio.
          </Texto>
        </View>
      )}

      {entrega === 'room' ? (
        <Campo
          etiqueta="Número de habitación"
          value={habitacion}
          onChangeText={(t) => {
            setHabitacion(t.replace(/[^A-Za-z0-9-]/g, '').slice(0, 10));
            if (errores.room_number) setErrores(({ room_number: _r, ...resto }) => resto);
          }}
          error={errores.room_number}
          placeholder="Por ejemplo, 12"
          autoCapitalize="characters"
          autoCorrect={false}
        />
      ) : null}

      <View>
        {c.lineas.map((l, i) => (
          <RenglonCarrito
            key={l.producto}
            linea={l}
            primero={i === 0}
            onMas={() => carrito.cambiar(l.producto, 1)}
            onMenos={() => carrito.cambiar(l.producto, -1)}
            onNota={(t) => carrito.anotar(l.producto, t)}
          />
        ))}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space[2] }}>
          <Boton titulo="Agregar más" variante="texto" onPress={() => router.push({ pathname: '/negocio/[uuid]/menu', params: { uuid: c.negocio.uuid } })} style={{ paddingHorizontal: 0 }} />
          <Boton titulo="Vaciar" variante="texto" descripcion="Vaciar el carrito" onPress={() => void vaciar()} style={{ paddingHorizontal: 0 }} />
        </View>
      </View>

      <Campo
        etiqueta="Nota para el negocio (opcional)"
        value={nota}
        onChangeText={(t) => setNota(t.slice(0, 500))}
        error={errores.notes}
        placeholder="Por ejemplo: sin cebolla, voy en 10 minutos"
        multiline
      />

      <View style={{ gap: space[3] }}>
        <Texto variante="subtitulo" accessibilityRole="header">
          Pago
        </Texto>
        {conTarjeta || conPaypal ? (
          <OpcionesPago
            metodo={pago}
            onCambio={setMetodo}
            conTarjeta={conTarjeta ? { titulo: 'Pagar con tarjeta', detalle: 'En la página segura de Stripe. El negocio empieza tu pedido en cuanto pagas.' } : undefined}
            conPaypal={conPaypal ? { titulo: 'Pagar con PayPal', detalle: 'Con tu cuenta de PayPal. El negocio empieza tu pedido en cuanto pagas.' } : undefined}
            enLugar={{ titulo: 'Pagar en el negocio', detalle: entrega === 'room' ? 'Pagas cuando te lo entreguen en tu habitación.' : 'Pagas al recoger tu pedido en el mostrador.' }}
          />
        ) : (
          <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center', padding: space[4], borderRadius: radius.card, borderWidth: 1.5, borderColor: colors.primary }}>
            <HandCoins size={26} color={colors.primary} />
            <View style={{ flex: 1, gap: 2 }}>
              <Texto variante="cuerpoFuerte">Pago en el negocio</Texto>
              <Texto variante="chico" tono="muted">
                {entrega === 'room' ? 'Pagas cuando te lo entreguen en tu habitación.' : 'Pagas al recoger tu pedido en el mostrador.'}
              </Texto>
            </View>
          </View>
        )}
      </View>

      {caben > 0 ? (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: usarPuntos }}
          accessibilityLabel={`Usar ${caben} puntos: menos ${pesos(caben * valor)}`}
          onPress={() => setUsarPuntos((u) => !u)}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderRadius: radius.card, borderWidth: usarPuntos ? 2 : 1, borderColor: usarPuntos ? colors.primary : colors.border, backgroundColor: pressed ? colors.surface : colors.bg })}
        >
          <Star size={24} weight={usarPuntos ? 'fill' : 'regular'} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Texto variante="cuerpoFuerte">{`Usar ${caben.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')} puntos`}</Texto>
            <Texto variante="chico" tono="muted">{`Te descuentan ${pesos(caben * valor)}. Tienes ${saldo.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.`}</Texto>
          </View>
          <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: usarPuntos ? colors.primary : colors.border, backgroundColor: usarPuntos ? colors.primary : colors.bg, alignItems: 'center', justifyContent: 'center' }}>
            {usarPuntos ? <Check size={16} weight="bold" color={colors.onPrimary} /> : null}
          </View>
        </Pressable>
      ) : null}

      <Fila etiqueta={`Subtotal (${productos(carrito.piezas)})`} valor={pesos(carrito.total_cents)} />
      {descuento > 0 ? <Fila etiqueta={`Puntos (${puntosUsados})`} valor={`−${pesos(descuento)}`} /> : null}
    </Formulario>
  );
}

function OpcionEntrega({ icono: IconoOpcion, titulo, activa, onPress }: { icono: Icon; titulo: string; activa: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: activa }}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: space[2],
        minHeight: TOUCH,
        paddingHorizontal: space[2],
        borderRadius: radius.control,
        backgroundColor: activa ? colors.primary : colors.surface,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <IconoOpcion size={18} color={activa ? colors.onPrimary : colors.ink} />
      <Texto variante="chico" tono={activa ? 'onPrimary' : 'ink'} numberOfLines={1}>
        {titulo}
      </Texto>
    </Pressable>
  );
}

function Fila({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[3] }}>
      <Texto tono="muted">{etiqueta}</Texto>
      <Texto cifra>{valor}</Texto>
    </View>
  );
}

function RenglonCarrito({
  linea,
  primero,
  onMas,
  onMenos,
  onNota,
}: {
  linea: LineaCarrito;
  primero: boolean;
  onMas: () => void;
  onMenos: () => void;
  onNota: (t: string) => void;
}) {
  const [anotando, setAnotando] = useState(linea.nota !== '');

  return (
    <View style={{ gap: space[2], paddingVertical: space[3], borderTopWidth: primero ? 0 : 1, borderTopColor: colors.border }}>
      <View style={{ flexDirection: 'row', gap: space[3] }}>
        <Imagen url={linea.foto} iconoVacio={ForkKnife} style={{ width: 64, height: 64, borderRadius: radius.control }} />
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', gap: space[2] }}>
            <Texto variante="cuerpoFuerte" style={{ flex: 1 }}>
              {linea.nombre}
            </Texto>
            <Texto variante="cuerpoFuerte" cifra>
              {pesos(linea.precio_cents * linea.cantidad)}
            </Texto>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Texto variante="chico" tono="muted" cifra>
              {pesos(linea.precio_cents)} c/u
            </Texto>
            <Contador cantidad={linea.cantidad} nombre={linea.nombre} onMas={onMas} onMenos={onMenos} maximo={MAX_CANTIDAD} conBasura />
          </View>
        </View>
      </View>

      {anotando ? (
        <Campo
          etiqueta={`Nota para ${linea.nombre}`}
          value={linea.nota}
          onChangeText={onNota}
          placeholder="Por ejemplo: sin chile, bien dorado"
          maxLength={200}
        />
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Agregar una nota a ${linea.nombre}`}
          onPress={() => setAnotando(true)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: space[1], minHeight: TOUCH - 8, alignSelf: 'flex-start' }}
        >
          <NotePencil size={16} color={colors.primary} />
          <Texto variante="chico" tono="primary">
            Agregar nota
          </Texto>
        </Pressable>
      )}
    </View>
  );
}
