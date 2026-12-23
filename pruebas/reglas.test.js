import test from 'node:test';
import assert from 'node:assert/strict';
import { parientes, tope } from '../src/reglas/tope.js';
import { avisaDesde, compras, cuantasHay, cuenta, estado, leerMes, listaDeCompras, sirveHasta } from '../src/reglas/botiquin.js';
import { MEDIDAS, cambioRaro, indice } from '../src/reglas/medidas.js';
import { conArticulo, mensaje, paraQuien } from '../src/reglas/mensaje.js';
import { anios, consultaAntes, etapa } from '../src/reglas/edades.js';
import { buscar } from '../src/reglas/visitas.js';
import { malestar } from '../src/contenido/malestares.js';
import { alcanzaHasta, totalTomas, ultimaToma } from '../nucleo/js/tomas.js';
import { enlaceWhatsApp, paraWhatsApp } from '../nucleo/js/telefono.js';
import { crearBase } from '../nucleo/js/base.js';
import { reloj } from '../nucleo/js/reloj.js';
import { ESQUEMA } from '../src/esquema.js';
import { consultas } from '../src/consultas.js';

const T = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
const A = { id: 'a', horas: 6, maximo: 400, ingredientes: ['p'] }, B = { id: 'b', horas: 8, maximo: 300, ingredientes: ['p', 'f'] }, C = { id: 'c', horas: 4, maximo: 600, ingredientes: ['x'] };
const van = (id, ...l) => l.map(([d, h, u = 100]) => ({ articulo: id, cuando: T(d, h), unidades: u }));

test('tope: 4 en 24 horas y cada 6, con tomas a las 22:00, 5:00, 12:00 y 20:00, vistas 21:30', () => {
  const tomas = van('a', [21, 22], [22, 5], [22, 12], [22, 20]), ver = (ahora) => tope({ articulo: A, articulos: [A, B, C], tomas, ahora });
  const r = ver(T(22, 21, 30));
  assert.deepEqual([r.puede, r.cuando, r.van.length, r.porMaximo, r.porHoras], [false, T(23, 2), 4, T(22, 22), T(23, 2)]);
  const alas2 = ver(T(23, 2)); assert.deepEqual([alas2.puede, alas2.van.length], [true, 3]);
  assert.equal(ver(T(23, 1, 59)).puede, false);
});

test('tope: las cuatro combinaciones de las dos reglas', () => {
  const casos = [
    [van('a', [22, 1]), true], // ni máximo ni horas
    [van('a', [22, 9]), false], // solo faltan horas
    [van('a', [21, 13], [21, 19], [22, 1], [22, 6]), false], // solo el máximo
    [van('a', [21, 13], [21, 19], [22, 1], [22, 11]), false], // las dos
  ];
  for (const [tomas, puede] of casos) assert.equal(tope({ articulo: A, articulos: [A], tomas, ahora: T(22, 12) }).puede, puede);
  assert.equal(tope({ articulo: A, articulos: [A], tomas: casos[1][0], ahora: T(22, 12) }).cuando, T(22, 15));
  assert.equal(tope({ articulo: A, articulos: [A], tomas: casos[2][0], ahora: T(22, 12) }).cuando, T(22, 13));
  assert.equal(tope({ articulo: A, articulos: [A], tomas: casos[3][0], ahora: T(22, 12) }).cuando, T(22, 17));
});

test('tope: dos cajas con el mismo ingrediente suman, y otra distinta no', () => {
  assert.deepEqual(parientes(A, [A, B, C]).map((x) => x.id), ['a', 'b']);
  // 2 de 4 del analgésico y 1 de 3 del antigripal: 5/6 del día. Otro analgésico pasaría de 1.
  const tomas = [...van('a', [22, 1], [22, 7]), ...van('b', [22, 13])], r = tope({ articulo: A, articulos: [A, B, C], tomas, ahora: T(22, 22) });
  assert.deepEqual([r.puede, r.van.length, r.cuando], [false, 3, T(23, 1)]);
  assert.equal(tope({ articulo: C, articulos: [A, B, C], tomas, ahora: T(22, 22) }).puede, true);
  // La espera más larga de las dos cajas es la que manda.
  assert.equal(tope({ articulo: A, articulos: [A, B], tomas: van('b', [22, 12]), ahora: T(22, 18, 30) }).cuando, T(22, 20));
});

