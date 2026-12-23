/** Recetas: la foto, los datos que se copian, la alergia que se recuerda y las tomas. */
import { HORA, MINUTO, aFecha, aInstante, diaSemana, fechaCorta, fechaLarga, hora, hace } from '../../nucleo/js/fechas.js';
import { recetaActiva, tomasEntre, totalTomas, ultimaToma } from '../../nucleo/js/tomas.js';
import { aMilesimas, contar, decimal } from '../../nucleo/js/numeros.js';
import { cabecera, campo, fichas, marcar as falla, texto, vacio } from '../../nucleo/js/marco.js';
import { ErrorDeDatos } from '../../nucleo/js/base.js';
import { escanear } from '../../nucleo/js/camara.js';
import { abrirPapel, papelesNuevos, tira } from '../../nucleo/js/pantallas/papeles.js';
import { a, actual, base, c, con, conArticulo, fechaClara, h, ic, marco, mayuscula, puente, sigue } from '../comun.js';
import { cada } from '../consultas.js';
import { cuenta } from '../reglas/botiquin.js';
import { archivos, guardar } from '../datos.js';

const fotos = papelesNuevos(archivos);
const quienReceto = (r) => r.quien || (r.contacto && base.uno('contactos', r.contacto)?.nombre) || '';
const plano = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/**
 * Antes de guardar o tomar una medicina, recuerda la alergia. Si el nombre coincide, lo dice más fuerte. La app no sabe
 * qué trae cada medicina: confirmar sigue siendo de la persona.
 */
export async function recordarAlergia(p, nombres) {
  if (!p.alergias) return true;
  const palabras = plano(p.alergias).split(/[^a-z]+/).filter((x) => x.length > 4), igual = palabras.find((x) => plano(nombres.join(' ')).includes(x.replace(/s$/, '')));
  return marco.confirmar({ titulo: `${igual ? 'Cuidado: ' : ''}${p.nombre} tiene alergia a: ${p.alergias}`, texto: igual ? `Y aquí dice «${nombres.join(', ')}». Que no la tome sin hablar antes con su médico.` : `Confirma en la caja, o con el farmacéutico, que «${nombres[0]}» no la tenga.`, si: igual ? 'Guardar de todos modos' : 'Ya lo confirmé', peligro: !!igual });
}

