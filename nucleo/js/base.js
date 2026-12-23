/**
 * Una base de datos pequeña: tablas con tipos, relaciones y reglas, y transacciones de todo o nada.
 * Vive en memoria y se guarda completa en cada cambio; con diez años de uso son un par de megas.
 */
import { esFecha, DIA } from './fechas.js';
import { nuevoId } from './ids.js';

export class ErrorDeDatos extends Error {
  constructor(mensaje, tabla, campo) {
    super(mensaje);
    Object.assign(this, { name: 'ErrorDeDatos', tabla, campo });
  }
}

const tipo = (nombre, revisa, extra = {}) => ({ nombre, revisa, ...extra, op() { return { ...this, opcional: true }; } });
export const t = {
  texto: (max = 200, min = 0) => tipo('texto', (v) => typeof v === 'string' && v.length <= max && v.trim().length >= min || (min && typeof v === 'string' && !v.trim() ? 'Falta escribirlo' : `Máximo ${max} letras`)),
  entero: (min, max) => tipo('entero', (v) => Number.isSafeInteger(v) && v >= min && v <= max || `Debe estar entre ${min} y ${max}`),
  fecha: () => tipo('fecha', (v) => esFecha(v) || 'No es una fecha válida'),
  instante: () => tipo('instante', (v) => Number.isSafeInteger(v) && v > 0 || 'No es una hora válida'),
  uno: (lista) => tipo('uno', (v) => lista.includes(v) || 'Elige una de las opciones', { lista }),
  siNo: () => tipo('siNo', (v) => typeof v === 'boolean' || 'Debe ser sí o no'),
  ref: (tabla) => tipo('ref', (v) => typeof v === 'string' || 'Falta elegir', { tabla }),
  refs: (tabla) => tipo('refs', (v) => Array.isArray(v) && new Set(v).size === v.length || 'Lista repetida', { tabla }),
  lista: (de) => tipo('lista', (v) => { if (!Array.isArray(v)) return 'Debe ser una lista'; for (const x of v) { const r = de.revisa(x); if (r !== true) return r; } return true; }),
  objeto: () => tipo('objeto', (v) => v !== null && typeof v === 'object' && !Array.isArray(v) || 'Formato desconocido'),
};

const PAPELERA = 90 * DIA;
const congelar = (o) => Object.freeze(o);

