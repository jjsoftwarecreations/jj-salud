/** Las fotos y los PDF de una app. `zona` dice si van en la parte abierta o en la que pide clave. */
import { nuevoId } from './ids.js';
import { puente } from './puente.js';
import { reloj } from './reloj.js';
import { abrirImagen, achicar, miniatura } from './imagen.js';
import { tamano } from './numeros.js';
import { chica } from './nombres.js';

export const MAXIMO_PDF = 25 * 1024 * 1024;
export class MuyGrande extends Error { constructor(bytes) { super('muy grande'); this.enEspanol = `Ese PDF pesa ${tamano(bytes)} y el máximo son 25 MB. Prueba escaneando solo las hojas que importan`; } }

export function crearArchivos(zona = 'abierta') {
  const url = (nombre) => puente.url(nombre, zona);
  return {
    url, urlChica: (nombre) => url(chica(nombre)),
    bytes: (nombre) => puente.bytes(nombre, zona),

    async guardarFoto(blob, { maximo = 1600, foco } = {}) {
      const i = await abrirImagen(blob), nombre = `${nuevoId(reloj.ahora())}.jpg`;
      await puente.guardarArchivo(nombre, await achicar(i, maximo), zona);
      await puente.guardarArchivo(chica(nombre), await miniatura(i, 360, foco), zona);
      i.close?.();
      return nombre;
    },
    async guardarPdf(archivo) {
      if (archivo.size > MAXIMO_PDF) throw new MuyGrande(archivo.size);
      const nombre = `${nuevoId(reloj.ahora())}.pdf`;
      await puente.guardarArchivo(nombre, archivo, zona);
      return nombre;
    },

    /** Las hojas de un PDF como imágenes, para verlas dentro de la app. */
    hojasPdf: (nombre) => puente.hojasPdf(nombre, zona),

    /** Borra las fotos y los PDF que no estén en `usa`. */
    limpiar(usa) { for (const n of Object.keys(puente.lista(zona))) if (/\.(jpg|pdf)$/.test(n) && !usa.has(n)) puente.borrar(n, zona); },
  };
}
