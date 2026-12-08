/** Captura del micrófono y bucle de detección. */
import { detectPitch, rms, MedianSmoother, MIN_FREQ, MAX_FREQ } from './pitch.js';

export class MicUnavailableError extends Error {}

export class Tuner {
  /**
   * @param {object} o
   * @param {() => AudioContext} o.getContext
   * @param {(freq: number) => void} o.onPitch     frecuencia suavizada
   * @param {() => void} o.onSilence
   */
  constructor({ getContext, onPitch, onSilence, minRms = 0.008, minClarity = 0.85, silenceMs = 700 }) {
    Object.assign(this, { getContext, onPitch, onSilence, minRms, minClarity, silenceMs });
    this.smoother = new MedianSmoother(5);
    this.running = false;
    this.mutedUntil = 0;
    this.lastHeard = 0;
    this.silent = true;
    this.loop = this.loop.bind(this);
  }

  async start() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new MicUnavailableError('Este navegador no permite usar el micrófono.');
    }
    const ctx = this.getContext();
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    this.source = ctx.createMediaStreamSource(this.stream);
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 4096;
    this.buf = new Float32Array(this.analyser.fftSize);
    this.source.connect(this.analyser);
    this.running = true;
    this.lastHeard = performance.now();
    requestAnimationFrame(this.loop);
  }

  stop() {
    this.running = false;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.source?.disconnect();
    this.smoother.reset();
  }

  /** Ignora el micrófono un rato (p. ej. mientras suena el tono de referencia). */
  muteFor(ms) {
    this.mutedUntil = performance.now() + ms;
    this.smoother.reset();
  }

  loop(now) {
    if (!this.running) return;
    requestAnimationFrame(this.loop);
    if (now < this.mutedUntil) return;

    this.analyser.getFloatTimeDomainData(this.buf);
    const sr = this.getContext().sampleRate;
    const r = rms(this.buf) >= this.minRms ? detectPitch(this.buf, sr) : null;

    if (r && r.clarity >= this.minClarity && r.freq >= MIN_FREQ && r.freq <= MAX_FREQ) {
      this.lastHeard = now;
      this.silent = false;
      this.onPitch(this.smoother.push(r.freq));
    } else if (!this.silent && now - this.lastHeard > this.silenceMs) {
      this.silent = true;
      this.smoother.reset();
      this.onSilence();
    }
  }
}
