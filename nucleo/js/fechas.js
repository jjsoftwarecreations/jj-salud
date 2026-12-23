/** Fechas sin hora como 'AAAA-MM-DD'; instantes como milisegundos. Todo en la hora local del teléfono. */
export const MINUTO = 60_000, HORA = 60 * MINUTO, DIA = 24 * HORA;
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const dos = (n) => String(n).padStart(2, '0');
const partes = (f) => f.split('-').map(Number);

export const aFecha = (t) => { const d = new Date(t); return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`; };
export const aInstante = (f, h = 0, m = 0) => { const [a, me, d] = partes(f); return new Date(a, me - 1, d, h, m).getTime(); };
export const sumarDias = (f, n) => { const [a, m, d] = partes(f); return aFecha(new Date(a, m - 1, d + n, 12)); };

/** Días de calendario de `a` a `b`; negativo si `b` ya pasó. */
export const diasEntre = (a, b) => { const [x, y] = [partes(a), partes(b)]; return Math.round((Date.UTC(y[0], y[1] - 1, y[2]) - Date.UTC(x[0], x[1] - 1, x[2])) / DIA); };

export const ultimoDia = (anio, mes) => new Date(anio, mes, 0).getDate();

/** El 31 de enero más un mes es el último día de febrero, no el 3 de marzo. */
export function sumarMeses(f, n) {
  const [a, m, d] = partes(f), total = a * 12 + (m - 1) + n, anio = Math.floor(total / 12), mes = total - anio * 12 + 1;
  return `${anio}-${dos(mes)}-${dos(Math.min(d, ultimoDia(anio, mes)))}`;
}

export function esFecha(f) {
  if (typeof f !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(f)) return false;
  const [a, m, d] = partes(f);
  return a >= 1900 && a <= 2200 && m >= 1 && m <= 12 && d >= 1 && d <= ultimoDia(a, m);
}

export const hora = (t) => { const d = new Date(t); return `${d.getHours()}:${dos(d.getMinutes())}`; };
export const fechaCorta = (f) => { const [, m, d] = partes(f); return `${d} ${MESES[m - 1].slice(0, 3)}`; };
export const fechaLarga = (f) => { const [a, m, d] = partes(f); return `${d} de ${MESES[m - 1]} de ${a}`; };
export const fechaSinAnio = (f) => { const [, m, d] = partes(f); return `${d} de ${MESES[m - 1]}`; };
export const diaSemana = (f) => { const [a, m, d] = partes(f); return DIAS[new Date(a, m - 1, d, 12).getDay()]; };
export const hoyLargo = (f) => `${diaSemana(f)} ${partes(f)[2]}`;

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/** «6 años», «8 meses», «3 semanas». */
export function edad(nacimiento, hoy) {
  const [a, m, d] = partes(nacimiento), [x, y, z] = partes(hoy);
  const meses = (x - a) * 12 + (y - m) - (z < d ? 1 : 0);
  if (meses >= 24) return plural(Math.floor(meses / 12), 'año', 'años');
  if (meses >= 12) return meses % 12 ? `1 año y ${plural(meses % 12, 'mes', 'meses')}` : '1 año';
  if (meses >= 2) return plural(meses, 'mes', 'meses');
  return plural(Math.max(0, Math.floor(diasEntre(nacimiento, hoy) / 7)), 'semana', 'semanas');
}

/** «hoy», «ayer», «hace 6 días», «en 23 días». */
export function hace(f, hoy) {
  const n = diasEntre(f, hoy);
  if (n === 0) return 'hoy';
  if (n === 1) return 'ayer';
  if (n === -1) return 'mañana';
  return n > 0 ? `hace ${n} días` : `en ${-n} días`;
}
