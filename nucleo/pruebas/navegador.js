/** Abre una app ya armada (`build/www`) en Chrome, con el tamaño de un S22 Ultra y la hora fija. Lo usan las dos. */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';

const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };
const WWW = join(process.cwd(), 'build/www');

/** Sirve una carpeta en la computadora, como lo haría el teléfono. */
export async function servir(carpeta = WWW) {
  const s = createServer(async (q, r) => {
    const ruta = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/\/$/, '/index.html');
    try { const b = await readFile(join(carpeta, ruta)); r.writeHead(200, { 'content-type': TIPOS[extname(ruta)] ?? 'application/octet-stream' }).end(b); } catch { r.writeHead(404).end(); }
  });
  await new Promise((f) => s.listen(0, '127.0.0.1', f));
  return { url: `http://127.0.0.1:${s.address().port}/index.html`, raiz: `http://127.0.0.1:${s.address().port}/`, cerrar: () => s.close() };
}

/** Con NAVEGADOR=ruta usa ese Chromium: así se repiten en uno antiguo, como el de un teléfono que no se actualiza. */
export const abrirChrome = (args = []) => chromium.launch({ ...(process.env.NAVEGADOR ? { executablePath: process.env.NAVEGADOR } : { channel: 'chrome' }), args: ['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', ...args] });

export async function abrirApp(chrome, url, { ahora = '2026-12-22T19:12:00', ejemplo } = {}) {
  const cx = await chrome.newContext({ viewport: { width: 384, height: 784 }, deviceScaleFactor: 2, timezoneId: 'America/Guayaquil', locale: 'es-EC', hasTouch: true, isMobile: true, acceptDownloads: true });
  const p = await cx.newPage(), fallas = [];
  p.on('pageerror', (e) => fallas.push(`error: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') fallas.push(m.text()); });
  await p.goto(`${url}?prueba=1&ahora=${ahora}`);
  await p.waitForFunction(() => window.app);
  const app = {
    p, cx, fallas,
    /** Toca un botón por lo que dice. */
    toca: async (texto, n = 0) => { await p.locator('button:visible, label:visible', { hasText: texto }).nth(n).click(); await p.waitForTimeout(60); },
    accion: async (a, n = 0) => { await p.locator(`[data-a^="${a}"]:visible`).nth(n).click(); await p.waitForTimeout(60); },
    escribe: (campo, v) => p.locator(`[name="${campo}"]:visible`).first().fill(v),
    elige: async (campo, v) => { await p.locator(`[name="${campo}"][value="${v}"]`).first().dispatchEvent('click'); },
    guarda: async () => { await p.locator('form [type=submit]:visible').last().click(); await p.waitForTimeout(120); },
    ve: (texto) => p.getByText(texto, { exact: false }).first().waitFor({ state: 'visible', timeout: 8000 }),
    dice: () => p.locator('#pantalla').innerText(),
    hoja: () => p.locator('.hoja').innerText(),
    ir: async (pantalla, d = {}) => { await p.evaluate(([x, y]) => window.app.marco.ir(x, y, { limpio: true }), [pantalla, d]); await p.waitForTimeout(80); },
    llamadas: () => p.evaluate(() => window.__puente.llamadas),
    agenda: () => p.evaluate(() => window.__puente.agenda()),
    atras: () => p.evaluate(() => window.telefonoAtras()),
    recarga: async (cuando = ahora) => { await p.goto(`${url}?prueba=1&ahora=${cuando}`); await p.waitForFunction(() => window.app); },
    cerrar: () => cx.close(),
  };
  if (ejemplo) { await app.toca('Verla con datos'); await p.waitForFunction(ejemplo); await p.waitForTimeout(150); }
  return app;
}

/** Contraste de 4,5 a 1, botones de 44 (52 en emergencia, que en el S22 es 1 cm) y nada fuera de la pantalla. */
export const revisarPantalla = (app, emergencia) => app.p.evaluate((emergencia) => {
      const fallas = [], num = (c) => c.match(/[\d.]+/g).map(Number), luz = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
      const fondo = (e) => { for (; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== 'none') return null; const c = num(s.backgroundColor); if ((c[3] ?? 1) > 0.9) return c; } return [255, 255, 255]; };
      for (const e of document.querySelectorAll('#app *')) {
        const r = e.getBoundingClientRect(); if (!r.width || !r.height || e.closest('[hidden]')) continue;
        if (r.right > innerWidth + 1 && !e.closest('.fila-chs,.cir,.tira,.dias,.varias,svg,.compara')) fallas.push(`se sale: ${e.className || e.tagName} ${e.textContent.trim().slice(0, 30)}`);
        if (e.matches('button,label.chp') && !e.disabled && !e.closest('.compara')) { const min = emergencia && e.closest('.pie-em,.respuestas,.situaciones,.em-cab') ? 52.6 : 44; if (Math.min(r.width, r.height) < min - 0.6) fallas.push(`chico (${Math.round(r.width)}×${Math.round(r.height)}): ${e.textContent.trim().slice(0, 30) || e.ariaLabel}`); }
        if ([...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !e.closest('svg,.portada,.ficha-cab,.quien,[disabled]')) { const s = getComputedStyle(e), b = fondo(e); if (!b) continue; const [x, y] = [luz(num(s.color)), luz(b)], k = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); if (k < 4.5) fallas.push(`contraste ${k.toFixed(1)}: ${e.textContent.trim().slice(0, 30)}`); }
      }
      return [...new Set(fallas)];
    }, emergencia);

/** Recorre la página de la demostración: cada botón tiene que abrir su pantalla, y nada puede fallar ni faltar. */
export async function probarSitio(chrome, dist) {
  const s = await servir(dist), fallas = [], abre = [];
  try {
    const p = await chrome.newPage({ viewport: { width: 1440, height: 900 } });
    p.on('pageerror', (e) => fallas.push(e.message));
    p.on('response', (r) => r.status() >= 400 && fallas.push(`${r.status()} ${r.url()}`));
    await p.goto(s.raiz);
    let app;
    for (let i = 0; i < 100 && !app; i++) { app = p.frames().find((f) => f.url().includes('/app/')); await p.waitForTimeout(100); }
    await app.waitForFunction(() => window.app?.marco?.actual()?.p === 'hoy' && !document.querySelector('.espera'));
    for (const b of await p.locator('.prueba button').all()) {
      const va = JSON.parse(await b.getAttribute('data-ir')).at(-1)[0];
      await b.click();
      await app.waitForFunction((x) => window.app.marco.actual().p === x, va, { timeout: 5000 }).catch(() => fallas.push(`«${va}» no abrió`));
      abre.push(va);
    }
    const m = await chrome.newPage({ viewport: { width: 390, height: 800 } });
    await m.goto(s.raiz); await m.waitForURL(/\/app\/\?ejemplo$/);
  } finally { s.cerrar(); }
  return { fallas, abre };
}
