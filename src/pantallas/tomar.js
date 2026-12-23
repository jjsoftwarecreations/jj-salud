/** «¿Ya me la tomé?»: algo del botiquín, con el tope de su etiqueta. La app no trae dosis de nada: cuenta lo que dice la caja. */
import { DIA, HORA, aFecha, aInstante, diaSemana, hora } from '../../nucleo/js/fechas.js';
import { cabecera, campo, texto, vacio } from '../../nucleo/js/marco.js';
import { a, actual, base, c, elegirDoctor, escribirA, h, ic, marco, sigue } from '../comun.js';
import { cuenta } from '../reglas/botiquin.js';
import { conEtiqueta } from '../reglas/tope.js';
import { esNino } from '../reglas/edades.js';
import { NO_CON_DENGUE } from '../contenido/malestares.js';
import { anotarSuelta, guardar, quitarSuelta } from '../datos.js';
import { recordarAlergia } from './medicinas.js';

const cuandoEs = (t) => (aFecha(t) === c.hoy() ? `a las ${hora(t)}` : aFecha(t) === aFecha(c.ahora() + DIA) ? `mañana a las ${hora(t)}` : `el ${diaSemana(aFecha(t))} a las ${hora(t)}`);
/** «2:00» si es en las próximas 12 horas; si no, con el día. */
const corta = (t) => (t - c.ahora() < 12 * HORA ? `a las ${hora(t)}` : cuandoEs(t));
const etiqueta = (x) => `cada ${x.horas} horas, máximo ${cuenta(x.maximo)} al día`;

/** Las últimas 24 horas, con cada toma como una cápsula. */
function dia(van) {
  const t = c.ahora(), X = (x) => 16 + (312 * (x - (t - DIA))) / DIA; let fin = -99;
  return h`<svg class="dia-tope" viewBox="0 0 344 96" role="img" aria-label="Tomas de las últimas 24 horas: ${van.map((x) => hora(x.cuando)).join(', ') || 'ninguna'}"><path d="M16 74H328" stroke="#000" stroke-width="2.5"/>${van.map((x) => { const px = X(x.cuando), pon = px - fin > 38; if (pon) fin = px; return h`<g transform="translate(${px.toFixed(1)} 0)"><path d="M-9 42V31A9 9 0 0 1 9 31V42Z" fill="#1450E0"/><rect x="-9" y="22" width="18" height="40" rx="9" fill="none" stroke="#1450E0" stroke-width="2.5"/>${pon && h`<text x="0" y="14" text-anchor="middle" font-size="14.5" font-weight="700">${hora(x.cuando)}</text>`}</g>`; })}<text x="16" y="92" font-size="13.5">ayer, ${hora(t)}</text><text x="328" y="92" font-size="13.5" text-anchor="end">ahora</text></svg>`;
}

