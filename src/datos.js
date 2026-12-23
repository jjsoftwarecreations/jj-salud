/**
 * Las dos zonas de la app. En la cerrada va todo lo privado, y solo existe en memoria mientras la app está abierta con
 * la clave. En la abierta va lo que hace falta sin ella: la tarjeta de emergencia y la sal con que se prepara la clave.
 */
import { crearBase } from '../nucleo/js/base.js';
import { puente } from '../nucleo/js/puente.js';
import { reloj } from '../nucleo/js/reloj.js';
import { MINUTO } from '../nucleo/js/fechas.js';
import { crearArchivos } from '../nucleo/js/archivos.js';
import { ESQUEMA, archivosDe } from './esquema.js';
import { consultas } from './consultas.js';

export const ARCHIVO = 'datos.json', ZONA = 'cerrada', ABIERTO = 'abierto.json';
export let base = null, c = null;
export const archivos = crearArchivos(ZONA);
export const abierta = () => base !== null;

// ---- la zona abierta

let suelto = {};
export const leerAbierto = () => { suelto = JSON.parse(puente.leer(ABIERTO) ?? '{}'); };
export const enAbierto = (k) => suelto[k];
export function ponerAbierto(campos) {
  const nuevo = Object.fromEntries(Object.entries({ ...suelto, ...campos }).filter(([, v]) => v !== undefined));
  if (JSON.stringify(nuevo) === JSON.stringify(suelto)) return;
  puente.guardar(ABIERTO, JSON.stringify(nuevo));
  suelto = nuevo;
}

/** Copia a la zona abierta las tarjetas que tengan algo escrito, y nada más que lo escrito. */
export function publicarTarjetas() {
  const l = base.todos('tarjetas').map((t) => ({ t, p: base.uno('personas', t.persona) })).filter(({ t, p }) => p && ['sangre', 'alergia', 'toma', 'tiene', 'avisar', 'numero'].some((k) => t[k]))
    .sort((a, b) => a.p.creado - b.p.creado).map(({ t, p }) => ({ nombre: p.nombre, edad: c.edad(p), sangre: t.sangre, alergia: t.alergia, toma: t.toma, tiene: t.tiene, avisar: t.avisar, numero: t.numero, alDia: t.alDia }));
  ponerAbierto({ tarjetas: l.length ? l : undefined });
}
export const tarjetasPublicas = () => suelto.tarjetas ?? [];

// ---- la zona cerrada

/** La zona ya se abrió con la clave, las palabras o la huella. */
export function abrirDatos() {
  base = crearBase(ESQUEMA, { inicial: puente.leer(ARCHIVO, ZONA), guardar: (t) => puente.guardar(ARCHIVO, t, ZONA), ahora: () => reloj.ahora() });
  c = consultas(base, () => reloj.ahora());
  recogerNotas();
  if (!c.ajuste('estreno')) ajustar('estreno', reloj.ahora());
  publicarTarjetas();
}
export function cerrarDatos() { clearTimeout(espera); base = c = null; }

/** Un cambio de todo o nada. Después, las alarmas se vuelven a calcular y la tarjeta se pone al día. */
export function guardar(hacer) {
  const r = base.transaccion(hacer);
  publicarTarjetas();
  sincronizar();
  return r;
}

let espera;
export function sincronizar(ya = false) {
  clearTimeout(espera);
  const f = () => base && puente.programar(c.avisos());
  if (ya) f(); else espera = setTimeout(f, 30);
}

export function ajustar(clave, valor) {
  base.transaccion((tx) => {
    const x = tx.todos('ajustes', (a) => a.clave === clave)[0], v = valor === undefined || valor === null ? undefined : String(valor);
    if (x) tx.cambiar('ajustes', x.id, { valor: v }); else tx.insertar('ajustes', { clave, valor: v });
  });
}

// ---- las tomas y lo que queda en la caja se mueven juntas

