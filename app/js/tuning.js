/** Afinación del charango y lógica de comparación. */
import { centsFrom, freqToMidi } from './notes.js';

/**
 * Una afinación se define por la nota MIDI de cada orden, de la 5ª a la 1ª.
 * Estándar (temple natural): G4 C5 E5 A4 E5.
 */
export const STANDARD = Object.freeze({
  id: 'estandar',
  name: 'Estándar',
  courses: Object.freeze([67, 72, 76, 69, 76]),
});

/** Toda la afinación estándar un tono abajo: F4 Bb4 D5 G4 D5. */
export const ONE_STEP_DOWN = Object.freeze({
  id: 'un-tono-abajo',
  name: 'Un tono abajo',
  courses: Object.freeze(STANDARD.courses.map((m) => m - 2)),
});

/** Afinaciones predefinidas, en el orden del selector. */
export const TUNINGS = Object.freeze([STANDARD, ONE_STEP_DOWN]);

/** Busca una afinación predefinida; si no existe, devuelve la estándar. */
export const tuningById = (id) => TUNINGS.find((t) => t.id === id) ?? STANDARD;

/**
 * Disposición de las 10 clavijas como se ven en la pala de frente: 5 por lado,
 * de arriba hacia abajo. La cuerda `3b` es la octavada de la 3ª orden.
 */
const LAYOUT = [
  { id: '3a', side: 'L', row: 0, course: 3 },
  { id: '4b', side: 'L', row: 1, course: 4 },
  { id: '4a', side: 'L', row: 2, course: 4 },
  { id: '5b', side: 'L', row: 3, course: 5 },
  { id: '5a', side: 'L', row: 4, course: 5 },
  { id: '3b', side: 'R', row: 0, course: 3, octaveDown: true },
  { id: '2a', side: 'R', row: 1, course: 2 },
  { id: '2b', side: 'R', row: 2, course: 2 },
  { id: '1a', side: 'R', row: 3, course: 1 },
  { id: '1b', side: 'R', row: 4, course: 1 },
];

/** Deriva las 10 clavijas de una afinación. */
export function pegsFor(tuning) {
  return LAYOUT.map(({ octaveDown, ...peg }) => ({
    ...peg,
    midi: tuning.courses[5 - peg.course] - (octaveDown ? 12 : 0),
  }));
}

/** Notas distintas de una afinación, ordenadas. */
export function targetMidisFor(tuning) {
  return [...new Set(pegsFor(tuning).map((p) => p.midi))].sort((a, b) => a - b);
}

export const PEGS = Object.freeze(pegsFor(STANDARD));
export const TARGET_MIDIS = Object.freeze(targetMidisFor(STANDARD));

export const IN_TUNE_CENTS = 5;
export const CLOSE_CENTS = 15;

export const pegById = (id, tuning = STANDARD) => pegsFor(tuning).find((p) => p.id === id);

/**
 * Decide la nota objetivo para una frecuencia.
 * @param {number} freq
 * @param {{mode: 'charango'|'chromatic', tuning?: {courses: number[]}, selectedPeg?: string|null, a4?: number}} opts
 * @returns {{target: number, cents: number, pegIds: string[]}}
 */
export function evaluate(freq, { mode, tuning = STANDARD, selectedPeg = null, a4 = 440 }) {
  const m = freqToMidi(freq, a4);
  const pegs = pegsFor(tuning);
  let target;
  let pegIds = [];
  if (mode === 'chromatic') {
    target = Math.round(m);
  } else if (selectedPeg) {
    target = pegs.find((p) => p.id === selectedPeg).midi;
    pegIds = [selectedPeg];
  } else {
    target = targetMidisFor(tuning).reduce((a, b) => (Math.abs(m - b) < Math.abs(m - a) ? b : a));
    pegIds = pegs.filter((p) => p.midi === target).map((p) => p.id);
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
