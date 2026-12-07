/* 打工Mona桌宠 — Electron main process. */
const path = require('path');
const fs = require('fs');
const os = require('os');
const {
  app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage, dialog, shell, net, utilityProcess,
} = require('electron');
const { Store } = require('./store');
const { execSync, execFile, spawn } = require('child_process');
const { FullscreenWatcher, listRunningApps } = require('./winwatch');
const I18N = require('./shared/i18n');
const CONFIG = require('./config');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.setAppUserModelId('com.somali.dagongmona');

// ---------------------------------------------------------------- Windows 10 compatibility
// Some Windows 10 GPU drivers render transparent, frameless windows as nothing at all, so the
// pet never appears. Software compositing draws them reliably (the window is small, the cost is low).
const WIN_BUILD = process.platform === 'win32' ? Number((os.release().split('.')[2]) || 0) : 0;
const IS_WIN10 = process.platform === 'win32' && WIN_BUILD > 0 && WIN_BUILD < 22000;
if (IS_WIN10 || process.argv.includes('--disable-gpu')) app.disableHardwareAcceleration();
const SMOKE = process.argv.includes('--smoke-test');

// ---------------------------------------------------------------- log + crash reporting
// %APPDATA%\打工Mona桌宠\logs\main.log — send this file when something goes wrong
let logFile = null;
function log(...a) {
  try {
    if (!logFile) {
      const dir = path.join(app.getPath('userData'), 'logs');
      fs.mkdirSync(dir, { recursive: true });
      logFile = path.join(dir, 'main.log');
      try { if (fs.statSync(logFile).size > 512 * 1024) fs.renameSync(logFile, logFile + '.old'); } catch (_) { }
    }
    const line = `[${new Date().toISOString()}] ` + a.map((x) => (x && x.stack) || (typeof x === 'string' ? x : JSON.stringify(x))).join(' ');
    fs.appendFileSync(logFile, line + '\n');
  } catch (_) { }
}
let crashShown = false;
function reportFatal(where, err) {
  log('ERROR', where, err);
  if (crashShown || SMOKE) return;
  crashShown = true;
  try {
    dialog.showErrorBox('打工Mona桌宠出错了 / Working Mona hit an error',
      `${where}: ${(err && err.message) || err}\n\n日志 / Log:\n${logFile || ''}`);
  } catch (_) { }
}
process.on('uncaughtException', (e) => reportFatal('uncaughtException', e));
process.on('unhandledRejection', (e) => reportFatal('unhandledRejection', e));

if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

const ASSETS = path.join(__dirname, '..', 'assets');
// window size, matching the rig's viewBox (400 × 378)
const BASE = { mona: { w: 300, h: 284 } };
const skinName = () => 'mona';

let store;
let petWin = null;
let settingsWin = null;
let tray = null;
let hookStatus = 'off'; // 'ok' | 'fail' | 'off'
let autoHidden = false; // hidden by work/video mode
let quitting = false;
let adminNote = ''; // '' | 'cancelled'
const watcher = new FullscreenWatcher();
const TASK_NAME = 'DagongMonaAutoStart';

// ---------------------------------------------------------------- elevation
// A normal-integrity process cannot see keyboard/mouse input while an elevated
// window (e.g. 哔哩哔哩直播姬 run as administrator) is in the foreground (Windows UIPI).
// Administrator mode relaunches the app elevated so the hook keeps working.
const isElevated = (() => {
  if (process.platform !== 'win32') return false;
  try { execSync('net session', { stdio: 'ignore', windowsHide: true }); return true; } catch (_) { return false; }
})();

function relaunchArgs() {
  return app.isPackaged ? [] : [app.getAppPath()];
}

