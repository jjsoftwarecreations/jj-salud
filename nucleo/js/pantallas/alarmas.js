/** Que las alarmas suenen de verdad: los permisos, lo de Samsung y una prueba. */
import { h, ic } from '../html.js';
import { cabecera, marco } from '../marco.js';
import { puente } from '../puente.js';
import { reloj } from '../reloj.js';

const PERMISOS = [
  ['avisos', 'bell-ringing', 'Mostrar avisos', 'Sin esto no aparece nada.'],
  ['exactas', 'clock', 'Sonar a la hora exacta', 'Si no, Android la puede atrasar.'],
  ['pantalla', 'device-mobile', 'Encender la pantalla', 'Para verla con el teléfono bloqueado.'],
  ['bateria', 'battery-charging', 'Funcionar aunque no la abras', 'Que el ahorro de batería no la duerma.'],
];

/** `cfg`: { nombre, avisos(): lista normal, sincronizar(), prueba: { titulo, texto, si } } */
export function alarmas(cfg) {
  return {
    pantallas: {
      alarmas: {
        sinBarra: true,
        pinta(d) {
          const faltan = puente.faltantes();
          return h`${cabecera('Alarmas')}<div class="px"><p class="intro">${faltan.length ? 'Falta un permiso para que suenen siempre.' : 'Todo listo para que suenen.'}</p>
            ${PERMISOS.map(([k, i, t, x]) => h`<div class="fil"><span class="ico">${ic(i, 25)}</span><span class="d"><b>${t}</b><small>${x}</small></span>${faltan.includes(k) ? h`<button class="bt c" data-a="permiso|${k}">Permitir</button>` : h`<span class="ok">${ic('check:b', 20)}</span>`}</div>`)}
            <button class="bt b f" data-a="probarAlarma">${ic('play', 21)}Probar una alarma</button>
            <div class="nota">${ic('warning-circle', 27)}<div><b>Si tu teléfono es Samsung</b>Abre Ajustes, Batería, Límites de uso en segundo plano, y agrega ${cfg.nombre} a las apps que nunca se suspenden.</div></div>
            ${d.sigue && h`<button class="bt f" data-a="volver">Seguir</button>`}</div>`;
        },
      },
    },
    acciones: {
      async permiso(k) { if (k === 'avisos') await puente.pedirAvisos(); if (k !== 'avisos' || puente.faltantes().includes('avisos')) puente.abrirAjuste(k); marco.pintar(); },
      probarAlarma() {
        puente.programar([...cfg.avisos(), { id: `prueba-${reloj.ahora()}`, cuando: reloj.ahora() + 8000, ...cfg.prueba, no: 'No sonó bien', pregunta: '', motivos: [] }]);
        marco.avisar('Suena en 8 segundos. Bloquea el teléfono para probar bien');
        setTimeout(() => cfg.sincronizar(), 90_000);
      },
    },
  };
}
