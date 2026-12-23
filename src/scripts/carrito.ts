/**
 * Carrito del catálogo Dulce Ruby.
 * - "+ Agregar" (precios y promos) suma al pedido; nada abre WhatsApp directo.
 * - El pedido se confirma en 2 pasos: lo elegido → datos (nombre, entrega, pago…).
 * - Recién ahí se abre WhatsApp con el mensaje armado.
 * - Carrito y datos quedan en el navegador del cliente (localStorage) por si vuelve.
 * Usa delegación de eventos: funciona también con las copias de página que crea el flipbook.
 */

interface ItemCatalogo {
  key: string;
  /** id del producto (categoría) */
  cat: string;
  producto: string;
  emoji: string;
  opcion: string;
  unidades: number;
  precio: number;
  /** Formato propio (palito): no se combina con las otras presentaciones */
  aparte?: boolean;
}
interface FormatoEv {
  id: string;
  nombre: string;
  precio: number | null;
  conTarjeta: boolean;
}
interface Eventos {
  minimo: number;
  cantidades?: number[];
  formatos: FormatoEv[];
  caja: { nombre: string; precio: number | null };
  chipitas: { key: string; precio: number } | null;
}
interface Catalogo {
  whatsapp: string;
  items: ItemCatalogo[];
  eventos?: Eventos;
}
/** Combo de cumpleaños/eventos dentro del pedido */
export interface ComboEvento {
  id: string;
  formatoId: string;
  cantidad: number;
  cajas: number;
  tarjeta: string;
}
/** Caja o brocheta armada en el 3D (precio null = a confirmar) */
export interface Armada {
  id: string;
  nombre: string;
  tema: string;
  precio: number | null;
  foto: string;
  donas: [number, string][];
}
/** Renglón de combo ya resuelto: texto, plata conocida y si algo queda a confirmar */
export interface LineaCombo {
  titulo: string;
  detalle: string[];
  monto: number;
  aConfirmar: boolean;
}

export function resolverCombo(c: ComboEvento, ev: Eventos): LineaCombo | null {
  const fm = ev.formatos.find((f) => f.id === c.formatoId);
  if (!fm) return null;
  let monto = 0;
  let aConfirmar = false;
  const detalle: string[] = [];
  if (fm.precio === null) aConfirmar = true;
  else monto += fm.precio * c.cantidad;
  if (c.cajas > 0) {
    if (ev.caja.precio === null) aConfirmar = true;
    else monto += ev.caja.precio * c.cajas;
    detalle.push(`+ ${c.cajas} ${c.cajas === 1 ? ev.caja.nombre.toLowerCase() : ev.caja.nombre.toLowerCase().replace(/^caja/, 'cajas').replace('personalizada', 'personalizadas')}`);
  }
  if (c.tarjeta) detalle.push(`Tarjetita: ${c.tarjeta}`);
  return { titulo: `${c.cantidad} × ${fm.nombre}`, detalle, monto, aConfirmar };
}
type Carrito = Record<string, number>;
type Paso = 'lista' | 'datos' | 'listo';
interface DatosCliente {
  nombre: string;
  entrega: 'retiro' | 'envio';
  direccion: string;
  cuando: string;
  pago: 'efectivo' | 'transferencia';
  comentario: string;
}

const CLAVE_CARRITO = 'dr-carrito-v1';
const CLAVE_COMBOS = 'dr-combos-v1';
const CLAVE_ARMADAS = 'dr-armadas-v1';
const CLAVE_CLIENTE = 'dr-cliente-v1';
const MAX_POR_ITEM = 99;
const MAX_UNIDADES = 600;

const pesos = (n: number) => '$' + Math.round(n).toLocaleString('es-AR').replace(/,/g, '.');

const leer = <T>(k: string): T | null => {
  try {
    const raw = localStorage.getItem(k);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
};
const guardar = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* modo incógnito / sin espacio: el carrito sigue funcionando en memoria */
  }
};

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Línea del pedido: "1 × Caja de 15 de mini donas" · "6 × Mini donas (por unidad)" */
const nombreLinea = (it: ItemCatalogo, n: number) =>
  it.unidades === 1 ? `${n} × ${it.producto} (por unidad)` : `${n} × ${it.opcion} de ${it.producto.toLowerCase()}`;

/* ── Packs: siempre el precio más barato ────────────────────────
 * El cliente suma unidades de un producto con cualquier botón; el carrito
 * las reparte en la combinación EXACTA más barata de presentaciones.
 *   chipitas: 2 medias docenas → 1 docena ($4.000) · 3 → docena + media ($6.500)
 *   donas: 6 sueltas → bandeja de 6 · 15 → caja de 15
 */
export interface Combo {
  counts: Record<string, number>;
  total: number;
}

