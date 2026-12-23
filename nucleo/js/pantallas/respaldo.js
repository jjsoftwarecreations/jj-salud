/** Respaldo: un solo archivo, cerrado con una clave o con doce palabras. Sirve igual para las dos apps. */
import { h, ic } from '../html.js';
import { cabecera, campo, marcar, marco, texto } from '../marco.js';
import { ErrorDeDatos } from '../base.js';
import { puente } from '../puente.js';
import { reloj } from '../reloj.js';
import { aFecha, diasEntre, fechaLarga, hora } from '../fechas.js';
import { tamano } from '../numeros.js';
import { fuerza, leerPalabras, palabrasNuevas } from '../claves.js';
import { RespaldoInvalido, abrirRespaldo, crearRespaldo, prepararLlaves } from '../respaldo.js';
import { elegirArchivos } from '../imagen.js';

const TIPO = 'application/octet-stream';
let palabras = null;

/** Una espera larga, con su barra. Devuelve `{ avance(0..1), listo() }`. */
export function espera(titulo, detalle = '') {
  const el = document.createElement('div');
  el.className = 'espera';
  el.innerHTML = h`<div role="status"><span class="gira"></span><h2>${titulo}</h2><p>${detalle}</p><div class="barra-av"><i style="width:0"></i></div></div>`.html;
  document.body.append(el);
  const quitar = marco.capa(() => {}), i = el.querySelector('i');
  puente.encendida(true);
  return { avance: (x) => { i.style.width = `${Math.round(x * 100)}%`; }, listo: () => { quitar(); el.remove(); puente.encendida(false); } };
}
const pausa = () => new Promise((r) => setTimeout(r, 30));

/**
 * `cfg`: { app, nombre, archivos(): [{nombre, tamano, leer}], ultimo(), llaves(), guardarLlaves(x), hecho({bytes}), traer(nombre, bytes), terminar() }
 */
