// La caja como lista de lugares: null = vacío, { i } = la eligió el cliente, { i, p: 1 } = la propusimos nosotros (se puede pisar).
export const cuantas = (caja, i) => caja.filter(x => x && x.i === i).length;
/** Pone la dona en el primer hueco; si está llena, reemplaza la última propuesta nuestra. Devuelve el lugar o -1 si no entra. */
export function agregar(caja, i) {
  let k = caja.indexOf(null); if (k < 0) k = caja.findLastIndex(x => x.p && x.i !== i); if (k >= 0) caja[k] = { i }; return k;
}
/** Saca una de ese gusto (primero las propuestas) y deja el hueco en su lugar. */
export function sacar(caja, i) {
  let k = caja.findLastIndex(x => x?.i === i && x.p); if (k < 0) k = caja.findLastIndex(x => x?.i === i); if (k >= 0) caja[k] = null; return k;
}
export function completar(caja, de) { let q = 0; caja.forEach((x, k) => { if (!x) caja[k] = { i: de[q++ % de.length], p: 1 }; }); }
export const donas = caja => caja.filter(Boolean).map(x => x.i);
