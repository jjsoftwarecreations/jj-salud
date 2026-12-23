import test from 'node:test';
import assert from 'node:assert/strict';
import { crearBase, t, ErrorDeDatos } from '../js/base.js';
import { DIA } from '../js/fechas.js';
import { nuevoId } from '../js/ids.js';

const esquema = {
  version: 2,
  migraciones: { 1: (x) => ({ ...x, animales: x.animales.map((a) => ({ ...a, gramos: a.kilos * 1000, kilos: undefined })) }) },
  tablas: {
    animales: { campos: { nombre: t.texto(20, 1), gramos: t.entero(1, 200_000), kilos: t.entero(0, 1).op() }, historial: true },
    papeles: { campos: { animal: t.ref('animales'), emitido: t.fecha(), vence: t.fecha().op() }, reglas: [(r) => r.vence && r.vence < r.emitido && 'No puede vencer antes de su emisión'], unicos: [['animal', 'emitido']] },
    fotos: { campos: { animales: t.refs('animales'), nota: t.texto().op() } },
    citas: { campos: { animal: t.ref('animales').op(), dia: t.fecha() } },
    cambios: { campos: { tabla: t.texto(), fila: t.texto(), antes: t.objeto(), despues: t.objeto() } },
  },
};
const nueva = (extra = {}) => { const disco = []; const b = crearBase(esquema, { guardar: (x) => disco.push(x), ...extra }); return { b, disco }; };
const falla = (f, texto) => assert.throws(f, (e) => e instanceof ErrorDeDatos && (!texto || e.message.includes(texto)));

test('rechaza los datos imposibles y no guarda nada', () => {
  const { b, disco } = nueva();
  falla(() => b.transaccion((x) => x.insertar('animales', { nombre: '', gramos: 10 })));
  falla(() => b.transaccion((x) => x.insertar('animales', { nombre: 'Luna', gramos: 12.4 })), 'entre');
  falla(() => b.transaccion((x) => x.insertar('animales', { nombre: 'Luna', gramos: 0 })));
  falla(() => b.transaccion((x) => x.insertar('animales', { nombre: 'Luna', gramos: 9, color: 'café' })), 'desconocido');
  falla(() => b.transaccion((x) => x.insertar('papeles', { animal: 'nadie', emitido: '2026-01-14' })), 'no existe');
  assert.equal(disco.length, 0);
  assert.equal(b.todos('animales').length, 0);
});

test('una transacción que falla a la mitad no deja nada', () => {
  const { b, disco } = nueva();
  falla(() => b.transaccion((x) => { const a = x.insertar('animales', { nombre: 'Luna', gramos: 12400 }); x.insertar('papeles', { animal: a.id, emitido: '2026-02-30' }); }));
  assert.equal(b.todos('animales').length + disco.length, 0);
});

test('si el disco falla, la memoria tampoco cambia', () => {
  const b = crearBase(esquema, { guardar: () => { throw new Error('sin espacio'); } });
  assert.throws(() => b.transaccion((x) => x.insertar('animales', { nombre: 'Luna', gramos: 1 })), /sin espacio/);
  assert.equal(b.todos('animales').length, 0);
});

test('un documento no vence antes de emitirse, y el mismo día sí vale', () => {
  const { b } = nueva(), a = b.transaccion((x) => x.insertar('animales', { nombre: 'Luna', gramos: 1 }));
  falla(() => b.transaccion((x) => x.insertar('papeles', { animal: a.id, emitido: '2026-01-14', vence: '2026-01-13' })), 'vencer');
  b.transaccion((x) => x.insertar('papeles', { animal: a.id, emitido: '2026-01-14', vence: '2026-01-14' }));
  falla(() => b.transaccion((x) => x.insertar('papeles', { animal: a.id, emitido: '2026-01-14' })), 'Ya estaba');
});

test('borrar arrastra lo que depende; restaurar lo devuelve; a los 90 días se va', () => {
  let ahora = 1e12;
  const { b } = nueva({ ahora: () => ahora });
  const [a, z] = b.transaccion((x) => { const a = x.insertar('animales', { nombre: 'Luna', gramos: 1 }), z = x.insertar('animales', { nombre: 'Copo', gramos: 1 });
    x.insertar('papeles', { animal: a.id, emitido: '2026-01-14' }); x.insertar('fotos', { animales: [a.id, z.id] }); x.insertar('fotos', { animales: [a.id] }); x.insertar('citas', { animal: a.id, dia: '2026-01-14' }); return [a, z]; });
  ahora += 5; b.transaccion((x) => x.borrar('animales', a.id));
  assert.equal(b.todos('papeles').length, 0);
  assert.deepEqual(b.todos('fotos').map((f) => f.animales), [[z.id]]);
  assert.equal(b.todos('citas')[0].animal, undefined);
  b.transaccion((x) => x.restaurar('animales', a.id));
  assert.equal(b.todos('papeles').length, 1);
  assert.equal(b.todos('fotos').length, 2);
  ahora += 5; b.transaccion((x) => x.borrar('animales', a.id));
  ahora += 90 * DIA; assert.equal(b.vaciarPapelera().length, 0);
  ahora += 1; assert.equal(b.vaciarPapelera().length, 3);
  assert.equal(b.papelera().length, 0);
});

