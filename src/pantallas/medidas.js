/** Peso, altura, presión, temperatura y glucosa: un número a la vez y su gráfica. Sin metas ni juicios. */
import { aFecha, aInstante, diasEntre, fechaCorta, hace, hora } from '../../nucleo/js/fechas.js';
import { cabecera, campo, marcar as falla, texto, vacio } from '../../nucleo/js/marco.js';
import { ErrorDeDatos } from '../../nucleo/js/base.js';
import { decimal } from '../../nucleo/js/numeros.js';
import { a, actual, base, c, fechaClara, h, ic, marco, mayuscula } from '../comun.js';
import { MEDIDAS, TIPOS_MEDIDA, cambioRaro, decirMedida, indice } from '../reglas/medidas.js';
import { guardar } from '../datos.js';

const AZ = '#1450E0';

/** La línea de una medida. En la presión van las dos, la de arriba más fuerte. */
export function grafica(tipo, medidas, { ancho = 344, alto = 178, corta = false } = {}) {
  const l = [...medidas].reverse(), T = MEDIDAS[tipo];
  if (l.length < 2) return '';
  const v = l.flatMap((m) => [m.valor, m.valor2].filter(Boolean)), min = Math.min(...v), max = Math.max(...v), hueco = Math.max(T.marca, (max - min) * 0.2), a0 = min - hueco, a1 = max + hueco, x0 = 14, x1 = ancho - 62, y0 = 14, y1 = alto - 30, t0 = l[0].cuando, t1 = l.at(-1).cuando;
  const X = (t) => x0 + ((x1 - x0) * (t - t0)) / Math.max(1, t1 - t0), Y = (n) => y1 - ((y1 - y0) * (n - a0)) / (a1 - a0), u = l.at(-1);
  const linea = (k, w) => h`<polyline points="${l.map((m) => `${X(m.cuando).toFixed(1)},${Y(m[k]).toFixed(1)}`).join(' ')}" fill="none" stroke="${AZ}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>${l.length < 40 && l.map((m, i) => h`<circle cx="${X(m.cuando).toFixed(1)}" cy="${Y(m[k]).toFixed(1)}" r="${i === l.length - 1 ? 6.5 : 4}" fill="${AZ}" stroke="#fff" stroke-width="2"/>`)}`;
  const guias = [min, max].filter((n, i, y) => y.indexOf(n) === i && Math.abs(Y(n) - Y(u.valor)) > 15 && (!u.valor2 || Math.abs(Y(n) - Y(u.valor2)) > 15));
  const dia = (t) => { const f = aFecha(t); return f.slice(0, 4) === c.hoy().slice(0, 4) ? fechaCorta(f) : `${fechaCorta(f)} ${f.slice(0, 4)}`; };
  return h`<svg class="grafica" viewBox="0 0 ${ancho} ${alto}" role="img" aria-label="${T.titulo}: de ${decirMedida(l[0])} a ${decirMedida(u)}">${guias.map((n) => h`<line x1="${x0}" x2="${x1}" y1="${Y(n).toFixed(1)}" y2="${Y(n).toFixed(1)}" stroke="#E3E3E3"/><text x="${ancho}" y="${(Y(n) + 5).toFixed(1)}" text-anchor="end" fill="#595959">${T.corto(n)}</text>`)}${l[0].valor2 ? linea('valor2', 2) : ''}${linea('valor', 3)}<text x="${ancho}" y="${(Y(u.valor) + 5).toFixed(1)}" text-anchor="end" font-weight="800">${T.corto(u.valor)}</text>${u.valor2 && h`<text x="${ancho}" y="${(Y(u.valor2) + 5).toFixed(1)}" text-anchor="end" font-weight="800">${T.corto(u.valor2)}</text>`}${!corta && h`<text x="${x0 - 8}" y="${alto - 6}" fill="#595959">${dia(t0)}</text><text x="${x1 + 8}" y="${alto - 6}" text-anchor="end" fill="#595959">${dia(t1)}</text>`}</svg>`;
}

const cuandoFue = (m) => { const f = aFecha(m.cuando), n = diasEntre(f, c.hoy()); return n < 7 ? hace(f, c.hoy()) : fechaClara(f); };

export const pantallasMedidas = {
  medidas: {
    sinBarra: true,
    pinta(d) {
      const p = actual(), t = d.tipo ?? 'peso', T = MEDIDAS[t], l = c.medidas(p.id, t), altura = c.medida(p.id, 'altura'), peso = c.medida(p.id, 'peso');
      return h`${cabecera(`Medidas de ${p.nombre}`)}<div class="fila-chs">${TIPOS_MEDIDA.map((k) => h`<button class="chp ${k === t && 'on'}" data-a="verMedida|${k}"><span>${ic(MEDIDAS[k].icono, 19)}${MEDIDAS[k].titulo}</span></button>`)}</div><div class="px">
        ${l.length ? h`<div class="medidas-hoy"><div><b>${decirMedida(l[0])}</b><small>${cuandoFue(l[0])}${T.conHora ? `, ${hora(l[0].cuando)}` : ''}</small></div>${t === 'peso' && altura && h`<div><b>${decirMedida(altura)}</b><small>altura, ${cuandoFue(altura)}</small></div>`}</div>${grafica(t, l.slice(0, 60))}` : vacio(T.icono, `Sin ${T.titulo.toLowerCase()} anotada`.replace('peso anotada', 'peso anotado'), 'Con el segundo número ya sale la gráfica.')}
        <button class="bt f" data-a="medir|${t}">${ic('plus:b', 20)}Anotar</button>
        ${t === 'peso' && peso && altura && h`<button class="fil" data-a="conIndice"><span class="d"><b>Índice de masa corporal</b><small>${p.conIndice ? 'Es peso dividido para altura al cuadrado. Qué significa, lo dice su médico' : 'Apagado'}</small></span>${p.conIndice ? h`<b>${decimal(indice(peso.valor, altura.valor) / 10, 1)}</b>` : ''}<span class="interruptor ${p.conIndice && 'on'}" role="switch" aria-checked="${!!p.conIndice}"></span></button>`}
        <div class="sep"></div>${l.slice(0, 100).map((m) => h`<button class="fil baja" data-a="medir|${t}|${m.id}"><span class="d">${mayuscula(fechaClara(aFecha(m.cuando)))}${T.conHora || t === 'presion' ? `, ${hora(m.cuando)}` : ''}</span><b>${decirMedida(m)}</b></button>`)}
        <p class="gris chico">Es un registro para su doctor. La app no pone metas ni dice si está bien o mal.</p></div>`;
    },
  },
};

