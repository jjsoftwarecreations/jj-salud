/**
 * Arma la demostración para el navegador en `dist/`: la página de presentación y, adentro, la misma app del teléfono.
 *   node nucleo/herramientas/armar-sitio.mjs <carpeta de la app>
 */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = resolve(process.argv[2] ?? '.'), nucleo = resolve(dirname(fileURLToPath(import.meta.url)), '..'), dist = join(app, 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, 'fuentes'), { recursive: true });
execFileSync(process.execPath, [join(nucleo, 'herramientas/armar-www.mjs'), app, join(dist, 'app')], { stdio: 'inherit' });
cpSync(join(app, 'sitio'), dist, { recursive: true });
cpSync(join(nucleo, 'estilo/sitio.css'), join(dist, 'sitio.css'));
cpSync(join(nucleo, 'js/sitio.js'), join(dist, 'sitio.js'));
for (const f of ['titulo.woff2', 'texto.woff2']) if (existsSync(join(dist, 'app/fuentes', f))) cpSync(join(dist, 'app/fuentes', f), join(dist, 'fuentes', f));
console.log('dist/ lista');
