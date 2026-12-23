/** Máquinas de estado: solo se puede pasar por las flechas que están aquí. */
export const MAQUINAS = {
  toma: { programada: ['sonando', 'dada', 'omitida'], sonando: ['programada', 'dada', 'omitida', 'sin respuesta'], 'sin respuesta': ['dada', 'omitida'], dada: ['omitida'], omitida: ['dada'] },
  herida: { abierta: ['vigilada', 'sanada'], vigilada: ['abierta', 'sanada'], sanada: ['abierta'] },
  documento: { vigente: ['por vencer', 'vencido'], 'por vencer': ['vigente', 'vencido'], vencido: ['vigente'] },
  receta: { activa: ['terminada'], terminada: [] },
  articulo: { bien: ['por vencer', 'vencido'], 'por vencer': ['bien', 'vencido'], vencido: ['bien'] },
  malestar: { abierto: ['en casa', 'cerrado'], 'en casa': ['abierto', 'cerrado'], cerrado: [] },
};

export class CambioInvalido extends Error {}

export function pasar(maquina, de, a) {
  const m = MAQUINAS[maquina];
  if (!m?.[de]) throw new CambioInvalido(`Estado desconocido: ${de}`);
  if (!m[de].includes(a)) throw new CambioInvalido(`No se puede pasar de «${de}» a «${a}»`);
  return a;
}
