/** Los PDF que salen de la app: las doce palabras, la tarjeta para la billetera, el resumen para la cita y los papeles. */
import { crearPdf, leerLetra, medidaJpeg } from '../nucleo/js/pdf.js';
import { fechaCorta, fechaLarga, aFecha } from '../nucleo/js/fechas.js';
import { bonito } from '../nucleo/js/telefono.js';
import { reloj } from '../nucleo/js/reloj.js';
import { MEDIDAS } from './reglas/medidas.js';

const AZ = '#1450E0', RO = '#D0021B', GRIS = '#595959';
let letras;
const cargarLetras = async () => (letras ??= Object.fromEntries(await Promise.all([['titulo', 'titulo.ttf'], ['texto', 'texto.ttf'], ['negrita', 'texto-b.ttf']].map(async ([k, f]) => [k, leerLetra(new Uint8Array(await (await fetch(`fuentes/${f}`)).arrayBuffer()))]))));

const pagina = (p, f) => { const m = medidaJpeg(f), e = Math.min(595 / m.ancho, 842 / m.alto); p.hoja(m.ancho * e, m.alto * e).foto(f, 0, 0, m.ancho * e, m.alto * e); };
/** Una página por hoja escaneada, del tamaño de la hoja. */
export async function pdfDeHojas(titulo, fotos) {
  const p = crearPdf({ letras: await cargarLetras(), titulo });
  fotos.forEach((f) => pagina(p, f));
  return p.terminar();
}

export async function hojaDePalabras(palabras) {
  const p = crearPdf({ letras: await cargarLetras(), titulo: 'JJ Salud: doce palabras', ancho: 419.53, alto: 595.28 }).hoja();
  p.caja(34, 40, 52, 25, { relleno: AZ, radio: 12.5 }).caja(60, 42, 24, 21, { relleno: '#FFFFFF', radio: 10.5 });
  p.texto('Doce palabras de JJ Salud', 34, 106, { letra: 'titulo', tamano: 22 });
  let y = p.parrafo('Abren la app y sus copias si se olvida la clave. Guárdala donde guardas los papeles importantes, nunca en el teléfono ni en un chat.', 34, 128, 350, { letra: 'texto', tamano: 11.5 }) + 16;
  palabras.split(' ').forEach((w, i) => { const x = 34 + (i % 2) * 180, yy = y + Math.floor(i / 2) * 46; p.caja(x, yy, 168, 36, { linea: '#8C8C8C', radio: 8 }).texto(`${i + 1}.`, x + 12, yy + 23, { letra: 'texto', tamano: 11, color: GRIS }).texto(w, x + 36, yy + 23.5, { letra: 'negrita', tamano: 14 }); });
  p.texto(`Hecha el ${fechaLarga(reloj.hoy())}`, 34, 595.28 - 36, { letra: 'texto', tamano: 9.5, color: GRIS });
  return p.terminar();
}

/** Mide 85,6 por 54 mm, como una tarjeta de banco. Va sobre una hoja A4 con líneas para cortar. */
export async function hojaDeTarjeta(t) {
  const mm = 72 / 25.4, W = 85.6 * mm, H = 54 * mm, X = 60, Y = 90, p = crearPdf({ letras: await cargarLetras(), titulo: `Tarjeta de emergencia de ${t.nombre}` }).hoja();
  p.texto('Imprime al 100 %, sin ajustar a la página. Corta por la línea.', X, 62, { letra: 'texto', tamano: 11, color: GRIS });
  p.caja(X, Y, W, H, { linea: '#000000', grosor: 0.8, radio: 9 }).caja(X + 0.4, Y + 0.4, W - 0.8, 26, { relleno: RO, radio: 8.6 }).caja(X + 0.4, Y + 14, W - 0.8, 12.4, { relleno: RO });
  p.texto('En caso de emergencia', X + 12, Y + 17.5, { letra: 'negrita', tamano: 10.5, color: '#FFFFFF' });
  p.texto([t.nombre, t.edad].filter(Boolean).join(', '), X + 12, Y + 44, { letra: 'titulo', tamano: 14.5 });
  const avisar = [t.avisar, t.numero && bonito(t.numero)].filter(Boolean).join(': '), f = [['Sangre', t.sangre], ['Alergia', t.alergia], ['Toma', t.toma], ['Tiene', t.tiene]].filter(([, v]) => v), w = (W - 24) / 2;
  let y = Y + 56;
  for (let i = 0; i < f.length; i += 2) { let alto = 0; for (const [k, [n, v]] of [f[i], f[i + 1]].filter(Boolean).entries()) { const x = X + 12 + k * w; p.texto(n, x, y + 4, { letra: 'texto', tamano: 6.5, color: GRIS }); alto = Math.max(alto, p.parrafo(v, x, y + 13, w - 8, { letra: 'negrita', tamano: 8.6, interlinea: 1.12, maximo: 2 }) - y); } y += alto + 2; }
  if (avisar) { p.texto('Avisar a', X + 12, y + 4, { letra: 'texto', tamano: 6.5, color: GRIS }); p.parrafo(avisar, X + 12, y + 13, W - 24, { letra: 'negrita', tamano: 9.4, maximo: 1 }); }
  p.texto(`Escrita por la familia. Al día hasta el ${fechaLarga(t.alDia)}.`, X + 12, Y + H - 7, { letra: 'texto', tamano: 6.2, color: GRIS });
  return p.terminar();
}

