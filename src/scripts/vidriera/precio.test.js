import assert from 'node:assert/strict';
import { precio } from './precio.js';
assert.deepEqual(['visor2', 'visor3', 'visor6', 'caja15'].map(f => precio(f, ['navidad'])), [2500, 3000, 5000, 9000]);
assert.equal(precio('caja15', ['clasicas']), 7500);
assert.equal(precio('caja15', ['clasicas', 'navidad', 'navidad']), 9000);   // mezclada: la más cara
assert.equal(precio('visor3', ['navidad', 'halloween']), null);             // falta un precio: a confirmar
assert.equal(precio('visor3', []), null);
assert.equal(precio('brocheta', ['saladas']), 2000);
console.log('precios bien');
