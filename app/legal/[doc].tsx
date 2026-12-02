/**
 * El aviso de privacidad y los términos (fase 7), dentro de la app: Apple y
 * Google piden que se puedan leer desde ella. El texto es el mismo del sitio
 * (`GET /legal/{doc}`); lo edita el administrador en el panel.
 */

import { useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { documentoLegal } from '../../src/api/avisos';
import { Boton } from '../../src/components/boton';
import { Encabezado } from '../../src/components/encabezado';
import { Cargando, ErrorCarga } from '../../src/components/estados';
import { Texto } from '../../src/components/texto';
import { abrir } from '../../src/lib/abrir';
import { diaLargo } from '../../src/lib/fechas';
import { useCarga } from '../../src/lib/useCarga';
import { colors, GUTTER, space } from '../../src/theme';

export default function Legal() {
  const { doc: param } = useLocalSearchParams<{ doc: string }>();
  const doc = param === 'terminos' ? 'terminos' : 'privacidad';
  const carga = useCarga(`legal:${doc}`, () => documentoLegal(doc));
  const d = carga.data;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Encabezado titulo={doc === 'terminos' ? 'Términos y condiciones' : 'Aviso de privacidad'} />
      {carga.cargando && !d ? <Cargando /> : null}
      {carga.error && !d ? (
        <View style={{ paddingHorizontal: GUTTER }}>
          <ErrorCarga error={carga.error} onReintentar={carga.recargar} />
        </View>
      ) : null}
      {d ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: space[2], paddingBottom: space[8], gap: space[3] }}>
          {/^\d{4}-\d{2}-\d{2}$/.test(d.updated_on) ? (
            <Texto variante="chico" tono="muted">
              Última actualización: {diaLargo(d.updated_on)}.
            </Texto>
          ) : null}
          {d.blocks.map((b, i) =>
            b.type === 'h' ? (
              <Texto key={i} variante="subtitulo" accessibilityRole="header" style={{ marginTop: space[3] }}>
                {b.text}
              </Texto>
            ) : b.type === 'li' ? (
              <View key={i} style={{ flexDirection: 'row', gap: space[2], paddingLeft: space[1] }}>
                <Texto variante="cuerpo" tono="primary" importantForAccessibility="no">
                  •
                </Texto>
                <Texto variante="cuerpo" style={{ flex: 1 }}>
                  {b.text}
                </Texto>
              </View>
            ) : (
              <Texto key={i} variante="cuerpo">
                {b.text}
              </Texto>
            ),
          )}
          <Boton titulo="Abrir en el sitio" variante="texto" onPress={() => void abrir(d.url, 'el sitio')} />
        </ScrollView>
      ) : null}
    </SafeAreaView>
  );
}
