import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { load, save } from '../../app/js/storage.js';

beforeEach(() => {
  const data = new Map();
  globalThis.localStorage = {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
  };
});

test('guarda y lee preferencias', () => {
  save('a4', 442);
  assert.equal(load('a4', 440), 442);
  assert.equal(load('nada', 'x'), 'x');
});

test('funciona sin localStorage', () => {
  globalThis.localStorage = {
    getItem() {
      throw new Error('bloqueado');
    },
    setItem() {
      throw new Error('bloqueado');
    },
  };
  assert.doesNotThrow(() => save('a4', 442));
  assert.equal(load('a4', 440), 440);
});
