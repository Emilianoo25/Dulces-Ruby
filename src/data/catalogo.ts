/**
 * ─────────────────────────────────────────────────────────────
 *  DULCE RUBY — datos del catálogo
 *  Este es el ÚNICO archivo que hay que tocar para cambiar
 *  productos, precios, promos, lugares o fotos.
 *
 *  FOTOS: subí la imagen a  public/fotos/
 *  y poné la ruta en el campo `foto`, por ejemplo:
 *      foto: '/fotos/donas.jpg'
 *  Si `foto` queda vacío se muestra una ilustración.
 *
 *  PRODUCTO NUEVO: copiá un bloque de `categorias`,
 *  cambiale el `id` y listo: aparece solo en el menú,
 *  en el índice y como 2 páginas nuevas del libro.
 * ─────────────────────────────────────────────────────────────
 */

export type Ilustracion = 'dona' | 'chipa' | 'generica' | 'bolsita' | 'palito1' | 'palito2' | 'palito3' | 'caja';

export interface Opcion {
  /** Cómo se llama la presentación: "Caja de 15" */
  nombre: string;
  /** Cuántas unidades trae (sirve para calcular el ahorro y el precio por unidad) */
  cantidad: number;
  /** Precio en pesos, sin puntos: 7500 */
  precio: number;
  /** Marca esta opción como la más conveniente / recomendada */
  destacado?: boolean;
  /**
   * Formato propio (ej: palito de 3 donas): en el carrito NO se combina con las otras
   * presentaciones. Sin esto, el carrito arma solo la combinación más barata
   * (2 medias docenas → 1 docena, 6 sueltas → bandeja).
   */
  aparte?: boolean;
}

/** Tip: hasta 4 opciones por producto para que entren bien en la página. */
export interface Categoria {
  /** Se usa en el link: dulceruby.../#donas */
  id: string;
  /** Texto corto para el menú de arriba */
  menu: string;
  emoji: string;
  titulo: string;
  /** Frase corta debajo del título */
  bajada: string;
  descripcion: string;
  /** Ruta de la foto principal (vacío = ilustración) */
  foto?: string;
  ilustracion: Ilustracion;
  opciones: Opcion[];
  /** Nota escrita "a mano" en la página de precios (opcional) */
  nota?: string;
}

export interface PromoExtra {
  titulo: string;
  detalle: string;
  /** Precio fijo de la promo (opcional) */
  precio?: number;
  /** Texto del sello: "2x1", "Nuevo", etc. */
  sello?: string;
  /** Mensaje para el botón de WhatsApp */
  mensaje: string;
}

export interface Lugar {
  nombre: string;
  /** Dirección, días y horarios */
  detalle: string;
  /** Link de Google Maps (opcional) */
  mapa?: string;
  /** true = todavía no está cargado → se muestra como "próximamente" */
  pendiente?: boolean;
}

export const marca = {
  nombre: 'Dulce Ruby',
  rubro: 'Mini donas & chipitas',
  /** Número en formato internacional, sin + ni espacios */
  whatsapp: '5491157035091',
  telefonoVisible: '11-5703-5091',
  /** Usuario de Instagram sin @ (opcional, vacío = no se muestra) */
  instagram: 'dulceruby.md',
  mensajeGeneral: '¡Hola Dulce Ruby! 👋 Vi el catálogo y quiero hacer un pedido.',
  url: 'https://dulces-ruby.vercel.app/',
};

export const categorias: Categoria[] = [
  {
    id: 'donas',
    menu: 'Donas',
    emoji: '🍩',
    titulo: 'Mini donas',
    bajada: 'Chiquitas, glaseadas y muy tentadoras',
    descripcion:
      'Ideales para compartir, regalar o darte un gusto. Pedilas por unidad, en bandeja o en caja.',
    foto: '/vidriera/caja-real.jpg',
    ilustracion: 'dona',
    opciones: [
      { nombre: 'Por unidad', cantidad: 1, precio: 800 },
      { nombre: 'Palito de 3', cantidad: 3, precio: 2000, aparte: true },
      { nombre: 'Bandeja de 6', cantidad: 6, precio: 3500 },
      { nombre: 'Caja de 15', cantidad: 15, precio: 7500, destacado: true },
    ],
    nota: '¡La caja de 15 es la que más rinde!',
  },
  {
    id: 'chipitas',
    menu: 'Chipitas',
    emoji: '🧀',
    titulo: 'Chipitas',
    bajada: '¡Salen calentitas!',
    descripcion:
      'Doraditas por fuera y tiernas por dentro. Perfectas para el mate, la merienda o picar algo rico.',
    foto: '',
    ilustracion: 'chipa',
    opciones: [
      { nombre: 'Media docena', cantidad: 6, precio: 2500 },
      { nombre: 'Docena', cantidad: 12, precio: 4000, destacado: true },
    ],
    nota: 'Pedí la docena y ahorrá.',
  },
];

