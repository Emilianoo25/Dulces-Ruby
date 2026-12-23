import { temas, precioBrocheta } from '../../data/catalogo.ts';

const lista = Object.fromEntries(temas.map(t => [t.id, t.precios]));
/** Precio de una caja según las temáticas de sus donas: si se mezclan vale la más cara, y si alguna no tiene precio cargado queda a confirmar (null). */
export function precio(formato, temasDeLasDonas, precios = lista) {
  if (formato === 'brocheta') return precioBrocheta;
  const p = [...new Set(temasDeLasDonas)].map(t => precios[t]?.[formato]);
  return p.length && p.every(Boolean) ? Math.max(...p) : null;
}
export const pesos = n => '$' + n.toLocaleString('es-AR');