test('cada cambio queda anotado con lo que decía antes', () => {
  const { b } = nueva(), a = b.transaccion((x) => x.insertar('animales', { nombre: 'Luna', gramos: 12400 }));
  b.transaccion((x) => x.cambiar('animales', a.id, { gramos: 12600 }));
  const [c] = b.todos('cambios');
  assert.deepEqual([c.antes, c.despues], [{ gramos: 12400 }, { gramos: 12600 }]);
});

test('traer dos veces el mismo respaldo no duplica, y gana lo más reciente', () => {
  let ahora = 1000;
  const { b } = nueva({ ahora: () => ahora }), a = b.transaccion((x) => x.insertar('animales', { nombre: 'Luna', gramos: 1 })), copia = b.texto();
  const otra = nueva({ ahora: () => ahora }).b;
  assert.equal(otra.combinar(copia), 1);
  assert.equal(otra.combinar(copia), 0);
  ahora = 2000; otra.transaccion((x) => x.cambiar('animales', a.id, { gramos: 5 }));
  otra.combinar(copia);
  assert.equal(otra.uno('animales', a.id).gramos, 5);
  assert.equal(b.combinar(otra.texto()), 2);
  assert.equal(b.uno('animales', a.id).gramos, 5);
});

test('abre lo guardado, migra lo viejo y rechaza lo que no entiende', () => {
  const vieja = JSON.stringify({ version: 1, tablas: { animales: [{ id: 'x', nombre: 'Luna', kilos: 12, creado: 1, actualizado: 1 }] } });
  assert.equal(crearBase(esquema, { inicial: vieja }).uno('animales', 'x').gramos, 12000);
  falla(() => crearBase(esquema, { inicial: '{"version":3,"tablas":{}}' }), 'más nueva');
  falla(() => nueva().b.combinar('{"hola":1}'), 'formato');
});

test('los identificadores no se repiten y salen en orden', () => {
  const l = Array.from({ length: 3000 }, () => nuevoId(1.7e12));
  assert.equal(new Set(l).size, 3000);
  assert.deepEqual([...l].sort(), l);
  assert.match(l[0], /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

test('mil fotos se guardan y se abren rápido', () => {
  const { b, disco } = nueva(), a = b.transaccion((x) => x.insertar('animales', { nombre: 'Luna', gramos: 1 }));
  b.transaccion((x) => { for (let i = 0; i < 1000; i++) x.insertar('fotos', { animales: [a.id], nota: 'una nota de largo normal para la foto ' + i }); });
  const t0 = performance.now(); crearBase(esquema, { inicial: disco.at(-1) }); const abrir = performance.now() - t0;
  assert.ok(abrir < 100, `tardó ${abrir} ms`);
});

test('combinar: si lo mismo se anotó en los dos teléfonos con distinto id, queda lo más reciente', () => {
  let ahora = 1000;
  const esquema = { version: 1, migraciones: {}, tablas: { ajustes: { campos: { clave: t.texto(), valor: t.texto() }, unicos: [['clave']] } } }, uno = crearBase(esquema, { ahora: () => ahora }), otro = crearBase(esquema, { ahora: () => ahora });
  uno.transaccion((tx) => { tx.insertar('ajustes', { clave: 'a', valor: 'viejo' }); tx.insertar('ajustes', { clave: 'b', valor: 'viejo' }); });
  ahora = 2000;
  otro.transaccion((tx) => { tx.insertar('ajustes', { clave: 'a', valor: 'nuevo' }); tx.insertar('ajustes', { clave: 'c', valor: 'no' }); });
  assert.equal(uno.combinar(otro.texto(), { omitir: (n, f) => f.clave === 'c' }), 1);
  assert.deepEqual(uno.todos('ajustes').map((x) => [x.clave, x.valor]).sort(), [['a', 'nuevo'], ['b', 'viejo']]);
  assert.equal(otro.combinar(uno.texto()), 1); // al revés solo falta «b»
  assert.equal(otro.todos('ajustes').find((x) => x.clave === 'a').valor, 'nuevo');
});

test('aunque borrar tarde, todo lo que se fue junto vuelve junto', () => {
  let reloj = 1000; const { b } = nueva({ ahora: () => (reloj += 7) }); // cada vez que se mira la hora, ya pasó un rato
  const a = b.transaccion((x) => { const l = x.insertar('animales', { nombre: 'Luna', gramos: 12_400 }); for (let i = 1; i < 9; i++) x.insertar('papeles', { animal: l.id, emitido: `2026-01-0${i}` }); return l; });
  b.transaccion((x) => x.borrar('animales', a.id)); assert.equal(b.todos('papeles').length, 0);
  b.transaccion((x) => x.restaurar('animales', a.id)); assert.deepEqual([b.todos('animales').length, b.todos('papeles').length, b.papelera().length], [1, 8, 0]);
});
