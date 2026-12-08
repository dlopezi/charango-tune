// Afinador de charango: detección de tono con YIN sobre el micrófono.
const A4 = 440;
const NOTE_NAMES = ['Do','Do#','Re','Re#','Mi','Fa','Fa#','Sol','Sol#','La','La#','Si'];
const NOTE_LETTERS = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const midiToFreq = m => A4 * Math.pow(2, (m - 69) / 12);
const freqToMidi = f => 69 + 12 * Math.log2(f / A4);
const nameOf = m => NOTE_NAMES[((m % 12) + 12) % 12];
const letterOf = m => NOTE_LETTERS[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

// Afinación estándar G4 C5 E5 A4 E5. 10 cuerdas en 5 órdenes; la 3ª lleva un Mi4 octavado.
// Clavijas: 5 por lado, de arriba hacia abajo (cada lado sirve a las cuerdas de su mitad).
const PEGS = [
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
];
// Posición de cada cuerda en la cejuela (órdenes 5→1 de izquierda a derecha, en pares).
const NUT_X = { '5a':108, '5b':116, '4a':132, '4b':140, '3a':156, '3b':164, '2a':180, '2b':188, '1a':204, '1b':212 };
const TARGET_MIDIS = [...new Set(PEGS.map(p => p.midi))];

const $ = id => document.getElementById(id);
const els = { bubble: $('bubble'), note: $('note'), status: $('status'), freq: $('freq'), ticks: $('ticks'),
  start: $('start'), head: $('head'), chromInfo: $('chromatic-info'), svg: $('headstock'),
  auto: $('auto'), reset: $('reset'), modeCh: $('mode-charango'), modeCr: $('mode-chromatic') };

let mode = 'charango';
let selected = null;        // id de clavija elegida (modo manual)
let ctx = null;             // AudioContext compartido (micrófono + tono de referencia)
let mic = null;
let muteUntil = 0;          // no detectar mientras suena el tono de referencia
const tuned = new Set();
const pegEls = {}, stringEls = {};

// ---- Escala del medidor ----
for (let c = -50; c <= 50; c += 5) {
  const i = document.createElement('i');
  if (c === 0) i.className = 'zero'; else if (c % 25 === 0) i.className = 'mid';
  els.ticks.appendChild(i);
}

// ---- Clavijero (SVG) ----
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};
(function drawHeadstock() {
  const s = els.svg;
  const defs = svgEl('defs', {}, s);
  const g = svgEl('linearGradient', { id: 'wood', x1: 0, x2: 1 }, defs);
  svgEl('stop', { offset: '0', 'stop-color': '#6b4226' }, g);
  svgEl('stop', { offset: '.5', 'stop-color': '#8a5a35' }, g);
  svgEl('stop', { offset: '1', 'stop-color': '#6b4226' }, g);
  // mástil, pala y cejuela
  svgEl('rect', { x: 104, y: 350, width: 112, height: 30, fill: '#3d2818' }, s);
  svgEl('path', { d: 'M88,48 C110,10 140,30 160,14 C180,30 210,10 232,48 L222,344 L98,344 Z', fill: 'url(#wood)' }, s);
  svgEl('rect', { x: 98, y: 340, width: 124, height: 12, rx: 2, fill: '#e8dcc6' }, s);
  const rowY = r => 74 + r * 58;
  for (const p of PEGS) {
    const y = rowY(p.row), L = p.side === 'L';
    const post = L ? 116 : 204, knob = L ? 40 : 280;
    // eje de la clavija
    svgEl('line', { x1: L ? 70 : 250, y1: y, x2: L ? 96 : 224, y2: y, stroke: '#b9b0a4', 'stroke-width': 5, 'stroke-linecap': 'round' }, s);
    svgEl('circle', { cx: post, cy: y, r: 6, fill: '#cfc6b8', stroke: '#5a4a3a', 'stroke-width': 1.5 }, s);
    stringEls[p.id] = svgEl('line', { class: 'string', x1: post, y1: y, x2: NUT_X[p.id], y2: 346 }, s);
    // botón con la nota
    const peg = svgEl('g', { class: 'peg', role: 'button', 'aria-label': `${p.course}ª orden, ${nameOf(p.midi)} ${letterOf(p.midi)}` }, s);
    svgEl('circle', { class: 'badge', cx: knob, cy: y, r: 24 }, peg);
    const t = svgEl('text', { class: 'name', x: knob, y: y + 1 }, peg); t.textContent = nameOf(p.midi);
    const o = svgEl('text', { class: 'oct', x: knob, y: y + 13 }, peg); o.textContent = letterOf(p.midi);
    const ck = svgEl('g', { class: 'check' }, peg);
    svgEl('circle', { cx: knob + 17, cy: y - 17, r: 8 }, ck);
    svgEl('path', { d: `M${knob + 13},${y - 17} l3,3 l5,-6` }, ck);
    peg.addEventListener('click', () => pickPeg(p.id));
    pegEls[p.id] = peg;
  }
})();

