/**
 * El calendario para elegir llegada y salida (captura «Reservaciones de
 * hotel»): un mes a la vez, el primer toque es la llegada y el segundo la
 * salida; las noches de en medio se pintan de rosa.
 *
 * Hecho a mano y no con el selector del sistema: así se ve el rango completo,
 * funciona igual en iOS, Android y la web, y no agrega un módulo nativo.
 * Las fechas son «YYYY-MM-DD» del centro de México (src/lib/fechas.ts).
 *
 * Con `unDia` sirve para elegir una sola fecha (la del ticket de una factura),
 * y `desde` deja elegir días pasados.
 */

import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { diaLargo, hoyEnMexico, nombreMes, semanasDelMes, sumarDias } from '../lib/fechas';
import { colors, fonts, radius, space, TOUCH } from '../theme';
import { CaretLeft, CaretRight } from './iconos';
import { Texto } from './texto';

const ROSA = '#FDECEE';
const SEMANA = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

interface Props {
  llegada: string | null;
  salida: string | null;
  onCambio: (llegada: string | null, salida: string | null) => void;
  /** Hasta cuántos días adelante se puede llegar. */
  diasAdelante?: number;
  /** El primer día que se puede elegir. Por omisión, hoy. */
  desde?: string;
  /** Elegir un solo día: cada toque cambia la fecha. */
  unDia?: boolean;
}

export function Calendario({ llegada, salida, onCambio, diasAdelante = 180, desde, unDia }: Props) {
  const hoy = hoyEnMexico();
  const primero = desde ?? hoy;
  const limite = sumarDias(hoy, diasAdelante);
  const base = llegada ?? hoy;
  const [mes, setMes] = useState({ anio: Number(base.slice(0, 4)), mes: Number(base.slice(5, 7)) - 1 });

  const esHoyMes = mes.anio * 12 + mes.mes <= Number(primero.slice(0, 4)) * 12 + Number(primero.slice(5, 7)) - 1;
  const ultimo = { anio: Number(limite.slice(0, 4)), mes: Number(limite.slice(5, 7)) - 1 };
  const esUltimoMes = mes.anio > ultimo.anio || (mes.anio === ultimo.anio && mes.mes >= ultimo.mes);

  const mover = (n: number) =>
    setMes(({ anio, mes: m }) => {
      const total = anio * 12 + m + n;
      return { anio: Math.floor(total / 12), mes: total % 12 };
    });

  const tocar = (dia: string) => {
    // Sin llegada, o con las dos ya puestas, o tocando antes de la llegada: empieza de nuevo.
    if (unDia || !llegada || salida || dia <= llegada) onCambio(dia, null);
    else onCambio(llegada, dia);
  };

  return (
    <View style={{ gap: space[2] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Flecha icono="atras" desactivada={esHoyMes} onPress={() => mover(-1)} />
        <Texto variante="cuerpoFuerte" accessibilityRole="header" accessibilityLiveRegion="polite">
          {nombreMes(mes.anio, mes.mes)}
        </Texto>
        <Flecha icono="adelante" desactivada={esUltimoMes} onPress={() => mover(1)} />
      </View>

      <View style={{ flexDirection: 'row' }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {SEMANA.map((d, i) => (
          <Texto key={i} variante="chico" tono="muted" centro style={{ flex: 1 }}>
            {d}
          </Texto>
        ))}
      </View>

      {semanasDelMes(mes.anio, mes.mes).map((semana, s) => (
        <View key={s} style={{ flexDirection: 'row' }}>
          {semana.map((dia, i) => {
            if (!dia) return <View key={i} style={{ flex: 1, height: TOUCH }} />;

            const fuera = dia < primero || dia > limite;
            const extremo = dia === llegada || dia === salida;
            const enMedio = !!llegada && !!salida && dia > llegada && dia < salida;
            const pegadoIzq = enMedio || (dia === salida && !!llegada);
            const pegadoDer = enMedio || (dia === llegada && !!salida);
            const papel = dia === llegada ? ', llegada' : dia === salida ? ', salida' : enMedio ? ', noche de tu estancia' : '';

            return (
              <View key={dia} style={{ flex: 1, height: TOUCH, justifyContent: 'center' }}>
                {/* La franja rosa que une llegada y salida. */}
                {pegadoIzq || pegadoDer ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: 4,
                      bottom: 4,
                      left: pegadoIzq ? 0 : '50%',
                      right: pegadoDer ? 0 : '50%',
                      backgroundColor: ROSA,
                    }}
                  />
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${diaLargo(dia, hoy)}${papel}`}
                  accessibilityState={{ disabled: fuera, selected: extremo }}
                  disabled={fuera}
                  onPress={() => tocar(dia)}
                  style={({ pressed }) => ({
                    alignSelf: 'center',
                    width: 40,
                    height: 40,
                    borderRadius: radius.pill,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: extremo ? colors.primary : pressed ? colors.border : 'transparent',
                  })}
                >
                  <Texto
                    cifra
                    style={{
                      fontFamily: extremo || dia === hoy ? fonts.bold : fonts.medium,
                      color: extremo ? colors.onPrimary : fuera ? '#B5B5B8' : colors.ink,
                      textDecorationLine: dia === hoy && !extremo ? 'underline' : 'none',
                    }}
                  >
                    {Number(dia.slice(8))}
                  </Texto>
                </Pressable>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function Flecha({ icono, desactivada, onPress }: { icono: 'atras' | 'adelante'; desactivada: boolean; onPress: () => void }) {
  const Icono = icono === 'atras' ? CaretLeft : CaretRight;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={icono === 'atras' ? 'Mes anterior' : 'Mes siguiente'}
      accessibilityState={{ disabled: desactivada }}
      disabled={desactivada}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({ width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center', opacity: desactivada ? 0.3 : pressed ? 0.6 : 1 })}
    >
      <Icono size={22} weight="bold" color={colors.ink} />
    </Pressable>
  );
}
