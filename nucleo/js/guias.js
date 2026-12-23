/**
 * Cada guía es un grafo sin vueltas: pasos y preguntas unidos por respuestas, que siempre terminan en una salida.
 * Antes de entregar la app, `revisarGuia` recorre todos los caminos.
 */
export const SALIDAS = {
  'ahora': { titulo: 'Ve ahora', color: 'rojo' },
  'llama': { titulo: 'Llama ahora', color: 'rojo' },
  'hoy': { titulo: 'Ve hoy', color: 'fuerte' },
  'cuida': { titulo: 'Cuida y vigila', color: 'suave' },
};

export const siguientes = (paso) => (paso.salida ? [] : paso.opciones ? paso.opciones.map((o) => o.va) : [paso.va]);

/** Todos los caminos, de la entrada a una salida. Falla si hay una vuelta o un paso que no lleva a ningún lado. */
export function caminos(guia) {
  const salida = [];
  (function andar(id, camino) {
    const paso = guia.pasos[id];
    if (!paso) throw new Error(`${guia.id}: el paso «${id}» no existe`);
    if (camino.includes(id)) throw new Error(`${guia.id}: da vueltas en «${id}»`);
    const c = [...camino, id];
    if (paso.salida) return void salida.push(c);
    const van = siguientes(paso);
    if (!van.length || van.some((x) => !x)) throw new Error(`${guia.id}: «${id}» no lleva a ningún lado`);
    for (const v of van) andar(v, c);
  })(guia.inicio, []);
  return salida;
}

export function revisarGuia(guia, fuentes) {
  const fallas = [], todos = caminos(guia), usados = new Set(todos.flat());
  for (const [id, p] of Object.entries(guia.pasos)) {
    const donde = `${guia.id}/${id}`;
    if (!usados.has(id)) fallas.push(`${donde}: nadie llega a este paso`);
    if (p.salida && !SALIDAS[p.salida]) fallas.push(`${donde}: salida desconocida`);
    if (!p.texto || p.texto.length > 110) fallas.push(`${donde}: el texto falta o es muy largo`);
    if (!p.fuentes?.length) fallas.push(`${donde}: sin fuente`);
    for (const f of p.fuentes ?? []) if (!fuentes[f]) fallas.push(`${donde}: la fuente «${f}» no está en la lista`);
    if (p.opciones && p.opciones.length < 2) fallas.push(`${donde}: una pregunta necesita dos respuestas`);
  }
  return { fallas, caminos: todos.length, largo: Math.max(...todos.map((c) => c.length)) };
}

/** Un recorrido en marcha. `atras` vuelve a la pregunta anterior. */
export function empezar(guia) {
  return { guia: guia.id, camino: [guia.inicio] };
}

export function avanzar(guia, recorrido, opcion = 0) {
  const paso = guia.pasos[recorrido.camino.at(-1)], va = siguientes(paso)[opcion];
  if (!va) throw new Error('Este paso ya es una salida');
  return { ...recorrido, camino: [...recorrido.camino, va] };
}

export const atras = (recorrido) => (recorrido.camino.length > 1 ? { ...recorrido, camino: recorrido.camino.slice(0, -1) } : null);

/** Cuántos pasos faltan como máximo, para dibujar la barra de avance. */
export function avance(guia, recorrido) {
  const largo = (id) => { const p = guia.pasos[id]; return p.salida ? 0 : 1 + Math.max(...siguientes(p).map(largo)); };
  const hechos = recorrido.camino.length;
  return { paso: hechos, de: hechos + largo(recorrido.camino.at(-1)) };
}
