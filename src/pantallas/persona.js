/** La ficha de cada persona, su tarjeta de emergencia y a quién se llama. */
import { edad, fechaLarga } from '../../nucleo/js/fechas.js';
import { cabecera, campo, fichas, marcar as falla, parrafo, texto } from '../../nucleo/js/marco.js';
import { ErrorDeDatos } from '../../nucleo/js/base.js';
import { bonito, esNumero, paraWhatsApp } from '../../nucleo/js/telefono.js';
import { EMERGENCIAS, TOXICOLOGIA, a, actual, base, c, con, dato, elegir, escribirA, fila, h, ic, iconoDe, inicial, marcar, marco, mayuscula, puente, rolDe } from '../comun.js';
import { ROLES, SANGRES } from '../esquema.js';
import { guardar, publicarTarjetas } from '../datos.js';
import { esNino } from '../reglas/edades.js';
import { paraQuien } from '../reglas/mensaje.js';
import { hojaDeTarjeta } from '../hojas.js';
import { verTarjeta } from './emergencia.js';

const LINEAS = [['sangre', 'Sangre', 20, 'O positivo'], ['alergia', 'Alergia', 80, 'Penicilina'], ['toma', 'Toma', 80, '1 para la presión'], ['tiene', 'Tiene', 80, 'Presión alta'], ['avisar', 'Avisar a', 40, 'Luis, su hijo'], ['numero', 'Su número', 24, '099 000 0000']];
const tarjetaDe = (p) => base.todos('tarjetas', (t) => t.persona === p.id)[0];
/** Lo que ya está en su ficha, para no escribirlo dos veces. Solo se propone: pasa a la tarjeta si la persona guarda. */
const propuesta = (p) => {
  const fam = c.contactos(p.id).find((x) => x.rol === 'familia'), siempre = c.activas(p.id).filter((r) => !r.dias);
  return { sangre: p.sangre, alergia: p.alergias && mayuscula(p.alergias), toma: siempre.length ? siempre.map((r) => `${r.cantidad}${r.para ? ` para ${r.para}` : ` de ${r.nombre}`}`).join('; ').slice(0, 80) : undefined, tiene: p.tiene && mayuscula(p.tiene), avisar: fam?.nombre, numero: fam?.numero };
};

