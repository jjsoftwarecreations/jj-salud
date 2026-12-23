/**
 * Encuentra una hoja en una foto y la endereza. Trabaja con píxeles sueltos (`{ ancho, alto, px }`, RGBA), sin pantalla,
 * para poder probarlo aparte.
 */
const LADO = 320;

/** Reduce a gris y a un tamaño chico: para buscar bordes sobra. */
function achicar({ ancho, alto, px }) {
  const e = Math.max(1, Math.max(ancho, alto) / LADO), paso = e >= 3 ? 2 : 1, w = Math.floor(ancho / e), h = Math.floor(alto / e), g = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0, n = 0;
    for (let v = Math.floor(y * e); v < Math.min(alto, (y + 1) * e); v += paso) for (let u = Math.floor(x * e); u < Math.min(ancho, (x + 1) * e); u += paso) { const i = (v * ancho + u) * 4; s += px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114; n++; }
    g[y * w + x] = s / Math.max(1, n);
  }
  return { w, h, g, e };
}

function difuminar(g, w, h) {
  const k = [0.0625, 0.25, 0.375, 0.25, 0.0625], a = new Float32Array(g.length), b = new Float32Array(g.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = -2; i <= 2; i++) s += k[i + 2] * g[y * w + Math.min(w - 1, Math.max(0, x + i))]; a[y * w + x] = s; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = -2; i <= 2; i++) s += k[i + 2] * a[Math.min(h - 1, Math.max(0, y + i)) * w + x]; b[y * w + x] = s; }
  return b;
}

/** Borra letras y renglones: agranda lo claro y lo vuelve a achicar. Queda la hoja lisa, con sus bordes en su sitio. */
function alisar(g, w, h, r = 4) {
  const pasa = (o, mejor) => {
    const a = new Float32Array(o.length), b = new Float32Array(o.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = o[y * w + x]; for (let i = Math.max(0, x - r); i <= Math.min(w - 1, x + r); i++) v = mejor(v, o[y * w + i]); a[y * w + x] = v; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = a[y * w + x]; for (let i = Math.max(0, y - r); i <= Math.min(h - 1, y + r); i++) v = mejor(v, a[i * w + x]); b[y * w + x] = v; }
    return b;
  };
  return pasa(pasa(g, Math.max), Math.min);
}

/** Bordes con su dirección, dejando solo la cresta de cada uno. */
function bordes(g, w, h) {
  const gx = new Float32Array(g.length), gy = new Float32Array(g.length), m = new Float32Array(g.length);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, a = g[i - w - 1], b = g[i - w], c = g[i - w + 1], d = g[i - 1], f = g[i + 1], p = g[i + w - 1], q = g[i + w], r = g[i + w + 1];
    gx[i] = c + 2 * f + r - a - 2 * d - p; gy[i] = p + 2 * q + r - a - 2 * b - c; m[i] = Math.hypot(gx[i], gy[i]);
  }
  const orden = Array.from(m).filter((v) => v > 0).sort((a, b) => a - b), corte = Math.max(24, orden[Math.floor(orden.length * 0.88)] ?? 0), puntos = [];
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const i = y * w + x; if (m[i] < corte) continue;
    const ang = Math.atan2(gy[i], gx[i]), dx = Math.round(Math.cos(ang)), dy = Math.round(Math.sin(ang));
    if (m[i] >= m[i + dy * w + dx] && m[i] >= m[i - dy * w - dx]) puntos.push([x, y, ang, m[i]]);
  }
  return puntos;
}

/** Rectas más votadas (Hough). Cada punto vota solo cerca de su propia dirección. */
function rectas(puntos, w, h) {
  const PASOS = 180, diag = Math.ceil(Math.hypot(w, h)), votos = new Float32Array(PASOS * (2 * diag + 1));
  for (const [x, y, ang, m] of puntos) {
    const c = ((ang * PASOS) / Math.PI + PASOS * 2) % PASOS, peso = Math.min(1, m / 160);
    for (let d = -3; d <= 3; d++) { const t = (Math.round(c + d) + PASOS) % PASOS, a = (t * Math.PI) / PASOS, r = Math.round(x * Math.cos(a) + y * Math.sin(a)) + diag; votos[t * (2 * diag + 1) + r] += peso * (1 - Math.abs(d) * 0.15); }
  }
  const lista = [], paso = 2 * diag + 1;
  for (let k = 0; k < 24; k++) {
    let mejor = 0, i = -1; for (let j = 0; j < votos.length; j++) if (votos[j] > mejor) { mejor = votos[j]; i = j; }
    if (i < 0 || mejor < Math.min(w, h) * 0.1) break;
    const t = Math.floor(i / paso), r = (i % paso) - diag; lista.push({ a: (t * Math.PI) / PASOS, r, votos: mejor });
    for (let dt = -8; dt <= 8; dt++) for (let dr = -9; dr <= 9; dr++) { let tt = t + dt, rr = r + dr; if (tt < 0) { tt += PASOS; rr = -r + dr; } else if (tt >= PASOS) { tt -= PASOS; rr = -r + dr; } const j = tt * paso + rr + diag; if (rr + diag >= 0 && rr + diag < paso) votos[j] = 0; }
  }
  return lista;
}

