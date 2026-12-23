// Cámara, luces y fondo transparente: lo mismo para la portada, el armador y las fotos.
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { marca, temas } from '../../data/catalogo.ts';

export function escenario(canvas) {
  const r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .1, 200);
  sc.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; sc.environmentIntensity = .55;
  const sol = new T.DirectionalLight('#fff1dc', 2.6); sol.position.set(-5, 9, 9); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -.0004; sol.shadow.normalBias = .02;
  Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); sc.add(sol);
  const borde = new T.DirectionalLight('#ffd9c2', 1.2); borde.position.set(6, 2, -4); sc.add(borde);
  return { r, sc, cam };
}
/** Distancia y altura para que esos puntos entren justo en ancho x alto (px), con la caja inclinada rx */
export function encuadre(puntos, rx, ancho, alto, H, fov) {
  const foco = H / 2 / Math.tan(fov * Math.PI / 360), g = new T.Euler(rx, 0, 0), p = puntos.map(q => new T.Vector3(...q).applyEuler(g)), ys = p.map(q => q.y);
  const base = -(Math.min(...ys) + Math.max(...ys)) / 2;
  return { base, d: Math.max(...p.map(q => Math.max(Math.abs(q.x) * 2 / ancho, Math.abs(q.y + base) * 2 / alto) * foco + q.z)) * 1.03 };
}
const mezcla = { cinta: '#b81f3d', etiqueta: ['Hecha', 'para vos'] };
export const adornoDe = id => ({ ...(temas.find(t => t.id === id) ?? mezcla), telefono: marca.telefonoVisible });
export const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
