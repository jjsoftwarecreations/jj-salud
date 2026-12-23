/** La historia: cada visita con su receta, sus exámenes y sus fotos adentro. Se busca por cualquier palabra. */
import { fechaCorta, fechaLarga, hora } from '../../nucleo/js/fechas.js';
import { cabecera, campo, fichas, marcar as falla, parrafo, texto, vacio } from '../../nucleo/js/marco.js';
import { ErrorDeDatos } from '../../nucleo/js/base.js';
import { contar } from '../../nucleo/js/numeros.js';
import { esPdf } from '../../nucleo/js/nombres.js';
import { escanear } from '../../nucleo/js/camara.js';
import { abrirPapel, papelesNuevos, tira } from '../../nucleo/js/pantallas/papeles.js';
import { a, actual, base, c, con, dato, h, ic, marco, puente, sigue } from '../comun.js';
import { TIPOS_VISITA, buscar, tipoVisita } from '../reglas/visitas.js';
import { malestar } from '../contenido/malestares.js';
import { archivos, guardar } from '../datos.js';
import { pdfDeHojas } from '../hojas.js';

const nuevas = papelesNuevos(archivos);
const elegido = (id) => fichas('contacto', [...c.contactos(actual().id).filter((x) => x.rol !== 'farmacia' && x.rol !== 'familia').map((x) => [x.id, x.nombre]), ['', 'Otro']], id ?? '');

function resumenDe(x) {
  const v = x.fila;
  if (x.tipo === 'malestar') return [v.intensidad !== undefined && `${v.intensidad} de 10`, v.senal ? 'Tuvo una señal de emergencia' : v.mejoro ? 'Mejoró en casa' : v.estado === 'cerrado' ? 'No mejoró en casa' : 'Sigue abierto'].filter(Boolean).join('. ');
  const n = v.archivos?.length ?? 0, r = base.todos('recetas', (y) => y.visita === v.id).length;
  return [[v.donde, c.conQuien(v)].filter(Boolean).join(', '), v.dijeron?.split('\n')[0], [r && contar(r, 'receta', 'recetas'), n && contar(n, 'papel', 'papeles')].filter(Boolean).join(' y ')].filter(Boolean).map((t) => t.replace(/\.$/, '')).join('. ');
}

function hitos(l) {
  let anio = c.hoy().slice(0, 4);
  return l.map((x, i) => {
    const an = x.fecha.slice(0, 4), corte = an !== anio && h`<h2>${an}</h2>`; anio = an;
    const [dia, mes] = fechaCorta(x.fecha).split(' '), m = x.tipo === 'malestar' && malestar(x.fila.que);
    return h`${corte}<button class="hito ${i === l.length - 1 && 'fin'}" data-a="${m ? a('malestarVisto', { id: x.fila.id }) : a('visita', { id: x.fila.id })}"><span class="f"><b>${dia}</b><span>${mes}</span></span><i class="${m && 'leve'}">${ic(m ? m.icono : tipoVisita(x.fila.tipo)[2], 20)}</i><span class="d"><b>${m ? m.titulo : x.fila.motivo}</b><small>${resumenDe(x)}</small></span></button>`;
  });
}