/**
 * La página de Promos muestra SOLA la opción más conveniente de cada
 * producto (calculada con los precios de arriba). Acá podés sumar
 * promos especiales de temporada (Halloween, Día de la Madre, etc.).
 */
export const promosExtra: PromoExtra[] = [];

/**
 * TEMÁTICAS: visten toda la tienda (papel de regalo, cinta, etiqueta, donas y precios).
 *
 * TEMÁTICA NUEVA: copiá un bloque y sumá sus diseños en src/scripts/vidriera/dona.js con el mismo `id`.
 * Las fotos se sacan solas con  npm run fotos  (public/fotos/3d).
 * PRECIOS por caja: el que falte se muestra como "a confirmar" y se cierra por WhatsApp.
 */
export type Caja = 'visor2' | 'visor3' | 'visor6' | 'caja15';
export interface Tema {
  id: string; nombre: string; titulo: string; detalle: string;
  /** Tres diseños que la representan (ids de dona.js) */
  donas: string[];
  /** Renglones de la etiqueta que cuelga del moño */
  etiqueta: string[];
  /** Gorrito en el gato de la etiqueta */
  gorro?: boolean;
  papel: string; dibujo: string; cinta: string; tinta: string;
  precios: Partial<Record<Caja, number>>;
}
export const temas: Tema[] = [
  { id: 'navidad', nombre: 'Navidad', titulo: 'Mini donas navideñas', detalle: 'Muérdagos, pinitos y Papá Noel', donas: ['pino', 'jojo', 'corona'], etiqueta: ['¡Felices', 'Fiestas!'], gorro: true, papel: '#12482f', dibujo: '#2a6a49', cinta: '#c4121f', tinta: '#fff6e6', precios: { visor2: 2500, visor3: 3000, visor6: 5000, caja15: 9000 } },
  { id: 'halloween', nombre: 'Halloween', titulo: 'Mini donas de Halloween', detalle: 'Telarañas, ojos y monstruos', donas: ['ciclope', 'telarana', 'zombi'], etiqueta: ['¡Feliz', 'Halloween!'], papel: '#e8641b', dibujo: '#f58a45', cinta: '#33215c', tinta: '#2a1236', precios: {} },
  { id: 'egresados', nombre: 'Egresados', titulo: 'Mini donas para egresados', detalle: 'Con birrete, para la recibida', donas: ['diploma', 'birrete', 'brindis'], etiqueta: ['¡Lo', 'lograste!'], papel: '#1f3a6b', dibujo: '#365790', cinta: '#d9a62e', tinta: '#fff6e6', precios: {} },
  { id: 'comunion', nombre: 'Comunión', titulo: 'Mini donas de comunión', detalle: 'Cruz, perlitas y amarillo pastel', donas: ['rosario', 'cruz', 'sol'], etiqueta: ['Mi Primera', 'Comunión'], papel: '#a9cbe0', dibujo: '#c6deec', cinta: '#f2cb4c', tinta: '#213a52', precios: {} },
  { id: 'clasicas', nombre: 'Clásicas', titulo: 'Las mini donas de siempre', detalle: 'Chocolate, rosa, granas y confites', donas: ['hilos', 'fiesta', 'granas'], etiqueta: ['Para', 'vos'], papel: '#f3a5b6', dibujo: '#f9c3ce', cinta: '#6a3521', tinta: '#4a1c22', precios: { caja15: 7500 } },
  { id: 'saladas', nombre: 'Saladas', titulo: 'Mini donas saladas', detalle: 'Para la picada', donas: ['sesamo', 'hierbas', 'jamon'], etiqueta: ['Para la', 'picada'], papel: '#e9b93f', dibujo: '#f3cf6d', cinta: '#2f6b3c', tinta: '#3a2408', precios: {} },
];
/** La temática que se ve al entrar, según el mes (1 = enero). Los demás meses: clásicas. */
export const temaDelMes: Record<number, string> = { 4: 'comunion', 10: 'halloween', 11: 'egresados', 12: 'navidad' };
/** Brocheta de 3 donas: vale lo mismo en cualquier temática */
export const precioBrocheta = 2000;

