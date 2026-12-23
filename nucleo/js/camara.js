/** La cámara dentro de la app: con silueta para repetir un encuadre, o buscando los bordes de una hoja. */
import { h, ic } from './html.js';
import { marco } from './marco.js';
import { puente } from './puente.js';
import { abrirImagen, aJpeg, aPixeles, dePixeles, elegirArchivos, enLienzo, lienzo } from './imagen.js';

let obrero, pedidos = 0;
const esperan = new Map();
function pedir(que, foto, esquinas) {
  if (!obrero) {
    obrero = new Worker('obrero.js');
    obrero.onmessage = ({ data }) => { const p = esperan.get(data.id); esperan.delete(data.id); if (data.falla) p.no(new Error(data.falla)); else p.si(data.sale); };
  }
  return new Promise((si, no) => { const id = ++pedidos; esperan.set(id, { si, no }); obrero.postMessage({ id, que, foto, esquinas }, [foto.px.buffer]); });
}

async function prender(video, lado) {
  const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: lado }, width: { ideal: 2560 }, height: { ideal: 1440 } } });
  video.srcObject = s;
  await video.play();
  return s;
}

/** Lo que se ve en el visor, a todo lo que da la cámara: tres de ancho por cuatro de alto. */
function cuadro(video, espejo) {
  const w = video.videoWidth, a = video.videoHeight, ancho = Math.min(w, (a * 3) / 4), alto = (ancho * 4) / 3, [c, x] = lienzo(ancho, alto);
  if (espejo) { x.translate(c.width, 0); x.scale(-1, 1); }
  x.drawImage(video, (w - ancho) / 2, (a - alto) / 2, ancho, alto, 0, 0, c.width, c.height);
  return c;
}

/** Abre la cámara. `hacer(c)` recibe los mandos y devuelve lo que se captura; termina con `c.salir(valor)`. */
function visor({ titulo, derecha = '', silueta, pista, galeria = true, girar = false, alCapturar, alElegir, tipos = 'image/*', varios = false, mirar }) {
  return new Promise((listo) => {
    const el = document.createElement('div');
    el.className = 'camara';
    el.innerHTML = h`<header><button data-c-a="salir" aria-label="Cerrar">${ic('x:b', 26)}</button><b>${titulo}</b><span class="derecha">${derecha}</span></header>
      <div class="visor"><video playsinline muted></video>${silueta && h`<img class="silueta" src="${silueta}" alt="">`}<svg class="dedos" viewBox="0 0 3 4" preserveAspectRatio="none"></svg><div class="medio"></div>${pista && h`<p class="pista">${pista}</p>`}</div>
      <footer><button data-c-a="galeria" class="lado" ${!galeria && 'hidden'}>${ic('images', 28)}<span>Galería</span></button><button data-c-a="disparar" class="disparador" aria-label="Tomar la foto"></button><button data-c-a="luz" class="lado" hidden>${ic('flashlight', 28)}<span>Luz</span></button><button data-c-a="girar" class="lado" ${!girar && 'hidden'}>${ic('camera-rotate', 28)}<span>Girar</span></button></footer>`.html;
    document.body.append(el);
    const video = el.querySelector('video'), medio = el.querySelector('.medio');
    let flujo, lado = 'environment', vivo = true, luz = false, ocupado = false;
    const soltar = () => { flujo?.getTracks().forEach((t) => t.stop()); flujo = null; };
    const c = {
      el, medio, video,
      decir: (t) => { let p = el.querySelector('.pista'); if (!p) { p = document.createElement('p'); p.className = 'pista'; el.querySelector('.visor').append(p); } p.textContent = t; p.hidden = !t; },
      seguir: () => { medio.innerHTML = ''; el.classList.remove('quieta'); ocupado = false; },
      parar: () => { el.classList.add('quieta'); },
      salir: (valor = null) => { if (!vivo) return; vivo = false; soltar(); quitar(); el.remove(); puente.encendida(false); listo(valor); },
      vivo: () => vivo && !el.classList.contains('quieta'),
    };
    const quitar = marco.capa(() => { if (el.classList.contains('quieta') && c.alVolver) c.alVolver(); else c.salir(null); });
    async function abrir() {
      try {
        soltar();
        flujo = await prender(video, lado);
        if (!vivo) return soltar();
        const t = flujo.getVideoTracks()[0], puede = t.getCapabilities?.() ?? {};
        el.querySelector('[data-c-a=luz]').hidden = !puede.torch || girar;
        video.classList.toggle('espejo', lado === 'user');
        puente.encendida(true);
      } catch {
        if (!vivo) return;
        el.classList.add('sin-camara');
        medio.innerHTML = h`<div class="falta">${ic('camera-slash', 46)}<b>No se pudo abrir la cámara</b><p>Revisa el permiso en Ajustes, o usa una foto que ya tengas.</p><button class="bt m" data-c-a="galeria">Elegir una foto</button></div>`.html;
      }
    }
    el.addEventListener('click', async (ev) => {
      const q = ev.target.closest('[data-c-a]')?.dataset.cA;
      if (!q) return;
      ev.stopPropagation();
      if (q === 'salir') c.salir(null);
      if (q === 'girar') { lado = lado === 'user' ? 'environment' : 'user'; await abrir(); }
      if (q === 'luz') { luz = !luz; await flujo?.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: luz }] }).catch(() => {}); }
      if (q === 'galeria') { const l = await elegirArchivos({ tipos, varios }); if (l.length && vivo) await alElegir(l, c); }
      if (q === 'disparar' && !ocupado && video.videoWidth) { ocupado = true; puente.vibrar([0, 25]); const f = cuadro(video, lado === 'user'); c.parar(); await alCapturar(f, c); }
    });
    abrir().then(() => mirar?.(c));
  });
}

