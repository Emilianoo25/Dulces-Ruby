// Modela una mini dona glaseada con código. Coordenadas de decoración (u, v): la dona vista de arriba, u a la derecha, v hacia arriba.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const R = .61, A = .39, B = .37, TAU = Math.PI * 2;
const alto = (u, v, off = .03) => { const t = (Math.hypot(u, v) - R) / (A + off); return (B + off) * Math.sqrt(Math.max(0, 1 - t * t)); };
const apoyo = (u, v) => { const r = Math.hypot(u, v); return r < R ? B + .03 : B * .35 + alto(u, v) * .65; };   // sobre el agujero, puentea

const COLOR = { crema: '#f3e0c6', rojo: '#c4141f', verde: '#0f3a22', choco: '#4a2519', blanco: '#fff6e8', hoja: '#17713a', ramita: '#1d5230', negro: '#221a18', oro: '#e9b11c', galleta: '#6b3f28', tronco: '#6a3d22', limon: '#f3d65a', pastel: '#ecc21f', rosa: '#ea5fa3', chicle: '#e6318f' };
const mats = {};
export const material = c => mats[c] ??= new T.MeshPhysicalMaterial({ color: COLOR[c] || c, roughness: .42, clearcoat: .45, clearcoatRoughness: .3, metalness: c === 'oro' ? .35 : 0 });

function ruido(claro, oscuro) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = claro; x.fillRect(0, 0, 256, 256); x.fillStyle = oscuro;
  for (let i = 0; i < 2600; i++) { x.globalAlpha = Math.random() * .16; x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, Math.random() * 3.2, 0, 7); x.fill(); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 2); return t;
}

function superficie(nt, np, punto, color) {
  const pos = [], col = [], uv = [], idx = [];
  for (let i = 0; i <= nt; i++) for (let j = 0; j <= np; j++) {
    const p = punto(i / nt * TAU, j / np); pos.push(p[0], p[1], p[2]); uv.push(i / nt, j / np);
    if (color) { const c = color(j / np, i / nt * TAU); col.push(c.r, c.g, c.b); }
    if (i < nt && j < np) { const a = i * (np + 1) + j, b = a + np + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  if (color) g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j <= np; j++) { const b = nt * (np + 1) + j; n.setXYZ(b, n.getX(j), n.getY(j), n.getZ(j)); }   // costura
  return g;
}
const toro = (th, f, off, lift = 0) => { const r = R + (A + off) * Math.cos(f); return [r * Math.cos(th), (B + off) * Math.sin(f) + lift, r * Math.sin(th)]; };

let masa;
function crearMasa() {
  if (masa) return masa;
  const dorado = new T.Color('#b8692a'), tostado = new T.Color('#8f4517'), faja = new T.Color('#ecc07d');
  const g = superficie(64, 24, (th, t) => { const f = t * TAU, w = .008 * Math.sin(3 * th + 1) + .006 * Math.sin(7 * th); return toro(th, f, w); }, (t, th) => {
    const s = Math.sin(t * TAU), cinta = Math.exp(-(((s + .12) / .13) ** 2)) * (Math.cos(t * TAU) > 0 ? .85 : .3);   // la faja clara que deja el aceite
    return dorado.clone().lerp(tostado, Math.max(0, Math.abs(s) - .45) + .08 * Math.sin(5 * th)).lerp(faja, cinta);
  });
  const t = ruido('#fff', '#777');
  return masa = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .72, bumpMap: t, bumpScale: 1.6, map: ruido('#fff', '#c98a4a') }));
}
let glaseadoG;
const glaseado = () => glaseadoG ??= superficie(96, 28, (th, t) => {
  const borde = -.04 + .1 * Math.sin(4 * th + .6) + .07 * Math.sin(9 * th + 2) + .03 * Math.sin(17 * th);
  const f = -borde + t * (Math.PI + borde + .45), labio = Math.min(1, Math.sin(Math.PI * t) * 7);
  return toro(th, f, -.012 + .05 * Math.sqrt(labio) + .004 * Math.sin(6 * th + 5 * f));
});

