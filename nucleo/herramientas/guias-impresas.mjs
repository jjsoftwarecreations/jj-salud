/**
 * Las guías en papel, para que las revise un veterinario o un médico: cada paso con su número, a dónde lleva cada
 * respuesta, de dónde salió y un espacio para corregirlo. Salen de los mismos archivos que usa la app.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { crudo, h, ic } from '../js/html.js';
import { siguientes } from '../js/guias.js';
import { fechaLarga } from '../js/fechas.js';

const nucleo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const letra = (n) => `url(data:font/woff2;base64,${readFileSync(join(nucleo, 'fuentes', n)).toString('base64')}) format("woff2")`;

/** Las casillas para revisar. */
const casillas = () => h`<div class="rev"><span><i></i>Bien</span><span><i></i>Cambiar</span><u></u></div>`;

const reloj = (s) => (s < 60 ? `${s} segundos` : s % 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : s === 60 ? '1 minuto' : `${s / 60} minutos`);

/** Un número por paso, en el orden en que se llega a él. */
function numerar(guia, ya = new Map()) {
  const n = new Map(ya), cola = [guia.inicio];
  let sigue = n.size;
  const visto = new Set();
  while (cola.length) {
    const id = cola.shift();
    if (visto.has(id)) continue;
    visto.add(id);
    if (!n.has(id)) n.set(id, ++sigue);
    cola.push(...siguientes(guia.pasos[id]));
  }
  return { n, orden: [...visto] };
}

/**
 * `cfg`: { para, titulo, entrada, pasos: [...], colores: { marca, tinta, suave }, fuerte: 'gabarito.woff2',
 * fuentes, leidas, salidas: { ahora: 'Ve ahora', … }, dibujo(nombre, variante), decir(texto, variante), version }
 */
