/**
 * Lo que solo el teléfono sabe hacer. Dentro del APK contesta Android; en un navegador, una imitación que guarda en
 * IndexedDB sin cifrar y sirve para mostrar la app y para las pruebas.
 */
import { aB64 } from './respaldo.js';

const CASA = 'https://appassets.androidplatform.net/';
const oyentes = {};
export const escuchar = (que, hacer) => { (oyentes[que] ??= []).push(hacer); };
const decir = (que, datos = {}) => { for (const f of oyentes[que] ?? []) f(datos); };
const esperar = (que, si = () => true) => new Promise((listo) => { const f = (d) => { if (!si(d)) return; oyentes[que] = oyentes[que].filter((x) => x !== f); listo(d); }; escuchar(que, f); });

export class SinEspacio extends Error { enEspanol = 'No hay espacio en el teléfono. Libera un poco e inténtalo otra vez'; }
export class ZonaCerrada extends Error { enEspanol = 'La app se cerró. Ábrela otra vez con tu clave'; }
const bien = (r) => { if (r === 'cerrado') throw new ZonaCerrada(); if (r) throw new SinEspacio(); };
const aBytes = async (b) => (b instanceof Uint8Array ? b : new Uint8Array(await b.arrayBuffer()));

function deAndroid(t) {
  window.telefonoDice = decir;
  const url = (nombre, zona = 'abierta') => `${CASA}datos/${zona}/${nombre}`;
  return {
    android: true,
    listo: async () => {},
    leer: (nombre, zona = 'abierta') => t.leer(zona, nombre) ?? null,
    guardar: (nombre, texto, zona = 'abierta') => bien(t.guardar(zona, nombre, texto)),
    guardarArchivo: async (nombre, b, zona = 'abierta') => bien(t.guardarB64(zona, nombre, aB64(await aBytes(b)))),
    url,
    bytes: async (nombre, zona) => { const r = await fetch(url(nombre, zona)); if (!r.ok) throw new Error(`No está ${nombre}`); return new Uint8Array(await r.arrayBuffer()); },
    borrar: (nombre, zona = 'abierta') => t.borrar(zona, nombre),
    lista: (zona = 'abierta') => JSON.parse(t.lista(zona)),
    hojasPdf: async (nombre, zona = 'abierta') => Array.from({ length: t.hojas(zona, nombre) }, (_, i) => `${CASA}pdf/${zona}/${nombre}/${i}`),
    copias: () => JSON.parse(t.copias()), volverACopia: (id) => t.volverACopia(id), ponerBoton: () => t.ponerBoton(),
    programar: (lista) => { const r = t.programar(JSON.stringify(lista)); if (r) throw new Error(r); },
    notas: () => JSON.parse(t.notas()),
    recogidas: (n) => t.recogidas(n),
    faltantes: () => JSON.parse(t.faltantes()),
    abrirAjuste: (cual) => t.abrirAjuste(cual),
    pedirAvisos: async () => { const e = esperar('permisos'); t.pedirAvisos(); await e; return !JSON.parse(t.faltantes()).includes('avisos'); },
    fotoDeAviso: async (nombre, b) => t.fotoDeAviso(nombre, b ? aB64(await aBytes(b)) : ''),
    avisoFijo: (si) => t.avisoFijo(si),
    llamar: (n) => t.llamar(n),
    abrirEnlace: (u) => t.abrirEnlace(u),
    compartir: async ({ nombre = '', tipo = 'text/plain', bytes, texto = '' }) => t.compartir(nombre, tipo, bytes ? aB64(await aBytes(bytes)) : '', texto),
    /** `escribir` llena el archivo por partes. Devuelve false si la persona no eligió dónde. */
    guardarComo: async (nombre, tipo, escribir) => {
      const e = esperar('documento'); t.guardarComo(nombre, tipo);
      if (!(await e).ok) return false;
      await escribir((b) => { if (t.escribir(aB64(b))) throw new SinEspacio(); });
      if (t.cerrarSalida()) throw new SinEspacio();
      return true;
    },
    vibrar: (p) => t.vibrar(JSON.stringify(p)),
    encendida: (si) => t.encendida(si),
    barra: (color, oscura) => t.barra(color, oscura),
    bloqueado: () => t.bloqueado(),
    soloEmergencia: () => t.soloEmergencia(),
    pedido: () => { const p = t.pedido(); return p ? JSON.parse(p) : null; },
    recibido: async (i) => new Blob([await (await fetch(`${CASA}recibido/${i}`)).arrayBuffer()]),
    version: () => t.version(),
    tieneClave: () => t.tieneClave(), abierto: () => t.abierto(), cerrar: () => { t.cerrar(); decir('cerrado'); },
    estrenar: (c, p) => t.estrenar(aB64(c), aB64(p)),
    abrirCon: (que, llave) => t.abrirCon(que, aB64(llave)),
    cambiarLlave: (que, llave) => t.cambiarLlave(que, aB64(llave)),
    hayHuella: () => t.hayHuella(), conHuella: () => t.conHuella(), sinHuella: () => t.sinHuella(),
    huella: async (para, titulo) => { const e = esperar('huella', (d) => d.para === para); t.huella(para, titulo); return e; },
    vaciar: async () => t.vaciar(),
  };
}

