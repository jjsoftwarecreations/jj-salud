import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crearPdf, leerLetra, medidaJpeg } from '../js/pdf.js';
import { matrizQr } from '../js/qr.js';

const letra = (n) => leerLetra(new Uint8Array(readFileSync(new URL(`../fuentes/${n}.ttf`, import.meta.url))));
const foto = () => new Uint8Array(readFileSync(new URL('./foto.jpg', import.meta.url)));

const sinPoppler = spawnSync('pdftotext', ['-v']).error && 'hace falta poppler (pdftotext) para leer el PDF';

test('un PDF con acentos, foto y dos hojas se abre y se lee', { skip: sinPoppler }, async () => {
  const pdf = crearPdf({ titulo: 'Ficha de Luna, año 2026', letras: { fuerte: letra('gabarito-800'), texto: letra('hanken-500') } });
  pdf.hoja().caja(0, 0, pdf.ancho, 14, { relleno: '#DCEF2E' }).foto(foto(), 40, 50, 160, 160, { radio: 14 });
  pdf.texto('Luna', 220, 90, { letra: 'fuerte', tamano: 40 });
  const fin = pdf.parrafo('¿Qué toma? Antibiótico, 2,5 ml, cada 12 horas. «Ñandú» (con paréntesis) — listo… 5 €', 220, 120, 300, { letra: 'texto', tamano: 14 });
  assert.ok(fin > 150);
  pdf.linea([[40, 300], [120, 280], [200, 320]], { grosor: 2, color: '#1450E0' }).punto(120, 280, 4);
  const q = matrizQr('Luna, perra, 12,4 kg. Alergias: ninguna. Vet: 099 000 0000'), l = 100 / q.length;
  q.forEach((f, i) => f.forEach((s, j) => s && pdf.caja(40 + j * l, 400 + i * l, l + 0.2, l + 0.2, { relleno: '#000000' })));
  pdf.hoja(420, 595).texto('Segunda hoja', 210, 100, { letra: 'fuerte', tamano: 20, alinear: 'centro' });
  const b = await pdf.terminar();
  const archivo = join(mkdtempSync(join(tmpdir(), 'pdf-')), 'prueba.pdf');
  writeFileSync(archivo, b);
  const leido = execFileSync('pdftotext', ['-layout', archivo, '-']).toString();
  for (const x of ['Luna', '¿Qué toma?', 'Antibiótico', '«Ñandú» (con paréntesis) — listo… 5 €', 'Segunda hoja']) assert.ok(leido.includes(x), x);
  const info = execFileSync('pdfinfo', [archivo]).toString();
  assert.match(info, /Title: +Ficha de Luna, año 2026/);
  assert.match(info, /Pages: +2/);
});

test('mide un JPEG', () => { const m = medidaJpeg(foto()); assert.ok(m.ancho > 100 && m.alto > 100 && m.colores === 3); });
