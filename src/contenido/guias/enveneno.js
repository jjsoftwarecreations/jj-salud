export default {
  id: 'enveneno',
  todos: {
    inicio: 'mira',
    pasos: {
      mira: { texto: '¿Está inconsciente, convulsiona o le cuesta respirar?', fuentes: ['nhsInform'], opciones: [{ t: 'No', va: 'toxico' }, { t: 'Sí', va: 'ahora' }] },
      ahora: { salida: 'ahora', texto: 'Di que es una intoxicación y con qué fue.', ayuda: 'Lleva el envase. Si hay químico en su boca, no le des respiración boca a boca.', no: 'No la hagas vomitar.', sigue: ['noresponde', 'adulto'], fuentes: ['nhsInform'] },
      toxico: { texto: 'Aléjala de eso y busca el envase.', ayuda: 'En la piel o en los ojos: agua corriente 20 minutos.', no: 'No la hagas vomitar. Nada de comer ni de beber.', dibujo: 'veneno', fuentes: ['nhsInform'], va: 'llama' },
      llama: { salida: 'llama', titulo: 'Llama a toxicología', texto: 'Atienden las 24 horas y te dicen qué hacer.', ayuda: 'Ten listo: qué fue, cuánto, a qué hora, su edad y su peso. No la dejes sola.', toxicologia: true, vigila: ['Se duerme o no responde bien', 'Convulsiona', 'Le cuesta respirar'], fuentes: ['mspToxicologia', 'nhsInform'] },
    },
  },
};
