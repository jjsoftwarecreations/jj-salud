/**
 * El marco de la app: qué pantalla se ve, cómo se vuelve, las hojas que suben desde abajo y los avisos cortos.
 * Las pantallas son funciones que devuelven HTML; los toques llegan por `data-a="accion|dato"`.
 */
import { h, ic, escapar } from './html.js';
import { ErrorDeDatos } from './base.js';

let raiz, pantallas, acciones, opciones, limpiar = () => {};
const pila = [];
let hojas = [];
const encima = [];

const actual = () => pila.at(-1);
const def = (p) => (typeof pantallas[p] === 'function' ? { pinta: pantallas[p] } : pantallas[p]);

function dibujar({ entra = '' } = {}) {
  limpiar(); limpiar = () => {};
  const { p, d, y } = actual(), pan = def(p);
  if (!pan) throw new Error(`No existe la pantalla ${p}`);
  const abajo = pan.sinBarra ? '' : opciones.barra(p, d);
  raiz.innerHTML = h`<main class="pantalla ${entra} ${pan.sinBarra ? 'sola' : ''} ${pan.clase ?? ''}" id="pantalla" tabindex="-1">${pan.pinta(d)}</main>${abajo}`.html;
  const m = raiz.querySelector('#pantalla');
  m.scrollTop = y ?? 0;
  opciones.color?.(typeof pan.color === 'function' ? pan.color(d) : pan.color);
  prender(m);
  limpiar = pan.lista?.(m, d) ?? (() => {});
}

/** Campos que solo se ven según lo elegido: `data-si="vence=otra"`. */
export function condiciones(dentro) {
  for (const f of dentro.querySelectorAll('form')) {
    const datos = new FormData(f);
    for (const e of f.querySelectorAll('[data-si]')) { const [c, v] = e.dataset.si.split('='); e.hidden = !v.split('|').includes(String(datos.get(c) ?? '')); }
  }
}

function prender(dentro) {
  condiciones(dentro);
  for (const e of dentro.querySelectorAll('[data-crece]')) { const f = () => { e.style.height = 'auto'; e.style.height = `${e.scrollHeight + 2}px`; }; f(); e.addEventListener('input', f); }
}

async function correr(nombre, args, el) {
  const f = acciones[nombre];
  if (!f) throw new Error(`No existe la acción ${nombre}`);
  if (el?.dataset.ocupado) return;
  try {
    const r = f(...args, el);
    if (r?.then) { if (el) el.dataset.ocupado = '1'; await r; }
  } catch (e) {
    if (e instanceof ErrorDeDatos) return marcar(el?.closest('form') ?? raiz.querySelector('form'), e);
    console.error(e);
    marco.avisar(e.enEspanol ?? 'Algo falló y no se guardó. Inténtalo otra vez');
  } finally { if (el) delete el.dataset.ocupado; }
}

/** Muestra el error junto al campo que lo causó. */
export function marcar(form, e) {
  form?.querySelectorAll('.falla').forEach((x) => x.remove());
  const c = e.campo && form?.querySelector(`[name="${e.campo}"],[data-campo="${e.campo}"]`), caja = c?.closest('.campo');
  if (!caja) return marco.avisar(e.message);
  caja.insertAdjacentHTML('beforeend', h`<p class="falla" role="alert">${e.message}</p>`.html);
  caja.scrollIntoView({ block: 'center', behavior: 'smooth' });
  c.focus?.({ preventScroll: true });
}

/** La primera pantalla. Puede ser una función: cerrada es el candado y abierta es «Hoy». */
const raizDe = () => (typeof opciones.inicio === 'function' ? opciones.inicio() : opciones.inicio);

