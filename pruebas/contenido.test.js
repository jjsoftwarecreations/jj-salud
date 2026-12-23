import test from 'node:test';
import assert from 'node:assert/strict';
import { buscarPersonal } from '../nucleo/pruebas/nada-personal.js';
import { readFileSync } from 'node:fs';
import { caminos, revisarGuia } from '../nucleo/js/guias.js';
import { conIconos } from '../nucleo/js/html.js';
import { FUENTES } from '../src/contenido/fuentes.js';
import { SITUACIONES, guiaDe, situacion, todasLasGuias } from '../src/contenido/guias/indice.js';
import { MALESTARES, NO_CON_DENGUE, SUERO } from '../src/contenido/malestares.js';
import { DIBUJOS, dibujo } from '../src/dibujos.js';
import { PARTIDA } from '../src/reglas/botiquin.js';
import { crearBase } from '../nucleo/js/base.js';
import { reloj } from '../nucleo/js/reloj.js';
import { ESQUEMA } from '../src/esquema.js';

conIconos(new Proxy({}, { get: () => '<path/>' }));
const guias = todasLasGuias(), pasos = guias.flatMap((g) => Object.entries(g.pasos).map(([id, p]) => ({ donde: `${g.id}/${id}`, ...p })));
const textos = (p) => [p.titulo, p.condicion, p.texto, p.ayuda, ...(p.lista ?? []), ...(p.vigila ?? []), ...(p.opciones ?? []).map((o) => o.t), ...(p.alterna ?? []).map(([, t]) => t)].filter(Boolean);

test('diez emergencias: ningún camino se queda sin salida y cada paso tiene fuente', () => {
  assert.equal(SITUACIONES.length, 10); assert.equal(guias.length, 16);
  const r = guias.map((g) => revisarGuia(g, FUENTES));
  assert.deepEqual(r.flatMap((x) => x.fallas), []);
  assert.ok(Math.max(...r.map((x) => x.largo)) <= 7, 'un camino es muy largo para una emergencia');
});

test('a un bebé y a una embarazada ninguna pantalla les propone comprimir el abdomen', () => {
  for (const e of ['bebe', 'embarazada']) {
    const g = guiaDe('atora', e);
    for (const [id, p] of Object.entries(g.pasos)) { for (const t of textos(p)) assert.doesNotMatch(t, /abdomen|barriga|ombligo/i, `${e}/${id}: ${t}`); assert.notEqual(p.dibujo, 'abdomen'); assert.ok(!(p.alterna ?? []).some(([d]) => d === 'abdomen')); }
    assert.match(g.pasos.aprieta.texto, /en el pecho/); assert.match(g.pasos.aprieta.no, /abdomen|barriga/);
  }
  assert.match(guiaDe('atora', 'adulto').pasos.aprieta.texto, /abdomen/);
});

test('atorarse: el primer paso ya es hacer algo, y si deja de responder las compresiones empiezan solas', () => {
  for (const e of situacion('atora').edades) { const g = guiaDe('atora', e); assert.equal(g.pasos[g.inicio].golpes, 5); assert.equal(g.pasos.cae.ritmo, 110); assert.ok(caminos(g).some((c) => c.at(-1) === 'cae')); }
});

test('reanimar: de 100 a 120 por minuto, y en niños y bebés 30 y 2', () => {
  for (const p of pasos.filter((x) => x.ritmo)) assert.ok(p.ritmo >= 100 && p.ritmo <= 120, p.donde);
  assert.deepEqual(['adulto', 'nino', 'bebe'].map((e) => guiaDe('noresponde', e).pasos.comprime.ciclo?.join()), [undefined, '30,2', '30,2']);
  for (const p of pasos) if (p.sigue) assert.ok(guiaDe(p.sigue[0], p.sigue[1]).pasos[p.sigue[2] ?? 'respira'], p.donde);
});