export const pantallasTomar = {
  /** Qué hay en el botiquín para tomar. */
  elegirMedicina: {
    sinBarra: true,
    pinta() {
      const p = actual(), l = c.articulos('medicinas').filter((x) => x.hay && x.cuantos !== 0);
      return h`${cabecera('¿Qué se tomó?')}<div class="px">${l.length ? l.map((x) => { const e = c.estadoDe(x), t = conEtiqueta(x) && !esNino(c.etapa(p)) && c.tope(p.id, x); return h`<button class="fil" data-a="${a('tomar', { id: x.id })}"><span class="ico">${ic('pill', 25)}</span><span class="d"><b>${x.nombre}</b><small class="${(e === 'vencido' || (t && !t.puede)) && 'rojo'}">${e === 'vencido' ? 'Venció: no la use' : t && !t.puede ? (t.nunca ? 'Revisa la etiqueta' : `Espera: ${corta(t.cuando)}`) : t ? `Van ${t.van.length} en 24 horas` : x.presentacion || 'Sin etiqueta copiada'}</small></span>${sigue()}</button>`; }) : vacio('pill', 'No hay medicinas en el botiquín', 'Agrégalas una vez, con lo que dice la caja, y la app cuenta por ti.')}
        <button class="bt b f" data-a="${a('articuloForma', { lista: 'medicinas' })}">${ic('plus:b', 20)}Agregar una caja</button></div>`;
    },
  },

  tomar: {
    sinBarra: true,
    pinta(d) {
      const x = base.uno('articulos', d.id), p = actual(), nino = esNino(c.etapa(p)), u = (d.unidades ??= 100);
      if (!x || x.retirado) return h`${cabecera('Botiquín')}${vacio('pill', 'Ya no está', 'La quitaste del botiquín.')}`;
      const ingr = c.ingredientes(x), arriba = h`${cabecera(x.nombre, { derecha: h`<button class="redondo" data-a="${a('articuloForma', { id: x.id })}" aria-label="Editar">${ic('pencil-simple', 24)}</button>` })}`;
      if (nino) return h`${arriba}<div class="px"><div class="nota cl">${ic('baby', 30)}<div><b>Con niños, la app no calcula</b>La dosis de un niño depende de su peso y del producto exacto. Guarda la que recetó el pediatra, con su alarma.</div></div><button class="bt f" data-a="${a('recetaForma')}">Copiar la receta del pediatra</button><button class="bt b f" data-a="consultar|${x.id}">${ic('whatsapp-logo', 22)}Preguntarle</button></div>`;
      if (c.estadoDe(x) === 'vencido') return h`${arriba}<div class="px"><div class="espera-tope"><h2>Venció</h2><p>No la uses. Devuélvela en una farmacia y compra otra.</p></div><button class="bt f" data-a="${a('articulo', { id: x.id })}">Ver en el botiquín</button></div>`;
      if (!conEtiqueta(x)) return h`${arriba}<div class="px"><div class="nota am">${ic('warning', 27)}<div><b>Falta lo que dice la caja</b>Cada cuántas horas se puede tomar, y cuántas al día como máximo. Sin eso la app no puede contar.</div></div><button class="bt f" data-a="${a('articuloForma', { id: x.id })}">Copiar la etiqueta</button></div>`;
      const t = c.tope(p.id, x, u), choque = c.choque(p.id, x), otras = [...new Set(t.van.filter((y) => y.articulo !== x.id).map((y) => base.uno('articulos', y.articulo)?.nombre).filter(Boolean))], abierto = c.abiertos(p.id)[0], dengue = abierto?.que === 'fiebre' && NO_CON_DENGUE.test([x.nombre, ...ingr].join(' '));
      const porque = t.nunca ? `La etiqueta permite ${cuenta(x.maximo)} al día, y estás poniendo ${cuenta(u)}.` : [`${t.van.length === 1 ? 'Ya va una' : `Ya van ${t.van.length}`} en 24 horas`, t.ultima && `la última fue ${cuandoEs(t.ultima.cuando)}`].filter(Boolean).join(', y ') + '.';
      return h`${arriba}<div class="px"><p class="gris">Etiqueta: ${etiqueta(x)}${ingr.length ? `. ${ingr.join(' y ')}` : ''}</p>
        ${dengue && h`<div class="nota alerta">${ic('warning', 27)}<div><b>Con fiebre, esta no</b>Si fuera dengue puede causar sangrado. Primero que lo descarte un médico.</div></div>`}
        ${t.puede ? h`<div class="puede-tope"><h2>Puede tomar${u === 100 ? '' : ` ${cuenta(u)}`}</h2><p>${t.van.length ? porque : 'No ha tomado ninguna en 24 horas.'}${t.van.length ? ' Con esta no pasa del máximo.' : ''}</p></div>` : h`<div class="espera-tope"><h2>${t.nunca ? 'Es demasiado' : `Espera ${t.cuando - c.ahora() < 12 * HORA ? `a las ${hora(t.cuando)}` : cuandoEs(t.cuando)}`}</h2><p>${porque}</p></div>`}
        ${otras.length > 0 && h`<p class="intro arriba-poco">También cuenta ${otras.join(' y ')}: tiene lo mismo adentro.</p>`}
        ${choque && h`<div class="nota am">${ic('clock', 27)}<div><b>A las ${hora(choque.cuando)} le toca ${choque.receta.nombre}</b>Trae lo mismo, y no habrían pasado las ${x.horas} horas.</div></div>`}
        <h2 class="hs">Últimas 24 horas</h2>${dia(t.van)}
        <div class="cuantas"><button class="bt c b" data-a="cuantas|-50" aria-label="Menos">${ic('minus:b', 20)}</button><b>${cuenta(u)} ${x.unidad ? (u === 100 || u === 50 ? x.unidad.replace(/s$/, '') : x.unidad) : ''}</b><button class="bt c b" data-a="cuantas|50" aria-label="Más">${ic('plus:b', 20)}</button></div>
        ${t.puede ? h`<button class="bt f alto" data-a="anotarSuelta|${x.id}">${ic('check:b', 23)}Me la tomé ahora</button>` : h`<div class="par arriba">${!t.nunca && h`<button class="bt" data-a="avisarTope|${x.id}|${t.cuando}">Avisar ${t.cuando - c.ahora() < 12 * HORA ? `a las ${hora(t.cuando)}` : 'cuando pueda'}</button>`}<button class="bt b" data-a="consultar|${x.id}">Al médico</button></div><button class="enlace" data-a="yaLaTome|${x.id}">Ya me la tomé: anotarla igual</button>`}
        <p class="gris chico">El límite es el de la etiqueta, o el que te dio tu médico. Si estás embarazada, das de lactar o tomas otra medicina, pregunta antes.</p>
        ${loAnotado(p, x)}</div>`;
    },
  },
};