export const pantallasHistoria = {
  historia: {
    pinta(d) {
      const p = actual();
      if (!p) return h`${cabecera('Historia', { atras: false })}${vacio('folder-open', 'Todavía no hay nadie', 'Agrega a la primera persona desde Hoy.')}`;
      const todo = c.historia(p.id), l = buscar(todo, d.q, c.paraBuscar);
      return h`${cabecera(`Historia de ${p.nombre}`, { atras: false, derecha: h`<button class="bt c m" data-a="${a('visitaForma')}">${ic('plus:b', 18)}Visita</button>` })}
        <div class="fila-chs">${[['pill', 'Medicinas', a('recetas')], ['scales', 'Medidas', a('medidas')], ['file-pdf', 'Resumen', a('resumen')], ['identification-card', 'Ficha', a('ficha')]].map(([i, t, x]) => h`<button class="chp" data-a="${x}"><span>${ic(i, 19)}${t}</span></button>`)}</div>
        ${todo.length > 3 && h`<div class="busca">${texto('q', d.q ?? '', { pista: 'Doctor, lugar, fecha o palabra', modo: 'search' })}</div>`}
        <div class="historia" id="hitos">${l.length ? hitos(l) : todo.length ? h`<p class="gris">Nada con esas palabras.</p>` : vacio('folder-open', 'Aquí va su historia', 'Dónde se atendió, con quién, qué le dijeron y qué le mandaron. Con lugar, doctor y motivo basta para empezar.')}</div>`;
    },
    /** Se busca mientras se escribe, sin redibujar el campo. */
    lista(m, d) {
      const q = m.querySelector('[name=q]'), caja = m.querySelector('#hitos');
      q?.addEventListener('input', () => { d.q = q.value; const l = buscar(c.historia(actual().id), d.q, c.paraBuscar); caja.innerHTML = l.length ? hitos(l).map((x) => x.html).join('') : h`<p class="gris">Nada con esas palabras.</p>`.html; });
    },
  },

  visita: {
    sinBarra: true,
    pinta({ id }) {
      const v = base.uno('visitas', id);
      if (!v) return h`${cabecera('Visita')}${vacio('stethoscope', 'Ya no está', 'La borraste, o está en la papelera.')}`;
      const r = base.todos('recetas', (x) => x.visita === id);
      return h`${cabecera(v.motivo, { derecha: h`<button class="redondo" data-a="${a('visitaForma', { id })}" aria-label="Editar">${ic('pencil-simple', 24)}</button>` })}<div class="px"><p class="gris">${fechaLarga(v.fecha)}. ${tipoVisita(v.tipo)[1]}</p>
        ${dato('Dónde y con quién', [v.donde, c.conQuien(v)].filter(Boolean).join(', '))}${dato('Qué le dijeron', v.dijeron)}${dato('Qué le mandaron', v.mandaron)}
        ${r.map((x) => { const { van, de } = c.van(x); return h`<button class="fil" data-a="${a('receta', { id: x.id })}"><span class="ico az">${ic('pill', 25)}</span><span class="d"><b>${x.nombre}, ${x.cantidad}</b><small>${de > 1 ? `Van ${van} de ${de}` : 'Medicina de esta visita'}</small></span>${sigue()}</button>`; })}
        ${dato('Volver', v.volver && `${fechaLarga(v.volver)}${v.volverHora ? `, ${v.volverHora}` : ''}`)}
        ${v.archivos?.length > 0 && h`<div class="sep"></div>${tira(v.archivos, `verPapel|${id}`, archivos)}`}
        <button class="bt b f" data-a="papelVisita|${id}">${ic('scan:b', 21)}${v.archivos?.length ? 'Agregar otro papel' : 'Foto de la receta o del examen'}</button>
        <button class="bt b f" data-a="${a('recetaForma', { visita: id })}">${ic('pill', 21)}Ponerle alarma a una medicina</button>
        ${v.archivos?.length > 0 && h`<button class="bt b f" data-a="compartirVisita|${id}">${ic('share-network', 21)}Compartir los papeles</button>`}
        <button class="enlace rojo" data-a="borrarVisita|${id}">${ic('trash', 20)}Borrar</button></div>`;
    },
  },

  visitaForma: {
    sinBarra: true,
    pinta({ id }) {
      const v = id ? base.uno('visitas', id) : {}, hay = c.doctores(actual().id);
      return h`${cabecera(id ? 'Editar visita' : `Visita de ${actual().nombre}`)}<form data-f="visita">${nuevas.vista()}
        ${!id && h`<p class="intro">En la sala de espera basta con lugar, doctor y motivo. El resto, cuando salgas.</p>`}
        ${campo('motivo', '¿Por qué fue?', texto('motivo', v.motivo, { pista: 'Dolor de garganta y fiebre, 3 días' }))}${campo('tipo', '¿Qué fue?', fichas('tipo', TIPOS_VISITA.map(([k, t]) => [k, t]), v.tipo ?? 'medicina'))}
        ${campo('fecha', 'Fecha', texto('fecha', v.fecha ?? c.hoy(), { tipo: 'date' }))}${campo('donde', 'Dónde', texto('donde', v.donde, { maximo: 80, pista: 'Clínica del centro' }), { opcional: true })}
        ${hay.length > 0 && campo('contacto', '¿Con quién?', elegido(v.contacto ?? (id ? '' : undefined)))}${campo('quien', hay.length ? 'Nombre' : '¿Con quién?', texto('quien', v.quien, { maximo: 60, pista: 'Dr. Paz' }), { opcional: true, si: hay.length ? 'contacto=' : '' })}
        ${campo('dijeron', 'Qué le dijeron', parrafo('dijeron', v.dijeron, 'Con sus palabras: diagnóstico, cuidados, qué vigilar'), { opcional: true })}${campo('mandaron', 'Qué le mandaron', parrafo('mandaron', v.mandaron, 'Medicinas, exámenes, reposo'), { opcional: true })}
        <div class="dos">${campo('volver', 'Volver el', texto('volver', v.volver, { tipo: 'date' }), { opcional: true })}${campo('volverHora', 'Hora', texto('volverHora', v.volverHora, { tipo: 'time' }), { opcional: true })}</div><p class="ayuda">La app te avisa el día anterior.</p>
        <button class="bt f" type="submit">Guardar</button></form>`;
    },
  },

  malestarVisto: {
    sinBarra: true,
    pinta({ id }) {
      const m = base.uno('malestares', id);
      if (!m) return h`${cabecera('Malestar')}${vacio('thermometer', 'Ya no está', 'Lo borraste, o está en la papelera.')}`;
      const x = malestar(m.que), f = new Date(m.creado).toLocaleDateString('sv');
      return h`${cabecera(x.titulo)}<div class="px"><p class="gris">${fechaLarga(f)}, ${hora(m.creado)}</p>${dato('Cuánto molestaba', m.intensidad !== undefined && `${m.intensidad} de 10`)}${dato('Señal de emergencia', m.senal)}${dato('Qué hizo', m.hizo?.join('. '))}${dato('Cómo siguió', m.estado === 'cerrado' ? (m.mejoro ? `Mejoró, ${hora(m.cerrado)}` : 'No mejoró en casa') : 'Sin anotar')}${dato('Nota', m.nota)}
        ${m.estado !== 'cerrado' && h`<button class="bt f" data-a="${a('mejoro', { id })}">Anotar cómo sigue</button>`}<button class="enlace rojo" data-a="borrarMalestar|${id}">${ic('trash', 20)}Borrar</button></div>`;
    },
  },
};