test('tope: contar por partes no pasa del máximo por un redondeo, y tres tercios caben', () => {
  const D = { id: 'd', horas: 1, maximo: 300 };
  assert.equal(tope({ articulo: D, articulos: [D], tomas: van('d', [22, 1], [22, 3]), ahora: T(22, 12) }).puede, true);
  assert.equal(tope({ articulo: D, articulos: [D], tomas: van('d', [22, 1], [22, 3], [22, 5]), ahora: T(22, 12) }).puede, false);
  assert.deepEqual([tope({ articulo: D, articulos: [D], tomas: [], unidades: 350, ahora: T(22, 12) }).nunca, tope({ articulo: D, articulos: [D], tomas: [], unidades: 300, ahora: T(22, 12) }).puede], [true, true]);
  assert.equal(tope({ articulo: D, articulos: [D], tomas: van('d', [22, 1, 50], [22, 3, 50]), unidades: 200, ahora: T(22, 12) }).puede, true);
});

test('tope: una toma de hace exactamente 24 horas ya no cuenta, y las de mañana tampoco', () => {
  const D = { id: 'd', horas: 1, maximo: 100 };
  assert.equal(tope({ articulo: D, articulos: [D], tomas: van('d', [21, 12]), ahora: T(22, 12) }).puede, true);
  assert.equal(tope({ articulo: D, articulos: [D], tomas: van('d', [21, 12]), ahora: T(22, 11, 59) }).puede, false);
  assert.equal(tope({ articulo: D, articulos: [D], tomas: van('d', [22, 20]), ahora: T(22, 12) }).puede, true);
});

test('receta: cada 8 horas por 7 días desde el 20 de diciembre a las 6:00 son 21 tomas', () => {
  const r = { inicio: T(20, 6), cadaHoras: 8, dias: 7 };
  assert.deepEqual([totalTomas(r), ultimaToma(r)], [21, T(26, 22)]);
  assert.equal(alcanzaHasta({ inicio: T(1, 8), cadaHoras: 24 }, 500, 100, T(22, 21)), '2026-12-27');
});

test('botiquín: 11/2026 vence el 1 de diciembre, y se avisa un mes antes', () => {
  assert.equal(sirveHasta('2026-11'), '2026-11-30');
  const x = { hay: true, caduca: '2026-11' };
  assert.deepEqual(['2026-10-29', '2026-10-30', '2026-11-30', '2026-12-01', '2026-12-22'].map((d) => estado(x, d)), ['bien', 'por vencer', 'por vencer', 'vencido', 'vencido']);
  assert.equal(avisaDesde('2027-03'), '2027-02-28');
  assert.deepEqual([{ hay: false }, { hay: true, cuantos: 0 }, { hay: true, cuantos: 200, pocos: 200 }, { hay: true, cuantos: 300, pocos: 200 }, { hay: true }].map((a) => estado(a, '2026-12-22')), ['falta', 'falta', 'pocos', 'bien', 'bien']);
});

test('botiquín: la fecha se entiende como viene en la caja', () => {
  for (const t of ['11/2027', '11-27', '11 27', 'nov 2027', 'Noviembre de 2027', '2027-11', 'nov. 27'.replace('.', '')]) assert.equal(leerMes(t), '2027-11', t);
  for (const t of ['', '13/2027', '00/2027', 'hola', '2027', '11/2127', 'xyz 2027']) assert.equal(leerMes(t), null, t);
});

test('botiquín: la lista de compras lleva lo que falta, lo vencido y lo que se acaba', () => {
  const l = [{ nombre: 'Esparadrapo', hay: false }, { nombre: 'Gasas', hay: true, cuantos: 1000 }, { nombre: 'Guantes', hay: true, cuantos: 200, pocos: 200, unidad: 'pares' }, { nombre: 'Suero', hay: true, caduca: '2026-11' }];
  assert.equal(listaDeCompras(compras(l, '2026-12-22')), 'Para comprar en la farmacia:\n- Esparadrapo\n- Suero (el que hay ya venció)\n- Guantes (quedan 2 pares)');
  assert.deepEqual([cuenta(50), cuenta(100), cuenta(150), cuenta(1400), cuantasHay({ hay: true, cuantos: 100, pocos: 200, unidad: 'pares' })], ['media', '1', '1 y media', '14', 'Queda 1 par']);
});

