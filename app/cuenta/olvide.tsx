/**
 * «¿Olvidaste tu contraseña?» (docs/03-API.md §3), en dos pasos:
 *
 *   1. El correo → `POST /auth/forgot-password` manda un código. Contesta
 *      igual aunque no haya cuenta, para no decir quién tiene una.
 *   2. El código y la contraseña nueva → `POST /auth/reset-password`, que
 *      cierra las demás sesiones. Luego se entra con la nueva y se regresa a
 *      donde se abrió «Entrar».
 *
 * (El flujo es el de ID Gym, src/screens/correo-codigo-clave.tsx.)
 */

import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { TextInput } from 'react-native';
import { View } from 'react-native';

import type { ApiError } from '../../src/api/client';
import { entrar, nuevaContrasena, olvideContrasena } from '../../src/api/cuenta';
import { Boton } from '../../src/components/boton';
import { Campo, CampoCodigo } from '../../src/components/campo';
import { Aviso } from '../../src/components/estados';
import { Formulario } from '../../src/components/formulario';
import { Texto } from '../../src/components/texto';
import { useSesion } from '../../src/cuenta/sesion';
import { space } from '../../src/theme';

/** Segundos antes de poder pedir otro código. */
const ESPERA = 60;

export default function Olvide() {
  const params = useLocalSearchParams<{ email?: string }>();
  const { iniciar } = useSesion();
  const [paso, setPaso] = useState<'correo' | 'codigo'>('correo');
  const [email, setEmail] = useState(params.email ?? '');
  const [codigo, setCodigo] = useState('');
  const [password, setPassword] = useState('');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [falta, setFalta] = useState(0);
  const campoPassword = useRef<TextInput>(null);

  useEffect(() => {
    if (falta <= 0) return;
    const reloj = setTimeout(() => setFalta((f) => f - 1), 1000);
    return () => clearTimeout(reloj);
  }, [falta]);

  const correo = email.trim().toLowerCase();

  const intentar = async (accion: () => Promise<void>) => {
    setError(null);
    setErrores({});
    setEnviando(true);

    try {
      await accion();
    } catch (e) {
      const err = e as ApiError;
      if (Object.keys(err.fields ?? {}).length) setErrores(err.fields);
      else setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  const mandar = () => {
    if (!/^\S+@\S+\.\S+$/.test(correo)) {
      setErrores({ email: 'Escribe un correo válido, como nombre@correo.com.' });
      return;
    }

    void intentar(async () => {
      await olvideContrasena(correo);
      setPaso('codigo');
      setFalta(ESPERA);
    });
  };

  const confirmar = () => {
    const faltan: Record<string, string> = {};
    if (codigo.length !== 6) faltan.code = 'El código tiene 6 dígitos.';
    if (password.length < 8) faltan.password = 'Usa al menos 8 caracteres.';
    if (Object.keys(faltan).length) {
      setErrores(faltan);
      return;
    }

    void intentar(async () => {
      await nuevaContrasena({ email: correo, code: codigo, password });
      await iniciar(await entrar(correo, password));
      // Esta pantalla y la de «Entrar»: de vuelta a quien la abrió.
      if (router.canDismiss()) router.dismiss(2);
      else router.replace('/');
    });
  };

  return (
    <Formulario titulo="Recuperar contraseña">
      <View style={{ gap: space[2] }}>
        <Texto variante="titulo" accessibilityRole="header">
          {paso === 'correo' ? '¿Olvidaste tu contraseña?' : 'Revisa tu correo'}
        </Texto>
        <Texto tono="muted">
          {paso === 'correo'
            ? 'Te mandamos un código de 6 dígitos a tu correo para que elijas una nueva.'
            : `Si hay una cuenta con ${correo}, te llegó un código de 6 dígitos. Vence en 15 minutos; si no lo ves, revisa la carpeta de spam.`}
        </Texto>
      </View>

      {paso === 'correo' ? (
        <View style={{ gap: space[4] }}>
          <Campo
            etiqueta="Correo"
            value={email}
            onChangeText={setEmail}
            error={errores.email}
            placeholder="nombre@correo.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={mandar}
          />
          {error ? <Aviso tono="error" texto={error} /> : null}
          <Boton titulo="Mandar código" cargando={enviando} onPress={mandar} />
        </View>
      ) : (
        <View style={{ gap: space[4] }}>
          <CampoCodigo valor={codigo} onChange={setCodigo} error={errores.code} onListo={() => campoPassword.current?.focus()} />
          <Campo
            ref={campoPassword}
            etiqueta="Contraseña nueva"
            value={password}
            onChangeText={setPassword}
            error={errores.password ?? errores.email}
            ayuda="Al menos 8 caracteres."
            secreto
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            onSubmitEditing={confirmar}
          />
          {error ? <Aviso tono="error" texto={error} /> : null}
          <Boton titulo="Guardar y entrar" cargando={enviando} onPress={confirmar} />
          <Boton titulo={falta > 0 ? `Pedir otro código en ${falta} s` : 'Mandar otro código'} variante="texto" desactivado={falta > 0} onPress={mandar} />
        </View>
      )}
    </Formulario>
  );
}
