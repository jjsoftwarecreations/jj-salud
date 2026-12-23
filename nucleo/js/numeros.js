/** Números como se escriben en Ecuador: coma para los decimales. */
export const decimal = (n, d = 1) => Number(n).toFixed(d).replace('.', ',').replace(/(,\d*?)0+$/, '$1').replace(/,$/, '');

/** «12,4» o «12.4» a enteros de la milésima parte. null si no es un número. */
export function aMilesimas(texto) {
  const m = /^\s*(\d{1,6})(?:[.,](\d{1,3}))?\s*$/.exec(String(texto ?? ''));
  return m ? Number(m[1]) * 1000 + Number((m[2] ?? '').padEnd(3, '0')) : null;
}

/** 12400 → «12,4 kg»; 850 → «850 g». */
export const peso = (gramos) => (gramos < 1000 ? `${gramos} g` : `${decimal(gramos / 1000, gramos % 100 ? 2 : 1)} kg`);

export const miles = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const tamano = (bytes) => (bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${decimal(bytes / 1e6, bytes < 1e7 ? 1 : 0)} MB`);
export const contar = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