function pickPeg(id) {
  selected = id;
  els.auto.checked = false;
  renderPegs();
  playReference(PEGS.find(p => p.id === id));
}

els.auto.onchange = () => { if (els.auto.checked) selected = null; renderPegs(); };
els.reset.onclick = () => { tuned.clear(); renderPegs(); };

let detectedIds = [];
function renderPegs() {
  for (const p of PEGS) {
    const peg = pegEls[p.id], str = stringEls[p.id];
    const isSel = p.id === selected, isDet = detectedIds.includes(p.id), isTuned = tuned.has(p.id);
    peg.classList.toggle('selected', isSel);
    peg.classList.toggle('detected', isDet && !isSel);
    peg.classList.toggle('tuned', isTuned);
    str.classList.toggle('active', isSel || isDet);
    str.classList.toggle('tuned', isTuned && !(isSel || isDet));
  }
}

function setMode(m) {
  mode = m;
  els.modeCh.classList.toggle('active', m === 'charango');
  els.modeCr.classList.toggle('active', m === 'chromatic');
  els.head.classList.toggle('hidden', m !== 'charango');
  els.chromInfo.classList.toggle('hidden', m === 'charango');
  clearDisplay();
}
els.modeCh.onclick = () => setMode('charango');
els.modeCr.onclick = () => setMode('chromatic');

// ---- Audio ----
function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Tono de referencia: síntesis aditiva con caída tipo cuerda pulsada (afinación exacta).
function playReference(peg) {
  const c = getCtx(), f = midiToFreq(peg.midi), sr = c.sampleRate, dur = 1.8;
  const buf = c.createBuffer(1, Math.floor(sr * dur), sr), out = buf.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / sr; let v = 0;
    for (let k = 1; k <= 8; k++) {
      if (f * k > sr / 2) break;
      v += Math.pow(k, -1.3) * Math.exp(-t * (1.6 + 0.9 * k)) * Math.sin(2 * Math.PI * f * k * t);
    }
    v *= Math.min(1, t / 0.004);
    out[i] = v; peak = Math.max(peak, Math.abs(v));
  }
  for (let i = 0; i < out.length; i++) out[i] *= 0.35 / peak;
  const src = c.createBufferSource(); src.buffer = buf; src.connect(c.destination); src.start();
  muteUntil = performance.now() + dur * 1000;
  const el = pegEls[peg.id];
  el.classList.add('playing');
  setTimeout(() => el.classList.remove('playing'), 500);
}

// ---- Detección de tono (YIN) ----
function yin(buf, sampleRate, threshold = 0.12) {
  const half = Math.floor(buf.length / 2);
  const minTau = Math.floor(sampleRate / 1200);
  const maxTau = Math.min(half, Math.floor(sampleRate / 70));
  const d = new Float32Array(maxTau + 1);
  for (let tau = 1; tau <= maxTau; tau++) {
    let sum = 0;
    for (let i = 0; i < half; i++) { const x = buf[i] - buf[i + tau]; sum += x * x; }
    d[tau] = sum;
  }
  let running = 0; d[0] = 1;
  for (let tau = 1; tau <= maxTau; tau++) { running += d[tau]; d[tau] = d[tau] * tau / (running || 1); }
  let tau = -1;
  for (let t = minTau; t <= maxTau; t++) {
    if (d[t] < threshold) { while (t + 1 <= maxTau && d[t + 1] < d[t]) t++; tau = t; break; }
  }
  if (tau < 0) return null;
  const x0 = d[tau - 1] ?? d[tau], x2 = d[tau + 1] ?? d[tau];
  const denom = 2 * (2 * d[tau] - x2 - x0);
  const better = denom ? tau + (x2 - x0) / denom : tau;
  return { freq: sampleRate / better, clarity: 1 - d[tau] };
}
function rms(buf) { let s = 0; for (const v of buf) s += v * v; return Math.sqrt(s / buf.length); }

