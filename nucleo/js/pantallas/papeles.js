/** Papeles y fotos: la tira de hojas, verlas a pantalla completa y las que se acaban de escanear. */
import { h, ic } from '../html.js';
import { marco } from '../marco.js';
import { puente } from '../puente.js';
import { esPdf } from '../nombres.js';

/** Fotos a pantalla completa, una debajo de otra. */
export function verFotos(urls, i = 0) {
  const el = document.createElement('div');
  el.className = 'ver';
  el.innerHTML = h`<header><button class="redondo" aria-label="Cerrar">${ic('x:b', 26)}</button></header><div class="hojas">${urls.map((u) => h`<img src="${u}" alt="">`)}</div>`.html;
  const quitar = marco.capa(() => cerrar()), cerrar = () => { quitar(); el.remove(); };
  el.querySelector('button').onclick = cerrar;
  document.body.append(el);
  if (i) el.querySelectorAll('img')[i]?.scrollIntoView();
}

const dePdf = () => h`<span class="es-pdf">${ic('file-pdf', 46)}PDF</span>`;

/** Las hojas de un papel, completas: un carné o una receta se reconocen por la hoja entera, no por un recorte. */
export const tira = (nombres, accion, archivos) => h`<div class="tira">${nombres.map((n, i) => h`<button data-a="${accion}|${i}" aria-label="Ver la hoja ${i + 1}">${esPdf(n) ? dePdf() : h`<img src="${archivos.url(n)}" alt="" loading="lazy">`}</button>`)}</div>`;

/** Abre la hoja `i`: una foto junto con las demás fotos, o un PDF con sus páginas. */
export async function abrirPapel(nombres, i, archivos) {
  const n = nombres[i];
  if (!esPdf(n)) { const fotos = nombres.filter((x) => !esPdf(x)); return verFotos(fotos.map(archivos.url), fotos.indexOf(n)); }
  const p = await archivos.hojasPdf(n);
  if (p.length) verFotos(p); else await puente.compartir({ nombre: 'documento.pdf', tipo: 'application/pdf', bytes: await archivos.bytes(n) });
}

/** Lo escaneado que todavía no se guarda. Vive aquí mientras se llena el formulario. */
export function papelesNuevos(archivos) {
  let hay = null, urls = [];
  const soltar = () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; };
  return {
    poner(r) { soltar(); hay = r; },
    get hay() { return !!hay; },
    cuantas: () => (hay ? hay.hojas.length + (hay.pdf ? 1 : 0) : 0),
    vista() {
      if (!hay) return '';
      soltar(); urls = hay.hojas.map((b) => URL.createObjectURL(b));
      return h`<div class="tira">${urls.map((u) => h`<img src="${u}" alt="Hoja escaneada">`)}${hay.pdf && dePdf()}</div>`;
    },
    /** Los guarda y devuelve sus nombres. */
    async guardar() {
      if (!hay) return [];
      const l = hay.pdf ? [await archivos.guardarPdf(hay.pdf)] : [];
      for (const b of hay.hojas) l.push(await archivos.guardarFoto(b, { foco: [0.5, 0] }));
      soltar(); hay = null;
      return l;
    },
  };
}
