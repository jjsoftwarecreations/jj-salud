/** Cómo se llaman los archivos de una app. No toca el teléfono, así que las reglas lo pueden usar. */
/** La miniatura de una foto, para las listas. */
export const chica = (nombre) => nombre.replace('.jpg', '_m.jpg');
export const esPdf = (nombre) => nombre.endsWith('.pdf');

/** Los archivos que una fila necesita: para el respaldo y para borrar lo que ya nadie usa. */
export const conMiniaturas = (nombres) => nombres.filter(Boolean).flatMap((n) => (n.endsWith('.jpg') ? [n, chica(n)] : [n]));
