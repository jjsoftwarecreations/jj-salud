/**
 * Se atora. Cinco golpes en la espalda y cinco compresiones, y se repite hasta que salga o deje de responder.
 * En un bebé y en una embarazada las compresiones van en el pecho, nunca en el abdomen.
 */
const guia = ({ golpes, golpesAyuda, dibujoGolpes, aprietas, aprietasAyuda, dibujoAprietas, noAprietes, lados, edad, fuentes }) => {
  const golpe = (otra) => ({ condicion: 'No puede hablar ni toser', texto: golpes, ayuda: golpesAyuda, dibujo: dibujoGolpes, golpes: 5, fuentes, opciones: [{ t: 'Ya van 5', va: 'aprieta', pie: true }, ...(otra ? [{ t: edad === 'bebe' ? 'Tose o llora fuerte' : 'Todavía tose o habla', va: 'tose', leve: true }] : [{ t: 'Ya salió', va: 'salio', leve: true }])] });
  return {
    inicio: 'golpe',
    pasos: {
      golpe: golpe(true),
      tose: { texto: edad === 'bebe' ? 'Déjalo toser y no te muevas de su lado.' : 'Anímala a toser fuerte y quédate a su lado.', no: `Mientras tosa con fuerza, no ${edad === 'bebe' ? 'lo' : 'la'} golpees: puede empeorar.`, dibujo: 'toser', fuentes: ['medlineAtoro', 'clevelandAtoro'], opciones: [{ t: 'Dejó de toser y no puede hablar', va: 'golpe2' }, { t: 'Ya salió', va: 'salio' }] },
      golpe2: golpe(false),
      aprieta: { condicion: 'Si no salió', texto: aprietas, ayuda: aprietasAyuda, no: noAprietes, dibujo: dibujoAprietas, golpes: 5, fuentes, opciones: [{ t: 'Ya van 5', va: 'repite', pie: true }, { t: 'Ya salió', va: 'salio', leve: true }] },
      repite: { texto: 'Repite 5 y 5 hasta que salga.', alterna: lados, ayuda: 'Si hay alguien más, que llame al 911. Si estás solo, sigue y llama en cuanto puedas.', fuentes: [...fuentes, 'mayoAtoro', 'msdAtoro'], opciones: [{ t: 'Ya salió', va: 'salio' }, { t: 'Dejó de responder', va: 'cae' }] },
      // Las compresiones empiezan solas: en ese momento no se pide otro toque.
      cae: { salida: 'ahora', titulo: 'Acuéstala y comprime', texto: edad === 'bebe' ? 'Boca arriba, en algo firme. 30 compresiones y 2 respiraciones suaves.' : 'Boca arriba, en el piso. Fuerte y rápido, en el centro del pecho.', ayuda: 'Las compresiones también pueden soltar lo atorado. Si lo ves en la boca, sácalo. Si no lo ves, no metas los dedos.', dibujo: edad === 'bebe' ? 'rcpBebe' : 'rcp', ritmo: 110, ciclo: edad === 'bebe' ? [30, 2] : undefined, fuentes: ['medlineAtoro', 'medlineAtoroBebe', 'ahaRcp'] },
      salio: { salida: 'hoy', texto: 'Aunque respire bien, que la vea un médico hoy.', ayuda: 'Las compresiones pueden lastimar por dentro, y puede quedar algo.', vigila: ['Una tos que no se va', 'Fiebre en los días que siguen', 'Le cuesta respirar o tragar'], fuentes: ['medlineAtoro'] },
    },
  };
};

const espalda = ['espalda', '5 golpes en la espalda'];
const adulto = guia({
  edad: 'adulto', golpes: '5 golpes en la espalda.', golpesAyuda: 'Inclínala hacia adelante. Con la base de la mano, entre los omóplatos.', dibujoGolpes: 'espalda',
  aprietas: '5 compresiones en el abdomen.', aprietasAyuda: 'Por detrás, con el puño encima del ombligo. Aprieta hacia adentro y hacia arriba.', dibujoAprietas: 'abdomen',
  lados: [espalda, ['abdomen', '5 en el abdomen']], fuentes: ['ahaAtoro', 'medlineAtoro'],
});

export default {
  id: 'atora',
  adulto,
  embarazada: guia({
    edad: 'adulto', golpes: '5 golpes en la espalda.', golpesAyuda: 'Inclínala hacia adelante. Con la base de la mano, entre los omóplatos.', dibujoGolpes: 'espalda',
    aprietas: '5 compresiones en el pecho.', aprietasAyuda: 'Por detrás, con el puño en el centro del pecho. Aprieta hacia ti.', dibujoAprietas: 'pecho', noAprietes: 'No le aprietes el abdomen.',
    lados: [espalda, ['pecho', '5 en el pecho']], fuentes: ['ahaAtoro', 'medlineAtoro'],
  }),
  bebe: guia({
    edad: 'bebe', golpes: '5 golpes en la espalda, boca abajo.', golpesAyuda: 'Sobre tu brazo, sosteniendo la cabeza y el cuello. Con la base de la mano, entre los omóplatos.', dibujoGolpes: 'bebeEspalda',
    aprietas: '5 compresiones en el pecho, boca arriba.', aprietasAyuda: 'Con la base de una mano, en el centro del pecho.', dibujoAprietas: 'bebePecho', noAprietes: 'A un bebé nunca se le aprieta la barriga.',
    lados: [['bebeEspalda', '5 en la espalda'], ['bebePecho', '5 en el pecho']], fuentes: ['ahaCambios', 'medlineAtoroBebe'],
  }),
};
