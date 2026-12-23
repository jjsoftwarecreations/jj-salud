import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../js/fechas.js';
import { tomasEntre, totalTomas, ultimaToma, avisosDeTomas, alcanzaHasta, estadoToma, respuestasDe, recetaActiva } from '../js/tomas.js';
import { paraWhatsApp, enlaceWhatsApp, paraLlamar, esNumero, bonito } from '../js/telefono.js';
import { caminos, revisarGuia, empezar, avanzar, atras, avance } from '../js/guias.js';
import { pasar, CambioInvalido, MAQUINAS } from '../js/estados.js';

const i = (a, m, d, h = 0, mi = 0) => new Date(a, m - 1, d, h, mi).getTime();

test('fechas: vencimientos, meses de distinto largo y años bisiestos', () => {
  assert.equal(F.diasEntre('2026-12-22', '2027-01-14'), 23);
  assert.equal(F.sumarMeses('2026-01-14', 12), '2027-01-14');
  assert.equal(F.sumarMeses('2027-01-31', 1), '2027-02-28');
  assert.equal(F.sumarMeses('2028-01-31', 1), '2028-02-29');
  assert.equal(F.sumarMeses('2026-03-31', -1), '2026-02-28');
  assert.equal(F.sumarDias('2026-12-31', 1), '2027-01-01');
  assert.ok(F.esFecha('2028-02-29') && !F.esFecha('2027-02-29') && !F.esFecha('2026-13-01') && !F.esFecha('14/01/2026'));
  assert.deepEqual([F.fechaCorta('2027-01-14'), F.fechaLarga('2027-01-14'), F.hoyLargo('2026-12-22')], ['14 ene', '14 de enero de 2027', 'martes 22']);
});

test('fechas: edades', () => {
  assert.deepEqual([F.edad('2020-12-22', '2026-12-22'), F.edad('2020-12-23', '2026-12-22'), F.edad('2025-10-22', '2026-12-22'), F.edad('2026-04-20', '2026-12-22'), F.edad('2026-12-01', '2026-12-22')], ['6 años', '5 años', '1 año y 2 meses', '8 meses', '3 semanas']);
  assert.deepEqual([F.hace('2026-12-16', '2026-12-22'), F.hace('2026-12-22', '2026-12-22'), F.hace('2027-01-14', '2026-12-22')], ['hace 6 días', 'hoy', 'en 23 días']);
});

test('tomas: cada 12 horas por 7 días son 14, y la última cae el 22 a las 20:00', () => {
  const r = { id: 'r', inicio: i(2026, 12, 16, 8), cadaHoras: 12, dias: 7, creado: 0 };
  assert.equal(totalTomas(r), 14);
  assert.equal(ultimaToma(r), i(2026, 12, 22, 20));
  assert.deepEqual(tomasEntre(r, i(2026, 12, 22), i(2026, 12, 22, 23, 59)).map((x) => [x.n, F.hora(x.cuando)]), [[12, '8:00'], [13, '20:00']]);
});

test('tomas: cada 8 horas por 7 días son 21, y la última cae el sábado 26 a las 22:00', () => {
  const r = { id: 'r', inicio: i(2026, 12, 20, 6), cadaHoras: 8, dias: 7, creado: 0 };
  assert.equal(totalTomas(r), 21);
  assert.equal(ultimaToma(r), i(2026, 12, 26, 22));
  assert.equal(F.diaSemana(F.aFecha(ultimaToma(r))), 'sábado');
  assert.equal(tomasEntre(r, r.inicio, i(2026, 12, 22, 21, 40)).length, 8);
});

test('tomas: las que ya se contestaron o son anteriores a la receta no suenan', () => {
  const r = { id: 'r', inicio: i(2026, 12, 16, 8), cadaHoras: 12, dias: 7, creado: i(2026, 12, 22, 9) }, ahora = i(2026, 12, 22, 9);
  assert.deepEqual(avisosDeTomas(r, [], ahora, ahora + 30 * F.DIA).map((x) => x.n), [13]);
  assert.deepEqual(avisosDeTomas(r, [{ receta: 'r', n: 13, estado: 'dada' }], ahora, ahora + 30 * F.DIA), []);
  assert.deepEqual(avisosDeTomas({ ...r, creado: 0 }, [], ahora, ahora + 30 * F.DIA).map((x) => x.n), [12, 13]);
  assert.deepEqual(avisosDeTomas({ ...r, suspendida: ahora }, [], ahora, ahora + 30 * F.DIA), []);
});

