/** Peso, altura, presión, temperatura y glucosa. Se guardan en enteros: gramos, milímetros, décimas de grado. */
import { aMilesimas, decimal } from '../../nucleo/js/numeros.js';

const entero = (min, max) => (t) => { const v = aMilesimas(t); return v !== null && v % 1000 === 0 && v / 1000 >= min && v / 1000 <= max ? v / 1000 : null; };

export const MEDIDAS = {
  peso: { titulo: 'Peso', icono: 'scales', unidad: 'kg', modo: 'decimal', pista: 'Ej.: 66,2', leer: (t) => { const g = aMilesimas(t); return g && g >= 500 && g <= 400_000 ? g : null; }, decir: (v) => `${decimal(v / 1000, 1)} kg`, corto: (v) => decimal(v / 1000, 1), marca: 1000 },
  /** Acepta metros («1,58») o centímetros («158»). */
  altura: { titulo: 'Altura', icono: 'ruler', unidad: 'm', modo: 'decimal', pista: 'Ej.: 1,58', leer: (t) => { const v = aMilesimas(t); if (v === null) return null; const mm = v >= 3000 ? v / 100 : v; return Number.isInteger(mm) && mm >= 300 && mm <= 2500 ? mm : null; }, decir: (v) => `${decimal(v / 1000, 3)} m`, corto: (v) => decimal(v / 1000, 2), marca: 10 },
  presion: { titulo: 'Presión', icono: 'heartbeat', unidad: 'mmHg', modo: 'numeric', dos: true, pista: '120', leer: entero(40, 300), leer2: entero(20, 200), decir: (v, w) => `${v} / ${w}`, corto: (v) => String(v), marca: 10 },
  temperatura: { titulo: 'Temperatura', icono: 'thermometer', unidad: '°C', modo: 'decimal', conHora: true, pista: 'Ej.: 38,2', leer: (t) => { const v = aMilesimas(t); return v !== null && v % 100 === 0 && v >= 30_000 && v <= 45_000 ? v / 100 : null; }, decir: (v) => `${decimal(v / 10, 1)} °C`, corto: (v) => decimal(v / 10, 1), marca: 5 },
  glucosa: { titulo: 'Glucosa', icono: 'test-tube', unidad: 'mg/dl', modo: 'numeric', conHora: true, pista: 'Ej.: 95', leer: entero(10, 900), decir: (v) => `${v} mg/dl`, corto: (v) => String(v), marca: 10 },
};
export const TIPOS_MEDIDA = Object.keys(MEDIDAS);
export const decirMedida = (m) => MEDIDAS[m.tipo].decir(m.valor, m.valor2);

/** Índice de masa corporal, en décimas: 66,2 kg y 1,58 m dan 265. */
export const indice = (gramos, mm) => Math.round((gramos * 10_000) / (mm * mm));

/** ¿Es un dedazo? Un cambio de peso de más de la quinta parte en menos de un mes pide confirmar. */
export const cambioRaro = (tipo, antes, ahora) => (tipo === 'peso' && antes ? Math.abs(ahora - antes) / antes > 0.2 : tipo === 'altura' && antes ? Math.abs(ahora - antes) > 300 : false);
