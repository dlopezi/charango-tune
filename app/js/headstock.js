/** Dibujo SVG interactivo del clavijero del charango. */
import { noteName, scientificName } from './notes.js';

const NS = 'http://www.w3.org/2000/svg';

// Posición de cada cuerda en la cejuela: órdenes 5→1 de izquierda a derecha, en pares.
const NUT_X = {
  '5a': 108,
  '5b': 116,
  '4a': 132,
  '4b': 140,
  '3a': 156,
  '3b': 164,
  '2a': 180,
  '2b': 188,
  '1a': 204,
  '1b': 212,
};
const NUT_Y = 330;
const rowY = (row) => 66 + row * 56;

function el(tag, attrs = {}, parent) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (parent) parent.appendChild(node);
  return node;
}

/**
 * @param {SVGSVGElement} svg
 * @param {ReadonlyArray<{id:string, side:'L'|'R', row:number, course:number, midi:number}>} pegs
 * @param {(id: string) => void} onPick
 */
export function createHeadstock(svg, pegs, onPick) {
  svg.setAttribute('viewBox', '0 0 320 360');
  const defs = el('defs', {}, svg);
  const wood = el('linearGradient', { id: 'hs-wood', x1: 0, x2: 1 }, defs);
  el('stop', { offset: 0, 'stop-color': '#5e3a21' }, wood);
  el('stop', { offset: 0.5, 'stop-color': '#8a5a35' }, wood);
  el('stop', { offset: 1, 'stop-color': '#5e3a21' }, wood);

  el('rect', { x: 104, y: 336, width: 112, height: 24, fill: '#3d2818' }, svg);
  el(
    'path',
    { d: 'M88,42 C110,6 140,24 160,10 C180,24 210,6 232,42 L222,334 L98,334 Z', fill: 'url(#hs-wood)' },
    svg,
  );
  el('rect', { x: 98, y: 326, width: 124, height: 11, rx: 2, fill: '#e8dcc6' }, svg);

  const nodes = {};
  for (const p of pegs) {
    const y = rowY(p.row);
    const left = p.side === 'L';
    const post = left ? 116 : 204;
    const knob = left ? 40 : 280;
    el('line', { x1: left ? 66 : 254, y1: y, x2: left ? 96 : 224, y2: y, class: 'hs-shaft' }, svg);
    el('circle', { cx: post, cy: y, r: 6, class: 'hs-post' }, svg);
    const string = el('line', { x1: post, y1: y, x2: NUT_X[p.id], y2: NUT_Y + 2, class: 'string' }, svg);

    const label = `${p.course}ª orden, ${noteName(p.midi)} ${scientificName(p.midi)}`;
    const g = el(
      'g',
      { class: 'peg', role: 'button', tabindex: 0, 'aria-label': label, 'data-peg': p.id },
      svg,
    );
    el('title', {}, g).textContent = label;
    el('circle', { class: 'badge', cx: knob, cy: y, r: 24 }, g);
    el('text', { class: 'name', x: knob, y: y + 1 }, g).textContent = noteName(p.midi);
    el('text', { class: 'oct', x: knob, y: y + 13 }, g).textContent = scientificName(p.midi);
    const check = el('g', { class: 'check' }, g);
    el('circle', { cx: knob + 17, cy: y - 17, r: 8 }, check);
    el('path', { d: `M${knob + 13},${y - 17} l3,3 l5,-6` }, check);

    g.addEventListener('click', () => onPick(p.id));
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onPick(p.id);
      }
    });
    nodes[p.id] = { g, string };
  }

  return {
    /** @param {{selected: string|null, detected: string[], tuned: Set<string>}} state */
    render({ selected, detected, tuned }) {
      for (const [id, { g, string }] of Object.entries(nodes)) {
        const isSel = id === selected;
        const isDet = detected.includes(id);
        g.classList.toggle('selected', isSel);
        g.classList.toggle('detected', isDet && !isSel);
        g.classList.toggle('tuned', tuned.has(id));
        g.setAttribute('aria-pressed', String(isSel));
        string.classList.toggle('active', isSel || isDet);
        string.classList.toggle('tuned', tuned.has(id) && !(isSel || isDet));
      }
    },
    flash(id) {
      const g = nodes[id]?.g;
      if (!g) return;
      g.classList.add('playing');
      setTimeout(() => g.classList.remove('playing'), 450);
    },
  };
}