test('tomas: estado de cada una', () => {
  const r = { id: 'r', inicio: i(2026, 12, 22, 8), cadaHoras: 12, dias: 1 }, [a, b] = tomasEntre(r, 0, Infinity), resp = respuestasDe([{ receta: 'r', n: 1, estado: 'omitida' }, { receta: 'z', n: 0, estado: 'dada' }], r);
  assert.equal(estadoToma(a, resp, i(2026, 12, 22, 7)), 'programada');
  assert.equal(estadoToma(a, resp, i(2026, 12, 22, 8)), 'sonando');
  assert.equal(estadoToma(a, resp, i(2026, 12, 22, 15)), 'sin respuesta');
  assert.equal(estadoToma(b, resp, 0), 'omitida');
  assert.ok(recetaActiva(r, i(2026, 12, 23, 7)) && !recetaActiva(r, i(2026, 12, 23, 9)));
});

test('tomas: quedan 5, una al día desde mañana 23: alcanza hasta el domingo 27', () => {
  const r = { inicio: i(2026, 6, 6, 8), cadaHoras: 24, dias: null };
  assert.equal(alcanzaHasta(r, 5, 1, i(2026, 12, 22, 21, 40)), '2026-12-27');
  assert.equal(alcanzaHasta(r, 0, 1, i(2026, 12, 22)), '2026-12-22');
});

test('teléfonos de Ecuador', () => {
  assert.equal(paraWhatsApp('099 000 0000'), '593990000000');
  assert.equal(paraWhatsApp('+593 99 000 0000'), '593990000000');
  assert.equal(paraWhatsApp('+1 202 555 0100'), '12025550100');
  for (const n of ['02 555 0100', '911', '1800 836366', '', '+593 2 555 0100', '9900000']) assert.equal(paraWhatsApp(n), null, n);
  assert.equal(enlaceWhatsApp('0990000000', '¿Puede recibirla ahora?'), 'https://wa.me/593990000000?text=%C2%BFPuede%20recibirla%20ahora%3F');
  assert.equal(paraLlamar('1800 836366'), '1800836366');
  assert.ok(esNumero('911') && !esNumero('12') && !esNumero('llámame'));
  assert.deepEqual(['0990000000', '025550100', '1800836366', '911'].map(bonito), ['099 000 0000', '02 555 0100', '1800 836366', '911']);
});

const F1 = { a: { nombre: 'A', url: 'https://a' } };
const guia = { id: 'g', inicio: 'p', pasos: {
  p: { texto: '¿Sangra mucho?', fuentes: ['a'], opciones: [{ t: 'Sí', va: 'f1' }, { t: 'No', va: 'q' }] },
  q: { texto: 'Presiona', fuentes: ['a'], va: 'f2' }, f1: { salida: 'ahora', texto: 'Ve', fuentes: ['a'] }, f2: { salida: 'hoy', texto: 'Ve hoy', fuentes: ['a'] } } };

test('guías: recorre todos los caminos y encuentra lo que está mal', () => {
  assert.deepEqual(caminos(guia), [['p', 'f1'], ['p', 'q', 'f2']]);
  assert.deepEqual(revisarGuia(guia, F1), { fallas: [], caminos: 2, largo: 3 });
  assert.throws(() => caminos({ ...guia, pasos: { ...guia.pasos, q: { va: 'p' } } }), /vueltas/);
  assert.throws(() => caminos({ ...guia, pasos: { ...guia.pasos, q: {} } }), /ningún lado/);
  assert.throws(() => caminos({ ...guia, pasos: { ...guia.pasos, q: { va: 'z' } } }), /no existe/);
  assert.equal(revisarGuia({ ...guia, pasos: { ...guia.pasos, suelto: { salida: 'x', texto: '', fuentes: ['zz'] } } }, F1).fallas.length, 4);
});

test('guías: avanzar, volver y saber cuánto falta', () => {
  let r = empezar(guia);
  assert.deepEqual(avance(guia, r), { paso: 1, de: 3 });
  r = avanzar(guia, r, 1);
  assert.equal(r.camino.at(-1), 'q');
  assert.equal(atras(r).camino.at(-1), 'p');
  assert.equal(atras(empezar(guia)), null);
  assert.throws(() => avanzar(guia, avanzar(guia, r)), /salida/);
});

test('estados: solo pasa por las flechas del dibujo', () => {
  assert.equal(pasar('toma', 'sonando', 'dada'), 'dada');
  assert.throws(() => pasar('receta', 'terminada', 'activa'), CambioInvalido);
  assert.throws(() => pasar('malestar', 'cerrado', 'abierto'), CambioInvalido);
  for (const m of Object.values(MAQUINAS)) for (const van of Object.values(m)) for (const v of van) assert.ok(v in m, `«${v}» no es un estado`);
});
