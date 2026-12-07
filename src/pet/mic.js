/* 打工秋秋 — microphone voice detection (shared by every skin).
 * Listens to the chosen microphone, measures the loudness of the voice band and decides when
 * the user is talking. While talking, `open` flips with the syllables so the mouth can flap.
 * Nothing is recorded or sent anywhere: only the current loudness is computed, 50 times a second.
 */
(function (global) {
  const M = {
    running: false, starting: false, device: '', error: '',
    db: -100, level: 0, threshold: -52, speaking: false, open: false,
    onOnset: null, onFlap: null,
  };
  let stream = null, ctx = null, an = null, buf = null, timer = null, token = 0;
  let above = 0, below = 0, lastFlip = 0, sens = 60;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // sensitivity 0..100 → threshold −24 dB (needs a loud voice) … −70 dB (picks up a whisper)
  function setSensitivity(v) {
    sens = clamp(Number(v) || 0, 0, 100);
    M.threshold = -24 - sens * 0.46;
  }

  async function open(deviceId) {
    const audio = { echoCancellation: false, noiseSuppression: true, autoGainControl: false };
    if (deviceId) audio.deviceId = { exact: deviceId };
    return navigator.mediaDevices.getUserMedia({ audio, video: false });
  }

  async function start(deviceId, sensitivity) {
    setSensitivity(sensitivity);
    const my = ++token;
    stopNodes();
    M.starting = true;
    M.device = deviceId || '';
    let s = null;
    try {
      s = await open(deviceId);
    } catch (e) {
      // the saved microphone may be unplugged: fall back to the system default
      if (deviceId) { try { s = await open(''); } catch (e2) { e = e2; } }
      if (!s) {
        if (my !== token) return;
        M.starting = false; M.running = false;
        M.error = (e && e.name) || 'Error';
        return;
      }
    }
    if (my !== token) { s.getTracks().forEach((t) => t.stop()); return; }
    stream = s;
    try {
      ctx = new (global.AudioContext || global.webkitAudioContext)();
      const src = ctx.createMediaStreamSource(stream);
      // voice band only, so key clicks and rumble count less
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 120;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3400;
      an = ctx.createAnalyser(); an.fftSize = 1024;
      src.connect(hp); hp.connect(lp); lp.connect(an);
      buf = new Float32Array(an.fftSize);
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch (e) {
      stopNodes();
      M.starting = false; M.error = (e && e.name) || 'Error';
      return;
    }
    stream.getTracks().forEach((t) => { t.onended = () => { if (my === token) { M.error = 'Ended'; stopNodes(); } }; });
    M.error = ''; M.running = true; M.starting = false;
    above = 0; below = 0;
    timer = setInterval(tick, 20);
  }

  function tick() {
    if (!an) return;
    an.getFloatTimeDomainData(buf);
    let sum = 0;
    for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
    const db = 20 * Math.log10(Math.sqrt(sum / buf.length) + 1e-9);
    M.db = db;
    M.level = clamp((db + 80) / 80, 0, 1);
    const thr = M.threshold;
    if (db > thr) { above += 20; below = 0; } else { below += 20; above = 0; }
    const now = performance.now();
    // talking = loud for 80 ms (a key click is shorter); stops after 350 ms of quiet
    if (!M.speaking && above >= 80) {
      M.speaking = true;
      if (M.onOnset) try { M.onOnset(); } catch (_) { }
    }
    if (M.speaking && below >= 350) { M.speaking = false; M.open = false; }
    // the mouth follows the syllables: opens on a loud bit, closes in the dips
    if (M.speaking) {
      if (!M.open && db > thr + 4 && now - lastFlip > 70) {
        M.open = true; lastFlip = now;
        if (M.onFlap) try { M.onFlap(); } catch (_) { }
      } else if (M.open && db < thr + 1.5 && now - lastFlip > 70) {
        M.open = false; lastFlip = now;
      }
    }
  }

  function stopNodes() {
    if (timer) clearInterval(timer);
    timer = null;
    if (stream) stream.getTracks().forEach((t) => { try { t.stop(); } catch (_) { } });
    stream = null;
    if (ctx) ctx.close().catch(() => {});
    ctx = null; an = null; buf = null;
    M.running = false; M.speaking = false; M.open = false; M.db = -100; M.level = 0;
  }

  function stop() { token++; M.starting = false; M.error = ''; stopNodes(); }

  // keep the default microphone in step when devices come and go
  if (global.navigator && navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
    navigator.mediaDevices.addEventListener('devicechange', () => {
      if ((M.running || M.error) && !M.device) start('', sens);
    });
  }

  // follow the settings: on/off, which microphone, how sensitive
  M.sync = function (S) {
    const want = !!(S.micEnabled && !S.paused);
    if (!want) { if (M.running || M.starting || M.error) stop(); return; }
    setSensitivity(S.micSensitivity);
    const dev = S.micDevice || '';
    if (M.starting) { if (dev !== M.device) start(dev, sens); return; }
    if (!M.running && !M.error) start(dev, sens);
    else if (dev !== M.device) start(dev, sens);
  };
  M.retry = function (S) { if (S.micEnabled && !S.paused) start(S.micDevice || '', S.micSensitivity); };

  // live level for the settings window's meter (only while the microphone is on)
  M.reportTo = function (api) {
    if (!api || !api.micReport) return;
    setInterval(() => {
      if (!M.running && !M.error && !M.starting) return;
      api.micReport({ db: M.db, level: M.level, threshold: M.threshold, speaking: M.speaking, error: M.error, running: M.running });
    }, 100);
  };

  M.start = start;
  M.stop = stop;
  M.setSensitivity = setSensitivity;
  global.QQMic = M;
})(typeof window !== 'undefined' ? window : globalThis);
