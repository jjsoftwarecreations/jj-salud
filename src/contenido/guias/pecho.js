export default {
  id: 'pecho',
  todos: {
    inicio: 'senales',
    pasos: {
      senales: { texto: '¿Tiene alguna de estas?', lista: ['Aprieta o pesa, como una carga', 'Se va al brazo, al cuello o a la mandíbula', 'Le falta el aire', 'Suda frío, tiene náusea o se marea', 'Lleva más de 10 minutos'], fuentes: ['nhsInform', 'healthdirectAcidez'], opciones: [{ t: 'Sí, alguna', va: 'sienta' }, { t: 'Ninguna', va: 'llama' }] },
      sienta: { texto: 'Llama al 911 y siéntala con la espalda apoyada.', ayuda: 'Que no camine ni maneje. Afloja la ropa del cuello.', dibujo: 'sentada', fuentes: ['nhsInform'], va: 'aspirina' },
      aspirina: { texto: '¿Es alérgica a la aspirina, o tiene menos de 16 años?', fuentes: ['nhsInform'], opciones: [{ t: 'No', va: 'mastica' }, { t: 'Sí, o no sé', va: 'espera' }] },
      mastica: { texto: 'Pregunta en el 911 si puede masticar una aspirina.', ayuda: 'Si ya tiene medicina para el corazón recetada, que la use como le dijo su médico.', no: 'No le des otra medicina.', dibujo: 'altavoz', fuentes: ['nhsInform'], va: 'final' },
      espera: { texto: 'No le des aspirina. Quédate con ella.', ayuda: 'Si ya tiene medicina para el corazón recetada, que la use como le dijo su médico.', fuentes: ['nhsInform'], va: 'final' },
      final: { salida: 'ahora', texto: 'Quédate a su lado hasta que lleguen.', ayuda: 'Si deja de responder, empieza a comprimir.', sigue: ['noresponde', 'adulto'], fuentes: ['nhsInform'] },
      llama: { salida: 'llama', texto: 'Un dolor de pecho siempre se consulta, y hoy.', ayuda: 'Al menor cambio, 911.', vigila: ['Vuelve, o dura más de 10 minutos', 'Le falta el aire', 'Suda frío o se marea'], fuentes: ['healthdirectAcidez', 'nhsInform'] },
    },
  },
};
