// Envases en 3D: las cajas con cinta y la brocheta en su bolsita, con una mano que la sostiene.
import * as T from 'three';
import { atadura } from './cinta.js';

const PASO = 2.12;
const mat = (color, extra) => new T.MeshStandardMaterial({ color, roughness: .92, ...extra });
const blanca = mat('#fbf8f3', { roughness: .62, emissive: '#fff3e4', emissiveIntensity: .16 }), dentro = mat('#efe6d8'), madera = mat('#d9b27a', { roughness: .7 });
const film = [new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .07, side: T.DoubleSide, depthWrite: false }),
  new T.MeshStandardMaterial({ color: '#000', roughness: .12, metalness: .55, envMapIntensity: 2.4, transparent: true, /* suma solo el brillo, sin tapar el fondo de la página */ blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, side: T.DoubleSide, depthWrite: false })];
const transparente = g => { const k = new T.Group(); for (const m of film) k.add(new T.Mesh(g, m)); return k; };
const barra = (g, a, b, c, x, y, z, m, rx = 0, rz = 0) => { const o = new T.Mesh(new T.BoxGeometry(a, b, c), m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };

let logo;
function sticker(tam) {   // el corazón con el logo, como el que pega Ruby
  logo ??= new T.TextureLoader().load('/logo.webp', () => dispatchEvent(new Event('logo-listo'))); logo.colorSpace = T.SRGBColorSpace; logo.anisotropy = 4;
  const g = new T.Group(), l = new T.Mesh(new T.PlaneGeometry(1.08, 1), new T.MeshStandardMaterial({ map: logo, transparent: true, roughness: .5 })); l.receiveShadow = true; g.add(l); g.scale.setScalar(tam); return g;
}

const ABIERTA = -1.86;
/* Las cajas de Ruby: cartulina blanca, tapa con visor (2, 3 y 6) o lisa con el corazón pegado (15), cinta y etiqueta */
function caja(n, col, adorno) {
  const g = new T.Group(), fil = n / col, w = col * PASO + .34, h = fil * PASO + .34, alt = 1.18, y0 = -.45, yt = y0 + alt + .07, k = n > 6 ? 1.75 : n > 3 ? 1.3 : 1;
  barra(g, w, .06, h, 0, y0, 0, dentro);
  for (const s of [-1, 1]) { barra(g, .07, alt, h, s * w / 2, y0 + alt / 2, 0, blanca); barra(g, w + .07, alt, .07, 0, y0 + alt / 2, s * h / 2, blanca); }
  const tapa = new T.Group(); tapa.position.set(0, y0 + alt + .035, -h / 2); g.add(tapa);
  const s = new T.Shape(); s.moveTo(-w / 2 - .035, 0); s.lineTo(w / 2 + .035, 0); s.lineTo(w / 2 + .035, -h - .06); s.lineTo(-w / 2 - .035, -h - .06); s.closePath();
  if (n < 15) {
    const m = n > 3 ? .62 : .42, a = w / 2 - m, b = -m, c = -h + m, r = .24, v = new T.Path(); v.moveTo(-a + r, b); v.lineTo(a - r, b); v.quadraticCurveTo(a, b, a, b - r); v.lineTo(a, c + r); v.quadraticCurveTo(a, c, a - r, c); v.lineTo(-a + r, c); v.quadraticCurveTo(-a, c, -a, c + r); v.lineTo(-a, b - r); v.quadraticCurveTo(-a, b, -a + r, b); s.holes.push(v);
    const visor = transparente(new T.PlaneGeometry(a * 2 + .1, b - c + .1)); visor.rotation.x = -Math.PI / 2; visor.position.set(0, -.012, h / 2); tapa.add(visor);
  } else { const st = sticker(1.5); st.rotation.x = -Math.PI / 2; st.position.set(w / 2 - 1.15, .05, 1.15); tapa.add(st); }
  const hoja = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .035, bevelEnabled: false }), blanca); hoja.rotation.x = -Math.PI / 2; hoja.castShadow = hoja.receiveShadow = true; tapa.add(hoja);
  barra(tapa, w * .97, alt * .72, .04, 0, -alt * .36, h + .05, blanca);   // solapa que traba adelante
  const piso = new T.Mesh(new T.PlaneGeometry(w * 3, h * 4), new T.ShadowMaterial({ opacity: .3, color: '#1a0d08' })); piso.rotation.x = -Math.PI / 2; piso.position.y = y0 - .03; piso.receiveShadow = true; g.add(piso);
  const cinta = atadura({ a: w / 2 + .05, b: h / 2 + .08, y0, yt, k, adorno }); g.add(cinta.g);
  const x = w / 2 + .1, z = h / 2 + .1, tapaH = Math.min(h, 4), punta = [Math.cos(ABIERTA) * tapaH, -Math.sin(ABIERTA) * tapaH];
  return { g, rx: n > 6 ? 1.05 : .92, caja: true, cinta: cinta.pon, tapa(t) { tapa.rotation.x = ABIERTA * t; },
    cerrada: [-x, x].flatMap(a => [-z, z].flatMap(c => [[a, y0, c], [a, yt + .5 * k, c]])),
    puntos: [-x, x].flatMap(a => [[a, y0, z], [a, y0 + alt, z], [a, y0, -z], [a, y0 + alt + punta[1], -h / 2 + punta[0]]]),
    coloca(o, q) { o.position.set((q % col - (col - 1) / 2) * PASO, 0, (Math.floor(q / col) - (fil - 1) / 2) * PASO); o.rotation.set(0, Math.sin(q * 7.3 + 1) * .16, 0); } };
}