export function respaldo(cfg) {
  const cuandoFue = () => { const u = cfg.ultimo(); if (!u) return 'Todavía no hay ninguna'; const n = diasEntre(aFecha(u.cuando), reloj.hoy()); return `${n === 0 ? 'Hoy' : n === 1 ? 'Ayer' : `Hace ${n} días`}${u.bytes ? `, ${tamano(u.bytes)}` : ''}, con tu clave`; };
  const f = (i, a, b, accion) => h`<${accion ? h`button data-a="${accion}"` : h`div`} class="fil"><span class="ico">${ic(i, 26)}</span><span class="d"><b>${a}</b><small>${b}</small></span>${accion && ic('caret-right:b', 19)}</${accion ? 'button' : 'div'}>`;

  async function respaldar() {
    const llaves = cfg.llaves();
    if (!llaves) return marco.ir('claveRespaldo', { sigue: true });
    const nombre = `${cfg.nombre} ${reloj.hoy()}.respaldo`; let e, bytes = 0;
    try {
      const ok = await puente.guardarComo(nombre, TIPO, async (escribir) => {
        e = espera('Guardando la copia', 'No cierres la app.');
        await crearRespaldo({ app: cfg.app, archivos: cfg.archivos(), llaves, creado: new Date(reloj.ahora()).toISOString(), progreso: (x) => e.avance(x), escribir: async (b) => { bytes += b.length; escribir(b); await 0; } });
      });
      e?.listo();
      if (!ok) return;
      cfg.hecho({ cuando: reloj.ahora(), bytes });
      marco.pintar();
      marco.avisar(`Copia lista: ${tamano(bytes)}`);
    } catch (x) { e?.listo(); throw x; }
  }

  async function traer(con, archivo) {
    const e = espera('Abriendo la copia', 'Revisando que esté completa.'); let i = 0;
    await pausa();
    try {
      const r = await abrirRespaldo({ app: cfg.app, con, progreso: (x) => e.avance(x), leer: async (n) => { const p = new Uint8Array(await archivo.slice(i, i + n).arrayBuffer()); i += p.length; return p; }, alArchivo: cfg.traer });
      await cfg.terminar(r, con);
      e.listo();
      return r;
    } catch (x) {
      e.listo();
      if (x instanceof RespaldoInvalido) x.enEspanol = x.message;
      throw x;
    }
  }

  const pantallas = {
    respaldo: {
      sinBarra: true,
      pinta() {
        const copias = puente.copias?.() ?? [], u = copias[0];
        return h`${cabecera('Respaldo')}<div class="px">
          ${f('check-circle', 'Copia interna', u ? `${u.cuando.slice(0, 10) === reloj.hoy() ? 'Hoy' : fechaLarga(u.cuando.slice(0, 10))}, ${hora(new Date(u.cuando).getTime())}. Se hace sola` : 'Se hace sola cada madrugada', copias.length ? 'copias' : '')}
          ${f('cloud-check', 'Fuera del teléfono', cuandoFue())}${f('device-mobile', 'Cambiar de teléfono', 'Todo en un solo archivo', 'cambiarTelefono')}
          <button class="bt f" data-a="respaldar">Respaldar ahora</button>
          <p class="gris chico">El teléfono te pregunta dónde guardarla. Elige tu nube: si pierdes el teléfono, la copia sigue ahí. Nadie la abre sin tu clave.</p>
          ${cfg.llaves() && h`<button class="bt b f" data-a="ir|claveRespaldo|">${ic('key', 21)}Cambiar la clave de los respaldos</button>`}<button class="enlace" data-a="ir|traerRespaldo|">${ic('download-simple', 21)}Traer una copia</button></div>`;
      },
    },
    claveRespaldo: {
      sinBarra: true,
      pinta: (d) => h`${cabecera(cfg.llaves() ? 'Clave nueva' : 'Una clave para tus copias')}<form data-f="claveRespaldo">
        <p class="intro">Con ella se abre la copia en otro teléfono. No la guardamos en ningún lado.</p>
        ${campo('clave', 'Clave', texto('clave', '', { tipo: 'password', maximo: 100 }), { ayuda: 'Tres palabras juntas que recuerdes sirven más que una difícil.' })}
        ${campo('otra', 'Otra vez', texto('otra', '', { tipo: 'password', maximo: 100 }))}<input type="hidden" name="sigue" value="${d.sigue ? '1' : ''}">
        <button class="bt f" type="submit">Continuar</button></form>`,
    },
    palabras: {
      sinBarra: true,
      pinta: () => h`${cabecera('Por si olvidas la clave', { atras: false })}<div class="px"><p class="intro">Estas doce palabras también abren tus copias. Anótalas en papel, en orden. No se vuelven a mostrar.</p>
        <ol class="palabras">${palabras.split(' ').map((p) => h`<li>${p}</li>`)}</ol><button class="bt f" data-a="palabrasListas">Ya las anoté</button></div>`,
      alVolver: () => true,
    },
    traerRespaldo: {
      sinBarra: true,
      pinta: (d) => h`${cabecera('Traer una copia')}<form data-f="traerRespaldo">
        ${d.nombre ? h`<div class="nota">${ic('file-lock', 28)}<div><b>${d.nombre}</b>${tamano(d.bytes)}</div></div>` : h`<button type="button" class="bt b f" data-a="elegirRespaldo">${ic('folder-open', 22)}Elegir el archivo</button>`}
        ${d.nombre && h`${d.palabras ? campo('palabras', 'Las doce palabras', h`<textarea id="c-palabras" name="palabras" rows="4" data-crece autocapitalize="none"></textarea>`) : campo('clave', 'Tu clave', texto('clave', '', { tipo: 'password', maximo: 100 }))}<button class="bt f" type="submit">Abrir la copia</button><button type="button" class="enlace" data-a="conPalabras">${d.palabras ? 'Usar la clave' : 'Olvidé la clave: usar las doce palabras'}</button>`}
        <p class="gris chico">Lo que ya tienes en este teléfono no se borra: se junta con lo de la copia.</p></form>`,
    },
  };

  let archivo;
  const acciones = {
    respaldar,
    async claveRespaldo(datos, form) {
      const clave = datos.get('clave'), q = fuerza(clave);
      if (!q.sirve) return marcar(form, new ErrorDeDatos(q.dice, '', 'clave'));
      if (clave !== datos.get('otra')) return marcar(form, new ErrorDeDatos('No es igual a la primera', '', 'otra'));
      const e = espera('Preparando la clave', 'Tarda unos segundos a propósito: así adivinarla no conviene.');
      await pausa();
      try { palabras = palabrasNuevas(); cfg.guardarLlaves(await prepararLlaves({ clave, palabras: leerPalabras(palabras), costo: cfg.costo })); } finally { e.listo(); }
      marco.ir('palabras', { sigue: datos.get('sigue') }, { cambia: true });
    },
    async palabrasListas() {
      const { d } = marco.actual();
      palabras = null;
      marco.volverA('respaldo');
      if (d.sigue) await respaldar();
    },
    cambiarTelefono: () => marco.hoja(() => h`<h2>Cambiar de teléfono</h2><ol class="lista"><li>Aquí, toca <b>Respaldar ahora</b> y guarda el archivo.</li><li>Pásalo al teléfono nuevo por Quick Share, cable o tu nube.</li><li>Allá instala la app, toca <b>Traer una copia</b> y escribe tu clave.</li></ol><button class="bt f" data-a="cerrarHoja">Entendido</button>`),
    async elegirRespaldo() { const [a] = await elegirArchivos({ tipos: '*/*' }); if (!a) return; archivo = a; marco.cambiar({ nombre: a.name, bytes: a.size }); },
    conPalabras: () => marco.cambiar({ palabras: !marco.actual().d.palabras }),
    async traerRespaldo(datos, form) {
      const { d } = marco.actual();
      if (!archivo) return marco.avisar('Primero elige el archivo');
      if (d.palabras && !leerPalabras(datos.get('palabras'))) return marcar(form, new ErrorDeDatos('Revisa las palabras: son doce, en orden', '', 'palabras'));
      try { await traer(d.palabras ? { palabras: leerPalabras(datos.get('palabras')) } : { clave: datos.get('clave') }, archivo); } catch (x) {
        if (x instanceof RespaldoInvalido) return marcar(form, new ErrorDeDatos(x.message, '', d.palabras ? 'palabras' : 'clave'));
        throw x;
      }
      archivo = null;
      marco.ir(cfg.inicio ?? 'hoy', {}, { limpio: true });
      marco.avisar('Listo: ya está todo aquí');
    },
    async copias() {
      const l = puente.copias(), q = await marco.elegir('Volver a una copia interna', l.map((x) => [x.id, 'clock-counter-clockwise', fechaLarga(x.cuando.slice(0, 10)), hora(new Date(x.cuando).getTime())]));
      if (!q || !(await marco.confirmar({ titulo: '¿Volver a ese día?', texto: 'Lo anotado después de esa copia se pierde. Las fotos no se tocan.', si: 'Volver', peligro: true }))) return;
      puente.volverACopia(q);
      location.reload();
    },
  };
  return { pantallas, acciones };
}
