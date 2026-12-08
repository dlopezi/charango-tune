import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PEGS, TARGET_MIDIS, evaluate, classify, hint, InTuneTracker, pegById } from '../../app/js/tuning.js';
import { midiToFreq } from '../../app/js/notes.js';

test('el charango tiene 10 cuerdas en 5 órdenes de a pares', () => {
  assert.equal(PEGS.length, 10);
  assert.equal(new Set(PEGS.map((p) => p.id)).size, 10);
  for (let c = 1; c <= 5; c++) assert.equal(PEGS.filter((p) => p.course === c).length, 2);
  assert.equal(PEGS.filter((p) => p.side === 'L').length, 5);
});

test('afinación estándar G4 C5 E5 A4 E5 con Mi4 octavado en la 3ª', () => {
  const byCourse = (c) =>
    PEGS.filter((p) => p.course === c)
      .map((p) => p.midi)
      .sort();
  assert.deepEqual(byCourse(5), [67, 67]);
  assert.deepEqual(byCourse(4), [72, 72]);
  assert.deepEqual(byCourse(3), [64, 76]);
  assert.deepEqual(byCourse(2), [69, 69]);
  assert.deepEqual(byCourse(1), [76, 76]);
  assert.deepEqual(TARGET_MIDIS, [64, 67, 69, 72, 76]);
});

test('modo automático elige la cuerda más cercana', () => {
  const r = evaluate(midiToFreq(67) * 1.01, { mode: 'charango' });
  assert.equal(r.target, 67);
  assert.deepEqual(r.pegIds.sort(), ['5a', '5b']);
  assert.ok(r.cents > 15 && r.cents < 20);
});

test('modo automático: Mi5 marca la 1ª y la 3ª orden', () => {
  const r = evaluate(midiToFreq(76), { mode: 'charango' });
  assert.deepEqual(r.pegIds.sort(), ['1a', '1b', '3a']);
});

test('modo manual compara contra la clavija elegida aunque esté lejos', () => {
  const r = evaluate(midiToFreq(67), { mode: 'charango', selectedPeg: '4a' });
  assert.equal(r.target, 72);
  assert.deepEqual(r.pegIds, ['4a']);
  assert.ok(Math.abs(r.cents + 500) < 1e-6);
});

test('modo cromático redondea a la nota más cercana', () => {
  const r = evaluate(midiToFreq(70) * 2 ** (30 / 1200), { mode: 'chromatic' });
  assert.equal(r.target, 70);
  assert.deepEqual(r.pegIds, []);
});

test('usa la referencia de La4 configurada', () => {
  const r = evaluate(432, { mode: 'charango', a4: 432 });
  assert.equal(r.target, 69);
  assert.ok(Math.abs(r.cents) < 1e-9);
});

test('classify y hint', () => {
  assert.equal(classify(0), 'in-tune');
  assert.equal(classify(-5), 'in-tune');
  assert.equal(classify(12), 'close');
  assert.equal(classify(-40), 'off');
  assert.equal(hint(2), '¡Afinado!');
  assert.equal(hint(-20), 'Tensá la cuerda ↑');
  assert.equal(hint(20), 'Aflojá la cuerda ↓');
  assert.equal(hint(-80), 'Muy bajo: tensá ↑');
  assert.equal(hint(80), 'Muy alto: aflojá ↓');
});

test('InTuneTracker confirma después de sostener la nota', () => {
  const t = new InTuneTracker(400);
  assert.equal(t.update('G', 1, 0), false);
  assert.equal(t.update('G', 2, 200), false);
  assert.equal(t.update('G', -1, 401), true);
  assert.equal(t.update('G', 0, 900), false, 'dispara una sola vez');
});

test('InTuneTracker se reinicia si se desafina o cambia de nota', () => {
  const t = new InTuneTracker(400);
  t.update('G', 0, 0);
  t.update('G', 30, 300);
  assert.equal(t.update('G', 0, 450), false);
  assert.equal(t.update('A', 0, 900), false);
  assert.equal(t.update('A', 0, 1300), true);
});

test('pegById', () => {
  assert.equal(pegById('3b').midi, 64);
  assert.equal(pegById('zz'), undefined);
});

// ---- Afinación como dato ----
import { STANDARD, pegsFor, targetMidisFor } from '../../app/js/tuning.js';

test('la estándar se define por sus 5 órdenes, de la 5ª a la 1ª', () => {
  assert.deepEqual(STANDARD.courses, [67, 72, 76, 69, 76]);
});

