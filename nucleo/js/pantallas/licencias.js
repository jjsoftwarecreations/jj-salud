/** Las licencias de lo que la app trae de otros: letras, iconos y bibliotecas. */
import { h } from '../html.js';
import { cabecera, marco } from '../marco.js';

export const pantallasLicencias = {
  licencias: { sinBarra: true, pinta: (d) => h`${cabecera('Licencias')}<pre class="licencias">${d.texto}</pre>` },
};

export const accionesLicencias = {
  async licencias() { marco.ir('licencias', { texto: await (await fetch('licencias.txt')).text() }); },
};