function deNavegador() {
  const mem = new Map(), urls = new Map(); let bd, agenda = [], notas = [], abierta = false;
  /** Imita a Android: sin la clave, la zona cerrada no se lee ni se escribe. Aquí no va cifrada, porque es solo una demostración. */
  const clave = (z, n) => { if (z === 'cerrada' && !abierta) throw new Error('La zona está cerrada'); return `${z}/${n}`; };
  const guardar = (k, v) => { mem.set(k, v); const u = urls.get(k); if (u) URL.revokeObjectURL(u); urls.delete(k); if (bd) { const s = bd.transaction('a', 'readwrite').objectStore('a'); if (v === undefined) s.delete(k); else s.put(v, k); } };
  const nada = () => {};
  const baja = (nombre, partes, tipo) => { const e = document.createElement('a'); e.href = URL.createObjectURL(new Blob(partes, { type: tipo })); e.download = nombre; e.click(); setTimeout(() => URL.revokeObjectURL(e.href), 10_000); };
  const registro = (window.__puente = { llamadas: [], agenda: () => agenda, sonar: (n) => notas.push(...n), oyentes });
  const anota = (que, ...x) => registro.llamadas.push([que, ...x]);
  return {
    android: false,
    listo: () => new Promise((ok) => {
      const p = indexedDB.open(document.documentElement.dataset.app ?? 'jj', 1);
      p.onupgradeneeded = () => p.result.createObjectStore('a');
      p.onerror = () => ok();
      p.onsuccess = () => { bd = p.result; const c = bd.transaction('a').objectStore('a').openCursor(); c.onsuccess = () => { const r = c.result; if (!r) return ok(); mem.set(r.key, r.value); r.continue(); }; };
    }),
    leer: (n, z = 'abierta') => mem.get(clave(z, n)) ?? null,
    guardar: (n, t, z = 'abierta') => guardar(clave(z, n), t),
    guardarArchivo: async (n, b, z = 'abierta') => guardar(clave(z, n), new Blob([b], { type: n.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg' })),
    url: (n, z = 'abierta') => { const k = clave(z, n); if (!urls.has(k) && mem.has(k)) urls.set(k, URL.createObjectURL(mem.get(k))); return urls.get(k) ?? 'data:,'; },
    bytes: async (n, z = 'abierta') => { const b = mem.get(clave(z, n)); if (!b) throw new Error(`No está ${n}`); return new Uint8Array(await b.arrayBuffer()); },
    borrar: (n, z = 'abierta') => { guardar(clave(z, n), undefined); mem.delete(clave(z, n)); },
    lista: (z = 'abierta') => clave(z, '') && Object.fromEntries([...mem].filter(([k]) => k.startsWith(`${z}/`)).map(([k, v]) => [k.slice(z.length + 1), v.size ?? v.length])),
    hojasPdf: async () => [],
    copias: () => [], volverACopia: nada, ponerBoton: () => false,
    programar: (l) => { agenda = l; }, notas: () => notas, recogidas: (n) => { notas = notas.slice(n); },
    faltantes: () => [], abrirAjuste: nada, pedirAvisos: async () => true, fotoDeAviso: nada, avisoFijo: nada,
    llamar: (n) => anota('llamar', n), abrirEnlace: (u) => { anota('enlace', u); return true; },
    compartir: async (x) => { anota('compartir', x.nombre, x.texto ?? '', x.bytes?.length ?? 0); if (x.bytes) baja(x.nombre, [x.bytes], x.tipo); },
    guardarComo: async (nombre, tipo, escribir) => { const p = []; await escribir((b) => p.push(b.slice())); registro.ultimo = new Blob(p); baja(nombre, p, tipo); return true; },
    vibrar: nada, encendida: nada, barra: nada, bloqueado: () => false, soloEmergencia: () => new URLSearchParams(location.search).has('emergencia'),
    pedido: () => null, recibido: async () => null, version: () => 'demostración',
    tieneClave: () => mem.has('envoltura/clave'), abierto: () => abierta, cerrar: () => { abierta = false; decir('cerrado'); },
    estrenar: (c, p) => { guardar('envoltura/clave', aB64(c)); guardar('envoltura/palabras', aB64(p)); abierta = true; },
    abrirCon: (que, llave) => (abierta = mem.get(`envoltura/${que}`) === aB64(llave)),
    cambiarLlave: (que, llave) => guardar(`envoltura/${que}`, aB64(llave)),
    hayHuella: () => false, conHuella: () => false, sinHuella: nada, huella: async () => ({ ok: true }),
    vaciar: () => { mem.clear(); urls.clear(); abierta = false; agenda = []; notas = []; return new Promise((ok) => { if (!bd) return ok(); const t = bd.transaction('a', 'readwrite'); t.objectStore('a').clear(); t.oncomplete = t.onabort = ok; }); },
  };
}

export const puente = window.Telefono ? deAndroid(window.Telefono) : deNavegador();
