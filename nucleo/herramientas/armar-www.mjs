/**
 * Arma la carpeta `www` de una app: junta el código, los estilos, las letras y solo los iconos que se usan.
 *   node nucleo/herramientas/armar-www.mjs <carpeta de la app> <salida>
 */
import { build } from 'esbuild';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { iconosUsados } from './iconos.mjs';

const [app, salida] = process.argv.slice(2).map((x) => resolve(x));
const nucleo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
rmSync(salida, { recursive: true, force: true });
mkdirSync(join(salida, 'fuentes'), { recursive: true });
const comun = { bundle: true, minify: true, format: 'iife', target: 'chrome100', charset: 'utf8', legalComments: 'none', logLevel: 'warning' };
const lista = iconosUsados(app);
await build({ ...comun, entryPoints: [join(app, 'src/app.js')], outfile: join(salida, 'app.js'), plugins: [{ name: 'iconos', setup(b) { b.onResolve({ filter: /^iconos$/ }, () => ({ path: 'iconos', namespace: 'iconos' })); b.onLoad({ filter: /.*/, namespace: 'iconos' }, () => ({ contents: JSON.stringify(lista), loader: 'json' })); } }] });
await build({ ...comun, entryPoints: [join(nucleo, 'js/obrero.js')], outfile: join(salida, 'obrero.js') });
writeFileSync(join(salida, 'estilo.css'), `${readFileSync(join(nucleo, 'estilo/base.css'), 'utf8')}\n${readFileSync(join(app, 'src/estilo.css'), 'utf8')}`);
for (const [de, a] of Object.entries(JSON.parse(readFileSync(join(app, 'letras.json'), 'utf8')))) cpSync(join(nucleo, 'fuentes', de), join(salida, 'fuentes', a));
cpSync(join(nucleo, 'LICENCIAS.txt'), join(salida, 'licencias.txt'));
if (existsSync(join(app, 'www'))) cpSync(join(app, 'www'), salida, { recursive: true });
console.log(`${Object.keys(lista).length} iconos, ${Math.round(statSync(join(salida, 'app.js')).size / 1024)} KB de código`);