export const pantallasMedicinas = {
  recetas: {
    sinBarra: true,
    pinta() {
      const p = actual(), l = c.recetas(p.id), act = l.filter((r) => recetaActiva(r, c.ahora())), viejas = l.filter((r) => !act.includes(r));
      const uno = (r) => { const fin = ultimaToma(r); return h`<button class="fil" data-a="${a('receta', { id: r.id })}"><span class="ico ${act.includes(r) && 'az'}">${ic('pill', 26)}</span><span class="d"><b>${r.nombre}, ${r.cantidad}</b><small>${mayuscula(cada(r))}${r.suspendida ? `. Suspendida el ${fechaCorta(aFecha(r.suspendida))}` : fin ? `. ${act.includes(r) ? 'Hasta el' : 'Terminó el'} ${fechaCorta(aFecha(fin))}` : '. Sin fecha final'}</small></span>${sigue()}</button>`; };
      return h`${cabecera('Medicinas', { derecha: h`<button class="bt c m" data-a="${a('recetaForma')}">${ic('plus:b', 18)}Receta</button>` })}<div class="px">${l.length ? act.map(uno) : vacio('pill', 'Ninguna receta', 'Le tomas una foto, copias cinco datos y la app cuenta las tomas y suena a la hora.')}${viejas.length > 0 && h`<h2 class="hs">Anteriores</h2>${viejas.map(uno)}`}</div>`;
    },
  },

  receta: {
    sinBarra: true,
    pinta({ id }) {
      const r = base.uno('recetas', id);
      if (!r) return h`${cabecera('Receta')}${vacio('pill', 'Ya no está', 'La borraste, o está en la papelera.')}`;
      const activa = recetaActiva(r, c.ahora()), resp = c.respuestas(r), { van, de } = c.van(r), t = c.ahora(), q = c.quedan(r), fin = ultimaToma(r), v = r.visita && base.uno('visitas', r.visita);
      const toca = c.tomasDeHoy(r.persona).find((x) => x.receta.id === id && !x.toma), sig = tomasEntre(r, t, t + 40 * 864e5).find((x) => !resp.has(x.n)), f = (k, x) => h`<div class="fil baja"><span class="d">${k}</span><b>${x}</b></div>`;
      return h`${cabecera(r.nombre, { derecha: h`<button class="redondo" data-a="${a('recetaForma', { id })}" aria-label="Editar">${ic('pencil-simple', 24)}</button>` })}<div class="px"><p class="gris">${quienReceto(r) ? `La indicó ${conArticulo(quienReceto(r))}` : 'Sin decir quién la indicó'}${r.recetada ? ` el ${fechaClara(r.recetada)}` : ''}</p>
        <div class="enorme grande-texto">${r.cantidad}</div>
        ${f(mayuscula(cada(r)), de ? (de === 1 ? 'Una sola toma' : `Van ${van} de ${de}`) : contar(van, 'tomada', 'tomadas'))}${r.para && f('Para', r.para)}${r.indicacion && f('Cómo', r.indicacion)}
        ${!activa ? f(r.suspendida ? 'Suspendida' : 'Terminó', fechaLarga(aFecha(r.suspendida ?? fin))) : fin ? f('La última', `${diaSemana(aFecha(fin))} ${fechaCorta(aFecha(fin))}, ${hora(fin)}`) : ''}
        ${q && f('En la caja', q.cuantos < r.porToma ? 'Se acabó' : `Quedan ${cuenta(q.cuantos)}${q.alcanza ? ', alcanzan' : `: hasta el ${diaSemana(q.hasta)} ${fechaCorta(q.hasta)}`}`)}
        ${activa && toca && toca.cuando <= t + HORA ? h`<button class="bt f alto" data-a="tomada|${id}|${toca.n}">${ic('check:b', 23)}Tomada, la de las ${hora(toca.cuando)}</button>` : activa && sig ? h`<p class="gris sigue">La próxima, ${hace(aFecha(sig.cuando), c.hoy())} a las ${hora(sig.cuando)}.</p>` : ''}
        ${v && h`<button class="fil" data-a="${a('visita', { id: v.id })}"><span class="ico">${ic('stethoscope', 25)}</span><span class="d"><b>${v.motivo}</b><small>La visita del ${fechaClara(v.fecha)}</small></span>${sigue()}</button>`}
        ${r.archivos?.length > 0 && h`<h2 class="hs">La receta en papel</h2>${tira(r.archivos, `verReceta|${id}`, archivos)}`}
        ${activa && h`<div class="par arriba"><button class="bt b" data-a="alarmaReceta|${id}">${ic(r.sinAlarma ? 'bell-slash' : 'bell-ringing', 21)}${r.sinAlarma ? 'Sin alarma' : 'Con alarma'}</button><button class="bt b" data-a="suspender|${id}">${ic('hand-palm', 21)}Suspender</button></div>`}
        ${loQueTomo(r, resp)}
        <button class="enlace rojo" data-a="borrarReceta|${id}">${ic('trash', 20)}Borrar la receta</button></div>`;
    },
  },

  recetaForma: {
    sinBarra: true,
    pinta({ id, visita }) {
      const r = id ? base.uno('recetas', id) : {}, p = actual(), docs = c.doctores(p.id), v = visita && base.uno('visitas', visita), hayTomas = id && c.respuestas(r).size > 0, cajas = c.articulos('medicinas');
      const ini = r.inicio ?? Math.ceil((c.ahora() + 5 * MINUTO) / HORA) * HORA, horas = r.cadaHoras ?? 8, dias = r.dias ?? (id ? 'siempre' : 7), una = r.dias && totalTomas(r) === 1;
      return h`${cabecera(id ? 'Editar receta' : `Receta de ${p.nombre}`)}<form data-f="receta">${fotos.vista()}
        <button type="button" class="bt b f" data-a="fotoReceta">${ic('scan:b', 21)}${id || fotos.hay ? 'Agregar otra hoja' : 'Foto de la receta'}</button>
        ${p.alergias && h`<div class="nota am">${ic('warning', 27)}<div><b>${p.nombre} tiene alergia a: ${p.alergias}</b>Confirma que esta medicina no la tenga.</div></div>`}
        ${campo('nombre', '¿Qué medicina es?', texto('nombre', r.nombre, { maximo: 60, pista: 'Como dice la receta' }))}
        ${campo('cantidad', '¿Cuánto cada vez?', texto('cantidad', r.cantidad, { maximo: 40, pista: '1 cápsula' }), { ayuda: 'Esto sí se lee con el teléfono bloqueado. El nombre de la medicina, no.' })}
        ${campo('cada', '¿Cada cuánto?', fichas('cada', [[6, '6 horas'], [8, '8 horas'], [12, '12 horas'], [24, 'Cada día'], ['otro', 'Otro']], [6, 8, 12, 24].includes(horas) ? horas : 'otro'))}
        ${campo('cadaOtro', 'Cada', texto('cadaOtro', [6, 8, 12, 24].includes(horas) ? '' : String(horas), { modo: 'numeric', unidad: 'horas', maximo: 4 }), { si: 'cada=otro' })}
        ${campo('dias', '¿Cuántos días?', fichas('dias', [['1', 'Una vez'], [3, '3'], [5, '5'], [7, '7'], [10, '10'], ['otro', 'Otro'], ['siempre', 'Siempre']], una ? '1' : dias === 'siempre' || [3, 5, 7, 10].includes(dias) ? dias : 'otro'))}
        ${campo('diasOtro', 'Días', texto('diasOtro', [3, 5, 7, 10, 'siempre'].includes(dias) || una ? '' : String(dias), { modo: 'numeric', unidad: 'días', maximo: 3 }), { si: 'dias=otro' })}
        ${hayTomas ? h`<p class="ayuda campo">Ya hay tomas anotadas, así que la primera no se mueve: fue el ${fechaCorta(aFecha(ini))} a las ${hora(ini)}. Para cambiar de hora, suspende esta y crea otra.</p>` : h`<div class="dos">${campo('dia', 'Primera toma', texto('dia', aFecha(ini), { tipo: 'date' }))}${campo('hora', 'Hora', texto('hora', hora(ini).padStart(5, '0'), { tipo: 'time' }))}</div>`}
        <div class="nota cl" id="cuentas" hidden>${ic('calculator', 27)}<div></div></div>
        ${campo('para', '¿Para qué es?', texto('para', r.para, { maximo: 60, pista: 'la presión' }), { opcional: true })}${campo('indicacion', 'Cómo tomarla', texto('indicacion', r.indicacion, { maximo: 200, pista: 'Con comida' }), { opcional: true })}
        ${campo('contacto', '¿Quién la indicó?', docs.length ? fichas('contacto', [...docs.map((x) => [x.id, x.nombre]), ['', 'Otro']], r.contacto ?? v?.contacto ?? (id ? '' : docs[0].id)) : '')}${campo('quien', docs.length ? 'Nombre' : 'Nombre del doctor', texto('quien', r.quien ?? (v && !v.contacto ? v.quien : ''), { maximo: 60, pista: 'Dr. Paz' }), { opcional: true, si: docs.length ? 'contacto=' : '' })}
        ${campo('recetada', 'Fecha de la receta', texto('recetada', r.recetada ?? v?.fecha ?? c.hoy(), { tipo: 'date' }))}
        ${cajas.length > 0 && h`${campo('articulo', '¿De qué caja sale?', fichas('articulo', [['', 'No contarlas'], ...cajas.map((x) => [x.id, x.nombre])], r.articulo ?? ''), { opcional: true, ayuda: 'Para saber cuántas quedan y qué día se acaban.' })}<div data-si="articulo=${cajas.map((x) => x.id).join('|')}">${campo('porToma', '¿Cuántas salen cada vez?', texto('porToma', r.porToma ? decimal(r.porToma / 100, 2) : '1', { modo: 'decimal', maximo: 5 }), { ayuda: 'Media se escribe 0,5.' })}</div>`}
        <button class="bt f" type="submit">Guardar${id ? '' : ' y poner alarmas'}</button></form>`;
    },
    /** Mientras se llena, dice cuántas tomas son y cuándo es la última. */
    lista(m) {
      const f = m.querySelector('form'), nota = m.querySelector('#cuentas');
      const ver = () => { const x = horario(new FormData(f)); nota.hidden = !x || !f.elements.dia; if (nota.hidden) return; const n = totalTomas(x), fin = ultimaToma(x); nota.lastElementChild.innerHTML = (n === 1 ? h`<b>Es una sola toma.</b> El ${diaSemana(aFecha(x.inicio))} ${Number(aFecha(x.inicio).slice(8))} a las ${hora(x.inicio)}.` : n ? h`<b>Son ${n} tomas.</b> La última, el ${diaSemana(aFecha(fin))} ${Number(aFecha(fin).slice(8))} a las ${hora(fin)}.` : h`<b>Sin fecha final.</b> Suena hasta que la suspendas.`).html; };
      f.addEventListener('input', ver); f.addEventListener('change', ver); ver();
    },
  },
};

