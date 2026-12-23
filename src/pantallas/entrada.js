/** La primera vez, la clave, las doce palabras y abrir la app cuando está cerrada. */
import { cabecera, campo, marcar, texto } from '../../nucleo/js/marco.js';
import { ErrorDeDatos } from '../../nucleo/js/base.js';
import { espera } from '../../nucleo/js/pantallas/respaldo.js';
import { contar } from '../../nucleo/js/numeros.js';
import { a, c, h, ic, marco, puente } from '../comun.js';
import { abierta, abrirDatos, enAbierto, limpiar, ponerAbierto, sincronizar } from '../datos.js';
import { abrirConClave, abrirConPalabras, cambiarClave, crearClave, fuerza, leerPalabras } from '../llave.js';
import { cargarEjemplo } from '../ejemplo.js';
import { hojaDePalabras } from '../hojas.js';

const AZUL = () => '#1450E0', DEMO = 'demostracion';
const logo = () => h`<div class="logo" aria-hidden="true"><i></i><i></i></div>`;
const pausa = () => new Promise((r) => setTimeout(r, 30));
let palabras = null, sigue = null, huellaPedida = false;

/** Lo que había que hacer cuando pidió la clave. */
export const alAbrir = (d) => { sigue = d; };
function entrar() {
  const x = sigue; sigue = null; huellaPedida = false;
  sincronizar(true);
  setTimeout(limpiar, 3000);
  marco.ir('hoy', {}, { limpio: true });
  if (x && x[0] !== 'hoy') marco.ir(...x);
}
const dosVeces = (f, form) => {
  const clave = f.get('clave'), q = fuerza(clave);
  if (!q.sirve) return void marcar(form, new ErrorDeDatos(q.dice, '', 'clave'));
  if (clave !== f.get('otra')) return void marcar(form, new ErrorDeDatos('No es igual a la primera', '', 'otra'));
  return clave;
};
const dosCampos = () => h`${campo('clave', 'Clave', texto('clave', '', { tipo: 'password', maximo: 100 }), { ayuda: 'Tres palabras juntas que recuerdes sirven más que una difícil.' })}${campo('otra', 'Otra vez', texto('otra', '', { tipo: 'password', maximo: 100 }))}`;