function psQuote(v) { return "'" + String(v).replace(/'/g, "''") + "'"; }

/** Relaunch elevated (UAC prompt). Resolves true if the elevated copy started. */
function relaunchElevated() {
  return new Promise((resolve) => {
    const args = relaunchArgs();
    const argList = args.length ? ` -ArgumentList ${args.map((a) => psQuote('"' + a + '"')).join(',')}` : '';
    const cmd = `Start-Process -FilePath ${psQuote(process.execPath)}${argList} -Verb RunAs`;
    app.releaseSingleInstanceLock();
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd], { windowsHide: true }, (err) => {
      if (err) { app.requestSingleInstanceLock(); resolve(false); return; }
      resolve(true);
    });
  });
}

/** Relaunch with normal rights (explorer.exe starts programs unelevated). */
function relaunchNormal() {
  if (!app.isPackaged) { app.relaunch(); return; }
  app.releaseSingleInstanceLock();
  spawn('explorer.exe', [process.execPath], { detached: true, stdio: 'ignore' }).unref();
}

async function quitForRelaunch() {
  quitting = true;
  if (store) store.flush();
  app.quit();
}

function syncAutoLaunch() {
  const want = !!store.get('autoLaunch');
  const admin = !!store.get('adminMode');
  const canTask = process.platform === 'win32' && app.isPackaged && isElevated;
  if (want && admin && canTask) {
    // elevated apps cannot start from the Run key without a UAC prompt; use a scheduled task instead
    try {
      execSync(`schtasks /Create /F /TN "${TASK_NAME}" /TR "\"${process.execPath}\"" /SC ONLOGON /RL HIGHEST /DELAY 0000:10`, { stdio: 'ignore', windowsHide: true });
      try { app.setLoginItemSettings({ openAtLogin: false }); } catch (_) { }
      return;
    } catch (_) { /* fall back to the login item */ }
  }
  if (canTask) {
    try { execSync(`schtasks /Delete /F /TN "${TASK_NAME}"`, { stdio: 'ignore', windowsHide: true }); } catch (_) { }
  }
  try { app.setLoginItemSettings({ openAtLogin: want }); } catch (_) { }
}

// ---------------------------------------------------------------- helpers
const lang = () => I18N.resolveLang(store.get('lang'), app.getLocale());
const t = (k) => I18N.t(lang(), k);

function petSize() {
  const s = store.get('scale') / 100;
  const b = BASE[skinName()];
  return { width: Math.round(b.w * s), height: Math.round(b.h * s) };
}

function defaultPos(size) {
  const wa = screen.getPrimaryDisplay().workArea;
  return { x: wa.x + wa.width - size.width - 24, y: wa.y + wa.height - size.height };
}

function isVisibleOnSomeDisplay(pos, size) {
  const cx = pos.x + size.width / 2;
  const cy = pos.y + size.height / 2;
  return screen.getAllDisplays().some((d) => {
    const b = d.workArea;
    return cx >= b.x && cx <= b.x + b.width && cy >= b.y && cy <= b.y + b.height;
  });
}

function publicSettings() {
  return Object.assign(store.all(), { lang: lang(), langPref: store.get('lang') });
}

function broadcast() {
  const s = publicSettings();
  [petWin, settingsWin].forEach((w) => { if (w && !w.isDestroyed()) w.webContents.send('settings:changed', s); });
}

function sendStatus() {
  if (settingsWin && !settingsWin.isDestroyed()) settingsWin.webContents.send('status:changed', status());
}

function status() {
  return {
    hook: hookStatus, paused: store.get('paused'), version: app.getVersion(), repo: CONFIG.GITHUB_REPO,
    elevated: isElevated, adminNote,
  };
}

