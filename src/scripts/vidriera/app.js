// El armador: elegís la caja y la llenás desde una sola lista con todas las donas. Se mezclan como quieras.
import * as T from 'three';
import { temas, temaDelMes } from '../../data/catalogo.ts';
import { DONAS, crearDona } from './dona.js';
import { FORMATOS } from './envases.js';
import { escenario, encuadre, adornoDe, quieto } from './escenario.js';
import { precio, pesos } from './precio.js';
import { cuantas, agregar, sacar, completar, donas } from './caja.js';

const $ = id => document.getElementById(id), body = document.body, delMes = temaDelMes[new Date().getMonth() + 1] || 'clasicas';
const orden = [...temas].sort((a, b) => (b.id === delMes) - (a.id === delMes)), deTema = t => DONAS.map((d, i) => i).filter(i => DONAS[i].tema === t);
const cajas = {}; let formato = 'visor3', actual = 0, vista = 'caja', escena, abierta = false, lugar = null, sumada = false;
try { const g = JSON.parse(localStorage.rubyArmado || '{}'); for (const k in FORMATOS) if (g[k]?.length === FORMATOS[k].n && g[k].every(x => !x || DONAS[x.i])) cajas[k] = g[k]; } catch {}
const caja = () => (cajas[formato] ??= Array(FORMATOS[formato].n).fill(null)), una = () => formato === 'brocheta' ? 'brocheta' : 'caja';
/** Moño y etiqueta: los de la temática si son todas iguales; si está mezclada, los de Ruby */
const adorno = () => { const t = new Set(donas(caja()).map(i => DONAS[i].tema)); return t.size === 1 ? [...t][0] : 'mezcla'; };

