/**
 * Escribe PDF sin bibliotecas: texto con las letras de la app, líneas, cajas y fotos JPEG.
 * Las medidas van en puntos (72 por pulgada) desde la esquina de arriba a la izquierda.
 */
const enc = new TextEncoder();
/** Letras que existen en WinAnsi pero no coinciden con su número en Unicode. */
const ESPECIALES = { '€': 128, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '…': 133 };
const codigo = (c) => { const n = c.codePointAt(0); return n < 256 ? n : ESPECIALES[c] ?? 63; };
const num = (n) => String(Math.round(n * 100) / 100);

/** Lee de un .ttf solo lo que hace falta: anchos, medidas y qué dibujo toca a cada letra. */
export function leerLetra(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), tablas = {};
  for (let i = 0, n = v.getUint16(4); i < n; i++) { const p = 12 + i * 16; tablas[String.fromCharCode(...bytes.subarray(p, p + 4))] = v.getUint32(p + 8); }
  const upm = v.getUint16(tablas.head + 18), sube = v.getInt16(tablas.hhea + 4), baja = v.getInt16(tablas.hhea + 6), nh = v.getUint16(tablas.hhea + 34);
  const caja = [0, 2, 4, 6].map((d) => Math.round((v.getInt16(tablas.head + 36 + d) * 1000) / upm));
  let sub = 0;
  for (let i = 0, n = v.getUint16(tablas.cmap + 2); i < n; i++) { const o = tablas.cmap + v.getUint32(tablas.cmap + 4 + i * 8 + 4); if (v.getUint16(o) === 4) sub = o; }
  const seg = v.getUint16(sub + 6) / 2, fin = sub + 14, ini = fin + seg * 2 + 2, delta = ini + seg * 2, rango = delta + seg * 2;
  const dibujo = (c) => {
    for (let i = 0; i < seg; i++) {
      if (c > v.getUint16(fin + i * 2)) continue;
      const a = v.getUint16(ini + i * 2);
      if (c < a) return 0;
      const r = v.getUint16(rango + i * 2);
      return r ? v.getUint16(rango + i * 2 + r + (c - a) * 2) : (c + v.getInt16(delta + i * 2)) & 0xffff;
    }
    return 0;
  };
  const deCodigo = Object.fromEntries(Object.entries(ESPECIALES).map(([c, n]) => [n, c.codePointAt(0)]));
  const anchos = Array.from({ length: 224 }, (_, i) => { const g = dibujo(deCodigo[i + 32] ?? i + 32); return Math.round((v.getUint16(tablas.hmtx + Math.min(g, nh - 1) * 4) * 1000) / upm); });
  return { bytes, anchos, sube: Math.round((sube * 1000) / upm), baja: Math.round((baja * 1000) / upm), caja };
}

export const medidaJpeg = (b) => {
  for (let i = 2; i < b.length;) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { alto: b[i + 5] * 256 + b[i + 6], ancho: b[i + 7] * 256 + b[i + 8], colores: b[i + 9] };
    i += 2 + b[i + 2] * 256 + b[i + 3];
  }
  throw new Error('No es un JPEG');
};

