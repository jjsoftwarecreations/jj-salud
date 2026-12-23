export default {
  id: 'derrame',
  todos: {
    inicio: 'tres',
    pasos: {
      tres: { texto: 'Mira tres cosas. Una sola basta.', dibujo: 'derrame', lista: ['Cara: al sonreír, un lado se cae', 'Brazos: al levantarlos, uno baja', 'Habla: enredada, o no le sale'], fuentes: ['nhsInform'], opciones: [{ t: 'Sí, alguna', va: 'hora' }, { t: 'Ninguna', va: 'llama' }] },
      hora: { texto: 'Llama al 911 y anota a qué hora empezó.', ayuda: 'Hay tratamientos que solo sirven en las primeras horas. Es lo primero que van a preguntar.', no: 'Aunque se le pase, no esperes.', dibujo: 'altavoz', fuentes: ['nhsInform'], va: 'ahora' },
      ahora: { salida: 'ahora', texto: 'Acostada y tranquila, sin dejarla sola.', ayuda: 'Nada de comer, de beber ni medicinas.', sigue: ['noresponde', 'adulto'], fuentes: ['nhsInform'] },
      llama: { salida: 'llama', texto: 'Si algo cambió de golpe, consulta ahora.', vigila: ['Se le duerme o le falla un lado del cuerpo', 'De pronto no ve bien', 'Un dolor de cabeza fuerte y súbito', 'No entiende lo que le dicen'], fuentes: ['nhsInform', 'galesCabeza'] },
    },
  },
};