// ---------------------------------------------------------------- pet window
function createPet() {
  const size = petSize();
  let pos = store.get('pos');
  if (!pos || !isVisibleOnSomeDisplay(pos, size)) pos = defaultPos(size);

  petWin = new BrowserWindow({
    ...size,
    x: pos.x,
    y: pos.y,
    frame: false,
    transparent: true,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    focusable: false,
    show: false,
    title: '打工Mona桌宠',
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });
  petWin.setAlwaysOnTop(store.get('alwaysOnTop'), 'screen-saver');
  petWin.setVisibleOnAllWorkspaces(true);
  petWin.setIgnoreMouseEvents(true, { forward: true });
  loadPet();
  let shown = false;
  const showNow = (why) => {
    if (shown || !petWin || petWin.isDestroyed()) return;
    shown = true;
    log('pet window shown via', why, petWin.getBounds());
    if (store.get('showPet')) petWin.showInactive();
    smokeMark('pet', true);
  };
  petWin.once('ready-to-show', () => showNow('ready-to-show'));
  // some drivers never fire ready-to-show for transparent windows; don't wait forever
  petWin.webContents.once('did-finish-load', () => setTimeout(() => showNow('did-finish-load'), 300));
  setTimeout(() => showNow('timeout'), 4000);
  petWin.webContents.on('render-process-gone', (_e, d) => {
    log('pet renderer gone', d);
    if (quitting) return;
    setTimeout(() => { if (petWin && !petWin.isDestroyed()) loadPet(); }, 800);
  });
  petWin.webContents.on('did-fail-load', (_e, code, desc) => log('pet did-fail-load', code, desc));
  petWin.on('closed', () => { petWin = null; });
}

function loadPet() {
  if (!petWin) return;
  petWin.loadFile(path.join(__dirname, 'pet', 'index.html'), { query: { skin: skinName() } });
}

function switchSkin() {
  if (!petWin) return;
  if (drag) dragEnd();
  resizePet();
  loadPet();
  applyClickThrough();
}

function applyPetVisibility() {
  if (!petWin) return;
  const want = store.get('showPet') && !autoHidden;
  if (want && !petWin.isVisible()) petWin.showInactive();
  if (!want && petWin.isVisible()) petWin.hide();
}

function resizePet() {
  if (!petWin) return;
  const old = petWin.getBounds();
  const size = petSize();
  // keep the bottom-centre anchored
  const x = Math.round(old.x + old.width / 2 - size.width / 2);
  const y = Math.round(old.y + old.height - size.height);
  petWin.setBounds({ x, y, ...size });
  store.set('pos', { x, y });
}

function recallPet() {
  if (!petWin) return;
  const size = petSize();
  const p = defaultPos(size);
  petWin.setBounds({ ...p, ...size });
  store.set('pos', p);
  if (!store.get('showPet')) { store.set('showPet', true); broadcast(); }
  applyPetVisibility();
}

function applyClickThrough() {
  if (!petWin) return;
  if (store.get('clickThrough')) petWin.setIgnoreMouseEvents(true);
  else petWin.setIgnoreMouseEvents(true, { forward: true });
}

// ---- dragging (driven from main so the window never loses the pointer)
let drag = null;
function dragStart() {
  if (!petWin || drag || store.get('clickThrough')) return;
  const c = screen.getCursorScreenPoint();
  const [wx, wy] = petWin.getPosition();
  drag = { ox: c.x - wx, oy: c.y - wy, timer: null, t0: Date.now(), moved: 0, last: c };
  petWin.setIgnoreMouseEvents(false);
  drag.timer = setInterval(() => {
    if (!petWin) return dragEnd();
    const p = screen.getCursorScreenPoint();
    drag.moved += Math.hypot(p.x - drag.last.x, p.y - drag.last.y);
    drag.last = p;
    const size = petSize();
    petWin.setBounds({ x: p.x - drag.ox, y: p.y - drag.oy, ...size });
  }, 12);
}
function dragEnd() {
  if (!drag) return;
  clearInterval(drag.timer);
  const info = { moved: Math.round(drag.moved), ms: Date.now() - drag.t0 };
  drag = null;
  if (petWin) {
    const [x, y] = petWin.getPosition();
    store.set('pos', { x, y });
    applyClickThrough();
    petWin.webContents.send('pet:dragEnded', info);
  }
}

