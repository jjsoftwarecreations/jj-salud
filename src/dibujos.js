/**
 * Los dibujos de las guías. Quien ayuda va en negro, la persona en azul y lo que se mueve en rojo. Son trazos gruesos,
 * para entenderlos de un vistazo y con nervios; ninguno muestra heridas.
 */
import { crudo, icono } from '../nucleo/js/html.js';

const N = '#000', V = '#1450E0', R = '#D0021B', B = '#fff';
const ln = (d, w, c = N) => `<path d="M${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** Blanco con borde negro: cosas. */
const bl = (d, w, b = 4.5) => ln(d, w + b * 2) + ln(d, w, B);
const o = (x, y, r, c = N) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const caja = (x, y, w, h, r = 8, c = B, b = 5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${N}" stroke-width="${b}"/>`;
const en = (x, y, dentro, e = 1, g = 0) => `<g transform="translate(${x} ${y})${g ? ` rotate(${g})` : ''}${e !== 1 ? ` scale(${e})` : ''}">${dentro}</g>`;
const ico = (n, x, y, t, c = N) => `<g transform="translate(${x} ${y}) scale(${t / 256}) translate(-128 -128)" fill="${c}">${icono(n)}</g>`;
/** Una flecha roja: el trazo y la punta en `x y`, girada `g` grados. */
const fle = (d, x, y, g) => `${ln(d, 7, R)}<path d="M4 0L-13-12V12Z" fill="${R}" stroke="${R}" stroke-width="3" stroke-linejoin="round" transform="translate(${x} ${y}) rotate(${g})"/>`;
const golpe = (x, y, g = 0) => en(x, y, `<path d="M-12-2L-19-9M0-7V-17M12-2L19-9" stroke="${R}" stroke-width="4.200" stroke-linecap="round"/>`, 1, g);
const suelo = (y = 172, x = 24, X = 316) => ln(`${x} ${y}H${X}`, 5);
const ondas = (x, y, g = 0, c = R) => en(x, y, `<path d="M0-13A18 18 0 0 1 0 13M11-24A33 33 0 0 1 11 24" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`, 1, g);
const letra = (t, x, y, s, c = N) => `<text x="${x}" y="${y}" text-anchor="middle" font-weight="800" font-size="${s}" fill="${c}">${t}</text>`;
/** Acostada boca arriba, de perfil, con la cabeza a la izquierda. */
const acostada = (y = 148) => o(62, y - 2, 19, V) + ln(`98 ${y}L186 ${y}`, 34, V) + ln(`200 ${y + 4}H300`, 18, V) + suelo(y + 21);
/** Las parejas de pie salen del dibujo aprobado en la propuesta. */
const pareja = (dentro) => en(84, 7, dentro, 1.14);

