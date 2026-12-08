import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectPitch, rms, MedianSmoother } from '../../app/js/pitch.js';
import { midiToFreq } from '../../app/js/notes.js';
import { tone, cents } from './helpers.js';

const STRINGS = { G4: 67, C5: 72, E5: 76, A4: 69, E4: 64 };

for (const sr of [44100, 48000]) {
  for (const [name, midi] of Object.entries(STRINGS)) {
    test(`detecta ${name} con error < 1 cent (${sr} Hz)`, () => {
      const f = midiToFreq(midi);
      const r = detectPitch(tone(f, { sampleRate: sr, noise: 0.02 }), sr);
      assert.ok(r, 'debería detectar una frecuencia');
      assert.ok(Math.abs(cents(r.freq, f)) < 1, `${r.freq} vs ${f}`);
      assert.ok(r.clarity > 0.9);
    });
  }
}

test('detecta una cuerda desafinada 20 cents abajo', () => {
  const f = midiToFreq(69) * 2 ** (-20 / 1200);
  const r = detectPitch(tone(f), 48000);
  assert.ok(Math.abs(cents(r.freq, midiToFreq(69)) + 20) < 1);
});

test('no confunde la octava cuando el 2º armónico es fuerte', () => {
  const f = midiToFreq(64); // Mi4 octavado de la 3ª orden
  const r = detectPitch(tone(f, { harmonics: [0.6, 1, 0.4, 0.2] }), 48000);
  assert.ok(Math.abs(cents(r.freq, f)) < 2, `detectó ${r.freq.toFixed(1)} Hz`);
});

test('cubre el rango completo 70–1200 Hz', () => {
  for (const f of [72, 110, 220, 880, 1150]) {
    const r = detectPitch(tone(f, { harmonics: [1, 0.3] }), 48000);
    assert.ok(r && Math.abs(cents(r.freq, f)) < 2, `${f} Hz → ${r?.freq}`);
  }
});

test('devuelve null con silencio o ruido', () => {
  assert.equal(detectPitch(new Float32Array(4096), 48000), null);
  const noise = tone(440, { harmonics: [], noise: 0.5 });
  assert.equal(detectPitch(noise, 48000), null);
});

test('rms', () => {
  assert.equal(rms(new Float32Array(16)), 0);
  assert.ok(Math.abs(rms(Float32Array.from({ length: 1000 }, () => 0.5)) - 0.5) < 1e-6);
  assert.equal(rms(new Float32Array(0)), 0);
});

test('MedianSmoother descarta lecturas sueltas', () => {
  const s = new MedianSmoother(5);
  [440, 441, 880, 439].forEach((v) => s.push(v));
  assert.equal(s.push(440), 440);
  s.reset();
  assert.equal(s.push(100), 100);
});