export const accionesHistoria = {
  async visita(f, form) {
    const { d } = marco.actual(), mal = (m, k) => falla(form, new ErrorDeDatos(m, 'visitas', k)), contacto = f.get('contacto') || undefined;
    const campos = { motivo: con(f.get('motivo')), tipo: f.get('tipo'), fecha: f.get('fecha'), donde: con(f.get('donde')), contacto, quien: contacto ? undefined : con(f.get('quien')), dijeron: con(f.get('dijeron')), mandaron: con(f.get('mandaron')), volver: f.get('volver') || undefined, volverHora: f.get('volver') && f.get('volverHora') ? f.get('volverHora').replace(/^0/, '') : undefined };
    if (!campos.motivo) return mal('Escribe por qué fue', 'motivo');
    if (!campos.fecha || campos.fecha > c.hoy()) return mal(campos.fecha ? 'La fecha todavía no llega. Para una cita que viene, usa «Volver el»' : 'Falta la fecha', 'fecha');
    if (campos.volver && campos.volver < campos.fecha) return mal('Va después de esta visita', 'volver');
    const v = guardar((tx) => (d.id ? tx.cambiar('visitas', d.id, campos) : tx.insertar('visitas', { persona: actual().id, ...campos })));
    if (d.id) return marco.volver();
    marco.ir('visita', { id: v.id }, { cambia: true });
  },
  async papelVisita(id) {
    const r = await escanear();
    if (!r) return;
    nuevas.poner(r);
    const mas = await nuevas.guardar();
    guardar((tx) => tx.cambiar('visitas', id, { archivos: [...(tx.uno('visitas', id).archivos ?? []), ...mas] }));
    marco.pintar();
  },
  async verPapel(id, i) {
    const l = base.uno('visitas', id).archivos, que = await marco.elegir(esPdf(l[i]) ? 'PDF' : `Hoja ${Number(i) + 1}`, [['ver', 'eye', 'Verlo'], ['quitar', 'trash', 'Quitarlo de la visita']]);
    if (que === 'ver') return abrirPapel(l, Number(i), archivos);
    if (que !== 'quitar' || !(await marco.confirmar({ titulo: '¿Quitar este papel?', texto: 'Se borra del teléfono.', si: 'Quitar', peligro: true }))) return;
    guardar((tx) => tx.cambiar('visitas', id, { archivos: l.filter((_, k) => k !== Number(i)) }));
    marco.pintar();
  },
  async compartirVisita(id) {
    const v = base.uno('visitas', id), fotos = v.archivos.filter((n) => !esPdf(n)), pdf = v.archivos.filter(esPdf), nombre = `${actual().nombre}, ${v.motivo}`.replace(/[^\p{L}\p{N} ._-]/gu, '').slice(0, 60);
    const que = fotos.length && pdf.length ? await marco.elegir('¿Qué compartes?', [['fotos', 'images', contar(fotos.length, 'hoja', 'hojas')], ...pdf.map((n, i) => [n, 'file-pdf', pdf.length > 1 ? `PDF ${i + 1}` : 'El PDF'])]) : fotos.length ? 'fotos' : pdf.length > 1 ? await marco.elegir('¿Cuál?', pdf.map((n, i) => [n, 'file-pdf', `PDF ${i + 1}`])) : pdf[0];
    if (!que) return;
    await puente.compartir({ nombre: `${nombre}.pdf`, tipo: 'application/pdf', bytes: que === 'fotos' ? await pdfDeHojas(nombre, await Promise.all(fotos.map(archivos.bytes))) : await archivos.bytes(que) });
  },
  async borrarVisita(id) {
    if (!(await marco.confirmar({ titulo: '¿Borrar esta visita?', texto: 'Queda 90 días en la papelera. Las medicinas que salieron de ella siguen sonando.', si: 'Borrar', peligro: true }))) return;
    guardar((tx) => tx.borrar('visitas', id)); marco.volver();
  },
  async borrarMalestar(id) {
    if (!(await marco.confirmar({ titulo: '¿Borrar esto de la historia?', texto: 'Queda 90 días en la papelera.', si: 'Borrar', peligro: true }))) return;
    guardar((tx) => tx.borrar('malestares', id)); marco.volver();
  },
};