test('medidas: 66,2 kg y 1,58 m dan 26,5, y los dedazos no pasan', () => {
  assert.equal(indice(MEDIDAS.peso.leer('66,2'), MEDIDAS.altura.leer('1,58')), 265);
  assert.deepEqual(['1,58', '158', '1.58', '3', '0', 'uno'].map(MEDIDAS.altura.leer), [1580, 1580, 1580, null, null, null]);
  assert.deepEqual(['38,2', '38', '20', '46', '38,25'].map(MEDIDAS.temperatura.leer), [382, 380, null, null, null]);
  assert.deepEqual([MEDIDAS.presion.leer('120'), MEDIDAS.presion.leer('12'), MEDIDAS.presion.leer2('80'), MEDIDAS.glucosa.leer('95,5')], [120, null, 80, null]);
  assert.deepEqual([cambioRaro('peso', 66_200, 86_200), cambioRaro('peso', 66_200, 68_000), cambioRaro('peso', undefined, 68_000)], [true, false, false]);
});

test('mensaje: dice quién, qué pasa, alergias y qué toma, y no inventa', () => {
  const t = mensaje({ contacto: { nombre: 'Dr. Paz' }, quien: 'Rosa, 58 años', que: 'Tiene 39 de fiebre desde anoche', alergias: 'penicilina', toma: ['1 tableta para la presión, cada día', '1 cápsula para la garganta, cada 8 horas, van 8 de 21'], control: '8 de enero de 2027' });
  assert.equal(t, 'Hola, Dr. Paz. Rosa, 58 años, tiene 39 de fiebre desde anoche.\nAlergias: penicilina.\nToma: 1 tableta para la presión, cada día; 1 cápsula para la garganta, cada 8 horas, van 8 de 21.\n¿Vamos hoy, o esperamos a la cita del 8 de enero de 2027?');
  assert.equal(mensaje({ quien: 'Luis' }), 'Hola. Le escribo por Luis.\nAlergias: ninguna anotada.\nNo toma ninguna medicina.');
  assert.deepEqual(['Dr. Paz', 'Dra. León', 'Clínica'].map(conArticulo), ['el Dr. Paz', 'la Dra. León', 'Clínica']);
  assert.deepEqual(['Dr. Paz', 'Dra. León', 'Luis'].map(paraQuien), ['Al Dr. Paz', 'A la Dra. León', 'A Luis']);
});

test('teléfonos: el celular abre WhatsApp; el fijo, el 911 y el 1800 solo llaman', () => {
  assert.match(enlaceWhatsApp('099 000 0000', 'hola'), /^https:\/\/wa\.me\/593990000000\?text=hola$/);
  for (const n of ['02 555 0100', '911', '1800 836366']) assert.equal(paraWhatsApp(n), null, n);
});

test('edades: con bebés, niños y mayores se consulta antes', () => {
  assert.equal(anios('1968-08-04', '2026-08-03'), 57); assert.equal(anios('1968-08-04', '2026-08-04'), 58);
  assert.deepEqual(['2026-06-01', '2023-01-01', '2018-01-01', '2012-01-01', '1990-01-01', '1950-01-01', undefined].map((n) => etapa(n, '2026-12-22')), ['bebe', 'pequeno', 'nino', 'joven', 'adulto', 'mayor', null]);
  const si = (e, m) => !!consultaAntes(e, malestar(m));
  assert.deepEqual([si('bebe', 'cabeza'), si('pequeno', 'fiebre'), si('nino', 'cabeza'), si('nino', 'diarrea'), si('mayor', 'diarrea'), si('mayor', 'cabeza'), si('adulto', 'diarrea'), si(null, 'diarrea')], [true, true, false, true, true, false, false, false]);
});

test('buscar: todas las palabras, sin importar tildes ni mayúsculas', () => {
  const l = [{ t: 'Dr. Paz, Clínica del centro. Infección de garganta' }, { t: 'Dra. León, Odontología' }];
  assert.equal(buscar(l, 'CLINICA garganta', (x) => x.t).length, 1); assert.equal(buscar(l, 'leon garganta', (x) => x.t).length, 0); assert.equal(buscar(l, '  ', (x) => x.t).length, 2);
});

