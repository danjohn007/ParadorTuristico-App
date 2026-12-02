/**
 * Entrar o crear cuenta, en una sola pantalla (docs/03-API.md §3):
 *
 *   1. El correo → `POST /auth/check-email` dice si ya hay cuenta.
 *   2a. Hay cuenta: la contraseña, y «¿Olvidaste tu contraseña?».
 *   2b. No hay: nombre, teléfono (opcional) y una contraseña de 8 o más.
 *
 * Se abre encima de quien la pidió (el carrito, Perfil, Pedidos) y al terminar
 * regresa ahí. Tras crear la cuenta pasa antes por confirmar el correo, que se
 * puede saltar.
 *
 * Solo correo y contraseña en esta fase: Google y Apple esperan a que el
 * servidor tenga sus client IDs (y si se ofrece Google, Apple exige Apple).
 */

import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import type { TextInput } from 'react-native';
import { Pressable, View } from 'react-native';

import type { ApiError } from '../../src/api/client';
import { entrar, registrarse, revisarCorreo } from '../../src/api/cuenta';
import { Boton } from '../../src/components/boton';
import { Campo } from '../../src/components/campo';
import { Aviso } from '../../src/components/estados';
import { Formulario } from '../../src/components/formulario';
import { Texto } from '../../src/components/texto';
import { useSesion } from '../../src/cuenta/sesion';
import { regresar } from '../../src/lib/regresar';
import { colors, space } from '../../src/theme';

type Paso = 'correo' | 'entrar' | 'registro';

const CORREO = /^\S+@\S+\.\S+$/;

