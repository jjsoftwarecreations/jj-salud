/**
 * La emergencia: qué pasa, a quién y qué hacer, un paso por pantalla. Abre sin clave y con el teléfono bloqueado, así
 * que aquí no se lee nada de la zona cerrada salvo que ya esté abierta.
 */
import { avance, avanzar, atras, empezar, SALIDAS } from '../../nucleo/js/guias.js';
import { andar, aro, latido, puntos } from '../../nucleo/js/cronometro.js';
import { cabecera } from '../../nucleo/js/marco.js';
import { bonito } from '../../nucleo/js/telefono.js';
import { fechaLarga } from '../../nucleo/js/fechas.js';
import { EMERGENCIAS, TOXICOLOGIA, a, h, ic, marcar, marco, puente } from '../comun.js';
import { abierta, tarjetasPublicas } from '../datos.js';
import { SITUACIONES, TITULOS, guiaDe, nombreEdad, situacion } from '../contenido/guias/indice.js';
import { FUENTES, LEIDAS } from '../contenido/fuentes.js';
import { dibujo } from '../dibujos.js';

const ROJO = '#D0021B', AZUL = '#1450E0';
const boton911 = (clase = '') => h`<button class="bt r ${clase}" data-a="llamar911">${ic('phone', 22)}911</button>`;
const pie = (dentro = '') => h`<footer class="pie-em">${boton911()}${dentro}</footer>`;
const donde = (d) => { const s = situacion(d.s); return [s.titulo, s.edades && nombreEdad(s, d.e)[0].toLowerCase()].filter(Boolean).join(', '); };

function pantallaGuia(d) {
  const g = guiaDe(d.s, d.e), rec = { camino: d.camino }, p = g.pasos[d.camino.at(-1)], av = avance(g, rec), volver = h`<button class="redondo" data-a="volver" aria-label="Atrás">${ic('arrow-left:b', 25)}</button>`;
  const deDonde = h`<button class="enlace" data-a="fuentes|${p.fuentes.join(',')}">De dónde sale esto</button>`;
  if (p.salida) {
    const x = SALIDAS[p.salida];
    return h`<div class="salida ${x.color}"><header class="cab">${volver}<span class="donde">${donde(d)}</span></header>
      <div class="px"><h1>${p.titulo ?? TITULOS[p.salida]}</h1><p class="grande">${p.texto}</p>
      ${p.ritmo && latido()}
      ${p.dibujo && h`<div class="dibujo">${dibujo(p.dibujo)}</div>`}
      ${p.ayuda && h`<p class="ayuda-em">${p.ayuda}</p>`}
      ${p.ciclo && h`<p class="ayuda-em">Si no sabes o no quieres soplar, sigue solo con las compresiones.</p>`}
      ${p.segundos && h`<div class="texto-em">${aro(p.segundos)}<b>Desde la primera dosis</b></div>`}
      ${p.no && h`<div class="no">${ic('prohibit:b', 25)}<span>${p.no}</span></div>`}
      ${p.vigila && h`<h2 class="hs">${p.salida === 'ahora' ? 'Mientras llegan, vigila' : 'Llama al 911 si pasa una de estas'}</h2><ul class="vigila">${p.vigila.map((v) => h`<li>${ic('warning-circle', 25)}${v}</li>`)}</ul>`}
      ${p.toxicologia && h`<button class="bt b f" data-a="llamarToxico">${ic('phone', 22)}${bonito(TOXICOLOGIA)}</button>`}
      ${p.sigue && h`<button class="bt b f" data-a="${a('guia', { s: p.sigue[0], e: p.sigue[1], camino: [p.sigue[2] ?? 'respira'] })}">${ic('heartbeat', 23)}${p.sigue[2] ? 'Empezar a comprimir' : 'Dejó de responder'}</button>`}
      ${p.vuelve && h`<button class="bt b f" data-a="guiaA|${p.vuelve}">${ic('heartbeat', 23)}Dejó de respirar</button>`}
      ${deDonde}</div></div>${pie()}`;
  }
  const enPie = p.opciones?.findIndex((o) => o.pie) ?? -1;
  return h`<div class="paso-em"><header class="cab">${volver}<span class="donde">${donde(d)}</span></header>
    <div class="px"><div class="barra-av"><i style="width:${(av.paso / av.de) * 100}%"></i></div>
    ${p.condicion && h`<p class="condicion">${p.condicion}</p>`}
    ${p.dibujo && h`<div class="dibujo">${dibujo(p.dibujo)}</div>`}
    ${p.alterna && h`<div class="lados">${p.alterna.map(([k, t], i) => h`<div data-lado class="${i === 0 && 'ahora'}">${dibujo(k)}${t}</div>`)}</div>`}
    <div class="texto-em"><h1>${p.texto}</h1>${p.segundos || p.cuenta ? aro(p.segundos ?? 0) : ''}</div>
    ${(p.golpes || p.alterna) && puntos(p.golpes ?? 5)}
    ${p.lista && h`<ul class="senales">${p.lista.map((x) => h`<li>${x}</li>`)}</ul>`}
    ${p.ayuda && h`<p class="ayuda-em">${p.ayuda}</p>`}
    ${p.no && h`<div class="no">${ic('prohibit:b', 25)}<span>${p.no}</span></div>`}
    ${p.opciones && h`<div class="respuestas">${p.opciones.map((o, i) => i !== enPie && h`<button class="${o.leve && 'leve'}" data-a="guiaSigue|${i}">${o.t}</button>`)}</div>`}
    ${deDonde}</div></div>${pie(enPie >= 0 ? h`<button class="bt" data-a="guiaSigue|${enPie}">${p.opciones[enPie].t}</button>` : !p.opciones && h`<button class="bt" data-a="guiaSigue|0">Siguiente</button>`)}`;
}

