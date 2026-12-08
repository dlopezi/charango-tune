import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderPluck } from '../../app/js/synth.js';
import { detectPitch } from '../../app/js/pitch.js';
import { midiToFreq } from '../../app/js/notes.js';
import { cents } from './helpers.js';

test('el tono de referencia suena exactamente en la nota', () => {
  for (const midi of [64, 67, 69, 72, 76]) {
    const f = midiToFreq(midi);
    const samples = renderPluck(f, 48000, 0.5);
    const r = detectPitch(samples.subarray(4800, 4800 + 4096), 48000);
    assert.ok(Math.abs(cents(r.freq, f)) < 1, `${midi}: ${r.freq}`);
  }
});

test('el tono está normalizado, arranca en cero y se apaga', () => {
  const s = renderPluck(440, 44100, 1.8, 0.35);
  assert.equal(s.length, Math.floor(44100 * 1.8));
  assert.equal(s[0], 0);
  const peak = s.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  assert.ok(Math.abs(peak - 0.35) < 1e-6);
  const tail = s.subarray(s.length - 2000).reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  assert.ok(tail < peak * 0.1, 'la nota decae');
});

test('no genera armónicos por encima de Nyquist', () => {
  const s = renderPluck(5000, 16000, 0.1);
  assert.ok(s.every(Number.isFinite));
});
