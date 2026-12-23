/**
 * Los diez malestares leves. Primero van las señales para no esperar; solo si no hay ninguna se ven las medidas de casa.
 *
 * `senales`: [texto, guía de emergencia que toca]. `casa`: [icono, qué, detalle, a dónde lleva]. `analgesico`: si se
 * ofrece uno del botiquín. `antes`: con niños pequeños y adultos mayores se consulta primero, sin medidas ni cantidades.
 */
export const MALESTARES = [
  {
    id: 'cabeza', icono: 'brain', titulo: 'Dolor de cabeza', dice: 'dolor de cabeza', analgesico: true, fuentes: ['galesCabeza', 'nhsCabeza'],
    senales: [['Empezó de golpe y es muy fuerte', 'derrame'], ['Fiebre alta con cuello rígido'], ['Debilidad o adormecimiento', 'derrame'], ['Le cuesta hablar, ver o caminar', 'derrame'], ['Confusión, o mucho sueño'], ['Hubo un golpe en la cabeza', 'cabeza']],
    casa: [['drop', 'Agua y descanso', 'Sin pantallas y sin alcohol']],
    medico: ['Vuelve seguido', 'El analgésico no le hace nada'],
  },
  {
    id: 'diarrea', icono: 'toilet', titulo: 'Diarrea', dice: 'diarrea', antes: true, fuentes: ['nhsDiarrea', 'hseDeshidratacion', 'devonDiarrea', 'cdcDengue'],
    senales: [['Sangre en las heces'], ['Confusión, mucho sueño o cuesta despertarla'], ['Mareo fuerte que no se quita'], ['Todo un día sin orinar'], ['Dolor de barriga fuerte y de golpe'], ['Una convulsión', 'convulsiona']],
    casa: [['drop', 'Suero oral, a sorbos', 'Sorbos pequeños y seguidos', 'suero'], ['bowl-food', 'Come cuando puedas', 'Sin grasa ni picante'], ['prohibit', 'Ni jugos ni gaseosas', 'Pueden empeorar la diarrea']],
    medico: ['Pasa de 24 horas con vómito y diarrea a la vez', 'La diarrea sola pasa de 7 días'],
  },
  {
    id: 'deshidratacion', icono: 'drop-half-bottom', titulo: 'Deshidratación', dice: 'deshidratación', antes: true, fuentes: ['hseDeshidratacion', 'nhsDeshidratacion', 'omsSuero'],
    senales: [['Confusión, mucho sueño o cuesta despertarla'], ['Mareo fuerte que no se quita'], ['Todo un día sin orinar'], ['Una convulsión', 'convulsiona']],
    casa: [['drop', 'Suero oral, a sorbos', 'Sorbos pequeños y seguidos', 'suero'], ['clock', 'Si vomita, menos y más seguido', 'Unos sorbos, una pausa y otra vez']],
    medico: ['No mejora aunque tome líquidos', 'Orina muy oscuro y casi nada'],
  },
  {
    id: 'vomito', icono: 'smiley-x-eyes', titulo: 'Vómito', dice: 'vómito', antes: true, fuentes: ['nhsDiarrea', 'devonDiarrea'],
    senales: [['Vomita sangre, o parece café molido'], ['El vómito es verde'], ['Pudo tragar algo venenoso', 'enveneno'], ['Cuello rígido y le molesta la luz'], ['Dolor de barriga fuerte y de golpe'], ['Confusión, o no responde como siempre']],
    casa: [['drop', 'Líquidos en sorbos pequeños', 'Agua o suero oral', 'suero'], ['bed', 'Descanso', 'Y comer cuando pueda, sin grasa ni picante']],
    medico: ['El vómito pasa de 2 días', 'Pasa de 24 horas con vómito y diarrea a la vez'],
  },
  {
    id: 'fiebre', icono: 'thermometer-hot', titulo: 'Fiebre', dice: 'fiebre', analgesico: true, dengue: true, fuentes: ['nhsFiebre', 'healthdirectFiebre', 'cdcDengue', 'opsDengue', 'cdcDengueMedicinas'],
    senales: [['Cuello rígido, o le molesta la luz'], ['Confusión, o mucho sueño'], ['Le cuesta respirar'], ['Manchas en la piel que no tenía'], ['Le sangra la nariz o las encías'], ['Dolor de barriga fuerte, o vomita una y otra vez'], ['Una convulsión', 'convulsiona']],
    casa: [['thermometer', 'Mídela', 'Desde 38 °C es fiebre', 'temperatura'], ['drop', 'Líquidos y descanso', 'Aunque no tenga sed']],
    cuidado: 'Puede ser dengue: nada de aspirina ni ibuprofeno hasta descartarlo. Y no te confíes cuando baje la fiebre, porque ahí es cuando suele empeorar.',
    medico: ['Pasa de 3 días', 'Vuelve después de haberse ido'],
  },
  {
    id: 'resfriado', icono: 'wind', titulo: 'Resfriado y tos', dice: 'resfriado y tos', analgesico: true, fuentes: ['nhsResfriado', 'nhsAntigripales', 'healthdirectFiebre', 'nhsDiarrea'],
    senales: [['Le cuesta respirar'], ['Le duele el pecho', 'pecho'], ['Labios o piel azulados, grises o muy pálidos'], ['Confusión, o mucho sueño']],
    casa: [['bed', 'Descanso y líquidos', 'Suele pasar solo en menos de 10 días'], ['pill', 'No mezcles antigripales', 'Muchos ya traen analgésico: revisa el ingrediente antes de sumar otro']],
    medico: ['La fiebre pasa de 3 días', 'Empeora, o pasa de 10 días', 'La tos pasa de 3 semanas'],
  },
  {
    id: 'garganta', icono: 'chat-teardrop-dots', titulo: 'Dolor de garganta', dice: 'dolor de garganta', analgesico: true, fuentes: ['nhsGarganta'],
    senales: [['No puede tragar'], ['Babea porque no pasa la saliva'], ['Le cuesta respirar, o hace ruido al respirar']],
    casa: [['coffee', 'Gárgaras con sal', 'Media cucharadita en un vaso de agua tibia. No se traga, y no es para niños'], ['drop', 'Líquidos y descanso', 'Suele mejorar en una semana']],
    medico: ['No mejora en una semana', 'Tiene fiebre alta'],
  },
  {
    id: 'acidez', icono: 'flame', titulo: 'Acidez', dice: 'acidez', fuentes: ['nhsAcidez', 'healthdirectAcidez', 'nhsDiarrea'],
    senales: [['Dolor de pecho que aprieta, o se va al brazo o a la mandíbula', 'pecho'], ['Dolor de pecho de más de 10 minutos', 'pecho'], ['Vomita sangre, o parece café molido']],
    casa: [['fork-knife', 'Comidas más pequeñas', 'Y nada 3 o 4 horas antes de acostarse'], ['bed', 'Sube la cabecera', 'Entre 10 y 20 cm, debajo de las patas o del colchón']],
    medico: ['Le pasa casi todos los días', 'La comida se le atora al tragar'],
  },
  {
    id: 'golpe', icono: 'person-simple-walk', titulo: 'Golpe o torcedura', dice: 'golpe o torcedura', analgesico: true, fuentes: ['nhsTorcedura', 'nhsCabeza'],
    senales: [['No puede apoyar o mover la zona'], ['Se ve torcida o deforme'], ['Sonó un crujido'], ['El golpe fue en la cabeza', 'cabeza']],
    casa: [['snowflake', 'Hielo envuelto en una tela', 'Hasta 20 minutos, cada 2 o 3 horas'], ['bandaids', 'Descansa y sube la zona', 'Una venda firme, sin que apriete de más'], ['prohibit', 'Dos días sin calor, alcohol ni masajes', 'Pueden hincharla más']],
    medico: ['No mejora en unos días', 'Se hincha o duele cada vez más'],
  },
  {
    id: 'quemadura', icono: 'fire', titulo: 'Quemadura leve', dice: 'quemadura', analgesico: true, fuentes: ['nhsQuemadura'],
    senales: [['Es muy grande o profunda', 'quemo'], ['Está en la cara, los genitales o las nalgas', 'quemo'], ['Fue con electricidad, un ácido u otro químico', 'quemo']],
    casa: [['drop', 'Agua corriente fresca, 20 minutos', 'Sirve hasta 3 horas después'], ['bandaids', 'Cúbrela floja', 'Con plástico de cocina limpio, sin envolver'], ['prohibit', 'Ni cremas, ni aceite, ni pasta de dientes', 'Y no revientes las ampollas']],
    medico: ['No sana en dos semanas', 'Duele cada vez más'],
  },
];

export const malestar = (id) => MALESTARES.find((x) => x.id === id);

/** Suero casero de la OMS. Hay versiones viejas con una cucharadita entera de sal: no se usan. */
export const SUERO = { agua: '1 litro de agua segura', azucar: 6, sal: 0.5, fuentes: ['omsSuero', 'hseDeshidratacion'] };

/** Cosas que traen estos ingredientes, y que no se toman si puede ser dengue. */
export const NO_CON_DENGUE = /ibuprofen|aspirin|acetilsalic|naproxen|diclofen|ketorolac|ketoprofen|meloxicam/i;