/**
 * Una hoja para la cita. `partes`: [[título, [renglones]]]. `medidas`: [{ tipo, lista }] con la más nueva primero.
 * `fotos`: los exámenes que van detrás, uno por página.
 */
export async function hojaDeResumen({ quien, para, partes, medidas, preguntas, fotos = [] }) {
  const p = crearPdf({ letras: await cargarLetras(), titulo: `Resumen de ${quien}` }).hoja(), x = 50, W = 595.28 - 100, FIN = 800;
  p.caja(0, 0, 595.28, 16, { relleno: AZ });
  p.texto(quien, x, 66, { letra: 'titulo', tamano: 27 });
  p.texto(`Resumen${para ? ` para ${para}` : ''}, ${fechaLarga(reloj.hoy())}. Escrito por la familia con JJ Salud.`, x, 86, { letra: 'texto', tamano: 11, color: GRIS });
  let y = 116; const cortado = [];
  const titulo = (t) => { p.texto(t, x, y, { letra: 'negrita', tamano: 13.5 }); y += 17; };
  for (const [t, l] of partes) {
    if (y > FIN - 60) { cortado.push(t); continue; }
    titulo(t);
    for (const r of l) { if (y > FIN - 20) { cortado.push(t); break; } y = p.parrafo(r, x, y, W, { letra: 'texto', tamano: 11.5, interlinea: 1.32 }); }
    y += 11;
  }
  const g = medidas.filter((m) => m.lista.length);
  if (g.length && y < FIN - 90) {
    titulo('Medidas');
    const w = (W - 24) / 2; let fila = 0;
    g.forEach((m, i) => { if (i % 2 === 0) fila = y + Math.floor(i / 2) * 78; if (fila > FIN - 66) return void (i % 2 === 0 && cortado.push('Medidas')); trazo(p, m, x + (i % 2) * (w + 24), fila, w); });
    y += Math.ceil(g.length / 2) * 78 + 8;
  } else if (g.length) cortado.push('Medidas');
  if (preguntas.length) { if (y > FIN - 40) cortado.push('Preguntas'); else { titulo('Lo que quiere preguntar'); for (const q of preguntas) if (y < FIN) y = p.parrafo(q, x, y, W, { letra: 'texto', tamano: 11.5, interlinea: 1.32 }); } }
  p.texto(cortado.length ? 'No cupo todo: quedó fuera lo menos reciente.' : 'No es un informe médico: son los datos que anota la persona.', x, 822, { letra: 'texto', tamano: 9.5, color: GRIS });
  fotos.forEach((f) => pagina(p, f));
  return { pdf: await p.terminar(), cortado: [...new Set(cortado)] };
}

/** Una medida en el resumen: el último número grande y su línea al lado. */
function trazo(p, { tipo, lista }, x, y, w) {
  const T = MEDIDAS[tipo], u = lista[0], l = [...lista].slice(0, 24).reverse(), v = l.map((m) => m.valor), a = Math.min(...v), b = Math.max(...v), h = b - a || T.marca, t0 = l[0].cuando, dt = Math.max(1, l.at(-1).cuando - t0);
  p.texto(T.titulo, x, y + 8, { letra: 'texto', tamano: 10, color: GRIS }).texto(T.decir(u.valor, u.valor2), x, y + 27, { letra: 'titulo', tamano: 17 }).texto(fechaCorta(aFecha(u.cuando)), x, y + 41, { letra: 'texto', tamano: 9.5, color: GRIS });
  if (l.length > 1) { const X = (m) => x + 104 + ((w - 112) * (m.cuando - t0)) / dt, Y = (m) => y + 44 - (34 * (m.valor - a)) / h; p.linea(l.map((m) => [X(m), Y(m)]), { color: AZ, grosor: 1.8 }); l.forEach((m) => p.punto(X(m), Y(m), 2.4, AZ)); p.texto(`Desde el ${fechaCorta(aFecha(t0))}: ${T.corto(l[0].valor)}`, x + w, y + 60, { letra: 'texto', tamano: 9, color: GRIS, alinear: 'derecha' }); }
}
