// La cinta de satén con su moño y la etiqueta. pon(0) = atada, pon(1) = suelta y fuera de la vista.
import * as T from 'three';

const N = 34, V3 = (x, y, z) => new T.Vector3(x, y, z), lim = x => Math.max(0, Math.min(1, x)), suave = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); };

function tira(mat) {   // banda de 3 puntos de ancho, apenas abombada
  const g = new T.BufferGeometry(), pos = new Float32Array((N + 1) * 9), idx = [];
  for (let i = 0; i < N; i++) for (const c of [0, 1]) { const a = i * 3 + c; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  return { m, traza(centro, lado, ancho) {
    for (let i = 0; i <= N; i++) { const t = i / N, p = centro(t), s = lado(t), a = ancho(t) / 2, q = centro(Math.min(1, t + .01)).sub(centro(Math.max(0, t - .01))), n = s.clone().cross(q).normalize().multiplyScalar(a * .16);
      pos.set([p.x - s.x * a, p.y - s.y * a, p.z - s.z * a, p.x + n.x, p.y + n.y, p.z + n.z, p.x + s.x * a, p.y + s.y * a, p.z + s.z * a], i * 9); }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  } };
}

let gato;
function dibujoEtiqueta({ etiqueta, telefono, gorro, cinta }) {
  const c = document.createElement('canvas'), t = new T.CanvasTexture(c); c.width = 440; c.height = 640; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  const pintar = () => {
    const x = c.getContext('2d'), w = 440, h = 640; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#e9c39c'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { x.fillStyle = i % 2 ? '#fff2' : '#8a4f2a14'; x.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 7, 1.5); }
    x.strokeStyle = '#6b3a22'; x.lineWidth = 7; x.beginPath(); for (const [a, b] of [[122, 22], [318, 22], [418, 130], [418, 618], [22, 618], [22, 130]]) x.lineTo(a, b); x.closePath(); x.stroke();
    x.fillStyle = '#4e2415'; x.textAlign = 'center'; const letra = (s, y, tam, f = "'Sansita Swashed Variable'") => { x.font = `700 ${tam}px ${f},cursive`; while (x.measureText(s).width > 370) x.font = `700 ${--tam}px ${f},cursive`; x.fillText(s, w / 2, y); };
    etiqueta.forEach((s, i) => letra(s, 122 + i * 62, 60));
    if (gato?.complete && gato.naturalWidth) { x.save(); x.beginPath(); x.ellipse(220, 392, 142, 122, 0, 0, 7); x.clip(); x.globalCompositeOperation = 'multiply'; x.drawImage(gato, 165, 185, 250, 236, 85, 268, 270, 255); x.restore();
      if (gorro) { x.translate(214, 292); x.rotate(-.1); x.fillStyle = cinta; x.beginPath(); x.moveTo(-58, 0); x.quadraticCurveTo(-30, -62, 34, -58); x.quadraticCurveTo(86, -46, 82, -4); x.quadraticCurveTo(62, -34, 48, 0); x.fill(); x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(-66, -10, 122, 24, 12); x.fill(); x.beginPath(); x.arc(82, 2, 14, 0, 7); x.fill(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#4e2415'; } }
    letra('Dulce Ruby', 566, 58); letra(telefono, 602, 30, 'Quicksand Variable'); t.needsUpdate = true; dispatchEvent(new Event('logo-listo'));
  };
  if (!gato) { gato = new Image(); gato.src = '/logo.webp'; } gato.complete ? 0 : gato.addEventListener('load', pintar); pintar(); document.fonts?.load("700 40px 'Sansita Swashed Variable'").then(pintar); return t;
}
const texturas = {};
function etiquetaMalla(o) {
  const s = new T.Shape(); s.moveTo(-.28, 0); for (const p of [[.28, 0], [.58, -.32], [.58, -1.74], [-.58, -1.74], [-.58, -.32]]) s.lineTo(...p); s.closePath(); const ojo = new T.Path(); ojo.absarc(0, -.16, .065, 0, 7); s.holes.push(ojo);
  const g = new T.ExtrudeGeometry(s, { depth: .025, bevelEnabled: false }), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 1.16 + .5, 1 + p.getY(i) / 1.74);
  const map = texturas[o.id] ??= dibujoEtiqueta(o), m = new T.Mesh(g, [new T.MeshStandardMaterial({ map, roughness: .85, transparent: true }), new T.MeshStandardMaterial({ color: '#c99a6d', roughness: .9, transparent: true })]); return m;
}

/** a, b: media caja en x y en z; y0/yt: piso y tapa; k: tamaño del moño */
export function atadura({ a, b, y0, yt, k = 1, adorno }) {
  const g = new T.Group(), mat = new T.MeshPhysicalMaterial({ color: adorno.cinta, roughness: .42, sheen: .5, sheenRoughness: .4, sheenColor: adorno.cinta, clearcoat: .12, clearcoatRoughness: .45, envMapIntensity: .7, side: T.DoubleSide, transparent: true });
  const ancho = .3 * k, alto = yt - y0, sobre = (x, z) => { const f = Math.max(Math.abs(x) - a, Math.abs(z) - b, 0); return yt + .03 - (alto) * suave(0, .7, f); };
  const camino = l0 => l => { let r = [0, 0]; for (const e of [-.05, 0, .05]) { const m = Math.max(0, l + e), q = m < l0 ? [m, yt + .025] : m < l0 + alto ? [l0 + .03, yt - (m - l0)] : [l0 + .03 + m - l0 - alto, y0 + .02]; r[0] += q[0] / 3; r[1] += q[1] / 3; } return r; };
  const brazos = [[1, 0, a], [-1, 0, a], [0, 1, b], [0, -1, b]].map(([x, z, l]) => ({ x, z, l, ruta: camino(l), t: tira(mat) }));
  const lazos = [-1, 1].map(s => ({ s, d: V3(s * .95, 0, -.3).normalize(), t: tira(mat) })), colas = [-1, 1].map(s => ({ s, e: V3(s * .62, 0, .78), t: tira(mat) }));
  const nudo = new T.Mesh(new T.SphereGeometry(1, 20, 14), mat); nudo.castShadow = true;
  const et = etiquetaMalla(adorno); g.add(...[...brazos, ...lazos, ...colas].map(q => q.t.m), nudo, et);
  const K = V3(0, yt + .1 * k, 0), arriba = V3(0, 1, 0);
  function pon(u) {
    g.visible = u < .999; if (!g.visible) return;
    const lazo = 1 - suave(0, .42, u), afloja = suave(.3, .52, u), S = suave(.46, 1, u), op = 1 - suave(.86, 1, u); mat.opacity = op; et.material.forEach(m => m.opacity = op); g.traverse(o => { if (o.isMesh && o !== et) o.castShadow = op > .7; });
    for (const q of brazos) { const sal = S * (q.l * 1.15 + alto), onda = S * .32, lat = V3(-q.z, 0, q.x); q.t.traza(t => { const l = t * (q.l + alto) + sal, [h, y] = q.ruta(l), w = onda * Math.sin(l * 2.1 + q.x + q.z * 2); return V3(q.x * h, y + (l < q.l ? afloja * .07 * Math.sin(l * 4) ** 2 : 0), q.z * h).addScaledVector(lat, w); }, () => lat, () => ancho); }
    for (const q of lazos) { const L = 1.12 * k * lazo + .001, H = .8 * k * lazo + .001, lat = arriba.clone().cross(q.d).applyAxisAngle(q.d, q.s * -.62), up = arriba.clone().applyAxisAngle(q.d, q.s * -.62); q.t.m.visible = lazo > .01;
      q.t.traza(t => { const h = t * Math.PI * 2; return K.clone().addScaledVector(q.d, L * (1 - Math.cos(h)) / 2).addScaledVector(up, H * .5 * Math.sin(h / 2) * (1 - .95 * Math.sin(h))); }, () => lat, t => ancho * (.35 + .75 * Math.sin(Math.PI * t) ** .6) * Math.min(1, lazo * 4)); }
    for (const q of colas) { const largo = 1.05 * k + (1 - lazo) * 1.5 * k, tira_ = Math.sin(Math.PI * lim(u / .5)) * .75 * k, sal = S * (Math.max(a, b) * .9 + 1.6), lat = V3(q.e.z, 0, -q.e.x);
      q.t.traza(t => { const l = t * largo + sal, x = q.e.x * l, z = q.e.z * l, r = Math.sin(t * 5 + q.s) * .1 * k; return V3(x, sobre(x, z) + .07 * k * (1 - t) * (1 - S) + .06 * k * Math.sin(t * 7) ** 2 + tira_ * t * t, z).addScaledVector(lat, r); }, t => lat.clone().addScaledVector(q.e, t > .97 ? .7 : 0), t => ancho * (.45 + .55 * lim(t * 5))); }
    nudo.position.copy(K).y -= afloja * .08 * k; nudo.scale.set(.17, .13, .15).multiplyScalar(k * (1 - afloja * .999));
    const sal = S * (b + 2.4), gx = .22 * k; et.scale.setScalar(k); et.rotation.set(-Math.PI / 2 + .05, 0, .42); et.position.set(gx + sal * .3, 0, .12 * k + sal); et.position.y = sobre(0, .9 * k + sal) + .11 * k * (1 - S) + .02;
  }
  pon(0); return { g, pon };
}
