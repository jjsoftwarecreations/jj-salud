export default {
  id: 'convulsiona',
  todos: {
    inicio: 'despeja',
    pasos: {
      despeja: { texto: 'Aparta lo duro y pon algo blando bajo su cabeza.', ayuda: 'Quítale los lentes y afloja lo que tenga en el cuello.', no: 'No la sujetes ni le metas nada en la boca.', dibujo: 'convulsion', cuenta: true, fuentes: ['cdcConvulsion'], va: 'senales' },
      senales: { texto: '¿Pasa alguna de estas?', lista: ['Dura más de 5 minutos', 'Es la primera vez que le pasa', 'Le da otra enseguida', 'Le cuesta respirar o no despierta', 'Se lastimó, o fue en el agua', 'Está embarazada'], fuentes: ['cdcConvulsion'], opciones: [{ t: 'Sí, alguna', va: 'ahora' }, { t: 'Ninguna, ya pasó', va: 'lado' }] },
      ahora: { salida: 'ahora', texto: 'Llama, y ponla de lado en cuanto puedas.', ayuda: 'Di cuánto lleva. No la dejes sola.', dibujo: 'lado', sigue: ['noresponde', 'adulto'], fuentes: ['cdcConvulsion'] },
      lado: { texto: 'Ponla de lado y quédate hasta que despierte bien.', ayuda: 'Al despertar puede estar confundida: háblale con calma y dile qué pasó.', no: 'No le des agua ni comida hasta que esté bien despierta.', dibujo: 'lado', fuentes: ['cdcConvulsion'], va: 'hoy' },
      hoy: { salida: 'hoy', texto: 'Cuéntale a su médico: qué día, cuánto duró y qué hacía antes.', vigila: ['Le da otra', 'No vuelve a estar como siempre', 'Le duele la cabeza cada vez más'], fuentes: ['cdcConvulsion'] },
    },
  },
};
