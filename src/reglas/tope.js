/**
 * ¿Puede tomar otra? Dos reglas de la etiqueta: un máximo en 24 horas y un tiempo mínimo entre tomas. Gana la más
 * estricta. Se cuenta por ingrediente: dos cajas del mismo analgésico suman juntas.
 *
 * Cada caja trae su propio máximo, y una pastilla de una puede valer por dos de otra. Por eso no se suman pastillas sino
 * la parte del día que gasta cada toma: 1 de 4 es un cuarto, 2 de 8 es otro cuarto. Un día entero es 1.
 */
import { DIA, HORA } from '../../nucleo/js/fechas.js';

const CASI = 1e-9;

/** Las cajas que comparten algún ingrediente con esta, incluida ella. */
export const parientes = (articulo, articulos) => articulos.filter((x) => x.id === articulo.id || (articulo.ingredientes ?? []).some((i) => x.ingredientes?.includes(i)));

export const conEtiqueta = (a) => !!(a.horas && a.maximo);

/**
 * `tomas`: [{ articulo, cuando, unidades }] de esta persona. `unidades` y `maximo` van en centésimas (media pastilla = 50).
 * Devuelve { puede, cuando, van, porHoras, porMaximo, ultima, nunca }.
 */
export function tope({ articulo, articulos, tomas, unidades = 100, ahora }) {
  const familia = new Map(parientes(articulo, articulos).map((x) => [x.id, x]));
  const l = tomas.filter((t) => familia.has(t.articulo) && t.cuando <= ahora).sort((a, b) => a.cuando - b.cuando), ultima = l.at(-1);
  const parte = (t) => { const a = familia.get(t.articulo); return t.unidades / (a.maximo ?? articulo.maximo); };
  const esta = unidades / articulo.maximo, dentro = (cuando) => l.filter((t) => t.cuando > cuando - DIA && t.cuando <= cuando);

  const porHoras = Math.max(0, ...l.map((t) => t.cuando + Math.max(articulo.horas, familia.get(t.articulo).horas ?? 0) * HORA));
  if (esta > 1 + CASI) return { puede: false, nunca: true, van: dentro(ahora), ultima, porHoras, porMaximo: Infinity, cuando: null };
  const cabe = (cuando) => dentro(cuando).reduce((s, t) => s + parte(t), 0) + esta <= 1 + CASI;
  const porMaximo = [ahora, ...l.map((t) => t.cuando + DIA).filter((x) => x > ahora)].find(cabe);
  const cuando = Math.max(ahora, porHoras, porMaximo);
  return { puede: cuando === ahora, cuando, van: dentro(ahora), ultima, porHoras, porMaximo, nunca: false };
}