/* Taller de decoración: junta todo por color, para que cada dona sean pocas mallas */
function taller() {
  const por = {};
  const sumar = (c, g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); (por[c] ??= []).push(n); };
  const d = {
    bola(c, u, v, r, y) { const g = new T.SphereGeometry(r, 8, 6); g.translate(u, (y ?? alto(u, v)) + r * .35, -v); sumar(c, g); },
    puff(c, u, v, ru, rv, h, rot = 0, y = 0) { const g = ru > .06 ? new T.SphereGeometry(1, 24, 16) : new T.SphereGeometry(1, 12, 8); g.scale(ru, h, rv); g.rotateY(rot); g.translate(u, apoyo(u, v) + y, -v); sumar(c, g); },
    manga(c, fn, r = .022, n = 70) {   // trazo de manga pastelera apoyado en el glaseado; se corta en el agujero y en el borde
      let tramo = []; const cerrar = () => {
        if (tramo.length > 3) { const k = new T.CatmullRomCurve3(tramo); sumar(c, new T.TubeGeometry(k, tramo.length, r, 6)); for (const p of [tramo[0], tramo.at(-1)]) { const e = new T.SphereGeometry(r * 1.15, 6, 5); e.translate(p.x, p.y, p.z); sumar(c, e); } }
        tramo = [];
      };
      for (let i = 0; i <= n; i++) { const [u, v] = fn(i / n), q = Math.hypot(u, v); if (q > R - A * .9 && q < R + A * .985) tramo.push(new T.Vector3(u, alto(u, v) + r * .45, -v)); else cerrar(); }
      cerrar();
    },
    linea(c, a, b, r) { d.manga(c, t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + .008 * Math.sin(t * 14)], r); },
    pieza(c, pts, u, v, { rot = 0, esc = 1, h = .05, y = 0, curva = false } = {}) {   // fondant: silueta con canto redondeado que se amolda a la dona
      const s = new T.Shape(); const P = pts.map(p => new T.Vector2(p[0] * esc, p[1] * esc));
      if (curva) { s.moveTo(P[0].x, P[0].y); s.splineThru([...P.slice(1), P[0]]); } else s.setFromPoints(P);
      const g = new T.ExtrudeGeometry(s, { depth: h, bevelSize: .014, bevelThickness: .02, bevelSegments: 2, curveSegments: 8 });
      g.rotateZ(rot); g.rotateX(-Math.PI / 2); g.translate(u, 0, -v);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + apoyo(p.getX(i), -p.getZ(i)) + y - .01);
      g.computeVertexNormals(); sumar(c, g);
    },
    perlas(c, lista, r = .02) { for (const [u, v] of lista) d.bola(c, u, v, r); },
    muerdago(u, v, e = 1, rot = 0) {
      const hoja = [[0, 0], [.07, .1], [.13, .08], [.13, .17], [.2, .17], [.17, .25], [.25, .27], [.2, .33], [.3, .42], [.17, .4], [.13, .46], [.1, .37], [.02, .37], [.05, .28], [-.03, .24], [.03, .18], [-.03, .11]];
      const espejo = hoja.map(([a, b]) => [-a, b]).reverse();
      d.pieza('hoja', hoja, u + .02, v, { rot: rot - .55, esc: e }); d.pieza('hoja', espejo, u - .02, v, { rot: rot + .55, esc: e });
      for (const [a, b, y] of [[-.05, -.01, .04], [.05, 0, .04], [0, -.07, .04], [0, .02, .09], [.08, -.07, .03]]) d.puff('rojo', u + a * e, v + b * e, .045 * e, .045 * e, .045 * e, 0, y);
    },
    moño(c, u, v, e = 1) {
      const lazo = [[0, 0], [.1, .11], [.25, .17], [.3, .06], [.27, -.06], [.12, -.06]], cola = [[0, .02], [.1, -.06], [.2, -.24], [.12, -.21], [.07, -.27], [-.01, -.1]];
      const m = l => l.map(([a, b]) => [-a, b]).reverse();
      for (const l of [cola, m(cola)]) d.pieza(c, l, u, v, { esc: e, h: .03, y: .01 });
      for (const l of [lazo, m(lazo)]) d.pieza(c, l, u, v, { esc: e, h: .085, y: .03, curva: true });
      d.puff(c, u, v + .01 * e, .065 * e, .06 * e, .075, 0, .1);
    },
    ojo(u, v, r) { d.puff('blanco', u, v, r, r, r * .75, 0, .01); d.puff('negro', u + r * .12, v - r * .1, r * .5, r * .5, r * .4, 0, r * .5); },
    grana(c, u, v, a, l = .05, r = .018) { d.linea(c, [u - Math.cos(a) * l, v - Math.sin(a) * l], [u + Math.cos(a) * l, v + Math.sin(a) * l], r); },
    hilo(c, pts, r) { const k = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], -p[2]))); sumar(c, new T.TubeGeometry(k, pts.length * 7, r, 10)); for (const p of [pts[0], pts.at(-1)]) { const e = new T.SphereGeometry(r, 10, 8); e.translate(p[0], p[1], -p[2]); sumar(c, e); } },
    placa(c, u, v, lado, y, giro, inclina = 0) { const g = new T.BoxGeometry(lado, .055, lado); g.rotateY(giro); g.rotateX(inclina); g.translate(u, y, -v); sumar(c, g); },
    listo(base) {
      const g = new T.Group(); const m = crearMasa(); g.add(new T.Mesh(m.geometry, m.material)); g.add(new T.Mesh(glaseado(), material(base)));
      for (const [c, l] of Object.entries(por)) g.add(new T.Mesh(mergeGeometries(l), material(c)));
      g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return g;
    }
  };
  return d;
}
const azar = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
function salpicado(n, s, evitar = () => false) { const r = azar(s), l = []; for (let k = 0; l.length < n && k < 900; k++) { const a = r() * TAU, q = .34 + r() * .56, p = [Math.cos(a) * q, Math.sin(a) * q]; if (!evitar(...p) && l.every(o => Math.hypot(o[0] - p[0], o[1] - p[1]) > .2)) l.push(p); } return l; }

