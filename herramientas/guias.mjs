/** Las guías de JJ Salud en papel, para el médico: node herramientas/guias.mjs [salida.pdf] */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { conIconos, h } from '../nucleo/js/html.js';
import { iconosUsados } from '../nucleo/herramientas/iconos.mjs';
import { aPdf, imprenta } from '../nucleo/herramientas/guias-impresas.mjs';
import { SITUACIONES, TITULOS, guiaDe, nombreEdad, situacion } from '../src/contenido/guias/indice.js';
import { FUENTES, LEIDAS } from '../src/contenido/fuentes.js';
import { MALESTARES, SUERO } from '../src/contenido/malestares.js';
import { PARTIDA } from '../src/reglas/botiquin.js';
import { dibujo } from '../src/dibujos.js';

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..'), salida = resolve(process.argv[2] ?? 'build/guias.pdf');
conIconos(iconosUsados(app));

const im = imprenta({
  titulo: 'Guías de JJ Salud, para que las revise un médico', fuerte: 'hanken.woff2', leidas: LEIDAS, fuentes: FUENTES, dibujo,
  colores: { marca: '#1450E0', tinta: '#fff', suave: '#DFE8FF' }, salidas: TITULOS,
  entrada: 'La app le dice a una familia qué hacer mientras llega la ayuda, y cuándo no esperar. Todo sale de fuentes publicadas, pero ningún médico la ha leído todavía.',
  pide: [
    h`<b>Lea la hoja siguiente.</b> Son las catorce decisiones que más pesan, con sus números.`,
    h`<b>Si tiene más tiempo, revise las guías completas.</b> Marque «Bien» o «Cambiar» y escriba al lado lo que diría usted.`,
    h`<b>Anote al final lo que falta</b> y si podemos decir que usted las revisó.`,
  ],
});

const { fila } = im, F = (...k) => k;
const decisiones = [
  ['Se atora un adulto o un niño: 5 golpes en la espalda y 5 compresiones en el abdomen', 'Se empieza por la espalda, como cambió la Asociación Americana del Corazón en octubre de 2025.', F('ahaAtoro', 'ahaCambios')],
  ['Se atora un bebé: 5 golpes en la espalda y 5 compresiones en el pecho', 'Con la base de una mano y nunca en el abdomen. En una embarazada, o si no se la puede rodear, también en el pecho.', F('ahaCambios', 'medlineAtoroBebe', 'ahaAtoro')],
  ['Adulto que no responde: solo compresiones, 110 por minuto y al menos 5 cm', 'A niños y bebés, 30 compresiones y 2 respiraciones. Boquear cuenta como no respirar.', F('ahaRcp', 'cruzRojaRcp', 'nhsRcpNinos')],
  ['Dolor de pecho: la aspirina se pregunta al 911', 'Solo si no es alérgica y tiene 16 años o más. La app no la ofrece por su cuenta.', F('nhsInform')],
  ['Quemadura: 20 minutos de agua corriente', 'Otras guías piden 10. Toda quemadura en un menor de 5 años la ve un médico.', F('nhsQuemadura', 'nhsInform')],
  ['Nariz que sangra: apretar 10 minutos, inclinada hacia adelante', 'Si no para, es mucha o fue por un golpe, a emergencias.', F('nhsNariz')],
  ['Convulsión: al 911 si pasa de 5 minutos, es la primera o está embarazada', 'También si se repite, si no despierta, si se lastimó o si fue en el agua.', F('cdcConvulsion')],
  ['Suero casero: 1 litro de agua, 6 cucharaditas rasas de azúcar y media de sal', 'Primero ofrece el sobre de la farmacia. A menores de 12 años y desde los 65 no les da cantidades: manda a consultar.', F('omsSuero', 'hseDeshidratacion'), 'Las edades son criterio nuestro'],
  ['Fiebre: desde 38 °C, y sin aspirina ni ibuprofeno mientras pueda ser dengue', 'Avisa que suele empeorar cuando la fiebre baja. Al médico si pasa de 3 días.', F('nhsFiebre', 'cdcDengueMedicinas', 'opsDengue')],
  ['Menores de 5 años: siempre manda a consultar antes de cualquier medida de casa', 'Con diarrea, vómito o deshidratación, también de 5 a 11 años y desde los 65.', null, true],
  ['«¿Puedo tomar otra?» usa el máximo en 24 horas y las horas mínimas de la etiqueta', 'Los copia la persona de la caja. Gana la regla más estricta y suma todas las cajas con el mismo ingrediente. Con menores de 12 años no calcula: solo recuerda lo que recetó el pediatra.', null, true],
  ['En un malestar leve pregunta otra vez a las 2 horas', 'Si van tres del mismo en 30 días, dice que lo comente con su médico.', null, true],
  ['Golpe en la cabeza sin señales: acompañar 24 horas', 'A un menor de 1 año lo ve un médico el mismo día aunque se vea bien.', F('nhsCabeza')],
  ['Intoxicación: 1800 836366, gratuita y las 24 horas', 'El número sale de una publicación del Ministerio de Salud de 2021. ¿Sigue vigente?', F('mspToxicologia')],
].map(([t, p, f, propio]) => fila(t, p, f, propio));

