/** Arranque: qué se puede ver sin la clave, juntar las pantallas y escuchar al teléfono. */
import ICONOS from 'iconos';
import { conIconos, h, ic } from '../nucleo/js/html.js';
import { accionesDelMarco, marco } from '../nucleo/js/marco.js';
import { escuchar, puente } from '../nucleo/js/puente.js';
import { reloj } from '../nucleo/js/reloj.js';
import { deB64 } from '../nucleo/js/respaldo.js';
import { respaldo } from '../nucleo/js/pantallas/respaldo.js';
import { alarmas } from '../nucleo/js/pantallas/alarmas.js';
import { ARCHIVO, ZONA, abierta, abrirDatos, ajustar, archivos, base, c, cerrarDatos, enAbierto, enUso, guardar, leerAbierto, publicarTarjetas, recogerNotas, sincronizar } from './datos.js';
import { estrenarCon } from './llave.js';
import { accionesEntrada, alAbrir, pantallasEntrada } from './pantallas/entrada.js';
import { accionesHoy, pantallasHoy } from './pantallas/hoy.js';
import { accionesEmergencia, pantallasEmergencia } from './pantallas/emergencia.js';
import { accionesPersona, pantallasPersona } from './pantallas/persona.js';
import { accionesHistoria, pantallasHistoria } from './pantallas/historia.js';
import { accionesMedicinas, pantallasMedicinas } from './pantallas/medicinas.js';
import { accionesTomar, pantallasTomar } from './pantallas/tomar.js';
import { accionesBotiquin, pantallasBotiquin } from './pantallas/botiquin.js';
import { accionesSintomas, pantallasSintomas } from './pantallas/sintomas.js';
import { accionesMedidas, pantallasMedidas } from './pantallas/medidas.js';
import { accionesResumen, pantallasResumen } from './pantallas/resumen.js';
import { accionesAjustes, pantallasAjustes } from './pantallas/ajustes.js';
import { accionesLicencias, pantallasLicencias } from '../nucleo/js/pantallas/licencias.js';

conIconos(ICONOS);
const PESTANAS = [['hoy', 'house', 'house:r', 'Hoy'], ['historia', 'folder-open', 'folder-open:r', 'Historia'], ['emergencia', 'siren', 'siren', 'Emergencia'], ['botiquin', 'first-aid-kit', 'first-aid-kit:r', 'Botiquín'], ['sintomas', 'thermometer-simple', 'thermometer-simple:r', 'Síntomas']];
const DE = { malestar: 'sintomas', grave: 'sintomas', enCasa: 'sintomas', anotarMalestar: 'sintomas', mejoro: 'sintomas', suero: 'sintomas', noCede: 'sintomas' };
/** Sin la clave no hay pestañas: solo la emergencia. */
const barra = (p) => (abierta() ? h`<nav class="nav">${PESTANAS.map(([id, i, linea, t]) => { const on = (DE[p] ?? p) === id; return id === 'emergencia' ? h`<button class="em" data-a="pestana|${id}"><i>${ic('siren', 34)}</i>${t}</button>` : h`<button class="${on && 'on'}" data-a="pestana|${id}" ${on && 'aria-current="page"'}>${ic(on ? i : linea, 27)}${t}</button>`; })}</nav>` : '');

/** Lo que es de este teléfono y no viaja en el respaldo. */
const DE_ESTE = new Set(['tarde', 'estreno', 'actual', 'llaves']);
let traido = null, eraNuevo = false;
const copia = respaldo({
  app: 'salud', nombre: 'JJ Salud',
  archivos() { const l = puente.lista(ZONA), usa = enUso(); return [{ nombre: ARCHIVO, tamano: l[ARCHIVO], leer: async () => new TextEncoder().encode(base.texto()) }, ...Object.keys(l).filter((n) => usa.has(n)).map((n) => ({ nombre: n, tamano: l[n], leer: () => archivos.bytes(n) }))]; },
  ultimo: () => (abierta() && c.ajuste('respaldo') ? { cuando: Number(c.ajuste('respaldo')), bytes: Number(c.ajuste('respaldoBytes') ?? 0) } : null),
  llaves: () => (abierta() ? JSON.parse(c.ajuste('llaves') ?? 'null') : null), guardarLlaves: () => {},
  hecho({ cuando, bytes }) { ajustar('respaldo', cuando); ajustar('respaldoBytes', bytes); sincronizar(); },
  /** Los datos vienen primero: de ahí salen las llaves con que nace la zona cerrada en un teléfono nuevo. */
  async traer(nombre, b) {
    if (nombre === ARCHIVO) {
      traido = new TextDecoder().decode(b);
      eraNuevo = !puente.tieneClave();
      if (eraNuevo) { const ll = JSON.parse(JSON.parse(traido).tablas.ajustes.find((x) => x.clave === 'llaves').valor); await estrenarCon(ll); abrirDatos(); ajustar('llaves', JSON.stringify(ll)); }
      if (!abierta()) throw new Error('la zona está cerrada');
    } else if (/^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/.test(nombre)) await puente.guardarArchivo(nombre, b, ZONA);
  },
  async terminar(r, con) { base.combinar(traido, { omitir: (t, f) => t === 'ajustes' && DE_ESTE.has(f.clave) }); traido = null; publicarTarjetas(); sincronizar(true); if (eraNuevo && con.palabras) alAbrir(null); },
  costo: new URLSearchParams(location.search).has('prueba') ? { m: 1024, t: 1, p: 1 } : undefined,
});
// En esta app la clave de las copias es la misma de la app: no hay otra que crear.
copia.pantallas.claveRespaldo = pantallasEntrada.cambiarClave;
const suena = alarmas({ nombre: 'JJ Salud', avisos: () => c.avisos(), sincronizar, prueba: { titulo: 'Prueba', texto: 'Así van a sonar las medicinas', si: 'Sonó bien' } });

