/**
 * Reservar habitación (captura «Reservaciones de hotel»): fechas en el
 * calendario y huéspedes, «Buscar disponibilidad», elegir habitación y
 * reservar. Se paga al llegar, en recepción, o con tarjeta en la página de
 * Stripe (fase 4, si `/config` lo permite): pagada, nace confirmada.
 *
 *  · La disponibilidad la calcula el servidor (`GET …/disponibilidad`); aquí
 *    solo se pinta. Si cambian las fechas, la búsqueda vieja se borra.
 *  · Reservar exige cuenta. El teléfono se pide si la cuenta no tiene.
 *  · `client_ref`: uno por intento, como en el carrito: se reusa si falló la
 *    red y se cambia tras un «no» del servidor.
 *  · Si el hotel apagó las reservaciones en línea, se ofrece WhatsApp o llamar.
 *
 * `?tipo=<uuid>` deja preelegida la habitación que tocaron en la ficha.
 */

import * as Crypto from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { obtenerNegocio } from '../../../src/api/catalogo';
import { ApiError } from '../../../src/api/client';
import { disponibilidad, reservar } from '../../../src/api/hotel';
import type { Disponibilidad, PaymentMethod, RoomTypeDisponible } from '../../../src/api/types';
import { Boton } from '../../../src/components/boton';
import { Calendario } from '../../../src/components/calendario';
import { Campo } from '../../../src/components/campo';
import { Contador } from '../../../src/components/contador';
import { Aviso } from '../../../src/components/estados';
import { Formulario } from '../../../src/components/formulario';
import { Bed, HandCoins, MagnifyingGlass, Phone, Users, WhatsappLogo } from '../../../src/components/iconos';
import { Imagen } from '../../../src/components/imagen';
import { EN_APP, metodoValido, OpcionesPago } from '../../../src/components/pago';
import { Texto } from '../../../src/components/texto';
import { useSesion } from '../../../src/cuenta/sesion';
import { abrir } from '../../../src/lib/abrir';
import { diaCorto, hoyEnMexico, noches, nochesEntre, sumarDias } from '../../../src/lib/fechas';
import { enlaceTelefono, enlaceWhatsApp, personas, pesos } from '../../../src/lib/formato';
import { useCarga } from '../../../src/lib/useCarga';
import { useConfig, useParador } from '../../../src/parador/contexto';
import { colors, radius, space } from '../../../src/theme';

const MAX_PERSONAS = 20;

interface Problema {
  titulo: string;
  texto: string;
  accion?: { titulo: string; onPress: () => void };
}

