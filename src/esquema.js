/** Qué guarda la app y qué no deja pasar. Todo esto va en la zona cerrada: sin la clave no se puede leer. */
import { t } from '../nucleo/js/base.js';
import { conMiniaturas } from '../nucleo/js/nombres.js';
import { reloj } from '../nucleo/js/reloj.js';
import { TIPOS_MEDIDA } from './reglas/medidas.js';
import { TIPOS_VISITA } from './reglas/visitas.js';
import { MALESTARES } from './contenido/malestares.js';

const archivos = () => t.lista(t.texto(80, 1)).op();
const mes = () => ({ ...t.texto(7), revisa: (v) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v) || 'Escríbelo como en la caja: 11/2026', op() { return { ...this, opcional: true }; } });
const noFutura = (campo) => (f) => f[campo] && f[campo] > reloj.hoy() && 'La fecha todavía no llega';
const cantidad = () => t.entero(1, 100_000);

export const SANGRES = ['O positivo', 'O negativo', 'A positivo', 'A negativo', 'B positivo', 'B negativo', 'AB positivo', 'AB negativo'];
export const ROLES = [['doctor', 'Doctor', 'stethoscope'], ['hospital', 'Hospital o clínica', 'hospital'], ['farmacia', 'Farmacia', 'pill'], ['familia', 'Familia', 'user'], ['otro', 'Otro', 'phone']];
export const PARA = [['dolor', 'Dolor o fiebre'], ['estomago', 'Estómago'], ['alergia', 'Alergia'], ['otro', 'Otra cosa']];

export const ESQUEMA = {
  version: 1,
  migraciones: {},
  tablas: {
    ajustes: { campos: { clave: t.texto(40, 1), valor: t.texto(4000).op() }, unicos: [['clave']] },
    cambios: { campos: { tabla: t.texto(40, 1), fila: t.texto(40, 1), antes: t.objeto(), despues: t.objeto() } },
    personas: {
      historial: true,
      campos: { nombre: t.texto(30, 1), nacimiento: t.fecha().op(), sangre: t.uno(SANGRES).op(), alergias: t.texto(300).op(), tiene: t.texto(300).op(), nota: t.texto(1000).op(), conIndice: t.siNo().op() },
      reglas: [noFutura('nacimiento')],
    },
    /** Lo que se puede leer sin la clave: solo lo que la persona escribió aquí. */
    tarjetas: { campos: { persona: t.ref('personas'), sangre: t.texto(20).op(), alergia: t.texto(80).op(), toma: t.texto(80).op(), tiene: t.texto(80).op(), avisar: t.texto(40).op(), numero: t.texto(24).op(), alDia: t.fecha() }, unicos: [['persona']] },
    contactos: { historial: true, campos: { nombre: t.texto(50, 1), rol: t.uno(ROLES.map(([r]) => r)), que: t.texto(60).op(), numero: t.texto(24, 3), personas: t.refs('personas').op(), orden: t.entero(0, 100_000) } },
    visitas: {
      historial: true,
      campos: {
        persona: t.ref('personas'), fecha: t.fecha(), tipo: t.uno(TIPOS_VISITA.map(([k]) => k)), motivo: t.texto(120, 1), contacto: t.ref('contactos').op(), quien: t.texto(60).op(), donde: t.texto(80).op(),
        dijeron: t.texto(3000).op(), mandaron: t.texto(2000).op(), volver: t.fecha().op(), volverHora: t.texto(5).op(), archivos: archivos(),
      },
      reglas: [noFutura('fecha'), (v) => v.volver && v.volver < v.fecha && 'La próxima cita va después de esta visita'],
    },
    ingredientes: { campos: { nombre: t.texto(60, 1) }, unicos: [['nombre']] },
    /** Cantidades en centésimas: media pastilla son 50. `maximo` es lo que la etiqueta deja tomar en 24 horas. */
    articulos: {
      historial: true,
      campos: {
        lista: t.uno(['curar', 'medicinas']), nombre: t.texto(60, 1), partida: t.texto(20).op(), hay: t.siNo(), cuantos: t.entero(0, 1_000_000).op(), unidad: t.texto(20).op(), pocos: t.entero(0, 1_000_000).op(), caduca: mes().op(),
        presentacion: t.texto(60).op(), para: t.uno(PARA.map(([k]) => k)).op(), ingredientes: t.refs('ingredientes').op(), horas: t.entero(1, 72).op(), maximo: cantidad().op(), nota: t.texto(500).op(), retirado: t.siNo().op(),
      },
      reglas: [(a) => !!a.horas !== !!a.maximo && 'Copia los dos datos de la etiqueta: cada cuántas horas y cuántas al día'],
    },
    recetas: {
      historial: true,
      campos: {
        persona: t.ref('personas'), nombre: t.texto(60, 1), cantidad: t.texto(40, 1), cadaHoras: t.entero(1, 24 * 60), dias: t.entero(1, 365).op(), inicio: t.instante(), indicacion: t.texto(200).op(), para: t.texto(60).op(),
        contacto: t.ref('contactos').op(), quien: t.texto(60).op(), recetada: t.fecha().op(), visita: t.ref('visitas').op(), articulo: t.ref('articulos').op(), porToma: cantidad().op(),
        archivos: archivos(), sinAlarma: t.siNo().op(), suspendida: t.instante().op(), motivo: t.texto(200).op(),
      },
      reglas: [(r) => r.articulo && !r.porToma && 'Falta cuántas se toma cada vez'],
    },
    tomas: {
      historial: true,
      campos: { receta: t.ref('recetas'), n: t.entero(0, 100_000), estado: t.uno(['dada', 'omitida']), cuando: t.instante(), motivo: t.texto(120).op(), descontadas: cantidad().op() },
      unicos: [['receta', 'n']],
      reglas: [(x) => x.estado === 'omitida' && !x.motivo && 'Falta el motivo'],
    },
    /** Lo que se tomó del botiquín sin receta. */
    sueltas: { historial: true, campos: { persona: t.ref('personas'), articulo: t.ref('articulos'), cuando: t.instante(), unidades: cantidad(), descontadas: cantidad().op() } },
    avisos: { campos: { persona: t.ref('personas'), articulo: t.ref('articulos'), cuando: t.instante() }, unicos: [['persona', 'articulo']] },
    medidas: {
      campos: { persona: t.ref('personas'), tipo: t.uno(TIPOS_MEDIDA), cuando: t.instante(), valor: t.entero(1, 1_000_000), valor2: t.entero(1, 1000).op() },
      reglas: [(m) => m.tipo === 'presion' && !m.valor2 && 'Faltan los dos números', (m) => m.tipo === 'presion' && m.valor2 >= m.valor && 'El primer número es el mayor'],
    },
    malestares: {
      historial: true,
      campos: {
        persona: t.ref('personas'), que: t.uno(MALESTARES.map((x) => x.id)), estado: t.uno(['abierto', 'en casa', 'cerrado']), intensidad: t.entero(0, 10).op(), hizo: t.lista(t.texto(80, 1)).op(), nota: t.texto(500).op(),
        pregunta: t.instante().op(), cerrado: t.instante().op(), mejoro: t.siNo().op(), senal: t.texto(120).op(),
      },
    },
  },
};

/** Los archivos que una fila necesita: para el respaldo y para borrar lo que ya nadie usa. */
export const archivosDe = (f) => conMiniaturas(f.archivos ?? []);
