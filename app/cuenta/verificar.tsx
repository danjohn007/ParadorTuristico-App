/**
 * Confirmar el correo con el código de 6 dígitos (`POST /auth/verify-email`).
 *
 * Sale sola después de crear la cuenta y se puede saltar: pedir no lo exige.
 * Mientras falte, Perfil lo recuerda y trae aquí. Por ese correo llega la
 * recuperación de la contraseña.
 */

import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import type { ApiError } from '../../src/api/client';
import { confirmarCorreo, reenviarCodigo } from '../../src/api/cuenta';
import { Boton } from '../../src/components/boton';
import { CampoCodigo } from '../../src/components/campo';
import { Aviso } from '../../src/components/estados';
import { Formulario } from '../../src/components/formulario';
import { Texto } from '../../src/components/texto';
import { useSesion } from '../../src/cuenta/sesion';
import { regresar } from '../../src/lib/regresar';
import { space } from '../../src/theme';

/** Segundos antes de poder pedir otro código. */
const ESPERA = 60;

export default function Verificar() {
  const { cuenta, setCuenta } = useSesion();
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [nota, setNota] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  // Recién creada la cuenta, el código acaba de salir: no se ofrece otro de inmediato.
  const { recien } = useLocalSearchParams<{ recien?: string }>();
  const [falta, setFalta] = useState(recien === '1' ? ESPERA : 0);

  useEffect(() => {
    if (falta <= 0) return;
    const reloj = setTimeout(() => setFalta((f) => f - 1), 1000);
    return () => clearTimeout(reloj);
  }, [falta]);

  const confirmar = async (c: string = codigo) => {
    setError(null);
    setNota(null);

    if (c.length !== 6) {
      setError('El código tiene 6 dígitos.');
      return;
    }

    setEnviando(true);

    try {
      const r = await confirmarCorreo(c);
      setCuenta(r.account);
      regresar();
    } catch (e) {
      const err = e as ApiError;
      setError(err.fields?.code ?? err.message);
    } finally {
      setEnviando(false);
    }
  };

  const reenviar = async () => {
    setError(null);
    setNota(null);

    try {
      const r = await reenviarCodigo();
      if (r.already_verified) {
        setNota('Tu correo ya estaba confirmado.');
        return;
      }
      setNota(r.sent ? 'Te mandamos un código nuevo. Si no lo ves, revisa la carpeta de spam.' : 'No pudimos mandar el correo ahora. Inténtalo en un rato.');
      setFalta(ESPERA);
    } catch (e) {
      setError((e as ApiError).message);
    }
  };

  if (cuenta?.email_verified) {
    return (
      <Formulario titulo="Confirmar correo">
        <Texto variante="titulo">Tu correo ya está confirmado</Texto>
        <Boton titulo="Listo" onPress={regresar} />
      </Formulario>
    );
  }

  return (
    <Formulario titulo="Confirmar correo">
      <View style={{ gap: space[2] }}>
        <Texto variante="etiqueta" tono="primary">
          Un paso más
        </Texto>
        <Texto variante="titulo" accessibilityRole="header">
          Confirma tu correo
        </Texto>
        <Texto tono="muted">
          Te mandamos un código de 6 dígitos a <Texto variante="cuerpoFuerte">{cuenta?.email ?? 'tu correo'}</Texto>. Vence en 15 minutos.
        </Texto>
        <Texto variante="chico" tono="muted">
          Puede tardar un par de minutos en llegar. Si no lo ves, revisa también la carpeta de spam o promociones.
        </Texto>
      </View>

      <View style={{ gap: space[4] }}>
        <CampoCodigo valor={codigo} onChange={setCodigo} onListo={(c) => void confirmar(c)} />

        {error ? <Aviso tono="error" texto={error} /> : null}
        {nota ? <Aviso texto={nota} /> : null}

        <Boton titulo="Confirmar" cargando={enviando} onPress={() => void confirmar()} />
        <Boton
          titulo={falta > 0 ? `Pedir otro código en ${falta} s` : 'Mandar otro código'}
          variante="texto"
          desactivado={falta > 0}
          onPress={() => void reenviar()}
        />
        <Boton titulo="Ahora no" variante="texto" descripcion="Confirmar el correo después" onPress={regresar} />
      </View>
    </Formulario>
  );
}
