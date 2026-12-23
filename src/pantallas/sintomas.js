/** Un malestar leve: primero se descarta lo grave, después las medidas de casa, y a las dos horas pregunta cómo sigue. */
import { HORA, aFecha, aInstante, fechaCorta, hora } from '../../nucleo/js/fechas.js';
import { cabecera, campo, fichas, parrafo, vacio } from '../../nucleo/js/marco.js';
import { pasar } from '../../nucleo/js/estados.js';
import { a, actual, base, c, con, elegirDoctor, escribirA, fechaClara, fuentes, h, ic, marcar, marco, sigue } from '../comun.js';
import { MALESTARES, NO_CON_DENGUE, SUERO, malestar } from '../contenido/malestares.js';
import { situacion } from '../contenido/guias/indice.js';
import { conEtiqueta } from '../reglas/tope.js';
import { consultaAntes, esNino } from '../reglas/edades.js';
import { cuenta } from '../reglas/botiquin.js';
import { decirMedida } from '../reglas/medidas.js';
import { guardar } from '../datos.js';

const ORDINAL = ['', 'primero', 'segundo', 'tercero', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo', 'noveno', 'décimo'];

/** Los analgésicos que hay en casa, con lo que ya tomó hoy. */
function analgesicos(p, x) {
  if (esNino(c.etapa(p))) return h`<div class="fil"><span class="ico az">${ic('pill', 26)}</span><span class="d"><b>Para el dolor o la fiebre</b><small>En un niño, solo lo que recetó su pediatra.</small></span></div>`;
  const l = c.articulos('medicinas').filter((m) => m.para === 'dolor' && !['falta', 'vencido'].includes(c.estadoDe(m)));
  if (!l.length) return h`<button class="fil" data-a="${a('articuloForma', { lista: 'medicinas' })}"><span class="ico az">${ic('pill', 26)}</span><span class="d"><b>Un analgésico que ya le haya servido</b><small>Según su etiqueta. No hay ninguno anotado en el botiquín</small></span>${sigue()}</button>`;
  return l.map((m) => {
    const no = x.dengue && NO_CON_DENGUE.test([m.nombre, ...c.ingredientes(m)].join(' ')), t = conEtiqueta(m) && c.tope(p.id, m);
    return h`<button class="fil" data-a="${no ? 'noConDengue' : a('tomar', { id: m.id })}"><span class="ico ${no ? 'ro' : 'az'}">${ic(no ? 'prohibit' : 'pill', 26)}</span><span class="d"><b>${m.nombre}</b><small class="${(no || (t && !t.puede)) && 'rojo'}">${no ? 'Con fiebre no, hasta descartar dengue' : !t ? 'Según su etiqueta. Cópiala para que la app cuente' : !t.puede ? `Espera a las ${hora(t.cuando)}` : t.van.length ? `Según su etiqueta. Van ${t.van.length} en 24 horas` : 'Según su etiqueta. Hoy no ha tomado ninguna'}</small></span>${sigue()}</button>`;
  });
}

const cuchara = (llena, color) => h`<svg width="38" height="101" viewBox="0 0 46 122" aria-hidden="true"><path d="M23 44V114" stroke="#000" stroke-width="7" stroke-linecap="round"/><ellipse cx="23" cy="25" rx="18.500" ry="21.500" fill="#fff" stroke="#000" stroke-width="3.500"/>${llena ? h`<ellipse cx="23" cy="25" rx="16" ry="19" fill="${color}"/>` : h`<path d="M7 25A16 19 0 0 0 39 25Z" fill="${color}"/>`}</svg>`;

export const pantallasSintomas = {
  sintomas: {
    pinta() {
      const p = actual();
      if (!p) return h`${cabecera('Síntomas', { atras: false })}${vacio('thermometer', 'Todavía no hay nadie', 'Agrega a la primera persona desde Hoy.')}`;
      const abiertos = c.abiertos(p.id);
      return h`${cabecera(`¿Qué siente ${p.nombre}?`, { atras: false })}<div class="px">
        ${abiertos.map((m) => h`<button class="nota cl boton-nota" data-a="${a('mejoro', { id: m.id })}">${ic(malestar(m.que).icono, 28)}<div><b>${malestar(m.que).titulo}, desde las ${hora(m.creado)}</b>Toca para anotar cómo sigue.</div></button>`)}
        ${MALESTARES.map((x) => { const n = c.veces(p.id, x.id); return h`<button class="fil" data-a="${a('malestar', { que: x.id })}"><span class="ico az">${ic(x.icono, 26)}</span><span class="d"><b>${x.titulo}</b>${n > 0 && h`<small>${n === 1 ? 'Una vez' : `${n} veces`} en los últimos 30 días</small>`}</span>${sigue()}</button>`; })}
        <p class="gris chico">Son cosas leves. Si algo te preocupa, no esperes a que la lista lo diga: llama.</p></div>`;
    },
  },

  /** Las señales van antes de cualquier consejo. Con marcar una, cambia a emergencias. */
  malestar: {
    pinta(d) {
      const x = malestar(d.que);
      return h`${cabecera(x.titulo)}<div class="px marcas-em"><p class="intro">Primero, ¿${actual().nombre} tiene algo de esto?</p>${x.senales.map(([t], i) => h`<button class="fil" data-a="senal|${i}"><span class="d">${t}</span><span class="cuadro"></span></button>`)}
        <div class="par arriba"><button class="bt r" data-a="senal|0|alguna">Sí, alguna</button><button class="bt" data-a="ningunaSenal">Ninguna</button></div>${fuentes(x.fuentes)}</div>`;
    },
  },
  /** Una señal grave: aquí no hay ningún consejo de casa. */
  grave: {
    clase: 'guia', color: () => '#D0021B',
    pinta(d) {
      const x = malestar(d.que), g = d.guia && situacion(d.guia);
      return h`<div class="salida rojo"><header class="cab"><button class="redondo" data-a="volver" aria-label="Atrás">${ic('arrow-left:b', 25)}</button><span class="donde">${x.titulo}</span></header><div class="px"><h1>Ve a emergencias</h1><p class="grande">${d.senal ? `${d.senal}: no es para esperar en casa.` : 'Con una señal de estas no se espera en casa.'}</p><p class="ayuda-em">Que alguien la lleve. Si no hay cómo, o empeora, llama al 911.</p>
        <button class="bt b f" data-a="llamar911">${ic('phone', 22)}Llamar al 911</button>${g && h`<button class="bt b f" data-a="${a(g.edades ? 'edad' : 'guia', { s: g.id })}">${ic(g.icono, 23)}Qué hacer mientras tanto</button>`}<button class="bt b f" data-a="avisarMalestar|${x.id}">${ic('whatsapp-logo', 22)}Avisar a su doctor</button>${fuentes(x.fuentes)}</div></div>`;
    },
  },

  enCasa: {
    pinta(d) {
      const x = malestar(d.que), p = actual(), et = c.etapa(p), antes = consultaAntes(et, x);
      if (antes) return h`${cabecera(x.titulo)}<div class="px"><div class="nota am">${ic('phone', 28)}<div><b>${antes}</b>${x.antes ? 'Mientras tanto, líquidos en sorbos pequeños y seguidos. Si toma pecho, que siga.' : 'La app no da consejos para esa edad.'}</div></div>
        <button class="bt f" data-a="avisarMalestar|${x.id}">${ic('whatsapp-logo', 22)}Escribir a su doctor</button><button class="bt b f" data-a="llamarDoctor">${ic('phone', 22)}Llamar</button><button class="bt b f" data-a="empezarMalestar|${x.id}">Anotarlo en su historia</button>${fuentes(x.fuentes)}</div>`;
      return h`${cabecera('En casa, por ahora')}<div class="px">
        ${x.casa.map(([i, t, y, va]) => h`<${va ? h`button data-a="${va === 'suero' ? a('suero') : 'medir|temperatura'}"` : h`div`} class="fil"><span class="ico az">${ic(i, 26)}</span><span class="d"><b>${t}</b><small>${y}</small></span>${va && sigue()}</${va ? 'button' : 'div'}>`)}
        ${x.analgesico && analgesicos(p, x)}
        ${x.cuidado && h`<div class="nota am">${ic('warning', 27)}<div>${x.cuidado}</div></div>`}
        <h2 class="hs">Consulta si</h2><ul class="vigila">${x.medico.map((m) => h`<li>${ic('stethoscope', 24)}${m}</li>`)}</ul>
        <button class="bt f" data-a="empezarMalestar|${x.id}">${ic('clock-countdown', 22)}Pregúntame en 2 horas</button>${fuentes(x.fuentes)}</div>`;
    },
  },
  anotarMalestar: {
    pinta(d) {
      const x = malestar(d.que), hizo = [...x.casa.map(([, t]) => t), ...(x.analgesico ? ['Un analgésico'] : [])];
      return h`${cabecera(x.titulo)}<form data-f="anotarMalestar">${campo('intensidad', '¿Cuánto molesta, de 0 a 10?', h`<div class="intensidad">${Array.from({ length: 11 }, (_, i) => h`<label class="chp"><input type="radio" name="intensidad" value="${i}" ${i === 4 && 'checked'}><span>${i}</span></label>`)}</div>`)}
        ${campo('hizo', '¿Qué vas a hacer?', fichas('hizo', hizo.map((t) => [t, t]), [], { varias: true }), { opcional: true })}${campo('nota', 'Nota', parrafo('nota', '', 'Empezó después de comer'), { opcional: true })}
        <button class="bt f" type="submit">Guardar</button><p class="gris chico">En 2 horas te pregunto si mejoró.</p></form>`;
    },
  },

  mejoro: {
    pinta({ id }) {
      const m = base.uno('malestares', id);
      if (!m || m.estado === 'cerrado') return h`${cabecera('Malestar')}${vacio('check-circle', 'Ya está cerrado', 'Quedó en su historia.')}`;
      const x = malestar(m.que), p = c.persona(m.persona), n = c.veces(p.id, m.que), t = c.medida(p.id, 'temperatura');
      return h`${cabecera(x.titulo)}<div class="px"><h2 class="hh">¿Mejoró?</h2><p class="gris">${aFecha(m.creado) === c.hoy() ? `Desde las ${hora(m.creado)}` : `Desde el ${fechaClara(aFecha(m.creado))}, ${hora(m.creado)}`}${m.intensidad !== undefined ? `. Era ${m.intensidad} de 10` : ''}${m.que === 'fiebre' && t && t.cuando >= m.creado ? `. Última temperatura: ${decirMedida(t)}` : ''}</p>
        <div class="par arriba"><button class="bt" data-a="siMejoro|${id}">Sí</button><button class="bt b" data-a="noMejoro|${id}">No, o vuelve seguido</button></div>
        <button class="enlace" data-a="masTarde|${id}">Pregúntame en otras 2 horas</button>
        ${n >= 3 && h`<div class="nota cl">${ic('clipboard-text', 27)}<div><b>Es el ${ORDINAL[n] ?? `número ${n}`} en un mes</b>${alControl(p)}</div></div>`}</div>`;
    },
  },

  suero: {
    pinta() {
      const p = actual(), et = p && c.etapa(p), no = et && (esNino(et) || et === 'mayor');
      return h`${cabecera('Suero oral')}<div class="px"><div class="nota cl">${ic('package', 28)}<div><b>Lo mejor es el sobre de la farmacia</b>Disuélvelo en la cantidad de agua que dice el sobre, ni más ni menos.</div></div>
        ${no ? h`<div class="nota am">${ic('phone', 28)}<div><b>${et === 'mayor' ? 'A una persona mayor' : 'A un niño'}, primero lo ve un médico</b>Se deshidratan más rápido, y la cantidad la dice él. Mientras tanto, sorbos pequeños y seguidos.</div></div><button class="bt f" data-a="llamarDoctor">${ic('phone', 22)}Llamar a su doctor</button>`
        : h`<h2 class="hs">Si no hay sobre, en ${SUERO.agua}</h2><div class="cucharas"><div>${Array.from({ length: SUERO.azucar }, () => cuchara(true, '#1450E0'))}<p><b>${SUERO.azucar} cucharaditas</b><br>rasas de azúcar</p></div><div>${cuchara(false, '#D0021B')}<p><b class="rojo">Media</b><br>rasa de sal</p></div></div>
          <div class="no">${ic('prohibit:b', 24)}<span>No pases de media de sal. De más, hace daño.</span></div><h2 class="hs">Cómo tomarlo</h2><p>Sorbos pequeños y seguidos. Si hay vómito, menos cantidad y más veces. Prepara uno nuevo cada día.</p>`}
        <button class="bt r f" data-a="${a('malestar', { que: 'deshidratacion' })}">Señales para ir a emergencias</button>${fuentes(SUERO.fuentes)}</div>`;
    },
  },
};

const alControl = (p) => { const v = c.citas(p.id)[0]; return v ? `Coméntalo en el control del ${fechaClara(v.volver)}.` : 'Ya es algo que contarle a su doctor.'; };

/** Una señal de emergencia queda en la historia, cerrada: lo que siguió fue ir, no quedarse. */
function anotarSenal(que, senal) { guardar((tx) => tx.insertar('malestares', { persona: actual().id, que, estado: pasar('malestar', 'abierto', 'cerrado'), senal: senal ?? 'Una de las señales', cerrado: c.ahora(), mejoro: false })); }

export const accionesSintomas = {
  senal(i, cual) {
    const { d } = marco.actual(), x = malestar(d.que), [texto, guia] = cual === 'alguna' ? [undefined, undefined] : x.senales[i];
    if (d.id) guardar((tx) => tx.cambiar('malestares', d.id, { estado: 'cerrado', senal: texto ?? 'Una de las señales', cerrado: c.ahora(), mejoro: false, pregunta: undefined })); else anotarSenal(d.que, texto);
    marco.ir('grave', { que: d.que, senal: texto, guia }, { cambia: true });
  },
  ningunaSenal() {
    const { d } = marco.actual();
    if (!d.id) return marco.ir('enCasa', { que: d.que });
    // Se volvieron a revisar las señales porque no mejoró: sin ninguna, igual se consulta.
    guardar((tx) => tx.cambiar('malestares', d.id, { estado: 'cerrado', cerrado: c.ahora(), mejoro: false, pregunta: undefined }));
    marco.ir('noCede', { que: d.que }, { cambia: true });
  },
  empezarMalestar: (que) => marco.ir('anotarMalestar', { que }),
  anotarMalestar(f) {
    const { d } = marco.actual(), p = actual();
    guardar((tx) => {
      // Si ya había uno igual abierto, este lo reemplaza: una sola pregunta pendiente por malestar.
      for (const m of tx.todos('malestares', (y) => y.persona === p.id && y.que === d.que && y.estado !== 'cerrado')) tx.cambiar('malestares', m.id, { estado: 'cerrado', cerrado: c.ahora(), mejoro: false, pregunta: undefined });
      tx.insertar('malestares', { persona: p.id, que: d.que, estado: pasar('malestar', 'abierto', 'en casa'), intensidad: Number(f.get('intensidad')), hizo: f.getAll('hizo').length ? f.getAll('hizo') : undefined, nota: con(f.get('nota')), pregunta: c.ahora() + 2 * HORA });
    });
    marco.ir('hoy', {}, { limpio: true });
    marco.avisar(`A las ${hora(c.ahora() + 2 * HORA)} te pregunto cómo sigue`);
  },
  siMejoro(id) {
    const m = base.uno('malestares', id), p = c.persona(m.persona);
    guardar((tx) => tx.cambiar('malestares', id, { estado: pasar('malestar', m.estado, 'cerrado'), cerrado: c.ahora(), mejoro: true, pregunta: undefined }));
    const n = c.veces(p.id, m.que);
    marco.ir('hoy', {}, { limpio: true });
    marco.hoja(() => h`<h2>Queda anotado en su historia</h2><p class="grande">${fechaCorta(aFecha(m.creado))}, ${hora(m.creado)}. ${malestar(m.que).titulo}${m.intensidad !== undefined ? `, ${m.intensidad} de 10` : ''}.</p>${n >= 3 && h`<div class="nota am">${ic('warning', 27)}<div><b>Es el ${ORDINAL[n] ?? `número ${n}`} en un mes</b>${alControl(p)}</div></div>`}<button class="bt f" data-a="cerrarHoja">Entendido</button>`);
  },
  noMejoro(id) { const m = base.uno('malestares', id); marco.ir('malestar', { que: m.que, id }, { cambia: true }); },
  masTarde(id) { guardar((tx) => tx.cambiar('malestares', id, { pregunta: c.ahora() + 2 * HORA })); marco.volver(); marco.avisar(`Te pregunto a las ${hora(c.ahora() + 2 * HORA)}`); },
  noConDengue: () => marco.hoja(() => h`<h2>Con fiebre, esta no</h2><p class="grande">La aspirina, el ibuprofeno y sus parientes pueden causar sangrado si la fiebre es por dengue. Primero que lo descarte un médico.</p><button class="bt f" data-a="cerrarHoja">Entendido</button><button class="enlace" data-a="fuentes|cdcDengueMedicinas,opsDengue">De dónde sale esto</button>`),
  async llamarDoctor() { const p = actual(), x = await elegirDoctor(p, '¿A quién llamas?'); if (x) marcar(x.numero); },
  async avisarMalestar(que) {
    const p = actual(), x = await elegirDoctor(p, '¿A quién le escribes?', true), m = c.malestares(p.id).find((y) => y.que === que && c.ahora() - y.creado < 24 * HORA);
    if (!x) return;
    const tomado = c.tomado(p.id).filter((y) => !y.receta && c.ahora() - y.cuando < 24 * HORA), cajas = [...new Set(tomado.map((y) => y.articulo))], t = c.medida(p.id, 'temperatura');
    escribirA(x, p, [`tiene ${malestar(que).dice}${m ? ` desde ${m.creado < aInstante(c.hoy()) ? 'ayer' : `las ${hora(m.creado)}`}${m.intensidad !== undefined ? `, ${m.intensidad} de 10` : ''}` : ''}`, m?.senal && m.senal !== 'Una de las señales' && m.senal.toLowerCase(), t && c.ahora() - t.cuando < 12 * HORA && `temperatura ${decirMedida(t)} a las ${hora(t.cuando)}`, cajas.length && `en 24 horas tomó ${cajas.map((k) => `${base.uno('articulos', k)?.nombre} (${tomado.filter((y) => y.articulo === k).map((y) => `${y.unidades === 100 ? '' : `${cuenta(y.unidades)} a las `}${hora(y.cuando)}`).join(', ')})`).join(' y ')}`].filter(Boolean).join('; '));
  },
};
pantallasSintomas.noCede = {
  clase: 'guia', color: () => '#1450E0',
  pinta(d) {
    const x = malestar(d.que), p = actual(), n = c.veces(p.id, d.que);
    return h`<div class="salida fuerte"><header class="cab"><button class="redondo" data-a="volver" aria-label="Atrás">${ic('arrow-left:b', 25)}</button><span class="donde">${x.titulo}</span></header><div class="px"><h1>Llama a su médico</h1><p class="grande">No mejoró con las medidas de casa, así que ya no es para seguir esperando.</p>${n >= 3 && h`<p class="ayuda-em">Es el ${ORDINAL[n] ?? `número ${n}`} en un mes: díselo.</p>`}
      <button class="bt b f" data-a="avisarMalestar|${x.id}">${ic('whatsapp-logo', 22)}Escribirle, con el resumen</button><button class="bt b f" data-a="llamarDoctor">${ic('phone', 22)}Llamarlo</button>${fuentes(x.fuentes)}</div></div>`;
  },
};
