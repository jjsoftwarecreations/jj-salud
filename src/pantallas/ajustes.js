/** Ajustes, papelera y fuentes. */
import { aFecha, diasEntre, fechaCorta, fechaLarga } from '../../nucleo/js/fechas.js';
import { cabecera, vacio } from '../../nucleo/js/marco.js';
import { contar } from '../../nucleo/js/numeros.js';
import { a, base, c, fila, h, ic, marco, puente } from '../comun.js';
import { FUENTES, LEIDAS } from '../contenido/fuentes.js';
import { malestar } from '../contenido/malestares.js';
import { MEDIDAS } from '../reglas/medidas.js';
import { diasSinRespaldo, enAbierto, guardar } from '../datos.js';

const COSAS = { personas: ['user', (f) => f.nombre], visitas: ['stethoscope', (f) => f.motivo], recetas: ['pill', (f) => f.nombre], articulos: ['first-aid-kit', (f) => f.nombre], contactos: ['phone', (f) => f.nombre], malestares: ['thermometer', (f) => malestar(f.que).titulo], medidas: ['scales', (f) => MEDIDAS[f.tipo].titulo] };
const interruptor = (si) => h`<span class="interruptor ${si && 'on'}" role="switch" aria-checked="${!!si}"></span>`;

/** Sin repetir lo que se borró junto con algo más grande. */
const delaPapelera = () => { const l = base.papelera(), con = new Set(l.map((x) => x.fila.id)); return l.filter(({ tabla, fila: f }) => COSAS[tabla] && !con.has(f.persona) && !con.has(f.receta) && !(f.personas ?? []).some((p) => con.has(p))); };

export const pantallasAjustes = {
  ajustes: {
    sinBarra: true,
    pinta() {
      const faltan = puente.faltantes(), r = diasSinRespaldo(), papelera = delaPapelera().length, huella = puente.conHuella(), demo = enAbierto('demo');
      return h`${cabecera('Ajustes')}<div class="px">
        ${demo && fila('empezarDeVerdad', 'arrow-square-out', 'Empezar de verdad', 'Borra la demostración y crea tu clave')}
        ${fila(a('respaldo'), 'cloud-check', 'Respaldo', r === null ? 'Todavía no hay una copia fuera del teléfono' : r === 0 ? 'La última copia es de hoy' : `La última copia es de hace ${contar(r, 'día', 'días')}`)}
        ${fila(a('alarmas'), 'bell-ringing', 'Alarmas', faltan.length ? h`<span class="rojo">Falta un permiso</span>` : 'Listas para sonar. Pruébalas aquí')}
        ${fila('avisoFijo', 'siren', 'Emergencia en la pantalla de bloqueo', enAbierto('fijo') ? 'Se abre sin desbloquear' : 'Apagada', interruptor(enAbierto('fijo')))}
        ${fila('botonInicio', 'squares-four', 'Botón rojo en la pantalla de inicio', 'La emergencia, a un toque desde fuera')}
        ${fila(a('contactos'), 'phone', 'A quién llamo', contar(c.contactos().length + 2, 'número', 'números'))}
        ${!demo && puente.hayHuella() && fila('huellaAjuste', 'fingerprint', 'Abrir con mi huella', huella ? 'Puesta' : 'Sin poner', interruptor(huella))}
        ${!demo && fila(a('cambiarClave'), 'key', 'Cambiar la clave', 'Las doce palabras siguen siendo las mismas')}
        ${fila(a('papelera'), 'trash', 'Papelera', papelera ? contar(papelera, 'cosa', 'cosas') : 'Vacía')}
        ${fila(a('fuentes'), 'book-open-text', 'De dónde sale cada dato', c.guiasViejas() ? h`<span class="rojo">Tienen más de un año: pide la versión al día</span>` : `${Object.keys(FUENTES).length} fuentes médicas`)}
        ${fila('cerrarApp', 'lock-key', 'Cerrar ahora', 'Se cierra sola a los 2 minutos de salir')}
        <p class="gris chico">JJ Salud ${puente.version()}. Hecha por JJ Software Creations. No tiene permiso de internet: nada sale de tu teléfono sin que tú lo toques.</p>
        <p class="gris chico"><b>No diagnostica ni reemplaza a tu médico.</b> Las guías salen de fuentes médicas y todavía no las revisa uno.</p></div>`;
    },
  },

  papelera: {
    sinBarra: true,
    pinta() {
      const l = delaPapelera();
      return h`${cabecera('Papelera')}<div class="px">${l.length ? h`<p class="intro">Lo que borras se queda aquí 90 días.</p>${l.map(({ tabla, fila: f }) => h`<div class="fil"><span class="ico">${ic(COSAS[tabla][0], 25)}</span><span class="d"><b>${COSAS[tabla][1](f)}</b><small>${fechaCorta(aFecha(f.borrado))}. Quedan ${contar(Math.max(0, 90 - diasEntre(aFecha(f.borrado), c.hoy())), 'día', 'días')}</small></span><button class="bt c b" data-a="restaurar|${tabla}|${f.id}">Recuperar</button></div>`)}` : vacio('trash', 'Está vacía', 'Lo que borres se queda aquí 90 días.')}</div>`;
    },
  },

  fuentes: {
    sinBarra: true,
    pinta: () => h`${cabecera('Fuentes')}<div class="px"><p class="intro">Cada paso de las guías dice de cuáles salió. Están escritas con nuestras palabras.</p><p class="gris">Leídas el ${fechaLarga(LEIDAS)}. Las guías cambian: cuando cumplan un año, la app te avisa para actualizarlas.</p>${Object.entries(FUENTES).sort(([, x], [, y]) => x.de.localeCompare(y.de)).map(([k, x]) => h`<button class="fil" data-a="abrirFuente|${k}"><span class="d"><b>${x.de}</b><small>${x.titulo}</small></span>${ic('arrow-square-out', 21)}</button>`)}<h2 class="hs">Letras e iconos</h2><p class="gris chico">Letra Hanken Grotesk, licencia OFL. Iconos Phosphor, licencia MIT. Los dibujos son propios. El ícono no lleva una cruz roja: ese emblema está protegido por los Convenios de Ginebra.</p><button class="enlace" data-a="licencias">Ver las licencias completas</button></div>`,
  },
};

export const accionesAjustes = {
  restaurar(tabla, id) { guardar((tx) => tx.restaurar(tabla, id)); marco.pintar(); marco.avisar('Recuperado'); },
  async huellaAjuste(el) {
    if (puente.conHuella()) { puente.sinHuella(); return marco.pintar(); }
    const r = await puente.huella('guardar', 'Usar tu huella', el);
    marco.pintar();
    if (!r.ok) marco.avisar('No se guardó la huella');
  },
  async botonInicio() {
    if (!puente.ponerBoton()) marco.hoja(() => h`<h2>Botón rojo en el inicio</h2><ol class="lista"><li>Deja el dedo en un espacio vacío de la pantalla de inicio.</li><li>Toca <b>Widgets</b>.</li><li>Busca <b>JJ Salud</b> y arrastra el botón.</li></ol><button class="bt f" data-a="cerrarHoja">Entendido</button>`);
  },
};
