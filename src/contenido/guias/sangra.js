export default {
  id: 'sangra',
  todos: {
    inicio: 'donde',
    pasos: {
      donde: { texto: '¿De dónde sangra?', fuentes: ['nhsInform', 'nhsNariz'], opciones: [{ t: 'De una herida', va: 'clavado' }, { t: 'De la nariz', va: 'nariz' }] },
      clavado: { texto: '¿Tiene algo clavado?', fuentes: ['nhsInform'], opciones: [{ t: 'No', va: 'aprieta' }, { t: 'Sí', va: 'lados' }] },
      aprieta: { texto: 'Aprieta fuerte con una tela limpia y no la levantes.', ayuda: 'Si se empapa, pon otra encima sin quitar la primera.', dibujo: 'presion', fuentes: ['nhsInform'], va: 'sigue' },
      lados: { texto: 'No lo saques. Aprieta a los lados, no encima.', ayuda: 'Pon tela a cada lado para que no se mueva.', dibujo: 'clavado', fuentes: ['nhsInform'], va: 'ahora' },
      sigue: { texto: '¿Cómo va?', ayuda: 'Sigue apretando mientras respondes.', fuentes: ['nhsInform'], opciones: [{ t: 'Sigue saliendo, o sale a chorro', va: 'ahora' }, { t: 'Ya casi no sangra', va: 'hoy' }] },
      ahora: { salida: 'ahora', texto: 'Llama y sigue apretando hasta que lleguen.', ayuda: 'Si se pone pálida o se marea: acostada, con las piernas en alto y abrigada. Nada de comer ni de beber.', sigue: ['noresponde', 'adulto'], fuentes: ['nhsInform'] },
      hoy: { salida: 'hoy', texto: 'Cúbrela con una gasa y que la vean hoy.', ayuda: 'Un corte profundo o que se abre puede necesitar puntos.', vigila: ['Vuelve a sangrar', 'La zona se pone pálida, fría o dormida'], fuentes: ['nhsInform'] },
      nariz: { texto: 'Sentada, inclinada hacia adelante. Aprieta la nariz 10 minutos.', ayuda: 'La parte blanda, encima de los orificios. Que respire por la boca.', no: 'No eches la cabeza hacia atrás.', dibujo: 'nariz', segundos: 600, fuentes: ['nhsNariz'], opciones: [{ t: 'Ya paró', va: 'cuida' }, { t: 'No para, es mucha, o fue por un golpe', va: 'narizahora' }] },
      narizahora: { salida: 'ahora', titulo: 'Ve a emergencias', texto: 'Sigue apretando, y que alguien la lleve.', ayuda: 'Si traga mucha sangre, se marea o le cuesta respirar, llama al 911.', fuentes: ['nhsNariz'] },
      cuida: { salida: 'cuida', texto: 'Hoy: sin sonarse, sin alzar peso y sin bebidas calientes.', vigila: ['Vuelve a sangrar y pasa de 15 minutos', 'Se marea o se siente débil'], fuentes: ['nhsNariz'] },
    },
  },
};