/** El horario que está escrito en el formulario, o null si todavía le falta algo. */
function horario(f) {
  let horas = f.get('cada') === 'otro' ? Number(f.get('cadaOtro')) : Number(f.get('cada')), dias = f.get('dias') === 'siempre' ? undefined : f.get('dias') === 'otro' ? Number(f.get('diasOtro')) : Number(f.get('dias'));
  if (!Number.isInteger(horas) || horas < 1 || horas > 1440 || (dias !== undefined && (!Number.isInteger(dias) || dias < 1 || dias > 365))) return null;
  if (f.get('dias') === '1') { dias = Math.max(1, Math.ceil(horas / 24)); horas = 24 * dias; }
  const x = { cadaHoras: horas, dias };
  if (f.get('dia')) { const [hh, mm] = (f.get('hora') || '0:0').split(':').map(Number); x.inicio = aInstante(f.get('dia'), hh, mm); }
  return x;
}

function loQueTomo(r, resp) {
  const viejas = tomasEntre(r, r.creado, c.ahora() - 6 * HORA).filter((x) => !resp.has(x.n)).slice(-12).map((x) => ({ n: x.n, x, sin: true }));
  const todo = [...[...resp.values()].map((x) => ({ n: x.n, x })), ...viejas].sort((x, y) => y.n - x.n).slice(0, 40);
  return todo.length > 0 && h`<h2 class="hs">Lo que tomó</h2>${todo.map(({ n, x, sin }) => h`<button class="fil baja" data-a="toma|${r.id}|${n}"><span class="d">${fechaCorta(aFecha(x.cuando))}, ${hora(x.cuando)}</span><span class="${sin && 'rojo'}">${sin ? 'Sin contestar' : x.estado === 'dada' ? 'Tomada' : `No: ${x.motivo.toLowerCase()}`}</span></button>`)}`;
}