test('ninguna salida dice que no pasa nada, y nada da la dosis de una medicina', () => {
  const casa = MALESTARES.flatMap((m) => [...m.casa.flatMap(([, t, x]) => [t, x]), ...m.medico, m.cuidado, ...m.senales.map(([s]) => s)]).filter(Boolean);
  for (const t of [...pasos.flatMap(textos), ...casa]) { assert.doesNotMatch(t, /no pasa nada|no es grave|no te preocupes|quédate tranquil/i); assert.doesNotMatch(t, /\d\s*(mg|ml|miligramos|gotas|tabletas|pastillas)\b/i); }
});

test('los diez malestares empiezan por las señales, y cada señal lleva a una guía que existe', () => {
  assert.equal(MALESTARES.length, 10);
  for (const m of MALESTARES) {
    assert.ok(m.senales.length >= 3 && m.senales.length <= 7, m.id); assert.ok(m.casa.length && m.medico.length && m.fuentes.length, m.id);
    for (const [, g] of m.senales) if (g) assert.ok(situacion(g), `${m.id}: ${g}`);
    for (const f of m.fuentes) assert.ok(FUENTES[f], f);
  }
});

test('suero casero de la OMS: un litro, seis cucharaditas de azúcar y media de sal', () => { assert.deepEqual([SUERO.agua, SUERO.azucar, SUERO.sal], ['1 litro de agua segura', 6, 0.5]); });

test('con fiebre, las que no van con dengue se reconocen por el ingrediente', () => {
  for (const n of ['Ibuprofeno', 'Aspirina 500', 'Ácido acetilsalicílico', 'Naproxeno sódico', 'Diclofenaco']) assert.ok(NO_CON_DENGUE.test(n), n);
  for (const n of ['Paracetamol', 'Acetaminofén', 'Loratadina']) assert.ok(!NO_CON_DENGUE.test(n), n);
});

test('todos los dibujos existen y todos se usan', () => {
  const usados = new Set(pasos.flatMap((p) => [p.dibujo, ...(p.alterna ?? []).map(([d]) => d)]).filter(Boolean));
  for (const d of usados) assert.match(dibujo(d).html, /^<svg/);
  assert.deepEqual(DIBUJOS.filter((d) => !usados.has(d)), []);
});

test('cada fuente se usa y lleva a una página segura', () => {
  const listas = [...pasos, ...MALESTARES, SUERO].flatMap((x) => x.fuentes).concat('ocuBotiquin', 'cunBotiquin', 'cdcDengueMedicinas', 'opsDengue');
  for (const f of listas) assert.ok(FUENTES[f], f);
  assert.deepEqual(Object.keys(FUENTES).filter((f) => !listas.includes(f)), []);
  for (const f of Object.values(FUENTES)) assert.match(f.url, /^https:\/\//);
});

test('los datos de ejemplo cumplen las reglas y son inventados', async () => {
  const s = readFileSync(new URL('../src/ejemplo.js', import.meta.url), 'utf8'), cuerpo = /export function datosDeEjemplo[\s\S]*?\n}\n/.exec(s)[0].replace('export ', ''), hoy = '2026-12-22', ahora = new Date(2026, 11, 22, 21, 40).getTime();
  const { sumarDias, aInstante, HORA, DIA } = await import('../nucleo/js/fechas.js');
  const datos = new Function('sumarDias', 'aInstante', 'HORA', 'DIA', 'PARTIDA', `${cuerpo}; return datosDeEjemplo;`)(sumarDias, aInstante, HORA, DIA, PARTIDA)(hoy, ahora);
  reloj.ahora = () => ahora; reloj.hoy = () => hoy;
  const base = crearBase(ESQUEMA, { ahora: () => ahora });
  base.transaccion((tx) => { for (const [t, filas] of Object.entries(datos)) for (const f of filas) tx.insertar(t, f); });
  assert.deepEqual(base.todos('personas').map((m) => m.nombre), ['Rosa', 'Luis']);
  for (const x of [...base.todos('contactos'), ...base.todos('tarjetas')]) assert.match(x.numero.replace(/\s/g, ''), /(0{4,}|5550100)$/);
});

test('en el código no hay datos de nadie', () => {
  assert.deepEqual(buscarPersonal(new URL('..', import.meta.url).pathname), []);
});
