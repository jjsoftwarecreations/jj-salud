/** UUID versión 7: únicos entre teléfonos y ordenados por fecha de creación. */
let ultimo = 0, cuenta = 0;

export function nuevoId(ahora = Date.now()) {
  const b = crypto.getRandomValues(new Uint8Array(16));
  if (ahora === ultimo) cuenta = (cuenta + 1) & 0xfff;
  else [ultimo, cuenta] = [ahora, b[6] & 0x3f];
  for (let i = 5, t = ahora; i >= 0; i--, t = Math.floor(t / 256)) b[i] = t % 256;
  b[6] = 0x70 | (cuenta >> 8);
  b[7] = cuenta & 0xff;
  b[8] = 0x80 | (b[8] & 0x3f);
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
