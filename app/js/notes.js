/** Utilidades de notas musicales (MIDI ⇄ frecuencia, nombres en español). */

export const DEFAULT_A4 = 440;

const NAMES = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];
const LETTERS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

const pc = (midi) => ((Math.round(midi) % 12) + 12) % 12;

/** Frecuencia en Hz de una nota MIDI (69 = La4). */
export function midiToFreq(midi, a4 = DEFAULT_A4) {
  return a4 * 2 ** ((midi - 69) / 12);
}

/** Nota MIDI (con decimales) de una frecuencia en Hz. */
export function freqToMidi(freq, a4 = DEFAULT_A4) {
  return 69 + 12 * Math.log2(freq / a4);
}

/** Nombre solfeo: 67 → "Sol". */
export function noteName(midi) {
  return NAMES[pc(midi)];
}

/** Notación científica: 67 → "G4". */
export function scientificName(midi) {
  const m = Math.round(midi);
  return `${LETTERS[pc(m)]}${Math.floor(m / 12) - 1}`;
}

/** Distancia en cents de una frecuencia respecto de una nota MIDI objetivo. */
export function centsFrom(freq, targetMidi, a4 = DEFAULT_A4) {
  return (freqToMidi(freq, a4) - targetMidi) * 100;
}
