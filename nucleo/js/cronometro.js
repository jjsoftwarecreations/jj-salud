/** Lo que se mueve en una guía: la cuenta atrás, el reloj que corre, los golpes que se cuentan y el ritmo para comprimir. */
import { h } from './html.js';
import { marco } from './marco.js';
import { puente } from './puente.js';

const largo = 2 * Math.PI * 42;
const enReloj = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** El círculo con el tiempo. `segundos` para contar hacia atrás; 0 para contar hacia adelante. */
export const aro = (segundos) => h`<div class="aro" data-reloj role="timer"><svg width="104" height="104" viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="#E6E6E6" stroke-width="12"/><circle class="va" cx="50" cy="50" r="42" fill="none" stroke="#000" stroke-width="12" transform="rotate(-90 50 50)" ${segundos && 'stroke-dasharray="264 264"'}/><text x="50" y="59" text-anchor="middle">${enReloj(segundos)}</text></svg></div>`;

/** El botón negro que late al ritmo de las compresiones. */
export const latido = () => h`<div class="rcp" data-reloj><b>1</b></div>`;

/** Cinco puntos que se llenan de uno en uno. */
export const puntos = (n) => h`<div class="puntos" data-puntos aria-hidden="true">${Array.from({ length: n }, () => h`<i></i>`)}</div>`;

let audio;
function tic() {
  try {
    audio ??= new AudioContext();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.frequency.value = 880; g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    o.connect(g).connect(audio.destination); o.start(); o.stop(t + 0.09);
  } catch { /* sin sonido queda el pulso en la pantalla */ }
}

/**
 * Pone en marcha lo que tenga el paso: `segundos`, `cuenta`, `golpes`, `alterna` o `ritmo` (con `ciclo: [30, 2]` si hay
 * respiraciones). Devuelve cómo pararlo. La pantalla no se apaga mientras tanto.
 */
export function andar(m, paso) {
  let id;
  const el = m.querySelector('[data-reloj]'), pts = [...m.querySelectorAll('[data-puntos] i')], ini = performance.now(), van = () => (performance.now() - ini) / 1000;
  puente.encendida(true);
  const parar = () => { clearInterval(id); audio?.close(); audio = undefined; puente.encendida(false); };

  if (paso.ritmo && el) {
    const texto = el.querySelector('b'), cada = 60 / paso.ritmo, [n, soplos] = paso.ciclo ?? [30, 0], vuelta = n * cada + soplos * 1.6;
    let golpe, cambio = 0;
    id = setInterval(() => {
      const s = van(), v = s % vuelta, aprieta = v < n * cada, num = aprieta ? Math.floor(v / cada) + 1 : `sopla ${Math.min(soplos, Math.floor((v - n * cada) / 1.6) + 1)}`, marca = `${Math.floor(s / vuelta)}-${num}`;
      if (golpe !== marca) { golpe = marca; texto.textContent = num; el.classList.toggle('sopla', !aprieta); if (aprieta) { tic(); el.classList.remove('late'); void el.offsetWidth; el.classList.add('late'); } }
      if (Math.floor(s / 120) > cambio) { cambio = Math.floor(s / 120); puente.vibrar([0, 400, 150, 400]); marco.avisar('Van 2 minutos: cambien de persona'); }
    }, 25);
    return parar;
  }

  if (paso.golpes || paso.alterna) {
    const n = paso.golpes ?? 5, lados = [...m.querySelectorAll('[data-lado]')]; let ultimo = -1;
    id = setInterval(() => {
      const k = Math.floor(van() - 0.6);
      if (k < 0 || k === ultimo) return;
      ultimo = k;
      if (paso.golpes && k >= n) return void clearInterval(id);
      const lado = Math.floor(k / n) % Math.max(1, lados.length);
      if (paso.alterna) { lados.forEach((x, i) => x.classList.toggle('ahora', i === lado)); }
      pts.forEach((p, i) => p.classList.toggle('va', i <= k % n));
      puente.vibrar([0, 60]); tic();
    }, 50);
    return parar;
  }

  if (!el) return parar;
  const texto = el.querySelector('text'), va = el.querySelector('.va');
  let fin = false;
  id = setInterval(() => {
    if (paso.cuenta) return void (texto.textContent = enReloj(van()));
    const q = Math.max(0, paso.segundos - van());
    texto.textContent = enReloj(Math.ceil(q)); va.style.strokeDasharray = `${(largo * q) / paso.segundos} ${largo}`;
    if (q === 0 && !fin) { fin = true; el.classList.add('listo'); puente.vibrar([0, 500, 200, 500]); clearInterval(id); }
  }, 100);
  return parar;
}