export const pantallasPersona = {
  ficha: {
    sinBarra: true,
    pinta() {
      const p = actual(), t = tarjetaDe(p);
      return h`${cabecera('Su ficha', { derecha: h`<button class="redondo" data-a="${a('persona', { id: p.id })}" aria-label="Editar">${ic('pencil-simple', 24)}</button>` })}<div class="px"><div class="quien-ficha">${inicial(p, 84, true)}<div><h2>${p.nombre}</h2><p class="gris">${[p.nacimiento && edad(p.nacimiento, c.hoy()), p.nacimiento && `Nació el ${fechaLarga(p.nacimiento)}`].filter(Boolean).join('. ') || 'Sin fecha de nacimiento'}</p></div></div>
        ${dato('Alergias', p.alergias ? mayuscula(p.alergias) : 'Ninguna anotada')}${dato('Tiene', p.tiene && mayuscula(p.tiene))}${dato('Sangre', p.sangre)}${dato('Nota', p.nota)}<div class="sep"></div>
        ${fila(a(t ? 'tarjetaLista' : 'tarjetaForma'), 'identification-card', 'Tarjeta de emergencia', t ? 'Se ve sin desbloquear. Revísala cada tanto' : 'Vacía. Sirve si no puede hablar')}
        ${fila(a('medidas'), 'scales', 'Peso y medidas', 'Peso, altura, presión, temperatura y glucosa')}
        ${fila(a('recetas'), 'pill', 'Medicinas', 'Las de ahora y las de antes')}
        ${fila(a('resumen'), 'file-pdf', 'Resumen para el doctor', 'Una hoja en PDF para la cita')}</div>`;
    },
  },

  persona: {
    sinBarra: true,
    pinta(d) {
      const p = d.id ? c.persona(d.id) : {}, otra = !d.id && c.personas().length > 0;
      return h`${cabecera(d.id ? `Editar a ${p.nombre}` : d.primera ? '¿Para quién es?' : 'Agregar a alguien', { atras: !d.primera })}<form data-f="persona">
        ${otra && h`<div class="nota cl">${ic('hand-heart', 28)}<div><b>Pídele permiso</b>Vas a guardar datos de su salud. Aunque sea de tu familia, le toca decidir a esa persona. Si es menor de edad, a quien lo representa.</div></div>`}
        ${d.primera && h`<p class="intro">Empieza por ti. Después puedes agregar a quienes cuides.</p>`}
        ${campo('nombre', 'Nombre', texto('nombre', p.nombre, { maximo: 30 }))}
        ${campo('nacimiento', 'Fecha de nacimiento', texto('nacimiento', p.nacimiento, { tipo: 'date' }), { opcional: true, ayuda: 'Los consejos cambian con la edad. Con niños, la app no calcula medicinas.' })}
        ${campo('alergias', 'Alergias', texto('alergias', p.alergias, { maximo: 300, pista: 'Penicilina, mariscos…' }), { opcional: true, ayuda: 'La app te las recuerda antes de guardar una medicina.' })}
        ${campo('tiene', 'Enfermedades que ya tiene', texto('tiene', p.tiene, { maximo: 300, pista: 'Presión alta, diabetes…' }), { opcional: true })}
        ${campo('sangre', 'Tipo de sangre', fichas('sangre', [...SANGRES.map((s) => [s, s]), ['', 'No sé']], p.sangre ?? ''))}
        ${campo('nota', 'Nota', parrafo('nota', p.nota), { opcional: true })}
        <button class="bt f" type="submit">Guardar</button>${d.id && h`<button type="button" class="enlace rojo" data-a="borrarPersona|${d.id}">${ic('trash', 20)}Borrar a ${p.nombre}</button>`}</form>`;
    },
    alVolver: (d) => !!d.primera,
  },

  tarjetaForma: {
    sinBarra: true,
    pinta(d) {
      const p = actual(), t = tarjetaDe(p) ?? {}, v = d.traer ? { ...propuesta(p), ...Object.fromEntries(Object.entries(t).filter(([, x]) => x)) } : t;
      return h`${cabecera('Tarjeta de emergencia')}<form data-f="tarjeta"><div class="nota am">${ic('lock-open', 27)}<div><b>Esto se lee sin desbloquear</b>Quien encuentre el teléfono lo puede ver. Deja vacía cualquier línea que no quieras mostrar.</div></div>
        <button type="button" class="bt b f" data-a="traerDeFicha">${ic('arrow-down', 21)}Traer lo de su ficha</button>
        ${LINEAS.map(([k, t2, m, pista]) => campo(k, t2, texto(k, v[k], { maximo: m, pista, ...(k === 'numero' && { tipo: 'tel', modo: 'tel' }) }), { opcional: true }))}
        <button class="bt f" type="submit">Guardar</button><p class="gris chico">Nunca pide la cédula ni la dirección. Si tu Samsung ya tiene «Información médica», puedes copiar esto mismo ahí.</p></form>`;
    },
  },
  tarjetaLista: {
    sinBarra: true,
    pinta() {
      const p = actual(), t = tarjetaDe(p);
      return h`${cabecera('Así se ve', { derecha: h`<button class="redondo" data-a="${a('tarjetaForma')}" aria-label="Editar">${ic('pencil-simple', 24)}</button>` })}<div class="px">${t ? h`${verTarjeta({ ...t, nombre: p.nombre, edad: c.edad(p) })}<button class="bt f" data-a="tarjetaPdf">${ic('printer', 21)}Para la billetera</button><p class="gris chico">Sale un PDF del tamaño de una tarjeta de banco. Imprímelo al 100 %, sin ajustar a la página.</p>` : ''}</div>`;
    },
  },

  contactos: {
    sinBarra: true,
    pinta() {
      const l = c.contactos(actual()?.id), fijo = (n, x, i, accion) => h`<div class="fil"><span class="ico ro">${ic(i, 26)}</span><span class="d"><b>${n}</b><small>${x}</small></span><button class="bt c r cuad" data-a="${accion}" aria-label="Llamar al ${n}">${ic('phone', 24)}</button></div>`;
      return h`${cabecera('A quién llamo')}<div class="px">${fijo(EMERGENCIAS, 'Emergencias, todo el país', 'siren', 'llamar911')}${fijo(bonito(TOXICOLOGIA), 'Intoxicaciones, 24 horas', 'skull', 'llamarToxico')}
        ${l.map((x) => h`<div class="fil"><button class="cuerpo" data-a="${a('contacto', { id: x.id })}"><span class="ico az">${ic(iconoDe(x), 26)}</span><span class="d"><b>${x.nombre}</b><small>${x.que || rolDe(x)[1]}${paraWhatsApp(x.numero) ? '' : '. Solo llamada'}</small></span></button>${paraWhatsApp(x.numero) && h`<button class="bt c cuad" data-a="chat|${x.id}" aria-label="WhatsApp a ${x.nombre}">${ic('whatsapp-logo', 24)}</button>`}<button class="bt c b cuad" data-a="llamarA|${x.id}" aria-label="Llamar a ${x.nombre}">${ic('phone', 24)}</button></div>`)}
        <button class="bt b f" data-a="${a('contacto', { nuevo: true })}">${ic('plus:b', 20)}Agregar número</button><p class="gris chico">El 1800 836366 es del Ministerio de Salud y sale de una publicación de 2021. Llama una vez para confirmar que sigue activo.</p></div>`;
    },
  },
  contacto: {
    sinBarra: true,
    pinta(d) {
      const x = d.id ? base.uno('contactos', d.id) : {}, ps = c.personas(), l = c.contactos();
      return h`${cabecera(d.id ? 'Editar número' : 'Agregar número')}<form data-f="contacto">
        ${campo('rol', '¿Quién es?', fichas('rol', ROLES.map(([r, t]) => [r, t]), x.rol ?? 'doctor'))}
        ${campo('nombre', 'Nombre', texto('nombre', x.nombre, { maximo: 50, pista: 'Dr. Paz' }))}${campo('que', 'Qué hace', texto('que', x.que, { maximo: 60, pista: 'Medicina interna, a domicilio, mi hermana…' }), { opcional: true })}
        ${campo('numero', 'Número', texto('numero', x.numero, { tipo: 'tel', modo: 'tel', maximo: 24 }), { ayuda: 'Un celular tiene WhatsApp y llamada. Un fijo, solo llamada.' })}
        ${ps.length > 1 && campo('personas', '¿De quién?', fichas('personas', ps.map((p) => [p.id, p.nombre]), x.personas?.length ? x.personas : ps.map((p) => p.id), { varias: true }))}
        <button class="bt f" type="submit">Guardar</button>${d.id && l.length > 1 && l[0].id !== d.id && h`<button type="button" class="bt b f" data-a="subirContacto|${d.id}">${ic('arrow-up', 21)}Ponerlo de primero</button>`}${d.id && h`<button type="button" class="enlace rojo" data-a="borrarContacto|${d.id}">${ic('trash', 20)}Borrar</button>`}</form>`;
    },
  },
};