/** Una foto. Con `silueta`, encima va el contorno de la primera. Devuelve un Blob JPEG o null. */
export function tomarFoto({ titulo = 'Foto', silueta, pista, girar = !silueta, varios = false } = {}) {
  return visor({
    titulo, silueta, pista, girar, varios, derecha: silueta ? 'Silueta del día 1' : '',
    async alCapturar(lienzoFoto, c) {
      const blob = await aJpeg(lienzoFoto, 0.92), url = URL.createObjectURL(blob);
      c.medio.innerHTML = h`<img class="toma" src="${url}" alt="La foto que acabas de tomar"><div class="abajo"><button class="bt b" data-v="otra">Repetir</button><button class="bt m" data-v="usar">Usar esta</button></div>`.html;
      c.alVolver = () => { URL.revokeObjectURL(url); c.seguir(); };
      c.medio.onclick = (e) => { const v = e.target.closest('[data-v]')?.dataset.v; if (v === 'otra') c.alVolver(); if (v === 'usar') c.salir(varios ? [blob] : blob); };
    },
    async alElegir(l, c) { c.salir(varios ? l : l[0]); },
  });
}

const puntos = (e) => e.map(([x, y]) => `${x},${y}`).join(' ');

/** Deja mover las cuatro esquinas con el dedo antes de enderezar. */
function ajustar(c, lienzoFoto, esquinas) {
  const W = lienzoFoto.width, H = lienzoFoto.height, visto = lienzoFoto.toDataURL('image/jpeg', 0.8);
  let e = esquinas ?? [[W * 0.08, H * 0.08], [W * 0.92, H * 0.08], [W * 0.92, H * 0.92], [W * 0.08, H * 0.92]];
  return new Promise((listo) => {
    c.medio.innerHTML = h`<div class="recorte" style="aspect-ratio:${W}/${H}"><img src="${visto}" alt="La hoja"><svg viewBox="0 0 ${W} ${H}"><polygon points="${puntos(e)}"></polygon></svg>${e.map((_, i) => h`<i data-i="${i}"></i>`)}</div><p class="pista">${esquinas ? 'Mueve las esquinas si hace falta' : 'Lleva las esquinas al borde de la hoja'}</p><div class="abajo"><button class="bt b" data-v="otra">Repetir</button><button class="bt m" data-v="usar">Usar esta</button></div>`.html;
    const caja = c.medio.querySelector('.recorte'), poli = c.medio.querySelector('polygon'), tiradores = [...c.medio.querySelectorAll('i')];
    const pintar = () => { poli.setAttribute('points', puntos(e)); tiradores.forEach((t, i) => { t.style.left = `${(e[i][0] / W) * 100}%`; t.style.top = `${(e[i][1] / H) * 100}%`; }); };
    pintar();
    let cual = -1;
    caja.onpointerdown = (ev) => { const r = caja.getBoundingClientRect(), x = ((ev.clientX - r.left) / r.width) * W, y = ((ev.clientY - r.top) / r.height) * H; cual = e.reduce((m, p, i) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(e[m][0] - x, e[m][1] - y) ? i : m), 0); caja.setPointerCapture(ev.pointerId); };
    caja.onpointermove = (ev) => { if (cual < 0) return; const r = caja.getBoundingClientRect(); e = e.map((p, i) => (i === cual ? [Math.max(0, Math.min(W, ((ev.clientX - r.left) / r.width) * W)), Math.max(0, Math.min(H, ((ev.clientY - r.top) / r.height) * H))] : p)); pintar(); };
    caja.onpointerup = caja.onpointercancel = () => { cual = -1; };
    c.alVolver = () => listo(null);
    c.medio.onclick = (ev) => { const v = ev.target.closest('[data-v]')?.dataset.v; if (v === 'otra') listo(null); if (v === 'usar') listo(e); };
  });
}

