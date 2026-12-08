import { test } from 'node:test';
import assert from 'node:assert/strict';
import { midiToFreq, freqToMidi, noteName, scientificName, centsFrom } from '../../app/js/notes.js';

test('La4 = 440 Hz y Do4 ≈ 261.63 Hz', () => {
  assert.equal(midiToFreq(69), 440);
  assert.ok(Math.abs(midiToFreq(60) - 261.626) < 0.001);
});

test('freqToMidi es la inversa de midiToFreq', () => {
  for (let m = 40; m <= 90; m++) assert.ok(Math.abs(freqToMidi(midiToFreq(m)) - m) < 1e-9);
});

test('respeta la referencia de La4 personalizada', () => {
  assert.equal(midiToFreq(69, 432), 432);
  assert.equal(freqToMidi(442, 442), 69);
});

test('nombres de las cuerdas del charango', () => {
  assert.deepEqual([67, 72, 76, 69, 64].map(noteName), ['Sol', 'Do', 'Mi', 'La', 'Mi']);
  assert.deepEqual([67, 72, 76, 69, 64].map(scientificName), ['G4', 'C5', 'E5', 'A4', 'E4']);
  assert.equal(noteName(70), 'La#');
  assert.equal(scientificName(59), 'B3');
});

test('centsFrom mide el desvío', () => {
  assert.equal(centsFrom(440, 69), 0);
  assert.ok(Math.abs(centsFrom(440 * 2 ** (10 / 1200), 69) - 10) < 1e-9);
  assert.ok(centsFrom(430, 69) < -35);
});
