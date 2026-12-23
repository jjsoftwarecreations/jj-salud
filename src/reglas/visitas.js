/** Qué fue cada visita, con su icono en la historia. */
export const TIPOS_VISITA = [
  ['medicina', 'Medicina', 'stethoscope'], ['control', 'Control', 'heartbeat'], ['examen', 'Exámenes', 'test-tube'], ['emergencia', 'Emergencias', 'ambulance'], ['vacuna', 'Vacuna', 'syringe'],
  ['dentista', 'Dentista', 'tooth'], ['vista', 'Vista', 'eyeglasses'], ['imagen', 'Radiografía o eco', 'bone'], ['terapia', 'Terapia', 'barbell'], ['otro', 'Otro', 'clipboard-text'],
];
export const tipoVisita = (t) => TIPOS_VISITA.find(([k]) => k === t) ?? TIPOS_VISITA.at(-1);

const plano = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Busca por doctor, lugar, fecha o lo que dijeron. Todas las palabras tienen que aparecer. */
export function buscar(lista, texto, aTexto) {
  const palabras = plano(texto).split(/\s+/).filter(Boolean);
  return palabras.length ? lista.filter((x) => { const t = plano(aTexto(x)); return palabras.every((p) => t.includes(p)); }) : lista;
}