test('pegsFor deriva las 10 clavijas de la estándar igual que antes', () => {
  const byId = Object.fromEntries(pegsFor(STANDARD).map((p) => [p.id, p]));
  assert.equal(Object.keys(byId).length, 10);
  assert.deepEqual(
    ['5a', '5b', '4a', '4b', '3a', '3b', '2a', '2b', '1a', '1b'].map((id) => byId[id].midi),
    [67, 67, 72, 72, 76, 64, 69, 69, 76, 76],
  );
  assert.deepEqual(byId['3b'], { id: '3b', side: 'R', row: 0, course: 3, midi: 64 });
});

test('la octavada de la 3ª orden sigue a su par en cualquier afinación', () => {
  const pegs = pegsFor({ id: 'x', courses: [65, 70, 74, 67, 74] });
  assert.equal(pegs.find((p) => p.id === '3a').midi, 74);
  assert.equal(pegs.find((p) => p.id === '3b').midi, 62);
});

test('targetMidisFor lista las notas distintas de una afinación', () => {
  assert.deepEqual(targetMidisFor(STANDARD), [64, 67, 69, 72, 76]);
});

test('evaluate compara contra la afinación que recibe', () => {
  const tuning = { id: 'x', courses: [65, 70, 74, 67, 74] };
  const r = evaluate(midiToFreq(67), { mode: 'charango', tuning });
  assert.equal(r.target, 67);
  assert.deepEqual(r.pegIds.sort(), ['2a', '2b']);
  const manual = evaluate(midiToFreq(67), { mode: 'charango', tuning, selectedPeg: '3b' });
  assert.equal(manual.target, 62);
});

// ---- Afinaciones predefinidas ----
import { ONE_STEP_DOWN, TUNINGS, tuningById } from '../../app/js/tuning.js';

test('un tono abajo es Fa4 Sib4 Re5 Sol4 Re5 con Re4 octavado', () => {
  assert.deepEqual(ONE_STEP_DOWN.courses, [65, 70, 74, 67, 74]);
  assert.equal(pegsFor(ONE_STEP_DOWN).find((p) => p.id === '3b').midi, 62);
});

test('las predefinidas son estándar y un tono abajo, en ese orden', () => {
  assert.deepEqual(
    TUNINGS.map((t) => t.name),
    ['Estándar', 'Un tono abajo'],
  );
});

test('tuningById vuelve a la estándar si el id no existe', () => {
  assert.equal(tuningById('un-tono-abajo'), ONE_STEP_DOWN);
  assert.equal(tuningById('nada'), STANDARD);
  assert.equal(tuningById(undefined), STANDARD);
});

// ---- Afinación personalizada ----
import { customFrom, shiftCourse, canShift, parseCustom, MAX_SHIFT } from '../../app/js/tuning.js';

test('la personalizada arranca copiando la afinación dada', () => {
  const c = customFrom(ONE_STEP_DOWN);
  assert.equal(c.id, 'personalizada');
  assert.equal(c.name, 'Personalizada');
  assert.deepEqual(c.courses, [65, 70, 74, 67, 74]);
});

test('shiftCourse mueve una orden de a medio tono sin tocar las demás', () => {
  const c = shiftCourse(customFrom(STANDARD), 1, -2);
  assert.deepEqual(c.courses, [67, 72, 76, 69, 74]);
  assert.equal(pegsFor(shiftCourse(c, 3, 1)).find((p) => p.id === '3b').midi, 65);
});

test('cada orden se limita a ±5 semitonos de la estándar', () => {
  assert.equal(MAX_SHIFT, 5);
  let c = customFrom(STANDARD);
  for (let i = 0; i < 8; i++) c = shiftCourse(c, 5, 1);
  assert.equal(c.courses[0], 72);
  assert.equal(canShift(c, 5, 1), false);
  assert.equal(canShift(c, 5, -1), true);
  let d = customFrom(STANDARD);
  for (let i = 0; i < 8; i++) d = shiftCourse(d, 2, -1);
  assert.equal(d.courses[3], 64);
  assert.equal(canShift(d, 2, -1), false);
});

test('parseCustom valida lo guardado y descarta lo inválido', () => {
  assert.deepEqual(parseCustom([65, 70, 74, 67, 74]).courses, [65, 70, 74, 67, 74]);
  assert.equal(parseCustom(null), null);
  assert.equal(parseCustom([67, 72]), null);
  assert.equal(parseCustom([67, 72, 76, 69, 99]), null);
  assert.equal(parseCustom(['a', 72, 76, 69, 76]), null);
});