/* ---------- lista y pedido (anda igual aunque no haya 3D) ---------- */
$('lista').innerHTML = orden.map(t => `<section data-g="${t.id}"><h3>${t.nombre}</h3><ul>${deTema(t.id).map(i => `<li data-i="${i}"><button data-s="${i}" aria-label="Sumar ${DONAS[i].nombre}"><img src="/fotos/3d/${DONAS[i].id}.webp" alt="" width="64" height="64" loading="lazy"></button><div><span>${DONAS[i].nombre}</span><p><button data-q="${i}" aria-label="Sacar ${DONAS[i].nombre}">−</button><b>0</b><button data-s="${i}" aria-label="Sumar ${DONAS[i].nombre}">+</button></p></div></li>`).join('')}</ul></section>`).join('');
$('temas').innerHTML = orden.map(t => `<button data-t="${t.id}">${t.nombre}</button>`).join('');
$('formatos').innerHTML = Object.entries(FORMATOS).map(([k, f]) => `<button data-f="${k}">${f.nombre}</button>`).join('');
const filas = [...$('lista').querySelectorAll('li')];
function pintar(aviso) {
  const c = caja(), d = donas(c), faltan = c.length - d.length, $$ = precio(formato, d.map(i => DONAS[i].tema));
  try { localStorage.rubyArmado = JSON.stringify(cajas); } catch {}
  $('precio').textContent = $$ ? pesos($$) : d.length ? 'A confirmar' : ''; $('precio').classList.toggle('largo', !$$);
  $('ayuda').textContent = aviso || (sumada ? 'Ya está en tu pedido, atada y con su etiqueta.' : faltan ? `Te ${faltan === 1 ? 'falta 1 dona' : `faltan ${faltan} donas`}. Mezclá las que quieras.` : $$ ? `${una() === 'caja' ? 'Caja' : 'Brocheta'} completa. Cambiá las que quieras.` : 'El precio de esta mezcla te lo pasamos por WhatsApp.');
  $('ayuda').classList.remove('avisa'); if (aviso) { void $('ayuda').offsetWidth; $('ayuda').classList.add('avisa'); }
  for (const li of filas) { const n = cuantas(c, +li.dataset.i); li.classList.toggle('va', n > 0); li.querySelector('b').textContent = n; li.querySelector('[data-q]').disabled = !n; }
  $('vaciar').hidden = !d.length || sumada; $('llenar').hidden = !faltan || sumada; $('pedir').hidden = !!faltan && !sumada; $('pedir').textContent = sumada ? 'Armá otra' : 'Sumala al pedido';
  [...$('formatos').children].forEach(b => { const es = b.dataset.f === formato; b.setAttribute('aria-pressed', es); if (es) $('formatos').scrollTo({ left: b.offsetLeft - 60 }); });
  $('tapa').hidden = formato === 'brocheta' || vista === 'dona'; $('tapa').textContent = abierta ? 'Cerrala con moño' : 'Tirá del moño';
  escena?.llenar();
}
function ver(v, entra) {
  vista = v; body.dataset.vista = v; const c = v === 'caja'; if (c) lugar = null;
  $('ficha').hidden = c; $('pedido').hidden = !c; $('sumar').textContent = `Ponela en la ${una()}`; $('sumar').hidden = lugar !== null; $('sacar').hidden = lugar === null; escena?.vista(entra);
}
function deCerca(i, k = null) { lugar = k; actual = i; $('nombre').textContent = DONAS[i].nombre; $('texto').textContent = DONAS[i].texto; ver('dona'); $('tapa').hidden = true; escena?.poner(i, 1); }
function abrir(si) { abierta = si; pintar(); return escena?.abrir(si); }
function empezar() { if (sumada) { sumada = false; cajas[formato] = null; delete cajas[formato]; } if (!abierta && formato !== 'brocheta') abrir(true); }
function sumar(i) { empezar(); pintar(agregar(caja(), i) < 0 ? 'Está llena: sacá una con el − y poné esta.' : ''); }
$('lista').onclick = e => { const { s, q } = e.target.closest('button')?.dataset ?? {}; if (s) sumar(+s); else if (q) { empezar(); sacar(caja(), +q); pintar(); } };
const ir = t => { const g = $('lista').querySelector(`[data-g=${t}]`); $('lista').scrollTo({ top: g.offsetTop - $('lista').offsetTop, behavior: quieto ? 'auto' : 'smooth' }); };
$('temas').onclick = e => { const t = e.target.dataset.t; if (t) ir(t); };
$('lista').onscroll = () => {
  const l = $('lista'), fin = l.scrollTop + l.clientHeight >= l.scrollHeight - 4, gs = [...l.children], g = fin ? gs.at(-1) : gs.findLast(x => x.offsetTop - l.offsetTop <= l.scrollTop + 60) ?? gs[0];
  [...$('temas').children].forEach(b => { const es = b.dataset.t === g.dataset.g; if (String(es) === b.getAttribute('aria-pressed')) return; b.setAttribute('aria-pressed', es); if (es) $('temas').scrollTo({ left: b.offsetLeft - 60, behavior: quieto ? 'auto' : 'smooth' }); });
};
$('formatos').onclick = e => { const f = e.target.dataset.f; if (f && f !== formato) abrirFormato(f); };
$('llenar').onclick = () => { completar(caja(), deTema($('temas').querySelector('[aria-pressed=true]')?.dataset.t ?? delMes)); empezar(); pintar(); };
$('vaciar').onclick = () => { caja().fill(null); empezar(); pintar(); };
$('tapa').onclick = () => abrir(!abierta);
$('volver').onclick = () => { ver('caja'); pintar(); };
$('sumar').onclick = () => { const i = actual; ver('caja'); sumar(i); };
$('sacar').onclick = () => { caja()[lugar] = null; ver('caja'); pintar(); };
$('pedir').onclick = async () => {
  if (sumada) { empezar(); return pintar(); }
  const d = donas(caja()), t = adorno(), linea = { nombre: FORMATOS[formato].nombre, tema: temas.find(x => x.id === t)?.nombre ?? 'combinada', precio: precio(formato, d.map(i => DONAS[i].tema)), foto: DONAS[d[0]].id, donas: [...new Set(d)].map(i => [d.filter(c => c === i).length, DONAS[i].nombre]) };
  sumada = true; const cierre = formato === 'brocheta' ? null : abrir(false); pintar(); document.dispatchEvent(new CustomEvent('dr-armada', { detail: linea })); await cierre;
};
function abrirFormato(f, t = delMes) { formato = f; sumada = false; if (!donas(caja()).length) completar(caja(), deTema(t)); abierta = false; ver('caja', true); pintar(); }
function ruta() {   // #visor3 · #navidad/visor3 · #pino (una dona de cerca)
  const p = location.hash.slice(1).split('/'), f = p.find(x => FORMATOS[x]), t = p.find(x => temas.some(y => y.id === x)), i = DONAS.findIndex(d => p.includes(d.id));
  abrirFormato(f ?? 'visor3', t); if (i >= 0) { deCerca(i); ir(DONAS[i].tema); } else if (t) ir(t); $('lista').onscroll();
}
addEventListener('hashchange', ruta);