/** La tarjeta como la ve quien ayuda. La misma sirve para la vista previa. */
export function verTarjeta(t) {
  const f = (k, v, ancho) => v && h`<div class="${ancho && 'ancho'}"><dt>${k}</dt><dd>${v}</dd></div>`, avisar = [t.avisar, t.numero && bonito(t.numero)].filter(Boolean).join(': ');
  return h`<section class="tarjeta-em"><header>En caso de emergencia</header><div class="dentro"><h2>${[t.nombre, t.edad].filter(Boolean).join(', ')}</h2><dl>${f('Sangre', t.sangre)}${f('Alergia', t.alergia)}${f('Toma', t.toma)}${f('Tiene', t.tiene)}${f('Avisar a', avisar, true)}</dl><footer>Datos escritos por la familia. Al día hasta el ${fechaLarga(t.alDia)}.</footer></div></section>`;
}

export const pantallasEmergencia = {
  emergencia: {
    pinta() {
      const l = tarjetasPublicas();
      return h`<div class="em-arriba"><h1>¿Qué pasa?</h1>${boton911()}</div><div class="px"><div class="situaciones">${SITUACIONES.map((s) => h`<button data-a="${s.edades ? a('edad', { s: s.id }) : a('guia', { s: s.id })}">${ic(s.icono, 30)}<b>${s.titulo}</b></button>`)}</div><div class="sep"></div>
        <button class="fil" data-a="llamarToxico"><span class="ico ro">${ic('skull', 25)}</span><span class="d"><b>${bonito(TOXICOLOGIA)}</b><small>Intoxicaciones, las 24 horas</small></span>${ic('phone', 24)}</button>
        ${l.length > 0 && h`<button class="fil" data-a="${a('tarjeta')}"><span class="ico ro">${ic('identification-card', 25)}</span><span class="d"><b>${l.length === 1 ? `Tarjeta de ${l[0].nombre}` : 'Tarjetas de emergencia'}</b><small>Sangre, alergias y a quién avisar</small></span>${ic('caret-right:b', 19)}</button>`}
        ${abierta() && h`<button class="fil" data-a="${a('contactos')}"><span class="ico">${ic('phone', 25)}</span><span class="d"><b>A quién llamo</b><small>Doctores, farmacia y familia</small></span>${ic('caret-right:b', 19)}</button>`}</div>`;
    },
  },
  edad: {
    sinBarra: true, clase: 'con-pie',
    pinta(d) {
      const s = situacion(d.s), I = { adulto: 'person', nino: 'person-simple', bebe: 'baby', embarazada: 'gender-female' };
      return h`${cabecera(`${s.titulo}: ¿quién?`)}<div class="edades">${s.edades.map((e) => { const [t, x] = nombreEdad(s, e); return h`<button data-a="${a('guia', { s: d.s, e })}">${ic(I[e], 44)}<span><b>${t}</b>${x && h`<small>${x}</small>`}</span></button>`; })}</div>${pie()}`;
    },
  },
  guia: {
    sinBarra: true, clase: 'guia',
    color: (d) => { const p = guiaDe(d.s, d.e).pasos[(d.camino ?? ['']).at(-1)], x = SALIDAS[p?.salida]?.color; return x === 'rojo' ? ROJO : x === 'fuerte' ? AZUL : undefined; },
    pinta(d) { d.camino ??= empezar(guiaDe(d.s, d.e)).camino; return pantallaGuia(d); },
    lista: (m, d) => andar(m, guiaDe(d.s, d.e).pasos[d.camino.at(-1)]),
    alVolver(d) { const r = atras({ camino: d.camino }); if (!r) return false; d.camino = r.camino; d.y = 0; marco.pintar(); return true; },
  },
  tarjeta: {
    sinBarra: true, clase: 'con-pie',
    pinta() {
      const l = tarjetasPublicas();
      return h`${cabecera(l.length > 1 ? 'Tarjetas de emergencia' : 'Tarjeta de emergencia')}<div class="px">${l.length ? l.map((t) => h`${verTarjeta(t)}${t.numero && h`<button class="bt b f" data-a="llamarNumero|${t.numero}">${ic('phone', 22)}Llamar a ${t.avisar || bonito(t.numero)}</button>`}`) : h`<p class="intro">Todavía no hay ninguna. Se escribe desde la app, y solo muestra lo que tú pongas.</p>`}<div class="sep"></div></div>${pie(h`<button class="bt" data-a="${a('emergencia')}">Qué hacer</button>`)}`;
    },
  },
};

