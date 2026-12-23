/** Piezas que se repiten en varias pantallas. */
import { h, ic } from '../nucleo/js/html.js';
import { marco, a } from '../nucleo/js/marco.js';
import { puente } from '../nucleo/js/puente.js';
import { fechaLarga, fechaSinAnio, hora } from '../nucleo/js/fechas.js';
import { bonito, enlaceWhatsApp, paraLlamar, paraWhatsApp } from '../nucleo/js/telefono.js';
import { ajustar, base, c } from './datos.js';
import { ROLES } from './esquema.js';
import { conArticulo, mensaje } from './reglas/mensaje.js';

export const TOXICOLOGIA = '1800836366', EMERGENCIAS = '911';
export const con = (t) => (t ? t.trim() : '') || undefined;

/** La persona elegida arriba en «Hoy». Toda la app es de ella. */
export function actual() { const l = c.personas(); return l.find((p) => p.id === c.ajuste('actual')) ?? l[0]; }
export const elegir = (id) => ajustar('actual', id);

/** El círculo con su inicial. */
export const inicial = (p, d = 44, lleno = false) => h`<i class="cara ini ${lleno && 'llena'}" style="width:${d}px;height:${d}px;font-size:${Math.round(d * 0.42)}px" aria-hidden="true">${[...p.nombre.trim()][0]?.toUpperCase()}</i>`;

export const ok = (t = 20) => h`<span class="ok">${ic('check:b', t)}</span>`;
export const sigue = () => ic('caret-right:b', 19);
export const fila = (accion, icono, titulo, detalle, derecha = sigue()) => h`<button class="fil" data-a="${accion}"><span class="ico">${ic(icono, 25)}</span><span class="d"><b>${titulo}</b>${detalle && h`<small>${detalle}</small>`}</span>${derecha}</button>`;
export const dato = (k, v) => v && h`<div class="dato"><small>${k}</small><p>${v}</p></div>`;
export const fuentes = (l) => h`<button class="enlace" data-a="fuentes|${l.join(',')}">De dónde sale esto</button>`;

export const mayuscula = (t) => t[0].toUpperCase() + t.slice(1);
/** Sin el año si es este mismo. */
export const fechaClara = (f) => (f.slice(0, 4) === c.hoy().slice(0, 4) ? fechaSinAnio(f) : fechaLarga(f));
export const horaDe = (t) => hora(t);

// ---- a quién llamar

export const rolDe = (x) => ROLES.find(([r]) => r === x.rol);
/** El icono de un doctor según lo que hace. */
export function iconoDe(x) {
  const q = (x.que ?? '').toLowerCase();
  return x.rol === 'doctor' ? (/odont|dent/.test(q) ? 'tooth' : /oftal|ópti|opti|vista/.test(q) ? 'eyeglasses' : /cardio|coraz/.test(q) ? 'heartbeat' : /pediat/.test(q) ? 'baby' : /psic|psiq/.test(q) ? 'brain' : 'stethoscope') : rolDe(x)[2];
}
export const marcar = (numero) => puente.llamar(paraLlamar(numero));

function sinNumero() { marco.confirmar({ titulo: 'Todavía no hay un doctor', texto: 'Agrega su número y queda a un toque, con el mensaje escrito.', si: 'Agregar número' }).then((si) => si && marco.ir('contacto', { nuevo: true })); }

export async function elegirDoctor(p, titulo, soloWhatsApp) {
  const todos = c.doctores(p.id), l = soloWhatsApp ? todos.filter((x) => paraWhatsApp(x.numero)) : todos;
  if (!todos.length) return void sinNumero();
  if (!l.length) { marco.avisar('Ese número es fijo y no tiene WhatsApp', { boton: 'Llamar', hacer: () => marcar(todos[0].numero) }); return undefined; }
  if (l.length === 1) return l[0];
  const id = await marco.elegir(titulo, l.map((x) => [x.id, iconoDe(x), x.nombre, [x.que, bonito(x.numero)].filter(Boolean).join(', ')]));
  return l.find((x) => x.id === id);
}

/** WhatsApp con el mensaje armado: quién es, qué pasa, alergias y qué toma. Se revisa allá antes de enviar. */
export function escribirA(contacto, p, que) {
  const cita = c.citas(p.id)[0];
  const t = mensaje({ contacto, quien: c.quien(p), que, alergias: p.alergias, toma: c.activas(p.id).map(c.comoToma), control: cita && fechaClara(cita.volver) });
  if (!puente.abrirEnlace(enlaceWhatsApp(contacto.numero, t))) marco.avisar('No se pudo abrir WhatsApp');
}

export { h, ic, a, c, base, marco, puente, conArticulo };