/* La mano: Human Base Meshes de Blender Studio (CC0), posada en Blender con el puño cerrado, como quien agarra un helado. Medidas y uñas salen del mismo script. */
const MANO = {v:5542,t:11080,lo:[-0.3155,-0.5225,-0.8381],hi:[1.4638,0.971,0.3741],unas:[{p:[0.3025,0.5217,-0.1156],n:[0.7813,-0.6202,0.0704],u:[-0.0301,-0.15,-0.9882]},{p:[0.2882,0.4673,-0.112],n:[0.9078,-0.4123,-0.0767],u:[-0.0967,-0.0278,-0.9949]},{p:[0.0189,0.4179,-0.1479],n:[0.9367,-0.2704,-0.2226],u:[-0.2353,-0.015,-0.9718]},{p:[0.0236,0.3088,-0.0273],n:[0.9868,0.0715,-0.1456],u:[-0.1383,-0.0978,-0.9855]},{p:[0.0146,0.7084,0.3621],n:[0.7065,0.025,0.7072],u:[-0.5349,0.6732,0.5106]}]};
let manoG;
async function cargarMano(g) {
  if (!manoG) {
    const b = await (await fetch('/vidriera/mano.bin')).arrayBuffer(), { v, t, lo, hi } = MANO, q = new Uint16Array(b, 0, v * 3), p = new Float32Array(v * 3);
    for (let i = 0; i < p.length; i++) p[i] = lo[i % 3] + q[i] / 65535 * (hi[i % 3] - lo[i % 3]);
    const col = new Uint8Array(b, v * 9 + t * 6, v * 3), c = new Float32Array(v * 3), k = new T.Color(); for (let i = 0; i < v * 3; i += 3) { k.setRGB(col[i] / 255, col[i + 1] / 255, col[i + 2] / 255, T.SRGBColorSpace); k.toArray(c, i); }
    manoG = new T.BufferGeometry(); manoG.setAttribute('position', new T.BufferAttribute(p, 3)); manoG.setAttribute('normal', new T.BufferAttribute(new Int8Array(b, v * 6 + t * 6, v * 3), 3, true)); manoG.setAttribute('color', new T.BufferAttribute(c, 3)); manoG.setIndex(new T.BufferAttribute(new Uint16Array(b, v * 6, t * 3), 1));
  }
  const piel = new T.Mesh(manoG, new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .55, sheen: .4, sheenColor: '#ff9d86', sheenRoughness: .5 })); g.add(piel);
  const esmalte = new T.MeshPhysicalMaterial({ color: '#c02a45', roughness: .22, clearcoat: 1 });
  MANO.unas.forEach(({ p, n, u }, i) => { const una = new T.Mesh(new T.SphereGeometry(1, 18, 12), esmalte), N = new T.Vector3(...n), U = new T.Vector3(...u).addScaledVector(N, -N.dot(new T.Vector3(...u))).normalize(), m = new T.Matrix4().makeBasis(U.clone().cross(N), U, N); una.quaternion.setFromRotationMatrix(m); una.scale.set(i === 4 ? .056 : i === 3 ? .036 : .046, i === 4 ? .068 : .056, .016); una.position.set(...p).addScaledVector(N, -.004); g.add(una); });
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); dispatchEvent(new Event('logo-listo'));
}

