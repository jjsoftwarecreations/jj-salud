/** El mensaje que ya va escrito para el doctor. La persona lo lee en WhatsApp y es ella quien aprieta enviar. */
export function saludo(contacto) {
  const n = contacto?.nombre ?? '';
  return /^(dra\.?|doctora|dr\.?|doctor)\b/i.test(n) ? `Hola, ${n}.` : 'Hola.';
}
/** «la Dra. Vera», «el Dr. Paz», «Clínica del Sol». */
export const conArticulo = (n) => (/^(dra\.?|doctora)\s/i.test(n) ? `la ${n}` : /^(dr\.?|doctor)\s/i.test(n) ? `el ${n}` : n);
/** «Al Dr. Paz», «A la Dra. León», «A Luis». */
export const paraQuien = (n) => { const x = conArticulo(n); return x.startsWith('el ') ? `Al ${x.slice(3)}` : `A ${x}`; };
const punto = (t) => (/[.!?]$/.test(t) ? t : `${t}.`);

/**
 * `quien`: «Rosa, 58 años». `que`: lo que pasa, en sus palabras: «tiene 39 de fiebre desde anoche». `toma`: [«una tableta diaria para la presión», …].
 * `control`: «el 8 de enero», si ya hay una cita.
 */
export function mensaje({ contacto, quien, que, alergias, toma = [], control, pregunta = true }) {
  const partes = [`${saludo(contacto)} ${punto(que ? `${quien}, ${que[0].toLowerCase()}${que.slice(1)}` : `Le escribo por ${quien}`)}`];
  partes.push(`Alergias: ${punto(alergias || 'ninguna anotada')}`);
  partes.push(toma.length ? `Toma: ${punto(toma.join('; '))}` : 'No toma ninguna medicina.');
  if (que && pregunta) partes.push(control ? `¿Vamos hoy, o esperamos a la cita del ${control}?` : '¿Vamos hoy?');
  return partes.join('\n');
}