export const pantallasEntrada = {
  bienvenida: {
    sinBarra: true, clase: 'bienvenida', color: AZUL,
    pinta: () => h`<div class="saludo">${logo()}<h1>JJ Salud</h1><p>Qué tomas, qué te dijeron y a quién llamas. Y si algo pasa, qué hacer.</p>
      <button class="bt f" data-a="${a('claveNueva')}">Empezar</button><button class="bt b f" data-a="verEjemplo">Verla con datos de ejemplo</button><button class="enlace" data-a="${a('traerRespaldo')}">Ya la usaba: traer una copia</button>
      <button class="bt r f abajo" data-a="${a('emergencia')}">${ic('siren', 24)}Es una emergencia</button></div>`,
  },

  claveNueva: {
    sinBarra: true,
    pinta: () => h`${cabecera('Crea tu clave')}<form data-f="claveNueva"><p class="intro">Tu historia queda cifrada en este teléfono y solo se abre con ella. No la guardamos en ningún lado, ni la puede recuperar nadie.</p>${!puente.android && h`<div class="nota am">${ic('warning', 27)}<div><b>Esto es una demostración</b>En el navegador no se cifra nada: usa datos inventados. Lo de verdad va en el teléfono.</div></div>`}${dosCampos()}<button class="bt f" type="submit">Continuar</button></form>`,
  },
  palabrasNuevas: {
    sinBarra: true,
    pinta: () => h`${cabecera('Por si olvidas la clave', { atras: false })}<div class="px"><p class="intro">Estas doce palabras también abren la app y tus copias. Anótalas en papel, en orden. No se vuelven a mostrar.</p>
      <ol class="palabras">${(palabras ?? '').split(' ').map((p) => h`<li>${p}</li>`)}</ol><button class="bt b f" data-a="imprimirPalabras">${ic('printer', 21)}Hoja para imprimir</button><button class="bt f" data-a="yaAnote">Ya las anoté</button></div>`,
    alVolver: () => true,
  },
  conHuella: {
    sinBarra: true,
    pinta: () => h`${cabecera('Abrir con tu huella', { atras: false })}<div class="px"><p class="intro">Más rápido que la clave, e igual de cerrada. La clave sigue sirviendo.</p><div class="nota cl">${ic('fingerprint', 30)}<div>Cualquier huella guardada en este teléfono la va a poder abrir. Si alguien más tiene la suya, mejor usa solo la clave.</div></div>
      <button class="bt f" data-a="ponerHuella">Usar mi huella</button><button class="bt b f" data-a="${a('persona', { primera: true })}">Solo la clave</button></div>`,
    alVolver: () => true,
  },
  primeros: {
    sinBarra: true,
    pinta() {
      const n = c.contactos().length, faltan = puente.faltantes().length, f = (hecho, icono, t, x, accion) => h`<button class="fil" data-a="${accion}"><span class="ico ${hecho ? 'az' : ''}">${ic(hecho ? 'check:b' : icono, 26)}</span><span class="d"><b>${t}</b><small>${x}</small></span>${ic('caret-right:b', 19)}</button>`;
      return h`<header class="cab raiz"><h1>Ya casi</h1></header><div class="px"><p class="intro">Conviene tenerlo listo antes de necesitarlo. Todo se puede hacer después.</p>
        ${f(!faltan, 'bell-ringing', 'Que las alarmas suenen', faltan ? 'Falta dar permiso' : 'Listas', a('alarmas', { sigue: true }))}
        ${f(!!enAbierto('fijo'), 'siren', 'Emergencia sin desbloquear', enAbierto('fijo') ? 'Aparece en la pantalla de bloqueo' : 'Un aviso fijo en la pantalla de bloqueo', 'avisoFijo')}
        ${f(n > 0, 'phone', 'A quién llamas', n ? contar(n, 'número guardado', 'números guardados') : 'Tu doctor y alguien de tu casa', a('contacto', { nuevo: true }))}
        ${f(c.ajuste('botiquin') === '1', 'first-aid-kit', 'Tu botiquín', c.ajuste('botiquin') === '1' ? 'Revisado' : 'Marca lo que tienes y sale lo que falta', a('revisar'))}
        <button class="bt f" data-a="pestana|hoy">Entrar</button></div>`;
    },
  },

  candado: {
    sinBarra: true, clase: 'bienvenida', color: AZUL,
    pinta(d) {
      const demo = enAbierto('demo');
      return h`<div class="saludo">${logo()}<h1>JJ Salud</h1>${demo ? h`<p>Es la demostración: los datos son inventados.</p><button class="bt f" data-a="abrirDemo">Abrir</button>`
        : h`<p></p><form data-f="abrir">${d.palabras ? campo('palabras', 'Tus doce palabras', h`<textarea id="c-palabras" name="palabras" rows="4" data-crece autocapitalize="none" autocomplete="off"></textarea>`) : campo('clave', 'Tu clave', texto('clave', '', { tipo: 'password', maximo: 100 }))}<button class="bt f" type="submit">Abrir</button></form>
        ${!d.palabras && puente.conHuella() && h`<button class="bt b f" data-a="abrirHuella">${ic('fingerprint', 24)}Con mi huella</button>`}<button class="enlace" data-a="usarPalabras">${d.palabras ? 'Usar la clave' : 'Olvidé la clave'}</button>`}
        <button class="bt r f abajo" data-a="${a('emergencia')}">${ic('siren', 24)}Emergencia</button></div>`;
    },
    /** La primera vez que aparece, pide la huella sola. */
    lista(m, d) { if (puente.conHuella() && !huellaPedida && !d.palabras) { huellaPedida = true; setTimeout(() => accionesEntrada.abrirHuella(true), 350); } },
  },
  cambiarClave: {
    sinBarra: true,
    pinta: (d) => h`${cabecera('Clave nueva', { atras: !d.obliga })}<form data-f="cambiarClave"><p class="intro">${d.obliga ? 'Entraste con las palabras. Pon una clave nueva que recuerdes.' : 'Reemplaza a la de ahora.'} Las doce palabras siguen siendo las mismas.</p>${dosCampos()}<button class="bt f" type="submit">Guardar</button></form>`,
    alVolver: (d) => !!d.obliga,
  },
};