export const marco = {
  iniciar(o) {
    ({ raiz, pantallas, acciones } = o); opciones = o;
    document.addEventListener('click', (ev) => {
      const el = ev.target.closest('[data-a]');
      if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
      const [n, ...args] = el.dataset.a.split('|');
      if (el.tagName !== 'LABEL') ev.preventDefault();
      correr(n, args, el);
    });
    document.addEventListener('submit', (ev) => { ev.preventDefault(); const f = ev.target; f.querySelectorAll('.falla').forEach((x) => x.remove()); correr(f.dataset.f, [new FormData(f), f], f.querySelector('[type=submit]')); });
    document.addEventListener('change', (ev) => { const f = ev.target.closest('form'); if (f) condiciones(f.parentElement); const el = ev.target.closest('[data-c]'); if (el) correr(el.dataset.c.split('|')[0], [ev.target.value, ...el.dataset.c.split('|').slice(1)], ev.target); });
    pila.push({ p: raizDe(), d: {} });
    dibujar();
  },

  actual: () => ({ ...actual() }),

  /** `opciones.paso` puede desviar: con el candado puesto, solo se llega a la emergencia. */
  ir(p, d = {}, { limpio = false, cambia = false } = {}) {
    [p, d] = opciones.paso?.(p, d) ?? [p, d];
    marco.cerrarHojas();
    if (actual()) actual().y = raiz.querySelector('#pantalla')?.scrollTop;
    if (limpio) pila.length = 0;
    else if (cambia) pila.pop();
    pila.push({ p, d });
    dibujar({ entra: limpio ? '' : 'entra' });
  },

  /** Algo a pantalla completa, como la cámara: «atrás» lo cierra. Devuelve cómo quitarlo de la lista. */
  capa(cerrar) {
    encima.push(cerrar);
    return () => { const i = encima.indexOf(cerrar); if (i >= 0) encima.splice(i, 1); };
  },

  /** true si había a dónde volver. */
  volver() {
    if (encima.length) { encima.at(-1)(); return true; }
    if (hojas.length) { marco.cerrarHoja(null); return true; }
    const sale = def(actual().p).alVolver?.(actual().d);
    if (sale) return true;
    if (pila.length > 1) { pila.pop(); dibujar({ entra: 'vuelve' }); return true; }
    if (actual().p !== raizDe()) { pila[0] = { p: raizDe(), d: {} }; dibujar(); return true; }
    return false;
  },

  /** Vuelve hasta una pantalla que ya estaba abierta. */
  volverA(p, d) {
    while (pila.length > 1 && actual().p !== p) pila.pop();
    if (actual().p !== p) pila[0] = { p, d: d ?? {} };
    else if (d) actual().d = d;
    marco.cerrarHojas();
    dibujar({ entra: 'vuelve' });
  },

  /** Redibuja sin mover el dedo de nadie. */
  pintar() {
    actual().y = raiz.querySelector('#pantalla')?.scrollTop;
    dibujar();
    for (const x of hojas) if (x.pinta) { x.el.querySelector('.hoja').innerHTML = x.pinta().html; prender(x.el); }
  },

  cambiar(d) { Object.assign(actual().d, d); marco.pintar(); },

  /** Una hoja que sube desde abajo. Devuelve una promesa con lo que se eligió. */
  hoja(pinta, { alta = false, lista } = {}) {
    return new Promise((listo) => {
      const el = document.createElement('div');
      el.className = `velo ${alta ? 'alta' : ''}`;
      el.innerHTML = h`<div class="fuera" data-a="cerrarHoja"></div><section class="hoja" role="dialog" aria-modal="true">${pinta()}</section>`.html;
      document.body.append(el);
      hojas.push({ el, listo, pinta });
      prender(el); lista?.(el);
      el.querySelector('.hoja').focus?.();
      requestAnimationFrame(() => el.classList.add('abierta'));
    });
  },

  cerrarHoja(valor = null) {
    const x = hojas.pop();
    if (!x) return;
    x.el.classList.remove('abierta');
    setTimeout(() => x.el.remove(), 220);
    x.listo(valor);
  },

  cerrarHojas() { while (hojas.length) marco.cerrarHoja(null); },

  confirmar({ titulo, texto = '', si, no = 'Cancelar', peligro = false }) {
    return marco.hoja(() => h`<h2>${titulo}</h2>${texto && h`<p class="gris">${texto}</p>`}<button class="bt f ${peligro ? 'r' : ''}" data-a="elegirHoja|si">${si}</button><button class="bt f b" data-a="cerrarHoja">${no}</button>`).then((r) => r === 'si');
  },

  /** Varias opciones, una debajo de otra. Cada una: [valor, icono, texto, detalle]. */
  elegir(titulo, lista) {
    return marco.hoja(() => h`<h2>${titulo}</h2><div class="menu">${lista.filter(Boolean).map(([v, i, t, d]) => h`<button data-a="elegirHoja|${v}">${ic(i, 27)}<span><b>${t}</b>${d && h`<small>${d}</small>`}</span></button>`)}</div>`);
  },

  avisar(texto, { hacer, boton } = {}) {
    document.querySelector('.aviso')?.remove();
    const el = document.createElement('div');
    el.className = 'aviso'; el.setAttribute('role', 'status');
    el.innerHTML = `<span>${escapar(texto)}</span>${boton ? `<button>${escapar(boton)}</button>` : ''}`;
    el.querySelector('button')?.addEventListener('click', () => { el.remove(); hacer(); });
    document.body.append(el);
    requestAnimationFrame(() => el.classList.add('se-ve'));
    setTimeout(() => { el.classList.remove('se-ve'); setTimeout(() => el.remove(), 250); }, boton ? 6000 : 3200);
  },
};

