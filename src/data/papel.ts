import { temas } from './catalogo';
/** El papel de regalo de cada temática: una dona y un dibujo propio, impresos en dos tonos. Temática sin dibujo propio: granas. */
const granas = '<path d="M112 118l12-14M140 104l4 18M156 132l16-8M118 146l16 8M146 158l10-14"/>';
const dibujos: Record<string, string> = {
  navidad: '<path d="M135 138c-6-24-24-30-40-26 2 6 0 10-6 14 14 14 34 18 46 12zM137 138c6-24 24-30 40-26-2 6 0 10 6 14-14 14-34 18-46 12z"/><g fill="D"><circle cx="128" cy="148" r="6"/><circle cx="143" cy="148" r="6"/><circle cx="136" cy="159" r="6"/></g>',
  halloween: '<path d="M135 100v70M100 135h70M110 110l50 50M160 110l-50 50M135 116l13 6 6 13-6 13-13 6-13-6-6-13 6-13z"/>',
  egresados: '<path d="M96 126l40-16 40 16-40 16zM112 134v18c14 10 34 10 48 0v-18M176 127v24"/><circle cx="176" cy="156" r="5" fill="D"/>',
  comunion: '<path d="M135 104v62M115 124h40"/><g fill="D" stroke="none"><circle cx="108" cy="150" r="3.5"/><circle cx="162" cy="150" r="3.5"/><circle cx="115" cy="162" r="3.5"/><circle cx="155" cy="162" r="3.5"/></g>',
  saladas: '<path d="M100 146l70-32v32zM100 146h70v14h-70z"/><circle cx="150" cy="136" r="4"/>',
};
const motivo = (id: string, d: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><g fill="none" stroke="${d}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="45" cy="45" r="25"/><circle cx="45" cy="45" r="8"/><path d="M31 38l4-5M52 29l5 3M60 48l1 6M40 62l6 1M29 52l3 4"/>${(dibujos[id] ?? granas).replaceAll('fill="D"', `fill="${d}"`)}</g></svg>`)}")`;
/** Variables de color por temática y qué bloques [data-de] se ven */
export const cssTemas = temas.map((t) => `[data-tema=${t.id}]{--papel:${t.papel};--dibujo:${t.dibujo};--cinta:${t.cinta};--tinta:${t.tinta};--motivo:${motivo(t.id, t.dibujo)}}:root:not([data-tema=${t.id}]) [data-de=${t.id}]{display:none!important}`).join('');
