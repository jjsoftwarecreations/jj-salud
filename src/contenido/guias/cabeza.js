const senales = ['Se desmayó, aunque fuera un momento', 'Vomita', 'Está confundida o con mucho sueño', 'No ve, no habla o no camina bien', 'Convulsionó', 'Le sale sangre o líquido claro de la nariz o los oídos', 'Le duele cada vez más', 'Toma medicina para la sangre (anticoagulante)'];
const guia = (bebe) => ({
  inicio: 'senales',
  pasos: {
    senales: { texto: '¿Tiene alguna de estas?', lista: bebe ? ['Se desmayó, o está más dormido de lo normal', 'Vomita', 'Convulsionó', 'Le sale sangre o líquido claro de la nariz o los oídos'] : senales, fuentes: ['nhsCabeza'], opciones: [{ t: 'Sí, alguna', va: 'quieta' }, { t: 'Ninguna', va: bebe ? 'hoy' : 'frio' }] },
    quieta: { texto: 'Que no se mueva, sobre todo el cuello.', ayuda: 'Sostenle la cabeza en la posición en que está. Muévela solo si hay peligro.', dibujo: 'cuello', fuentes: ['nhsCabeza', 'nhsInform'], va: 'ahora' },
    ahora: { salida: 'ahora', texto: 'Llama y quédate a su lado.', ayuda: 'Nada de comer ni de beber. Si deja de responder, empieza la reanimación.', sigue: ['noresponde', bebe ? 'bebe' : 'adulto'], fuentes: ['nhsCabeza', 'nhsInform'] },
    ...(bebe ? { hoy: { salida: 'hoy', texto: 'A un bebé lo ve un médico aunque se vea bien.', vigila: ['Vomita', 'Cuesta despertarlo', 'Convulsiona'], fuentes: ['nhsCabeza'] } } : {
      frio: { texto: 'Hielo envuelto en una tela, a ratos.', no: 'No manejes, no tomes alcohol ni hagas deporte hoy.', dibujo: 'hielo', fuentes: ['nhsCabeza'], va: 'cuida' },
      cuida: { salida: 'cuida', texto: 'Que alguien la acompañe las próximas 24 horas.', ayuda: 'Los daños pueden aparecer horas después. Al menor cambio, a emergencias.', vigila: senales.slice(1, 4).concat('Le duele cada vez más'), fuentes: ['nhsCabeza'] },
    }),
  },
});
export default { id: 'cabeza', adulto: guia(false), bebe: guia(true) };
