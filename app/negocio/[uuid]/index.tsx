/**
 * La ficha de un negocio (`GET /negocios/{uuid}`). El hotel tiene la suya
 * (src/screens/ficha-hotel.tsx); lo que decide cuál se pinta es el tipo que
 * manda la API, nunca el nombre del negocio.
 */

import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { obtenerNegocio } from '../../../src/api/catalogo';
import { Encabezado } from '../../../src/components/encabezado';
import { Cargando, ErrorCarga } from '../../../src/components/estados';
import { useCarga } from '../../../src/lib/useCarga';
import { FichaHotel } from '../../../src/screens/ficha-hotel';
import { FichaNegocio } from '../../../src/screens/ficha-negocio';
import { colors, GUTTER } from '../../../src/theme';

export default function PantallaNegocio() {
  const { uuid } = useLocalSearchParams<{ uuid: string }>();
  const negocio = useCarga(uuid ? `negocio:${uuid}` : null, () => obtenerNegocio(uuid));

  if (negocio.data) {
    return negocio.data.type.key === 'hotel' ? (
      <FichaHotel negocio={negocio.data} recargar={negocio.recargar} actualizando={negocio.actualizando} />
    ) : (
      <FichaNegocio negocio={negocio.data} recargar={negocio.recargar} actualizando={negocio.actualizando} />
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Encabezado titulo="" />
      <View style={{ flex: 1, paddingHorizontal: GUTTER }}>
        {negocio.error ? <ErrorCarga error={negocio.error} onReintentar={negocio.recargar} /> : <Cargando />}
      </View>
    </SafeAreaView>
  );
}
