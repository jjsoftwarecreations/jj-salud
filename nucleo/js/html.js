/** Plantillas de HTML: todo lo que se interpola se escapa, salvo lo que ya salió de otra plantilla. */
const RARAS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapar = (s) => String(s).replace(/[&<>"']/g, (c) => RARAS[c]);
export const crudo = (s) => ({ html: String(s) });
const poner = (v) => (v === null || v === undefined || v === false || v === true ? '' : Array.isArray(v) ? v.map(poner).join('') : typeof v === 'object' && 'html' in v ? v.html : escapar(v));
export const h = (partes, ...v) => crudo(partes.reduce((s, p, i) => s + p + (i < v.length ? poner(v[i]) : ''), ''));

let ICONOS = {};
export const conIconos = (lista) => { ICONOS = lista; };

/** El dibujo de un icono, sin su `<svg>`. */
export function icono(nombre) {
  if (!ICONOS[nombre]) throw new Error(`Falta el icono ${nombre}`);
  return ICONOS[nombre];
}

/** `ic('house')` relleno, `ic('house:r')` de línea, `ic('caret-right:b')` grueso. */
export function ic(nombre, t = 24, estilo = '') {
  return crudo(`<svg width="${t}" height="${t}" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"${estilo ? ` style="${estilo}"` : ''}>${icono(nombre)}</svg>`);
}
