// Solo en desarrollo: saca las fotos de donas y cajas desde los mismos modelos 3D (npm run fotos).
import { DONAS, crearDona } from './dona.js';
import { FORMATOS } from './envases.js';
import { escenario, encuadre, adornoDe } from './escenario.js';
let e;
const lienzo = document.createElement('canvas'), espera = ms => new Promise(r => setTimeout(r, ms));
function tomar(o, w, h, calidad) { e.r.setPixelRatio(1); e.r.setSize(w, h, false); e.cam.aspect = w / h; e.cam.updateProjectionMatrix(); e.sc.add(o); e.r.render(e.sc, e.cam); const u = lienzo.toDataURL('image/webp', calidad); e.sc.remove(o); return u; }
export const ids = DONAS.map(d => d.id);
export function dona(id) { e ??= escenario(lienzo); const o = crearDona(DONAS.find(d => d.id === id)); o.rotation.x = 1.25; e.cam.position.set(0, 0, 4.9); return tomar(o, 260, 260, .84); }
export async function envase(formato, tema) {
  e ??= escenario(lienzo); const env = FORMATOS[formato].crear(adornoDe(tema), true), de = tema === 'mezcla' ? ['fiesta', 'ciclope', 'corona'].map(i => DONAS.find(d => d.id === i)) : DONAS.filter(d => d.tema === tema);
  if (formato !== 'caja15') for (let k = 0; k < FORMATOS[formato].n; k++) { const o = crearDona(de[k % de.length]); env.coloca(o, k); env.g.add(o); }
  env.cinta?.(0); env.tapa?.(0); await env.g.userData.lista; await document.fonts.load("700 40px 'Sansita Swashed Variable'"); await espera(500);
  const w = formato === 'brocheta' ? 760 : { visor2: 620, visor3: 760, visor6: 760, caja15: 960 }[formato], h = Math.round(w * (formato === 'brocheta' ? 1.5 : { visor2: .8, visor3: .66, visor6: .86, caja15: .78 }[formato]));
  const c = encuadre(env.cerrada ?? [[-1.5, 3.7, 0], [3.4, 3.7, 0], [-1.5, -6.9, 0], [3.4, -6.9, 0]], env.rx, w * .9, h * .84, h, e.cam.fov);
  env.g.rotation.x = env.rx; if (formato === 'brocheta') { env.g.rotation.z = .08; env.g.position.x = -1.1; } env.g.position.y = c.base; e.cam.position.set(0, 0, c.d); return tomar(env.g, w, h, .86);
}