function brocheta(adorno) {
  const g = new T.Group(), cuello = -3.42;
  const palo = new T.Mesh(new T.CylinderGeometry(.065, .06, 10.6, 12), madera); palo.position.y = -2.2; palo.castShadow = true; g.add(palo);
  const perfil = [[.62, -4.05], [.34, -3.72], [.12, cuello], [.42, -3.16], [.84, -2.8], [1.13, -2.35], [1.17, -1], [1.17, 1], [1.18, 3], [1.2, 3.5]].map(p => new T.Vector2(...p));
  const b = new T.LatheGeometry(new T.SplineCurve(perfil).getPoints(60), 72), p = b.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .2 * Math.sin(a * 13 + y) * Math.exp(-((y - cuello) ** 2) / .35) + .012 * Math.sin(a * 5 + y * 2.3); p.setXYZ(i, x * k, y + (y > 3.2 ? .1 * Math.sin(a * 3) : 0), z * k * .56); }
  b.computeVertexNormals(); const bolsa = transparente(b); bolsa.renderOrder = 3; g.add(bolsa);
  const cinta = mat(adorno.cinta, { roughness: .4 }), tubo = (pts, r) => { const o = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q))), 70, r, 6), cinta); o.castShadow = true; g.add(o); };
  const nudo = new T.Mesh(new T.TorusGeometry(.15, .045, 8, 20), cinta); nudo.rotation.x = Math.PI / 2; nudo.position.y = cuello; g.add(nudo);
  for (const s of [-1, 1]) {
    tubo([[0, cuello, .16], [s * .32, cuello + .26, .3], [s * .62, cuello + .1, .3], [s * .34, cuello - .06, .26], [0, cuello, .18]], .032);
    tubo(Array.from({ length: 26 }, (_, i) => [s * (.12 + i * .045) + .11 * Math.cos(i * .9), cuello - .1 - i * .03 + .11 * Math.sin(i * .9), .26 + .05 * Math.sin(i)]), .024);
  }
  const st = sticker(.95); st.position.set(0, -2.66, .76); st.rotation.x = -.1; g.add(st);
  const m = new T.Group(); m.scale.setScalar(2.7); m.position.y = -6.4; g.add(m); g.userData.lista = cargarMano(m).catch(() => {});
  const manga = new T.Mesh(new T.LatheGeometry([[.24, .03], [.34, 0], [.365, .03], [.365, .16], [.35, .19], [.37, .25], [.4, .7], [.43, 2]].map(p => new T.Vector2(...p)), 40), mat(adorno.cinta, { roughness: .95, side: T.DoubleSide }));
  manga.position.set(1.0, -.037, -.506); manga.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(.697, -.665, -.267)); manga.castShadow = manga.receiveShadow = true; m.add(manga);
  return { g, rx: .06, giraSola: true, puntos: [[-1.35, 3.55, 0], [1.35, 3.55, 0], [-1.35, -6.9, 0], [1.35, -6.9, 0]],
    coloca(o, k) { o.position.set(0, (1 - k) * 2.04, 0); o.rotation.set(Math.PI / 2, 0, 0); } };
}

export const FORMATOS = {
  visor2: { nombre: 'Caja de 2', n: 2, crear: a => caja(2, 2, a) },
  visor3: { nombre: 'Caja de 3', n: 3, crear: a => caja(3, 3, a) },
  visor6: { nombre: 'Caja de 6', n: 6, crear: a => caja(6, 3, a) },
  caja15: { nombre: 'Caja de 15', n: 15, crear: (a, ancho) => caja(15, ancho ? 5 : 3, a) },
  brocheta: { nombre: 'Brocheta', n: 3, crear: a => brocheta(a) }
};
