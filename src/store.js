const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const DEFAULTS = {
  lang: 'system',          // 'system' | 'zh' | 'en'
  scale: 100,              // pet size, percent
  skin: 'soma',            // 'soma' | 'jane'
  mirror: false,
  reduceMotion: false,
  showPet: true,
  workMode: true,
  workApps: [],            // [{ name, path }]
  alwaysOnTop: true,
  paused: false,
  layout: 'qwerty',
  keyBubble: true,
  keyLegend: true,
  kbSound: false,
  kbTone: 'tea',
  kbVolume: 1,
  msSound: false,
  msTone: 'click',
  msVolume: 1,
  privacyMode: false,
  micEnabled: false,       // move the mouth when the user talks into the microphone
  micDevice: '',           // '' = system default
  micSensitivity: 60,      // 0..100
  micBounce: 100,          // how much the pet hops while talking, percent (0..300)
  autoLaunch: false,
  adminMode: false,        // run elevated so input is seen while elevated apps are in front
  pos: null,               // { x, y } of the pet window
};

// these reset on every launch (as in the original app)
const RUNTIME_ONLY = { clickThrough: false, liveBg: 'transparent' };

class Store {
  constructor() {
    this.file = path.join(app.getPath('userData'), 'settings.json');
    let saved = {};
    try { saved = JSON.parse(fs.readFileSync(this.file, 'utf8')); } catch (_) { /* first run */ }
    this.data = Object.assign({}, DEFAULTS, saved, RUNTIME_ONLY);
    this._t = null;
  }
  get(k) { return this.data[k]; }
  all() { return Object.assign({}, this.data); }
  set(k, v) {
    this.data[k] = v;
    if (!(k in RUNTIME_ONLY)) this.save();
  }
  save() {
    clearTimeout(this._t);
    this._t = setTimeout(() => this.flush(), 300);
  }
  flush() {
    clearTimeout(this._t);
    const out = {};
    Object.keys(DEFAULTS).forEach((k) => { out[k] = this.data[k]; });
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      fs.writeFileSync(this.file, JSON.stringify(out, null, 2));
    } catch (e) { console.error('save settings failed', e); }
  }
}

module.exports = { Store, DEFAULTS };