const D = {
  espalda: () => pareja(ln('36 60L34 98', 25) + ln('30 104L26 146', 11) + ln('40 104L46 146', 11) + o(37, 32, 14) + ln('78 98L108 66', 25, V) + ln('74 104L70 146', 11, V) + ln('84 104L90 146', 11, V) + ln('108 74L114 100', 9, V) + o(125, 49, 14, V) + ln('40 58L62 38L88 60', 10) + o(90, 63, 8) + golpe(93, 44)),
  abdomen: () => pareja(abrazo(84) + fle('150 95Q134 97 125 80', 121, 70, -112)),
  pecho: () => pareja(abrazo(68) + o(101, 97, 16, V) + fle('154 60H134', 124, 60, 180)),
  bebeEspalda: () => en(52, 14, ln('8 84L118 118', 21) + ln('48 72L94 88', 31, V) + ln('44 66L20 52', 11, V) + ln('40 80L16 76', 11, V) + o(122, 98, 17, V) + ln('34 0L68 40', 13) + o(73, 47, 11) + golpe(89, 36, 28), 1.32),
  bebePecho: () => en(52, 14, ln('8 98L118 128', 21) + ln('48 84L94 97', 31, V) + ln('44 78L22 60', 11, V) + ln('40 92L16 86', 11, V) + o(122, 106, 17, V) + ln('74 0L77 46', 13) + ln('70 60L90 66', 17) + fle('122 18V46', 122, 58, 90), 1.32),
  toser: () => ln('112 190V158', 74, V) + o(112, 86, 48, V) + `<ellipse cx="146" cy="100" rx="13" ry="15" fill="${B}"/>` + o(132, 72, 5, B) + ln('184 84L214 72M190 102H226M184 120L214 132', 8, R) + ln('236 62L262 52M250 102H282M236 142L262 152', 8, R),
  tocar: () => acostada(150) + rodillas(176, 'L118 124') + o(110, 128, 10) + ondas(222, 34, 0) + golpe(98, 116, -20),
  altavoz: () => caja(122, 12, 96, 166, 18, N, 0) + `<rect x="131" y="28" width="78" height="128" rx="6" fill="${B}"/>` + letra('911', 170, 105, 38, R) + ondas(236, 92) + ondas(104, 92, 180),
  mirar: () => acostada(150) + ico('eye', 142, 52, 78) + fle('142 126V104', 142, 96, -90),
  rcp: () => acostada(156) + o(146, 26, 19) + ln('150 54L176 92', 30) + ln('180 100L224 158', 20) + ln('224 162H262', 14) + ln('142 52L140 128', 13) + ln('156 56L144 128', 13) + ln('126 134H158', 15) + fle('80 60V96', 80, 110, 90),
  rcpBebe: () => o(82, 118, 27, V) + ln('128 132L196 134', 42, V) + ln('214 126L254 106M214 146L258 152', 15, V) + suelo(166) + ln('166 0L160 80', 16) + ln('140 100L182 102', 21) + fle('226 34V66', 226, 80, 90),
  lado: () => o(76, 74, 24, V) + ln('116 90L200 104', 44, V) + ln('212 98L252 66L298 86', 21, V) + ln('210 116L312 136', 21, V) + ln('112 104L84 128L56 112', 15, V) + suelo(164),
  pie: () => `<path d="M118 178C96 150 92 104 104 70C112 48 158 44 172 72C184 98 168 120 170 146C172 168 142 200 118 178Z" fill="${V}"/>` + o(112, 40, 15, V) + o(136, 33, 11, V) + o(154, 38, 10, V) + o(169, 47, 9, V) + o(181, 59, 8, V) + ln('318 84L214 116', 26) + golpe(196, 118, -90),
  sentada: () => ln('86 14V170', 6) + suelo(172, 86) + o(126, 44, 21, V) + ln('120 82L124 136', 36, V) + ln('130 146L190 106L214 158', 21, V) + ln('122 80L156 98L134 104', 12) + ln('122 80L156 98L134 104', 12, V) + ico('heart', 250, 56, 62, R),
  presion: () => ln('20 142H320', 50, V) + caja(124, 104, 92, 34, 8) + ln('170 0V56', 24) + ln('138 84H202', 28) + fle('92 40V72', 92, 88, 90) + fle('248 40V72', 248, 88, 90),
  clavado: () => ln('20 150H320', 50, V) + bl('170 24V128', 13) + ln('92 26L110 74', 20) + ln('100 106H128', 26) + ln('248 26L230 74', 20) + ln('212 106H240', 26) + fle('58 60V88', 58, 104, 90) + fle('282 60V88', 282, 104, 90),
  nariz: () => ln('92 190L118 142', 60, V) + o(152, 78, 46, V) + ln('192 78L204 98L190 104', 15, V) + ln('178 122H192', 6, B) + ln('250 62L212 88', 17) + ln('250 134L212 108', 17) + ln('250 62Q270 98 250 134', 17) + ln('264 98H330', 24) + fle('92 40Q120 8 160 14', 174, 18, 18),
  agua: () => ln('46 26H156', 26) + ln('156 26V44', 26) + ln('104 26V6M86 4H122', 11) + [140, 156, 172].map((x) => ln(`${x} 70V${x === 156 ? 124 : 112}`, 8, V)).join('') + ln('30 152H234', 44, V) + ln('234 142L300 134M238 156H308M232 168L296 176', 15, V) + ico('clock', 266, 56, 78),
  anillo: () => ln('80 190V70', 30, V) + ln('126 190V44', 34, V) + ln('172 190V40', 34, V) + ln('216 190V62', 30, V) + `<ellipse cx="172" cy="104" rx="27" ry="11" fill="none" stroke="${N}" stroke-width="12"/><ellipse cx="172" cy="104" rx="27" ry="11" fill="none" stroke="${B}" stroke-width="4"/>` + fle('262 118V66', 262, 52, -90),
  veneno: () => `<path d="M122 62V26H172V62Q198 74 198 98V166Q198 178 186 178H108Q96 178 96 166V98Q96 74 122 62Z" fill="${B}" stroke="${N}" stroke-width="7" stroke-linejoin="round"/>` + caja(116, 8, 62, 22, 5, N, 0) + ico('skull', 147, 124, 74) + fle('218 112H276', 290, 112, 0),
  convulsion: () => o(74, 118, 19, V) + ln('112 128L192 126', 32, V) + ln('206 122L250 100L300 122M206 136L302 144', 16, V) + ln('118 116L150 84', 12, V) + bl('46 146H104', 13) + suelo(170) + golpe(76, 84) + golpe(170, 92) + golpe(262, 82),
  cuello: () => o(170, 74, 42, V) + ln('170 128V190', 78, V) + ln('128 176L98 190M212 176L242 190', 26, V) + ln('26 24L88 56L116 92', 23) + ln('314 24L252 56L224 92', 23),
  hielo: () => ln('130 190V160', 78, V) + o(130, 92, 52, V) + caja(166, 22, 74, 66, 14) + ico('snowflake', 203, 55, 52, V) + ln('318 112L246 80', 20),
  derrame: () => o(62, 88, 44, V) + o(46, 76, 5.5, B) + o(78, 76, 5.5, B) + ln('40 104Q56 118 66 106L84 114', 6, B) + o(170, 40, 17, V) + ln('170 74V118', 27, V) + ln('162 126V168M178 126V168', 12, V) + ln('166 68L130 34', 11, V) + ln('174 68L204 104', 11, V) + fle('218 72V96', 218, 108, 90) + `<path d="M242 44H318Q326 44 326 52V104Q326 112 318 112H278L260 134V112H242Q234 112 234 104V52Q234 44 242 44Z" fill="${B}" stroke="${N}" stroke-width="5" stroke-linejoin="round"/>` + ln('250 78Q258 62 266 78T282 78T298 78T312 72', 6, V),
  pluma: () => ln('20 150H214', 58, V) + ln('214 150L300 178', 42, V) + bl('150 34V96', 24) + ln('150 100V116', 7) + ln('150 0V22', 22) + ln('126 52H174', 19) + fle('222 30V72', 222, 88, 90),
  piernas: () => o(48, 130, 19, V) + ln('84 136H164', 34, V) + ln('172 128L232 74L304 74', 20, V) + caja(236, 90, 80, 74, 8) + suelo(168) + fle('196 60L212 44', 222, 34, -45),
};
/** Por detrás, con los brazos alrededor: `y` es la altura de las manos. */
function abrazo(y) {
  return ln('52 54L50 98', 26) + ln('45 104L38 146', 11) + ln('56 104L58 146', 11) + o(54, 26, 14) + ln('88 58L87 100', 27, V) + ln('81 106L78 146', 11, V) + ln('93 106L98 146', 11, V) + o(91, 30, 14, V) + ln(`56 58L74 ${y + 4}L103 ${y - 6}`, 10) + o(104, y - 7, 9);
}
/** Quien ayuda, de rodillas junto a la persona. */
function rodillas(x, brazo) {
  return o(x, 34, 18) + ln(`${x + 6} 62L${x + 22} 104`, 28) + ln(`${x + 26} 112L${x + 48} 152H${x + 82}`, 17) + ln(`${x} 62${brazo}`, 13);
}

export function dibujo(nombre) {
  if (!D[nombre]) throw new Error(`Falta el dibujo ${nombre}`);
  return crudo(`<svg viewBox="0 0 340 190" aria-hidden="true">${D[nombre]()}</svg>`);
}
export const DIBUJOS = Object.keys(D);
