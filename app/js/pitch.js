/**
 * Detección de frecuencia fundamental con el algoritmo YIN
 * (de Cheveigné & Kawahara, 2002), más utilidades de señal.
 */

export const MIN_FREQ = 70;
export const MAX_FREQ = 1200;

/**
 * @param {Float32Array} buf  muestras en el dominio del tiempo
 * @param {number} sampleRate
 * @param {{threshold?: number, minFreq?: number, maxFreq?: number}} [opts]
 * @returns {{freq: number, clarity: number} | null}
 */
export function detectPitch(buf, sampleRate, opts = {}) {
  const { threshold = 0.12, minFreq = MIN_FREQ, maxFreq = MAX_FREQ } = opts;
  const half = Math.floor(buf.length / 2);
  const minTau = Math.max(2, Math.floor(sampleRate / maxFreq));
  const maxTau = Math.min(half - 1, Math.ceil(sampleRate / minFreq));
  if (maxTau <= minTau) return null;

  // 1-2. Función de diferencia.
  const d = new Float32Array(maxTau + 2);
  for (let tau = 1; tau <= maxTau + 1; tau++) {
    let sum = 0;
    for (let i = 0; i < half; i++) {
      const x = buf[i] - buf[i + tau];
      sum += x * x;
    }
    d[tau] = sum;
  }

  // 3. Diferencia normalizada acumulada.
  d[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= maxTau + 1; tau++) {
    running += d[tau];
    d[tau] = running === 0 ? 1 : (d[tau] * tau) / running;
  }

  // 4. Primer mínimo bajo el umbral.
  let tau = -1;
  for (let t = minTau; t <= maxTau; t++) {
    if (d[t] < threshold) {
      while (t + 1 <= maxTau && d[t + 1] < d[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau < 0) return null;

  // 5. Interpolación parabólica para precisión sub-muestra.
  const x0 = d[tau - 1];
  const x1 = d[tau];
  const x2 = d[tau + 1];
  const denom = x0 + x2 - 2 * x1;
  const shift = denom !== 0 ? (x0 - x2) / (2 * denom) : 0;
  const period = tau + (Math.abs(shift) < 1 ? shift : 0);

  return { freq: sampleRate / period, clarity: 1 - x1 };
}

/** Valor RMS (volumen) de un bloque. */
export function rms(buf) {
  let s = 0;
  for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
  return Math.sqrt(s / (buf.length || 1));
}

/** Suavizado por mediana móvil: descarta lecturas sueltas erróneas. */
export class MedianSmoother {
  constructor(size = 5) {
    this.size = size;
    this.values = [];
  }
  push(v) {
    this.values.push(v);
    if (this.values.length > this.size) this.values.shift();
    const sorted = [...this.values].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  }
  reset() {
    this.values = [];
  }
}
