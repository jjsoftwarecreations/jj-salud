/** Los iconos de Phosphor que de verdad usa una app: se buscan por su nombre en el código y no se lleva ninguno más. */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const nucleo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ESTILO = { r: ['regular', ''], b: ['bold', '-bold'], '': ['fill', '-fill'] };

function* archivos(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) yield* archivos(p);
    else if (p.endsWith('.js')) yield p;
  }
}

/** Cada texto del código que se llama como un icono. Sobran un par; faltar no falta ninguno. */
export function iconosUsados(app) {
  const iconos = [nucleo, resolve(nucleo, '..'), app].map((d) => join(d, 'node_modules/@phosphor-icons/core/assets')).find(existsSync);
  const lista = {};
  for (const f of [...archivos(join(nucleo, 'js')), ...archivos(join(app, 'src'))]) {
    for (const [, n, , e = ''] of readFileSync(f, 'utf8').matchAll(/['"`]([a-z][a-z0-9-]*)(:([rb]))?['"`]/g)) {
      const [c, fin] = ESTILO[e], ruta = join(iconos, c, `${n}${fin}.svg`);
      if (existsSync(ruta)) lista[n + (e && `:${e}`)] = /<svg[^>]*>(.*)<\/svg>/s.exec(readFileSync(ruta, 'utf8'))[1];
    }
  }
  return lista;
}
