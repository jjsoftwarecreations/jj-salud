/** La demostración de internet: se arma, abre y cada botón lleva a donde dice. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { abrirChrome, probarSitio } from '../nucleo/pruebas/navegador.js';

test('la demostración abre en la computadora y en el teléfono', async () => {
  execFileSync(process.execPath, ['nucleo/herramientas/armar-sitio.mjs', '.']);
  const chrome = await abrirChrome();
  try {
    const { fallas, abre } = await probarSitio(chrome, 'dist');
    assert.deepEqual(fallas, []);
    assert.equal(abre.length, 4);
  } finally { await chrome.close(); }
});