function conDatos(ahora = T(22, 21, 40)) {
  reloj.ahora = () => ahora; reloj.hoy = () => '2026-12-22';
  const base = crearBase(ESQUEMA, { ahora: () => ahora });
  base.transaccion((tx) => {
    tx.insertar('personas', { id: 'r', nombre: 'Rosa', nacimiento: '1968-08-04', alergias: 'penicilina' });
    tx.insertar('ingredientes', { id: 'p', nombre: 'Paracetamol' });
    tx.insertar('articulos', { id: 'caja', lista: 'medicinas', nombre: 'Tabletas azules', hay: true, cuantos: 500, unidad: 'tabletas' });
    tx.insertar('articulos', { id: 'an', lista: 'medicinas', nombre: 'Analgésico', hay: true, horas: 6, maximo: 400, ingredientes: ['p'] });
    tx.insertar('recetas', { id: 'anti', persona: 'r', nombre: 'Amoxilina de prueba', cantidad: '1 cápsula', cadaHoras: 8, dias: 7, inicio: T(20, 6) });
    tx.insertar('recetas', { id: 'pres', persona: 'r', nombre: 'Losartán de prueba', cantidad: '1 tableta', cadaHoras: 24, inicio: T(1, 8), articulo: 'caja', porToma: 100, para: 'la presión' });
    for (let n = 0; n < 8; n++) tx.insertar('tomas', { receta: 'anti', n, estado: 'dada', cuando: T(20, 6) + n * 8 * 36e5 });
    tx.insertar('tomas', { receta: 'pres', n: 21, estado: 'dada', cuando: T(22, 8) });
  });
  return { base, c: consultas(base, () => ahora) };
}

test('la alarma dice la persona y la cantidad, y nunca el nombre de la medicina', () => {
  const { c } = conDatos(), l = c.avisos(), todo = JSON.stringify(l);
  assert.doesNotMatch(todo, /Amoxilina|Losartán|penicilina|presión|azules/i);
  const t = l.find((x) => x.id === 't-anti-8'); assert.deepEqual([t.titulo, t.cuando], ['Rosa, 1 cápsula', T(22, 22)]);
  assert.equal(l.filter((x) => x.id.startsWith('t-anti')).length, 13);
  assert.ok(l.some((x) => x.id === 'q-pres' && /se le acaba/.test(x.titulo) && x.cuando === T(24, 9)));
});

test('las guías envejecen: al año de leídas, la app avisa y los ajustes lo dicen', () => {
  let t = new Date(2027, 11, 1, 8).getTime(); const base = crearBase(ESQUEMA), c = consultas(base, () => t), guias = () => c.avisos().filter((x) => x.id.startsWith('guias-'));
  assert.equal(guias().length, 0); // sin personas no molesta
  base.transaccion((tx) => tx.insertar('personas', { nombre: 'Rosa' }));
  assert.deepEqual(guias().map((x) => [x.cuando, x.ir]), [[new Date(2027, 11, 22, 9).getTime(), 'fuentes']]);
  assert.equal(c.guiasViejas(), false);
  t = new Date(2027, 11, 22, 10).getTime();
  assert.deepEqual([guias().length, c.guiasViejas()], [0, true]);
});

test('quedan 5 y es una al día: alcanza hasta el domingo 27', () => {
  const { c } = conDatos(), q = c.quedan(c.recetas('r').find((r) => r.id === 'pres'));
  assert.deepEqual([q.cuantos, q.hasta, q.alcanza], [500, '2026-12-27', false]);
  assert.ok(c.pronto('r').some((x) => x.titulo === 'Quedan 5 para la presión' && x.detalle === 'Compra antes del domingo 27'));
});

test('lo que se tomó con receta también cuenta para el tope de la misma caja', () => {
  const { base, c } = conDatos();
  base.transaccion((tx) => { tx.cambiar('recetas', 'pres', { articulo: 'an', porToma: 100 }); });
  assert.equal(c.tope('r', base.uno('articulos', 'an')).van.length, 1);
  assert.equal(c.choque('r', base.uno('articulos', 'an')), undefined); // la próxima es mañana a las 8, más de 6 horas
});

test('la base no acepta datos a medias', () => {
  const { base } = conDatos(), no = (tabla, f, dice) => assert.throws(() => base.transaccion((tx) => tx.insertar(tabla, f)), dice);
  no('personas', { nombre: 'X', nacimiento: '2027-01-01' }, /todavía no llega/);
  no('articulos', { lista: 'medicinas', nombre: 'X', hay: true, horas: 6 }, /dos datos/);
  no('medidas', { persona: 'r', tipo: 'presion', cuando: T(22, 8), valor: 80, valor2: 120 }, /mayor/);
  no('visitas', { persona: 'r', fecha: '2026-12-20', tipo: 'medicina', motivo: 'X', volver: '2026-12-01' }, /después/);
  no('tomas', { receta: 'anti', n: 3, estado: 'dada', cuando: 1 }, /./);
  no('tomas', { receta: 'anti', n: 9, estado: 'omitida', cuando: 1 }, /motivo/);
});
