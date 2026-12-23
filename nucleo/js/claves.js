/** De una clave o de doce palabras a una llave de 256 bits. */
import { argon2idAsync } from '@noble/hashes/argon2.js';
import { generateMnemonic, validateMnemonic, mnemonicToEntropy } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/spanish.js';

/** 64 MB y tres vueltas: en un teléfono tarda un par de segundos, y probar millones de claves sale carísimo. */
export const COSTO = { m: 64 * 1024, t: 3, p: 1 };
export const LARGO_MINIMO = 8;

const codifica = new TextEncoder();
const normal = (x) => x.normalize('NFKC');

export async function derivar(clave, sal, costo = COSTO, progreso) {
  return argon2idAsync(codifica.encode(normal(clave)), sal, { ...costo, dkLen: 32, asyncTick: 30, onProgress: progreso });
}

export const palabrasNuevas = () => generateMnemonic(wordlist, 128).normalize('NFC');

/** Acepta mayúsculas, tildes puestas o no, y espacios de más. Devuelve las palabras exactas, o null si alguna no va. */
export function leerPalabras(texto) {
  const sinTilde = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const indice = (leerPalabras.indice ??= new Map(wordlist.map((w) => [sinTilde(w), w])));
  const lista = texto.trim().toLowerCase().split(/[\s,.;]+/).filter(Boolean).map((x) => indice.get(sinTilde(x)));
  if (lista.length !== 12 || lista.some((x) => !x)) return null;
  const frase = lista.join(' ').normalize('NFKD');
  return validateMnemonic(frase, wordlist) ? frase : null;
}

export const llaveDePalabras = (frase, sal, costo, progreso) => derivar(Array.from(mnemonicToEntropy(frase.normalize('NFKD'), wordlist), (b) => b.toString(16).padStart(2, '0')).join(''), sal, costo, progreso);

export function fuerza(clave) {
  if (clave.length < LARGO_MINIMO) return { sirve: false, dice: `Al menos ${LARGO_MINIMO} letras o números` };
  if (/^(\d+|(.)\2+)$/.test(clave) || /^(12345678|contraseña|password|qwertyui)/i.test(clave)) return { sirve: false, dice: 'Muy fácil de adivinar. Prueba con tres palabras juntas' };
  return { sirve: true, dice: clave.length >= 14 ? 'Muy buena' : 'Buena' };
}