const paso = () => { const { d } = marco.actual(); return { d, g: guiaDe(d.s, d.e) }; };
const arriba = () => { document.querySelector('#pantalla').scrollTop = 0; };

export const accionesEmergencia = {
  guiaSigue(i) { const { d, g } = paso(); marco.cambiar({ camino: avanzar(g, { camino: d.camino }, Number(i)).camino }); arriba(); },
  guiaA(x) { const { d } = paso(); marco.cambiar({ camino: [...d.camino, x] }); arriba(); },
  llamar911: () => marcar(EMERGENCIAS),
  llamarToxico: () => marcar(TOXICOLOGIA),
  llamarNumero: (n) => marcar(n),
  fuentes(lista) {
    marco.hoja(() => h`<h2>De dónde sale esto</h2><p class="gris">Escrito con nuestras palabras a partir de estas páginas, leídas el ${fechaLarga(LEIDAS)}. Falta que lo revise un médico.</p><div class="menu">${String(lista).split(',').filter((k) => FUENTES[k]).map((k) => h`<button data-a="abrirFuente|${k}">${ic('book-open-text', 26)}<span><b>${FUENTES[k].de}</b><small>${FUENTES[k].titulo}</small></span></button>`)}</div>`);
  },
  abrirFuente: (k) => { puente.abrirEnlace(FUENTES[k].url); },
};
