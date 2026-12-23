/** Lo que las pantallas preguntan a la base. No sabe de pantallas ni de Android: se prueba solo. */
import { DIA, HORA, aFecha, aInstante, diaSemana, diasEntre, edad, fechaSinAnio, sumarDias, sumarMeses } from '../nucleo/js/fechas.js';
import { alcanzaHasta, avisosDeTomas, estadoToma, recetaActiva, respuestasDe, tomasEntre, totalTomas, ultimaToma } from '../nucleo/js/tomas.js';
import { etapa } from './reglas/edades.js';
import { compras, cuenta, estado, fechasDeAviso } from './reglas/botiquin.js';
import { conArticulo } from './reglas/mensaje.js';
import { tope } from './reglas/tope.js';
import { LEIDAS } from './contenido/fuentes.js';
import { malestar } from './contenido/malestares.js';

export const MOTIVOS = ['Me cayó mal', 'Ya no había', 'Se me pasó la hora', 'La suspendió el médico'];
const porFecha = (a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : b.creado - a.creado);
const porCuando = (a, b) => b.cuando - a.cuando || b.creado - a.creado;
export const cada = (r) => (r.cadaHoras % 24 === 0 ? (r.cadaHoras === 24 ? 'cada día' : `cada ${r.cadaHoras / 24} días`) : `cada ${r.cadaHoras} horas`);