/** Escanea una o varias hojas. Devuelve los JPEG ya derechos, o los archivos elegidos (`{ hojas, pdf }`), o null. */
export function escanear({ titulo = 'Escanear' } = {}) {
  const hojas = [];
  const contar = (c) => { c.el.querySelector('.derecha').textContent = hojas.length === 1 ? '1 hoja' : hojas.length ? `${hojas.length} hojas` : ''; };
  async function trabajar(imagen, c) {
    const lienzoFoto = enLienzo(imagen);
    c.medio.innerHTML = h`<div class="falta"><span class="gira"></span><b>Buscando los bordes</b></div>`.html;
    const e = await ajustar(c, lienzoFoto, await pedir('buscar', aPixeles(lienzoFoto)).catch(() => null));
    if (!e) return c.seguir();
    c.medio.innerHTML = h`<div class="falta"><span class="gira"></span><b>Enderezando</b></div>`.html;
    const derecha = dePixeles(await pedir('enderezar', aPixeles(lienzoFoto), e));
    hojas.push(await aJpeg(derecha, 0.88));
    contar(c);
    c.medio.innerHTML = h`<img class="toma entera" src="${derecha.toDataURL('image/jpeg', 0.85)}" alt="La hoja ya derecha"><div class="abajo"><button class="bt b" data-v="mas">Otra hoja</button><button class="bt m" data-v="listo">Listo</button></div>`.html;
    c.alVolver = () => { hojas.pop(); contar(c); c.seguir(); };
    c.medio.onclick = (ev) => { const v = ev.target.closest('[data-v]')?.dataset.v; if (v === 'mas') c.seguir(); if (v === 'listo') c.salir({ hojas }); };
  }
  return visor({
    titulo, pista: 'Pon la hoja sobre algo oscuro', tipos: 'image/*,application/pdf', varios: true,
    alCapturar: trabajar,
    async alElegir(l, c) {
      const pdf = l.find((x) => x.type === 'application/pdf');
      if (pdf) return c.salir({ hojas: [], pdf });
      c.parar();
      await trabajar(await abrirImagen(l[0]), c);
    },
    async mirar(c) {
      const svg = c.el.querySelector('.dedos');
      while (document.body.contains(c.el)) {
        await new Promise((r) => setTimeout(r, 260));
        if (!c.vivo() || !c.video.videoWidth) { svg.innerHTML = ''; continue; }
        const f = aPixeles(cuadro(c.video), 420), e = await pedir('buscar', f).catch(() => null);
        svg.setAttribute('viewBox', `0 0 ${f.ancho} ${f.alto}`);
        svg.innerHTML = e && c.vivo() ? `<polygon points="${puntos(e)}"/>` : '';
        if (c.vivo()) c.decir(e ? 'Ya se ve. Toma la foto' : 'Pon la hoja sobre algo oscuro');
      }
    },
  });
}
