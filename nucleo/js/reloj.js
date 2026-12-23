/** La hora de la app. Las pruebas y la demostración la pueden fijar. */
import { aFecha } from './fechas.js';

export const reloj = {
  ahora: () => Date.now(),
  hoy: () => aFecha(reloj.ahora()),
  fijar(t) { const d = t - Date.now(); reloj.ahora = () => Date.now() + d; },
};