function loAnotado(p, x) {
  const l = base.todos('sueltas', (s) => s.persona === p.id && s.articulo === x.id).sort((m, n) => n.cuando - m.cuando).slice(0, 12);
  return l.length > 0 && h`<h2 class="hs">Anotadas</h2>${l.map((s) => h`<button class="fil baja" data-a="suelta|${s.id}"><span class="d">${aFecha(s.cuando) === c.hoy() ? 'Hoy' : `${diaSemana(aFecha(s.cuando))} ${Number(aFecha(s.cuando).slice(8))}`}, ${hora(s.cuando)}</span><b>${cuenta(s.unidades)}</b></button>`)}`;
}

const anotar = (id, cuando) => { const { d } = marco.actual(), p = actual(); return guardar((tx) => anotarSuelta(tx, { persona: p.id, articulo: id, cuando, unidades: d.unidades ?? 100 })); };

export const accionesTomar = {
  cuantas(n) { const { d } = marco.actual(), v = (d.unidades ?? 100) + Number(n); if (v >= 50 && v <= 1000) marco.cambiar({ unidades: v }); },
  async anotarSuelta(id) {
    const x = base.uno('articulos', id), p = actual();
    if (!base.todos('sueltas', (s) => s.persona === p.id && s.articulo === id).length && !(await recordarAlergia(p, [x.nombre, ...c.ingredientes(x)]))) return;
    const s = anotar(id, c.ahora());
    marco.pintar();
    marco.avisar(`${x.nombre}: anotada a las ${hora(s.cuando)}`, { boton: 'Deshacer', hacer: () => { if (!base) return; guardar((tx) => quitarSuelta(tx, s.id)); marco.pintar(); } });
  },
  /** Lo que ya pasó se anota, aunque pase del tope: esconderlo haría que la cuenta de después salga mal. */
  async yaLaTome(id) {
    const x = base.uno('articulos', id), i = await marco.elegir('¿Cuándo fue?', [['0', 'clock', 'Ahora'], ['30', 'clock-counter-clockwise', 'Hace media hora'], ['60', 'clock-counter-clockwise', 'Hace una hora'], ['120', 'clock-counter-clockwise', 'Hace dos horas']]);
    if (i === null) return;
    anotar(id, c.ahora() - Number(i) * 60_000);
    marco.pintar();
    const t = c.tope(actual().id, x), pasa = t.van.reduce((s, y) => s + y.unidades / (base.uno('articulos', y.articulo)?.maximo ?? x.maximo), 0) > 1.0001;
    if (pasa) marco.hoja(() => h`<h2>Pasó del máximo del día</h2><p class="grande">Llama ahora a su médico o a toxicología, aunque se sienta bien. Ten la caja a la mano.</p><button class="bt r f" data-a="llamarToxico">${ic('phone', 22)}1800 836366</button><button class="bt b f" data-a="consultar|${id}">${ic('whatsapp-logo', 22)}A su médico</button><button class="bt b f" data-a="cerrarHoja">Ya lo hice</button>`);
  },
  avisarTope(id, cuando) {
    const p = actual();
    guardar((tx) => { for (const x of tx.todos('avisos', (y) => y.persona === p.id && y.articulo === id)) tx.quitar('avisos', x.id); tx.insertar('avisos', { persona: p.id, articulo: id, cuando: Number(cuando) }); });
    marco.avisar(`Listo: te aviso ${cuandoEs(Number(cuando))}`);
  },
  async consultar(id) {
    const x = base.uno('articulos', id), p = actual(), doc = await elegirDoctor(p, '¿A quién le escribes?', true);
    if (!doc) return;
    const van = esNino(c.etapa(p)) ? [] : c.tomado(p.id).filter((y) => y.articulo === id && c.ahora() - y.cuando < DIA);
    escribirA(doc, p, van.length ? `ha tomado ${x.nombre} ${van.length === 1 ? 'una vez' : `${van.length} veces`} en 24 horas (${van.map((y) => hora(y.cuando)).join(', ')}) y sigue con molestias` : `quisiera saber si puede tomar ${x.nombre}`);
  },
  async suelta(id) {
    const s = base.uno('sueltas', id), q = await marco.elegir(`Anotada a las ${hora(s.cuando)}`, [['hora', 'clock', 'Corregir la hora'], ['quitar', 'trash', 'Quitarla']]);
    if (q === 'quitar') { guardar((tx) => quitarSuelta(tx, id)); marco.pintar(); }
    if (q === 'hora') marco.ir('horaSuelta', { id });
  },
  horaSuelta(f) {
    const { id } = marco.actual().d, s = base.uno('sueltas', id), [hh, mm] = String(f.get('hora')).split(':').map(Number); let cuando = aInstante(aFecha(s.cuando), hh, mm);
    if (cuando > c.ahora()) cuando -= DIA;
    guardar((tx) => tx.cambiar('sueltas', id, { cuando }));
    marco.volver();
  },
};
pantallasTomar.horaSuelta = { sinBarra: true, pinta: (d) => h`${cabecera('¿A qué hora?')}<form data-f="horaSuelta">${campo('hora', 'La tomó a las', texto('hora', hora(base.uno('sueltas', d.id).cuando).padStart(5, '0'), { tipo: 'time' }))}<button class="bt f" type="submit">Guardar</button></form>` };
