/** «Hoy»: qué toca, a quién y qué se acerca. */
import { aInstante, fechaCorta, hora, hoyLargo } from '../../nucleo/js/fechas.js';
import { cabecera, campo, texto, vacio } from '../../nucleo/js/marco.js';
import { a, actual, base, c, elegir, h, ic, inicial, marco, puente, sigue } from '../comun.js';
import { MOTIVOS } from '../consultas.js';
import { ajustar, enAbierto, guardar, marcarToma, quitarToma } from '../datos.js';
import { malestar } from '../contenido/malestares.js';

const circulos = (p) => h`<div class="cir">${c.personas().map((x) => h`<button class="${x.id === p?.id && 'on'}" data-a="elegir|${x.id}">${inicial(x, 70)}<span>${x.nombre}</span></button>`)}<button data-a="${a('persona', { nueva: true })}"><i class="cara g" style="width:70px;height:70px">${ic('plus:b', 26)}</i><span>Agregar</span></button></div>`;

const enCuanto = (ms) => { const m = Math.round(ms / 60_000); return m < 1 ? 'Es ahora' : m < 60 ? `En ${m} ${m === 1 ? 'minuto' : 'minutos'}` : `En ${Math.round(m / 60)} ${Math.round(m / 60) === 1 ? 'hora' : 'horas'}`; };

/** Una toma: tocar la hora la marca; tocar el nombre abre las demás opciones. */
export function capsula(x) {
  const r = x.receta, hecha = x.estado === 'dada', no = x.estado === 'omitida', ayer = x.cuando < aInstante(c.hoy()), toca = !hecha && !no && x.cuando <= c.ahora(), { van } = c.van(r);
  const cuantas = x.de > 1 ? (x.ultima ? 'Es la última' : `Van ${van} de ${x.de}`) : '';
  const detalle = hecha ? `Tomada a las ${hora(x.toma.cuando)}` : no ? `No la tomó: ${x.toma.motivo.toLowerCase()}` : [toca ? (x.estado === 'sonando' ? 'Toca la hora al tomarla' : 'Sin contestar') : enCuanto(x.cuando - c.ahora()), cuantas].filter(Boolean).join('. ');
  return h`<div class="capsula ${hecha ? 'ya' : no ? 'no' : toca ? 'tarde' : ''}"><button class="h" data-a="${hecha || no ? 'toma' : 'tomada'}|${r.id}|${x.n}" aria-label="${hecha ? 'Tomada' : 'Marcar como tomada'}: ${r.nombre}, ${hora(x.cuando)}">${hecha && ic('check:b', 20)}${no && ic('minus:b', 18)}<span>${ayer && h`<small>Ayer</small>`}${hora(x.cuando)}</span></button><button class="d" data-a="toma|${r.id}|${x.n}"><b>${r.nombre}, ${r.cantidad}</b><small>${detalle}</small></button></div>`;
}

function avisosDeAlarma() {
  const conAlarma = c.personas().some((x) => c.activas(x.id).some((r) => !r.sinAlarma)), faltan = conAlarma ? puente.faltantes() : [], tarde = JSON.parse(c.ajuste('tarde') ?? '[]');
  if (faltan.length) return h`<div class="nota alerta">${ic('bell-slash', 27)}<div><b>Las alarmas pueden no sonar</b>Le falta un permiso al teléfono.<br><button class="bt c" data-a="${a('alarmas')}">Arreglarlo</button></div></div>`;
  if (tarde.length) { const u = tarde.at(-1); return h`<div class="nota alerta">${ic('bell-slash', 27)}<div><b>${u.real ? `Una alarma sonó ${Math.round((u.real - u.cuando) / 60000)} minutos tarde` : 'Una alarma no sonó'}</b>Era la de las ${hora(u.cuando)}. Puede ser que el teléfono estuviera apagado, o que tenga dormida la app.<br><button class="bt c" data-a="${a('alarmas')}">Revisar</button> <button class="enlace" data-a="entendido">Entendido</button></div></div>`; }
  return '';
}

const DONDE = { cita: ['visita', 'calendar-check'], quedan: ['receta', 'pill'], articulo: ['articulo', 'first-aid-kit'] };

