import atora from './atora.js';
import noresponde from './noresponde.js';
import pecho from './pecho.js';
import sangra from './sangra.js';
import quemo from './quemo.js';
import enveneno from './enveneno.js';
import convulsiona from './convulsiona.js';
import cabeza from './cabeza.js';
import derrame from './derrame.js';
import alergia from './alergia.js';

/** Las diez, en el orden de la pantalla. `edades`: cuando los pasos cambian según quién sea. */
export const SITUACIONES = [
  { id: 'atora', icono: 'wind', titulo: 'Se atora', guia: atora, edades: ['adulto', 'bebe', 'embarazada'], nombres: { embarazada: ['Embarazada', 'O si no logras rodearla con los brazos'] } },
  { id: 'noresponde', icono: 'heartbeat', titulo: 'No responde', guia: noresponde, edades: ['adulto', 'nino', 'bebe'], nombres: { adulto: ['Adulto', 'Desde la adolescencia'] } },
  { id: 'pecho', icono: 'heart-break', titulo: 'Dolor de pecho', guia: pecho },
  { id: 'sangra', icono: 'drop', titulo: 'Sangra mucho', guia: sangra },
  { id: 'quemo', icono: 'fire', titulo: 'Se quemó', guia: quemo },
  { id: 'enveneno', icono: 'skull', titulo: 'Se envenenó', guia: enveneno },
  { id: 'convulsiona', icono: 'lightning', titulo: 'Convulsiona', guia: convulsiona },
  { id: 'cabeza', icono: 'brain', titulo: 'Golpe en la cabeza', guia: cabeza, edades: ['adulto', 'bebe'] },
  { id: 'derrame', icono: 'smiley-sad', titulo: 'Cara caída, no habla bien', guia: derrame },
  { id: 'alergia', icono: 'bug', titulo: 'Reacción alérgica', guia: alergia, edades: ['adulto', 'embarazada'], nombres: { adulto: ['Cualquier persona', ''] } },
];

export const EDADES = {
  adulto: ['Adulto o niño', 'Mayor de 1 año'],
  nino: ['Niño', 'De 1 año a la adolescencia'],
  bebe: ['Bebé', 'Menos de 1 año'],
  embarazada: ['Embarazada', ''],
};

/** Los títulos de las cuatro salidas, para personas. */
export const TITULOS = { ahora: 'Llama al 911', llama: 'Llama al médico', hoy: 'Ve hoy al médico', cuida: 'Cuida en casa' };

const PORID = Object.fromEntries(SITUACIONES.map((s) => [s.id, s]));
export const situacion = (id) => PORID[id];
/** Cómo se llama cada edad en esta situación: [título, detalle]. */
export const nombreEdad = (s, e) => s.nombres?.[e] ?? EDADES[e];

export function guiaDe(id, edad) {
  const s = PORID[id], g = s && (s.edades ? s.guia[s.edades.includes(edad) ? edad : s.edades[0]] : s.guia.todos);
  return g && { id: `${id}/${s.edades ? (s.edades.includes(edad) ? edad : s.edades[0]) : 'todos'}`, ...g };
}
export const todasLasGuias = () => SITUACIONES.flatMap((s) => (s.edades ? s.edades.map((e) => guiaDe(s.id, e)) : [guiaDe(s.id)]));