export default function Reservar() {
  const { uuid, tipo } = useLocalSearchParams<{ uuid: string; tipo?: string }>();
  const { cuenta } = useSesion();
  const hotel = useCarga(uuid ? `negocio:${uuid}` : null, () => obtenerNegocio(uuid));
  const parador = useParador();
  const config = useConfig();

  const hoy = hoyEnMexico();
  const [llegada, setLlegada] = useState<string | null>(hoy);
  const [salida, setSalida] = useState<string | null>(sumarDias(hoy, 1));
  const [huespedes, setHuespedes] = useState(2);
  const [busqueda, setBusqueda] = useState<Disponibilidad | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [elegida, setElegida] = useState<string | null>(tipo ?? null);
  const [telefono, setTelefono] = useState('');
  const [nota, setNota] = useState('');
  const [metodo, setMetodo] = useState<PaymentMethod>('card');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [problema, setProblema] = useState<Problema | null>(null);
  const [enviando, setEnviando] = useState(false);
  const ref = useRef(Crypto.randomUUID());

  const h = hotel.data;
  const whatsapp = parador.data?.whatsapp ?? config.data?.whatsapp ?? null;
  const tel = h?.phone ?? parador.data?.phone ?? config.data?.phone ?? null;
  const pideTelefono = !!cuenta && !cuenta.phone;
  const conTarjeta = config.data?.card_payments?.reservations === true;
  const conPaypal = config.data?.paypal_payments?.reservations === true;
  const pago = metodoValido(metodo, conTarjeta, conPaypal, 'card');
  const pagaEnLinea = pago !== 'in_store';

  const cambiarFechas = (a: string | null, b: string | null) => {
    setLlegada(a);
    setSalida(b);
    setBusqueda(null);
    setProblema(null);
    setErrores({});
  };

  const buscar = async () => {
    if (!llegada || !salida || !uuid) return;
    setBuscando(true);
    setProblema(null);
    setErrores({});

    try {
      const r = await disponibilidad(uuid, llegada, salida, huespedes);
      setBusqueda(r);
      // La preelegida sigue si cabe y hay lugar; si no, la primera que sí.
      const sirve = (t: RoomTypeDisponible) => t.available > 0 && t.fits;
      setElegida((actual) => (r.room_types.some((t) => t.uuid === actual && sirve(t)) ? actual : (r.room_types.find(sirve)?.uuid ?? null)));
    } catch (e) {
      const err = e instanceof ApiError ? e : new ApiError(0, 'app_error', 'Algo salió mal.');
      const campos = Object.values(err.fields ?? {});
      setProblema({ titulo: err.isNetwork ? 'Sin conexión' : 'Revisa las fechas', texto: campos.length ? campos.join(' ') : err.message });
    } finally {
      setBuscando(false);
    }
  };

  const habitacion = busqueda?.room_types.find((t) => t.uuid === elegida && t.available > 0 && t.fits) ?? null;

  const mandar = async () => {
    setProblema(null);
    setErrores({});

    if (!cuenta) {
      router.push({ pathname: '/cuenta/entrar', params: { motivo: 'reservar' } });
      return;
    }
    if (!busqueda || !habitacion) return;

    const fono = telefono.replace(/\D/g, '');
    if (pideTelefono && fono.length !== 10) {
      setErrores({ phone: 'Escribe tu teléfono de 10 dígitos: recepción te llama si hace falta.' });
      return;
    }

    setEnviando(true);

    try {
      const r = await reservar({
        room_type: habitacion.uuid,
        check_in: busqueda.check_in,
        check_out: busqueda.check_out,
        guests: busqueda.guests,
        ...(pideTelefono ? { phone: fono } : {}),
        ...(nota.trim() ? { notes: nota.trim() } : {}),
        client_ref: ref.current,
        ...(pagaEnLinea ? { payment_method: pago, in_app: EN_APP } : {}),
      });
      // Con pago en línea, la pantalla de la reservación abre el pago sola (`FaltaPago auto`).
      router.replace({ pathname: '/reservacion/[uuid]', params: { uuid: r.uuid, nueva: '1' } });
    } catch (e) {
      const err = e instanceof ApiError ? e : new ApiError(0, 'app_error', 'Algo salió mal. Inténtalo de nuevo.');
      if (!err.isNetwork) ref.current = Crypto.randomUUID();
      explicar(err);
    } finally {
      setEnviando(false);
    }
  };

  const explicar = (err: ApiError) => {
    switch (err.code) {
      case 'network_error':
        setProblema({ titulo: 'Tu reservación no se mandó', texto: 'No pudimos conectar con el servidor. Revisa tu señal e inténtalo de nuevo: si sí había llegado, no se repite.' });
        return;
      case 'no_availability':
        setProblema({ titulo: 'Se acaba de ocupar', texto: err.message });
        void buscar();
        return;
      case 'reservations_disabled':
        setProblema({ titulo: 'Reservaciones en pausa', texto: err.message });
        return;
      case 'card_unavailable':
      case 'paypal_unavailable':
      case 'payment_unavailable':
        setMetodo('in_store');
        setProblema({ titulo: 'No se pudo pagar en línea', texto: `${err.message} Lo cambiamos a «Pagar al llegar»: vuelve a reservar.` });
        return;
      case 'too_many_open_reservations':
        setProblema({ titulo: 'Ya tienes reservaciones', texto: err.message, accion: { titulo: 'Ver mis reservaciones', onPress: () => router.push('/reservaciones') } });
        return;
      case 'validation_failed': {
        const campos = err.fields ?? {};
        setErrores(campos);
        const sueltos = Object.entries(campos)
          .filter(([k]) => k !== 'phone' && k !== 'notes')
          .map(([, v]) => v);
        if (sueltos.length) setProblema({ titulo: 'Revisa tu reservación', texto: sueltos.join(' ') });
        return;
      }
      default:
        if (err.status === 401) {
          setProblema({
            titulo: 'Tu sesión se cerró',
            texto: 'Entra de nuevo para reservar.',
            accion: { titulo: 'Entrar', onPress: () => router.push({ pathname: '/cuenta/entrar', params: { motivo: 'reservar' } }) },
          });
          return;
        }
        setProblema({ titulo: 'Tu reservación no se mandó', texto: err.message });
    }
  };

  const nochesElegidas = llegada && salida ? nochesEntre(llegada, salida) : 0;
  const apagado = busqueda !== null && !busqueda.enabled;

  const pie = (
    <View style={{ gap: space[3] }}>
      {problema ? (
        <Aviso tono="error" titulo={problema.titulo} texto={problema.texto}>
          {problema.accion ? <Boton titulo={problema.accion.titulo} variante="borde" onPress={problema.accion.onPress} /> : null}
        </Aviso>
      ) : null}
      {habitacion && busqueda && !apagado ? (
        <>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Texto variante="subtitulo">Total · {noches(busqueda.nights)}</Texto>
            <Texto variante="titulo" cifra>
              {pesos(habitacion.total_cents)}
            </Texto>
          </View>
          <Boton titulo={!cuenta ? 'Entrar para reservar' : enviando ? 'Reservando…' : pagaEnLinea ? 'Reservar y pagar' : 'Reservar'} icono={Bed} cargando={enviando} onPress={() => void mandar()} />
        </>
      ) : (
        <Boton
          titulo={buscando ? 'Buscando…' : 'Buscar disponibilidad'}
          icono={MagnifyingGlass}
          cargando={buscando}
          desactivado={!llegada || !salida}
          variante={busqueda ? 'borde' : 'principal'}
          onPress={() => void buscar()}
        />
      )}
    </View>
  );

  return (
    <Formulario titulo="Reservar habitación" pie={pie}>
      <View style={{ gap: space[1] }}>
        <Texto variante="titulo" accessibilityRole="header">
          {h?.name ?? 'Hotel'}
        </Texto>
        <Texto tono="muted">Selecciona tus fechas y número de huéspedes. Se paga al llegar, en recepción.</Texto>
      </View>

      <View style={{ gap: space[3] }}>
        <View style={{ flexDirection: 'row', gap: space[3] }}>
          <Resumen titulo="Llegada" valor={llegada ? diaCorto(llegada) : 'Elige'} activo={!llegada} />
          <Resumen titulo="Salida" valor={salida ? diaCorto(salida) : llegada ? 'Elige' : '—'} activo={!!llegada && !salida} />
        </View>
        <Calendario llegada={llegada} salida={salida} onCambio={cambiarFechas} />
        <Texto variante="chico" tono="muted" centro>
          {!llegada ? 'Toca el día de tu llegada.' : !salida ? 'Ahora toca el día de tu salida.' : `${noches(nochesElegidas)}${h?.check_in ? ` · entrada desde las ${h.check_in}, salida hasta las ${h.check_out ?? ''}` : ''}`}
        </Texto>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: space[3], borderRadius: radius.card, backgroundColor: colors.surface }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
          <Users size={22} color={colors.primary} />
          <Texto variante="cuerpoFuerte">Huéspedes</Texto>
        </View>
        <Contador
          cantidad={huespedes}
          nombre="huéspedes"
          maximo={MAX_PERSONAS}
          onMas={() => {
            setHuespedes((n) => Math.min(MAX_PERSONAS, n + 1));
            setBusqueda(null);
          }}
          onMenos={() => {
            setHuespedes((n) => Math.max(1, n - 1));
            setBusqueda(null);
          }}
        />
      </View>

      {apagado ? (
        <Aviso titulo="Reserva con recepción" texto="Por ahora el hotel no recibe reservaciones en la app. Escríbeles o llámales y te apartan tu habitación.">
          {whatsapp ? (
            <Boton
              titulo="Escribir por WhatsApp"
              icono={WhatsappLogo}
              variante="borde"
              onPress={() => void abrir(enlaceWhatsApp(whatsapp, `Hola, quiero reservar una habitación en el ${h?.name ?? 'hotel'} del ${diaCorto(busqueda.check_in)} al ${diaCorto(busqueda.check_out)}, ${personas(busqueda.guests)}.`), 'WhatsApp')}
            />
          ) : null}
          {tel ? <Boton titulo="Llamar a recepción" icono={Phone} variante="borde" onPress={() => void abrir(enlaceTelefono(tel), 'el teléfono')} /> : null}
        </Aviso>
      ) : null}

      {busqueda && !apagado ? (
        <View style={{ gap: space[3] }}>
          <Texto variante="subtitulo" accessibilityRole="header">
            Habitaciones
          </Texto>
          {busqueda.room_types.length === 0 ? <Aviso texto="Este hotel todavía no tiene habitaciones en la app. Llama a recepción para reservar." /> : null}
          <View accessibilityRole="radiogroup" style={{ gap: space[3] }}>
            {busqueda.room_types.map((t) => (
              <OpcionHabitacion key={t.uuid} habitacion={t} huespedes={busqueda.guests} elegida={t.uuid === elegida} onPress={() => setElegida(t.uuid)} />
            ))}
          </View>
        </View>
      ) : null}

      {habitacion && !apagado ? (
        <View style={{ gap: space[4] }}>
          <Texto variante="subtitulo" accessibilityRole="header">
            Tus datos
          </Texto>
          {cuenta ? (
            <View style={{ padding: space[3], borderRadius: radius.control, backgroundColor: colors.surface, gap: 2 }}>
              <Texto variante="cuerpoFuerte">{cuenta.full_name}</Texto>
              <Texto variante="chico" tono="muted">
                {cuenta.email}
                {cuenta.phone ? ` · ${cuenta.phone}` : ''}
              </Texto>
            </View>
          ) : (
            <Texto variante="chico" tono="muted">
              Para reservar entra a tu cuenta: así recepción sabe quién llega y te avisamos cuando confirme.
            </Texto>
          )}
          {pideTelefono ? (
            <Campo
              etiqueta="Teléfono"
              value={telefono}
              onChangeText={(t) => {
                setTelefono(t.replace(/[^\d ]/g, '').slice(0, 14));
                if (errores.phone) setErrores(({ phone: _p, ...resto }) => resto);
              }}
              error={errores.phone}
              ayuda="Recepción te llama si hace falta."
              placeholder="10 dígitos"
              keyboardType="phone-pad"
              autoComplete="tel"
            />
          ) : null}
          <Campo
            etiqueta="Algo que debamos saber (opcional)"
            value={nota}
            onChangeText={(t) => setNota(t.slice(0, 500))}
            error={errores.notes}
            placeholder="Llego tarde, viajo con mascota…"
            multiline
          />
          {conTarjeta || conPaypal ? (
            <OpcionesPago
              metodo={pago}
              onCambio={setMetodo}
              conTarjeta={conTarjeta ? { titulo: 'Pagar ahora con tarjeta', detalle: 'Tu reservación queda confirmada al momento. Si cancelas antes del día de llegada, te devolvemos todo.' } : undefined}
              conPaypal={conPaypal ? { titulo: 'Pagar ahora con PayPal', detalle: 'Con tu cuenta de PayPal. Queda confirmada al momento.' } : undefined}
              enLugar={{ titulo: 'Pagar al llegar', detalle: 'En recepción. Recepción confirma tu reservación.' }}
            />
          ) : (
            <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center', padding: space[4], borderRadius: radius.card, borderWidth: 1.5, borderColor: colors.primary }}>
              <HandCoins size={26} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Texto variante="cuerpoFuerte">Pago en el hotel</Texto>
                <Texto variante="chico" tono="muted">
                  Pagas en recepción al llegar. Puedes cancelar sin costo hasta un día antes.
                </Texto>
              </View>
            </View>
          )}
          {habitacion.sample ? <Texto variante="chico" tono="muted">El precio es de referencia: recepción lo confirma.</Texto> : null}
        </View>
      ) : null}
    </Formulario>
  );
}