export function mejorCombo(opciones: ItemCatalogo[], unidades: number): Combo | null {
  if (unidades <= 0) return { counts: {}, total: 0 };
  const ops = [...opciones].sort((a, b) => b.unidades - a.unidades);
  const costo = new Array<number>(unidades + 1).fill(Infinity);
  const eleccion = new Array<number>(unidades + 1).fill(-1);
  costo[0] = 0;
  for (let n = 1; n <= unidades; n++) {
    ops.forEach((o, i) => {
      if (o.unidades <= n && costo[n - o.unidades] + o.precio < costo[n] - 1e-9) {
        costo[n] = costo[n - o.unidades] + o.precio;
        eleccion[n] = i;
      }
    });
  }
  if (!Number.isFinite(costo[unidades])) return null;
  const counts: Record<string, number> = {};
  for (let n = unidades; n > 0; n -= ops[eleccion[n]].unidades) {
    const k = ops[eleccion[n]].key;
    counts[k] = (counts[k] ?? 0) + 1;
  }
  return { counts, total: costo[unidades] };
}

/** "Caja de 15" → "Cajas de 15" · "Media docena" → "Medias docenas" (pluraliza hasta el "de") */
export function plural(nombre: string): string {
  let corto = false;
  return nombre
    .split(' ')
    .map((w) => {
      if (corto || w.toLowerCase() === 'de' || /\d/.test(w)) {
        corto = true;
        return w;
      }
      return /[aeiouáéíóú]$/i.test(w) ? `${w}s` : `${w}es`;
    })
    .join(' ');
}

/** "1 Docena + 1 Media docena" · "1 Bandeja de 6 + 2 unidades" */
export function textoCombo(opciones: ItemCatalogo[], counts: Record<string, number>): string {
  return [...opciones]
    .sort((a, b) => b.unidades - a.unidades)
    .filter((o) => (counts[o.key] ?? 0) > 0)
    .map((o) => {
      const n = counts[o.key];
      return o.unidades === 1 ? `${n} ${n === 1 ? 'unidad' : 'unidades'}` : `${n} ${n === 1 ? o.opcion : plural(o.opcion)}`;
    })
    .join(' + ');
}

/** Si sumando pocas unidades más se paga lo mismo o menos, lo sugiere */
export function sugerencia(opciones: ItemCatalogo[], unidades: number): { k: number; total: number; texto: string } | null {
  if (unidades <= 0) return null;
  const actual = mejorCombo(opciones, unidades);
  if (!actual) return null;
  const maxU = Math.max(...opciones.map((o) => o.unidades));
  for (let k = 1; k < maxU; k++) {
    const c = mejorCombo(opciones, unidades + k);
    if (c && c.total <= actual.total) return { k, total: c.total, texto: textoCombo(opciones, c.counts) };
  }
  return null;
}

export function armarMensaje(lineas: { it: ItemCatalogo; n: number }[], d: DatosCliente, combos: LineaCombo[] = [], armadas: Armada[] = []): string {
  const total = lineas.reduce((s, l) => s + l.it.precio * l.n, 0) + combos.reduce((s, c) => s + c.monto, 0) + armadas.reduce((s, a) => s + (a.precio ?? 0), 0);
  const aConfirmar = combos.some((c) => c.aConfirmar) || armadas.some((a) => a.precio === null);
  const envio = d.entrega === 'envio';
  const partes = [
    '¡Hola Dulce Ruby! 👋 Te hago este pedido desde la página:',
    '',
    ...combos.flatMap((c) => [
      `• 🎉 Combo cumple: ${c.titulo} — ${c.aConfirmar ? (c.monto ? `${pesos(c.monto)} + a confirmar` : 'precio a confirmar') : pesos(c.monto)}`,
      ...c.detalle.map((x) => `   ${x}`),
    ]),
    ...armadas.flatMap((a) => [`• ${a.nombre}, ${a.tema} — ${a.precio === null ? 'precio a confirmar' : pesos(a.precio)}`, `   ${a.donas.map(([n, x]) => `${n} ${x}`).join(', ')}`]),
    ...lineas.map((l) => `• ${nombreLinea(l.it, l.n)} — ${pesos(l.it.precio * l.n)}`),
    '',
    `*Total: ${pesos(total)}*${aConfirmar ? ' + lo que está a confirmar' : ''}${envio ? ' (sin el envío)' : ''}`,
    '',
    `*Nombre:* ${d.nombre}`,
    `*Entrega:* ${envio ? `Envío a ${d.direccion}` : 'Lo retiro'}`,
  ];
  if (d.cuando) partes.push(`*Para cuándo:* ${d.cuando}`);
  partes.push(
    `*Pago:* ${d.pago === 'transferencia' ? 'Transferencia — pasame el alias y te mando el comprobante' : 'Efectivo'}`,
  );
  if (d.comentario) partes.push(`*Comentario:* ${d.comentario}`);
  partes.push(
    '',
    envio ? '¿Me confirmás disponibilidad y el costo del envío? ¡Gracias!' : '¿Me confirmás disponibilidad y dónde lo retiro? ¡Gracias!',
  );
  return partes.join('\n');
}