const cruce = (p, q) => { const d = Math.cos(p.a) * Math.sin(q.a) - Math.sin(p.a) * Math.cos(q.a); return Math.abs(d) < 0.2 ? null : [(p.r * Math.sin(q.a) - q.r * Math.sin(p.a)) / d, (q.r * Math.cos(p.a) - p.r * Math.cos(q.a)) / d]; };
const area = (c) => Math.abs(c.reduce((s, [x, y], i) => { const [u, v] = c[(i + 1) % 4]; return s + x * v - u * y; }, 0)) / 2;

/** Ordena las esquinas: arriba izquierda, arriba derecha, abajo derecha, abajo izquierda. */
export function ordenar(c) {
  const [mx, my] = [0, 1].map((k) => c.reduce((s, p) => s + p[k], 0) / 4), o = [...c].sort((a, b) => Math.atan2(a[1] - my, a[0] - mx) - Math.atan2(b[1] - my, b[0] - mx));
  const i = o.reduce((m, p, j) => (p[0] + p[1] < o[m][0] + o[m][1] ? j : m), 0);
  return [0, 1, 2, 3].map((k) => o[(i + k) % 4]);
}

/** Las cuatro esquinas de la hoja, en píxeles de la foto, o null si no se ve clara. */
export function buscarHoja(foto) {
  const { w, h, g, e } = achicar(foto), liso = difuminar(alisar(g, w, h), w, h), puntos = bordes(liso, w, h), lineas = rectas(puntos, w, h);
  const cerca = new Uint8Array(w * h); for (const [x, y] of puntos) for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < w && Y < h) cerca[Y * w + X] = 1; }
  const apoyo = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); let s = 0; for (let i = 0; i <= n; i++) { const x = Math.round(a[0] + ((b[0] - a[0]) * i) / n), y = Math.round(a[1] + ((b[1] - a[1]) * i) / n); if (x >= 0 && y >= 0 && x < w && y < h && cerca[y * w + x]) s++; } return s / (n + 1); };
  /** Qué tan distinto es lo de adentro de lo de afuera a lo largo de un lado: en un borde de verdad, siempre para el mismo lado. */
  const salto = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; let s = 0, n = 0; for (let i = 0.08; i < 0.93; i += 0.05) { const x = a[0] + (b[0] - a[0]) * i, y = a[1] + (b[1] - a[1]) * i, p = [x + nx * 5, y + ny * 5], q = [x - nx * 5, y - ny * 5]; if ([p, q].some(([u, v]) => u < 0 || v < 0 || u > w - 1 || v > h - 1)) continue; s += liso[Math.round(p[1]) * w + Math.round(p[0])] - liso[Math.round(q[1]) * w + Math.round(q[0])]; n++; } return n > 4 ? Math.abs(s / n) : 12; };
  const dif = (p, q) => { const d = Math.abs(p.a - q.a) % Math.PI; return Math.min(d, Math.PI - d); };
  let mejor = null;
  for (let i = 0; i < lineas.length; i++) for (let j = i + 1; j < lineas.length; j++) {
    if (dif(lineas[i], lineas[j]) > 0.5) continue;
    for (let k = 0; k < lineas.length; k++) { if (dif(lineas[i], lineas[k]) < 0.9) continue; for (let l = k + 1; l < lineas.length; l++) {
      if (dif(lineas[k], lineas[l]) > 0.5) continue;
      const c = [cruce(lineas[i], lineas[k]), cruce(lineas[k], lineas[j]), cruce(lineas[j], lineas[l]), cruce(lineas[l], lineas[i])];
      if (c.some((p) => !p || p[0] < -w * 0.06 || p[1] < -h * 0.06 || p[0] > w * 1.06 || p[1] > h * 1.06)) continue;
      const A = area(c) / (w * h); if (A < 0.12) continue;
      const lados = c.map((p, z) => apoyo(p, c[(z + 1) % 4])), minimo = Math.min(...lados); if (minimo < 0.35) continue;
      const flojo = Math.min(...c.map((p, z) => salto(p, c[(z + 1) % 4]))); if (flojo < 7) continue;
      const nota = (lados.reduce((s, x) => s + x, 0) / 4) * 0.7 + minimo * 0.3 + Math.sqrt(A) * 1.1 + Math.min(1, flojo / 25) * 0.4;
      if (!mejor || nota > mejor.nota) mejor = { nota, c };
    } }
  }
  return mejor && ordenar(mejor.c).map(([x, y]) => [Math.min(foto.ancho - 1, Math.max(0, x * e)), Math.min(foto.alto - 1, Math.max(0, y * e))]);
}

