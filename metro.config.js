/**
 * La configuración de Metro de Expo, sin cambios. Existe para tener dónde
 * agregar algo cuando haga falta (por ejemplo, vaciar en web un módulo que solo
 * es nativo, como Stripe en la fase 4).
 */

const { getDefaultConfig } = require('expo/metro-config');

module.exports = getDefaultConfig(__dirname);
