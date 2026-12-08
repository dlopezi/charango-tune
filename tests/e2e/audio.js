/** Genera archivos WAV que Chrome usa como micrófono simulado. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const AUDIO_DIR = resolve('tests/e2e/.audio');

/** Tonos usados por los tests: nombre → frecuencia (Hz). */
export const TONES = {
  'g4-afinado': 392.0,
  'a4-bajo': 430.0,
  'la-sostenido': 466.16,
};

export const wavPath = (name) => join(AUDIO_DIR, `${name}.wav`);

export function writeTone(file, freq, { seconds = 3, sampleRate = 48000 } = {}) {
  const n = seconds * sampleRate;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const v = 0.5 * Math.sin(2 * Math.PI * freq * t) + 0.2 * Math.sin(4 * Math.PI * freq * t);
    buf.writeInt16LE(Math.round(v * 0.8 * 32767), 44 + i * 2);
  }
  writeFileSync(file, buf);
}

export default function globalSetup() {
  mkdirSync(AUDIO_DIR, { recursive: true });
  for (const [name, freq] of Object.entries(TONES)) writeTone(wavPath(name), freq);
}
