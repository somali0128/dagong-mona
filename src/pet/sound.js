/* Procedural switch sounds (no audio files needed).
 *  - 'tea'   : Cherry-MX-Brown-like tactile "thock"
 *  - 'click' : crisp mouse micro-switch click
 */
(function (global) {
  let ctx = null;
  let noiseBuf = null;

  function ac() {
    if (!ctx) {
      ctx = new (global.AudioContext || global.webkitAudioContext)();
      const len = Math.floor(ctx.sampleRate * 0.25);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function noise(c, t, dur, type, freq, q, gain, out) {
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    src.playbackRate.value = 0.9 + Math.random() * 0.2;
    const f = c.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.0015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(out);
    src.start(t, Math.random() * 0.15); src.stop(t + dur + 0.02);
  }

  function tone(c, t, dur, type, f0, f1, gain, out) {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function tea(volume, big) {
    const c = ac();
    const out = c.createGain();
    out.gain.value = Math.max(0, Math.min(1, volume)) * 0.9;
    out.connect(c.destination);
    const t = c.currentTime + 0.005;
    const p = 0.94 + Math.random() * 0.12; // pitch variance per stroke
    // tactile bump just before bottom-out
    noise(c, t, 0.012, 'bandpass', 3200 * p, 1.4, 0.10, out);
    // bottom-out thock
    const tb = t + 0.009;
    noise(c, tb, 0.045, 'bandpass', (big ? 900 : 1400) * p, 0.9, 0.55, out);
    noise(c, tb, 0.02, 'highpass', 4200 * p, 0.7, 0.10, out);
    tone(c, tb, 0.06, 'triangle', (big ? 190 : 260) * p, (big ? 120 : 170) * p, 0.42, out);
    tone(c, tb, 0.035, 'sine', 620 * p, 420 * p, 0.12, out);
    // spacebar / big keys rattle a bit
    if (big) noise(c, tb + 0.012, 0.05, 'bandpass', 2200, 3, 0.08, out);
  }

  function click(volume) {
    const c = ac();
    const out = c.createGain();
    out.gain.value = Math.max(0, Math.min(1, volume)) * 0.8;
    out.connect(c.destination);
    const t = c.currentTime + 0.005;
    const p = 0.96 + Math.random() * 0.08;
    noise(c, t, 0.010, 'highpass', 3000 * p, 0.8, 0.45, out);
    tone(c, t, 0.012, 'square', 4300 * p, 3600 * p, 0.05, out);
    tone(c, t, 0.02, 'sine', 1900 * p, 1500 * p, 0.12, out);
  }

  global.QQSound = { tea, click, unlock: ac };
})(typeof window !== 'undefined' ? window : globalThis);
