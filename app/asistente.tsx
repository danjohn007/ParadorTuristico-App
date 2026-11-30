/**
 * El asistente (captura «ChatBot / Facturación»): una conversación guiada por
 * botones (docs/00-PLAN.md §4.9, sin IA). Contesta con lo que ya sabe la app
 * del parador (horario, dirección, negocios abiertos), las preguntas
 * frecuentes del panel (`GET /paradores/{slug}/preguntas`), lleva a pedir
 * factura, reservar o ver pedidos, y pasa a una persona por WhatsApp.
 *
 * Lo que se escribe se busca entre las opciones y las preguntas frecuentes por
 * palabras; si no hay nada parecido, se ofrecen las opciones y el asesor.
 */

import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { listarFacturas, preguntasFrecuentes } from '../src/api/facturas';
import type { PreguntaFrecuente } from '../src/api/types';
import { BotonAtras } from '../src/components/encabezado';
import { PaperPlaneRight } from '../src/components/iconos';
import { Texto } from '../src/components/texto';
import { useSesion } from '../src/cuenta/sesion';
import { abrir } from '../src/lib/abrir';
import { diaCorto } from '../src/lib/fechas';
import { enlaceTelefono, enlaceWhatsApp, normalizar, pesos } from '../src/lib/formato';
import { useCarga } from '../src/lib/useCarga';
import { useConfig, useParador } from '../src/parador/contexto';
import { colors, fonts, GUTTER, radius, space, TOUCH } from '../src/theme';

interface Opcion {
  texto: string;
  hacer: () => void;
}

interface Mensaje {
  id: number;
  de: 'bot' | 'tu';
  texto: string;
  opciones?: Opcion[];
}