/* ---------- 3D ---------- */
function crearEscena() {
  const lienzo = $('lienzo'), { r, sc, cam } = escenario(lienzo);
  const hechas = {}, dona = i => (hechas[i] ??= crearDona(DONAS[i])).clone();
  const giro = new T.Group(), eje = new T.Group(); giro.add(eje); sc.add(giro);
  const cajaG = new T.Group(), dentro = new T.Group(), sale3d = new T.Group(); sc.add(cajaG); cajaG.visible = false;
  let env = null, ancho = false, vueltaCaja = 0, base = 0, baseT = 0, tapaT = 0, u = 0, turno = 0;
  const guardados = {};
  function armarCaja() {
    const a = adorno(), k = a + formato + (formato === 'caja15' && ancho ? 'A' : ''); env = guardados[k] ??= FORMATOS[formato].crear(adornoDe(a), ancho);
    cajaG.clear(); dentro.clear(); cajaG.add(env.g, dentro, sale3d); sale3d.clear(); env.tapa?.(tapaT); env.cinta?.(u); vueltaCaja = 0;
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
    if (!env) return; const c = caja();
    for (const o of [...dentro.children]) if (c[o.userData.k]?.i !== o.userData.i) { dentro.remove(o); if (tapaT > .5 && vista === 'caja') { const y = o.position.y, z = o.position.z; sale3d.add(o); anim(300, x => { if (env.giraSola) o.position.z = z + x * x * 4; else o.position.y = y + x * x * 4; o.scale.setScalar(Math.max(.001, 1 - x * x)); }, () => sale3d.remove(o)); } }
    let q = 0;
    c.forEach((x, k) => {
      if (!x || dentro.children.some(o => o.userData.k === k)) return; const o = dona(x.i); Object.assign(o.userData, { i: x.i, k }); dentro.add(o); env.coloca(o, k);
      if (vista === 'caja' && tapaT > .5) { const y = o.position.y, z = o.position.z, d = 45 * q++, t = 520 + d, ry = o.rotation.y; o.scale.setScalar(.001); anim(t, a => { const p = Math.max(0, (a * t - d) / 520), alto = (1 - rebote(p)) * 3; o.scale.setScalar(Math.max(.001, Math.min(1, p * 2.2))); if (env.giraSola) o.position.z = z + alto; else { o.position.y = y + alto; o.rotation.y = ry + (1 - sale(p)) * 2; } }); }
    });
    despertar();
  }
  function abrir(si, espera = 0) {   // desata y levanta la tapa, o la baja y ata
    if (!env?.caja) return Promise.resolve(); if (!si && u > .99) { armarCaja(); llenar(); }   // el moño y la etiqueta se eligen recién al cerrar
    const mia = ++turno, e = env; encuadrar();
    const tramo = (ms, fn) => new Promise(ok => anim(ms, x => { if (mia === turno && e === env) fn(x); }, ok)), seguir = () => mia === turno && e === env;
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
    if (o && !sumada) deCerca(o.userData.i, o.userData.k); else if (env.caja && !abierta && rc.intersectObject(env.g)[0]) $('tapa').click();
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
      anims = []; turno++; tapaT = u = 0; abierta = false; armarCaja(); if (!env.caja) { tapaT = 1; abierta = true; } llenar(); dentro.children.forEach(o => { o.scale.setScalar(1); env.coloca(o, o.userData.k); }); anims = []; encuadrar(true);
      base = baseT - 4; if (env.caja) { abierta = true; abrir(true, 900); }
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