export const accionesEntrada = {
  async claveNueva(f, form) {
    const clave = dosVeces(f, form);
    if (!clave) return;
    const e = espera('Preparando la clave', 'Tarda unos segundos a propósito: así adivinarla no conviene.');
    await pausa();
    try { palabras = await crearClave(clave); } finally { e.listo(); }
    marco.ir('palabrasNuevas', {}, { limpio: true });
  },
  imprimirPalabras: async () => { await puente.compartir({ nombre: 'JJ Salud palabras.pdf', tipo: 'application/pdf', bytes: await hojaDePalabras(palabras) }); marco.avisar('Imprímela y borra el archivo'); },
  yaAnote() { palabras = null; marco.ir(...(puente.hayHuella() ? ['conHuella', {}] : ['persona', { primera: true }]), { limpio: true }); },
  async ponerHuella() {
    const r = await puente.huella('guardar', 'Usar tu huella');
    if (!r.ok) return marco.avisar('No se guardó. Puedes intentarlo otra vez en Ajustes');
    if (marco.actual().p === 'conHuella') marco.ir('persona', { primera: true }, { limpio: true }); else marco.pintar();
  },

  async abrir(f, form) {
    const { d } = marco.actual(), e = espera('Abriendo', '');
    await pausa();
    let bien;
    try {
      const frase = d.palabras && leerPalabras(f.get('palabras'));
      if (d.palabras && !frase) return void marcar(form, new ErrorDeDatos('Revisa las palabras: son doce, en orden', '', 'palabras'));
      bien = d.palabras ? await abrirConPalabras(frase) : await abrirConClave(f.get('clave'));
    } finally { e.listo(); }
    if (!bien) return marcar(form, new ErrorDeDatos(d.palabras ? 'Esas no son las palabras de esta app' : 'Esa no es la clave', '', d.palabras ? 'palabras' : 'clave'));
    if (d.palabras) return marco.ir('cambiarClave', { obliga: true }, { limpio: true });
    entrar();
  },
  async abrirHuella(sola) {
    const r = await puente.huella('abrir', 'Abrir JJ Salud');
    if (r.ok) { abrirDatos(); return entrar(); }
    if (r.porque === 'cambiaron') { marco.pintar(); return marco.avisar('Cambiaron las huellas del teléfono. Entra con tu clave y vuelve a ponerla en Ajustes'); }
    if (sola !== true) marco.avisar('No se reconoció. Usa tu clave');
  },
  usarPalabras: () => marco.cambiar({ palabras: !marco.actual().d.palabras }),
  async cambiarClave(f, form) {
    const clave = dosVeces(f, form), { d } = marco.actual();
    if (!clave) return;
    const e = espera('Guardando la clave', '');
    await pausa();
    try { await cambiarClave(clave); } finally { e.listo(); }
    if (d.obliga) entrar(); else marco.volver();
    marco.avisar('Clave cambiada. Tus copias nuevas usan esta');
  },

  async verEjemplo() {
    const e = espera('Preparando a Rosa y a Luis', 'Son inventados.');
    await pausa();
    try { await crearClave(DEMO); ponerAbierto({ demo: DEMO }); await cargarEjemplo(); } finally { e.listo(); }
    entrar();
  },
  async abrirDemo() { if (await abrirConClave(enAbierto('demo'))) entrar(); },
  /** De la demostración a la app de verdad: se borra todo y empieza de cero, con una clave propia. */
  async empezarDeVerdad() {
    if (!(await marco.confirmar({ titulo: '¿Empezar de verdad?', texto: 'Se borra la demostración con todo lo que tenga, y creas tu propia clave.', si: 'Empezar', peligro: true }))) return;
    puente.programar([]); puente.avisoFijo(false); await puente.vaciar();
    location.reload();
  },
  cerrarApp() { puente.cerrar(); },
  avisoFijo() {
    const pon = !enAbierto('fijo');
    puente.avisoFijo(pon); ponerAbierto({ fijo: pon || undefined });
    marco.pintar();
    if (pon) marco.avisar('Bloquea el teléfono y míralo');
  },
};
export { abierta };