export const accionesDelMarco = {
  volver: () => { marco.volver(); },
  cerrarHoja: () => marco.cerrarHoja(null),
  elegirHoja: (...x) => marco.cerrarHoja(x.slice(0, -1).join('|')),
  ir: (p, d) => marco.ir(p, typeof d === 'string' && d ? JSON.parse(decodeURIComponent(d)) : {}),
};

/** Para enlazar una pantalla con datos: `data-a="${a('ficha', { id })}"`. */
export const a = (p, d) => `ir|${p}|${d ? encodeURIComponent(JSON.stringify(d)) : ''}`;

// ---- piezas de formulario

export const cabecera = (titulo, { derecha = '', atras = true } = {}) => h`<header class="cab ${!atras && 'raiz'}">${atras && h`<button class="redondo" data-a="volver" aria-label="Volver">${ic('arrow-left:b', 24)}</button>`}<h1>${titulo}</h1>${derecha}</header>`;

export const campo = (nombre, etiqueta, dentro, { ayuda = '', si = '', opcional = false } = {}) => h`<div class="campo" data-campo="${nombre}" ${si && h`data-si="${si}"`}><label for="c-${nombre}">${etiqueta}${opcional && h` <i>(opcional)</i>`}</label>${dentro}${ayuda && h`<p class="ayuda">${ayuda}</p>`}</div>`;

export const texto = (nombre, valor = '', { tipo = 'text', pista = '', modo = '', maximo = 120, unidad = '' } = {}) => h`<div class="caja ${unidad ? 'con-unidad' : ''}"><input id="c-${nombre}" name="${nombre}" type="${tipo}" value="${valor}" placeholder="${pista}" ${modo && h`inputmode="${modo}"`} maxlength="${maximo}" autocomplete="off">${unidad && h`<span>${unidad}</span>`}</div>`;

export const parrafo = (nombre, valor = '', pista = '') => h`<textarea id="c-${nombre}" name="${nombre}" rows="2" maxlength="2000" placeholder="${pista}" data-crece>${valor}</textarea>`;

/** Opciones en pastillas. `lista`: [[valor, texto], …]. */
export const fichas = (nombre, lista, elegido, { varias = false } = {}) => h`<div class="chs" id="c-${nombre}">${lista.map(([v, t, i]) => h`<label class="chp"><input type="${varias ? 'checkbox' : 'radio'}" name="${nombre}" value="${v}" ${(varias ? (elegido ?? []).includes(v) : String(elegido) === String(v)) && 'checked'}><span>${i && ic(i, 19)}${t}</span></label>`)}</div>`;

export const vacio = (icono, titulo, detalle, boton = '') => h`<div class="vacio"><i>${ic(icono, 44)}</i><h2>${titulo}</h2><p>${detalle}</p>${boton}</div>`;
