const guia = (embarazada) => ({
  inicio: 'senales',
  pasos: {
    senales: { texto: '¿Tiene alguna de estas?', lista: ['Se le hincha la lengua o la garganta', 'Le cuesta respirar o tragar', 'Silba al respirar, o tiene la voz ronca', 'Se marea, se desmaya o está confundida', 'Piel, labios o lengua pálidos, grises o azulados'], fuentes: ['nhsAnafilaxia'], opciones: [{ t: 'Sí, alguna', va: 'pluma' }, { t: 'No, solo ronchas o picazón', va: 'leve' }] },
    pluma: { texto: '¿Tiene autoinyector de adrenalina?', fuentes: ['nhsAnafilaxia'], opciones: [{ t: 'Sí', va: 'inyecta' }, { t: 'No', va: 'llama' }] },
    inyecta: { texto: 'Úsalo ya, como dice en el costado.', ayuda: 'No esperes a ver si mejora sola.', dibujo: 'pluma', fuentes: ['nhsAnafilaxia'], va: 'llama' },
    llama: { texto: 'Llama al 911 y di: «es anafilaxia».', ayuda: 'Si tiene un aguijón clavado, quítalo.', dibujo: 'altavoz', fuentes: ['nhsAnafilaxia', 'nhsInform'], va: 'acuesta' },
    acuesta: { texto: embarazada ? 'Acuéstala sobre el lado izquierdo.' : 'Acuéstala con las piernas en alto.', ayuda: 'Si le cuesta respirar, que se siente despacio.', no: 'Que no se pare ni camine, aunque se sienta mejor.', dibujo: embarazada ? 'lado' : 'piernas', fuentes: ['nhsAnafilaxia'], va: 'ahora' },
    ahora: { salida: 'ahora', texto: 'Si en 5 minutos no mejora y hay otro autoinyector, úsalo.', ayuda: 'Aunque mejore, tiene que ir al hospital.', sigue: ['noresponde', 'adulto'], segundos: 300, fuentes: ['nhsAnafilaxia'] },
    leve: { salida: 'llama', texto: 'Llama a tu médico y no la dejes sola.', ayuda: 'Aléjala de lo que la causó.', vigila: ['Se le hincha la cara, la lengua o la garganta', 'Le cuesta respirar o tragar', 'Se marea o vomita'], fuentes: ['nhsAnafilaxia'] },
  },
});
export default { id: 'alergia', adulto: guia(false), embarazada: guia(true) };