export default function Entrar() {
  const { motivo } = useLocalSearchParams<{ motivo?: string }>();
  const { iniciar } = useSesion();
  const [paso, setPaso] = useState<Paso>('correo');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const campoPassword = useRef<TextInput>(null);
  const campoTelefono = useRef<TextInput>(null);

  const correo = email.trim().toLowerCase();

  /** Corre `accion` con la ruedita, y pinta los errores del servidor donde van. */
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

  const continuar = () => {
    if (!CORREO.test(correo)) {
      setErrores({ email: 'Escribe un correo válido, como nombre@correo.com.' });
      return;
    }

    void intentar(async () => {
      const r = await revisarCorreo(correo);
      setPaso(r.next === 'login' ? 'entrar' : 'registro');
      setPassword('');
    });
  };

  const alEntrar = () => {
    if (!password) {
      setErrores({ password: 'Escribe tu contraseña.' });
      return;
    }

    void intentar(async () => {
      const sesion = await entrar(correo, password);
      await iniciar(sesion);
      regresar();
    });
  };

  const alRegistrarse = () => {
    const faltan: Record<string, string> = {};
    const tel = telefono.replace(/\D/g, '');
    if (nombre.trim().length < 3) faltan.full_name = 'Escribe tu nombre.';
    if (tel && tel.length !== 10) faltan.phone = 'El teléfono lleva 10 dígitos.';
    if (password.length < 8) faltan.password = 'Usa al menos 8 caracteres.';
    if (Object.keys(faltan).length) {
      setErrores(faltan);
      return;
    }

    void intentar(async () => {
      const sesion = await registrarse({ full_name: nombre.trim(), email: correo, password, ...(tel ? { phone: tel } : {}) });
      await iniciar(sesion);
      // La pantalla de confirmar toma el lugar de esta: al terminar, regresa a quien abrió «Entrar».
      if (sesion.needs_email_verification) router.replace({ pathname: '/cuenta/verificar', params: { recien: '1' } });
      else regresar();
    });
  };

  const cambiarCorreo = () => {
    setPaso('correo');
    setError(null);
    setErrores({});
  };

  return (
    <Formulario titulo={paso === 'registro' ? 'Crear cuenta' : 'Entrar'}>
      <View style={{ gap: space[2] }}>
        <Texto variante="titulo" accessibilityRole="header">
          {paso === 'correo' ? 'Entra o crea tu cuenta' : paso === 'entrar' ? 'Qué gusto verte de nuevo' : 'Crea tu cuenta'}
        </Texto>
        <Texto tono="muted">
          {paso === 'correo'
            ? motivo === 'pedir'
              ? 'Para mandar tu pedido necesitas una cuenta. Así el negocio sabe de quién es y te avisamos cuando esté listo.'
              : motivo === 'reservar'
                ? 'Para reservar necesitas una cuenta. Así recepción sabe quién llega y te avisamos cuando confirme.'
                : motivo === 'factura'
                  ? 'Para pedir tu factura necesitas una cuenta. Así te avisamos cuando esté lista y la tienes siempre a la mano.'
              : 'Con tu cuenta pides en los negocios del parador y sigues tu pedido desde aquí.'
            : paso === 'entrar'
              ? 'Ya tienes cuenta con este correo. Escribe tu contraseña.'
              : 'No hay cuenta con este correo. Te pedimos tres datos y listo.'}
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
            returnKeyType="next"
            onSubmitEditing={continuar}
            autoFocus
          />
          {error ? <Aviso tono="error" texto={error} /> : null}
          <Boton titulo="Continuar" cargando={enviando} onPress={continuar} />
        </View>
      ) : (
        <View style={{ gap: space[4] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], padding: space[3], borderRadius: 10, backgroundColor: colors.surface }}>
            <Texto variante="cuerpoFuerte" numberOfLines={1} style={{ flex: 1 }}>
              {correo}
            </Texto>
            <Pressable accessibilityRole="button" accessibilityLabel="Usar otro correo" onPress={cambiarCorreo} hitSlop={10} style={{ minHeight: 44, justifyContent: 'center' }}>
              <Texto variante="chico" tono="primary">
                Cambiar
              </Texto>
            </Pressable>
          </View>

          {paso === 'registro' ? (
            <>
              <Campo
                etiqueta="Tu nombre"
                value={nombre}
                onChangeText={setNombre}
                error={errores.full_name}
                placeholder="Nombre y apellido"
                autoCapitalize="words"
                autoComplete="name"
                textContentType="name"
                returnKeyType="next"
                onSubmitEditing={() => campoTelefono.current?.focus()}
                autoFocus
              />
              <Campo
                ref={campoTelefono}
                etiqueta="Teléfono (opcional)"
                value={telefono}
                onChangeText={setTelefono}
                error={errores.phone}
                ayuda="10 dígitos. Por si el negocio necesita llamarte por tu pedido."
                placeholder="442 123 4567"
                keyboardType="phone-pad"
                autoComplete="tel"
                textContentType="telephoneNumber"
                returnKeyType="next"
                onSubmitEditing={() => campoPassword.current?.focus()}
              />
            </>
          ) : null}

          <Campo
            ref={campoPassword}
            etiqueta={paso === 'registro' ? 'Crea una contraseña' : 'Contraseña'}
            value={password}
            onChangeText={setPassword}
            error={errores.password ?? errores.email}
            ayuda={paso === 'registro' ? 'Al menos 8 caracteres.' : undefined}
            secreto
            autoCapitalize="none"
            autoComplete={paso === 'registro' ? 'new-password' : 'current-password'}
            textContentType={paso === 'registro' ? 'newPassword' : 'password'}
            returnKeyType="go"
            onSubmitEditing={paso === 'registro' ? alRegistrarse : alEntrar}
            autoFocus={paso === 'entrar'}
          />

          {error ? <Aviso tono="error" texto={error} /> : null}

          {paso === 'entrar' ? (
            <>
              <Boton titulo="Entrar" cargando={enviando} onPress={alEntrar} />
              <Boton titulo="¿Olvidaste tu contraseña?" variante="texto" onPress={() => router.push({ pathname: '/cuenta/olvide', params: { email: correo } })} />
            </>
          ) : (
            <>
              <Boton titulo="Crear cuenta" cargando={enviando} onPress={alRegistrarse} />
              <Texto variante="chico" tono="muted" centro>
                Al crear tu cuenta aceptas los{' '}
                <Texto variante="chico" tono="primary" accessibilityRole="link" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terminos' } })}>
                  términos
                </Texto>{' '}
                y el{' '}
                <Texto variante="chico" tono="primary" accessibilityRole="link" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacidad' } })}>
                  aviso de privacidad
                </Texto>
                .
              </Texto>
            </>
          )}
        </View>
      )}
    </Formulario>
  );
}