/* ═════════════════════  CUMPLEAÑOS Y EVENTOS  ═════════════════════
 * Souvenirs y combos para fiestas. El cliente los arma en la página
 * "Cumpleaños y eventos": elige formato, cantidad, caja personalizada
 * y chipitas, y se suma al pedido.
 *
 * PRECIOS: `precio` es por UNIDAD de souvenir (por bolsita o por palito).
 *   precio: null  → se muestra "a confirmar" (el cliente igual puede pedirlo).
 * FOTOS: subilas a public/fotos/ y poné la ruta en `foto`.
 */
export interface FormatoEvento {
  id: string;
  nombre: string;
  detalle: string;
  /** Donas que lleva cada souvenir */
  donas: number;
  precio: number | null;
  foto?: string;
  ilustracion: Ilustracion;
  /** Pide nombre/edad para la tarjetita */
  conTarjeta?: boolean;
}

export const eventos = {
  titulo: 'Cumpleaños y eventos',
  bajada: 'Souvenirs dulces para tu fiesta',
  /** Cantidades rápidas para elegir (el cliente también puede escribir otra) */
  cantidades: [10, 20, 30, 50],
  /** Pedido mínimo de souvenirs */
  minimo: 10,
  formatos: [
    { id: 'bolsita', nombre: '1 dona en bolsita', detalle: 'con tarjetita personalizada', donas: 1, precio: null, foto: '', ilustracion: 'bolsita', conTarjeta: true },
    { id: 'palito-1', nombre: 'Palito de 1 dona', detalle: 'con moño', donas: 1, precio: null, foto: '', ilustracion: 'palito1' },
    { id: 'palito-2', nombre: 'Palito de 2 donas', detalle: 'con moño', donas: 2, precio: null, foto: '', ilustracion: 'palito2' },
    { id: 'palito-3', nombre: 'Palito de 3 donas', detalle: 'con moño', donas: 3, precio: 2000, foto: '/fotos/3d/brocheta-clasicas.webp', ilustracion: 'palito3' },
  ] as FormatoEvento[],
  caja: {
    nombre: 'Caja personalizada',
    detalle: 'con el nombre y la temática del cumple',
    /** Precio por caja (null = a confirmar) */
    precio: null as number | null,
    foto: '',
  },
  /** Texto chico abajo (vacío = no se muestra) */
  nota: 'Pedilos con anticipación para tenerlos a tiempo.',
};

/** Puntos de venta, ferias, retiro, etc. */
export const lugares: Lugar[] = [
  { nombre: 'Punto de retiro', detalle: 'Dirección · días y horarios', pendiente: true },
  { nombre: 'Feria / punto de venta', detalle: 'Dirección · días y horarios', pendiente: true },
];

/* ─────────────────────────  helpers (no hace falta tocar)  ───────────────────────── */

export const formatoPesos = (n: number): string =>
  '$' + Math.round(n).toLocaleString('es-AR').replace(/,/g, '.');

export const linkWhatsapp = (mensaje: string = marca.mensajeGeneral): string =>
  `https://wa.me/${marca.whatsapp}?text=${encodeURIComponent(mensaje)}`;

/** Precio por unidad de la presentación más chica: base para calcular el ahorro */
export const precioUnitarioBase = (c: Categoria): number => {
  const menor = [...c.opciones].sort((a, b) => a.cantidad - b.cantidad)[0];
  return menor.precio / menor.cantidad;
};

export const ahorro = (c: Categoria, o: Opcion): number => {
  const diff = o.cantidad * precioUnitarioBase(c) - o.precio;
  return diff >= 1 ? Math.round(diff) : 0;
};

export const precioPorUnidad = (o: Opcion): number => o.precio / o.cantidad;

export const precioDesde = (c: Categoria): number =>
  Math.min(...c.opciones.map((o) => o.precio));

/** La opción con menor precio por unidad (la "mejor compra") */
export const mejorOpcion = (c: Categoria): Opcion =>
  [...c.opciones].sort((a, b) => precioPorUnidad(a) - precioPorUnidad(b))[0];

/** Identificador estable de cada opción para el carrito: "donas-caja-de-15" */
export const claveOpcion = (c: Categoria, o: Opcion): string =>
  `${c.id}-${o.nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')}`;

export const mensajePedido = (c: Categoria, o: Opcion): string =>
  `¡Hola Dulce Ruby! 👋 Quiero pedir: ${c.titulo} — ${o.nombre} (${formatoPesos(o.precio)}).`;