export default function Asistente() {
  const parador = useParador();
  const config = useConfig();
  const { cuenta } = useSesion();
  const p = parador.data;
  const slug = p?.slug ?? null;
  const faq = useCarga(slug ? `preguntas:${slug}` : null, () => preguntasFrecuentes(slug ?? ''));
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [texto, setTexto] = useState('');
  const siguiente = useRef(1);
  const scroll = useRef<ScrollView>(null);

  const whatsapp = p?.whatsapp ?? config.data?.whatsapp ?? null;
  const tel = p?.phone ?? config.data?.phone ?? null;

  const decir = (de: 'bot' | 'tu', t: string, opciones?: Opcion[]) =>
    setMensajes((m) => [...m, { id: siguiente.current++, de, texto: t, opciones }]);

  // --- Lo que sabe hacer -------------------------------------------------------

  const menu = (): Opcion[] => [
    { texto: 'Horarios y ubicación', hacer: () => responder('Horarios y ubicación', horarios) },
    { texto: 'Negocios abiertos', hacer: () => responder('Negocios abiertos', abiertos) },
    { texto: 'Quiero solicitar una factura', hacer: () => responder('Quiero solicitar una factura', factura) },
    { texto: 'Seguimiento de mi factura', hacer: () => responder('Seguimiento de mi factura', seguimiento) },
    ...(p?.hotel ? [{ texto: 'Reservar hotel', hacer: () => responder('Reservar hotel', hotel) }] : []),
    { texto: 'Preguntas frecuentes', hacer: () => responder('Preguntas frecuentes', preguntas) },
    { texto: 'Hablar con un asesor', hacer: () => responder('Hablar con un asesor', asesor) },
  ];

  const masAyuda = (): Opcion[] => [{ texto: 'Ver todas las opciones', hacer: () => decir('bot', '¿En qué más te ayudo?', menu()) }];

  const responder = (pregunta: string, contestar: () => void) => {
    decir('tu', pregunta);
    setTimeout(contestar, 250);
  };

  const horarios = () => {
    if (!p) return decir('bot', 'Todavía no cargo los datos del parador. Inténtalo en un momento.', masAyuda());
    const lineas = [`Parador ${p.name}: ${p.hours_text ?? 'abierto todos los días'}.`, p.address ? `Estamos en ${p.address}.` : null].filter(Boolean).join('\n');
    decir('bot', lineas, [
      { texto: 'Cómo llegar', hacer: () => void abrir(p.maps_url, 'el mapa') },
      ...(tel ? [{ texto: 'Llamar', hacer: () => void abrir(enlaceTelefono(tel), 'el teléfono') }] : []),
      ...masAyuda(),
    ]);
  };

  const abiertos = () => {
    const lista = (p?.businesses ?? []).filter((b) => b.open_now);
    if (lista.length === 0) return decir('bot', 'Ahora no veo negocios abiertos. Revisa el directorio para ver sus horarios.', [{ texto: 'Ver directorio', hacer: () => router.push('/directorio') }, ...masAyuda()]);
    const texto = `Ahora están abiertos:\n${lista.slice(0, 10).map((b) => `• ${b.name} · ${b.hours_today}`).join('\n')}${lista.length > 10 ? `\n…y ${lista.length - 10} más.` : ''}`;
    decir('bot', texto, [{ texto: 'Ver directorio', hacer: () => router.push('/directorio') }, { texto: 'Hacer un pedido', hacer: () => router.push({ pathname: '/directorio', params: { pedidos: '1' } }) }, ...masAyuda()]);
  };

  const factura = () => {
    decir('bot', '¡Claro! Para tu factura necesito:\n• El folio y el total de tu ticket (o tu pedido de la app)\n• Tu RFC, razón social, régimen fiscal y código postal\n• El uso del CFDI y tu correo\nTe llega a tu correo en PDF y XML.', [
      { texto: 'Pedir factura', hacer: () => router.push('/facturas/nueva') },
      { texto: 'Ver mis facturas', hacer: () => router.push('/facturas') },
      ...masAyuda(),
    ]);
  };

  const seguimiento = () => {
    if (!cuenta) {
      return decir('bot', 'Para ver tus facturas entra a tu cuenta.', [{ texto: 'Entrar', hacer: () => router.push({ pathname: '/cuenta/entrar', params: { motivo: 'factura' } }) }, ...masAyuda()]);
    }
    listarFacturas(0, 3).then(
      (fs) => {
        if (fs.length === 0) return decir('bot', 'Todavía no tienes solicitudes de factura.', [{ texto: 'Pedir factura', hacer: () => router.push('/facturas/nueva') }, ...masAyuda()]);
        decir('bot', `Tus últimas solicitudes:\n${fs.map((f) => `• ${f.folio} · ${f.business.name} · ${pesos(f.ticket_amount_cents)} (${diaCorto(f.ticket_date)}): ${f.status_label}`).join('\n')}`, [
          { texto: 'Ver mis facturas', hacer: () => router.push('/facturas') },
          ...masAyuda(),
        ]);
      },
      () => decir('bot', 'No pude revisar tus facturas: sin conexión. Inténtalo en un momento.', masAyuda()),
    );
  };

  const hotel = () => {
    const h = p?.hotel;
    if (!h) return decir('bot', 'Este parador no tiene hotel.', masAyuda());
    decir('bot', `${h.name}: elige tus fechas, ve qué habitaciones quedan y reserva. Puedes pagar al llegar o en línea.`, [
      { texto: 'Reservar', hacer: () => router.push({ pathname: '/negocio/[uuid]/reservar', params: { uuid: h.uuid } }) },
      { texto: 'Mis reservaciones', hacer: () => router.push('/reservaciones') },
      ...masAyuda(),
    ]);
  };

  const preguntas = () => {
    const lista = faq.data ?? [];
    if (lista.length === 0) return decir('bot', 'No tengo preguntas frecuentes por ahora. Un asesor te ayuda por WhatsApp.', [{ texto: 'Hablar con un asesor', hacer: asesor }, ...masAyuda()]);
    decir('bot', 'Estas son las preguntas más comunes:', [...lista.map((q) => ({ texto: q.question, hacer: () => responder(q.question, () => contestarPregunta(q)) })), ...masAyuda()]);
  };

  const contestarPregunta = (q: PreguntaFrecuente) => decir('bot', q.answer, masAyuda());

  const asesor = () => {
    if (whatsapp) {
      decir('bot', 'Te paso con una persona del parador por WhatsApp.', masAyuda());
      void abrir(enlaceWhatsApp(whatsapp, `Hola, vengo del asistente de la app (Parador ${p?.name ?? ''}).`), 'WhatsApp');
    } else if (tel) {
      decir('bot', 'Te comunico por teléfono con el parador.', masAyuda());
      void abrir(enlaceTelefono(tel), 'el teléfono');
    } else {
      decir('bot', 'Por ahora no tengo cómo comunicarte con una persona. Inténtalo más tarde.', masAyuda());
    }
  };

  // --- Lo que se escribe ---------------------------------------------------------

  const entender = (t: string) => {
    const n = normalizar(t);
    const tiene = (...palabras: string[]) => palabras.some((w) => n.includes(w));

    if (tiene('factur', 'cfdi', 'rfc')) return tiene('segui', 'estado', 'llego', 'lista', 'mi factura') ? seguimiento() : factura();
    if (tiene('asesor', 'humano', 'persona', 'whatsapp', 'hablar con')) return asesor();
    if (tiene('horario', 'abren', 'cierran', 'hora', 'ubic', 'direcc', 'llegar', 'donde estan')) return horarios();
    if (tiene('hotel', 'habitac', 'reserv', 'cuarto', 'hosped')) return hotel();
    if (tiene('abierto', 'negocio', 'restaur', 'comer', 'cafe')) return abiertos();

    // Las preguntas frecuentes, por palabras en común (de 4 letras o más).
    const mias = new Set(n.split(/[^a-z0-9ñ]+/).filter((w) => w.length >= 4));
    let mejor: PreguntaFrecuente | null = null;
    let puntos = 0;
    for (const q of faq.data ?? []) {
      const comunes = normalizar(`${q.question} ${q.answer}`).split(/[^a-z0-9ñ]+/).filter((w) => mias.has(w)).length;
      if (comunes > puntos) {
        mejor = q;
        puntos = comunes;
      }
    }
    if (mejor) return decir('bot', `${mejor.question}\n${mejor.answer}`, masAyuda());

    decir('bot', 'No estoy seguro de haberte entendido. Elige una opción o habla con un asesor:', menu());
  };

  const enviar = () => {
    const t = texto.trim();
    if (!t) return;
    setTexto('');
    decir('tu', t);
    setTimeout(() => entender(t), 250);
  };

  // El saludo, una vez que se sabe de qué parador.
  useEffect(() => {
    if (mensajes.length === 0 && p) {
      decir('bot', `¡Hola! Soy tu asistente del Parador ${p.name}.\nPuedo ayudarte con:\n• Horarios y ubicación\n• Negocios y servicios\n• Solicitud y seguimiento de facturas\n• Reservar el hotel\n• Preguntas frecuentes`, menu());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p?.slug]);

  const ultimo = mensajes[mensajes.length - 1];

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], paddingHorizontal: GUTTER - space[2], minHeight: TOUCH + space[2], borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <BotonAtras />
        <View style={{ flex: 1 }}>
          <Texto variante="cuerpoFuerte" accessibilityRole="header" style={{ fontFamily: fonts.bold }}>
            Parador San Pedro
          </Texto>
          <Texto variante="chico" tono="muted">
            Asistente virtual
          </Texto>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingRight: space[2] }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.success }} />
          <Texto variante="chico" tono="success">
            En línea
          </Texto>
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scroll}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: GUTTER, gap: space[3], backgroundColor: colors.surface, flexGrow: 1 }}
        >
          {mensajes.map((m) => (
            <View key={m.id} style={{ alignItems: m.de === 'tu' ? 'flex-end' : 'flex-start', gap: space[2] }}>
              <View
                accessibilityLiveRegion={m.de === 'bot' ? 'polite' : undefined}
                style={{
                  maxWidth: '86%',
                  paddingHorizontal: space[4],
                  paddingVertical: space[3],
                  borderRadius: radius.card,
                  borderBottomLeftRadius: m.de === 'bot' ? 4 : radius.card,
                  borderBottomRightRadius: m.de === 'tu' ? 4 : radius.card,
                  backgroundColor: m.de === 'tu' ? colors.primary : colors.bg,
                }}
              >
                <Texto tono={m.de === 'tu' ? 'onPrimary' : 'ink'}>{m.texto}</Texto>
              </View>
              {m === ultimo && m.opciones?.length ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
                  {m.opciones.map((o) => (
                    <Pressable
                      key={o.texto}
                      accessibilityRole="button"
                      onPress={o.hacer}
                      style={({ pressed }) => ({
                        minHeight: 40,
                        justifyContent: 'center',
                        paddingHorizontal: space[3],
                        borderRadius: radius.pill,
                        borderWidth: 1.5,
                        borderColor: colors.primary,
                        backgroundColor: pressed ? colors.border : colors.bg,
                      })}
                    >
                      <Texto variante="chico" tono="primary">
                        {o.texto}
                      </Texto>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          ))}
        </ScrollView>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], paddingHorizontal: GUTTER, paddingVertical: space[2], borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg }}>
          <TextInput
            value={texto}
            onChangeText={(t) => setTexto(t.slice(0, 300))}
            onSubmitEditing={enviar}
            placeholder="Escribe tu mensaje…"
            placeholderTextColor={colors.muted}
            accessibilityLabel="Escribe tu mensaje"
            returnKeyType="send"
            style={{ flex: 1, minHeight: 44, paddingHorizontal: space[4], borderRadius: radius.pill, backgroundColor: colors.surface, fontFamily: fonts.regular, color: colors.ink }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Enviar"
            onPress={enviar}
            style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 })}
          >
            <PaperPlaneRight size={20} weight="fill" color={colors.onPrimary} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
