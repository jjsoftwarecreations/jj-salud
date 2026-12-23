import test from 'node:test';
import assert from 'node:assert/strict';
import { crearRespaldo, prepararLlaves, abrirRespaldo, CLAVE_MALA, DAÑADO, aB64, deB64 } from '../js/respaldo.js';
import { palabrasNuevas, leerPalabras, fuerza, derivar, COSTO } from '../js/claves.js';

const costo = { m: 256, t: 1, p: 1 }, azar = (n) => { const b = new Uint8Array(n); for (let i = 0; i < n; i += 65536) crypto.getRandomValues(b.subarray(i, Math.min(n, i + 65536))); return b; };
const ORIGINALES = [['datos.json', new TextEncoder().encode('{"hola":"ñandú"}')], ['fotos/1.jpg', azar(2_500_000)], ['vacio', new Uint8Array()]];
const palabras = palabrasNuevas();

async function hacer({ palabras: p = palabras, ...extra } = {}) {
  const partes = [], llaves = await prepararLlaves({ clave: 'tres palabras juntas', palabras: p, costo });
  await crearRespaldo({ app: 'prueba', llaves, archivos: ORIGINALES.map(([nombre, b]) => ({ nombre, tamano: b.length, leer: async () => b })), escribir: async (x) => partes.push(Buffer.from(x)), ...extra });
  return Buffer.concat(partes);
}
async function abre(archivo, con = { clave: 'tres palabras juntas' }, app = 'prueba') {
  let i = 0; const salida = [];
  await abrirRespaldo({ app, con, leer: async (n) => { const x = archivo.subarray(i, i + Math.min(n, 700_001)); i += x.length; return new Uint8Array(x); }, alArchivo: async (n, b) => salida.push([n, new Uint8Array(b)]) });
  return salida;
}

test('lo que entra es lo que sale, con la clave y con las palabras', async () => {
  const a = await hacer();
  assert.deepEqual(await abre(a), ORIGINALES);
  assert.deepEqual(await abre(a, { palabras: leerPalabras(palabras) }), ORIGINALES);
});

test('dentro del archivo no se lee nada', async () => {
  const a = await hacer();
  for (const x of ['datos.json', 'ñandú', 'fotos', 'tres palabras', palabras.split(' ')[0] + ' ' + palabras.split(' ')[1]]) assert.equal(a.includes(Buffer.from(x)), false, x);
});

test('con otra clave no abre, y lo dice', async () => {
  const a = await hacer();
  await assert.rejects(abre(a, { clave: 'otra' }), { message: CLAVE_MALA });
  await assert.rejects(abre(a, { palabras: leerPalabras(palabrasNuevas()) }), /palabras/);
  await assert.rejects(abre(a, undefined, 'otra-app'), /otra app/);
  await assert.rejects(abre(Buffer.from('esto no es un respaldo, es una foto')), /no es un respaldo/);
});

test('cortado, cambiado o con un pedazo movido no abre', async () => {
  const a = await hacer();
  await assert.rejects(abre(a.subarray(0, a.length - 10)), { message: DAÑADO });
  await assert.rejects(abre(a.subarray(0, 1_300_000)), { message: DAÑADO });
  for (const i of [a.length - 3, Math.floor(a.length / 2)]) { const b = Buffer.from(a); b[i] ^= 1; await assert.rejects(abre(b), { message: DAÑADO }); }
  // quitar el primer bloque entero
  const cab = 8 + 4 + a.readUInt32BE(8), largo = a.readUInt32BE(cab);
  await assert.rejects(abre(Buffer.concat([a.subarray(0, cab), a.subarray(cab + 4 + largo)])), { message: DAÑADO });
  // cambiar la cabecera (por ejemplo, la fecha)
  const c = Buffer.from(a), j = c.indexOf('"creado":"20'); c[j + 13] ^= 1;
  await assert.rejects(abre(c), { message: DAÑADO });
});

test('palabras de recuperación: tolera tildes, mayúsculas y comas; rechaza una equivocada', () => {
  assert.equal(palabras.split(' ').length, 12);
  const mal = palabras.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(' ').join(',  ');
  assert.equal(leerPalabras(mal), palabras.normalize('NFKD'));
  assert.equal(leerPalabras(palabras.split(' ').slice(1).join(' ')), null);
  assert.equal(leerPalabras('hola '.repeat(12)), null);
});

test('la clave: mínimos, y el costo de verdad', async () => {
  assert.deepEqual(['1234567', '12345678', 'aaaaaaaaaa', 'perro gato'].map((x) => fuerza(x).sirve), [false, false, false, true]);
  const t0 = performance.now(), k = await derivar('perro gato', new Uint8Array(16).fill(7), COSTO);
  assert.equal(k.length, 32);
  assert.ok(performance.now() - t0 > 100, 'debe costar');
  assert.deepEqual(deB64(aB64(k)), k);
});
