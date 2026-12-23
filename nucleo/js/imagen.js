/** Fotos: abrirlas derechas, achicarlas y pasar de píxeles a JPEG. */
/** Sale derecha sola. No hay que pedirlo: antes de Chrome 112 esa opción tenía otro nombre, y ponerla hacía fallar la foto. */
export const abrirImagen = (blob) => createImageBitmap(blob);

export function lienzo(ancho, alto) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(ancho)); c.height = Math.max(1, Math.round(alto));
  return [c, c.getContext('2d', { willReadFrequently: true })];
}

export const aJpeg = (c, calidad = 0.86) => new Promise((listo, no) => c.toBlob((b) => (b ? listo(b) : no(new Error('sin foto'))), 'image/jpeg', calidad));

export async function achicar(imagen, maximo = 1600, calidad) {
  const e = Math.min(1, maximo / Math.max(imagen.width, imagen.height)), [c, x] = lienzo(imagen.width * e, imagen.height * e);
  x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(imagen, 0, 0, c.width, c.height);
  return aJpeg(c, calidad);
}

/** Cuadrada y chica, para listas y círculos. `foco`: dónde está lo importante, de 0 a 1. */
export async function miniatura(imagen, lado = 360, [fx, fy] = [0.5, 0.42]) {
  const l = Math.min(imagen.width, imagen.height), [c, x] = lienzo(lado, lado);
  x.imageSmoothingQuality = 'high';
  x.drawImage(imagen, (imagen.width - l) * fx, (imagen.height - l) * fy, l, l, 0, 0, lado, lado);
  return aJpeg(c, 0.84);
}

/** Un lienzo con la imagen, sin pasar de `maximo` por lado. */
export function enLienzo(imagen, maximo = 2600) {
  const e = Math.min(1, maximo / Math.max(imagen.width, imagen.height)), [c, x] = lienzo(imagen.width * e, imagen.height * e);
  x.imageSmoothingQuality = 'high'; x.drawImage(imagen, 0, 0, c.width, c.height);
  return c;
}

export function aPixeles(imagen, maximo = 2600) {
  const w = imagen.videoWidth || imagen.width, h = imagen.videoHeight || imagen.height, e = Math.min(1, maximo / Math.max(w, h)), [c, x] = lienzo(w * e, h * e);
  x.drawImage(imagen, 0, 0, c.width, c.height);
  return { ancho: c.width, alto: c.height, px: x.getImageData(0, 0, c.width, c.height).data };
}

export function dePixeles({ ancho, alto, px }) {
  const [c, x] = lienzo(ancho, alto);
  x.putImageData(new ImageData(px, ancho, alto), 0, 0);
  return c;
}

/** El contorno de una foto en blanco sobre transparente: la silueta para repetir el encuadre. */
export function contorno(imagen, ancho = 360) {
  const [c, x] = lienzo(ancho, (ancho * imagen.height) / imagen.width), w = c.width, h = c.height;
  x.filter = 'blur(2px)'; x.drawImage(imagen, 0, 0, w, h);
  const o = x.getImageData(0, 0, w, h), g = new Float32Array(w * h), m = new Float32Array(w * h), s = x.createImageData(w, h);
  for (let i = 0; i < g.length; i++) g[i] = o.data[i * 4] * 0.5 + o.data[i * 4 + 1] * 0.4 + o.data[i * 4 + 2] * 0.1;
  for (let y = 1; y < h - 1; y++) for (let u = 1; u < w - 1; u++) { const i = y * w + u; m[i] = Math.hypot(g[i + 1] - g[i - 1] + (g[i + 1 - w] - g[i - 1 - w] + g[i + 1 + w] - g[i - 1 + w]) / 2, g[i + w] - g[i - w] + (g[i + w - 1] - g[i - w - 1] + g[i + w + 1] - g[i - w + 1]) / 2); }
  const corte = Float32Array.from(m).sort()[Math.floor(m.length * 0.93)] || 1;
  for (let i = 0; i < m.length; i++) { const f = Math.max(0, Math.min(1, (m[i] - corte * 0.75) / (corte * 0.6))); s.data.set([255, 255, 255, f * 235], i * 4); }
  x.filter = 'none'; x.clearRect(0, 0, w, h); x.putImageData(s, 0, 0);
  return c.toDataURL('image/png');
}

/** Pide una o varias fotos o documentos guardados en el teléfono. */
export function elegirArchivos({ tipos = 'image/*', varios = false } = {}) {
  return new Promise((listo) => {
    const e = document.createElement('input');
    e.type = 'file'; e.accept = tipos; e.multiple = varios; e.className = 'fuera-de-vista'; e.dataset.elegir = '1';
    const fin = (l) => { e.remove(); listo(l); };
    e.addEventListener('change', () => fin([...e.files]));
    e.addEventListener('cancel', () => fin([]));
    document.body.append(e);
    e.click();
  });
}
