'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { preset, sizes, transpose, invert, inspect, svg } = require('./weave');

test('plain weave is balanced and crosses on every pick', () => {
  for (const n of sizes)
    assert.deepEqual(inspect(preset('plain', n)), {warpPercent: 50, longest: 1, loose: 0});
});
test('twill shifts by one column per row', () => {
  const [first, second] = preset('twill', 6);
  assert.deepEqual(second, [first.at(-1), ...first.slice(0, -1)]);
});
test('basket runs wrap across the seam for sizes not divisible by four', () => {
  assert.equal(inspect(preset('basket', 8)).longest, 2);
  assert.equal(inspect(preset('basket', 6)).longest, 4);
});
test('one loose pick is enough to make the longest run unbounded', () => {
  const grid = preset('plain', 4);
  grid[0].fill(false);
  assert.deepEqual(inspect(grid), {warpPercent: 38, longest: Infinity, loose: 1});
  assert.equal(inspect(transpose(grid)).loose, 1);
});
test('diamond repeats can be reflected and inverted without mutating the source', () => {
  const grid = preset('diamond', 8);
  const copy = structuredClone(grid);
  assert.deepEqual(transpose(transpose(grid)), copy);
  assert.deepEqual(invert(invert(grid)), copy);
  assert.deepEqual(grid, copy);
});
test('reject invalid drafts and templates', () => {
  assert.throws(() => preset('toString', 6));
  assert.throws(() => preset('plain', 3));
  assert.throws(() => transpose([[true]]));
  const bad = preset('plain', 6);
  bad[1][2] = 'false';
  assert.throws(() => inspect(bad));
});
test('SVG references one tile even for large swatches', () => {
  const result = svg(preset('basket', 4), '#ffbe00', '#ffffff', 6);
  assert.match(result, /viewBox="0 0 384 384"/);
  assert.equal(result.match(/<g transform=/g).length, 16);
  assert.equal(result.match(/rotate/g).length, 8);
  assert.doesNotMatch(result, /<script|<image|href=/);
});
test('no injected paint or fractional repeats', () => {
  const grid = preset('plain', 4);
  assert.throws(() => svg(grid, '#123456" onclick="', '#111111', 1));
  for (const n of [0, 13, NaN, 1.5]) assert.throws(() => svg(grid, '#123456', '#abcdef', n));
});