export const accionesMedidas = {
  verMedida: (tipo) => marco.cambiar({ tipo }),
  conIndice() { const p = actual(); guardar((tx) => tx.cambiar('personas', p.id, { conIndice: !p.conIndice || undefined })); marco.pintar(); },

  async medir(tipo, id) {
    const T = MEDIDAS[tipo], m = typeof id === 'string' ? base.uno('medidas', id) : null, t = m?.cuando ?? c.ahora(), p = actual(), escrito = (v) => (v ? T.decir(v, v).split(' ')[0] : '');
    const r = await marco.hoja(() => h`<h2>${m ? 'Corregir' : `${T.titulo} de ${p.nombre}`}</h2><form data-f="medida"><input type="hidden" name="tipo" value="${tipo}"><input type="hidden" name="id" value="${m?.id ?? ''}">
      ${T.dos ? campo('valor', 'Los dos números', h`<div class="doble">${texto('valor', m ? String(m.valor) : '', { modo: 'numeric', maximo: 3, pista: '120' })}<span>/</span>${texto('valor2', m ? String(m.valor2) : '', { modo: 'numeric', maximo: 3, pista: '80' })}</div>`) : campo('valor', T.titulo, texto('valor', m ? (tipo === 'altura' ? T.corto(m.valor) : escrito(m.valor)) : '', { modo: T.modo, unidad: T.unidad, maximo: 7, pista: T.pista }))}
      <div class="dos">${campo('fecha', 'Fecha', texto('fecha', aFecha(t), { tipo: 'date' }))}${(T.conHora || T.dos) && campo('hora', 'Hora', texto('hora', hora(t).padStart(5, '0'), { tipo: 'time' }))}</div>
      <button class="bt f" type="submit">Guardar</button>${m && h`<button type="button" class="enlace rojo" data-a="borrarMedida|${m.id}">${ic('trash', 20)}Borrar</button>`}</form>`, { lista: (el) => setTimeout(() => el.querySelector('input:not([type=hidden])').focus(), 260) });
    if (r) marco.pintar();
  },
  medida(f, form) {
    const tipo = f.get('tipo'), T = MEDIDAS[tipo], p = actual(), id = f.get('id'), valor = T.leer(f.get('valor')), valor2 = T.dos ? T.leer2(f.get('valor2')) : undefined, mal = (m, k) => falla(form, new ErrorDeDatos(m, 'medidas', k));
    if (!valor) return mal(T.dos ? 'Escribe los dos números, por ejemplo 120 y 80' : `Revisa el número. ${T.pista}`, 'valor');
    if (T.dos && (!valor2 || valor2 >= valor)) return mal('El primer número es el mayor, por ejemplo 120 y 80', 'valor');
    if (!f.get('fecha')) return mal('Falta la fecha', 'fecha');
    const [hh, mm] = (f.get('hora') || hora(c.ahora())).split(':').map(Number), cuando = aInstante(f.get('fecha'), hh, mm);
    if (cuando > c.ahora() + 60_000) return mal('Esa hora todavía no llega', f.get('hora') ? 'hora' : 'fecha');
    const antes = c.medidas(p.id, tipo).find((x) => x.id !== id && x.cuando <= cuando), llave = `${valor}`;
    if (cambioRaro(tipo, antes?.valor, valor) && form.dataset.seguro !== llave) { form.dataset.seguro = llave; return mal(`Antes era ${T.decir(antes.valor)}. Si ${T.decir(valor)} está bien, toca Guardar otra vez`, 'valor'); }
    guardar((tx) => (id ? tx.cambiar('medidas', id, { valor, valor2, cuando }) : tx.insertar('medidas', { persona: p.id, tipo, cuando, valor, valor2 })));
    marco.cerrarHoja(true);
    if (tipo === 'temperatura' && valor >= 380 && !id) marco.hoja(() => h`<h2>${T.decir(valor)}: tiene fiebre</h2><p class="grande">Mira primero si hay alguna señal para no esperar.</p><button class="bt f" data-a="${a('malestar', { que: 'fiebre' })}">Revisar las señales</button><button class="bt b f" data-a="cerrarHoja">Ahora no</button>`);
  },
  borrarMedida(id) { guardar((tx) => tx.quitar('medidas', id)); marco.cerrarHoja(true); },
};
