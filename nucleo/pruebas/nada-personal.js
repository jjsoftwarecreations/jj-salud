/**
 * En el código solo hay gente, mascotas y teléfonos inventados. Esto lo comprueba antes de publicar: busca celulares
 * de Ecuador que no terminen en ceros, cédulas y correos. Lo que sea propio de cada quien va en `.no-publicar`, una
 * palabra por línea y con sus mayúsculas: ese archivo no se sube.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DE_NADIE = [/\b09(?!\d0{7})\d{8}\b/, /\b09\d (?!000 0000)\d{3} \d{4}\b/, /\b[01]\d{8}-\d\b/, /[\w.]+@(gmail|hotmail|outlook|yahoo)\.\w+/i];
const NO_MIRA = new Set(['node_modules', 'build', 'dist', '.git', 'package-lock.json', '.no-publicar']);

export function buscarPersonal(raiz) {
  const lista = join(raiz, '.no-publicar'), malos = [...DE_NADIE], fallas = [];
  if (existsSync(lista)) for (const x of readFileSync(lista, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean)) malos.push(new RegExp(`(?<![\\p{L}\\d])${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])`, 'u'));
  (function ver(d) {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (NO_MIRA.has(n)) continue;
      if (statSync(p).isDirectory()) { ver(p); continue; }
      if (!/\.(js|mjs|md|html|css|json|java|xml|sh|py|yml|txt)$/.test(n)) continue;
      const texto = readFileSync(p, 'utf8');
      for (const m of malos) if (m.test(texto)) fallas.push(`${p}: ${m.exec(texto)[0]}`);
    }
  })(raiz);
  return fallas;
}