// ---- hover tracking from main: forwarded mouse moves can stop arriving on some systems,
// so the cursor position is also pushed to the page while it is over the window
let petHover = false;      // the page said the cursor is over the character
let hoverInside = false;
function cursorInPet() {
  if (!petWin || petWin.isDestroyed()) return false;
  const c = screen.getCursorScreenPoint();
  const b = petWin.getBounds();
  return c.x >= b.x && c.x < b.x + b.width && c.y >= b.y && c.y < b.y + b.height;
}
setInterval(() => {
  if (!petWin || petWin.isDestroyed() || !petWin.isVisible() || drag || !store || store.get('clickThrough')) return;
  const c = screen.getCursorScreenPoint();
  const b = petWin.getBounds();
  const inside = c.x >= b.x && c.x < b.x + b.width && c.y >= b.y && c.y < b.y + b.height;
  if (inside) {
    hoverInside = true;
    petWin.webContents.send('pet:hover', { x: c.x - b.x, y: c.y - b.y });
  } else if (hoverInside) {
    hoverInside = false;
    petHover = false;
    petWin.webContents.send('pet:hover', null);
  }
}, 60);

// ---------------------------------------------------------------- input hook
let lastMove = 0;
function virtualBounds() {
  const ds = screen.getAllDisplays();
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  ds.forEach((d) => {
    x0 = Math.min(x0, d.bounds.x); y0 = Math.min(y0, d.bounds.y);
    x1 = Math.max(x1, d.bounds.x + d.bounds.width); y1 = Math.max(y1, d.bounds.y + d.bounds.height);
  });
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

function sendInput(ev) {
  if (!petWin || petWin.isDestroyed() || store.get('paused')) return;
  petWin.webContents.send('pet:input', ev);
}

function cursorEvent(type) {
  const c = screen.getCursorScreenPoint();
  const vb = virtualBounds();
  const b = petWin ? petWin.getBounds() : { x: 0, y: 0, width: 0, height: 0 };
  return {
    t: type,
    nx: (c.x - vb.x) / Math.max(1, vb.w),
    ny: (c.y - vb.y) / Math.max(1, vb.h),
    dx: c.x - (b.x + b.width / 2),
    dy: c.y - (b.y + b.height * 0.4),
  };
}

function onHookEvent(m) {
  switch (m.t) {
    case 'kd': case 'ku': case 'wh': sendInput(m); break;
    case 'mm': if (!drag) sendInput(cursorEvent('mm')); break;
    case 'md':
      // a left press on the pet starts the drag from here too: the page's own mousedown can be
      // swallowed when the (never-focused) pet window isn't active, which made dragging flaky
      if (m.button === 1 && !drag && petHover && cursorInPet()) {
        dragStart();
        if (drag && petWin) petWin.webContents.send('pet:dragBegan');
        return;
      }
      if (!drag) sendInput(m);
      break;
    case 'mu':
      if (drag && m.button === 1) { dragEnd(); return; }
      sendInput(m);
      break;
  }
}

// The native hook runs in a utility process: if it crashes, the pet keeps running and the
// hook is restarted (a few times) instead of the whole app vanishing.
let hookProc = null;
let hookRestarts = 0;
function startHook() {
  if (quitting) return;
  try {
    hookProc = utilityProcess.fork(path.join(__dirname, 'hookhost.js'), [], {
      serviceName: 'DagongMona input hook', stdio: 'pipe',
    });
  } catch (e) {
    log('hook utility process failed to start, using in-process hook', e);
    startHookInProcess();
    return;
  }
  if (hookProc.stderr) hookProc.stderr.on('data', (d) => log('hook stderr', String(d).trim()));
  hookProc.on('message', (m) => {
    if (!m || !m.t) return;
    if (m.t === 'ready') { hookStatus = 'ok'; hookRestarts = 0; log('hook ready'); smokeMark('hook', 'ok'); sendStatus(); return; }
    if (m.t === 'error') { hookStatus = 'fail'; log('hook error', m.msg); smokeMark('hook', 'fail'); sendStatus(); return; }
    onHookEvent(m);
  });
  let everReady = false;
  hookProc.on('message', (m) => { if (m && m.t === 'ready') everReady = true; });
  hookProc.on('exit', (code) => {
    hookProc = null;
    if (quitting) return;
    hookStatus = 'fail';
    log('hook process exited', code);
    sendStatus();
    // exit code 1 before ever starting = the helper script itself couldn't run (not a native
    // crash): hook in-process like older versions did
    if (!everReady && code === 1 && hookRestarts === 0) { startHookInProcess(); sendStatus(); smokeMark('hook', hookStatus + '-inprocess'); return; }
    if (hookRestarts < 3) { hookRestarts += 1; setTimeout(startHook, 1500 * hookRestarts); }
  });
}

function startHookInProcess() {
  let uio;
  try {
    ({ uIOhook: uio } = require('uiohook-napi'));
  } catch (e) {
    log('uiohook-napi failed to load', e);
    hookStatus = 'fail';
    return;
  }
  let last = 0;
  uio.on('keydown', (e) => onHookEvent({ t: 'kd', code: e.keycode }));
  uio.on('keyup', (e) => onHookEvent({ t: 'ku', code: e.keycode }));
  uio.on('mousemove', () => { const n = Date.now(); if (n - last < 30) return; last = n; onHookEvent({ t: 'mm' }); });
  uio.on('mousedown', (e) => onHookEvent({ t: 'md', button: e.button }));
  uio.on('mouseup', (e) => onHookEvent({ t: 'mu', button: e.button }));
  uio.on('wheel', () => onHookEvent({ t: 'wh' }));
  try {
    uio.start();
    hookStatus = 'ok';
  } catch (e) {
    log('uiohook start failed', e);
    hookStatus = 'fail';
  }
  app.on('will-quit', () => { try { uio.stop(); } catch (_) { } });
}

function stopHook() {
  if (!hookProc) return;
  try { hookProc.postMessage('stop'); } catch (_) { }
  const p = hookProc;
  setTimeout(() => { try { p.kill(); } catch (_) { } }, 500);
}

// ---------------------------------------------------------------- smoke test (CI)
// `app.exe --smoke-test` writes what started to %SMOKE_OUT% and exits; the build pipeline
// runs it on Windows to prove the packaged app really opens its window.
const smoke = { pet: false, hook: 'pending', win: os.release() };
function smokeMark(k, v) {
  if (!SMOKE) return;
  smoke[k] = v;
  if (smoke.pet && smoke.hook !== 'pending') smokeDone();
}
function smokeDone() {
  if (!SMOKE || smoke.done) return;
  smoke.done = true;
  try { fs.writeFileSync(process.env.SMOKE_OUT || path.join(os.tmpdir(), 'sj-smoke.json'), JSON.stringify(smoke)); } catch (_) { }
  quitting = true;
  stopHook();
  setTimeout(() => app.exit(0), 600);
}

// ---------------------------------------------------------------- work / video mode
function updateWatcher() {
  const need = store.get('workMode') && (store.get('workApps') || []).length > 0;
  if (need) watcher.start(); else { watcher.stop(); autoHidden = false; applyPetVisibility(); }
}
watcher.on('change', ({ fs, path: p }) => {
  const apps = store.get('workApps') || [];
  const lp = (p || '').toLowerCase();
  const match = fs && lp && apps.some((a) => {
    const ap = (a.path || '').toLowerCase();
    return ap === lp || path.basename(ap) === path.basename(lp);
  });
  if (match !== autoHidden) { autoHidden = !!match; applyPetVisibility(); }
});

// ---------------------------------------------------------------- menus / tray
function buildMenu() {
  return Menu.buildFromTemplate([
    { label: t('menuToggleShow'), click: () => setSetting('showPet', !store.get('showPet')) },
    { type: 'separator' },
    { label: t('menuSettings'), click: openSettings },
    { label: t('menuLockTop'), type: 'checkbox', checked: !!store.get('alwaysOnTop'), click: () => setSetting('alwaysOnTop', !store.get('alwaysOnTop')) },
    { label: t('menuPause'), type: 'checkbox', checked: store.get('paused'), click: () => setSetting('paused', !store.get('paused')) },
    { label: t('menuPrivacy'), type: 'checkbox', checked: store.get('privacyMode'), click: () => setSetting('privacyMode', !store.get('privacyMode')) },
    { label: t('menuClickThrough'), type: 'checkbox', checked: store.get('clickThrough'), click: () => setSetting('clickThrough', !store.get('clickThrough')) },
    { type: 'separator' },
    { label: t('menuQuit'), click: () => { quitting = true; app.quit(); } },
  ]);
}

function refreshTray() {
  if (!tray) return;
  tray.setToolTip(t('trayTip') + (store.get('paused') ? t('trayPaused') : ''));
  tray.setContextMenu(buildMenu());
}

function createTray() {
  // tray.png + tray@2x.png: Electron picks the right one for the DPI
  tray = new Tray(nativeImage.createFromPath(path.join(ASSETS, 'tray.png')));
  tray.on('click', () => tray.popUpContextMenu());
  tray.on('double-click', openSettings);
  refreshTray();
}

// ---------------------------------------------------------------- settings window
function openSettings() {
  if (settingsWin && !settingsWin.isDestroyed()) {
    if (settingsWin.isMinimized()) settingsWin.restore();
    settingsWin.show();
    settingsWin.focus();
    return;
  }
  settingsWin = new BrowserWindow({
    width: 760,
    height: 600,
    minWidth: 620,
    minHeight: 460,
    title: `${t('appName')} ${t('settings')}`,
    icon: path.join(ASSETS, 'icon.png'),
    autoHideMenuBar: true,
    backgroundColor: '#f7f7f8',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  settingsWin.setMenu(null);
  settingsWin.loadFile(path.join(__dirname, 'settings', 'index.html'));
  settingsWin.once('ready-to-show', () => settingsWin.show());
  settingsWin.on('closed', () => { settingsWin = null; });
}

// ---------------------------------------------------------------- settings changes
function setSetting(key, value) {
  store.set(key, value);
  switch (key) {
    case 'scale': resizePet(); break;
    case 'skin': switchSkin(); break;
    case 'showPet': applyPetVisibility(); break;
    case 'alwaysOnTop': if (petWin) petWin.setAlwaysOnTop(!!value, 'screen-saver'); break;
    case 'clickThrough': applyClickThrough(); break;
    case 'workMode':
    case 'workApps': updateWatcher(); break;
    case 'autoLaunch': syncAutoLaunch(); break;
    case 'adminMode':
      if (value && !isElevated) {
        relaunchElevated().then((ok) => {
          if (ok) { quitForRelaunch(); return; }
          // UAC was cancelled: keep running normally and switch the option back off
          adminNote = 'cancelled';
          store.set('adminMode', false);
          broadcast();
          sendStatus();
        });
      } else if (!value && isElevated) {
        syncAutoLaunch();
        relaunchNormal();
        quitForRelaunch();
      } else {
        syncAutoLaunch();
      }
      break;
    case 'lang':
      if (settingsWin) settingsWin.setTitle(`${t('appName')} ${t('settings')}`);
      break;
    case 'paused': sendStatus(); break;
  }
  refreshTray();
  broadcast();
}

// ---------------------------------------------------------------- update check
function cmpVer(a, b) {
  const pa = String(a).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0); }
  return 0;
}

async function checkUpdate() {
  try {
    const res = await net.fetch(`https://api.github.com/repos/${CONFIG.GITHUB_REPO}/releases/latest`, {
      headers: { 'User-Agent': 'dagong-mona', Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return { ok: false };
    const j = await res.json();
    const latest = j.tag_name || j.name || '';
    return { ok: true, latest, newer: cmpVer(latest, app.getVersion()) > 0, url: j.html_url };
  } catch (e) {
    return { ok: false };
  }
}

// ---------------------------------------------------------------- IPC
function registerIpc() {
  ipcMain.handle('settings:get', () => publicSettings());
  ipcMain.on('settings:set', (_e, key, value) => setSetting(key, value));
  ipcMain.handle('app:status', () => status());
  // microphone level from the pet → the settings window's meter
  ipcMain.on('pet:mic', (_e, s) => {
    if (settingsWin && !settingsWin.isDestroyed()) settingsWin.webContents.send('mic:level', s);
  });
  ipcMain.on('app:micRetry', () => { if (petWin && !petWin.isDestroyed()) petWin.webContents.send('pet:micRetry'); });

  ipcMain.on('pet:ignore', (_e, v) => {
    petHover = !v;
    if (!petWin || drag || store.get('clickThrough')) return;
    if (v) petWin.setIgnoreMouseEvents(true, { forward: true });
    else petWin.setIgnoreMouseEvents(false);
  });
  ipcMain.on('pet:dragStart', dragStart);
  ipcMain.on('pet:dragEnd', dragEnd);
  ipcMain.on('pet:menu', () => {
    if (!petWin) return;
    buildMenu().popup({ window: petWin });
  });

  ipcMain.on('app:recall', recallPet);
  ipcMain.on('app:quit', () => { quitting = true; app.quit(); });
  ipcMain.on('app:open', (_e, url) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
  });
  ipcMain.handle('app:checkUpdate', checkUpdate);
  ipcMain.handle('app:runningApps', () => listRunningApps());
  ipcMain.handle('app:pickExe', async () => {
    const r = await dialog.showOpenDialog(settingsWin || undefined, {
      title: t('browseFile'),
      properties: ['openFile'],
      filters: [{ name: 'Applications', extensions: ['exe'] }],
    });
    if (r.canceled || !r.filePaths.length) return null;
    const p = r.filePaths[0];
    return { name: path.basename(p, path.extname(p)), path: p };
  });
}

// ---------------------------------------------------------------- lifecycle
app.on('second-instance', () => openSettings());

app.whenReady().then(async () => {
  log('start', app.getVersion(), 'electron', process.versions.electron, 'windows', os.release(), IS_WIN10 ? '(Windows 10: GPU off)' : '', isElevated ? 'elevated' : '');
  store = new Store();
  if (store.get('adminMode') && !isElevated && process.platform === 'win32') {
    if (await relaunchElevated()) { quitForRelaunch(); return; }
    adminNote = 'cancelled'; // user declined UAC: run with normal rights this time
  }
  // keep the login item / scheduled task in sync with the saved preference
  syncAutoLaunch();
  registerIpc();
  createPet();
  try { createTray(); } catch (e) { log('tray failed', e); }
  startHook();
  try { updateWatcher(); } catch (e) { log('watcher failed', e); }
  if (SMOKE) setTimeout(() => { smoke.hook = smoke.hook === 'pending' ? 'timeout' : smoke.hook; smokeDone(); }, 15000);
  // first launch: say where the pet lives (Windows 10 tucks new tray icons away)
  if (!store.get('welcomed') && tray && process.platform === 'win32' && !SMOKE) {
    store.set('welcomed', true);
    try {
      tray.displayBalloon({ iconType: 'info', title: '打工Mona桌宠已启动',
        content: 'Mona 在屏幕右下角陪你打工～右键 Mona 或托盘图标可以打开设置。' });
    } catch (_) { }
  }

  screen.on('display-removed', () => {
    if (!petWin) return;
    const b = petWin.getBounds();
    if (!isVisibleOnSomeDisplay(b, b)) recallPet();
  });
});

app.on('window-all-closed', (e) => {
  // keep running in the tray
  if (!quitting) e.preventDefault();
});

app.on('before-quit', () => {
  quitting = true;
  stopHook();
  watcher.stop();
  if (store) store.flush();
});
