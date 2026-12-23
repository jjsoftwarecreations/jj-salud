import test from 'node:test';
import assert from 'node:assert/strict';
import { buscarHoja, enderezar, medidaDerecha, ordenar, aclarar } from '../js/escaner.js';

/** Dibuja una hoja con renglones, girada y en perspectiva, sobre una mesa con vetas. */
function escena(esquinas, { ancho = 1200, alto = 1600, mesa = [70, 52, 40], papel = 236, ruido = 8 } = {}) {
  const px = new Uint8ClampedArray(ancho * alto * 4); let s = 7; const az = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
  const dentro = (x, y) => esquinas.every(([a, b], i) => { const [c, d] = esquinas[(i + 1) % 4]; return (c - a) * (y - b) - (d - b) * (x - a) >= 0; });
  for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) {
    const i = (y * ancho + x) * 4, v = 9 * Math.sin(y / 23 + Math.sin(x / 90)), n = az() * ruido;
    let c = mesa.map((k) => k + v + n);
    if (dentro(x, y)) { const luz = papel - 40 * (x / ancho); c = [luz + n, luz + n, luz - 4 + n]; if (y % 46 < 5 && x % 200 > 40) c = c.map((k) => k * 0.45); }
    px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
  }
  return { ancho, alto, px };
}
const error = (a, b) => Math.max(...a.map((p, i) => Math.hypot(p[0] - b[i][0], p[1] - b[i][1])));

for (const [nombre, c, op] of [
  ['derecha', [[160, 200], [1040, 200], [1040, 1400], [160, 1400]]],
  ['girada', [[230, 180], [1060, 300], [930, 1430], [100, 1310]]],
  ['en perspectiva', [[330, 260], [880, 240], [1090, 1420], [120, 1450]]],
  ['sobre mesa clara', [[200, 220], [1010, 260], [980, 1380], [170, 1340]], { mesa: [168, 150, 132] }],
  ['apaisada', [[120, 420], [1080, 380], [1100, 1120], [140, 1160]]],
]) test(`encuentra la hoja ${nombre}`, () => {
  const f = escena(c, op), t0 = performance.now(), r = buscarHoja(f), ms = performance.now() - t0;
  assert.ok(r, 'no la encontró');
  assert.ok(error(r, c) < 22, `se fue ${error(r, c).toFixed(0)} px: ${JSON.stringify(r.map((p) => p.map(Math.round)))}`);
  assert.ok(ms < 1500, `${ms} ms`);
});

/** La misma escena, más chica: cada punto es el promedio de los que cubre. */
function reducir({ ancho, alto, px }, w) {
  const e = ancho / w, h = Math.round(alto / e), r = new Uint8ClampedArray(w * h * 4).fill(255);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { let s = 0, n = 0; for (let v = Math.floor(y * e); v < Math.min(alto, (y + 1) * e); v++) for (let u = Math.floor(x * e); u < Math.min(ancho, (x + 1) * e); u++) { s += px[(v * ancho + u) * 4 + c]; n++; } r[(y * w + x) * 4 + c] = s / n; }
  return { ancho: w, alto: h, px: r };
}

test('una hoja con encabezado oscuro se encuentra entera, también en la vista chica de la cámara', () => {
  const c = [[155, 570], [680, 520], [715, 930], [175, 1000]], f = escena(c, { ancho: 1080, alto: 1440, mesa: [66, 60, 54] }), [a, b, d, e] = c, m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], banda = [a, b, m(b, d, 0.2), m(a, e, 0.2)];
  const en = (x, y) => banda.every(([p, q], i) => { const [r, s] = banda[(i + 1) % 4]; return (r - p) * (y - q) - (s - q) * (x - p) >= 0; });
  for (let y = 0; y < f.alto; y++) for (let x = 0; x < f.ancho; x++) if (en(x, y)) f.px.set([47, 127, 121], (y * f.ancho + x) * 4);
  for (const w of [1080, 315]) { const g = w === 1080 ? f : reducir(f, w), k = w / 1080, r = buscarHoja(g); assert.ok(r, `${w}: no la encontró`); const x = error(r.map((p) => p.map((v) => v / k)), c); assert.ok(x < 26, `${w}: se fue ${x.toFixed(0)} px`); }
});

test('si no hay hoja, no la inventa', () => { assert.equal(buscarHoja(escena([[0, 0], [1, 0], [1, 1], [0, 1]])), null); });

test('endereza: la salida queda llena de papel y con la proporción de la hoja', () => {
  const c = [[230, 180], [1060, 300], [930, 1430], [100, 1310]], r = enderezar(escena(c), c, 800), m = medidaDerecha(c, 800);
  assert.deepEqual([r.ancho, r.alto], [m.ancho, m.alto]);
  assert.ok(Math.abs(r.ancho / r.alto - 838.6 / 1137.6) < 0.01);
  for (const [x, y] of [[6, 6], [r.ancho - 7, 6], [6, r.alto - 7], [r.ancho - 7, r.alto - 7]]) assert.ok(r.px[(y * r.ancho + x) * 4] > 90);
});

test('aclara: el papel queda blanco y la tinta sigue oscura', () => {
  const c = [[160, 200], [1040, 200], [1040, 1400], [160, 1400]], r = aclarar(enderezar(escena(c), c, 700)), v = [];
  for (let i = 0; i < r.px.length; i += 4) v.push(r.px[i]);
  v.sort((a, b) => a - b);
  assert.ok(v[Math.floor(v.length * 0.6)] > 235 && v[Math.floor(v.length * 0.02)] < 110, `${v[Math.floor(v.length * 0.6)]} ${v[Math.floor(v.length * 0.02)]}`);
});

test('ordena las esquinas en cualquier orden de llegada', () => {
  const c = [[10, 10], [100, 12], [98, 200], [8, 190]];
  assert.deepEqual(ordenar([c[2], c[0], c[3], c[1]]), c);
});
