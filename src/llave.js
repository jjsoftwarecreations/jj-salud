/**
 * La clave de la app. De ella (o de las doce palabras) sale una llave con Argon2id, y de esa, otra distinta que abre la
 * zona cerrada del teléfono. La primera se guarda dentro de la zona cerrada, para poder respaldar sin volver a pedirla.
 */
import { derivar, fuerza, leerPalabras, llaveDePalabras, palabrasNuevas, COSTO } from '../nucleo/js/claves.js';
import { aB64, deB64, prepararLlaves } from '../nucleo/js/respaldo.js';
import { puente } from '../nucleo/js/puente.js';
import { abrirDatos, ajustar, c, enAbierto, ponerAbierto } from './datos.js';

const costo = () => (new URLSearchParams(location.search).has('prueba') ? { m: 1024, t: 1, p: 1 } : COSTO);

/** Misma entrada, otro uso: la llave del respaldo no sirve para abrir el teléfono, ni al revés. */
async function deLaZona(llave) {
  const k = await crypto.subtle.importKey('raw', llave, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: new TextEncoder().encode('JJ Salud: zona cerrada') }, k, 256));
}

/** La zona cerrada nace con unas llaves: nuevas, o las que venían en un respaldo. */
export async function estrenarCon(llaves) {
  puente.estrenar(await deLaZona(deB64(llaves.clave)), await deLaZona(deB64(llaves.palabras)));
  ponerAbierto({ sal: llaves.sal, costo: llaves.costo });
}

/** Devuelve las doce palabras: es la única vez que existen. */
export async function crearClave(clave) {
  const palabras = palabrasNuevas(), llaves = await prepararLlaves({ clave, palabras: leerPalabras(palabras), costo: costo() });
  await estrenarCon(llaves);
  abrirDatos();
  ajustar('llaves', JSON.stringify(llaves));
  return palabras;
}

const abrirCon = async (que, llave) => { if (!puente.abrirCon(que, await deLaZona(llave))) return false; abrirDatos(); return true; };
export const abrirConClave = async (clave) => abrirCon('clave', await derivar(clave, deB64(enAbierto('sal')), enAbierto('costo')));
export const abrirConPalabras = async (frase) => abrirCon('palabras', await llaveDePalabras(frase, deB64(enAbierto('sal')), enAbierto('costo')));

/** Con la app ya abierta. Las doce palabras siguen siendo las mismas. */
export async function cambiarClave(clave) {
  const llaves = JSON.parse(c.ajuste('llaves')), nueva = await derivar(clave, deB64(llaves.sal), llaves.costo);
  puente.cambiarLlave('clave', await deLaZona(nueva));
  ajustar('llaves', JSON.stringify({ ...llaves, clave: aB64(nueva) }));
}
export { fuerza, leerPalabras };