export function imprenta(cfg) {
  const citadas = [];
  /** El número de una fuente en la lista del final. */
  const cita = (k) => { if (!cfg.fuentes[k]) throw new Error(`No existe la fuente ${k}`); if (!citadas.includes(k)) citadas.push(k); return citadas.indexOf(k) + 1; };
  const citas = (l) => (l?.length ? h`<span class="fte">${l.length > 1 ? 'Fuentes' : 'Fuente'} ${l.map(cita).join(', ')}</span>` : '');

  function paso(p, num, n, variante, nota) {
    const d = (x) => cfg.decir?.(x, variante) ?? x, ve = (id) => n.get(id);
    const extras = [
      p.segundos && !p.opciones?.some((o) => o.hasta) && `Cronómetro de ${reloj(p.segundos)}.`, p.cuenta && 'Un reloj cuenta cuánto dura.', p.golpes && `La app cuenta ${p.golpes}, uno por uno.`,
      p.alterna && `La app alterna: ${p.alterna.map((x) => x[1]).join(', ')}.`, p.ritmo && `Metrónomo a ${p.ritmo} por minuto${p.ciclo ? `, ${p.ciclo[0]} y ${p.ciclo[1]}` : ', sin pausas'}.`,
      p.toxicologia && 'Botón para llamar a toxicología.', p.pantalla === 'chocolate' && 'Abre la calculadora de chocolate.', p.otra && 'Botón a la guía «No responde».', p.sigue && 'Botón a la guía «No responde».', p.vuelve && `Botón para volver al paso ${ve(p.vuelve)}.`,
    ].filter(Boolean);
    return h`<article class="paso ${p.salida ?? ''}">
      <b class="n">${num}</b>
      <div class="dib">${p.dibujo && cfg.dibujo(p.dibujo, variante)}</div>
      <div class="t">
        ${nota && h`<em class="nota">${nota}</em>`}
        ${p.condicion && h`<span class="cond">${d(p.condicion)}</span>`}
        <h4>${p.salida && h`<span class="sal ${p.salida}">${p.titulo ?? cfg.salidas[p.salida]}</span> `}${d(p.texto)}</h4>
        ${p.lista && h`<ul>${p.lista.map((x) => h`<li>${d(x)}</li>`)}</ul>`}
        ${(p.ayuda || extras.length > 0) && h`<p>${p.ayuda && h`${d(p.ayuda)} `}<span class="ext">${extras.join(' ')}</span></p>`}
        ${p.no && h`<p class="no">${ic('prohibit:b', 13)}<span>${d(p.no)}</span></p>`}
        ${p.vigila && h`<p class="vig"><b>Avisa si:</b> ${p.vigila.map(d).join('; ')}.</p>`}
        <p class="van">${p.opciones ? p.opciones.map((o) => h`<span>${d(o.t)}${o.hasta && h` <small>(si ya se sabe el peso, hasta ${o.hasta / 1000} kg)</small>`} <b>va al ${ve(o.va)}</b></span>`) : p.va && h`<span><b>Sigue el ${ve(p.va)}</b></span>`}${citas(p.fuentes)}</p>
      </div>
      ${casillas()}
    </article>`;
  }

  /** Una guía entera, o solo lo que cambia frente a otra ya impresa. */
  function guia(titulo, g, variante, frente) {
    if (frente) {
      const { n, orden } = numerar(g, frente.n), igual = (id) => JSON.stringify(g.pasos[id]) === JSON.stringify(frente.g.pasos[id]);
      const cambian = orden.filter((id) => !igual(id)), faltan = [...frente.n.keys()].filter((id) => frente.g.pasos[id] && !orden.includes(id));
      if (cambian.length <= orden.length * 0.6) {
        const sin = faltan.map((id) => frente.n.get(id)).sort((a, b) => a - b);
        const intro = !cambian.length && !sin.length ? `Igual que ${frente.como}, paso por paso.` : `Igual que ${frente.como}, salvo ${cambian.length === 1 ? 'este paso' : 'estos pasos'}.${sin.length ? ` No lleva ${sin.length === 1 ? `el ${sin[0]}` : `los pasos ${sin.join(', ')}`}.` : ''}`;
        return { html: h`<section class="guia"><h3>${titulo}</h3><p class="intro">${intro}</p>${cambian.map((id) => paso(g.pasos[id], n.get(id), n, variante, frente.g.pasos[id] && frente.n.has(id) ? `En vez del ${n.get(id)}` : 'Paso nuevo'))}</section>`, n, g };
      }
    }
    const { n, orden } = numerar(g);
    return { html: h`<section class="guia"><h3>${titulo}</h3>${orden.map((id) => paso(g.pasos[id], n.get(id), n, variante))}</section>`, n, g };
  }

  /** Una fila que se revisa y no es un paso: un dato, una lista, una tarjeta de curso. */
  const fila = (cabeza, detalle, fuentes, propio) => {
    const lista = Array.isArray(detalle), fin = h`${propio && h` <span class="propio">${propio === true ? 'Criterio nuestro' : propio}</span>`} ${citas(fuentes)}`;
    return h`<article class="fila"><div class="t"><p><b>${cabeza}${/[.?!]$/.test(cabeza) ? '' : lista ? ':' : '.'}</b>${!lista && detalle && h` ${detalle}`}${!lista && fin}</p>${lista && h`<ul>${detalle.map((x) => h`<li>${x}</li>`)}</ul>${fin}`}</div>${casillas()}</article>`;
  };

  function html(capitulos) {
    const cuerpo = capitulos.map((c) => h`<section class="cap ${c.clase || ''}"><h2>${c.titulo}</h2>${c.intro && h`<p class="intro">${c.intro}</p>`}${c.dentro}</section>`);
    const lista = citadas.map((k, i) => h`<li value="${i + 1}"><b>${cfg.fuentes[k].de}.</b> ${cfg.fuentes[k].titulo}${/[?!]$/.test(cfg.fuentes[k].titulo) ? '' : '.'} <span class="url">${cfg.fuentes[k].url}</span></li>`);
    const { marca, tinta, suave } = cfg.colores;
    return h`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${cfg.titulo}</title><style>${crudo(`
@font-face{font-family:F;src:${letra(cfg.fuerte)};font-weight:400 900}@font-face{font-family:T;src:${letra('hanken.woff2')};font-weight:100 900}
*{box-sizing:border-box;margin:0}@page{size:A4;margin:15mm 14mm 17mm}
body{font:400 10.3pt/1.34 T;color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}h1,h2,h3,h4{font-family:F;font-weight:700;line-height:1.15;text-wrap:balance}
.tapa{background:${marca};color:${tinta};margin:0 0 8mm;padding:9mm 9mm 10mm;border-radius:5mm}.tapa h1{font-size:30pt;font-weight:800;letter-spacing:-.01em}.tapa p{font-size:12.6pt;margin-top:3.5mm;max-width:150mm}
.cap{margin-top:8mm}.cap.hoja{break-before:page;margin-top:0}h2{font-size:19pt;padding-bottom:2mm;border-bottom:.7mm solid #000;margin-bottom:3mm;break-after:avoid}h3{font-size:14pt;margin:6mm 0 1.5mm;break-after:avoid}.intro{margin:1mm 0 3mm;max-width:165mm;break-after:avoid;break-inside:avoid}
.pide{padding:0;list-style:none;counter-reset:p}.pide li{counter-increment:p;padding:2.2mm 0 2.2mm 11mm;position:relative;border-bottom:.2mm solid #bbb}.pide li:before{content:counter(p);position:absolute;left:0;top:1.9mm;width:7mm;height:7mm;border-radius:50%;background:#000;color:#fff;font:700 10.5pt/7mm T;text-align:center}
.leer{display:flex;flex-wrap:wrap;gap:2.5mm 6mm;margin-top:3mm;align-items:center}
.paso,.fila{display:flex;gap:3.5mm;padding:2.2mm 0;border-bottom:.2mm solid #bbb;break-inside:avoid}
.paso .n{flex:none;width:7.5mm;height:7.5mm;border-radius:50%;box-shadow:inset 0 0 0 .5mm #000;font:700 10.5pt/7.5mm T;text-align:center}.paso.ahora .n,.paso.llama .n{background:#D0021B;color:#fff;box-shadow:none}.paso.hoy .n{background:#000;color:#fff}
.dib{flex:none;width:25mm}.dib svg{display:block;width:25mm;height:auto;background:${suave};border-radius:2.4mm}.dib svg text{font-family:F}
.t{flex:1;min-width:0}.t h4{font-size:11pt;text-wrap:pretty}.t p{margin-top:.8mm}.t ul{margin:1mm 0 0;padding-left:4.6mm}.t li{padding:.1mm 0}
.no{color:#B00017;font-weight:600;display:flex;gap:1.6mm;align-items:flex-start}.no svg{flex:none;margin-top:.7mm}.ext{color:#444}.vig b{font-weight:700}
.van{display:flex;flex-wrap:wrap;gap:.6mm 5mm}.van span{white-space:nowrap}.van small{font-size:9pt;color:#444}
.sal{display:inline-block;font:700 9.2pt/1 T;padding:.9mm 2mm;border-radius:1.1mm;background:#000;color:#fff;margin-right:1mm;vertical-align:.25mm}.sal.ahora,.sal.llama{background:#D0021B}.sal.cuida{background:#fff;color:#000;box-shadow:inset 0 0 0 .4mm #000}
.cond{display:block;font-weight:600;color:#444;font-size:9.8pt}.nota{display:block;font:700 9.4pt/1.3 T;color:#444}
.fte{display:inline-block;font-size:8.8pt;color:#555;white-space:nowrap}.propio{display:inline-block;font:700 8.8pt/1.3 T;background:#FFE08A;padding:.2mm 1.5mm;border-radius:.8mm;margin-right:2mm}.fila .t p{margin:0}.breve h2{margin-bottom:1mm}
.rev{flex:none;width:33mm;font-size:9.2pt;display:grid;grid-template-columns:auto auto;gap:.6mm 2mm;align-content:start}.rev span{display:flex;gap:1.3mm;align-items:center}.rev i{width:3.6mm;height:3.6mm;border:.35mm solid #000;border-radius:.6mm;flex:none}.rev u{grid-column:1/3;height:6.2mm;border-bottom:.2mm dotted #555;text-decoration:none}
table{border-collapse:collapse;width:100%;margin:2mm 0 4mm}th,td{text-align:right;padding:1.5mm 2mm;border-bottom:.2mm solid #bbb;font-variant-numeric:tabular-nums}th:first-child,td:first-child{text-align:left}th{font:700 9.6pt/1.2 T;vertical-align:bottom}
.fuentes{padding-left:8mm;font-size:9.4pt;line-height:1.3}.fuentes li{padding:.7mm 0;break-inside:avoid}.url{color:#444;overflow-wrap:anywhere}
.lineas{margin:0 0 9mm}.lineas i{display:block;height:9mm;border-bottom:.25mm solid #999}.firma{display:grid;grid-template-columns:1fr 1fr;gap:15mm 10mm;margin-top:20mm}.firma div{border-top:.3mm solid #000;padding-top:1.2mm;font-size:9.8pt}.permiso{display:flex;gap:3mm;margin-top:2.5mm;align-items:flex-start}.permiso i{width:4.4mm;height:4.4mm;border:.35mm solid #000;border-radius:.7mm;flex:none;margin-top:.4mm}
`)}</style></head><body>
<header class="tapa"><h1>${cfg.titulo}</h1><p>${cfg.entrada}</p></header>
<h2>Qué le pedimos</h2><ol class="pide">${cfg.pide.map((x) => h`<li>${x}</li>`)}</ol>
<h3>Cómo leer un paso</h3><p>Cada guía se recorre como en la app: un paso por pantalla y una respuesta que lleva al siguiente. «Sí va al 4» quiere decir que esa respuesta abre el paso 4. Toda guía termina en una de estas cuatro salidas:</p>
<div class="leer">${Object.entries(cfg.salidas).map(([k, t]) => h`<span class="sal ${k}">${t}</span>`)}</div>
<p style="margin-top:3mm">Los números después de «Fuentes» son los de la lista del final. ${h`<span class="propio" style="margin:0">Criterio nuestro</span>`} marca lo que decidimos sin una fuente que lo diga así: es lo primero que conviene revisar.</p>
${cuerpo}
<section class="cap hoja"><h2>Fuentes</h2><p class="intro">Leídas el ${fechaLarga(cfg.leidas)}. La app las resume con sus propias palabras.</p><ol class="fuentes">${lista}</ol></section>
<section class="cap hoja"><h2>Su revisión</h2><p class="intro">Lo que falta, lo que sobra o lo que diría de otra manera:</p><div class="lineas">${Array.from({ length: 12 }, () => h`<i></i>`)}</div>
<p class="permiso"><i></i><span>La app puede decir que yo revisé estas guías, con mi nombre y mi profesión.</span></p><p class="permiso"><i></i><span>Prefiero que no aparezca mi nombre.</span></p>
<div class="firma"><div>Nombre</div><div>Número de registro profesional</div><div>Fecha</div><div>Firma</div></div>
<p class="intro" style="margin-top:10mm">Entregue estas hojas a quien se las dio. Con sus correcciones sale la siguiente versión de la app, y ahí se anota qué cambió.</p></section>
</body></html>`.html;
  }

  return { guia, fila, citas, html };
}

export async function aPdf(html, salida, pie) {
  const b = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] });
  try {
    const p = await b.newPage();
    await p.setContent(html, { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    const linea = `<div style="width:100%;font:8pt Arial,sans-serif;color:#555;padding:0 14mm;display:flex;justify-content:space-between"><span>${pie}</span><span class="pageNumber"></span></div>`;
    writeFileSync(salida, await p.pdf({ preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: linea, tagged: true }));
  } finally {
    await b.close();
  }
}