const corona = moño => d => {
  for (let i = 0; i < 5; i++) { const a0 = 1.95 + i * 1.02; d.manga('ramita', t => { const a = a0 + t * .95, q = .64 + .035 * Math.sin(t * 9 + i); return [Math.cos(a) * q, Math.sin(a) * q]; }, .012, 24); }
  for (let i = 0; i < 26; i++) { const a = 1.98 + i * .194, q = .64, lado = i % 2 ? 1 : -1, u = Math.cos(a) * (q + lado * .065), v = Math.sin(a) * (q + lado * .065); d.puff('ramita', u, v, .055, .019, .02, a + lado * .75, .005); if (i % 3 === 1) d.bola('rojo', Math.cos(a) * (q - lado * .07), Math.sin(a) * (q - lado * .07), .02); }
  d.moño(moño, 0, .72, .85);
};
const pinoCopa = (w, h, n) => { const p = [[0, h]]; p.push([w * .5, h * .3], [w, 0]); for (let i = 1; i < n * 2; i++) p.push([w - w * i / n, i % 2 ? -.05 : .012]); p.push([-w, 0], [-w * .5, h * .3]); return p; };

const rayas = (c, n, r = .02, ang = .35) => d => { for (let i = 0; i < n; i++) { const k = -.92 + i * 1.84 / (n - 1); d.manga(c, t => [k + (t - .5) * ang + .03 * Math.sin(t * 9 + i), .97 - t * 1.94], r); } };
const granas = (cs, n, s) => d => salpicado(n, s).forEach(([u, v], i) => d.grana(cs[i % cs.length], u, v, i * 2.4));
const telarana = c => d => {
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2; d.linea(c, [Math.cos(a) * .26, Math.sin(a) * .26], [Math.cos(a) * .97, Math.sin(a) * .97], .017); }
  for (const q of [.42, .62, .82]) d.manga(c, t => { const a = t * TAU + .2, k = q - .055 * Math.abs(Math.sin(4.5 * t * TAU)); return [Math.cos(a) * k, Math.sin(a) * k]; }, .015, 130);
};
const cosida = (c, v0) => d => d.manga(c, t => [-.55 + t * 1.1, v0 + (Math.round(t * 10) % 2 ? .1 : -.1)], .022, 60);
const arco = (n, a0, a1, q) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (n - 1); return [Math.cos(a) * q, Math.sin(a) * q]; });