const pantallas = { ...pantallasEntrada, ...pantallasHoy, ...pantallasEmergencia, ...pantallasPersona, ...pantallasHistoria, ...pantallasMedicinas, ...pantallasTomar, ...pantallasBotiquin, ...pantallasSintomas, ...pantallasMedidas, ...pantallasResumen, ...pantallasAjustes, ...pantallasLicencias, ...copia.pantallas, ...suena.pantallas };
const acciones = {
  ...copia.acciones, ...suena.acciones, ...accionesDelMarco, ...accionesEntrada, ...accionesHoy, ...accionesEmergencia, ...accionesPersona, ...accionesHistoria, ...accionesMedicinas, ...accionesTomar, ...accionesBotiquin, ...accionesSintomas, ...accionesMedidas, ...accionesResumen, ...accionesAjustes, ...accionesLicencias,
  pestana: (p) => { if (marco.actual().p !== p) marco.ir(p, {}, { limpio: true }); else document.querySelector('#pantalla').scrollTo({ top: 0, behavior: 'smooth' }); },
};

/** Lo que abre sin clave. Todo lo demás pasa por el candado. */
const LIBRES = new Set(['candado', 'bienvenida', 'claveNueva', 'palabrasNuevas', 'emergencia', 'edad', 'guia', 'tarjeta', 'traerRespaldo']);
const paso = (p, d) => { if (abierta() || LIBRES.has(p)) return [p, d]; if (!puente.tieneClave()) return ['bienvenida', {}]; if (p !== 'hoy') alAbrir([p, d]); return ['candado', {}]; };

/** Se abrió desde un aviso, el botón rojo o la pantalla de bloqueo. */
function atender() {
  const x = puente.pedido();
  if (!x?.ir) return;
  const [p, id] = String(x.ir).split('/');
  if (p === '911') { marco.ir('emergencia', {}, { limpio: true }); return void acciones.llamar911(); }
  if (!pantallas[p]) return;
  if (abierta()) {
    const de = { receta: 'recetas', visita: 'visitas', mejoro: 'malestares' }[p], f = de && base.uno(de, id);
    if (de && !f) return;
    if (f) ajustar('actual', f.persona);
    marco.ir('hoy', {}, { limpio: true });
  }
  if (p !== 'hoy' || !abierta()) marco.ir(p, id ? { id } : {}, { limpio: LIBRES.has(p) && !abierta() });
}

function empezar() {
  const q = new URLSearchParams(location.search), solo = puente.soloEmergencia();
  if (!puente.android && q.get('ahora')) reloj.fijar(new Date(q.get('ahora')).getTime());
  leerAbierto();
  if (!solo && puente.tieneClave() && puente.abierto()) abrirDatos();
  marco.iniciar({ raiz: document.querySelector('#app'), pantallas, acciones, barra, inicio: () => (solo ? 'emergencia' : abierta() ? 'hoy' : puente.tieneClave() ? 'candado' : 'bienvenida'), paso, color: (x) => { const v = x ?? '#FFFFFF'; puente.barra(v, v === '#FFFFFF'); document.querySelector('meta[name=theme-color]').content = v; } });
  if (abierta()) sincronizar();

  escuchar('cerrado', () => { cerrarDatos(); if (!LIBRES.has(marco.actual().p)) { const { p, d } = marco.actual(); marco.ir('candado', {}, { limpio: true }); if (p !== 'hoy' && p !== 'ajustes') alAbrir([p, d]); } else marco.pintar(); });
  escuchar('vuelta', () => { if (!abierta()) return; if (recogerNotas() || ['hoy', 'alarmas'].includes(marco.actual().p)) marco.pintar(); });
  escuchar('aviso', () => { if (abierta() && recogerNotas()) marco.pintar(); });
  escuchar('pedido', atender);
  window.telefonoAtras = () => marco.volver();
  atender();
  if (!puente.android && q.has('ejemplo')) { if (!puente.tieneClave()) acciones.verEjemplo(); else if (!abierta() && enAbierto('demo')) acciones.abrirDemo(); }
  if (!puente.android) { window.app = { base: () => base, c: () => c, guardar, marco, reloj, puente, deB64 }; document.addEventListener('keydown', (e) => e.key === 'Escape' && marco.volver()); }
}
puente.listo().then(empezar);
