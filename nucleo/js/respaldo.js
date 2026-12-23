/**
 * El archivo de respaldo: uno solo, cerrado con la clave de la persona o con sus doce palabras.
 *
 *   JJRESP1\n | largo de la cabecera | cabecera en JSON | bloque | bloque | … | bloque final
 *
 * Cada bloque va cifrado con AES-256-GCM. Su número y la huella de la cabecera entran en la firma, así que cambiar,
 * mover, repetir o cortar un pedazo hace que el archivo no abra. Se escribe y se lee por partes: mil fotos no caben
 * juntas en la memoria de un teléfono.
 */
import { derivar, llaveDePalabras, COSTO } from './claves.js';

const MARCA = 'JJRESP1\n', TROZO = 1024 * 1024;
const enc = new TextEncoder(), dec = new TextDecoder();

export class RespaldoInvalido extends Error {}
export const CLAVE_MALA = 'La clave no es la de este respaldo';
export const DAÑADO = 'El archivo está incompleto o dañado. Usa otra copia';

export const aB64 = (b) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
export const deB64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));

const importar = (llave) => crypto.subtle.importKey('raw', llave, 'AES-GCM', false, ['encrypt', 'decrypt']);
const azar = (n) => crypto.getRandomValues(new Uint8Array(n));
const u32 = (n) => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n); return b; };
const juntar = (...p) => { const r = new Uint8Array(p.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of p) { r.set(x, i); i += x.length; } return r; };

export async function cerrar(llave, datos, firma = new Uint8Array()) {
  const iv = azar(12);
  return juntar(iv, new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: firma }, await importar(llave), datos)));
}
export async function abrir(llave, cerrado, firma = new Uint8Array()) {
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: cerrado.subarray(0, 12), additionalData: firma }, await importar(llave), cerrado.subarray(12)));
}

/**
 * Lo que hace falta para respaldar sin volver a pedir la clave: las llaves que salen de ella y de las palabras.
 * Se guarda en el teléfono, cifrado; la clave no se guarda en ningún lado.
 */
export async function prepararLlaves({ clave, palabras, costo = COSTO }) {
  const sal = azar(16);
  return { costo, sal: aB64(sal), clave: aB64(await derivar(clave, sal, costo)), ...(palabras && { palabras: aB64(await llaveDePalabras(palabras, sal, costo)) }) };
}

/** `archivos`: [{ nombre, tamano, leer }] · `llaves`: de `prepararLlaves` · `escribir(bytes)` recibe el archivo por partes, en orden. */
export async function crearRespaldo({ app, archivos, llaves: de, escribir, progreso = () => {}, creado = new Date().toISOString() }) {
  const datos = azar(32), llaves = {};
  for (const k of ['clave', 'palabras']) if (de[k]) llaves[k] = aB64(await cerrar(deB64(de[k]), datos));
  const cabecera = enc.encode(JSON.stringify({ formato: 1, app, creado, archivos: archivos.length, derivacion: { alg: 'argon2id', ...de.costo, sal: de.sal }, llaves }));
  await escribir(juntar(enc.encode(MARCA), u32(cabecera.length), cabecera));
  const huella = new Uint8Array(await crypto.subtle.digest('SHA-256', cabecera)), total = archivos.reduce((s, a) => s + (a.tamano ?? 0), 0) || 1;
  let numero = 0, hechos = 0;
  const bloque = async (que, contenido) => {
    const c = await cerrar(datos, juntar(u32(que.length), que, contenido), juntar(huella, u32(numero++)));
    await escribir(juntar(u32(c.length), c));
  };
  for (const a of archivos) {
    const b = await a.leer(), partes = Math.max(1, Math.ceil(b.length / TROZO));
    for (let p = 0; p < partes; p++) await bloque(enc.encode(JSON.stringify({ nombre: a.nombre, parte: p, partes })), b.subarray(p * TROZO, (p + 1) * TROZO));
    hechos += b.length;
    progreso(Math.min(1, hechos / total));
  }
  await bloque(enc.encode(JSON.stringify({ fin: true, bloques: numero })), new Uint8Array());
}

/** Lee de una fuente que entrega bytes por partes. */
function lector(leer) {
  let guardado = new Uint8Array();
  return async (n) => {
    const partes = [guardado]; let hay = guardado.length;
    while (hay < n) { const x = await leer(Math.max(TROZO, n - hay)); if (!x?.length) throw new RespaldoInvalido(DAÑADO); partes.push(x); hay += x.length; }
    const todo = juntar(...partes);
    guardado = todo.subarray(n);
    return todo.subarray(0, n);
  };
}

export async function leerCabecera(tomar) {
  if (dec.decode(await tomar(MARCA.length)) !== MARCA) throw new RespaldoInvalido('Este archivo no es un respaldo de la app');
  const largo = new DataView((await tomar(4)).slice().buffer).getUint32(0);
  if (largo > 100_000) throw new RespaldoInvalido(DAÑADO);
  const cruda = (await tomar(largo)).slice();
  return { cruda, datos: JSON.parse(dec.decode(cruda)) };
}

/** `con`: { clave } o { palabras }. `alArchivo(nombre, bytes)` se llama con cada archivo completo y ya revisado. */
export async function abrirRespaldo({ app, leer, con, alArchivo, progreso = () => {} }) {
  const tomar = lector(leer), { cruda, datos: c } = await leerCabecera(tomar);
  if (c.formato !== 1) throw new RespaldoInvalido('El respaldo es de una versión más nueva. Actualiza la app primero');
  if (app && c.app !== app) throw new RespaldoInvalido('Este respaldo es de otra app');
  const sal = deB64(c.derivacion.sal), costo = { m: c.derivacion.m, t: c.derivacion.t, p: c.derivacion.p };
  if (con.palabras && !c.llaves.palabras) throw new RespaldoInvalido('Este respaldo no tiene palabras de recuperación');
  let llave;
  try {
    llave = con.palabras ? await abrir(await llaveDePalabras(con.palabras, sal, costo), deB64(c.llaves.palabras)) : await abrir(await derivar(con.clave, sal, costo), deB64(c.llaves.clave));
  } catch { throw new RespaldoInvalido(con.palabras ? 'Las palabras no son las de este respaldo' : CLAVE_MALA); }
  const huella = new Uint8Array(await crypto.subtle.digest('SHA-256', cruda));
  let partes = [], vistos = 0;
  for (let numero = 0; ; numero++) {
    const largo = new DataView((await tomar(4)).slice().buffer).getUint32(0);
    if (largo > TROZO + 10_000) throw new RespaldoInvalido(DAÑADO);
    let b;
    try { b = await abrir(llave, await tomar(largo), juntar(huella, u32(numero))); } catch (e) { throw e instanceof RespaldoInvalido ? e : new RespaldoInvalido(DAÑADO); }
    const n = new DataView(b.buffer, b.byteOffset).getUint32(0), que = JSON.parse(dec.decode(b.subarray(4, 4 + n)));
    if (que.fin) { if (que.bloques !== numero || vistos !== c.archivos) throw new RespaldoInvalido(DAÑADO); return { creado: c.creado, archivos: vistos }; }
    partes.push(b.subarray(4 + n));
    if (que.parte === que.partes - 1) { await alArchivo(que.nombre, juntar(...partes)); partes = []; vistos++; progreso(vistos / c.archivos); }
  }
}