export const accionesMedicinas = {
  async fotoReceta() {
    const f = document.querySelector('form'), datos = [...new FormData(f)], r = await escanear({ titulo: 'La receta' });
    if (!r) return;
    fotos.poner(r);
    marco.pintar();
    for (const [k, v] of datos) for (const e of document.querySelectorAll(`form [name="${k}"]`)) { if (e.type === 'radio') e.checked = e.value === v; else e.value = v; }
    document.querySelector('form').dispatchEvent(new Event('change', { bubbles: true }));
  },

  async receta(f, form) {
    const { d } = marco.actual(), p = actual(), mal = (m, k) => falla(form, new ErrorDeDatos(m, 'recetas', k)), x = horario(f);
    if (!con(f.get('nombre'))) return mal('Escribe el nombre', 'nombre');
    if (!con(f.get('cantidad'))) return mal('Escribe cuánto se toma cada vez', 'cantidad');
    if (!x) return f.get('cada') === 'otro' && !(Number(f.get('cadaOtro')) >= 1) ? mal('Escribe cada cuántas horas', 'cadaOtro') : mal('Escribe entre 1 y 365 días', 'diasOtro');
    const contacto = f.get('contacto') || undefined, articulo = f.get('articulo') || undefined, por = aMilesimas(f.get('porToma'));
    if (articulo && (!por || por < 10)) return mal('Escribe cuántas salen de la caja', 'porToma');
    const campos = { nombre: con(f.get('nombre')), cantidad: con(f.get('cantidad')), ...x, para: con(f.get('para')), indicacion: con(f.get('indicacion')), contacto, quien: contacto ? undefined : con(f.get('quien')), recetada: f.get('recetada') || undefined, articulo, porToma: articulo ? Math.round(por / 10) : undefined };
    const ingr = articulo ? c.ingredientes(base.uno('articulos', articulo)) : [], antes = d.id && base.uno('recetas', d.id);
    if ((!antes || antes.nombre !== campos.nombre || antes.articulo !== articulo) && !(await recordarAlergia(p, [campos.nombre, ...ingr]))) return;
    const mas = await fotos.guardar();
    const r = guardar((tx) => (d.id ? tx.cambiar('recetas', d.id, { ...campos, archivos: [...(antes.archivos ?? []), ...mas] }) : tx.insertar('recetas', { persona: p.id, visita: d.visita, ...campos, archivos: mas })));
    if (d.id) marco.volver(); else marco.ir('receta', { id: r.id }, { cambia: true });
    if (!r.sinAlarma && puente.faltantes().includes('avisos')) marco.ir('alarmas', { sigue: true });
  },
  alarmaReceta(id) { guardar((tx) => tx.cambiar('recetas', id, { sinAlarma: !tx.uno('recetas', id).sinAlarma || undefined })); marco.pintar(); },
  async suspender(id) {
    if (!(await marco.confirmar({ titulo: '¿Suspender esta medicina?', texto: 'Se apagan sus alarmas. No la cortes por tu cuenta: un antibiótico a medias puede hacer que la infección vuelva.', si: 'La suspendió el médico' }))) return;
    guardar((tx) => tx.cambiar('recetas', id, { suspendida: c.ahora(), motivo: 'La suspendió el médico' }));
    marco.pintar();
  },
  verReceta: (id, i) => abrirPapel(base.uno('recetas', id).archivos, Number(i), archivos),
  async borrarReceta(id) {
    if (!(await marco.confirmar({ titulo: '¿Borrar la receta?', texto: 'Se borran también sus tomas y sus alarmas. Queda 90 días en la papelera.', si: 'Borrar', peligro: true }))) return;
    guardar((tx) => tx.borrar('recetas', id)); marco.volver();
  },
};