// Los que no son de Navidad salen de las fotos de @dulceruby.md. Las saladas son de muestra: faltan los gustos de verdad.
export const DONAS = [
  { id: 'corona', nombre: 'Corona', texto: 'Una ramita de muérdago dibujada a mano, hoja por hoja, con su moño rojo.', base: 'crema', fondo: '#7d1524', deco: corona('rojo') },
  { id: 'noel', nombre: 'Papá Noel', texto: 'El traje colorado, el cinturón negro y la hebilla dorada. Falta la panza.', base: 'rojo', fondo: '#d9b98f', claro: true, deco: d => {
    for (let k = -3; k <= 3; k++) d.linea('negro', [-.97, -.3 + k * .025], [.97, -.3 + k * .025], .026);
    const q = (u0, v0, u1, v1) => d.linea('oro', [u0, v0], [u1, v1], .032); q(-.13, -.19, .13, -.19); q(-.13, -.41, .13, -.41); q(-.13, -.19, -.13, -.41); q(.13, -.19, .13, -.41);
    d.puff('negro', .02, .5, .055, .055, .03, 0, .01); d.puff('negro', .02, .76, .055, .055, .03, 0, .02); } },
  { id: 'noche', nombre: 'Noche nevada', texto: 'Verde bien oscuro con copitos blancos y un muérdago al pie.', base: 'verde', fondo: '#b8c9cf', claro: true, deco: d => { d.muerdago(.05, -.62, .8); d.perlas('blanco', salpicado(15, 71, (u, v) => v < -.15 && Math.abs(u) < .45), .026); } },
  { id: 'jojo', nombre: 'Ho ho ho', texto: 'Se ríe sola. Mitad a rayas, mitad escrita con manga.', base: 'rojo', fondo: '#1d4a34', deco: d => {
    for (let i = 0; i < 6; i++) d.linea('blanco', [-.8 + i * .125, .95 - i * .02], [-.72 + i * .125, -.95], .02 + .006 * (i % 2));
    for (const [u, v] of [[.4, .52], [.56, .06], [.42, -.42]]) { const s = .1; d.linea('blanco', [u - .13, v + s], [u - .13, v - s], .024); d.linea('blanco', [u - .02, v + s], [u - .02, v - s], .024); d.linea('blanco', [u - .13, v], [u - .02, v], .022); d.manga('blanco', t => [u + .13 + Math.cos(t * TAU) * .062, v + Math.sin(t * TAU) * s], .024, 26); }
    d.muerdago(-.42, .5, .72, .2); } },
  { id: 'pino', nombre: 'Pinito', texto: 'Un árbol de Navidad entero, con estrella, arriba de una dona nevada.', base: 'crema', fondo: '#24543a', deco: d => {
    d.perlas('blanco', salpicado(14, 23, (u, v) => u > .12 && Math.abs(v) < .75), .024);
    d.pieza('tronco', [[-.04, 0], [.04, 0], [.04, .16], [-.04, .16]], .5, -.6);
    [[.29, .3, -.44, 0], [.25, .3, -.24, .035], [.2, .28, -.05, .07], [.14, .28, .13, .1]].forEach(([w, h, v, y]) => d.pieza('hoja', pinoCopa(w, h, 6), .5, v, { h: .05, y })); d.puff('oro', .5, .43, .045, .045, .045, 0, .12); } },
  { id: 'bota', nombre: 'Botita', texto: 'Baño oscuro, hilos blancos y la bota lista para colgar.', base: 'choco', fondo: '#dcae9f', claro: true, deco: d => {
    for (const k of [-.05, .05]) { d.linea('blanco', [-.5 + k, .9], [-.42 + k, -.95], .018); d.linea('blanco', [-.95, .5 + k], [.95, .62 + k], .018); }
    for (const p of [[-.47, .56], [-.42, .6], [-.45, .51]]) d.bola('oro', ...p, .03);
    d.pieza('rojo', [[.02, .28], [.02, .04], [-.16, -.04], [-.2, -.16], [-.12, -.24], [.12, -.22], [.25, -.2], [.27, -.06], [.25, .28]], .42, -.08, { h: .075, curva: true });
    d.pieza('blanco', [[-.03, .22], [.29, .22], [.31, .38], [-.05, .38]], .42, -.08, { h: .1, y: .01 }); d.puff('blanco', .25, -.23, .09, .1, .1); d.puff('blanco', .66, -.24, .07, .09, .1); } },
  { id: 'jengibre', nombre: 'Jengibre', texto: 'Un muñequito de jengibre acostado sobre rayas rojas.', base: 'crema', fondo: '#8f2b38', deco: d => {
    for (let i = 0; i < 8; i++) { const v = .84 - i * .235; d.manga('rojo', t => [-.95 + t * 1.9, v + .05 * Math.sin(t * 7 + i * 1.7)], .02); }
    d.puff('galleta', 0, .33, .16, .16, .07, 0, .04); d.puff('galleta', 0, -.02, .16, .25, .08, 0, .03);
    for (const s of [-1, 1]) { d.puff('galleta', s * .21, .1, .17, .075, .065, s * .35, .04); d.puff('galleta', s * .15, -.31, .09, .18, .065, s * -.45 * -1, .04); d.bola('negro', s * .055, .36, .016, B + .125); }
    for (const v of [.08, -.02, -.12]) d.bola('negro', 0, v, .02, B + .125); d.puff('negro', 0, .28, .05, .01, .012, 0, .1); } },
  { id: 'regalo', nombre: 'Regalo', texto: 'Papel escocés dibujado línea por línea, con el moño en su lugar.', base: 'verde', fondo: '#c98a86', claro: true, deco: d => {
    for (const k of [-.62, -.52, .5, .6]) { d.linea('rojo', [k, .9], [k, -.9], .017); d.linea('rojo', [-.95, k - .04], [.95, k - .04], .017); } d.moño('rojo', 0, .6, 1); } },
  { id: 'muerdago', nombre: 'Muérdago', texto: 'Dos hojas, cinco frutitos y perlitas blancas. Pedí un beso.', base: 'crema', fondo: '#5b2c20', deco: d => { d.muerdago(0, -.68, 1.05); d.perlas('blanco', salpicado(15, 37, (u, v) => v < -.1 && Math.abs(u) < .55), .024); } },
  { id: 'gala', nombre: 'De gala', texto: 'Verde noche, perlas doradas y moño. Para la mesa del 24.', base: 'verde', fondo: '#b3423f', deco: d => { d.moño('rojo', 0, .62, 1.05); d.perlas('oro', salpicado(16, 91, (u, v) => v > .3 && Math.abs(u) < .4), .025); } },
  { tema: 'halloween', id: 'telarana', nombre: 'Telaraña', texto: 'Tejida a mano con manga, hilo por hilo. La araña se fue a dormir.', base: 'blanco', fondo: '#4a2a63', deco: telarana('negro') },
  { tema: 'halloween', id: 'ciclope', nombre: 'Cíclope', texto: 'Un solo ojo, y te está mirando a vos.', base: '#4a3a9e', fondo: '#d9772b', claro: true, deco: d => { d.ojo(.02, .6, .2); for (const [u, v, r] of [[-.45, .4, .07], [.5, .3, .06], [-.6, -.1, .05], [.55, -.3, .07], [-.35, -.55, .06]]) d.puff('#3aa648', u, v, r, r, r); d.manga('negro', t => [-.4 + t * .8, -.62 - .12 * Math.sin(t * Math.PI)], .024); } },
  { tema: 'halloween', id: 'cosido', nombre: 'Monstruito', texto: 'Boca cosida y un ojo de cada lado. Igual es bueno.', base: '#2a9fd8', fondo: '#26213a', deco: d => { cosida('negro', -.58)(d); d.ojo(.55, .32, .15); d.ojo(-.5, .42, .11); } },
  { tema: 'halloween', id: 'zombi', nombre: 'Zombi', texto: 'Verde de verdad, con los ojos salidos.', base: '#238b38', fondo: '#c9b8d8', claro: true, deco: d => { d.ojo(-.27, .6, .15); d.ojo(.27, .6, .15); d.manga('negro', t => [-.62 + t * 1.24, -.5 + .06 * Math.sin(t * 25)], .022); for (const u of [-.3, 0, .3]) d.linea('negro', [u, -.4], [u, -.62], .016); } },
  { tema: 'halloween', id: 'calabaza', nombre: 'Calabaza', texto: 'Naranja bien fuerte, llena de granas negras.', base: '#e4551b', fondo: '#1f3a33', deco: granas(['negro'], 26, 55) },
  { tema: 'halloween', id: 'viuda', nombre: 'Viuda negra', texto: 'La telaraña al revés: chocolate oscuro con hilo blanco.', base: 'negro', fondo: '#b8452a', deco: telarana('blanco') },
  { tema: 'halloween', id: 'babosa', nombre: 'Babosa', texto: 'Rosa chillón que chorrea por los costados.', base: 'chicle', fondo: '#203a5c', deco: d => { for (const q of [.4, .58, .77]) d.manga('#f562b0', t => { const a = t * TAU, k = q + .05 * Math.sin(a * 9); return [Math.cos(a) * k, Math.sin(a) * k]; }, .034, 120); } },
  { tema: 'halloween', id: 'momia', nombre: 'Momia', texto: 'Vendada en baño blanco. Espía entre las vendas.', base: 'blanco', fondo: '#5a1f35', deco: d => { for (let i = 0; i < 9; i++) { const v = .85 - i * .21; if (Math.abs(v - .6) > .12) d.linea('#efe2cb', [-.97, v + .06 * (i % 2 ? 1 : -1)], [.97, v - .06 * (i % 2 ? 1 : -1)], .042); } d.ojo(-.2, .62, .12); d.ojo(.2, .62, .12); } },
  { tema: 'egresados', id: 'birrete', nombre: 'Birrete', texto: 'El birrete de azúcar con su borla dorada. Para el que por fin rindió la última.', base: 'crema', fondo: '#22304f', deco: d => { d.puff('negro', 0, .12, .37, .34, .2, 0, -.02); d.placa('negro', 0, .14, .92, B + .29, .62, -.12); d.puff('oro', 0, .14, .05, .05, .04, 0, .25); d.hilo('oro', [[0, B + .34, .14], [.22, B + .36, .1], [.42, B + .3, -.02], [.5, B + .12, -.14], [.51, B - .02, -.2]], .022); d.hilo('oro', [[.51, B - .02, -.2], [.52, B - .16, -.25]], .05); } },
  { tema: 'egresados', id: 'diploma', nombre: 'Diploma', texto: 'Enrollado y con moño, sobre chocolate. El de verdad tarda más.', base: 'choco', fondo: '#c9a24d', claro: true, deco: d => { d.hilo('blanco', [[-.56, B + .12, -.12], [0, B + .13, 0], [.56, B + .12, .12]], .125); d.hilo('rojo', [[-.09, B + .13, -.02], [0, B + .13, 0], [.09, B + .13, .02]], .145); d.perlas('oro', arco(9, .6, 2.55, .72)); } },
  { tema: 'egresados', id: 'brindis', nombre: 'Brindis', texto: 'Hilos negros y perlas doradas, para la mesa de la recibida.', base: 'crema', fondo: '#5a1a2a', deco: d => { rayas('negro', 6, .017)(d); d.perlas('oro', salpicado(15, 47), .028); } },
  { tema: 'comunion', id: 'cruz', nombre: 'Cruz', texto: 'Baño blanco, la cruz en amarillo suave y un camino de perlitas.', base: 'blanco', fondo: '#b9cfdc', claro: true, deco: d => { d.pieza('pastel', [[-.035, -.24], [.035, -.24], [.035, .06], [.13, .06], [.13, .13], [.035, .13], [.035, .24], [-.035, .24], [-.035, .13], [-.13, .13], [-.13, .06], [-.035, .06]], -.62, 0, { h: .03 }); d.perlas('pastel', arco(14, -1.1, 2.2, .72), .03); } },
  { tema: 'comunion', id: 'rosario', nombre: 'Rosario', texto: 'Amarillo pastel con dos vueltas de perlas, como un rosario.', base: 'limon', fondo: '#8fa9c4', claro: true, deco: d => { d.perlas('#fff3b8', arco(13, 0, TAU * 12 / 13, .4), .026); d.perlas('pastel', arco(24, 0, TAU * 23 / 24, .78), .03); } },
  { tema: 'comunion', id: 'sol', nombre: 'Domingo', texto: 'Hilos de baño amarillo y perlas blancas. Un domingo de sol.', base: 'limon', fondo: '#e9e2d2', claro: true, deco: d => { rayas('pastel', 9, .026)(d); d.perlas('blanco', salpicado(17, 29), .032); } },
  { tema: 'clasicas', id: 'hilos', nombre: 'Hilos de choco', texto: 'Baño blanco con hilos de chocolate. La que nunca falla.', base: 'crema', fondo: '#7a4030', deco: rayas('choco', 8) },
  { tema: 'clasicas', id: 'choco', nombre: 'Doble choco', texto: 'Chocolate y más, con hilos blancos por encima.', base: 'choco', fondo: '#e3b59a', claro: true, deco: rayas('blanco', 9, .016) },
  { tema: 'clasicas', id: 'granas', nombre: 'Granas', texto: 'Chocolate con granas de colores. Pedida por chicos de todas las edades.', base: 'choco', fondo: '#d8577f', deco: granas(['blanco', '#ef4f7f', '#36a8e0', '#f4c430', '#ef7d22'], 30, 17) },
  { tema: 'clasicas', id: 'confites', nombre: 'Confites', texto: 'Baño blanco y confites grandotes, de los de siempre.', base: 'crema', fondo: '#2f7f8f', deco: d => salpicado(12, 83).forEach(([u, v], i) => d.puff(['#e23a2e', '#2f7fd6', '#2fa14a', '#f4c430', '#ef7d22'][i % 5], u, v, .085, .085, .05, 0, .01)) },
  { tema: 'clasicas', id: 'frutilla', nombre: 'Rosa a rayas', texto: 'Rosa con hilos de chocolate, la reina de los cumples.', base: 'rosa', fondo: '#f0d3cf', claro: true, deco: rayas('choco', 8) },
  { tema: 'clasicas', id: 'fiesta', nombre: 'Rosa fiesta', texto: 'Rosa con granas. Desaparece primero de la mesa.', base: 'rosa', fondo: '#5b3f86', deco: granas(['blanco', '#36a8e0', '#f4c430', '#7a3fb0'], 28, 61) },
  { tema: 'saladas', id: 'hierbas', nombre: 'Queso y hierbas', texto: 'Queso crema con verdeo picado. Para la picada.', base: '#f5ecd3', fondo: '#4d6b3a', deco: granas(['#3f7d33', '#6aa345'], 34, 11) },
  { tema: 'saladas', id: 'sesamo', nombre: 'Cheddar y sésamo', texto: 'Cheddar bien dorado con sésamo tostado.', base: '#e39a2d', fondo: '#6a3a26', deco: d => salpicado(34, 77).forEach(([u, v], i) => d.puff('crema', u, v, .042, .024, .018, i * 1.7)) },
  { tema: 'saladas', id: 'jamon', nombre: 'Jamón y queso', texto: 'El clásico de siempre, ahora con agujero.', base: '#f4dfa4', fondo: '#a8474a', deco: d => salpicado(20, 39).forEach(([u, v], i) => d.pieza(i % 3 ? '#e58d92' : '#fbf1cf', [[-.055, -.05], [.055, -.05], [.055, .05], [-.055, .05]], u, v, { rot: i, h: .03 })) }
];
DONAS.forEach(d => d.tema ??= 'navidad');
export function crearDona(def) { const d = taller(); def.deco(d); return d.listo(def.base); }