function Resumen({ titulo, valor, activo }: { titulo: string; valor: string; activo: boolean }) {
  return (
    <View style={{ flex: 1, padding: space[3], borderRadius: radius.control, borderWidth: 1.5, borderColor: activo ? colors.primary : colors.border, gap: 2 }}>
      <Texto variante="etiqueta" tono="muted">
        {titulo}
      </Texto>
      <Texto variante="cuerpoFuerte" cifra>
        {valor}
      </Texto>
    </View>
  );
}

function OpcionHabitacion({ habitacion: t, huespedes, elegida, onPress }: { habitacion: RoomTypeDisponible; huespedes: number; elegida: boolean; onPress: () => void }) {
  const sirve = t.available > 0 && t.fits;
  const nota = !t.fits ? `Para hasta ${personas(t.capacity)}` : t.available < 1 ? 'Sin lugar en esas fechas' : t.available <= 2 ? (t.available === 1 ? 'Queda 1' : 'Quedan 2') : null;

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: elegida, disabled: !sirve }}
      accessibilityLabel={`${t.name}, ${pesos(t.total_cents)} en total${nota ? `. ${nota}` : ''}`}
      disabled={!sirve}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: space[3],
        padding: space[3],
        borderRadius: radius.card,
        borderWidth: elegida ? 2 : 1,
        borderColor: elegida ? colors.primary : colors.border,
        backgroundColor: pressed ? colors.surface : colors.bg,
        opacity: sirve ? 1 : 0.55,
      })}
    >
      <Imagen url={t.photo_url} iconoVacio={Bed} descripcion={t.name} style={{ width: 84, height: 84, borderRadius: radius.control }} />
      <View style={{ flex: 1, gap: 4 }}>
        <Texto variante="cuerpoFuerte">{t.name}</Texto>
        <Texto variante="chico" tono="muted">
          Hasta {personas(t.capacity)} · {pesos(t.price_night_cents)} por noche
        </Texto>
        <Texto variante="cuerpoFuerte" tono="primary" cifra>
          {pesos(t.total_cents)}
        </Texto>
        {nota ? (
          <Texto variante="chico" tono={sirve ? 'primary' : 'muted'}>
            {nota}
            {!t.fits ? ` (buscas ${personas(huespedes)})` : ''}
          </Texto>
        ) : null}
      </View>
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          borderWidth: 2,
          borderColor: elegida ? colors.primary : colors.border,
          alignItems: 'center',
          justifyContent: 'center',
          alignSelf: 'center',
        }}
      >
        {elegida ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary }} /> : null}
      </View>
    </Pressable>
  );
}