export function consultas(base, ahora) {
  const hoy = () => aFecha(ahora()), c = {
    hoy, ahora,
    ajuste: (k) => base.todos('ajustes', (x) => x.clave === k)[0]?.valor,

    /** ¿Ya pasó un año desde que se leyeron las fuentes de las guías? */
    guiasViejas: () => hoy() >= sumarMeses(LEIDAS, 12),

    personas: () => base.todos('personas').sort((a, b) => a.creado - b.creado),
    persona: (id) => base.uno('personas', id),
    etapa: (p) => etapa(p?.nacimiento, hoy()),
    edad: (p) => (p.nacimiento ? edad(p.nacimiento, hoy()) : ''),
    /** «Rosa, 58 años» */
    quien: (p) => [p.nombre, c.edad(p)].filter(Boolean).join(', '),

    contactos: (p) => base.todos('contactos', (x) => !p || !x.personas?.length || x.personas.includes(p)).sort((a, b) => a.orden - b.orden || a.creado - b.creado),
    doctores: (p) => c.contactos(p).filter((x) => x.rol === 'doctor' || x.rol === 'hospital'),

    visitas: (p) => base.todos('visitas', (v) => v.persona === p).sort(porFecha),
    conQuien: (v) => (v.contacto ? base.uno('contactos', v.contacto)?.nombre : v.quien) ?? '',
    /** Las citas que vienen: el «volver» de una visita, si todavía no llega. */
    citas: (p) => c.visitas(p).filter((v) => v.volver && v.volver >= hoy() && !c.visitas(p).some((x) => x.fecha >= v.volver)).sort((a, b) => (a.volver < b.volver ? -1 : 1)),

    // ---- medicinas

    recetas: (p) => base.todos('recetas', (r) => r.persona === p).sort((a, b) => b.inicio - a.inicio),
    activas: (p) => c.recetas(p).filter((r) => recetaActiva(r, ahora())),
    respuestas: (r) => respuestasDe(base.todos('tomas', (x) => x.receta === r.id), r),
    /** Cuántas van y de cuántas. `de` es null si no tiene fin. */
    van: (r) => ({ van: [...c.respuestas(r).values()].filter((x) => x.estado === 'dada').length, de: totalTomas(r) }),
    /** Para el mensaje y el resumen: «1 tableta para la presión, cada día». */
    comoToma(r) {
      const { van, de } = c.van(r);
      return `${r.cantidad}${r.para ? ` para ${r.para}` : ` de ${r.nombre}`}, ${cada(r)}${de > 1 ? `, van ${van} de ${de}` : ''}`;
    },

    /** Las tomas de hoy, con su estado. De ayer, solo las que quedaron sin contestar. */
    tomasDeHoy(p) {
      const t = ahora(), ini = aInstante(hoy()), fin = ini + DIA - 1;
      return c.recetas(p).filter((r) => !r.suspendida).flatMap((r) => {
        const resp = c.respuestas(r), total = totalTomas(r);
        return tomasEntre(r, Math.max(ini - 12 * HORA, r.creado - 12 * HORA), fin).filter((x) => x.cuando >= ini || !resp.has(x.n)).map((x) => ({ receta: r, ...x, de: total, ultima: total !== null && x.n === total - 1, estado: estadoToma(x, resp, t), toma: resp.get(x.n) }));
      }).sort((a, b) => a.cuando - b.cuando);
    },

    /** Cuántas quedan de la caja y hasta qué día alcanzan. null si no se cuentan, o si alcanzan para terminar. */
    quedan(r) {
      const a = r.articulo && base.uno('articulos', r.articulo);
      if (!a || a.cuantos === undefined) return null;
      const hasta = alcanzaHasta(r, a.cuantos, r.porToma, ahora()), fin = ultimaToma(r);
      return { articulo: a, cuantos: a.cuantos, hasta, alcanza: fin !== null && aFecha(fin) <= hasta };
    },

    // ---- botiquín

    articulos: (lista) => base.todos('articulos', (a) => !a.retirado && (!lista || a.lista === lista)).sort((a, b) => a.creado - b.creado || (a.id < b.id ? -1 : 1)),
    estadoDe: (a) => estado(a, hoy()),
    compras: () => compras(c.articulos(), hoy()),
    ingredientes: (a) => (a.ingredientes ?? []).map((i) => base.uno('ingredientes', i)?.nombre).filter(Boolean),
    /** Todo lo que esta persona se tomó de una caja, con receta o sin ella: del tope cuenta igual. */
    tomado(p) {
      const l = base.todos('sueltas', (x) => x.persona === p).map((x) => ({ id: x.id, articulo: x.articulo, cuando: x.cuando, unidades: x.unidades }));
      for (const r of c.recetas(p)) if (r.articulo) for (const x of base.todos('tomas', (y) => y.receta === r.id && y.estado === 'dada')) l.push({ articulo: r.articulo, cuando: x.cuando, unidades: r.porToma, receta: r.id });
      return l.sort((a, b) => a.cuando - b.cuando);
    },
    tope: (p, a, unidades = 100) => tope({ articulo: a, articulos: base.todos('articulos'), tomas: c.tomado(p), unidades, ahora: ahora() }),
    /** Una receta que trae lo mismo y toca antes de que pasen las horas de la etiqueta. */
    choque(p, a) {
      const t = ahora(), mismos = new Set(base.todos('articulos', (x) => x.id === a.id || (a.ingredientes ?? []).some((i) => x.ingredientes?.includes(i))).map((x) => x.id));
      return c.activas(p).filter((r) => mismos.has(r.articulo)).flatMap((r) => tomasEntre(r, t, t + a.horas * HORA - 1).filter((x) => !c.respuestas(r).has(x.n)).map((x) => ({ receta: r, cuando: x.cuando }))).sort((x, y) => x.cuando - y.cuando)[0];
    },

    // ---- medidas y malestares

    medidas: (p, tipo) => base.todos('medidas', (m) => m.persona === p && (!tipo || m.tipo === tipo)).sort(porCuando),
    medida: (p, tipo) => c.medidas(p, tipo)[0],
    malestares: (p) => base.todos('malestares', (m) => m.persona === p).sort((a, b) => b.creado - a.creado),
    abiertos: (p) => c.malestares(p).filter((m) => m.estado !== 'cerrado'),
    /** Cuántas veces en los últimos 30 días, contando esta. */
    veces: (p, que) => c.malestares(p).filter((m) => m.que === que && ahora() - m.creado < 30 * DIA).length,

    /** Toda la historia, en orden: visitas y malestares. */
    historia(p) {
      return [
        ...c.visitas(p).map((v) => ({ tipo: 'visita', fecha: v.fecha, creado: v.creado, fila: v })),
        ...c.malestares(p).map((m) => ({ tipo: 'malestar', fecha: aFecha(m.creado), creado: m.creado, fila: m })),
      ].sort(porFecha);
    },
    /** Lo que se busca de cada cosa de la historia. */
    paraBuscar(x) {
      const f = x.fila;
      if (x.tipo === 'malestar') return [malestar(f.que).titulo, f.nota, x.fecha, fechaSinAnio(x.fecha)].join(' ');
      return [f.motivo, f.tipo, c.conQuien(f), f.donde, f.dijeron, f.mandaron, f.fecha, fechaSinAnio(f.fecha), f.fecha.slice(0, 4), ...base.todos('recetas', (r) => r.visita === f.id).map((r) => r.nombre)].join(' ');
    },

    /** Lo que se acerca: citas, medicinas que se acaban y cosas del botiquín que vencen. */
    pronto(p) {
      const h = hoy(), l = [];
      for (const v of c.citas(p)) if (diasEntre(h, v.volver) <= 60) l.push({ que: 'cita', id: v.id, fecha: v.volver, titulo: `Control${c.conQuien(v) ? ` con ${conArticulo(c.conQuien(v))}` : ''}`, detalle: [v.volverHora, v.donde || v.motivo].filter(Boolean).join(', ') });
      for (const r of c.activas(p)) {
        const q = c.quedan(r);
        if (!q || q.alcanza || diasEntre(h, q.hasta) > 7) continue;
        l.push({ que: 'quedan', id: r.id, fecha: q.hasta, titulo: q.cuantos < r.porToma ? `Se acabó: ${r.nombre}` : `${q.cuantos === 100 ? 'Queda' : 'Quedan'} ${cuenta(q.cuantos)} ${r.para ? `para ${r.para}` : `de ${r.nombre}`}`, detalle: q.cuantos < r.porToma ? 'Hay que comprar' : `Compra antes del ${diaSemana(q.hasta)} ${Number(q.hasta.slice(8))}`, urge: diasEntre(h, q.hasta) <= 2 });
      }
      for (const a of c.articulos()) { const e = estado(a, h); if (e === 'vencido' || e === 'por vencer') l.push({ que: 'articulo', id: a.id, fecha: h, titulo: `${e === 'vencido' ? 'Venció' : 'Vence pronto'}: ${a.nombre}`, detalle: 'Cámbialo en el botiquín', urge: e === 'vencido' }); }
      return l.sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0));
    },

    /** Desde la última visita al médico: qué terminó, qué molestó. Para el resumen. */
    desdeLaUltima(p) {
      const v = c.visitas(p).find((x) => ['medicina', 'control', 'emergencia'].includes(x.tipo)), desde = v ? aInstante(v.fecha) : ahora() - 90 * DIA, l = [];
      for (const r of c.recetas(p)) {
        const { van, de } = c.van(r), fin = ultimaToma(r);
        if (de > 1 && fin && fin < ahora() && fin >= desde) l.push(`${van === de ? 'Terminó' : 'Tomó'} ${r.nombre}: ${van} de ${de} tomas`);
        if (r.suspendida && r.suspendida >= desde) l.push(`Dejó de tomar ${r.nombre}${r.motivo ? `: ${r.motivo.toLowerCase()}` : ''}`);
      }
      const cuantos = new Map();
      for (const m of c.malestares(p)) if (m.creado >= desde) cuantos.set(m.que, (cuantos.get(m.que) ?? 0) + 1);
      for (const [q, n] of cuantos) l.push(`${malestar(q).titulo}: ${n === 1 ? 'una vez' : `${n} veces`}`);
      return { desde: aFecha(desde), hay: !!v, lista: l };
    },

    /**
     * Lo que Android tiene que hacer sonar en los próximos `dias`. Con el teléfono bloqueado se lee la persona y la
     * cantidad, nunca el nombre de la medicina: por eso ni siquiera se le entrega a Android.
     */
    avisos(dias = 60) {
      const t = ahora(), hasta = t + dias * DIA, l = [], alas9 = (f) => aInstante(f, 9), si = (x) => x.cuando > t && x.cuando <= hasta && l.push(x);
      for (const p of c.personas()) {
        const suyas = [];
        for (const r of c.activas(p.id)) {
          for (const x of avisosDeTomas(r, base.todos('tomas', (y) => y.receta === r.id), t, hasta)) suyas.push({ id: `t-${r.id}-${x.n}`, cuando: x.cuando, titulo: `${p.nombre}, ${r.cantidad}`, texto: 'Desbloquea para ver cuál es', pie: '', si: 'Tomada', no: 'Hoy no', pregunta: '¿Por qué no?', motivos: MOTIVOS, ir: `receta/${r.id}` });
          const fin = ultimaToma(r), q = c.quedan(r);
          if (!r.sinAlarma && (fin === null || fin > hasta)) l.push({ id: `sigue-${r.id}`, cuando: hasta - 2 * DIA, titulo: 'Abre JJ Salud', texto: `Para que las alarmas de ${p.nombre} sigan sonando`, ir: 'hoy' });
          if (q && !q.alcanza && q.cuantos >= r.porToma) si({ id: `q-${r.id}`, cuando: alas9(sumarDias(q.hasta, -3)), titulo: `A ${p.nombre} se le acaba una medicina`, texto: 'Abre la app para ver cuál', ir: `receta/${r.id}` });
        }
        const porHora = new Map(); for (const x of suyas) porHora.set(x.cuando, [...(porHora.get(x.cuando) ?? []), x]);
        for (const g of porHora.values()) if (g.length > 1) g.forEach((x, i) => { x.pie = `${i + 1} de ${g.length} a esta hora`; });
        l.push(...suyas);
        for (const v of c.citas(p.id)) si({ id: `v-${v.id}`, cuando: alas9(sumarDias(v.volver, -1)), titulo: `Mañana ${p.nombre} tiene una cita`, texto: 'Abre la app para ver dónde', ir: `visita/${v.id}` });
        for (const m of c.abiertos(p.id)) if (m.pregunta) si({ id: `m-${m.id}`, cuando: m.pregunta, titulo: `¿Cómo sigue ${p.nombre}?`, texto: 'Toca para anotarlo', ir: `mejoro/${m.id}` });
        for (const a of base.todos('avisos', (x) => x.persona === p.id)) si({ id: `a-${a.id}`, cuando: a.cuando, titulo: `${p.nombre}: ya pasó el tiempo`, texto: 'Abre la app antes de tomar otra', ir: `tomar/${a.articulo}` });
      }
      for (const a of c.articulos()) if (a.hay && a.cuantos !== 0) fechasDeAviso(a).forEach((f, i) => si({ id: `b-${a.id}-${i}`, cuando: alas9(f), titulo: i ? 'Algo del botiquín ya venció' : 'Algo del botiquín vence en un mes', texto: 'Abre la app para ver qué es', ir: `articulo/${a.id}` }));
      if (c.personas().length) si({ id: `guias-${LEIDAS}`, cuando: alas9(sumarMeses(LEIDAS, 12)), titulo: 'Las guías cumplen un año', texto: 'Pide la versión al día de JJ Salud', ir: 'fuentes' });
      const r = Number(c.ajuste('respaldo') ?? 0), base0 = r || Number(c.ajuste('estreno') ?? 0);
      if (base0 && c.personas().length) for (let k = 1; k <= 8; k++) si({ id: `r-${base0}-${k}`, cuando: alas9(sumarDias(aFecha(base0), 7 * k)) + HORA, titulo: 'Respalda JJ Salud', texto: r ? `Tu última copia fue hace ${7 * k} días` : 'Todavía no tienes una copia fuera del teléfono', ir: 'respaldo' });
      return l.sort((a, b) => a.cuando - b.cuando).slice(0, 600);
    },
  };
  return c;
}
