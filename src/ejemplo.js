/** Rosa y Luis no existen. Las fechas se cuentan desde hoy, para que siempre se vea algo que toca y algo que se acerca. */
import { DIA, HORA, aInstante, sumarDias } from '../nucleo/js/fechas.js';
import { PARTIDA } from './reglas/botiquin.js';
import { ajustar, archivos, c, guardar } from './datos.js';

export function datosDeEjemplo(hoy, ahora) {
  const d = (n) => sumarDias(hoy, n), mes = (n) => d(n).slice(0, 7), a = (n, h, m = 0) => aInstante(d(n), h, m), R = 'ej-rosa', L = 'ej-luis';
  const anios = (n, dias) => `${Number(hoy.slice(0, 4)) - n}${d(dias).slice(4)}`.replace('-02-29', '-02-28');
  const visita = (id, dias, tipo, motivo, x = {}) => ({ id: `ej-v${id}`, persona: R, fecha: d(dias), tipo, motivo, ...x });
  const inicio = a(-2, 6), tomas = [];
  for (let n = 0; n < 21; n++) { const cuando = inicio + n * 8 * HORA; if (cuando < ahora - 20 * 60_000) tomas.push({ receta: 'ej-anti', n, estado: 'dada', cuando: cuando + (n % 3) * 120_000 + 60_000 }); }
  const primera = a(-13, 8);
  for (let n = 0; n < 14; n++) { const cuando = primera + n * DIA; if (cuando < ahora - 20 * 60_000) tomas.push({ receta: 'ej-pres', n, estado: n === 5 ? 'omitida' : 'dada', cuando: cuando + 60_000, motivo: n === 5 ? 'Se me pasó la hora' : undefined }); }
  const CURAR = { gasas: [1000], suero: [200, -30], vendas: [200], termometro: [undefined, 0, 'Funciona. Revisado en octubre'], tijeras: [], pinzas: [], guantes: [200], esparadrapo: [0], curitas: [1200], antiseptico: [undefined, 420] };
  return {
    personas: [
      { id: R, nombre: 'Rosa', nacimiento: anios(58, -140), sangre: 'O positivo', alergias: 'penicilina', tiene: 'Presión alta' },
      { id: L, nombre: 'Luis', nacimiento: anios(29, -60), sangre: 'O positivo' },
    ],
    contactos: [
      { id: 'ej-paz', nombre: 'Dr. Paz', rol: 'doctor', que: 'Medicina interna', numero: '099 000 0000', orden: 1 },
      { id: 'ej-leon', nombre: 'Dra. León', rol: 'doctor', que: 'Odontología', numero: '098 000 0000', orden: 2 },
      { id: 'ej-farm', nombre: 'Farmacia de la esquina', rol: 'farmacia', que: 'Entrega a domicilio', numero: '02 555 0100', orden: 3 },
      { id: 'ej-hijo', nombre: 'Luis, su hijo', rol: 'familia', que: 'Avisar primero a él', numero: '097 000 0000', personas: [R], orden: 4 },
    ],
    visitas: [
      visita(1, -3, 'medicina', 'Dolor de garganta y fiebre, 3 días', { donde: 'Clínica del centro', contacto: 'ej-paz', dijeron: 'Infección de garganta.', mandaron: 'Antibiótico, 21 cápsulas. Reposo y líquidos.', volver: d(17), volverHora: '10:30' }),
      visita(2, -28, 'examen', 'Exámenes de sangre', { donde: 'Laboratorio', dijeron: 'Todo en orden. Repetir en un año.' }),
      visita(3, -74, 'emergencia', 'Se torció el tobillo', { donde: 'Emergencias del hospital', dijeron: 'Esguince leve, sin fractura.', mandaron: 'Radiografía. 7 días de reposo y hielo.' }),
      visita(4, -142, 'control', 'Control anual', { donde: 'Centro de salud', dijeron: 'Bajar la sal. Seguir con la medicina de la presión.' }),
      visita(5, -282, 'vacuna', 'Vacuna contra la influenza', { donde: 'Centro de salud' }),
      visita(6, -405, 'dentista', 'Dentista', { contacto: 'ej-leon', dijeron: 'Limpieza y una calza.' }),
      visita(7, -564, 'control', 'Control de la presión', { donde: 'Centro de salud', dijeron: 'Empieza la medicina diaria.' }),
      visita(8, -659, 'vista', 'Examen de la vista', { donde: 'Óptica del centro', dijeron: 'Lentes nuevos.' }),
      visita(9, -854, 'examen', 'Examen general', { donde: 'Laboratorio', dijeron: 'Colesterol y azúcar.' }),
      visita(10, -985, 'terapia', 'Terapia física', { donde: 'Centro de rehabilitación', dijeron: 'Diez sesiones, rodilla derecha.' }),
      { id: 'ej-v11', persona: L, fecha: d(-37), tipo: 'dentista', motivo: 'Limpieza dental', contacto: 'ej-leon' },
    ],
    ingredientes: [{ id: 'ej-i1', nombre: 'Paracetamol' }, { id: 'ej-i2', nombre: 'Fenilefrina' }, { id: 'ej-i3', nombre: 'Losartán' }],
    articulos: [
      ...PARTIDA.map(([k, nombre, unidad, pocos]) => { const [cuantos, vence, nota] = CURAR[k]; return { id: `ej-${k}`, lista: 'curar', partida: k, nombre, unidad: unidad || undefined, pocos: pocos ? pocos * 100 : undefined, hay: cuantos !== 0, cuantos, caduca: vence ? mes(vence) : undefined, nota }; }),
      { id: 'ej-analgesico', lista: 'medicinas', nombre: 'Analgésico', para: 'dolor', presentacion: 'Tabletas de 500 mg', ingredientes: ['ej-i1'], horas: 6, maximo: 400, hay: true, cuantos: 1400, unidad: 'tabletas', pocos: 400, caduca: mes(430) },
      { id: 'ej-antigripal', lista: 'medicinas', nombre: 'Antigripal', para: 'otro', presentacion: 'Sobres', ingredientes: ['ej-i1', 'ej-i2'], horas: 8, maximo: 300, hay: true, cuantos: 500, unidad: 'sobres', caduca: mes(200) },
      { id: 'ej-presion', lista: 'medicinas', nombre: 'Tabletas de la presión', para: 'otro', ingredientes: ['ej-i3'], hay: true, cuantos: 500, unidad: 'tabletas', caduca: mes(310) },
    ],
    recetas: [
      { id: 'ej-anti', persona: R, nombre: 'Antibiótico', cantidad: '1 cápsula', cadaHoras: 8, dias: 7, inicio, contacto: 'ej-paz', recetada: d(-3), visita: 'ej-v1', para: 'la garganta', indicacion: 'Con comida' },
      { id: 'ej-pres', persona: R, nombre: 'Presión', cantidad: '1 tableta', cadaHoras: 24, inicio: primera, contacto: 'ej-paz', recetada: d(-142), visita: 'ej-v4', para: 'la presión', articulo: 'ej-presion', porToma: 100 },
    ],
    tomas,
    sueltas: [23.5, 16.5, 9.5, 1.5].map((h, i) => ({ id: `ej-s${i}`, persona: R, articulo: 'ej-analgesico', cuando: ahora - h * HORA, unidades: 100 })),
    medidas: [
      ...[[-126, 68_000], [-95, 67_600], [-63, 67_900], [-31, 66_800], [0, 66_200]].map(([n, valor], i) => ({ id: `ej-p${i}`, persona: R, tipo: 'peso', cuando: Math.min(a(n, 7, 30), ahora - 60_000), valor })),
      { id: 'ej-alt', persona: R, tipo: 'altura', cuando: a(-142, 9), valor: 1580 },
      ...[[-142, 148, 92], [-74, 138, 88], [-31, 132, 84], [-3, 128, 82]].map(([n, valor, valor2], i) => ({ id: `ej-t${i}`, persona: R, tipo: 'presion', cuando: a(n, 9, 15), valor, valor2 })),
      ...[[-4, 20, 386], [-3, 7, 382], [-2, 8, 372]].map(([n, h, valor], i) => ({ id: `ej-f${i}`, persona: R, tipo: 'temperatura', cuando: a(n, h), valor })),
      { id: 'ej-glu', persona: R, tipo: 'glucosa', cuando: a(-28, 8), valor: 92 },
      { id: 'ej-pl', persona: L, tipo: 'peso', cuando: a(-20, 7), valor: 74_500 },
    ],
    malestares: [
      { id: 'ej-m1', persona: R, que: 'cabeza', estado: 'cerrado', intensidad: 5, hizo: ['Agua y descanso'], cerrado: a(-20, 20), mejoro: true, creado: a(-20, 17, 40) },
      { id: 'ej-m2', persona: R, que: 'cabeza', estado: 'cerrado', intensidad: 3, hizo: ['Agua y descanso'], cerrado: a(-9, 13), mejoro: true, creado: a(-9, 10, 20) },
    ],
    tarjetas: [{ id: 'ej-tar', persona: R, sangre: 'O positivo', alergia: 'Penicilina', toma: '1 para la presión', tiene: 'Presión alta', avisar: 'Luis, su hijo', numero: '097 000 0000', alDia: hoy }],
  };
}

export async function cargarEjemplo() {
  const datos = datosDeEjemplo(c.hoy(), c.ahora()), foto = async (n) => archivos.guardarFoto(await (await fetch(`ejemplo/${n}.jpg`)).blob(), { foco: [0.5, 0] });
  const receta = await foto('receta'), examen = await foto('examen');
  datos.visitas[0].archivos = [receta]; datos.visitas[1].archivos = [examen]; datos.recetas[0].archivos = [receta];
  guardar((tx) => {
    // Cada fila conserva la fecha en que «pasó», para que la historia salga en orden.
    for (const [t, filas] of Object.entries(datos)) filas.forEach((f, i) => tx.traer(t, { creado: f.cuando ?? c.ahora() - 30 * DIA + i, actualizado: c.ahora(), id: `ej-${t}-${i}`, ...Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined)) }));
  });
  ajustar('partida', '1'); ajustar('botiquin', '1'); ajustar('actual', 'ej-rosa');
}

