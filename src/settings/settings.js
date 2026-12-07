/* Settings window UI. */
(function () {
  const I = window.QQI18n;
  const api = window.qq || mockApi();

  let S = {};
  let ST = { hook: 'ok', paused: false, version: '1.0.0', repo: '' };
  let page = 'general';
  let L = 'zh';
  const t = (k) => I.t(L, k);

  const ICONS = {
    general: '<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h4M12 17h8" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="16" cy="7" r="2.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="10" cy="17" r="2.2" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    input: '<svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="19" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M8 14h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    privacy: '<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 12l2 2 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    about: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v6M12 7.5h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  };
  const PAGES = [['general', 'navGeneral'], ['input', 'navInput'], ['privacy', 'navPrivacy'], ['about', 'navAbout']];

  // ---------- tiny DOM helpers ----------
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) Object.entries(attrs).forEach(([k, v]) => {
      if (k === 'class') e.className = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'html') e.innerHTML = v;
      else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v);
    });
    kids.flat().forEach((c) => { if (c !== null && c !== undefined && c !== false) e.append(c.nodeType ? c : String(c)); });
    return e;
  }
  const set = (k, v) => { S[k] = v; api.set(k, v); };

  function toggle(key, onChange) {
    const input = h('input', { type: 'checkbox' });
    input.checked = !!S[key];
    input.addEventListener('change', () => { set(key, input.checked); if (onChange) onChange(input.checked); });
    return h('label', { class: 'toggle' }, input, h('span', { class: 'track' }, h('span', { class: 'knob' })));
  }
  function select(key, options, current = S[key]) {
    const s = h('select', null, options.map(([v, label]) => {
      const o = h('option', { value: v }, label);
      if (String(current) === String(v)) o.selected = true;
      return o;
    }));
    s.addEventListener('change', () => { if (key === 'lang') { S.langPref = s.value; api.set('lang', s.value); } else set(key, s.value); });
    return s;
  }
  function range(key, min, max, step, fmt, toStore = (v) => v, fromStore = (v) => v) {
    const r = h('input', { type: 'range', min, max, step });
    r.value = fromStore(S[key]);
    const val = h('span', { class: 'rangeVal' }, fmt(r.value));
    const paint = () => r.style.setProperty('--p', ((r.value - min) / (max - min)) * 100 + '%');
    paint();
    r.addEventListener('input', () => { val.textContent = fmt(r.value); paint(); set(key, toStore(Number(r.value))); });
    return [r, val];
  }
  function row(titleKey, descKey, ...ctrls) {
    return h('div', { class: 'row' },
      h('div', { class: 'rowText' }, h('div', { class: 'rowTitle' }, t(titleKey)), descKey ? h('div', { class: 'rowDesc' }, t(descKey)) : null),
      h('div', { class: 'ctrl' }, ...ctrls));
  }
  const sec = (k) => h('div', { class: 'secLabel' }, t(k));
  const card = (...rows) => h('div', { class: 'card' }, ...rows);

  // ---------- pages ----------
  function pageGeneral() {
    const apps = S.workApps || [];
    const appList = apps.length
      ? h('div', { class: 'appList' }, apps.map((a, i) => h('div', { class: 'appItem' },
        h('div', { class: 'grow' }, h('div', { class: 'name' }, a.name), h('div', { class: 'path', title: a.path }, a.path)),
        h('button', { class: 'btn', onclick: () => { const n = apps.slice(); n.splice(i, 1); set('workApps', n); render(); } }, t('remove')))))
      : h('div', { class: 'rowDesc' }, t('noApps'));

    return [
      h('h1', null, t('navGeneral')),
      sec('secAppearance'),
      card(
        row('language', 'languageDesc', select('lang', [['system', t('langSystem')], ['zh', '简体中文'], ['en', 'English']], S.langPref)),
        row('petSize', null, ...range('scale', 50, 200, 5, (v) => v + '%')),
        row('mirror', 'mirrorDesc', toggle('mirror')),
        row('reduceMotion', 'reduceMotionDesc', toggle('reduceMotion')),
      ),
      sec('secBehavior'),
      card(
        row('showPet', 'showPetDesc', toggle('showPet')),
        h('div', { class: 'row col' },
          h('div', { class: 'row', style: 'padding:0;border:none' },
            h('div', { class: 'rowText' }, h('div', { class: 'rowTitle' }, t('workMode')), h('div', { class: 'rowDesc' }, t('workModeDesc'))),
            h('div', { class: 'ctrl' }, toggle('workMode'))),
          h('div', { class: 'btnRow' },
            h('button', { class: 'btn', onclick: openPicker }, t('addApp')),
            h('button', { class: 'btn', onclick: browseExe }, t('browseFile'))),
          appList),
      ),
      sec('secWindow'),
      card(
        row('alwaysOnTop', 'alwaysOnTopDesc', toggle('alwaysOnTop')),
        row('clickThrough', 'clickThroughDesc', toggle('clickThrough')),
        row('liveBg', 'liveBgDesc', select('liveBg', [['transparent', t('bgTransparent')], ['green', t('bgGreen')], ['blue', t('bgBlue')], ['magenta', t('bgMagenta')]])),
        row('petPosition', 'petPositionDesc', h('button', { class: 'btn', onclick: () => api.recall() }, t('recall'))),
      ),
    ];
  }

  function pageInput() {
    let dotCls = 'ok', label = t('connected'), desc = t('hookDescOk');
    if (ST.hook !== 'ok') { dotCls = 'fail'; label = t('disconnected'); desc = t('hookDescFail'); }
    else if (S.paused) { dotCls = 'paused'; label = t('pausedLabel'); desc = t('hookDescPaused'); }
    const pct = (v) => Math.round(v) + '%';
    return [
      h('h1', null, t('navInput')),
      sec('secConn'),
      card(
        h('div', { class: 'row' },
          h('div', { class: 'rowText' }, h('div', { class: 'rowTitle' }, t('hook')), h('div', { class: 'rowDesc' }, desc)),
          h('div', { class: 'ctrl status' }, h('span', { class: 'dot ' + dotCls }), label)),
        row('pauseSync', 'pauseSyncDesc', toggle('paused', () => render())),
      ),
      sec('secKbFeedback'),
      card(
        row('kbLayout', null, select('layout', ['qwerty', 'azerty', 'qwertz', 'dvorak'].map((v) => [v, t('layout_' + v)]))),
        row('keyBubble', 'keyBubbleDesc', toggle('keyBubble')),
        row('keyLegend', 'keyLegendDesc', toggle('keyLegend')),
      ),
      sec('secSound'),
      card(
        row('kbSound', 'kbSoundDesc', toggle('kbSound')),
        row('kbTone', null, select('kbTone', [['tea', t('tone_tea')]]),
          h('button', { class: 'btn', onclick: () => window.QQSound.tea(S.kbVolume) }, t('preview'))),
        row('kbVolume', null, ...range('kbVolume', 0, 100, 1, pct, (v) => v / 100, (v) => Math.round(v * 100))),
      ),
      h('div', { style: 'height:10px' }),
      card(
        row('msSound', 'msSoundDesc', toggle('msSound')),
        row('msTone', null, select('msTone', [['click', t('tone_click')]]),
          h('button', { class: 'btn', onclick: () => window.QQSound.click(S.msVolume) }, t('preview'))),
        row('msVolume', null, ...range('msVolume', 0, 100, 1, pct, (v) => v / 100, (v) => Math.round(v * 100))),
      ),
      sec('secMic'),
      card(
        row('micEnabled', 'micEnabledDesc', toggle('micEnabled', () => render())),
        S.micEnabled ? row('micDevice', null, micSelect()) : null,
        S.micEnabled ? row('micSensitivity', 'micSensitivityDesc', ...range('micSensitivity', 0, 100, 1, (v) => v)) : null,
        S.micEnabled ? row('micBounce', 'micBounceDesc', ...range('micBounce', 0, 300, 10, (v) => v + '%')) : null,
        S.micEnabled ? micMeterRow() : null,
      ),
      h('div', { class: 'note' }, t('micNote')),
    ];
  }

  // ---------- microphone ----------
  let micRefs = null;
  let lastMic = null;
  function micSelect() {
    const s = h('select', null, h('option', { value: '' }, t('micDefault')));
    s.addEventListener('change', () => set('micDevice', s.value));
    const fill = (list) => {
      list.filter((d) => d.kind === 'audioinput' && d.deviceId !== 'default' && d.deviceId !== 'communications').forEach((d, i) => {
        const o = h('option', { value: d.deviceId }, d.label || (t('micDevice') + ' ' + (i + 1)));
        if (d.deviceId === S.micDevice) o.selected = true;
        s.append(o);
      });
      if (S.micDevice && ![...s.options].some((o) => o.value === S.micDevice)) {
        s.append(h('option', { value: S.micDevice, selected: true }, t('micMissing')));
      }
    };
    const md = navigator.mediaDevices;
    if (md && md.enumerateDevices) {
      md.enumerateDevices().then(async (list) => {
        // microphone names stay hidden until this page has used the microphone once
        if (list.some((d) => d.kind === 'audioinput') && !list.some((d) => d.kind === 'audioinput' && d.label)) {
          try {
            const s0 = await md.getUserMedia({ audio: true, video: false });
            s0.getTracks().forEach((tr) => tr.stop());
            list = await md.enumerateDevices();
          } catch (_) { }
        }
        fill(list);
      }).catch(() => {});
    }
    return s;
  }
  function micMeterRow() {
    const bar = h('div', { class: 'micFill' });
    const mark = h('div', { class: 'micMark' });
    const meter = h('div', { class: 'micMeter' }, bar, mark);
    const state = h('span', { class: 'status' }, h('span', { class: 'dot' }), t('micWaiting'));
    const retry = h('button', { class: 'btn', style: 'display:none', onclick: () => api.micRetry && api.micRetry() }, t('micRetry'));
    micRefs = { bar, mark, state, retry };
    if (lastMic) paintMic(lastMic);
    return h('div', { class: 'row' },
      h('div', { class: 'rowText' }, h('div', { class: 'rowTitle' }, t('micLevel')), meter),
      h('div', { class: 'ctrl' }, state, retry));
  }
  function paintMic(m) {
    lastMic = m;
    if (!micRefs || !micRefs.bar.isConnected) return;
    const pos = (db) => Math.max(0, Math.min(100, ((db + 80) / 80) * 100));
    micRefs.bar.style.width = (m.running ? pos(m.db) : 0) + '%';
    micRefs.bar.classList.toggle('on', !!m.speaking);
    micRefs.mark.style.left = pos(m.threshold) + '%';
    let cls = '', label = t('micWaiting');
    if (m.error) { cls = 'fail'; label = t('micError'); }
    else if (m.speaking) { cls = 'ok'; label = t('micSpeaking'); }
    else if (m.running) { cls = 'paused'; label = t('micQuiet'); }
    micRefs.state.innerHTML = '';
    micRefs.state.append(h('span', { class: 'dot ' + cls }), label);
    micRefs.retry.style.display = m.error ? '' : 'none';
  }
  if (api.onMicLevel) api.onMicLevel(paintMic);

  function pagePrivacy() {
    return [
      h('h1', null, t('navPrivacy')),
      sec('secPrivacy'),
      card(row('privacyMode', 'privacyModeDesc', toggle('privacyMode'))),
      h('div', { class: 'note' }, t('privacyNote')),
      sec('secStartup'),
      card(row('autoLaunch', 'autoLaunchDesc', toggle('autoLaunch'))),
      sec('secPerm'),
      card(h('div', { class: 'row' },
        h('div', { class: 'rowText' },
          h('div', { class: 'rowTitle' }, t('adminMode')),
          h('div', { class: 'rowDesc' }, t('adminModeDesc'))),
        h('div', { class: 'ctrl' },
          h('span', { class: 'status' }, h('span', { class: 'dot ' + (ST.elevated ? 'ok' : '') }), ST.elevated ? t('adminNowOn') : t('adminNowOff')),
          toggle('adminMode')))),
      ST.adminNote === 'cancelled' ? h('div', { class: 'note', style: 'color:#d64545' }, t('adminCancelled')) : null,
      h('div', { class: 'note' }, t('permNote')),
    ];
  }

  function pageAbout() {
    const gh = 'https://github.com/' + ST.repo;
    const result = h('span', { class: 'updResult' });
    const btn = h('button', { class: 'btn' }, t('checkUpdate'));
    btn.addEventListener('click', async () => {
      btn.disabled = true; result.className = 'updResult'; result.textContent = t('checking');
      const r = await api.checkUpdate();
      btn.disabled = false;
      result.innerHTML = '';
      if (!r || !r.ok) { result.className = 'updResult fail'; result.textContent = t('updateFail'); }
      else if (r.newer) {
        result.className = 'updResult new';
        result.append(`${t('newVersion')} ${r.latest} `, h('button', { class: 'btn', onclick: () => api.open(r.url || gh + '/releases') }, t('download')));
      } else { result.className = 'updResult ok'; result.textContent = t('upToDate'); }
    });
    return [
      h('h1', null, t('navAbout')),
      card(h('div', { class: 'aboutHead' },
        h('img', { src: '../../assets/icon.png', alt: '' }),
        h('div', null,
          h('div', { class: 'aboutName' }, t('appName')),
          h('div', { class: 'rowDesc' }, `${t('version')} ${ST.version}`),
          h('div', { class: 'rowDesc' }, t('tagline'))))),
      sec('secUpdate'),
      card(h('div', { class: 'row' },
        h('div', { class: 'rowText' }, h('div', { class: 'rowTitle' }, `${t('currentVersion')} ${ST.version}`), h('div', { class: 'rowDesc' }, t('updateDesc'))),
        h('div', { class: 'ctrl' }, result, btn))),
      sec('secLinks'),
      card(h('div', { class: 'row' },
        h('div', { class: 'rowText' }, h('div', { class: 'rowTitle' }, t('linkGithub')), h('div', { class: 'link' }, 'github.com/' + ST.repo)),
        h('div', { class: 'ctrl' }, h('button', { class: 'btn', onclick: () => api.open(gh) }, t('open'))))),
      sec('secAboutPrivacy'),
      h('div', { class: 'note' }, t('aboutPrivacy')),
      h('div', { class: 'note' }, t('credits')),
    ];
  }

  // ---------- work-mode app pickers ----------
  function addApp(a) {
    if (!a || !a.path) return;
    const apps = (S.workApps || []).slice();
    if (apps.some((x) => x.path.toLowerCase() === a.path.toLowerCase())) return;
    apps.push({ name: a.name || a.path, path: a.path });
    set('workApps', apps);
    if (!S.workMode) set('workMode', true);
    render();
  }
  async function browseExe() { addApp(await api.pickExe()); }
  async function openPicker() {
    const modal = document.getElementById('modal');
    const list = document.getElementById('modalList');
    list.innerHTML = '';
    list.append(h('div', { class: 'rowDesc' }, t('checking')));
    modal.classList.remove('hidden');
    const apps = await api.runningApps();
    list.innerHTML = '';
    if (!apps.length) list.append(h('div', { class: 'rowDesc' }, t('pickEmpty')));
    apps.forEach((a) => list.append(h('div', {
      class: 'appItem',
      onclick: () => { modal.classList.add('hidden'); addApp(a); },
    }, h('div', { class: 'grow' }, h('div', { class: 'name' }, a.name), h('div', { class: 'path', title: a.path }, a.path)))));
  }
  document.getElementById('modalCancel').addEventListener('click', () => document.getElementById('modal').classList.add('hidden'));

  // ---------- render ----------
  function render() {
    L = S.lang === 'en' ? 'en' : 'zh';
    document.documentElement.lang = L === 'zh' ? 'zh-CN' : 'en';
    document.title = `${t('appName')} ${t('settings')}`;
    document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = t(e.dataset.t); });
    document.getElementById('footVer').textContent = ST.version;
    document.getElementById('quitBtn').title = t('quit');

    const nav = document.getElementById('nav');
    nav.innerHTML = '';
    PAGES.forEach(([id, key]) => nav.append(h('div', {
      class: 'navItem' + (page === id ? ' active' : ''),
      onclick: () => { page = id; render(); document.getElementById('main').scrollTop = 0; },
    }, h('span', { html: ICONS[id], style: 'display:contents' }), t(key))));

    const main = document.getElementById('main');
    const scroll = main.scrollTop;
    main.innerHTML = '';
    const build = { general: pageGeneral, input: pageInput, privacy: pagePrivacy, about: pageAbout }[page];
    main.append(...build().filter(Boolean));
    main.scrollTop = scroll;
  }

  document.getElementById('quitBtn').addEventListener('click', () => api.quit());

  api.onSettings((s) => {
    const langChanged = s.lang !== S.lang;
    const appsChanged = JSON.stringify(s.workApps) !== JSON.stringify(S.workApps);
    const pausedChanged = s.paused !== S.paused;
    const otherToggles = ['showPet', 'privacyMode', 'clickThrough', 'adminMode'].some((k) => s[k] !== S[k]);
    S = s;
    if (langChanged || appsChanged || pausedChanged || otherToggles) render();
  });
  api.onStatus((s) => { ST = s; render(); });

  Promise.all([api.getSettings(), api.getStatus()]).then(([s, st]) => {
    S = s; ST = st; render();
  });

  // query-string page selection (used by previews)
  const qp = new URLSearchParams(location.search).get('page');
  if (qp) page = qp;

  function mockApi() {
    const s = {
      lang: 'zh', langPref: 'system', skin: 'soma', scale: 100, mirror: false, reduceMotion: false, showPet: true, workMode: true,
      workApps: [], alwaysOnTop: true, clickThrough: false, liveBg: 'transparent', paused: false, layout: 'qwerty',
      keyBubble: true, keyLegend: true, kbSound: false, kbTone: 'tea', kbVolume: 1, msSound: false, msTone: 'click',
      msVolume: 1, privacyMode: false, autoLaunch: false, adminMode: false, micEnabled: true, micDevice: '', micSensitivity: 60, micBounce: 100,
    };
    return {
      getSettings: async () => s, set: () => {}, onSettings: () => {}, getStatus: async () => ({ hook: 'ok', paused: false, version: '1.0.0', repo: 'somali0128/dagong-mona' }),
      onStatus: () => {}, recall: () => {}, quit: () => {}, open: () => {}, checkUpdate: async () => ({ ok: false }),
      runningApps: async () => [], pickExe: async () => null,
    };
  }
})();
