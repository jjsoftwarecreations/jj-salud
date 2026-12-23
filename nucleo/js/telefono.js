/** Números de Ecuador: qué se puede hacer con cada uno. */
const digitos = (n) => String(n ?? '').replace(/\D/g, '');

/** El número como lo quiere WhatsApp, o null si ahí no hay WhatsApp (fijos, 911, 1800). */
export function paraWhatsApp(numero) {
  const texto = String(numero ?? '').trim(), d = digitos(texto);
  if (texto.startsWith('+') || d.startsWith('00')) {
    const x = d.replace(/^00/, '');
    if (x.startsWith('593')) return /^5939\d{8}$/.test(x) ? x : null;
    return x.length >= 8 && x.length <= 15 ? x : null;
  }
  if (/^5939\d{8}$/.test(d)) return d;
  return /^09\d{8}$/.test(d) ? `593${d.slice(1)}` : null;
}

export const enlaceWhatsApp = (numero, texto) => { const n = paraWhatsApp(numero); return n && `https://wa.me/${n}?text=${encodeURIComponent(texto)}`; };

export const paraLlamar = (numero) => { const t = String(numero ?? '').trim(); return (t.startsWith('+') ? '+' : '') + digitos(t); };

export const esNumero = (numero) => { const d = digitos(numero); return d.length >= 3 && d.length <= 15 && /^[\d\s()+.-]+$/.test(String(numero).trim()); };

/** «099 000 0000», «02 555 0100», «1800 836366». */
export function bonito(numero) {
  const t = String(numero ?? '').trim();
  if (t.startsWith('+')) return t;
  const d = digitos(t);
  if (/^09\d{8}$/.test(d)) return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
  if (/^0[2-7]\d{7}$/.test(d)) return `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}`;
  if (/^1[78]00/.test(d)) return `${d.slice(0, 4)} ${d.slice(4)}`;
  return d || t;
}