/** `inicial` es lo último que se guardó; ya se revisó al escribirlo, así que se abre sin volver a revisar. */
export function crearBase(esquema, { inicial, guardar = () => {}, ahora = Date.now, id = nuevoId } = {}) {
  const guardado = inicial ? migrar(JSON.parse(inicial), esquema).tablas : {};
  let datos = Object.fromEntries(Object.keys(esquema.tablas).map((n) => [n, new Map((guardado[n] ?? []).map((f) => [f.id, congelar(f)]))]));

  function revisar(tabla, fila, ver) {
    const def = esquema.tablas[tabla];
    for (const campo of Object.keys(fila)) if (!(campo in def.campos) && !['id', 'creado', 'actualizado', 'borrado'].includes(campo)) throw new ErrorDeDatos(`Campo desconocido: ${campo}`, tabla, campo);
    for (const [campo, tipoDe] of Object.entries(def.campos)) {
      const v = fila[campo];
      if (v === undefined || v === null || v === '') {
        if (!tipoDe.opcional) throw new ErrorDeDatos('Falta este dato', tabla, campo);
        continue;
      }
      const r = tipoDe.revisa(v);
      if (r !== true) throw new ErrorDeDatos(r, tabla, campo);
      if (fila.borrado) continue;
      for (const x of tipoDe.nombre === 'ref' ? [v] : tipoDe.nombre === 'refs' ? v : []) {
        const otra = ver(tipoDe.tabla, x);
        if (!otra || otra.borrado) throw new ErrorDeDatos('Apunta a algo que no existe', tabla, campo);
      }
    }
    if (fila.borrado) return;
    for (const regla of def.reglas ?? []) {
      const r = regla(fila, ver);
      if (r) throw new ErrorDeDatos(r, tabla);
    }
  }

  function unicos(tabla, filas) {
    for (const campos of esquema.tablas[tabla].unicos ?? []) {
      const vistos = new Set();
      for (const f of filas.values()) {
        if (f.borrado || campos.some((c) => f[c] === undefined || f[c] === null)) continue;
        const clave = JSON.stringify(campos.map((c) => f[c]));
        if (vistos.has(clave)) throw new ErrorDeDatos('Ya estaba anotado', tabla, campos[0]);
        vistos.add(clave);
      }
    }
  }

  /** Quién apunta a esta fila: para borrar una mascota hay que llevarse también sus documentos. */
  function dependen(tabla, idFila, filasDe) {
    const lista = [];
    for (const [otra, def] of Object.entries(esquema.tablas)) for (const [campo, tipoDe] of Object.entries(def.campos)) {
      if (tipoDe.tabla !== tabla) continue;
      for (const f of filasDe(otra).values()) if (!f.borrado && (tipoDe.nombre === 'refs' ? (f[campo] ?? []).includes(idFila) : f[campo] === idFila)) lista.push({ tabla: otra, campo, fila: f, varias: tipoDe.nombre === 'refs' });
    }
    return lista;
  }

  const aTexto = (d) => JSON.stringify({ version: esquema.version, tablas: Object.fromEntries(Object.entries(d).map(([n, m]) => [n, [...m.values()]])) });

  /** Todo lo que haga `hacer` se guarda junto, o no se guarda nada. */
  function transaccion(hacer) {
    // Un solo instante para todo: así la papelera sabe qué se borró junto.
    const t = ahora(), nuevas = {}, tocadas = [];
    const filas = (n) => nuevas[n] ?? datos[n];
    const propia = (n) => (nuevas[n] ??= new Map(datos[n]));
    const ver = (n, x) => filas(n).get(x);
    const poner = (n, fila) => { propia(n).set(fila.id, congelar(fila)); tocadas.push([n, fila.id]); return fila; };
    const historial = (n, antes, despues) => {
      if (!esquema.tablas[n].historial || !esquema.tablas.cambios) return;
      const campos = Object.keys({ ...antes, ...despues }).filter((c) => c !== 'actualizado' && JSON.stringify(antes[c]) !== JSON.stringify(despues[c]));
      if (campos.length) poner('cambios', { id: id(t), creado: t, actualizado: t, tabla: n, fila: despues.id, antes: Object.fromEntries(campos.map((c) => [c, antes[c] ?? null])), despues: Object.fromEntries(campos.map((c) => [c, despues[c] ?? null])) });
    };
    const tx = {
      uno: ver,
      todos: (n, si = () => true) => [...filas(n).values()].filter((f) => !f.borrado && si(f)),
      insertar(n, campos) {
        return poner(n, { ...campos, id: campos.id ?? id(t), creado: t, actualizado: t });
      },
      cambiar(n, idFila, campos) {
        const antes = ver(n, idFila);
        if (!antes || antes.borrado) throw new ErrorDeDatos('Ya no existe', n);
        const despues = { ...antes, ...campos, id: idFila, creado: antes.creado, actualizado: t };
        for (const [c, v] of Object.entries(despues)) if (v === undefined) delete despues[c];
        historial(n, antes, despues);
        return poner(n, despues);
      },
      borrar(n, idFila) {
        const antes = ver(n, idFila);
        if (!antes || antes.borrado) return;
        for (const d of dependen(n, idFila, filas)) {
          const quedan = d.varias ? d.fila[d.campo].filter((x) => x !== idFila) : [];
          if (d.varias && quedan.length) tx.cambiar(d.tabla, d.fila.id, { [d.campo]: quedan });
          else if (!d.varias && esquema.tablas[d.tabla].campos[d.campo].opcional) tx.cambiar(d.tabla, d.fila.id, { [d.campo]: undefined });
          else tx.borrar(d.tabla, d.fila.id);
        }
        poner(n, { ...ver(n, idFila), borrado: t, actualizado: t });
      },
      /** Vuelve de la papelera junto con lo que se borró en el mismo momento. */
      restaurar(n, idFila) {
        const f = ver(n, idFila);
        if (!f?.borrado) return;
        const cuando = f.borrado;
        for (const m of Object.keys(esquema.tablas)) for (const x of [...filas(m).values()]) if (x.borrado === cuando) { const viva = { ...x, actualizado: t }; delete viva.borrado; poner(m, viva); }
      },
      quitar(n, idFila) { propia(n).delete(idFila); tocadas.push([n, idFila]); },
      /** Una fila de un respaldo: conserva su id y sus fechas. */
      traer(n, fila) { poner(n, { ...fila }); },
    };
    const salida = hacer(tx);
    for (const [n, x] of tocadas) { const f = ver(n, x); if (f) revisar(n, f, ver); }
    for (const n of Object.keys(nuevas)) unicos(n, nuevas[n]);
    if (tocadas.length) {
      const siguiente = { ...datos, ...nuevas };
      guardar(aTexto(siguiente));
      datos = siguiente;
    }
    return salida;
  }

  return {
    transaccion,
    uno: (n, x) => { const f = datos[n].get(x); return f && !f.borrado ? f : undefined; },
    todos: (n, si = () => true) => [...datos[n].values()].filter((f) => !f.borrado && si(f)),
    papelera: () => Object.entries(datos).flatMap(([n, m]) => [...m.values()].filter((f) => f.borrado).map((fila) => ({ tabla: n, fila }))).sort((a, b) => b.fila.borrado - a.fila.borrado),
    texto: () => aTexto(datos),
    vacia: () => Object.entries(datos).every(([n, m]) => n === 'ajustes' || m.size === 0),

    /** Saca de la papelera lo que lleva más de 90 días. Devuelve las filas, para borrar también sus archivos. */
    vaciarPapelera() {
      const viejas = this.papelera().filter(({ fila }) => ahora() - fila.borrado > PAPELERA);
      if (viejas.length) transaccion((tx) => { for (const { tabla, fila } of viejas) tx.quitar(tabla, fila.id); });
      return viejas;
    },

    /**
     * Trae lo de un respaldo. Con el mismo id gana lo más reciente, así que repetirlo no duplica nada. Si lo mismo se
     * anotó dos veces con distinto id (el peso de un día, una toma), también queda solo lo más reciente.
     */
    combinar(texto, { omitir = () => false } = {}) {
      const leido = migrar(JSON.parse(texto), esquema);
      let nuevas = 0;
      transaccion((tx) => {
        for (const [n, lista] of Object.entries(leido.tablas)) {
          if (!esquema.tablas[n]) continue;
          for (const fila of lista) {
            if (omitir(n, fila)) continue;
            const mia = tx.uno(n, fila.id);
            if (mia && fila.actualizado <= mia.actualizado) continue;
            if (!fila.borrado) {
              const igual = (esquema.tablas[n].unicos ?? []).flatMap((campos) => tx.todos(n, (x) => x.id !== fila.id && campos.every((c) => x[c] !== undefined && x[c] === fila[c])));
              if (igual.some((x) => x.actualizado >= fila.actualizado)) continue;
              for (const x of igual) tx.quitar(n, x.id);
            }
            tx.traer(n, fila); nuevas++;
          }
        }
      });
      return nuevas;
    },

    /** Deja la app como recién instalada. */
    vaciar() {
      transaccion((tx) => { for (const n of Object.keys(esquema.tablas)) for (const f of datos[n].values()) tx.quitar(n, f.id); });
    },
  };
}

export function migrar(leido, esquema) {
  if (!leido?.tablas || !Number.isInteger(leido.version)) throw new ErrorDeDatos('El archivo no tiene el formato de esta app');
  if (leido.version > esquema.version) throw new ErrorDeDatos('El respaldo es de una versión más nueva. Actualiza la app primero');
  let d = leido;
  for (let v = leido.version; v < esquema.version; v++) d = { version: v + 1, tablas: esquema.migraciones[v](d.tablas) };
  return d;
}
