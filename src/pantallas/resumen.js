/** La hoja para la cita: se elige qué lleva y se agregan las preguntas, para no olvidarlas en el consultorio. */
import { fechaCorta, fechaSinAnio } from '../../nucleo/js/fechas.js';
import { cabecera, campo, fichas, parrafo } from '../../nucleo/js/marco.js';
import { contar } from '../../nucleo/js/numeros.js';
import { esPdf } from '../../nucleo/js/nombres.js';
import { actual, c, conArticulo, fechaClara, h, ic, marco, mayuscula, puente } from '../comun.js';
import { MEDIDAS, TIPOS_MEDIDA } from '../reglas/medidas.js';
import { ajustar, archivos } from '../datos.js';
import { hojaDeResumen } from '../hojas.js';

const SECCIONES = [['alergias', 'Alergias y enfermedades'], ['toma', 'Lo que toma'], ['desde', 'Desde la última visita'], ['medidas', 'Medidas'], ['examenes', 'Exámenes']];
const examenes = (p) => c.visitas(p.id).filter((v) => ['examen', 'imagen'].includes(v.tipo)).slice(0, 5);
const preguntasDe = (p) => JSON.parse(c.ajuste('preguntas') ?? '{}')[p.id] ?? '';

export function partesDe(p, quiere) {
  const l = [], d = c.desdeLaUltima(p.id), act = c.activas(p.id), ex = examenes(p);
  if (quiere.includes('alergias')) { l.push(['Alergias', [p.alergias ? mayuscula(p.alergias) : 'Ninguna anotada']]); if (p.tiene) l.push(['Tiene', [mayuscula(p.tiene)]]); }
  if (quiere.includes('toma')) l.push(['Toma ahora', act.length ? act.map((r) => { const t = c.comoToma(r); return `${r.nombre}: ${t}${r.indicacion ? `, ${r.indicacion.toLowerCase()}` : ''}`; }) : ['Ninguna medicina']]);
  if (quiere.includes('desde')) l.push([d.hay ? `Desde la última visita, el ${fechaSinAnio(d.desde)}` : 'En los últimos 90 días', d.lista.length ? d.lista : ['Nada anotado']]);
  if (quiere.includes('examenes') && ex.length) l.push(['Exámenes', ex.map((v) => `${v.motivo}, ${fechaClara(v.fecha)}${v.archivos?.length ? `, ${contar(v.archivos.length, 'papel', 'papeles')}` : ''}${v.dijeron ? `. ${v.dijeron.split('\n')[0]}` : ''}`)]);
  return l;
}
const medidasDe = (p, quiere) => (quiere.includes('medidas') ? TIPOS_MEDIDA.map((tipo) => ({ tipo, lista: c.medidas(p.id, tipo) })).filter((m) => m.lista.length) : []);

export const pantallasResumen = {
  resumen: {
    sinBarra: true,
    pinta(d) {
      const p = actual(), quiere = (d.quiere ??= SECCIONES.map(([k]) => k)), cita = c.citas(p.id)[0], para = cita && c.conQuien(cita), fotos = examenes(p).flatMap((v) => (v.archivos ?? []).filter((n) => !esPdf(n))).length;
      return h`${cabecera('Resumen para el doctor')}<form data-f="resumen" data-c="quieroResumen">${campo('quiere', '¿Qué lleva?', fichas('quiere', SECCIONES, quiere, { varias: true }))}
        <div class="papel"><b class="titulo">${c.quien(p)}</b><p class="gris">Resumen${para ? ` para ${conArticulo(para)}, ${fechaCorta(cita.volver)}` : ''}</p>${partesDe(p, quiere).map(([t, l]) => h`<h3>${t}</h3>${l.map((x) => h`<p>${x}</p>`)}`)}${medidasDe(p, quiere).length > 0 && h`<h3>Medidas</h3>${medidasDe(p, quiere).map((m) => h`<p>${MEDIDAS[m.tipo].titulo}: ${MEDIDAS[m.tipo].decir(m.lista[0].valor, m.lista[0].valor2)}</p>`)}`}</div>
        ${campo('preguntas', '¿Qué quieres preguntar?', parrafo('preguntas', d.preguntas ?? preguntasDe(p), '¿Los dolores de cabeza son por la presión?'), { opcional: true, ayuda: 'Una por renglón. Se quedan guardadas para la próxima.' })}
        ${fotos > 0 && campo('adjunta', 'Fotos de los exámenes', fichas('adjunta', [['si', `Agregar ${contar(fotos, 'foto', 'fotos')} detrás`], ['', 'Solo la hoja']], d.adjunta ?? ''))}
        <button class="bt f" type="submit">${ic('share-network', 21)}Compartir el PDF</button></form>`;
    },
  },
};

export const accionesResumen = {
  quieroResumen() { const f = new FormData(document.querySelector('form')); if (JSON.stringify(f.getAll('quiere')) !== JSON.stringify(marco.actual().d.quiere)) marco.cambiar({ quiere: f.getAll('quiere'), preguntas: f.get('preguntas'), adjunta: f.get('adjunta') }); },
  async resumen(f) {
    const p = actual(), quiere = f.getAll('quiere'), preguntas = f.get('preguntas').trim(), cita = c.citas(p.id)[0], para = cita && c.conQuien(cita);
    ajustar('preguntas', JSON.stringify({ ...JSON.parse(c.ajuste('preguntas') ?? '{}'), [p.id]: preguntas || undefined }));
    const fotos = f.get('adjunta') === 'si' ? await Promise.all(examenes(p).flatMap((v) => (v.archivos ?? []).filter((n) => !esPdf(n))).map(archivos.bytes)) : [];
    const { pdf, cortado } = await hojaDeResumen({ quien: c.quien(p), para: para && conArticulo(para), partes: partesDe(p, quiere), medidas: medidasDe(p, quiere), preguntas: preguntas.split('\n').map((x) => x.trim()).filter(Boolean), fotos });
    await puente.compartir({ nombre: `Resumen de ${p.nombre}.pdf`.replace(/[^\p{L}\p{N} ._-]/gu, ''), tipo: 'application/pdf', bytes: pdf });
    if (cortado.length) marco.avisar('No cupo todo en una hoja: quita algo si lo que falta importa');
  },
};

