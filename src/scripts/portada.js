// La caja de la portada: tocás el moño, se desata, se abre y las donas saltan. Cambiás de papel y cambia todo.
import * as T from 'three';
import { DONAS, crearDona } from './vidriera/dona.js';
import { FORMATOS } from './vidriera/envases.js';
import { escenario, encuadre, adornoDe, quieto } from './vidriera/escenario.js';

const raiz = document.documentElement, lienzo = document.getElementById('portada'), boton = document.getElementById('tirar'), marco = lienzo.parentElement;
const { r, sc, cam } = escenario(lienzo), g = new T.Group(); sc.add(g);
let lentos = 16, env, donas = [], abierta = false, orden = 0, d = 20, base = 0, giro = 0, giroT = 0, pide = 0, antes = 0, anims = [], cerca = true, tope = 2;
const anim = (ms, fn, fin) => { anims.push({ t: 0, ms: quieto ? 1 : ms, fn, fin }); mover(); };
function meta() { const b = marco.getBoundingClientRect(); return encuadre(abierta ? env.puntos : env.cerrada, env.rx, b.width * .94, b.height * .9, b.height, cam.fov); }
function armar() {
  const tema = raiz.dataset.tema, de = DONAS.filter(x => x.tema === tema); orden++; anims = []; abierta = false; g.clear();
  env = FORMATOS.visor3.crear(adornoDe(tema)); g.add(env.g); env.tapa(0); env.cinta(0);
  donas = [0, 1, 2].map(k => { const o = crearDona(de[k % de.length]); env.coloca(o, k); env.g.add(o); return o; });
  boton.textContent = 'Tirá del moño'; ({ d, base } = meta()); const b0 = base; anim(650, x => { base = b0 + 2.4 * (1 - x) ** 3; });
}
function abrir() {
  if (abierta) return; abierta = true; const mia = ++orden, si = fn => x => mia === orden && fn(x); boton.textContent = 'Armá la tuya';
  anim(1700, si(x => env.cinta(x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2)), () => mia === orden && anim(850, si(x => env.tapa(1 + 1.4 * (x - 1) ** 3 + .4 * (x - 1) ** 2)), () => {
    donas.forEach((o, k) => { const ry = o.rotation.y; anim(950 + k * 160, si(x => { const p = Math.max(0, (x * (950 + k * 160) - k * 160) / 950); o.position.y = Math.sin(Math.PI * p) * 1.5; o.rotation.set(Math.sin(Math.PI * p) * .5, ry + (1 - (1 - p) ** 3) * Math.PI * 2, 0); })); });
  }));
}
function cuadro(t) {
  pide = 0; const dt = Math.min(100, t - antes || 16); antes = t; for (const a of anims) { a.t += dt; a.fn(Math.min(1, a.t / a.ms)); } const fin = anims.filter(a => a.t >= a.ms); anims = anims.filter(a => a.t < a.ms); fin.forEach(a => a.fin?.());
  if (dt < 100) { lentos = lentos * .95 + dt * .05; if (lentos > 25 && r.getPixelRatio() > 1) { tope = Math.max(1, r.getPixelRatio() - .25); lentos = 16; medir(); } }   // teléfono lento: baja la nitidez, no la fluidez
  const m = meta(), k = quieto ? 1 : 1 - Math.exp(-dt / 220), falta = Math.abs(m.d - d) + Math.abs(giroT - giro); d += (m.d - d) * k; if (!anims.length || abierta) base += (m.base - base) * k; giro += (giroT - giro) * k;
  g.position.y = base; g.rotation.set(env.rx, 0, giro); cam.position.set(0, 0, d); r.render(sc, cam); if (anims.length || falta > .003) mover();
}
function mover() { if (!pide && cerca && !document.hidden) pide = requestAnimationFrame(cuadro); }
function medir() { const b = marco.getBoundingClientRect(); r.setPixelRatio(Math.min(devicePixelRatio, tope)); r.setSize(b.width, b.height, false); cam.aspect = b.width / b.height; cam.updateProjectionMatrix(); mover(); }

armar(); medir(); new ResizeObserver(medir).observe(marco); addEventListener('logo-listo', mover); document.addEventListener('visibilitychange', mover);
new IntersectionObserver(([e]) => { cerca = e.isIntersecting; mover(); }).observe(marco);
lienzo.onpointermove = e => { const b = lienzo.getBoundingClientRect(); giroT = ((e.clientX - b.x) / b.width - .5) * -.09; mover(); };
lienzo.onclick = abrir; boton.onclick = () => abierta ? location.href = `/vidriera/#${raiz.dataset.tema}/visor3` : abrir();
addEventListener('cambia-tema', armar); marco.classList.add('lista');