async function comprimir(b) {
  const s = new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

/** `letras`: { nombre: leerLetra(bytes) }. */
export function crearPdf({ letras, titulo = '', ancho = 595.28, alto = 841.89 }) {
  const paginas = [], fotos = [];
  let hoja;
  const color = (c) => [1, 3, 5].map((i) => num(parseInt(c.slice(i, i + 2), 16) / 255)).join(' ');
  const y = (v) => num(hoja.alto - v);
  const nombres = Object.keys(letras);
  const anchoDe = (texto, letra, tamano) => [...texto].reduce((s, c) => s + letras[letra].anchos[codigo(c) - 32], 0) * tamano / 1000;

  const pdf = {
    hoja(w = ancho, h = alto) { hoja = { ancho: w, alto: h, dentro: [], fotos: new Set() }; paginas.push(hoja); return pdf; },
    get ancho() { return hoja.ancho; }, get alto() { return hoja.alto; },
    anchoDe,
    texto(t, x, yy, { letra = nombres[0], tamano = 11, color: c = '#000000', alinear = 'izquierda' } = {}) {
      const s = String(t), w = alinear === 'izquierda' ? 0 : anchoDe(s, letra, tamano) * (alinear === 'centro' ? 0.5 : 1);
      const crudo = [...s].map((x2) => { const k = codigo(x2); return k === 40 || k === 41 || k === 92 ? `\\${String.fromCharCode(k)}` : k < 32 || k > 126 ? `\\${k.toString(8).padStart(3, '0')}` : String.fromCharCode(k); }).join('');
      hoja.dentro.push(`BT ${color(c)} rg /F${nombres.indexOf(letra)} ${num(tamano)} Tf ${num(x - w)} ${y(yy)} Td (${crudo}) Tj ET`);
      return pdf;
    },
    /** Parte el texto en renglones que caben. Devuelve la altura donde terminó. */
    parrafo(t, x, yy, w, { interlinea = 1.35, maximo = Infinity, ...o } = {}) {
      const { letra = nombres[0], tamano = 11 } = o;
      for (const r of pdf.renglones(t, w, letra, tamano).slice(0, maximo)) { pdf.texto(r, x, yy, o); yy += tamano * interlinea; }
      return yy;
    },
    renglones(t, w, letra = nombres[0], tamano = 11) {
      const salida = [];
      for (const linea of String(t).split('\n')) {
        let r = '';
        for (const p of linea.split(/\s+/)) { const con = r ? `${r} ${p}` : p; if (r && anchoDe(con, letra, tamano) > w) { salida.push(r); r = p; } else r = con; }
        salida.push(r);
      }
      return salida;
    },
    caja(x, yy, w, h, { relleno, linea, grosor = 1, radio = 0 } = {}) {
      const r = Math.min(radio, w / 2, h / 2), k = r * 0.5523, X = x + w, Y = yy + h;
      const p = r ? `${num(x + r)} ${y(yy)} m ${num(X - r)} ${y(yy)} l ${num(X - r + k)} ${y(yy)} ${num(X)} ${y(yy + r - k)} ${num(X)} ${y(yy + r)} c ${num(X)} ${y(Y - r)} l ${num(X)} ${y(Y - r + k)} ${num(X - r + k)} ${y(Y)} ${num(X - r)} ${y(Y)} c ${num(x + r)} ${y(Y)} l ${num(x + r - k)} ${y(Y)} ${num(x)} ${y(Y - r + k)} ${num(x)} ${y(Y - r)} c ${num(x)} ${y(yy + r)} l ${num(x)} ${y(yy + r - k)} ${num(x + r - k)} ${y(yy)} ${num(x + r)} ${y(yy)} c h` : `${num(x)} ${y(Y)} ${num(w)} ${num(h)} re`;
      hoja.dentro.push(`q ${relleno ? `${color(relleno)} rg ` : ''}${linea ? `${color(linea)} RG ${num(grosor)} w ` : ''}${p} ${relleno && linea ? 'B' : relleno ? 'f' : 'S'} Q`);
      return pdf;
    },
    linea(puntos, { color: c = '#000000', grosor = 1 } = {}) {
      hoja.dentro.push(`q ${color(c)} RG ${num(grosor)} w 1 J 1 j ${puntos.map(([a, b], i) => `${num(a)} ${y(b)} ${i ? 'l' : 'm'}`).join(' ')} S Q`);
      return pdf;
    },
    punto(x, yy, r, c = '#000000') { return pdf.caja(x - r, yy - r, r * 2, r * 2, { relleno: c, radio: r }); },
    /** Pone una foto JPEG recortada para llenar la caja, o completa adentro. */
    foto(jpeg, x, yy, w, h, { llenar = true, radio = 0 } = {}) {
      let i = fotos.findIndex((f) => f.jpeg === jpeg);
      if (i < 0) i = fotos.push({ jpeg, ...medidaJpeg(jpeg) }) - 1;
      const f = fotos[i], e = (llenar ? Math.max : Math.min)(w / f.ancho, h / f.alto), fw = f.ancho * e, fh = f.alto * e;
      hoja.fotos.add(i);
      const r = Math.min(radio, w / 2, h / 2), k = r * 0.5523, X = x + w, Y = yy + h;
      const recorte = r ? `${num(x + r)} ${y(yy)} m ${num(X - r)} ${y(yy)} l ${num(X - r + k)} ${y(yy)} ${num(X)} ${y(yy + r - k)} ${num(X)} ${y(yy + r)} c ${num(X)} ${y(Y - r)} l ${num(X)} ${y(Y - r + k)} ${num(X - r + k)} ${y(Y)} ${num(X - r)} ${y(Y)} c ${num(x + r)} ${y(Y)} l ${num(x + r - k)} ${y(Y)} ${num(x)} ${y(Y - r + k)} ${num(x)} ${y(Y - r)} c ${num(x)} ${y(yy + r)} l ${num(x)} ${y(yy + r - k)} ${num(x + r - k)} ${y(yy)} ${num(x + r)} ${y(yy)} c h` : `${num(x)} ${y(Y)} ${num(w)} ${num(h)} re`;
      hoja.dentro.push(`q ${recorte} W n ${num(fw)} 0 0 ${num(fh)} ${num(x + (w - fw) / 2)} ${num(hoja.alto - (yy + (h + fh) / 2))} cm /I${i} Do Q`);
      return pdf;
    },
    async terminar() {
      const partes = [], lugares = []; let largo = 0;
      const echar = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; partes.push(b); largo += b.length; };
      const objeto = (n, ...cuerpo) => { lugares[n] = largo; echar(`${n} 0 obj\n`); cuerpo.forEach(echar); echar('\nendobj\n'); };
      const flujo = async (n, dic, b) => { const z = await comprimir(b); objeto(n, `<< ${dic} /Length ${z.length} /Filter /FlateDecode >>\nstream\n`, z, '\nendstream'); };
      echar(new Uint8Array([...enc.encode('%PDF-1.5\n%'), 0xe2, 0xe3, 0xcf, 0xd3, 10]));
      let sig = 4; const idLetra = nombres.map(() => { const n = sig; sig += 3; return n; }), idFoto = fotos.map(() => sig++), idHoja = paginas.map(() => { const n = sig; sig += 2; return n; });
      objeto(1, `<< /Type /Catalog /Pages 2 0 R /Lang (es) /ViewerPreferences << /DisplayDocTitle true >> >>`);
      objeto(2, `<< /Type /Pages /Count ${paginas.length} /Kids [${idHoja.map((n) => `${n} 0 R`).join(' ')}] >>`);
      const hex = [...titulo].map((c) => c.charCodeAt(0).toString(16).padStart(4, '0')).join('');
      objeto(3, `<< /Title <FEFF${hex}> /Producer (JJ Software Creations) >>`);
      for (const [i, n] of nombres.entries()) {
        const l = letras[n], id = idLetra[i], ps = `JJ${n.replace(/\W/g, '')}`;
        objeto(id, `<< /Type /Font /Subtype /TrueType /BaseFont /${ps} /Encoding /WinAnsiEncoding /FirstChar 32 /LastChar 255 /Widths [${l.anchos.join(' ')}] /FontDescriptor ${id + 1} 0 R >>`);
        objeto(id + 1, `<< /Type /FontDescriptor /FontName /${ps} /Flags 32 /FontBBox [${l.caja.join(' ')}] /ItalicAngle 0 /Ascent ${l.sube} /Descent ${l.baja} /CapHeight ${Math.round(l.sube * 0.75)} /StemV 80 /FontFile2 ${id + 2} 0 R >>`);
        await flujo(id + 2, `/Length1 ${l.bytes.length}`, l.bytes);
      }
      for (const [i, f] of fotos.entries()) objeto(idFoto[i], `<< /Type /XObject /Subtype /Image /Width ${f.ancho} /Height ${f.alto} /ColorSpace /${f.colores === 1 ? 'DeviceGray' : 'DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode /Length ${f.jpeg.length} >>\nstream\n`, f.jpeg, '\nendstream');
      for (const [i, p] of paginas.entries()) {
        objeto(idHoja[i], `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(p.ancho)} ${num(p.alto)}] /Contents ${idHoja[i] + 1} 0 R /Resources << /Font << ${nombres.map((_, j) => `/F${j} ${idLetra[j]} 0 R`).join(' ')} >> /XObject << ${[...p.fotos].map((j) => `/I${j} ${idFoto[j]} 0 R`).join(' ')} >> >> >>`);
        await flujo(idHoja[i] + 1, '', enc.encode(p.dentro.join('\n')));
      }
      const xref = largo;
      echar(`xref\n0 ${sig}\n0000000000 65535 f \n${lugares.slice(1).map((l) => `${String(l).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${sig} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
      const r = new Uint8Array(largo); let i = 0; for (const b of partes) { r.set(b, i); i += b.length; }
      return r;
    },
  };
  return pdf;
}