/** Resuelve la transformación que lleva el rectángulo de salida a las cuatro esquinas. */
function perspectiva(w, h, c) {
  const de = [[0, 0], [w, 0], [w, h], [0, h]], A = [];
  de.forEach(([x, y], i) => { const [u, v] = c[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); });
  for (let i = 0; i < 8; i++) {
    let p = i; for (let f = i + 1; f < 8; f++) if (Math.abs(A[f][i]) > Math.abs(A[p][i])) p = f;
    [A[i], A[p]] = [A[p], A[i]];
    for (let f = 0; f < 8; f++) if (f !== i) { const k = A[f][i] / A[i][i]; for (let j = i; j < 9; j++) A[f][j] -= k * A[i][j]; }
  }
  return A.map((f, i) => f[8] / f[i]);
}

/** El tamaño de la hoja ya derecha: el largo real de sus lados, sin pasar de `maximo`. */
export function medidaDerecha(c, maximo = 1600) {
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), w = Math.max(d(c[0], c[1]), d(c[3], c[2])), h = Math.max(d(c[0], c[3]), d(c[1], c[2])), e = Math.min(1, maximo / Math.max(w, h));
  return { ancho: Math.max(1, Math.round(w * e)), alto: Math.max(1, Math.round(h * e)) };
}

export function enderezar(foto, esquinas, maximo) {
  const { ancho, alto } = medidaDerecha(esquinas, maximo), m = perspectiva(ancho, alto, esquinas), px = new Uint8ClampedArray(ancho * alto * 4), o = foto.px, W = foto.ancho, H = foto.alto;
  for (let y = 0, k = 0; y < alto; y++) for (let x = 0; x < ancho; x++, k += 4) {
    const z = m[6] * x + m[7] * y + 1, u = Math.min(W - 1.001, Math.max(0, (m[0] * x + m[1] * y + m[2]) / z)), v = Math.min(H - 1.001, Math.max(0, (m[3] * x + m[4] * y + m[5]) / z));
    const a = u | 0, b = v | 0, fx = u - a, fy = v - b, i = (b * W + a) * 4, j = i + W * 4;
    for (let c = 0; c < 3; c++) px[k + c] = (o[i + c] * (1 - fx) + o[i + 4 + c] * fx) * (1 - fy) + (o[j + c] * (1 - fx) + o[j + 4 + c] * fx) * fy;
    px[k + 3] = 255;
  }
  return { ancho, alto, px };
}

/** Papel blanco y tinta oscura: estira los tonos por zonas, sin quemar los sellos de color. */
export function aclarar(foto) {
  const { ancho: w, alto: h, px } = foto, Z = 24, nx = Math.ceil(w / Z), ny = Math.ceil(h / Z), fondo = new Float32Array(nx * ny), sal = new Uint8ClampedArray(px);
  for (let zy = 0; zy < ny; zy++) for (let zx = 0; zx < nx; zx++) { const l = []; for (let y = zy * Z; y < Math.min(h, (zy + 1) * Z); y += 3) for (let x = zx * Z; x < Math.min(w, (zx + 1) * Z); x += 3) { const i = (y * w + x) * 4; l.push(Math.max(px[i], px[i + 1], px[i + 2])); } l.sort((a, b) => a - b); fondo[zy * nx + zx] = l[Math.floor(l.length * 0.85)] || 1; }
  const global = [...fondo].sort((a, b) => a - b)[Math.floor(fondo.length * 0.7)];
  for (let i = 0; i < fondo.length; i++) fondo[i] = Math.max(fondo[i], global * 0.55);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fx = Math.min(nx - 1.001, Math.max(0, x / Z - 0.5)), fy = Math.min(ny - 1.001, Math.max(0, y / Z - 0.5)), a = fx | 0, b = fy | 0, u = fx - a, v = fy - b, b2 = Math.min(ny - 1, b + 1), a2 = Math.min(nx - 1, a + 1);
    const f = (fondo[b * nx + a] * (1 - u) + fondo[b * nx + a2] * u) * (1 - v) + (fondo[b2 * nx + a] * (1 - u) + fondo[b2 * nx + a2] * u) * v, i = (y * w + x) * 4, k = 248 / f;
    for (let c = 0; c < 3; c++) { const t = Math.min(255, px[i + c] * k) / 255; sal[i + c] = 255 * (t < 0.5 ? t * (0.72 + 0.56 * t) : t); }
  }
  return { ancho: w, alto: h, px: sal };
}
