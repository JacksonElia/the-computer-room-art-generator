import assert from 'node:assert/strict';
import test from 'node:test';
import { convert, frame } from './printer.js';

const neutral = { brightness: 0, contrast: 0 };

test('black and white map to the darkest character and bare paper', () => {
  const grid = { columns: 2, rows: 2, tones: [0, 1, 1, 0] };
  assert.deepEqual(convert(grid, neutral), ['@ ', ' @']);
});

test('brightness shifts midtones and contrast preserves the midpoint', () => {
  const grid = { columns: 1, rows: 1, tones: [0.5] };
  assert.deepEqual(convert(grid, { ...neutral, brightness: 100 }), [' ']);
  assert.deepEqual(convert(grid, { ...neutral, brightness: -100 }), ['@']);
  assert.deepEqual(convert(grid, { ...neutral, contrast: 100 }), convert(grid, neutral));
});

test('the captions and hash border fit every detail setting', () => {
  for (let width = 40; width <= 200; width += 2) {
    const row = 'X'.repeat(width);
    const print = frame([row]);
    assert.ok(print.every(line => line.length === width + 10));
    assert.equal(print[6], '#### ' + row + ' ####');
    assert.equal(print[0], '#'.repeat(width + 10));
    assert.equal(print.at(-1), print[0]);
  }
});