// ---- Mostrar resultado ----
const history = [];
let lastTarget = null, inTuneFrames = 0;

function clearDisplay() {
  els.note.textContent = '–';
  els.bubble.className = 'bubble'; els.bubble.style.left = '50%';
  els.status.className = 'status';
  els.status.textContent = mic ? 'Tocá una cuerda' : 'Activá el micrófono para empezar';
  els.freq.innerHTML = '&nbsp;';
  detectedIds = []; renderPegs();
}

function show(freq) {
  history.push(freq); if (history.length > 5) history.shift();
  const f = [...history].sort((a, b) => a - b)[Math.floor(history.length / 2)];
  const m = freqToMidi(f);
  let target;
  if (mode === 'charango') {
    if (selected) target = PEGS.find(p => p.id === selected).midi;
    else target = TARGET_MIDIS.reduce((a, b) => Math.abs(m - b) < Math.abs(m - a) ? b : a);
  } else {
    target = Math.round(m);
  }

  const cents = Math.round((m - target) * 100);
  const abs = Math.abs(cents);
  const cls = abs <= 5 ? 'in-tune' : abs <= 15 ? 'close' : 'off';
  const pos = 50 + Math.max(-50, Math.min(50, cents));

  els.note.innerHTML = `${nameOf(target)}<sub>${letterOf(target)}</sub>`;
  els.bubble.className = 'bubble ' + cls;
  els.bubble.style.left = pos + '%';
  els.status.className = 'status ' + cls;
  els.status.textContent = abs <= 5 ? '¡Afinado!'
    : cents < 0 ? (abs > 50 ? 'Muy bajo: tensá ↑' : 'Tensá la cuerda ↑')
    : (abs > 50 ? 'Muy alto: aflojá ↓' : 'Aflojá la cuerda ↓');
  els.freq.textContent = `${f.toFixed(1)} Hz · ${cents > 0 ? '+' : ''}${cents} cents`;

  if (mode === 'charango') {
    detectedIds = selected ? [] : PEGS.filter(p => p.midi === target).map(p => p.id);
    if (target !== lastTarget) { inTuneFrames = 0; lastTarget = target; }
    inTuneFrames = abs <= 5 ? inTuneFrames + 1 : 0;
    if (inTuneFrames === 20) {
      (selected ? [selected] : detectedIds).forEach(id => tuned.add(id));
      if (navigator.vibrate) navigator.vibrate(60);
    }
    renderPegs();
  }
}

// ---- Micrófono ----
async function start() {
  try {
    const c = getCtx();
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const src = c.createMediaStreamSource(stream);
    const analyser = c.createAnalyser();
    analyser.fftSize = 4096;
    src.connect(analyser);
    mic = { stream, src, analyser, buf: new Float32Array(analyser.fftSize), silent: 0 };
    els.start.textContent = 'Detener'; els.start.classList.add('on');
    clearDisplay();
    loop();
  } catch (e) {
    els.status.className = 'status off';
    els.status.textContent = 'No se pudo usar el micrófono';
    els.freq.textContent = 'Revisá los permisos del navegador (requiere https).';
  }
}

function stop() {
  mic.stream.getTracks().forEach(t => t.stop());
  mic.src.disconnect(); mic = null; history.length = 0;
  els.start.textContent = 'Activar micrófono'; els.start.classList.remove('on');
  clearDisplay();
}

function loop() {
  if (!mic) return;
  if (performance.now() >= muteUntil) {
    mic.analyser.getFloatTimeDomainData(mic.buf);
    const r = rms(mic.buf) > 0.01 ? yin(mic.buf, ctx.sampleRate) : null;
    if (r && r.clarity > 0.85 && r.freq > 70 && r.freq < 1200) { mic.silent = 0; show(r.freq); }
    else if (++mic.silent > 45) { history.length = 0; inTuneFrames = 0; clearDisplay(); mic.silent = 0; }
  }
  requestAnimationFrame(loop);
}

els.start.onclick = () => (mic ? stop() : start());
setMode('charango');
