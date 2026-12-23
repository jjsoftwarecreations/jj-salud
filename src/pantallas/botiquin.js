/** El botiquín: dos listas, porque lo de curar y las medicinas no van juntas, y la lista de compras. */
import { fechaLarga } from '../../nucleo/js/fechas.js';
import { cabecera, campo, fichas, marcar as falla, parrafo, texto, vacio } from '../../nucleo/js/marco.js';
import { ErrorDeDatos } from '../../nucleo/js/base.js';
import { aMilesimas, decimal } from '../../nucleo/js/numeros.js';
import { a, actual, base, c, con, dato, fuentes, h, ic, marco, puente } from '../comun.js';
import { ESTADOS, PARTIDA, cuantasHay, cuenta, estado, leerMes, listaDeCompras, mesEscrito, sirveHasta } from '../reglas/botiquin.js';
import { esNino } from '../reglas/edades.js';
import { PARA } from '../esquema.js';
import { ajustar, guardar } from '../datos.js';

const etiqueta = (x) => { const [t, color] = ESTADOS[c.estadoDe(x)]; return h`<span class="tag ${color}">${t}</span>`; };
const centesimas = (t) => { const v = aMilesimas(t); return v === null ? null : Math.round(v / 10); };

/** La lista de partida: se pone una sola vez, la primera que se abre. */
export function ponerPartida() {
  if (c.ajuste('partida') === '1') return;
  guardar((tx) => { for (const [partida, nombre, unidad, pocos] of PARTIDA) tx.insertar('articulos', { lista: 'curar', nombre, partida, hay: false, unidad: unidad || undefined, pocos: pocos ? pocos * 100 : undefined }); });
  ajustar('partida', '1');
}