export const pantallasHoy = {
  hoy: {
    pinta() {
      const p = actual(), demo = enAbierto('demo') && h`<div class="demo"><span>Rosa y Luis son inventados.</span><button data-a="empezarDeVerdad">Empezar de verdad</button></div>`;
      const arriba = h`${demo}<div class="arriba-hoy">${circulos(p)}<button class="redondo" data-a="${a('ajustes')}" aria-label="Ajustes">${ic('gear-six:r', 27)}</button></div>`;
      if (!p) return h`${arriba}${vacio('user-circle', 'Empieza por ti', 'Agrega a la primera persona y toda la app pasa a ser suya.', h`<button class="bt m" data-a="${a('persona', { nueva: true })}">Agregar</button>`)}`;
      const tomas = c.tomasDeHoy(p.id), abiertos = c.abiertos(p.id), pronto = c.pronto(p.id), otras = c.personas().filter((x) => x.id !== p.id).map((x) => [x, c.tomasDeHoy(x.id).filter((t) => t.estado === 'sonando' || t.estado === 'sin respuesta').length]).filter(([, n]) => n);
      return h`${arriba}<div class="px">${avisosDeAlarma()}
        <h1 class="hh">Hoy, ${hoyLargo(c.hoy())}</h1>
        ${tomas.map(capsula)}
        ${!tomas.length && !abiertos.length && h`<p class="gris nada">Ninguna medicina para hoy.</p>`}
        ${abiertos.map((m) => h`<div class="fil"><button class="cuerpo" data-a="${a('mejoro', { id: m.id })}"><span class="ico az">${ic(malestar(m.que).icono, 26)}</span><span class="d"><b>¿Cómo sigue ${p.nombre}?</b><small>${malestar(m.que).titulo}, desde las ${hora(m.creado)}${m.creado < aInstante(c.hoy()) ? ` del ${fechaCorta(new Date(m.creado).toLocaleDateString('sv'))}` : ''}</small></span></button><button class="bt c" data-a="${a('mejoro', { id: m.id })}">Anotar</button></div>`)}
        ${otras.map(([x, n]) => h`<button class="fil" data-a="elegir|${x.id}">${inicial(x, 46)}<span class="d"><b>${x.nombre}</b><small>${n === 1 ? 'Tiene una toma sin marcar' : `Tiene ${n} tomas sin marcar`}</small></span>${sigue()}</button>`)}
        ${pronto.length > 0 && h`<h2 class="hs">Pronto</h2>${pronto.slice(0, 5).map((x) => h`<button class="fil" data-a="${a(DONDE[x.que][0], { id: x.id })}"><span class="h">${x.que === 'cita' ? fechaCorta(x.fecha) : ic(DONDE[x.que][1], 30)}</span><span class="d"><b>${x.titulo}</b><small class="${x.urge && 'rojo'}">${x.detalle}</small></span>${sigue()}</button>`)}`}
        <h2 class="hs">Anotar algo</h2></div>
        <div class="fila-chs">${[['pill', 'Me tomé algo', a('elegirMedicina')], ['prescription', 'Receta', a('recetaForma')], ['stethoscope', 'Visita', a('visitaForma')], ['scales', 'Peso', 'medir|peso'], ['thermometer', 'Temperatura', 'medir|temperatura']].map(([i, t, x]) => h`<button class="chp" data-a="${x}"><span>${ic(i, 19)}${t}</span></button>`)}</div>`;
    },
  },
  horaToma: { sinBarra: true, pinta: (d) => h`${cabecera('¿A qué hora?')}<form data-f="horaToma">${campo('hora', 'La tomó a las', texto('hora', d.hora, { tipo: 'time' }))}<button class="bt f" type="submit">Guardar</button></form>` },
};

const receta = (id) => base.uno('recetas', id);

export const accionesHoy = {
  elegir(id) { elegir(id); marco.actual().p === 'hoy' ? marco.pintar() : marco.ir('hoy', {}, { limpio: true }); },
  entendido() { ajustar('tarde', '[]'); marco.pintar(); },

  tomada(id, n) {
    const r = receta(id), cuando = c.ahora();
    guardar((tx) => marcarToma(tx, id, Number(n), { estado: 'dada', cuando }));
    puente.vibrar([0, 40]);
    marco.pintar();
    marco.avisar(`${r.nombre}: tomada a las ${hora(cuando)}`, { boton: 'Deshacer', hacer: () => { if (!base) return; guardar((tx) => quitarToma(tx, id, Number(n))); marco.pintar(); } });
  },

  /** Cada toma se puede corregir, y queda anotado qué decía antes. */
  async toma(id, n) {
    const r = receta(id), t = c.respuestas(r).get(Number(n)), que = await marco.elegir(r.nombre, [
      t?.estado !== 'dada' && ['dada', 'check-circle', 'Tomada ahora'], ['hora', 'clock', t?.estado === 'dada' ? 'Corregir la hora' : 'Tomada a otra hora'], t?.estado !== 'omitida' && ['no', 'x-circle', 'No la tomó'], t && ['quitar', 'arrow-counter-clockwise', 'Dejarla sin marcar'], ['receta', 'prescription', 'Ver la receta'],
    ]);
    if (que === 'dada') return accionesHoy.tomada(id, n);
    if (que === 'receta') return marco.ir('receta', { id });
    if (que === 'quitar') { guardar((tx) => quitarToma(tx, id, Number(n))); return marco.pintar(); }
    if (que === 'hora') return marco.ir('horaToma', { id, n: Number(n), hora: hora(t?.cuando ?? c.ahora()).padStart(5, '0') });
    if (que === 'no') {
      const i = await marco.elegir('¿Por qué no?', MOTIVOS.map((x, k) => [k, ['smiley-x-eyes', 'package', 'clock', 'stethoscope'][k], x]));
      if (i === null) return;
      guardar((tx) => marcarToma(tx, id, Number(n), { estado: 'omitida', cuando: c.ahora(), motivo: MOTIVOS[i] }));
      marco.pintar();
      if (Number(i) === 3) marco.ir('receta', { id });
    }
  },
  horaToma(f) {
    const { id, n } = marco.actual().d, [hh, mm] = String(f.get('hora')).split(':').map(Number);
    let cuando = aInstante(c.hoy(), hh, mm);
    if (cuando > c.ahora()) cuando -= 864e5;
    guardar((tx) => marcarToma(tx, id, n, { estado: 'dada', cuando }));
    marco.volver();
  },
};
