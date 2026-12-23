/** Cuándo toca cada toma. Solo se guarda lo que alguien contestó: las que faltan se calculan. */
import { HORA, DIA, aFecha, aInstante, sumarDias } from './fechas.js';

export const totalTomas = (receta) => (receta.dias ? Math.floor((receta.dias * 24) / receta.cadaHoras) : null);

/** La hora de la toma número `n`, contando desde 0. Las diarias respetan la hora del reloj aunque cambie el horario de verano. */
export function momento(receta, n) {
  if (receta.cadaHoras % 24 === 0) {
    const d = new Date(receta.inicio);
    return aInstante(sumarDias(aFecha(receta.inicio), (n * receta.cadaHoras) / 24), d.getHours(), d.getMinutes());
  }
  return receta.inicio + n * receta.cadaHoras * HORA;
}

/** Las tomas entre dos instantes, incluidos los extremos. */
export function tomasEntre(receta, desde, hasta) {
  const total = totalTomas(receta) ?? Infinity, fin = Math.min(hasta, receta.suspendida ?? Infinity), salida = [];
  let n = Math.max(0, Math.ceil((desde - receta.inicio) / (receta.cadaHoras * HORA)) - 1);
  for (; n < total; n++) {
    const cuando = momento(receta, n);
    if (cuando > fin) break;
    if (cuando >= desde) salida.push({ n, cuando });
  }
  return salida;
}

export const ultimaToma = (receta) => { const total = totalTomas(receta); return total ? momento(receta, total - 1) : null; };

/** Activa mientras le quede alguna toma por delante o de hoy sin contestar. */
export function recetaActiva(receta, ahora) {
  if (receta.suspendida) return false;
  const fin = ultimaToma(receta);
  return fin === null || fin + 12 * HORA > ahora;
}

/** `respuestas`: Map de n a la toma guardada. */
export function estadoToma(toma, respuestas, ahora) {
  const r = respuestas.get(toma.n);
  if (r) return r.estado;
  if (toma.cuando > ahora) return 'programada';
  return ahora - toma.cuando <= 6 * HORA ? 'sonando' : 'sin respuesta';
}

export const respuestasDe = (tomas, receta) => new Map(tomas.filter((x) => x.receta === receta.id).map((x) => [x.n, x]));

/** Con `quedan` pastillas y `porToma` en cada una, el último día que alcanza. */
export function alcanzaHasta(receta, quedan, porToma, ahora) {
  const tomas = Math.floor(quedan / porToma);
  if (tomas <= 0) return aFecha(ahora);
  const proximas = tomasEntre(receta, ahora + 1, ahora + (tomas + 1) * Math.max(receta.cadaHoras * HORA, HORA) + DIA);
  return aFecha((proximas[tomas - 1] ?? proximas.at(-1))?.cuando ?? ahora);
}

/**
 * La lista que recibe Android. Lo que ya pasó se incluye hasta seis horas atrás, por si sonó y nadie contestó;
 * lo anterior a crear la receta no, porque esa alarma nunca existió.
 */
export function avisosDeTomas(receta, tomas, ahora, hasta) {
  if (receta.sinAlarma || receta.suspendida) return [];
  const respuestas = respuestasDe(tomas, receta);
  return tomasEntre(receta, Math.max(ahora - 6 * HORA, receta.creado), hasta).filter((x) => !respuestas.has(x.n));
}