export const pantallasBotiquin = {
  botiquin: {
    pinta(d) {
      ponerPartida();
      const lista = d.lista ?? 'curar', l = c.articulos(lista), n = c.compras().length, sinRevisar = lista === 'curar' && c.ajuste('botiquin') !== '1';
      return h`${cabecera('Botiquín', { atras: false, derecha: h`<button class="bt c m" data-a="${a('articuloForma', { lista })}">${ic('plus:b', 18)}Agregar</button>` })}
        <div class="fila-chs">${[['curar', 'Para curar'], ['medicinas', 'Medicinas']].map(([k, t]) => h`<button class="chp ${k === lista && 'on'}" data-a="listaBotiquin|${k}"><span>${t}</span></button>`)}</div>
        <div class="px">${sinRevisar && h`<div class="nota cl">${ic('clipboard-text', 28)}<div><b>¿Qué tienes ya?</b>Esto es lo que conviene tener. Marca lo tuyo y lo demás pasa a la lista de compras.<br><button class="bt c" data-a="${a('revisar')}">Revisarlo</button></div></div>`}
        ${l.length ? l.map((x) => h`<button class="fil" data-a="${a('articulo', { id: x.id })}"><span class="d"><b>${x.nombre}</b><small>${[cuantasHay(x), x.caduca && c.estadoDe(x) !== 'falta' && `hasta ${mesEscrito(x.caduca)}`].filter(Boolean).join(', ')}</small></span>${!sinRevisar && etiqueta(x)}</button>`) : vacio('pill', 'Ninguna medicina', 'Agrega cada caja con lo que dice: caduca, cada cuántas horas y cuántas al día.')}
        ${lista === 'medicinas' && l.length > 0 && h`<button class="bt b f" data-a="${a('elegirMedicina')}">${ic('pill', 21)}Me tomé algo</button>`}
        ${n > 0 && !sinRevisar && h`<button class="bt f" data-a="${a('compras')}">${ic('shopping-cart', 22)}Lista de compras: ${n}</button>`}
        ${lista === 'curar' && fuentes(['ocuBotiquin', 'cunBotiquin'])}</div>`;
    },
  },

  revisar: {
    sinBarra: true,
    pinta() {
      ponerPartida();
      return h`${cabecera('¿Qué tienes ya?')}<form data-f="revisar"><p class="intro">Ve a mirar y marca lo que haya. Lo que no marques sale en la lista de compras.</p>${c.articulos('curar').map((x) => h`<label class="fil marca"><span class="d">${x.nombre}</span><input type="checkbox" name="hay" value="${x.id}" ${x.hay && 'checked'}><span class="cuadro">${ic('check:b', 20)}</span></label>`)}<button class="bt f" type="submit">Listo</button></form>`;
    },
  },

  articulo: {
    sinBarra: true,
    pinta({ id }) {
      const x = base.uno('articulos', id);
      if (!x || x.retirado) return h`${cabecera('Botiquín')}${vacio('first-aid-kit', 'Ya no está', 'Lo quitaste del botiquín.')}`;
      const e = c.estadoDe(x), ingr = c.ingredientes(x), nino = actual() && esNino(c.etapa(actual()));
      return h`${cabecera(x.nombre, { derecha: h`<button class="redondo" data-a="${a('articuloForma', { id })}" aria-label="Editar">${ic('pencil-simple', 24)}</button>` })}<div class="px"><p>${etiqueta(x)}</p>
        ${dato('Cuánto hay', cuantasHay(x))}${dato('Caduca', x.caduca && `${mesEscrito(x.caduca)}. ${e === 'vencido' ? 'Ya no se usa' : `Sirve hasta el ${fechaLarga(sirveHasta(x.caduca))}`}`)}${dato('Presentación', x.presentacion)}${dato('Ingrediente', ingr.join(' y '))}${dato('Etiqueta', x.horas && `Cada ${x.horas} horas, máximo ${cuenta(x.maximo)} al día`)}${dato('Nota', x.nota)}
        ${x.lista === 'medicinas' && !['vencido', 'falta'].includes(e) && !nino && h`<button class="bt f" data-a="${a('tomar', { id })}">${ic('pill', 21)}¿Puede tomar una?</button>`}
        <button class="bt ${e === 'bien' ? 'b' : ''} f" data-a="${a('reponer', { id })}">${ic('arrows-clockwise', 21)}${e === 'falta' ? 'Ya lo compré' : 'Lo reemplacé'}</button>
        ${e !== 'falta' && h`<button class="bt b f" data-a="seAcabo|${id}">${ic('package', 21)}Se acabó</button>`}
        <button class="enlace rojo" data-a="quitarArticulo|${id}">${ic('trash', 20)}Quitar del botiquín</button></div>`;
    },
  },
  reponer: {
    sinBarra: true,
    pinta({ id }) {
      const x = base.uno('articulos', id);
      return h`${cabecera(x.nombre)}<form data-f="reponer">${campo('cuantos', '¿Cuántas hay ahora?', texto('cuantos', '', { modo: 'decimal', maximo: 7, unidad: x.unidad ?? '' }), { opcional: true })}${campo('caduca', 'Caduca', texto('caduca', '', { maximo: 20, pista: '11/2027' }), { opcional: true, ayuda: 'El mes y el año que dice la caja.' })}<button class="bt f" type="submit">Guardar</button></form>`;
    },
  },

  articuloForma: {
    sinBarra: true,
    pinta(d) {
      const x = d.id ? base.uno('articulos', d.id) : { lista: d.lista ?? 'medicinas' }, med = x.lista === 'medicinas', todos = base.todos('ingredientes').map((i) => i.nombre);
      return h`${cabecera(d.id ? 'Editar' : med ? 'Una caja de medicina' : 'Agregar al botiquín')}<form data-f="articulo"><input type="hidden" name="lista" value="${x.lista}">
        ${campo('nombre', 'Nombre', texto('nombre', x.nombre, { maximo: 60, pista: med ? 'Como dice la caja' : 'Gasas, vendas…' }))}
        ${med && campo('para', '¿Para qué la usas?', fichas('para', PARA, x.para ?? 'dolor'))}
        ${med && h`${campo('ingredientes', 'Ingrediente', texto('ingredientes', c.ingredientes(x).join(', '), { maximo: 200, pista: 'Paracetamol' }), { ayuda: `Está en letra pequeña, junto al nombre. Si dos cajas traen el mismo, la app las cuenta juntas.${todos.length ? ` Ya tienes: ${todos.slice(0, 6).join(', ')}.` : ''}` })}
          ${campo('horas', 'Se puede repetir cada', texto('horas', x.horas && String(x.horas), { modo: 'numeric', maximo: 2, unidad: 'horas' }), { opcional: true })}${campo('maximo', 'Máximo en 24 horas', texto('maximo', x.maximo && decimal(x.maximo / 100, 2), { modo: 'decimal', maximo: 5, unidad: x.unidad ?? 'tabletas' }), { opcional: true, ayuda: 'Lo que diga la etiqueta para un adulto, o tu médico. La app no lo adivina.' })}`}
        <div class="dos">${campo('cuantos', '¿Cuántas hay?', texto('cuantos', x.cuantos !== undefined ? decimal(x.cuantos / 100, 2) : '', { modo: 'decimal', maximo: 7 }), { opcional: true })}${campo('unidad', 'De qué', texto('unidad', x.unidad ?? (med ? 'tabletas' : ''), { maximo: 20, pista: med ? 'tabletas' : 'sobres' }), { opcional: true })}</div>
        ${campo('pocos', 'Avísame cuando queden', texto('pocos', x.pocos !== undefined ? decimal(x.pocos / 100, 2) : '', { modo: 'decimal', maximo: 5 }), { opcional: true })}
        ${campo('caduca', 'Caduca', texto('caduca', x.caduca ? x.caduca.split('-').reverse().join('/') : '', { maximo: 20, pista: '11/2027' }), { opcional: true, ayuda: 'Sirve hasta el último día de ese mes. La app avisa un mes antes.' })}
        ${campo('presentacion', 'Presentación', texto('presentacion', x.presentacion, { maximo: 60, pista: med ? 'Tabletas de 500 mg' : 'Caja de 10' }), { opcional: true })}${campo('nota', 'Nota', parrafo('nota', x.nota), { opcional: true })}
        <button class="bt f" type="submit">Guardar</button></form>`;
    },
  },

  compras: {
    sinBarra: true,
    pinta() {
      const l = c.compras();
      return h`${cabecera('Lista de compras')}<div class="px">${l.length ? h`${l.map(({ articulo: x }) => h`<div class="fil"><button class="cuerpo" data-a="${a('articulo', { id: x.id })}"><span class="d"><b>${x.nombre}</b><small>${x.presentacion || cuantasHay(x)}</small></span></button>${etiqueta(x)}<button class="bt c b" data-a="${a('reponer', { id: x.id })}">Comprado</button></div>`)}<button class="bt f" data-a="mandarCompras">${ic('whatsapp-logo', 22)}Mandarla por WhatsApp</button><button class="bt b f" data-a="mandarCompras|otra">${ic('share-network', 21)}Por otra app</button>` : vacio('shopping-cart', 'No falta nada', 'Lo que se acabe o venza aparece aquí solo.')}</div>`;
    },
  },
};

