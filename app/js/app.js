/** Punto de entrada: conecta la interfaz con el afinador. */
import { DEFAULT_A4, midiToFreq, noteName, scientificName } from './notes.js';
import {
  TUNINGS,
  tuningById,
  CUSTOM_ID,
  customFrom,
  shiftCourse,
  canShift,
  parseCustom,
  pegsFor,
  pegById,
  evaluate,
  classify,
  hint,
  InTuneTracker,
} from './tuning.js';
import { playPluck } from './synth.js';
import { Tuner, MicUnavailableError } from './tuner.js';
import { createHeadstock } from './headstock.js';
import * as prefs from './storage.js';

const A4_MIN = 415;
const A4_MAX = 466;

const $ = (id) => document.getElementById(id);
const ui = {
  bubble: $('bubble'),
  note: $('note'),
  status: $('status'),
  freq: $('freq'),
  ticks: $('ticks'),
  mic: $('mic'),
  head: $('head'),
  chromInfo: $('chromatic-info'),
  auto: $('auto'),
  reset: $('reset'),
  modes: document.querySelectorAll('[data-mode]'),
  a4: $('a4'),
  a4Down: $('a4-down'),
  a4Up: $('a4-up'),
  tuning: $('tuning'),
  customEditor: $('custom-editor'),
};

const state = {
  mode: prefs.load('mode', 'charango'),
  a4: prefs.load('a4', DEFAULT_A4),
  custom: parseCustom(prefs.load('custom', null)),
  tuning: null,
  selected: null,
  detected: [],
  tuned: new Set(),
  displayCents: 0,
};

let audioCtx = null;
function getContext() {
  audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

// ---------- Escala ----------
for (let c = -50; c <= 50; c += 5) {
  const tick = document.createElement('i');
  if (c === 0) tick.className = 'zero';
  else if (c % 25 === 0) tick.className = 'mid';
  ui.ticks.appendChild(tick);
}

// ---------- Clavijero ----------
state.tuning = tuningFromId(prefs.load('tuning', null));
const headstock = createHeadstock($('headstock'), pegsFor(state.tuning), pickPeg);
const tracker = new InTuneTracker(400);

function renderPegs() {
  headstock.render(state);
}

function pickPeg(id) {
  state.selected = id;
  ui.auto.checked = false;
  tracker.reset();
  renderPegs();
  try {
    const ms = playPluck(getContext(), midiToFreq(pegById(id, state.tuning).midi, state.a4));
    tuner.muteFor(ms * 0.8);
    headstock.flash(id);
  } catch {
    /* sin audio: la selección igual funciona */
  }
}

// ---------- Afinación ----------
const CUSTOM_OPTION = { id: CUSTOM_ID, name: 'Personalizada' };
ui.tuning.innerHTML = [...TUNINGS, CUSTOM_OPTION]
  .map((t) => `<option value="${t.id}">${t.name}</option>`)
  .join('');

function tuningFromId(id) {
  if (id !== CUSTOM_ID) return tuningById(id);
  state.custom ??= customFrom(state.tuning ?? tuningById(null));
  return state.custom;
}

function renderCustomEditor() {
  const t = state.tuning;
  ui.customEditor.hidden = t.id !== CUSTOM_ID;
  if (ui.customEditor.hidden) return;
  ui.customEditor.innerHTML = [5, 4, 3, 2, 1]
    .map((course) => {
      const midi = t.courses[5 - course];
      return `<div class="course-row" data-course="${course}">
        <span class="course-label">${course}ª orden</span>
        <button data-shift="-1" aria-label="Bajar ${course}ª orden" ${canShift(t, course, -1) ? '' : 'disabled'}>−</button>
        <span class="course-note" aria-live="polite">${noteName(midi)} ${scientificName(midi)}</span>
        <button data-shift="1" aria-label="Subir ${course}ª orden" ${canShift(t, course, 1) ? '' : 'disabled'}>+</button>
      </div>`;
    })
    .join('');
}

ui.customEditor.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-shift]');
  if (!btn) return;
  const course = Number(btn.closest('[data-course]').dataset.course);
  state.custom = shiftCourse(state.tuning, course, Number(btn.dataset.shift));
  prefs.save('custom', state.custom.courses);
  setTuning(state.custom);
  ui.customEditor
    .querySelector(`[data-course="${course}"] button[data-shift="${btn.dataset.shift}"]`)
    ?.focus();
});

