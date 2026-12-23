/** Lo que cambia con la edad. Con niños la app no calcula medicinas, y con los extremos manda a consultar antes. */
export function anios(nacimiento, hoy) {
  if (!nacimiento) return null;
  const [a, m, d] = nacimiento.split('-').map(Number), [x, y, z] = hoy.split('-').map(Number);
  return x - a - (y < m || (y === m && z < d) ? 1 : 0);
}

/** 'bebe' (menos de 1), 'pequeno' (hasta 4), 'nino' (hasta 11), 'joven' (hasta 17), 'adulto', 'mayor' (desde 65) o null. */
export function etapa(nacimiento, hoy) {
  const n = anios(nacimiento, hoy);
  if (n === null) return null;
  return n < 1 ? 'bebe' : n < 5 ? 'pequeno' : n < 12 ? 'nino' : n < 18 ? 'joven' : n < 65 ? 'adulto' : 'mayor';
}

/** «58 años», «8 meses». */
export const esNino = (e) => ['bebe', 'pequeno', 'nino'].includes(e);

/** ¿Se consulta antes de probar medidas de casa? Devuelve por qué, o null. */
export function consultaAntes(e, malestar) {
  if (e === 'bebe') return 'Con un bebé no se espera: llama a su pediatra.';
  if (e === 'pequeno') return 'Con un niño pequeño, primero el pediatra.';
  if (malestar.antes && e === 'mayor') return 'Una persona mayor se deshidrata más rápido: consulta antes.';
  if (malestar.antes && e === 'nino') return 'Un niño se deshidrata más rápido: consulta antes.';
  return null;
}
