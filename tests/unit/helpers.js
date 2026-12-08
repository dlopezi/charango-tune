/** Señales sintéticas para probar la detección. */
export function tone(
  freq,
  { sampleRate = 48000, length = 4096, harmonics = [1, 0.5, 0.3, 0.15], noise = 0, phase = 0 } = {},
) {
  const out = new Float32Array(length);
  let seed = 12345;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31) * 2 - 1;
  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    let v = 0;
    harmonics.forEach((a, k) => {
      v += a * Math.sin(2 * Math.PI * freq * (k + 1) * t + phase * (k + 1));
    });
    out[i] = 0.3 * v + noise * rand();
  }
  return out;
}

export const cents = (a, b) => 1200 * Math.log2(a / b);
