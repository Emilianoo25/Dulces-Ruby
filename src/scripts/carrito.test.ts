import assert from 'node:assert/strict';
import { armarMensaje, type Armada } from './carrito.ts';
const d = { nombre: 'Sofi', entrega: 'retiro', direccion: '', cuando: '', pago: 'efectivo', comentario: '' } as const;
const caja: Armada = { id: 'a', nombre: 'Caja de 3', tema: 'Navidad', precio: 3000, foto: 'pino', donas: [[2, 'Pinito'], [1, 'Corona']] };
const m = armarMensaje([], d, [], [caja]);
assert.match(m, /• Caja de 3, Navidad — \$3\.000\n {3}2 Pinito, 1 Corona/);
assert.match(m, /\*Total: \$3\.000\*\n/);
assert.match(armarMensaje([], d, [], [caja, { ...caja, tema: 'Halloween', precio: null }]), /Halloween — precio a confirmar[\s\S]*\*Total: \$3\.000\* \+ lo que está a confirmar/);
console.log('mensaje bien');
