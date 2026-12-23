// El armador: elegís la caja, se desata, tocás donas y van cayendo adentro. Tocás una de la caja y la ves de cerca o la cambiás.
import * as T from 'three';
import { temas } from '../../data/catalogo.ts';
import { DONAS, crearDona } from './dona.js';
import { FORMATOS } from './envases.js';
import { escenario, encuadre, adornoDe, quieto } from './escenario.js';
import { precio, pesos } from './precio.js';

const $ = id => document.getElementById(id), body = document.body;
let cajas = {}, auto = {}, formato = 'visor3', actual = 0, vista = 'caja', tema = 'navidad', escena, abierta = false, cambio = null, sumada = false;
try { const g = JSON.parse(localStorage.rubyCajas || '{}'); for (const k in FORMATOS) cajas[k] = (g[k] || []).filter(i => DONAS[i]).slice(0, FORMATOS[k].n); auto = g.auto || {}; } catch {}
for (const k in FORMATOS) cajas[k] ??= [];
const llena = () => FORMATOS[formato].n, delTema = () => DONAS.map((d, i) => i).filter(i => DONAS[i].tema === tema), una = () => formato === 'brocheta' ? 'brocheta' : 'caja';

/* ---------- pedido (anda igual aunque no haya 3D) ---------- */
function pintarPedido() {
  const caja = cajas[formato], n = caja.length, faltan = llena() - n, $$ = precio(formato, n ? caja.map(i => DONAS[i].tema) : [tema]);
  try { localStorage.rubyCajas = JSON.stringify({ ...cajas, auto }); } catch {}
  $('precio').textContent = $$ ? pesos($$) : 'A confirmar'; $('precio').classList.toggle('largo', !$$);
  $('ayuda').textContent = sumada ? 'Ya está en tu pedido, atada y con su etiqueta.' : faltan ? (n ? `${faltan === 1 ? 'Te falta 1 dona' : `Te faltan ${faltan} donas`}. Tocá las que quieras.` : 'Tocá las donas que quieras y van a la ' + una() + '.')
    : `Tocá una dona de la ${una()} para verla de cerca o cambiarla.${$$ ? '' : ' El precio te lo pasamos por WhatsApp.'}`;
  $('lista').innerHTML = DONAS.map((d, i) => [d, i, caja.filter(c => c === i).length]).filter(x => x[2]).map(([d, i, c]) =>
    `<li><span>${d.nombre}</span><button data-q="${i}" aria-label="Sacar una ${d.nombre}">−</button><b>${c}</b><button data-s="${i}" aria-label="Sumar una ${d.nombre}"${faltan ? '' : ' disabled'}>+</button></li>`).join('');
  $('detalle').hidden = !n || sumada; $('llenar').hidden = !faltan || sumada;
  [...$('formatos').children].forEach(b => { const es = b.dataset.f === formato; b.setAttribute('aria-pressed', es); if (es) $('formatos').scrollTo({ left: b.offsetLeft - 60 }); });
  $('tapa').hidden = formato === 'brocheta'; $('tapa').textContent = abierta ? 'Cerrala con moño' : 'Tirá del moño';
  $('pedir').hidden = !!faltan && !sumada; $('pedir').textContent = sumada ? 'Armá otra' : 'Sumala al pedido';
  escena?.llenar();
}
function mostrar(i, dir = 1) {
  actual = (i + DONAS.length) % DONAS.length; const d = DONAS[actual];
  body.classList.add('cambia');
  setTimeout(() => { $('nombre').textContent = d.nombre; $('texto').textContent = d.texto; body.classList.remove('cambia'); }, quieto ? 0 : 200);
  marcar(); escena?.poner(actual, dir);
}
const marcar = () => [...$('tira').children].forEach(b => { const es = vista === 'dona' && +b.dataset.i === actual; b.setAttribute('aria-current', es); if (es) $('tira').scrollTo({ left: b.offsetLeft - $('tira').clientWidth / 2 + 37, behavior: quieto ? 'auto' : 'smooth' }); });
function ver(v, entra) {
  vista = v; body.dataset.vista = v; const c = v === 'caja'; if (c) cambio = null;
  $('ficha').hidden = c; $('pedido').hidden = !c; $('sumar').textContent = cambio === null ? `Ponela en la ${una()}` : 'Dejá esta'; $('sacar').hidden = cambio === null;
  marcar(); escena?.vista(entra);
}
function deCerca(k) { cambio = k; const i = cajas[formato][k]; if (DONAS[i].tema !== tema) vestir(DONAS[i].tema); ver('dona'); mostrar(i); }
function sumarDona(i) {
  const caja = cajas[formato]; if (sumada) otra();
  if (caja.length >= llena()) { $('ayuda').classList.remove('avisa'); void $('ayuda').offsetWidth; $('ayuda').classList.add('avisa'); return; }
  caja.push(i); auto[formato] = 0; if (!abierta) abrir(true); pintarPedido();
}
function abrir(si) { abierta = si; pintarPedido(); return escena?.abrir(si); }
function otra() { sumada = false; cajas[formato] = []; pintarPedido(); }
$('volver').onclick = () => ver('caja');
$('sumar').onclick = () => { const caja = cajas[formato]; if (cambio !== null) { caja[cambio] = actual; auto[formato] = 0; } else if (caja.length < llena()) { caja.push(actual); auto[formato] = 0; } ver('caja'); pintarPedido(); };
$('sacar').onclick = () => { cajas[formato].splice(cambio, 1); auto[formato] = 0; ver('caja'); pintarPedido(); };
const llenar = () => { const caja = cajas[formato]; if (!caja.length) auto[formato] = 1; const de = delTema(); while (caja.length < llena()) caja.push(de[caja.length % de.length]); };
$('llenar').onclick = () => { llenar(); if (!abierta) abrir(true); pintarPedido(); };
$('lista').onclick = e => { const { q, s } = e.target.dataset, caja = cajas[formato]; if (q) caja.splice(caja.lastIndexOf(+q), 1); else if (s && caja.length < llena()) caja.push(+s); else return; auto[formato] = 0; pintarPedido(); };
$('tira').onclick = e => { const i = e.target.dataset.i; if (i === undefined) return; if (vista === 'caja') sumarDona(+i); else if (+i !== actual) mostrar(+i, +i > actual ? 1 : -1); };
$('formatos').innerHTML = Object.entries(FORMATOS).map(([k, f]) => `<button data-f="${k}">${f.nombre}</button>`).join('');
$('formatos').onclick = e => { const f = e.target.dataset.f; if (f && f !== formato) abrirFormato(f); };
$('tapa').onclick = () => abrir(!abierta);
$('pedir').onclick = async () => {
  if (sumada) { otra(); return abrir(true); }
  const caja = [...cajas[formato]], linea = { nombre: FORMATOS[formato].nombre, tema: temas.find(t => t.id === tema).nombre, precio: precio(formato, caja.map(i => DONAS[i].tema)), foto: DONAS[caja[0]].id, donas: [...new Set(caja)].map(i => [caja.filter(c => c === i).length, DONAS[i].nombre]) };
  sumada = true; const cierre = formato === 'brocheta' ? null : abrir(false); pintarPedido(); document.dispatchEvent(new CustomEvent('dr-armada', { detail: linea })); await cierre;
};
$('temas').innerHTML = temas.map(t => `<button data-t="${t.id}">${t.nombre}</button>`).join('');
$('temas').onclick = e => { const t = e.target.dataset.t; if (!t || t === tema) return; vestir(t); if (vista === 'dona') return mostrar(delTema()[0]); if (auto[formato]) { cajas[formato] = []; llenar(); } sumada = false; pintarPedido(); escena?.vista(true); };
function vestir(t) {
  tema = document.documentElement.dataset.tema = t;
  [...$('temas').children].forEach(b => { const es = b.dataset.t === t; b.setAttribute('aria-pressed', es); if (es) $('temas').scrollTo({ left: b.offsetLeft - 40, behavior: quieto ? 'auto' : 'smooth' }); });
  $('tira').innerHTML = delTema().map(i => `<button data-i="${i}" aria-label="${DONAS[i].nombre}"><img src="/fotos/3d/${DONAS[i].id}.webp" alt="" width="74" height="74"></button>`).join(''); $('tira').scrollTo(0, 0);
}
function abrirFormato(f) {
  formato = f; sumada = false; if (auto[f] && !cajas[f].every(i => DONAS[i].tema === tema)) cajas[f] = [];   // la que llenamos nosotros se rehace con la temática; la que armó el cliente no se toca
  if (!cajas[f].length) llenar(); abierta = false; ver('caja', true); pintarPedido();
}
function ruta() {   // #navidad · #navidad/visor3 · #navidad/pino
  const [t, f] = location.hash.slice(1).split('/'), i = DONAS.findIndex(d => d.id === f); vestir(temas.some(x => x.id === t) ? t : 'navidad');
  if (i >= 0) { cambio = null; ver('dona'); mostrar(i); } else abrirFormato(FORMATOS[f] ? f : 'visor3');
}
addEventListener('hashchange', ruta);

