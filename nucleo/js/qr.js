/** Un código QR como matriz de verdadero y falso, para dibujarlo en pantalla o en un PDF. */
import qrcode from 'qrcode-generator';

export function matrizQr(texto) {
  qrcode.stringToBytes = (s) => [...new TextEncoder().encode(s)];
  const q = qrcode(0, 'M');
  q.addData(texto, 'Byte');
  q.make();
  const n = q.getModuleCount();
  return Array.from({ length: n }, (_, f) => Array.from({ length: n }, (_, c) => q.isDark(f, c)));
}
