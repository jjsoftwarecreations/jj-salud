export default {
  id: 'quemo',
  todos: {
    inicio: 'agua',
    pasos: {
      agua: { texto: 'Agua corriente fresca, 20 minutos.', ayuda: 'Ya, sin esperar. Si fue con electricidad, primero corta la luz.', no: 'Nada de cremas, aceite, mantequilla ni pasta de dientes.', dibujo: 'agua', segundos: 1200, fuentes: ['nhsQuemadura'], va: 'quita' },
      quita: { texto: 'Mientras cae el agua, quita anillos, reloj y ropa de la zona.', no: 'Lo que esté pegado a la piel no se quita.', dibujo: 'anillo', fuentes: ['nhsQuemadura', 'nhsInform'], va: 'senales' },
      senales: { texto: '¿Tiene alguna de estas?', lista: ['Es muy grande o profunda', 'Está en la cara, los genitales o las nalgas', 'Fue con electricidad, un ácido u otro químico'], fuentes: ['nhsQuemadura'], opciones: [{ t: 'Sí, alguna', va: 'ahora' }, { t: 'Ninguna', va: 'edad' }] },
      edad: { texto: '¿Tiene menos de 5 años?', fuentes: ['nhsQuemadura'], opciones: [{ t: 'Sí', va: 'hoy' }, { t: 'No', va: 'cuida' }] },
      ahora: { salida: 'ahora', titulo: 'Ve a emergencias', texto: 'Cúbrela floja con plástico de cocina limpio y ve.', ayuda: 'Sigue con el agua mientras llega la ayuda. No manejes si el quemado eres tú.', fuentes: ['nhsQuemadura'] },
      hoy: { salida: 'hoy', texto: 'En un niño pequeño, toda quemadura la ve un médico.', ayuda: 'Cúbrela floja con plástico de cocina limpio.', no: 'No revientes las ampollas.', fuentes: ['nhsQuemadura'] },
      cuida: { salida: 'cuida', texto: 'Cúbrela floja con plástico de cocina limpio.', ayuda: 'Una quemadura leve sana en unas dos semanas.', no: 'No revientes las ampollas ni le pegues una curita encima.', vigila: ['Es más grande o profunda de lo que parecía', 'No sana en dos semanas', 'Duele cada vez más'], fuentes: ['nhsQuemadura'] },
    },
  },
};
