/** Afinación del charango y lógica de comparación. */
import { centsFrom, freqToMidi } from './notes.js';

/**
 * Afinación estándar G4 C5 E5 A4 E5 (temple natural), 10 cuerdas en 5 órdenes.
 * La 3ª orden lleva un Mi4 octavado. Las clavijas se listan como se ven en la
 * pala de frente: 5 por lado, de arriba hacia abajo.
 */
export const PEGS = Object.freeze([
  { id: '3a', side: 'L', row: 0, course: 3, midi: 76 },
  { id: '4b', side: 'L', row: 1, course: 4, midi: 72 },
  { id: '4a', side: 'L', row: 2, course: 4, midi: 72 },
  { id: '5b', side: 'L', row: 3, course: 5, midi: 67 },
  { id: '5a', side: 'L', row: 4, course: 5, midi: 67 },
  { id: '3b', side: 'R', row: 0, course: 3, midi: 64 },
  { id: '2a', side: 'R', row: 1, course: 2, midi: 69 },
  { id: '2b', side: 'R', row: 2, course: 2, midi: 69 },
  { id: '1a', side: 'R', row: 3, course: 1, midi: 76 },
  { id: '1b', side: 'R', row: 4, course: 1, midi: 76 },
]);

export const TARGET_MIDIS = Object.freeze([...new Set(PEGS.map((p) => p.midi))].sort((a, b) => a - b));

export const IN_TUNE_CENTS = 5;
export const CLOSE_CENTS = 15;

export const pegById = (id) => PEGS.find((p) => p.id === id);

/**
 * Decide la nota objetivo para una frecuencia.
 * @param {number} freq
 * @param {{mode: 'charango'|'chromatic', selectedPeg?: string|null, a4?: number}} opts
 * @returns {{target: number, cents: number, pegIds: string[]}}
 */
export function evaluate(freq, { mode, selectedPeg = null, a4 = 440 }) {
  const m = freqToMidi(freq, a4);
  let target;
  let pegIds = [];
  if (mode === 'chromatic') {
    target = Math.round(m);
  } else if (selectedPeg) {
    target = pegById(selectedPeg).midi;
    pegIds = [selectedPeg];
  } else {
    target = TARGET_MIDIS.reduce((a, b) => (Math.abs(m - b) < Math.abs(m - a) ? b : a));
    pegIds = PEGS.filter((p) => p.midi === target).map((p) => p.id);
  }
  return { target, cents: centsFrom(freq, target, a4), pegIds };
}

/** 'in-tune' | 'close' | 'off' */
export function classify(cents) {
  const a = Math.abs(cents);
  if (a <= IN_TUNE_CENTS) return 'in-tune';
  if (a <= CLOSE_CENTS) return 'close';
  return 'off';
}

/** Indicación para el usuario según el desvío. */
export function hint(cents) {
  const a = Math.abs(cents);
  if (a <= IN_TUNE_CENTS) return '¡Afinado!';
  if (cents < 0) return a > 50 ? 'Muy bajo: tensá ↑' : 'Tensá la cuerda ↑';
  return a > 50 ? 'Muy alto: aflojá ↓' : 'Aflojá la cuerda ↓';
}

/**
 * Confirma que una nota se mantuvo afinada durante `holdMs` antes de marcarla.
 * Devuelve true una sola vez por cada tramo continuo de afinación.
 */
export class InTuneTracker {
  constructor(holdMs = 400) {
    this.holdMs = holdMs;
    this.reset();
  }
  reset() {
    this.key = null;
    this.since = null;
    this.fired = false;
  }
  update(key, cents, now) {
    if (key !== this.key || Math.abs(cents) > IN_TUNE_CENTS) {
      this.key = key;
      this.since = Math.abs(cents) <= IN_TUNE_CENTS ? now : null;
      this.fired = false;
      return false;
    }
    if (this.since === null) this.since = now;
    if (!this.fired && now - this.since >= this.holdMs) {
      this.fired = true;
      return true;
    }
    return false;
  }
}
