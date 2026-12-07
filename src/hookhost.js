/* Global keyboard/mouse hook, run in its own utility process so that a crash in the
 * native hook (driver conflicts, security software, …) can never take the pet down. */
const post = (m) => { try { process.parentPort.postMessage(m); } catch (_) { } };
let uio;
try {
  ({ uIOhook: uio } = require('uiohook-napi'));
} catch (e) {
  post({ t: 'error', msg: 'load: ' + (e && e.stack || e) });
  process.exit(2);
}
let lastMove = 0;
uio.on('keydown', (e) => post({ t: 'kd', code: e.keycode }));
uio.on('keyup', (e) => post({ t: 'ku', code: e.keycode }));
uio.on('mousemove', () => {
  const now = Date.now();
  if (now - lastMove < 30) return;
  lastMove = now;
  post({ t: 'mm' });
});
uio.on('mousedown', (e) => post({ t: 'md', button: e.button }));
uio.on('mouseup', (e) => post({ t: 'mu', button: e.button }));
uio.on('wheel', () => post({ t: 'wh' }));
try {
  uio.start();
  post({ t: 'ready' });
} catch (e) {
  post({ t: 'error', msg: 'start: ' + (e && e.stack || e) });
  process.exit(3);
}
process.parentPort.on('message', (e) => {
  if (e && e.data === 'stop') {
    try { uio.stop(); } catch (_) { }
    process.exit(0);
  }
});
