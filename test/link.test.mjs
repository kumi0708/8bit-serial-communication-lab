import test from 'node:test'; import assert from 'node:assert/strict';
import { clock, exchange, wired, ms, drift, bitLength, late, bits } from '../docs/js/link.mjs';
import { genome, encode, nameOf } from '../docs/js/genome.mjs';
test('8クロックで、どの2つの数も入れ替わる', () => { for (let a = 0; a < 256; a++) for (let b = 0; b < 256; b++) assert.deepEqual(exchange(a, b).at(-1), [b, a]); });
test('途中では、16個のビットの1の数が変わらない', () => { const n = v => bits(v[0]) + bits(v[1]); for (const s of exchange(0b10110010, 0b01101100)) assert.equal([...n(s)].filter(c => c === '1').length, 8); });
test('1ビット読み違えると、その桁だけが化ける', () => { let a = 117, b = 132; for (let i = 0; i < 8; i++) [a, b] = clock(a, b, i === 0 ? 1 : a >> 7); assert.equal(a, 132); assert.equal(b, 117 + 128); });
test('端子のつなぎ方', () => {
  assert.deepEqual(wired(178, 108, { cross: true, sc: true, gnd: true }), { a: 108, b: 178, clocks: 8, why: 'ok' });
  const s = wired(178, 108, { cross: false, sc: true, gnd: true }); assert.equal(s.a, 255); assert.equal(s.b, 255);
  assert.deepEqual(wired(178, 108, { cross: true, sc: false, gnd: true }).clocks, 0); assert.equal(wired(178, 108, { cross: true, sc: true, gnd: false }).why, 'gnd');
});
test('時間と距離', () => {
  assert.ok(Math.abs(ms(8) - .9766) < 1e-3); assert.ok(Math.abs(bitLength() - 24414) < 1);
  assert.ok(Math.abs(drift(1e-3, .08e-6) - 9.2e-7) < 1e-8); assert.equal(late(1), 0); assert.equal(late(6000), 0); assert.equal(late(6200), 1); assert.equal(late(19000), 2);
});
test('番号と特徴は1対1で、名前は256通り', () => { const n = new Set(), e = new Set(); for (let v = 0; v < 256; v++) { assert.equal(encode(genome(v)), v); n.add(nameOf(v)); e.add(nameOf(v, 'en')); } assert.equal(n.size, 256); assert.equal(e.size, 256); });
import { waveform, receive } from '../docs/js/eye.mjs';
test('目が開いているところで読めば、まちがえない', () => {
  const bad = o => receive(132, 96, o).filter(v => v !== 132).length;
  assert.equal(bad({ tau: .16, noise: 1.2, at: .9 }), 0); assert.ok(bad({ tau: .16, noise: 1.2, at: .02 }) > 80); assert.ok(bad({ tau: .16, noise: 4, at: .9 }) > 0);
  assert.equal(waveform([1, 1, 1], .1, 0).at(-1) > 4.9, true);
});