const capitulos = [{ titulo: 'Si solo tiene diez minutos', clase: 'hoja breve', dentro: decisiones }];
SITUACIONES.forEach((s, i) => {
  const edades = s.edades ?? [undefined], nombre = (e) => { if (!e) return 'Cualquier edad'; const [t, x] = nombreEdad(s, e); return x ? `${t} (${x.charAt(0).toLowerCase()}${x.slice(1)})` : t; };
  let primera;
  const dentro = edades.map((e) => { const x = im.guia(nombre(e), guiaDe(s.id, e), e, primera && { ...primera, como: `«${nombreEdad(s, edades[0])[0]}»` }); primera ??= x; return x.html; });
  capitulos.push({ titulo: `${i + 1}. ${s.titulo}`, clase: i === 0 && 'hoja', dentro });
});

capitulos.push({
  titulo: 'Los diez malestares leves', clase: 'hoja', intro: 'Primero pregunta por las señales. Con una sola, la pantalla cambia a emergencia y no aparece ningún consejo de casa.',
  dentro: MALESTARES.map((m) => h`<section class="guia"><h3>${m.titulo}</h3>${fila('Señales para no esperar', m.senales.map(([t, g]) => `${t}${g ? ` (abre la guía «${situacion(g).titulo}»)` : ''}`))}${fila('En casa', [...m.casa.map(([, t, x]) => `${t}. ${x}.`), ...(m.analgesico ? ['Un analgésico de su botiquín, según la etiqueta y lo que ya tomó.'] : [])])}${m.cuidado && fila('Antes de cualquier medicina', m.cuidado)}${fila('Consulte si', m.medico, m.fuentes)}</section>`),
});
capitulos.push({
  titulo: 'Suero y botiquín',
  dentro: [
    fila('Suero oral en casa', [`${SUERO.agua}, ${SUERO.azucar} cucharaditas rasas de azúcar y media de sal.`, 'Sorbos pequeños y seguidos. Si hay vómito, menos cantidad y más veces. Uno nuevo cada día.', 'Hay versiones viejas con una cucharadita entera de sal y ocho de azúcar: la app no las usa.'], SUERO.fuentes),
    fila('Para curar, la lista de partida', `${PARTIDA.map(([, n]) => n).join(', ')}. Las medicinas van en otra lista, que empieza vacía.`, F('ocuBotiquin', 'cunBotiquin')),
  ],
});

await aPdf(im.html(capitulos), salida, 'JJ Salud 1.0. Guías para revisión médica');
console.log(salida);