function setTuning(tuning) {
  state.tuning = tuning;
  prefs.save('tuning', tuning.id);
  if (tuning.id === CUSTOM_ID) prefs.save('custom', tuning.courses);
  ui.tuning.value = tuning.id;
  headstock.setPegs(pegsFor(tuning));
  renderCustomEditor();
  state.tuned.clear();
  state.selected = null;
  ui.auto.checked = true;
  tracker.reset();
  showIdle();
}
ui.tuning.addEventListener('change', () => setTuning(tuningFromId(ui.tuning.value)));

ui.auto.addEventListener('change', () => {
  if (ui.auto.checked) state.selected = null;
  tracker.reset();
  renderPegs();
});
ui.reset.addEventListener('click', () => {
  state.tuned.clear();
  renderPegs();
});

// ---------- Modo ----------
function setMode(mode) {
  state.mode = mode;
  prefs.save('mode', mode);
  ui.modes.forEach((b) => {
    const on = b.dataset.mode === mode;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', String(on));
  });
  ui.head.hidden = mode !== 'charango';
  ui.chromInfo.hidden = mode === 'charango';
  tracker.reset();
  showIdle();
}
ui.modes.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));

// ---------- Calibración ----------
function setA4(v) {
  state.a4 = Math.min(A4_MAX, Math.max(A4_MIN, v));
  prefs.save('a4', state.a4);
  ui.a4.textContent = `${state.a4} Hz`;
  ui.a4Down.disabled = state.a4 <= A4_MIN;
  ui.a4Up.disabled = state.a4 >= A4_MAX;
}
ui.a4Down.addEventListener('click', () => setA4(state.a4 - 1));
ui.a4Up.addEventListener('click', () => setA4(state.a4 + 1));

// ---------- Pantalla ----------
function setStatus(text, cls = '') {
  if (ui.status.textContent !== text) ui.status.textContent = text;
  ui.status.className = `status ${cls}`;
}

function showIdle() {
  ui.note.textContent = '–';
  ui.bubble.className = 'bubble';
  ui.bubble.style.setProperty('--pos', '50%');
  ui.freq.textContent = ' ';
  state.displayCents = 0;
  state.detected = [];
  setStatus(tuner?.running ? 'Tocá una cuerda' : 'Activá el micrófono para empezar');
  renderPegs();
}

function showPitch(freq) {
  const { target, cents, pegIds } = evaluate(freq, {
    mode: state.mode,
    tuning: state.tuning,
    selectedPeg: state.selected,
    a4: state.a4,
  });
  // Suavizado visual de la burbuja.
  state.displayCents += (cents - state.displayCents) * 0.4;
  const shown = Math.round(state.displayCents);
  const cls = classify(cents);

  ui.note.innerHTML = `${noteName(target)}<sub>${scientificName(target)}</sub>`;
  ui.bubble.className = `bubble ${cls}`;
  ui.bubble.style.setProperty('--pos', `${50 + Math.max(-50, Math.min(50, shown))}%`);
  setStatus(hint(cents), cls);
  ui.freq.textContent = `${freq.toFixed(1)} Hz · ${cents > 0 ? '+' : ''}${Math.round(cents)} cents`;

  if (state.mode === 'charango') {
    state.detected = state.selected ? [] : pegIds;
    if (tracker.update(`${target}:${state.selected ?? 'auto'}`, cents, performance.now())) {
      pegIds.forEach((id) => state.tuned.add(id));
      navigator.vibrate?.(60);
    }
    renderPegs();
  }
}

// ---------- Micrófono ----------
const tuner = new Tuner({ getContext, onPitch: showPitch, onSilence: showIdle });
let wakeLock = null;

async function keepAwake() {
  try {
    wakeLock = await navigator.wakeLock?.request('screen');
  } catch {
    wakeLock = null;
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && tuner.running) keepAwake();
});

async function startMic() {
  ui.mic.disabled = true;
  try {
    await tuner.start();
    ui.mic.textContent = 'Detener';
    ui.mic.classList.add('on');
    keepAwake();
    showIdle();
  } catch (err) {
    const denied = err?.name === 'NotAllowedError';
    setStatus(err instanceof MicUnavailableError ? err.message : 'No se pudo usar el micrófono', 'off');
    ui.freq.textContent = denied
      ? 'Dale permiso al micrófono en la configuración del navegador.'
      : 'Revisá que haya un micrófono disponible.';
  } finally {
    ui.mic.disabled = false;
  }
}

function stopMic() {
  tuner.stop();
  wakeLock?.release();
  wakeLock = null;
  ui.mic.textContent = 'Activar micrófono';
  ui.mic.classList.remove('on');
  showIdle();
}

ui.mic.addEventListener('click', () => (tuner.running ? stopMic() : startMic()));

// ---------- Inicio ----------
setA4(state.a4);
setTuning(state.tuning);
setMode(state.mode);

if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
