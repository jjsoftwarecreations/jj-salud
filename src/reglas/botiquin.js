/** El botiquín: la lista de partida, cuándo caduca algo y qué falta comprar. */
import { aFecha, sumarMeses, ultimoDia, MESES } from '../../nucleo/js/fechas.js';
import { decimal } from '../../nucleo/js/numeros.js';

/** Lo básico para curar, según OCU y la Clínica Universidad de Navarra. Las medicinas van en otra lista. */
export const PARTIDA = [
  ['gasas', 'Gasas estériles', 'sobres', 3], ['vendas', 'Vendas', 'rollos', 1], ['esparadrapo', 'Esparadrapo', 'rollos', null], ['curitas', 'Curitas', 'unidades', 5],
  ['suero', 'Suero fisiológico', 'ampollas', 2], ['antiseptico', 'Antiséptico', 'frascos', null], ['tijeras', 'Tijeras', '', null], ['pinzas', 'Pinzas', '', null],
  ['termometro', 'Termómetro', '', null], ['guantes', 'Guantes desechables', 'pares', 2],
];

/** «2026-11» sirve hasta el 30 de noviembre. */
export const sirveHasta = (mes) => { const [a, m] = mes.split('-').map(Number); return `${mes}-${String(ultimoDia(a, m)).padStart(2, '0')}`; };
/** Un mes antes de que se acabe, avisa. */
export const avisaDesde = (mes) => sumarMeses(sirveHasta(mes), -1);
export const mesEscrito = (mes) => { const [a, m] = mes.split('-').map(Number); return `${MESES[m - 1]} de ${a}`; };

/** Lee «11/2026», «11-26», «nov 2026» o «2026-11». null si no se entiende. */
export function leerMes(texto) {
  const t = String(texto ?? '').trim().toLowerCase();
  let m = /^(\d{4})-(\d{1,2})$/.exec(t), a;
  if (m) [a, m] = [Number(m[1]), Number(m[2])];
  else {
    m = /^(\d{1,2}|[a-zé]{3,})[\s/.-]+(?:de\s+)?(\d{4}|\d{2})$/.exec(t);
    if (!m) return null;
    a = Number(m[2]) + (m[2].length === 2 ? 2000 : 0);
    m = /^\d/.test(m[1]) ? Number(m[1]) : MESES.findIndex((x) => x.startsWith(m[1].slice(0, 3))) + 1;
  }
  return m >= 1 && m <= 12 && a >= 2000 && a <= 2100 ? `${a}-${String(m).padStart(2, '0')}` : null;
}

export const ESTADOS = { falta: ['Falta', 'r'], vencido: ['Venció', 'r'], 'por vencer': ['Vence pronto', 'am'], pocos: ['Pocos', 'am'], bien: ['Bien', 'cl'] };

export function estado(a, hoy) {
  if (a.hay === false || a.cuantos === 0) return 'falta';
  if (a.caduca && hoy > sirveHasta(a.caduca)) return 'vencido';
  if (a.caduca && hoy >= avisaDesde(a.caduca)) return 'por vencer';
  if (a.cuantos !== undefined && a.pocos !== undefined && a.cuantos <= a.pocos) return 'pocos';
  return 'bien';
}

/** Las cantidades van en centésimas: media pastilla son 50. */
export const cuenta = (centesimas) => (centesimas === 50 ? 'media' : centesimas % 100 === 50 && centesimas > 100 ? `${Math.floor(centesimas / 100)} y media` : decimal(centesimas / 100, 2));
const SINGULAR = { sobres: 'sobre', rollos: 'rollo', unidades: 'unidad', ampollas: 'ampolla', frascos: 'frasco', pares: 'par', tabletas: 'tableta', cápsulas: 'cápsula', pastillas: 'pastilla', sachets: 'sachet' };
export const cuantasHay = (a) => (a.hay === false || a.cuantos === 0 ? 'No hay' : a.cuantos === undefined ? 'Sí hay' : `${a.cuantos <= (a.pocos ?? -1) ? (a.cuantos === 100 ? 'Queda ' : 'Quedan ') : ''}${cuenta(a.cuantos)} ${a.cuantos === 100 ? SINGULAR[a.unidad] ?? a.unidad ?? '' : a.unidad ?? ''}`.trim());

const FALTAN = ['falta', 'vencido', 'pocos', 'por vencer'];
/** Lo que hay que comprar: lo que falta, lo vencido, lo que se acaba y lo que vence este mes. */
export const compras = (articulos, hoy) => articulos.map((a) => ({ articulo: a, estado: estado(a, hoy) })).filter((x) => FALTAN.includes(x.estado)).sort((x, y) => FALTAN.indexOf(x.estado) - FALTAN.indexOf(y.estado));

export const listaDeCompras = (l) => `Para comprar en la farmacia:\n${l.map(({ articulo: a, estado: e }) => `- ${a.nombre}${a.presentacion ? `, ${a.presentacion}` : ''}${e === 'vencido' ? ' (el que hay ya venció)' : e === 'por vencer' ? ' (el que hay vence pronto)' : e === 'pocos' ? ` (${cuantasHay(a).toLowerCase()})` : ''}`).join('\n')}`;

/** Cuándo avisar de cada cosa: un mes antes de que se acabe y el día en que ya no sirve. */
export const fechasDeAviso = (a) => (a.caduca ? [avisaDesde(a.caduca), aFecha(new Date(`${sirveHasta(a.caduca)}T12:00:00`).getTime() + 864e5)] : []);
