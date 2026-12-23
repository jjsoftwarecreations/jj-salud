/** No responde: comprobar, llamar y comprimir. La única diferencia entre edades es cómo se toca y cómo se comprime. */
const guia = ({ toca, dibujoToca, comprime, ayuda, dibujo, ciclo, fuentes }) => ({
  inicio: 'toca',
  pasos: {
    toca: { texto: toca, dibujo: dibujoToca, ayuda: 'No tardes más de 10 segundos.', fuentes: ['cruzRojaResponde'], opciones: [{ t: 'No responde', va: 'llama' }, { t: 'Responde', va: 'responde' }] },
    llama: { texto: 'Llama al 911 y pon el altavoz.', ayuda: 'Si hay alguien más, que llame y busque un desfibrilador. Si estás solo, llama antes de seguir.', dibujo: 'altavoz', fuentes: ['cruzRojaRcp', 'cruzRojaResponde'], va: 'respira' },
    respira: { texto: '¿Respira normal? Mira si su pecho sube y baja.', no: 'Boquear de vez en cuando no es respirar.', dibujo: 'mirar', fuentes: ['nhsRcpNinos', 'cruzRojaRcp'], opciones: [{ t: 'No, o solo boquea', va: 'comprime' }, { t: 'Sí, respira normal', va: 'lado' }] },
    comprime: { salida: 'ahora', titulo: 'Comprime', texto: comprime, ayuda, dibujo, ritmo: 110, ciclo, fuentes },
    lado: { salida: 'ahora', titulo: 'De lado y con el 911', texto: 'Ponla de lado y quédate mirando que respire.', ayuda: 'Si deja de respirar, o solo boquea, ponla boca arriba y empieza a comprimir.', dibujo: 'lado', vuelve: 'comprime', fuentes: ['healthdirectRcp', 'nhsInform'] },
    responde: { salida: 'llama', texto: 'Responde. Pregúntale qué le pasa y no la dejes sola.', vigila: ['Está confundida o vuelve a desmayarse', 'Le cuesta respirar', 'Le duele el pecho'], fuentes: ['cruzRojaResponde', 'nhsInform'] },
  },
});

export default {
  id: 'noresponde',
  adulto: guia({ toca: 'Tócale el hombro y háblale fuerte.', dibujoToca: 'tocar', comprime: 'Fuerte y rápido, en el centro del pecho.', ayuda: 'Dos manos, una sobre otra, brazos rectos. Que baje al menos 5 centímetros y vuelva a subir.', dibujo: 'rcp', fuentes: ['ahaRcp', 'cruzRojaRcp'] }),
  nino: guia({ toca: 'Tócale el hombro y háblale fuerte.', dibujoToca: 'tocar', comprime: '30 compresiones y 2 respiraciones.', ayuda: 'Una o dos manos en el centro del pecho. Que baje un tercio: unos 5 centímetros.', dibujo: 'rcp', ciclo: [30, 2], fuentes: ['ahaRcp', 'nhsRcpNinos'] }),
  bebe: guia({ toca: 'Tócale la planta del pie y háblale fuerte.', dibujoToca: 'pie', comprime: '30 compresiones y 2 respiraciones suaves.', ayuda: 'En el centro del pecho, con la base de una mano o con los dos pulgares. Que baje un tercio: unos 4 centímetros.', dibujo: 'rcpBebe', ciclo: [30, 2], fuentes: ['ahaRcp', 'nhsRcpNinos'] }),
};
