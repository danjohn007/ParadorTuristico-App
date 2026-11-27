/**
 * Mis datos: nombre y teléfono (`PATCH /me`). El correo se enseña pero no se
 * cambia: el contrato no tiene ruta para cambiarlo (docs/03-API.md §3).
 */

import { useEffect, useState } from 'react';
import { View } from 'react-native';

import type { ApiError } from '../../src/api/client';
import { editarCuenta } from '../../src/api/cuenta';
import { Boton } from '../../src/components/boton';
import { Campo } from '../../src/components/campo';
import { Aviso, Cargando } from '../../src/components/estados';
import { Formulario } from '../../src/components/formulario';
import { Texto } from '../../src/components/texto';
import { useSesion } from '../../src/cuenta/sesion';
import { regresar } from '../../src/lib/regresar';
import { colors, radius, space } from '../../src/theme';

export default function Datos() {
  const { cuenta, setCuenta, cargando } = useSesion();
  const [nombre, setNombre] = useState(cuenta?.full_name ?? '');
  const [telefono, setTelefono] = useState(cuenta?.phone ?? '');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  // Si la pantalla se abrió antes de saber quién es (al arrancar), se llena al llegar la cuenta.
  const uuid = cuenta?.uuid;
  useEffect(() => {
    if (!uuid || !cuenta) return;
    setNombre(cuenta.full_name);
    setTelefono(cuenta.phone ?? '');
    // Solo cuando cambia de cuenta: no pisa lo que se está escribiendo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uuid]);

  if (!cuenta) {
    return (
      <Formulario titulo="Mis datos">
        {cargando ? <Cargando /> : <Texto tono="muted">Tu sesión se cerró. Vuelve a entrar para ver tus datos.</Texto>}
      </Formulario>
    );
  }

  const guardar = async () => {
    setError(null);
    const faltan: Record<string, string> = {};
    const tel = telefono.replace(/\D/g, '');
    if (nombre.trim().length < 3) faltan.full_name = 'Escribe tu nombre.';
    if (tel && tel.length !== 10) faltan.phone = 'El teléfono lleva 10 dígitos.';
    setErrores(faltan);
    if (Object.keys(faltan).length) return;

    setEnviando(true);

    try {
      // Teléfono vacío lo borra de la cuenta.
      const r = await editarCuenta({ full_name: nombre.trim(), phone: tel });
      setCuenta(r.account);
      regresar();
    } catch (e) {
      const err = e as ApiError;
      if (Object.keys(err.fields ?? {}).length) setErrores(err.fields);
      else setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Formulario titulo="Mis datos">
      <View style={{ gap: space[4] }}>
        <Campo etiqueta="Tu nombre" value={nombre} onChangeText={setNombre} error={errores.full_name} autoCapitalize="words" autoComplete="name" textContentType="name" />

        <View style={{ gap: space[2] }}>
          <Texto variante="chico">Correo</Texto>
          <View style={{ minHeight: 52, justifyContent: 'center', paddingHorizontal: space[4], borderRadius: radius.control, borderWidth: 1, borderColor: colors.border }}>
            <Texto tono="muted" selectable>
              {cuenta.email}
            </Texto>
          </View>
          <Texto variante="chico" tono="muted">
            {cuenta.email_verified ? 'Confirmado.' : 'Sin confirmar.'} El correo no se puede cambiar desde la app.
          </Texto>
        </View>

        <Campo
          etiqueta="Teléfono (opcional)"
          value={telefono}
          onChangeText={setTelefono}
          error={errores.phone}
          ayuda="10 dígitos. Por si el negocio necesita llamarte por tu pedido."
          placeholder="442 123 4567"
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
        />

        {error ? <Aviso tono="error" texto={error} /> : null}
        <Boton titulo="Guardar" cargando={enviando} onPress={() => void guardar()} />
      </View>
    </Formulario>
  );
}