const devolver = (tx, id, cuantas) => { const a = cuantas && tx.uno('articulos', id); if (a && !a.borrado && a.cuantos !== undefined) tx.cambiar('articulos', id, { cuantos: a.cuantos + cuantas, hay: true }); };
function descontar(tx, id, cuantas) {
  const a = id && tx.uno('articulos', id);
  if (!a || a.borrado || !a.cuantos) return undefined;
  const van = Math.min(cuantas, a.cuantos);
  tx.cambiar('articulos', id, { cuantos: a.cuantos - van });
  return van;
}

/** Anota o corrige una toma con receta. */
export function marcarToma(tx, receta, n, { estado, cuando, motivo }) {
  const ya = tx.todos('tomas', (x) => x.receta === receta && x.n === n)[0], r = tx.uno('recetas', receta);
  devolver(tx, r.articulo, ya?.descontadas);
  const descontadas = estado === 'dada' ? descontar(tx, r.articulo, r.porToma) : undefined, campos = { estado, cuando, motivo, descontadas };
  return ya ? tx.cambiar('tomas', ya.id, campos) : tx.insertar('tomas', { receta, n, ...campos });
}
export function quitarToma(tx, receta, n) {
  const ya = tx.todos('tomas', (x) => x.receta === receta && x.n === n)[0];
  if (!ya) return;
  devolver(tx, tx.uno('recetas', receta).articulo, ya.descontadas);
  tx.quitar('tomas', ya.id);
}
/** Algo del botiquín, sin receta. */
export function anotarSuelta(tx, { persona, articulo, cuando, unidades }) {
  for (const x of tx.todos('avisos', (a) => a.persona === persona && a.articulo === articulo)) tx.quitar('avisos', x.id);
  return tx.insertar('sueltas', { persona, articulo, cuando, unidades, descontadas: descontar(tx, articulo, unidades) });
}
export function quitarSuelta(tx, id) { const x = tx.uno('sueltas', id); devolver(tx, x.articulo, x.descontadas); tx.quitar('sueltas', id); }

/** Lo que se contestó desde la alarma, con la app cerrada. */
export function recogerNotas() {
  const notas = base ? puente.notas() : [];
  if (!notas.length) return 0;
  const tarde = JSON.parse(c.ajuste('tarde') ?? '[]');
  base.transaccion((tx) => {
    for (const n of notas) {
      const [, receta, k] = /^t-(.+)-(\d+)$/.exec(n.id) ?? [], r = receta && tx.uno('recetas', receta);
      if (!r || r.borrado) continue;
      if (n.tipo === 'nosono' || (n.tipo === 'sono' && n.real - n.cuando > 2 * MINUTO)) tarde.push({ cuando: n.cuando, real: n.tipo === 'sono' ? n.real : null });
      if (n.tipo === 'respuesta' && !tx.todos('tomas', (x) => x.receta === receta && x.n === Number(k)).length) marcarToma(tx, receta, Number(k), { estado: n.valor === 'si' ? 'dada' : 'omitida', cuando: n.real, motivo: n.valor === 'si' ? undefined : n.motivo || 'Sin motivo' });
    }
  });
  if (tarde.length) ajustar('tarde', JSON.stringify(tarde.slice(-10)));
  puente.recogidas(notas.length);
  sincronizar();
  return notas.length;
}

/** Las fotos y los papeles que alguna ficha todavía necesita, contando la papelera. */
export const enUso = () => new Set([...Object.keys(ESQUEMA.tablas).flatMap((t) => base.todos(t).flatMap(archivosDe)), ...base.papelera().flatMap((x) => archivosDe(x.fila))]);

/** Saca de la papelera lo de hace más de 90 días, los avisos que ya pasaron y los archivos que nadie usa. */
export function limpiar() {
  if (!base) return;
  base.vaciarPapelera();
  const viejos = base.todos('avisos', (a) => a.cuando < reloj.ahora() - 864e5);
  if (viejos.length) base.transaccion((tx) => viejos.forEach((a) => tx.quitar('avisos', a.id)));
  archivos.limpiar(enUso());
}
export const diasSinRespaldo = () => { const r = Number(c.ajuste('respaldo') ?? 0); return r ? Math.floor((reloj.ahora() - r) / 864e5) : null; };