/* ---------- 3D ---------- */
function crearEscena() {
  const lienzo = $('lienzo'), { r, sc, cam } = escenario(lienzo);
  const hechas = {}, dona = i => (hechas[i] ??= crearDona(DONAS[i])).clone();
  const giro = new T.Group(), eje = new T.Group(); giro.add(eje); sc.add(giro);
  const cajaG = new T.Group(), dentro = new T.Group(); sc.add(cajaG); cajaG.visible = false;
  let env = null, ancho = false, vueltaCaja = 0, base = 0, baseT = 0, tapaT = 0, u = 0, orden = 0;
  const guardados = {};
  function armarCaja() {
    const k = tema + formato + (formato === 'caja15' && ancho ? 'A' : ''); env = guardados[k] ??= FORMATOS[formato].crear(adornoDe(tema), ancho);
    cajaG.clear(); dentro.clear(); cajaG.add(env.g, dentro); env.tapa?.(tapaT); env.cinta?.(u); vueltaCaja = 0;
  }

  let anims = [], pide = 0, antes = 0, vel = 0, incl = 1.08, inclT = 1.08, vuelta = 0, agarrada = false, tocada = 0, lentos = 16;
  const anim = (ms, fn, fin) => { anims.push({ t: 0, ms: quieto ? 1 : ms, fn, fin }); despertar(); };
  const sale = x => 1 - (1 - x) ** 4, rebote = x => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2, ida = x => x * x * (3 - 2 * x);
  const obj = { d: 9, x: 0, y: 0 }, va = { d: 9, x: 0, y: 0 };
  function encuadrar(ya) {
    const H = innerHeight, b = $('hueco').getBoundingClientRect(), c = vista === 'caja' && env;
    const e = encuadre(c ? (env.caja && !abierta ? env.cerrada : env.puntos) : [[-1.13, -1.13, 0], [1.13, 1.13, 0]], c ? env.rx : 0, b.width, b.height, H, cam.fov);
    va.d = e.d + (c ? 0 : .8); baseT = c ? e.base : 0; va.x = b.x + b.width / 2 - innerWidth / 2; va.y = b.y + b.height / 2 - H / 2;
    if (ya) { Object.assign(obj, va); base = baseT; } despertar();
  }
  function medir() {
    const chico = innerWidth < 820; r.setPixelRatio(Math.min(devicePixelRatio, chico ? 2 : 1.75)); r.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight;
    const b = $('hueco').getBoundingClientRect(), a = b.width > b.height * 1.1; if (a !== ancho || !env) { ancho = a; armarCaja(); llenar(); } encuadrar(true);
  }
  function llenar() {
    if (!env) return; const caja = cajas[formato];
    while (dentro.children.length > caja.length) dentro.remove(dentro.children.at(-1));
    caja.forEach((i, k) => {
      let o = dentro.children[k], nueva = !o || o.userData.i !== i;
      if (nueva) { const n = dona(i); n.userData.i = i; if (o) { dentro.children[k] = n; n.parent = dentro; o.parent = null; } else dentro.add(n); o = n; }
      env.coloca(o, k);
      if (nueva && vista === 'caja' && tapaT > .5) { const y = o.position.y, z = o.position.z, t = 520 + k * 45; o.scale.setScalar(.001); anim(t, x => { const p = Math.max(0, (x * t - k * 45) / 520); o.scale.setScalar(Math.max(.001, Math.min(1, p * 2.2))); const alto = (1 - rebote(p)) * 3; if (env.giraSola) o.position.z = z + alto; else o.position.y = y + alto; o.rotation.y = (1 - sale(p)) * 2 + (env.giraSola ? 0 : Math.sin(k * 7.3 + 1) * .16); }); }
    });
    despertar();
  }
  function abrir(si, espera = 0) {   // desata y levanta la tapa, o la baja y ata
    if (!env?.caja) return Promise.resolve(); const mia = ++orden, e = env; encuadrar();
    const tramo = (ms, fn) => new Promise(ok => anim(ms, x => { if (mia === orden && e === env) fn(x); }, ok)), seguir = () => mia === orden && e === env;
    const cinta = a => { const de = u; return tramo(Math.abs(a - de) < .01 ? 1 : 1700, x => e.cinta(u = de + (a - de) * (x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2))); };
    const tapa = a => { const de = tapaT; return tramo(Math.abs(a - de) < .01 ? 1 : 820, x => e.tapa(tapaT = de + (a - de) * (a ? 1 + 1.4 * (x - 1) ** 3 + .4 * (x - 1) ** 2 : ida(x)))); };
    return tramo(espera || 1, () => {}).then(() => seguir() && (si ? cinta(1) : tapa(0))).then(() => seguir() && (si ? tapa(1) : cinta(0)));
  }
  function cuadro(t) {
    pide = 0; const dt = Math.min(200, t - antes || 16); antes = t;
    for (const a of anims) { a.t += dt; a.fn(Math.min(1, a.t / a.ms)); } const fin = anims.filter(a => a.t >= a.ms); anims = anims.filter(a => a.t < a.ms); fin.forEach(a => a.fin?.());
    const k = quieto ? 1 : 1 - Math.exp(-dt / 150); let mueve = Math.abs(baseT - base); base += (baseT - base) * k; for (const p in obj) { const q = (va[p] - obj[p]) * k; obj[p] += q; mueve += Math.abs(q); }
    cam.position.set(0, 0, obj.d); cam.setViewOffset(innerWidth, innerHeight, -obj.x, -obj.y, innerWidth, innerHeight);
    const c = vista === 'caja';
    if (!c) {
      if (!agarrada) { vuelta += vel; vel *= .95; tocada += dt; if (tocada > 2600 && !quieto) { inclT = 1.08 + Math.sin(t / 1900) * .13; vuelta += (Math.round(vuelta / (2 * Math.PI)) * 2 * Math.PI + Math.sin(t / 2600) * .4 - vuelta) * .05; } }
      incl += (inclT - incl) * .16; eje.rotation.y = vuelta; giro.rotation.x = incl;
    } else if (env) {
      if (!agarrada) vueltaCaja *= .96; const meneo = env.giraSola && !quieto ? Math.sin(t / 1500) * .16 : 0;
      cajaG.position.y = base; cajaG.rotation.set(env.rx, env.giraSola ? vueltaCaja + meneo : 0, env.giraSola ? .1 : vueltaCaja * .12);
    }
    r.render(sc, cam);
    if (dt < 200) { lentos = lentos * .95 + dt * .05; if (lentos > 25 && r.getPixelRatio() > 1) { r.setPixelRatio(Math.max(1, r.getPixelRatio() - .25)); lentos = 16; } }
    if (anims.length || mueve > .002 || (c && (env?.giraSola && !quieto || Math.abs(vueltaCaja) > .002)) || (!c && (!quieto || agarrada || Math.abs(vel) > .0005 || Math.abs(inclT - incl) > .001))) despertar();
  }
  function despertar() { if (!pide && !document.hidden) pide = requestAnimationFrame(cuadro); }

  let toque = null;
  const alTocar = e => {   // una dona de la caja se ve de cerca; el moño o la tapa abren y cierran
    const rc = new T.Raycaster(); rc.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam);
    let o = (tapaT > .5 || !env.caja) && dentro.children.map(x => { const b = new T.Box3().setFromObject(x); return { x, d: rc.ray.distanceToPoint(b.getCenter(new T.Vector3())) / (b.max.x - b.min.x) }; }).filter(x => x.d < .52).sort((a, b) => a.d - b.d)[0]?.x;   // también vale tocar el agujero
    if (o && !sumada) deCerca(dentro.children.indexOf(o)); else if (env.caja && !abierta && rc.intersectObject(env.g)[0]) $('tapa').click();
  };
  lienzo.onpointerdown = e => { if (vista === 'caja') toque = { x: e.clientX, y: e.clientY }; agarrada = true; vel = 0; lienzo.setPointerCapture(e.pointerId); despertar(); };
  lienzo.onpointermove = e => { if (!agarrada) return; if (vista === 'caja') { vueltaCaja = Math.max(-1.3, Math.min(1.3, vueltaCaja + e.movementX * .01)); return despertar(); } vel = e.movementX * .009; vuelta += vel; inclT = Math.max(-1.3, Math.min(2, inclT + e.movementY * .009)); tocada = 0; };
  lienzo.onpointerup = lienzo.onpointercancel = e => { if (toque && e.type === 'pointerup' && Math.hypot(e.clientX - toque.x, e.clientY - toque.y) < 8) alTocar(e); toque = null; agarrada = false; tocada = 0; };
  lienzo.onkeydown = e => { const m = { ArrowLeft: [-.3, 0], ArrowRight: [.3, 0], ArrowUp: [0, -.25], ArrowDown: [0, .25] }[e.key]; if (!m || vista === 'caja') return; e.preventDefault(); vuelta += m[0]; inclT = Math.max(-1.3, Math.min(2, inclT + m[1])); tocada = 0; despertar(); };
  addEventListener('resize', medir); addEventListener('logo-listo', () => despertar()); new ResizeObserver(() => cajaG.children.length && encuadrar()).observe($('hueco')); document.addEventListener('visibilitychange', despertar);

  return { medir, llenar, abrir,
    vista(entra) {   // entra: la caja llega atada y se abre sola
      cajaG.visible = vista === 'caja'; giro.visible = !cajaG.visible; if (!cajaG.visible) return encuadrar();
      if (!entra) return encuadrar();
      anims = []; orden++; tapaT = u = 0; abierta = false; armarCaja(); if (!env.caja) { tapaT = 1; abierta = true; } llenar(); dentro.children.forEach((o, k) => { o.scale.setScalar(1); env.coloca(o, k); }); anims = []; encuadrar(true);
      base = baseT - 4; if (env.caja) { abierta = true; abrir(true, 1000); }
    },
    poner(i, dir) {
      const viejas = [...eje.children], n = dona(i); eje.add(n); n.scale.setScalar(.001); inclT = 1.08; vel = 0; vuelta = quieto ? 0 : -1.5 * dir; tocada = 3000;
      for (const v of viejas) { const s0 = v.scale.x; anim(200, x => v.scale.setScalar(Math.max(.001, s0 * (1 - x * x))), () => eje.remove(v)); }
      anim(160, () => {}, () => anim(700, x => n.scale.setScalar(Math.max(.001, rebote(x)))));
    }
  };
}
try { escena = crearEscena(); } catch (e) { console.warn('Sin 3D:', e); body.classList.add('sin3d'); }
escena?.medir(); ruta();