export const accionesPersona = {
  persona(f, form) {
    const { d } = marco.actual(), mal = (m, k) => falla(form, new ErrorDeDatos(m, 'personas', k)), nacimiento = f.get('nacimiento') || undefined;
    if (!con(f.get('nombre'))) return mal('Falta el nombre', 'nombre');
    if (nacimiento && (nacimiento > c.hoy() || nacimiento < '1900-01-01')) return mal('Revisa la fecha', 'nacimiento');
    const campos = { nombre: con(f.get('nombre')), nacimiento, alergias: con(f.get('alergias')), tiene: con(f.get('tiene')), sangre: f.get('sangre') || undefined, nota: con(f.get('nota')) };
    const p = guardar((tx) => (d.id ? tx.cambiar('personas', d.id, campos) : tx.insertar('personas', campos)));
    if (d.id) return marco.volver();
    elegir(p.id);
    marco.ir(d.primera ? 'primeros' : 'hoy', {}, { limpio: true });
    if (esNino(c.etapa(p))) marco.avisar('Con niños la app guarda lo que recetó el pediatra, y no calcula nada');
  },
  async borrarPersona(id) {
    const p = c.persona(id);
    if (!(await marco.confirmar({ titulo: `¿Borrar a ${p.nombre}?`, texto: 'Se va toda su historia: visitas, recetas, medidas y su tarjeta. Queda 90 días en la papelera, por si te arrepientes.', si: 'Borrar', peligro: true }))) return;
    guardar((tx) => tx.borrar('personas', id));
    marco.ir('hoy', {}, { limpio: true });
    marco.avisar(`${p.nombre} está en la papelera`);
  },

  traerDeFicha() {
    const v = propuesta(actual()); let n = 0;
    for (const [k] of LINEAS) { const e = document.querySelector(`form [name="${k}"]`); if (!e.value && v[k]) { e.value = v[k]; n++; } }
    marco.avisar(n ? 'Revisa cada línea antes de guardar' : 'No hay nada nuevo en su ficha');
  },
  tarjeta(f, form) {
    const p = actual(), t = tarjetaDe(p), numero = con(f.get('numero')), campos = { ...Object.fromEntries(LINEAS.map(([k]) => [k, con(f.get(k))])), alDia: c.hoy() }, llena = LINEAS.some(([k]) => campos[k]);
    if (numero && !esNumero(numero)) return falla(form, new ErrorDeDatos('Revisa el número', 'tarjetas', 'numero'));
    guardar((tx) => { if (!llena) { if (t) tx.quitar('tarjetas', t.id); } else if (t) tx.cambiar('tarjetas', t.id, campos); else tx.insertar('tarjetas', { persona: p.id, ...campos }); });
    publicarTarjetas();
    if (llena) marco.ir('tarjetaLista', {}, { cambia: true }); else marco.volver();
  },
  async tarjetaPdf() { const p = actual(); await puente.compartir({ nombre: `Tarjeta de ${p.nombre}.pdf`.replace(/[^\p{L}\p{N} ._-]/gu, ''), tipo: 'application/pdf', bytes: await hojaDeTarjeta({ ...tarjetaDe(p), nombre: p.nombre, edad: c.edad(p) }) }); },

  contacto(f, form) {
    const { d } = marco.actual(), numero = f.get('numero').trim(), ps = f.getAll('personas'), mal = (m, k) => falla(form, new ErrorDeDatos(m, 'contactos', k));
    if (!con(f.get('nombre'))) return mal('Escribe el nombre', 'nombre');
    if (!esNumero(numero)) return mal('Revisa el número', 'numero');
    const campos = { nombre: con(f.get('nombre')), rol: f.get('rol'), que: con(f.get('que')), numero, personas: ps.length && ps.length < c.personas().length ? ps : undefined };
    guardar((tx) => (d.id ? tx.cambiar('contactos', d.id, campos) : tx.insertar('contactos', { ...campos, orden: Math.max(0, ...tx.todos('contactos').map((x) => x.orden)) + 1 })));
    marco.volver();
  },
  subirContacto(id) {
    const l = c.contactos().filter((x) => x.id !== id);
    guardar((tx) => { tx.cambiar('contactos', id, { orden: 1 }); l.forEach((x, i) => tx.cambiar('contactos', x.id, { orden: i + 2 })); });
    marco.volver();
  },
  async borrarContacto(id) {
    if (!(await marco.confirmar({ titulo: '¿Borrar este número?', si: 'Borrar', peligro: true }))) return;
    guardar((tx) => tx.borrar('contactos', id)); marco.volver();
  },
  llamarA: (id) => marcar(base.uno('contactos', id).numero),
  /** A un doctor se le cuenta qué pasa; a los demás solo se les saluda. */
  chat(id) {
    const x = base.uno('contactos', id);
    if (['doctor', 'hospital'].includes(x.rol) && actual()) return marco.ir('escribir', { id });
    if (!puente.abrirEnlace(`https://wa.me/${paraWhatsApp(x.numero)}`)) marco.avisar('No se pudo abrir WhatsApp');
  },
  escribir(f) { const { d } = marco.actual(), x = base.uno('contactos', d.id); escribirA(x, actual(), con(f.get('que'))); marco.volver(); },
};
pantallasPersona.escribir = {
  sinBarra: true,
  pinta(d) {
    const x = base.uno('contactos', d.id), p = actual(), toma = c.activas(p.id).map(c.comoToma);
    return h`${cabecera(paraQuien(x.nombre))}<form data-f="escribir">${campo('que', `¿Qué le pasa a ${p.nombre}?`, parrafo('que', d.que ?? '', 'Tiene 39 de fiebre desde anoche'), { opcional: true })}
      <div class="nota cl">${ic('chat-teardrop-dots', 27)}<div><b>También va escrito</b>${c.quien(p)}. Alergias: ${p.alergias || 'ninguna anotada'}. ${toma.length ? `Toma: ${toma.join('; ')}.` : 'No toma ninguna medicina.'}</div></div>
      <button class="bt f" type="submit">${ic('whatsapp-logo', 22)}Abrir en WhatsApp</button><p class="gris chico">Allá lo revisas y tú aprietas enviar.</p></form>`;
  },
};