export function initCarrito(): void {
  const nodoCatalogo = document.getElementById('dr-catalogo');
  const nodoCarrito = document.querySelector<HTMLElement>('[data-cart]');
  if (!nodoCatalogo || !nodoCarrito) return;
  const raiz: HTMLElement = nodoCarrito;
  const catalogo = JSON.parse(nodoCatalogo.textContent || '{}') as Catalogo;
  const porClave = new Map(catalogo.items.map((i) => [i.key, i]));
  const html = document.documentElement;

  // Sólo claves que siguen existiendo en el catálogo (precios siempre actuales)
  const carrito: Carrito = {};
  Object.entries(leer<Carrito>(CLAVE_CARRITO) ?? {}).forEach(([k, n]) => {
    if (porClave.has(k) && n > 0) carrito[k] = Math.min(MAX_POR_ITEM, Math.floor(n));
  });

  /* ── packs ───────────────────────────────────────────────
   * Grupo = conjunto de presentaciones que se combinan entre sí.
   * Normalmente es el producto entero (id de categoría); una presentación
   * "aparte" (palito) es su propio grupo y nunca se mezcla con las demás.
   */
  const cats = [...new Set(catalogo.items.map((i) => i.cat))];
  const grupoDe = (it: ItemCatalogo) => (it.aparte ? it.key : it.cat);
  const grupos = [...new Set(catalogo.items.map(grupoDe))];
  const opcionesDe = (cat: string) => catalogo.items.filter((i) => i.cat === cat);
  const opcionesGrupo = (g: string) => catalogo.items.filter((i) => grupoDe(i) === g);
  const catDeGrupo = (g: string) => opcionesGrupo(g)[0]?.cat ?? g;
  const sumarUnid = (ops: ItemCatalogo[]) => ops.reduce((s, o) => s + (carrito[o.key] ?? 0) * o.unidades, 0);
  const sumarPrecio = (ops: ItemCatalogo[]) => ops.reduce((s, o) => s + (carrito[o.key] ?? 0) * o.precio, 0);
  const unidadesDe = (cat: string) => sumarUnid(opcionesDe(cat));
  const totalDe = (cat: string) => sumarPrecio(opcionesDe(cat));
  const unidadesGrupo = (g: string) => sumarUnid(opcionesGrupo(g));
  const totalGrupo = (g: string) => sumarPrecio(opcionesGrupo(g));
  /** Precio "suelto" de referencia: el de la presentación más chica del producto */
  const precioBase = (cat: string) => {
    const chica = [...opcionesDe(cat)].sort((a, b) => a.unidades - b.unidades)[0];
    return chica ? chica.precio / chica.unidades : 0;
  };
  /** Ahorro vs. comprar todo suelto (por grupo, nunca negativo: un palito caro no "resta") */
  const ahorroDe = (cat: string) =>
    grupos
      .filter((g) => catDeGrupo(g) === cat)
      .reduce((s, g) => s + Math.max(0, Math.round(unidadesGrupo(g) * precioBase(cat) - totalGrupo(g))), 0);

  /** Deja el grupo en la combinación más barata para esas unidades */
  function fijarUnidades(g: string, unidades: number): boolean {
    const ops = opcionesGrupo(g);
    if (!ops.length) return unidades === 0;
    const combo = mejorCombo(ops, Math.max(0, Math.min(MAX_UNIDADES, unidades)));
    if (!combo) return false;
    ops.forEach((o) => delete carrito[o.key]);
    Object.assign(carrito, combo.counts);
    return true;
  }
  grupos.forEach((g) => fijarUnidades(g, unidadesGrupo(g)));

  const $ = <T extends Element = HTMLElement>(sel: string) => raiz.querySelector<T>(sel)!;
  const $$ = <T extends Element = HTMLElement>(sel: string, el: ParentNode = document) => Array.from(el.querySelectorAll<T>(sel));
  const panel = $('.dr-cart__panel');
  const form = $<HTMLFormElement>('form[data-paso="datos"]');
  const toast = document.querySelector<HTMLElement>('[data-toast]');
  let paso: Paso = 'lista';
  let abridor: HTMLElement | null = null;
  let ultimoLink = '';

  /* ── combos de cumpleaños ── */
  const ev = catalogo.eventos;
  const combos: ComboEvento[] = (leer<ComboEvento[]>(CLAVE_COMBOS) ?? []).filter((c) => ev?.formatos.some((f) => f.id === c.formatoId));
  const guardarCombos = () => guardar(CLAVE_COMBOS, combos);
  const armadas: Armada[] = leer<Armada[]>(CLAVE_ARMADAS) ?? [];
  const guardarArmadas = () => guardar(CLAVE_ARMADAS, armadas);
  const lineasCombo = () => (ev ? combos.map((c) => ({ c, l: resolverCombo(c, ev)! })).filter((x) => x.l) : []);
  const aConfirmar = () => lineasCombo().some((x) => x.l.aConfirmar) || armadas.some((a) => a.precio === null);

  const lineas = () =>
    catalogo.items.filter((it) => (carrito[it.key] ?? 0) > 0).map((it) => ({ it, n: carrito[it.key] }));
  const total = () => lineas().reduce((s, l) => s + l.it.precio * l.n, 0) + lineasCombo().reduce((s, x) => s + x.l.monto, 0) + armadas.reduce((s, a) => s + (a.precio ?? 0), 0);
  const cantidad = () => lineas().reduce((s, l) => s + l.n, 0) + combos.length + armadas.length;
  const textoTotal = () => (aConfirmar() ? (total() ? `${pesos(total())} + a confirmar` : 'A confirmar') : pesos(total()));
  const hayAlgo = () => cantidad() > 0;

  /* ── pintar ─────────────────────────────────────────── */
  function pintar() {
    $$<HTMLElement>('[data-add-wrap]').forEach((w) => w.classList.toggle('has-qty', (carrito[w.dataset.addWrap!] ?? 0) > 0));
    $$<HTMLElement>('[data-qty-of]').forEach((e) => (e.textContent = String(carrito[e.dataset.qtyOf!] ?? 0)));
    $$<HTMLElement>('[data-badge-of]').forEach((e) => {
      const n = carrito[e.dataset.badgeOf!] ?? 0;
      e.hidden = n === 0;
      e.textContent = n ? `✓ ${n} en tu pedido` : '';
    });

    // "Llevás… pagás…" en cada página de precios
    $$<HTMLElement>('[data-llevas-of]').forEach((caja) => {
      const cat = caja.dataset.llevasOf!;
      const u = unidadesDe(cat);
      const box = caja.querySelector<HTMLElement>('[data-llevas-box]');
      caja.classList.toggle('has-items', u > 0);
      if (!box) return;
      if (!u) {
        box.innerHTML = '';
        return;
      }
      const ops = opcionesDe(cat);
      const counts = Object.fromEntries(ops.map((o) => [o.key, carrito[o.key] ?? 0]));
      const ah = ahorroDe(cat);
      // La sugerencia "sumá N más" es sólo para las presentaciones que se combinan
      const sug = opcionesGrupo(cat).length ? sugerencia(opcionesGrupo(cat), unidadesGrupo(cat)) : null;
      box.innerHTML = `
        <p class="dr-llevas__que">Llevás <strong>${u} u.</strong> = ${esc(textoCombo(ops, counts))}</p>
        <p class="dr-llevas__precio"><span><span class="dr-llevas__u">${u} u. · </span>Pagás</span> <strong>${pesos(totalDe(cat))}</strong>${ah > 0 ? ` <em>ahorrás ${pesos(ah)}</em>` : ''}
          <button type="button" class="dr-llevas__ver" data-cart-open>Ver pedido</button></p>
        ${sug ? `<p class="dr-llevas__tip"><span>💡 Sumá ${sug.k} más y pagás ${pesos(sug.total)}</span> <button type="button" data-sumar="${esc(cat)}:${sug.k}">Sumar</button></p>` : ''}`;
    });

    // Botón del pedido (barra inferior / flotante)
    const n = cantidad();
    $$<HTMLElement>('[data-cart-count]').forEach((e) => {
      e.hidden = n === 0;
      e.textContent = String(n);
    });
    $$<HTMLElement>('[data-cart-label]').forEach((e) => (e.textContent = n ? `Tu pedido${total() ? ` · ${pesos(total())}${aConfirmar() ? '+' : ''}` : ''}` : 'Armá tu pedido'));
    html.classList.toggle('cart-has-items', n > 0);

    // Lista del carrito
    const ls = lineas();
    const htmlCombos = lineasCombo()
      .map(
        ({ c, l }) => `
      <li class="dr-cart__item dr-cart__item--combo">
        <span class="dr-cart__emoji" aria-hidden="true">🎉</span>
        <span class="dr-cart__info">
          <strong>${esc(l.titulo)}</strong>
          <small>${esc(['Combo cumple', ...l.detalle].join(' · '))}</small>
        </span>
        <span class="dr-cart__qty">
          <button type="button" data-combo-quitar="${esc(c.id)}" aria-label="Quitar combo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 11v6m4-6v6m5-11v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
        </span>
        <span class="dr-cart__sub">${l.aConfirmar ? (l.monto ? `${pesos(l.monto)} + a confirmar` : 'a confirmar') : pesos(l.monto)}</span>
      </li>`,
      )
      .join('');
    const htmlArmadas = armadas
      .map(
        (a) => `
      <li class="dr-cart__item dr-cart__item--combo">
        <span class="dr-cart__emoji" aria-hidden="true"><img src="/fotos/3d/${esc(a.foto)}.webp" alt="" width="44" height="44" /></span>
        <span class="dr-cart__info">
          <strong>${esc(a.nombre)}, ${esc(a.tema)}</strong>
          <small>${esc(a.donas.map(([n, x]) => `${n} ${x}`).join(', '))}</small>
        </span>
        <span class="dr-cart__qty">
          <button type="button" data-armada-quitar="${esc(a.id)}" aria-label="Quitar ${esc(a.nombre)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 11v6m4-6v6m5-11v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
        </span>
        <span class="dr-cart__sub">${a.precio === null ? 'a confirmar' : pesos(a.precio)}</span>
      </li>`,
      )
      .join('');
    $('[data-cart-items]').innerHTML = htmlArmadas + htmlCombos + ls
      .map(
        ({ it, n: q }) => `
      <li class="dr-cart__item">
        <span class="dr-cart__emoji" aria-hidden="true">${esc(it.emoji)}</span>
        <span class="dr-cart__info">
          <strong>${esc(it.unidades === 1 ? `${it.producto} (por unidad)` : it.opcion)}</strong>
          <small>${esc(it.unidades === 1 ? '' : `${it.producto} · `)}${pesos(it.precio)} c/u</small>
        </span>
        <span class="dr-cart__qty">
          <button type="button" data-menos="${esc(it.key)}" aria-label="Quitar uno">${q === 1 ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 11v6m4-6v6m5-11v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>' : '−'}</button>
          <span aria-live="polite">${q}</span>
          <button type="button" data-add="${esc(it.key)}" aria-label="Sumar uno"${q >= MAX_POR_ITEM ? ' disabled' : ''}>+</button>
        </span>
        <span class="dr-cart__sub">${pesos(it.precio * q)}</span>
      </li>`,
      )
      .join('');
    $('[data-cart-vacio]').hidden = hayAlgo();
    $('[data-cart-pie]').hidden = !hayAlgo();
    $$<HTMLElement>('[data-cart-total]', raiz).forEach((e) => (e.textContent = textoTotal()));
    const ahorroTotal = cats.reduce((s, c) => s + ahorroDe(c), 0);
    $$<HTMLElement>('[data-cart-ahorro]', raiz).forEach((e) => {
      e.hidden = ahorroTotal <= 0;
      e.textContent = ahorroTotal > 0 ? `Con los packs ahorrás ${pesos(ahorroTotal)}` : '';
    });
    if (paso === 'datos' && !hayAlgo()) irA('lista');
  }

  const persistir = () => guardar(CLAVE_CARRITO, carrito);

  /** Suma/resta una presentación y rearma los packs del producto */
  function cambiar(key: string, delta: number, origen?: HTMLElement) {
    const it = porClave.get(key);
    if (!it) return;
    if (delta < 0 && !(carrito[key] > 0)) return;
    sumarUnidades(grupoDe(it), delta * it.unidades, key);
    origen?.blur?.();
  }

  function sumarUnidades(g: string, delta: number, keyTocada?: string, desdeSugerencia = false) {
    const cat = catDeGrupo(g);
    const antesClave = keyTocada ? carrito[keyTocada] ?? 0 : 0;
    const antesTotalGrupo = totalGrupo(g);
    if (!fijarUnidades(g, unidadesGrupo(g) + delta)) return;
    persistir();
    pintar();
    if (delta > 0 && !raiz.classList.contains('is-open')) {
      const ops = opcionesDe(cat);
      const counts = Object.fromEntries(ops.map((o) => [o.key, carrito[o.key] ?? 0]));
      const it = ops[0];
      // Si la presentación tocada no creció es porque se armó un pack más grande
      const armo = desdeSugerencia || (keyTocada !== undefined && (carrito[keyTocada] ?? 0) <= antesClave);
      const sinPack = antesTotalGrupo + delta * precioBase(cat);
      avisar(
        armo
          ? `¡Se armó ${textoCombo(opcionesGrupo(g), counts)}! Pagás ${pesos(totalGrupo(g))}${sinPack > totalGrupo(g) ? ` en vez de ${pesos(sinPack)}` : ''}`
          : `${it?.producto ?? ''}: ${textoCombo(ops, counts)} · ${pesos(totalDe(cat))}`,
      );
      rebote();
    }
  }

  /* ── avisos ─────────────────────────────────────────── */
  let tToast = 0;
  function avisar(msg: string) {
    if (!toast) return;
    toast.innerHTML = `<span>${esc(msg)}</span><button type="button" data-cart-open>Ver pedido</button>`;
    toast.hidden = false;
    toast.classList.remove('is-in');
    void toast.offsetWidth;
    toast.classList.add('is-in');
    window.clearTimeout(tToast);
    tToast = window.setTimeout(() => (toast.hidden = true), 3800);
  }
  function rebote() {
    $$<HTMLElement>('.dr-fab, .dr-controls__order').forEach((b) => {
      b.classList.remove('is-bump');
      void b.offsetWidth;
      b.classList.add('is-bump');
    });
  }

  /* ── abrir / cerrar / pasos ─────────────────────────── */
  const TITULOS: Record<Paso, [string, string]> = {
    lista: ['Tu pedido', 'Revisá lo que elegiste'],
    datos: ['Tus datos', 'Así sabemos a quién y cómo entregarlo'],
    listo: ['¡Pedido listo!', 'Ya casi: falta tocar Enviar en WhatsApp'],
  };

  function irA(p: Paso) {
    paso = p;
    $$<HTMLElement>('[data-paso]', raiz).forEach((el) => (el.hidden = el.dataset.paso !== p));
    $('[data-cart-titulo]').textContent = TITULOS[p][0];
    $('[data-cart-sub]').textContent = TITULOS[p][1];
    $('.dr-cart__atras').hidden = p !== 'datos';
    $('[data-cart-error]').hidden = true;
    if (p === 'datos') {
      const nombre = form.elements.namedItem('nombre') as HTMLInputElement;
      requestAnimationFrame(() => (nombre.value ? form.querySelector<HTMLElement>('button[type="submit"]') : nombre)?.focus());
    } else {
      requestAnimationFrame(() => panel.focus());
    }
  }

  function abrir(desde?: HTMLElement | null) {
    abridor = desde ?? null;
    if (toast) toast.hidden = true;
    pintar();
    irA(cantidad() === 0 || paso === 'listo' ? 'lista' : paso);
    raiz.hidden = false;
    requestAnimationFrame(() => raiz.classList.add('is-open'));
    html.classList.add('cart-open');
  }

  function cerrar() {
    raiz.classList.remove('is-open');
    html.classList.remove('cart-open');
    // Pedido ya enviado → se vacía al cerrar
    if (paso === 'listo') {
      Object.keys(carrito).forEach((k) => delete carrito[k]);
      combos.length = 0;
      armadas.length = 0;
      guardarCombos();
      guardarArmadas();
      persistir();
      paso = 'lista';
      pintar();
    }
    window.setTimeout(() => (raiz.hidden = true), 260);
    abridor?.focus?.();
  }

  /* ── datos del cliente ──────────────────────────────── */
  const guardados = leer<Partial<DatosCliente>>(CLAVE_CLIENTE);
  if (guardados) {
    (['nombre', 'direccion'] as const).forEach((k) => {
      const el = form.elements.namedItem(k) as HTMLInputElement | null;
      if (el && guardados[k]) el.value = guardados[k]!;
    });
    (['entrega', 'pago'] as const).forEach((k) => {
      const v = guardados[k];
      const el = v ? form.querySelector<HTMLInputElement>(`input[name="${k}"][value="${v}"]`) : null;
      if (el) el.checked = true;
    });
  }
  const sincronizarEnvio = () => {
    const envio = (form.elements.namedItem('entrega') as RadioNodeList).value === 'envio';
    form.querySelector<HTMLElement>('[data-solo-envio]')!.hidden = !envio;
  };
  sincronizarEnvio();
  form.addEventListener('change', (e) => {
    if ((e.target as HTMLInputElement).name === 'entrega') sincronizarEnvio();
  });
  // El error se va apenas la persona corrige
  form.addEventListener('input', () => ($('[data-cart-error]').hidden = true));

  function datosDelForm(): DatosCliente {
    const v = (n: string) => ((form.elements.namedItem(n) as HTMLInputElement | null)?.value ?? '').trim().replace(/\s+/g, ' ');
    return {
      nombre: v('nombre'),
      entrega: (form.elements.namedItem('entrega') as RadioNodeList).value === 'envio' ? 'envio' : 'retiro',
      direccion: v('direccion'),
      cuando: v('cuando'),
      pago: (form.elements.namedItem('pago') as RadioNodeList).value === 'transferencia' ? 'transferencia' : 'efectivo',
      comentario: ((form.elements.namedItem('comentario') as HTMLTextAreaElement).value ?? '').trim(),
    };
  }

  function error(msg: string, campo?: string) {
    const e = $('[data-cart-error]');
    e.textContent = msg;
    e.hidden = false;
    if (campo) (form.elements.namedItem(campo) as HTMLElement | null)?.focus();
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = datosDelForm();
    if (!hayAlgo()) return irA('lista');
    if (d.nombre.length < 2) return error('Decinos tu nombre para saber de quién es el pedido.', 'nombre');
    if (d.entrega === 'envio' && d.direccion.length < 4) return error('Para el envío necesitamos la dirección o la zona.', 'direccion');
    guardar(CLAVE_CLIENTE, { nombre: d.nombre, entrega: d.entrega, direccion: d.direccion, pago: d.pago });

    ultimoLink = `https://wa.me/${catalogo.whatsapp}?text=${encodeURIComponent(armarMensaje(lineas(), d, lineasCombo().map((x) => x.l), armadas))}`;
    $<HTMLAnchorElement>('[data-cart-wa]').href = ultimoLink;
    // (sin 'noopener' en features: con eso window.open devuelve null aunque abra)
    const ventana = window.open(ultimoLink, '_blank');
    if (ventana) ventana.opener = null;
    irA('listo');
    // Navegadores internos (Instagram, etc.) que bloquean ventanas nuevas
    if (!ventana) window.location.href = ultimoLink;
  });

  /* ── eventos (delegados) ────────────────────────────── */
  document.addEventListener('click', (e) => {
    const t = (e.target as Element | null)?.closest<HTMLElement>(
      '[data-add], [data-menos], [data-sumar], [data-cart-open], [data-cart-close], [data-cart-step], [data-cart-vaciar], [data-cart-nuevo], [data-cart-ver-productos], [data-armada-quitar]',
    );
    if (!t) return;
    if (t.dataset.add !== undefined) {
      e.preventDefault();
      cambiar(t.dataset.add, +1, t);
    } else if (t.dataset.menos !== undefined) {
      e.preventDefault();
      cambiar(t.dataset.menos, -1, t);
    } else if (t.dataset.sumar !== undefined) {
      e.preventDefault();
      const [cat, k] = t.dataset.sumar.split(':');
      sumarUnidades(cat, Number(k), undefined, true);
    } else if (t.dataset.armadaQuitar) {
      armadas.splice(armadas.findIndex((a) => a.id === t.dataset.armadaQuitar), 1);
      guardarArmadas();
      pintar();
    } else if (t.hasAttribute('data-cart-open')) {
      e.preventDefault();
      if (!hayAlgo() && location.pathname !== '/vidriera/') location.href = '/vidriera/';   // sin nada elegido, el botón lleva a armar
      else abrir(t);
    } else if (t.hasAttribute('data-cart-close')) {
      cerrar();
    } else if (t.dataset.cartStep) {
      irA(t.dataset.cartStep as Paso);
    } else if (t.hasAttribute('data-cart-vaciar')) {
      Object.keys(carrito).forEach((k) => delete carrito[k]);
      combos.length = 0;
      armadas.length = 0;
      guardarCombos();
      guardarArmadas();
      persistir();
      pintar();
    } else if (t.hasAttribute('data-cart-nuevo')) {
      Object.keys(carrito).forEach((k) => delete carrito[k]);
      combos.length = 0;
      armadas.length = 0;
      guardarCombos();
      guardarArmadas();
      persistir();
      paso = 'lista';
      pintar();
      cerrar();
    } else if (t.hasAttribute('data-cart-ver-productos')) {
      if (location.pathname === '/vidriera/') cerrar();
      else location.href = '/vidriera/';
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && raiz.classList.contains('is-open')) cerrar();
  });

  // El armador 3D avisa cuando el cliente suma una caja
  document.addEventListener('dr-armada', (e) => {
    const a = (e as CustomEvent<Omit<Armada, 'id'>>).detail;
    armadas.push({ ...a, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) });
    guardarArmadas();
    pintar();
    avisar(`${a.nombre} en tu pedido${a.precio === null ? '' : `: ${pesos(a.precio)}`}`);
    rebote();
  });

  // Otra pestaña cambió el carrito
  window.addEventListener('storage', (e) => {
    if (e.key === CLAVE_COMBOS) {
      combos.splice(0, combos.length, ...(leer<ComboEvento[]>(CLAVE_COMBOS) ?? []));
      return pintar();
    }
    if (e.key === CLAVE_ARMADAS) {
      armadas.splice(0, armadas.length, ...(leer<Armada[]>(CLAVE_ARMADAS) ?? []));
      return pintar();
    }
    if (e.key !== CLAVE_CARRITO) return;
    Object.keys(carrito).forEach((k) => delete carrito[k]);
    Object.assign(carrito, leer<Carrito>(CLAVE_CARRITO) ?? {});
    grupos.forEach((g) => fijarUnidades(g, unidadesGrupo(g)));
    pintar();
  });

  initCombo();
  pintar();

  /* ── Armá tu combo (cumpleaños y eventos) ───────────── */
  function initCombo() {
    const modal = document.querySelector<HTMLElement>('[data-combo]');
    const fc = modal?.querySelector<HTMLFormElement>('[data-combo-form]');
    if (!ev || !modal || !fc) return;
    const evt = ev;
    const q = <T extends Element = HTMLElement>(sel: string) => modal.querySelector<T>(sel)!;
    const extras = { caja: 0, chipitas: 0 };
    let abridorCombo: HTMLElement | null = null;

    const formato = () => evt.formatos.find((f) => f.id === (fc.elements.namedItem('formato') as RadioNodeList).value) ?? evt.formatos[0];
    const cantidadElegida = () => {
      const otra = (fc.elements.namedItem('otra') as HTMLInputElement).value.replace(/\D/g, '');
      if (otra) return Math.min(999, Number(otra));
      return Number((fc.elements.namedItem('cantidad') as RadioNodeList).value) || 0;
    };
    const tarjeta = () => ((fc.elements.namedItem('tarjeta') as HTMLInputElement).value ?? '').trim().replace(/\s+/g, ' ');
    const borrador = (): ComboEvento => ({
      id: '',
      formatoId: formato().id,
      cantidad: cantidadElegida(),
      cajas: extras.caja,
      tarjeta: formato().conTarjeta ? tarjeta() : '',
    });

    function resumir() {
      const fm = formato();
      q('[data-solo-tarjeta]').hidden = !fm.conTarjeta;
      modal!.querySelectorAll<HTMLElement>('[data-combo-n]').forEach((e) => (e.textContent = String(extras[e.dataset.comboN as 'caja' | 'chipitas'] ?? 0)));
      const l = resolverCombo(borrador(), evt)!;
      const chip = evt.chipitas ? extras.chipitas * evt.chipitas.precio : 0;
      const filas = [
        `<li><span>${esc(l.titulo)}</span><b>${fm.precio === null ? 'a confirmar' : pesos(fm.precio * cantidadElegida())}</b></li>`,
        extras.caja ? `<li><span>${extras.caja} × ${esc(evt.caja.nombre)}</span><b>${evt.caja.precio === null ? 'a confirmar' : pesos(evt.caja.precio * extras.caja)}</b></li>` : '',
        chip ? `<li><span>${extras.chipitas} × Docena de chipitas</span><b>${pesos(chip)}</b></li>` : '',
      ];
      q('[data-combo-resumen]').innerHTML = filas.join('');
      const tot = l.monto + chip;
      q('[data-combo-total]').textContent = l.aConfirmar ? (tot ? `${pesos(tot)} + a confirmar` : 'A confirmar') : pesos(tot);
    }

    function abrirCombo(desde?: HTMLElement | null) {
      abridorCombo = desde ?? null;
      if (toast) toast.hidden = true;
      q('[data-combo-error]').hidden = true;
      resumir();
      modal!.hidden = false;
      requestAnimationFrame(() => modal!.classList.add('is-open'));
      html.classList.add('cart-open');
      requestAnimationFrame(() => q('.dr-cart__panel').focus());
    }
    function cerrarCombo() {
      modal!.classList.remove('is-open');
      html.classList.remove('cart-open');
      window.setTimeout(() => (modal!.hidden = true), 260);
      abridorCombo?.focus?.();
    }

    fc.addEventListener('input', (e) => {
      const t = e.target as HTMLInputElement;
      // escribir "otra" desmarca los botones de cantidad (y viceversa)
      if (t.name === 'otra') fc.querySelectorAll<HTMLInputElement>('input[name="cantidad"]').forEach((r) => (r.checked = !t.value && r.value === String(evt.cantidades?.[0] ?? '')));
      if (t.name === 'cantidad') (fc.elements.namedItem('otra') as HTMLInputElement).value = '';
      q('[data-combo-error]').hidden = true;
      resumir();
    });
    fc.addEventListener('change', resumir);

    fc.addEventListener('submit', (e) => {
      e.preventDefault();
      const b = borrador();
      const err = q('[data-combo-error]');
      if (b.cantidad < evt.minimo) {
        err.textContent = `El mínimo para eventos es de ${evt.minimo} unidades.`;
        err.hidden = false;
        (fc.elements.namedItem('otra') as HTMLElement).focus();
        return;
      }
      combos.push({ ...b, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) });
      guardarCombos();
      if (evt.chipitas && extras.chipitas > 0) {
        const it = porClave.get(evt.chipitas.key);
        if (it) {
          const g = grupoDe(it);
          fijarUnidades(g, unidadesGrupo(g) + extras.chipitas * it.unidades);
          persistir();
        }
      }
      extras.caja = 0;
      extras.chipitas = 0;
      (fc.elements.namedItem('tarjeta') as HTMLInputElement).value = '';
      pintar();
      cerrarCombo();
      avisar(`🎉 Combo agregado: ${resolverCombo(b, evt)!.titulo}`);
      rebote();
    });

    document.addEventListener('click', (e) => {
      const t = (e.target as Element | null)?.closest<HTMLElement>('[data-combo-open], [data-combo-close], [data-combo-step], [data-combo-quitar]');
      if (!t) return;
      if (t.hasAttribute('data-combo-open')) {
        e.preventDefault();
        abrirCombo(t);
      } else if (t.hasAttribute('data-combo-close')) {
        cerrarCombo();
      } else if (t.dataset.comboStep) {
        const [k, d] = t.dataset.comboStep.split(':') as ['caja' | 'chipitas', string];
        extras[k] = Math.max(0, Math.min(MAX_POR_ITEM, extras[k] + Number(d)));
        resumir();
      } else if (t.dataset.comboQuitar) {
        const i = combos.findIndex((c) => c.id === t.dataset.comboQuitar);
        if (i >= 0) combos.splice(i, 1);
        guardarCombos();
        pintar();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) cerrarCombo();
    });
    if (location.hash === '#combo') abrirCombo();
  }
}
