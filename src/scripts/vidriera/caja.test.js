import assert from 'node:assert/strict';
import { cuantas, agregar, sacar, completar, donas } from './caja.js';
const c = Array(15).fill(null); completar(c, [0, 1, 2]); assert.equal(cuantas(c, 1), 5);
sacar(c, 1); sacar(c, 1); assert.equal(donas(c).length, 13);              // saca 2 de Papá Noel…
const h = [agregar(c, 9), agregar(c, 9)]; assert.equal(cuantas(c, 9), 2);  // …y pone 2 de Halloween en los mismos huecos
assert.ok(h.every(k => k % 3 === 1)); assert.equal(cuantas(c, 1), 3);
assert.ok(agregar(c, 8) >= 0); assert.equal(donas(c).length, 15);          // llena con propuestas: reemplaza una
const d = [null, null]; agregar(d, 1); agregar(d, 1); assert.equal(agregar(d, 2), -1); assert.deepEqual(donas(d), [1, 1]);   // la eligió el cliente: no se pisa
console.log('caja bien');