/** Los ingredientes se escriben una vez: «Paracetamol» y «paracetamol» son el mismo. */
const plano = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
function idsDe(tx, lista) {
  const hay = new Map(tx.todos('ingredientes').map((i) => [plano(i.nombre), i.id])), ids = [];
  for (const n of lista.split(/[,;+]| y /).map((t) => t.trim()).filter(Boolean)) {
    const k = plano(n);
    if (!hay.has(k)) hay.set(k, tx.insertar('ingredientes', { nombre: n[0].toUpperCase() + n.slice(1) }).id);
    if (!ids.includes(hay.get(k))) ids.push(hay.get(k));
  }
  return ids.length ? ids : undefined;
}

export const accionesBotiquin = {
  listaBotiquin: (lista) => marco.cambiar({ lista }),
  revisar(f) {
    const hay = new Set(f.getAll('hay'));
    guardar((tx) => { for (const x of tx.todos('articulos', (y) => y.lista === 'curar' && !y.retirado)) if (x.hay !== hay.has(x.id)) tx.cambiar('articulos', x.id, { hay: hay.has(x.id), cuantos: hay.has(x.id) ? undefined : x.cuantos }); });
    ajustar('botiquin', '1');
    marco.volver();
    const n = c.compras().length;
    marco.avisar(n ? `Faltan ${n}: ya están en la lista de compras` : 'Lo tienes todo');
  },
  articulo(f, form) {
    const { d } = marco.actual(), mal = (m, k) => falla(form, new ErrorDeDatos(m, 'articulos', k)), num = (k) => (con(f.get(k)) ? centesimas(f.get(k)) : undefined), cuantos = num('cuantos'), pocos = num('pocos'), maximo = num('maximo'), horas = con(f.get('horas')) ? Number(f.get('horas')) : undefined, caduca = con(f.get('caduca')) ? leerMes(f.get('caduca')) : undefined;
    if (!con(f.get('nombre'))) return mal('Escribe el nombre', 'nombre');
    if (cuantos === null) return mal('Escribe solo el número', 'cuantos');
    if (pocos === null) return mal('Escribe solo el número', 'pocos');
    if (caduca === null) return mal('Escríbelo como en la caja: 11/2027', 'caduca');
    if (horas !== undefined && (!Number.isInteger(horas) || horas < 1 || horas > 72)) return mal('Escribe las horas, por ejemplo 6', 'horas');
    if (maximo === null || maximo === 0) return mal('Escribe cuántas al día, por ejemplo 4', 'maximo');
    if (horas && !maximo) return mal('Falta el máximo en 24 horas', 'maximo');
    if (maximo && !horas) return mal('Falta cada cuántas horas', 'horas');
    const campos = { lista: f.get('lista'), nombre: con(f.get('nombre')), para: f.get('para') || undefined, unidad: con(f.get('unidad')), cuantos, pocos, caduca, presentacion: con(f.get('presentacion')), horas, maximo, nota: con(f.get('nota')) };
    const x = guardar((tx) => {
      const ingredientes = f.get('ingredientes') ? idsDe(tx, f.get('ingredientes')) : undefined, antes = d.id && tx.uno('articulos', d.id);
      return d.id ? tx.cambiar('articulos', d.id, { ...campos, ingredientes, hay: cuantos === undefined ? antes.hay : cuantos > 0 }) : tx.insertar('articulos', { ...campos, ingredientes, hay: cuantos !== 0 });
    });
    if (d.id) return marco.volver();
    marco.ir('articulo', { id: x.id }, { cambia: true });
  },
  reponer(f, form) {
    const { d } = marco.actual(), cuantos = con(f.get('cuantos')) ? centesimas(f.get('cuantos')) : undefined, caduca = con(f.get('caduca')) ? leerMes(f.get('caduca')) : undefined, mal = (m, k) => falla(form, new ErrorDeDatos(m, 'articulos', k));
    if (cuantos === null) return mal('Escribe solo el número', 'cuantos');
    if (caduca === null) return mal('Escríbelo como en la caja: 11/2027', 'caduca');
    if (caduca && estado({ hay: true, caduca }, c.hoy()) === 'vencido') return mal('Esa fecha ya pasó: pide que te la cambien', 'caduca');
    guardar((tx) => tx.cambiar('articulos', d.id, { hay: true, cuantos, caduca }));
    marco.volver();
  },
  seAcabo(id) { guardar((tx) => tx.cambiar('articulos', id, { hay: false, cuantos: tx.uno('articulos', id).cuantos === undefined ? undefined : 0, caduca: undefined })); marco.pintar(); marco.avisar('Pasó a la lista de compras'); },
  /** Si alguna vez se tomó, no se borra: sus tomas todavía cuentan para el tope. */
  async quitarArticulo(id) {
    const usado = base.todos('sueltas', (s) => s.articulo === id).length || base.todos('recetas', (r) => r.articulo === id).length;
    if (!(await marco.confirmar({ titulo: '¿Quitarlo del botiquín?', texto: usado ? 'Lo que ya se tomó sigue en la historia.' : 'Queda 90 días en la papelera.', si: 'Quitar', peligro: true }))) return;
    guardar((tx) => (usado ? tx.cambiar('articulos', id, { retirado: true, hay: false }) : tx.borrar('articulos', id)));
    marco.volver();
  },
  async mandarCompras(por) {
    const t = listaDeCompras(c.compras());
    if (por === 'otra') return puente.compartir({ texto: t });
    if (!puente.abrirEnlace(`https://wa.me/?text=${encodeURIComponent(t)}`)) marco.avisar('No se pudo abrir WhatsApp');
  },
};
