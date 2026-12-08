/** Tono de referencia: síntesis aditiva con caída tipo cuerda pulsada. */

/**
 * Genera las muestras de una nota pulsada con afinación exacta.
 * @returns {Float32Array}
 */
export function renderPluck(freq, sampleRate, duration = 1.8, peak = 0.35) {
  const out = new Float32Array(Math.floor(sampleRate * duration));
  const attack = 0.004 * sampleRate;
  let max = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / sampleRate;
    let v = 0;
    for (let k = 1; k <= 8 && freq * k < sampleRate / 2; k++) {
      v += k ** -1.3 * Math.exp(-t * (1.6 + 0.9 * k)) * Math.sin(2 * Math.PI * freq * k * t);
    }
    v *= Math.min(1, i / attack);
    out[i] = v;
    max = Math.max(max, Math.abs(v));
  }
  if (max > 0) for (let i = 0; i < out.length; i++) out[i] *= peak / max;
  return out;
}

/** Reproduce la nota en un AudioContext. Devuelve la duración en ms. */
export function playPluck(ctx, freq, duration = 1.8) {
  const data = renderPluck(freq, ctx.sampleRate, duration);
  const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
  buffer.getChannelData(0).set(data);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(ctx.destination);
  src.start();
  return duration * 1000;
}
