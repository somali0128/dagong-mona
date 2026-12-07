/* 打工Mona — pet window animation engine. */
(function () {
  const api = window.qq || null; // provided by preload; null in a plain browser preview
  const KB = window.QQKeyboard;

  const RIG = window.QQRig;
  document.getElementById('wrap').innerHTML = RIG.build();
  const $ = (id) => document.getElementById(id);
  const el = {
    stage: $('stage'), headFlip: $('headFlip'), character: $('character'), head: $('head'), tail: $('tail'),
    eyeL: $('eyeL'), eyeR: $('eyeR'), eyes: $('eyes'), ahoge: $('ahoge'), earL: $('earL'), earR: $('earR'),
    keys: $('keys'), mouseWrap: $('mouseWrap'), btnL: $('mouseBtnL'), btnR: $('mouseBtnR'), wheel: $('mouseWheel'),
    mouthIdle: $('mouthIdle'), mouthOpen: $('mouthOpen'), faceMove: $('faceMove'), bubbles: $('bubbles'), svg: $('rig'),
  };

  // ---------- settings ----------
  let S = {
    mirror: false, reduceMotion: false, privacyMode: false, paused: false,
    keyBubble: true, keyLegend: true, layout: 'qwerty',
    kbSound: false, kbVolume: 1, msSound: false, msVolume: 1,
    liveBg: 'transparent', clickThrough: false, lang: 'zh',
  };

  function applySettings(next) {
    const prevLayout = S.layout, prevLegend = S.keyLegend, prevMirror = S.mirror;
    S = Object.assign({}, S, next);
    document.body.classList.remove('bg-green', 'bg-blue', 'bg-magenta');
    if (S.liveBg && S.liveBg !== 'transparent') document.body.classList.add('bg-' + S.liveBg);
    el.stage.setAttribute('transform', S.mirror ? 'translate(400 0) scale(-1 1)' : '');
    // keep her face/accessories un-mirrored (moon clip stays on her right, eye colours stay put)
    el.headFlip.setAttribute('transform', S.mirror ? 'translate(400 0) scale(-1 1)' : '');
    // the PSD hair (braid side) also stays as drawn
    document.querySelectorAll('.hairFlip').forEach((g) => g.setAttribute('transform', S.mirror ? 'translate(400 0) scale(-1 1)' : ''));
    if (prevLayout !== S.layout || prevLegend !== S.keyLegend || prevMirror !== S.mirror || !el.keys.childNodes.length) {
      KB.renderKeys(el.keys, S.layout, S.keyLegend, S.mirror);
    }
    if (window.QQMic) window.QQMic.sync(S);
  }
  KB.renderKeys(el.keys, S.layout, S.keyLegend, S.mirror);

  const talkParts = Array.from(document.querySelectorAll('[data-talk]'));

  // ---------- rig state ----------
  const SHOULDER = RIG.SHOULDER || { L: { x: 154, y: 260 }, R: { x: 246, y: 260 } };
  const REST = RIG.REST || { L: { x: 172, y: 300 }, R: { x: 228, y: 300 } };
  const PIVOT = { x: 200, y: 340 };
  const MOUSE_HOME = { x: 66, y: 322 };

  const hands = {
    L: { x: REST.L.x, y: REST.L.y, tx: REST.L.x, ty: REST.L.y, press: 0, lastUse: 0 },
    R: { x: REST.R.x, y: REST.R.y, tx: REST.R.x, ty: REST.R.y, press: 0, lastUse: 0 },
  };
  const st = {
    lean: 0, leanT: 0, headTilt: 0, headTiltT: 0,
    eyeX: 0, eyeY: 0, eyeTX: 0, eyeTY: 0, lookAt: 0, focus: 0,
    mouseMode: false, lastMouse: 0, mx: MOUSE_HOME.x, my: MOUSE_HOME.y, mtx: MOUSE_HOME.x, mty: MOUSE_HOME.y,
    bounce: 0, blinkAt: performance.now() + 2500, blinkT: 0,
    recentKeys: [], mouthUntil: 0, earTwitchAt: performance.now() + 5000, earTwitch: 0,
    lastKeyAt: -1e9, nextHand: 'L',
  };
  const downKeys = new Map(); // keycode -> id (for highlight + sound de-dup)

  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function rotPt(p, deg) {
    const r = (deg * Math.PI) / 180;
    const dx = p.x - PIVOT.x, dy = p.y - PIVOT.y;
    return { x: PIVOT.x + dx * Math.cos(r) - dy * Math.sin(r), y: PIVOT.y + dx * Math.sin(r) + dy * Math.cos(r) };
  }

  function drawArm(side, shoulder, hand) {
    const g = $('arm' + side);
    const dx = hand.x - shoulder.x, dy = hand.y - shoulder.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    const out = side === 'L' ? -1 : 1;
    // wrist sits a bit before the hand
    const wrist = { x: hand.x - ux * 9, y: hand.y - uy * 9 };
    const ctrl = { x: (shoulder.x + wrist.x) / 2 + out * 4 * Math.abs(uy), y: (shoulder.y + wrist.y) / 2 - 2 };
    const sleeve = `M${shoulder.x.toFixed(1)} ${shoulder.y.toFixed(1)} Q${ctrl.x.toFixed(1)} ${ctrl.y.toFixed(1)} ${wrist.x.toFixed(1)} ${wrist.y.toFixed(1)}`;
    const glove = `M${wrist.x.toFixed(1)} ${wrist.y.toFixed(1)} L${(hand.x - ux * 2).toFixed(1)} ${(hand.y - uy * 2).toFixed(1)}`;
    g.querySelector('.armOutline').setAttribute('d', sleeve);
    g.querySelector('.armFill').setAttribute('d', sleeve);
    g.querySelector('.gloveOutline').setAttribute('d', glove);
    g.querySelector('.gloveFill').setAttribute('d', glove);
    const ang = (Math.atan2(uy, ux) * 180) / Math.PI;
    const cuff = g.querySelector('.cuff');
    cuff.setAttribute('cx', wrist.x); cuff.setAttribute('cy', wrist.y);
    cuff.setAttribute('transform', `rotate(${(ang + 90).toFixed(1)} ${wrist.x.toFixed(1)} ${wrist.y.toFixed(1)})`);
    const h = hands[side];
    const squash = 1 - h.press * 0.22;
    const HS = RIG.HAND || { rx: 10.5, ry: 9 };
    // (a rig may draw the paw twice: outline underneath the leg, fill on top, so no seam shows)
    g.querySelectorAll('.hand').forEach((hEl) => {
      hEl.setAttribute('cx', hand.x); hEl.setAttribute('cy', hand.y);
      hEl.setAttribute('ry', (HS.ry * squash).toFixed(2)); hEl.setAttribute('rx', (HS.rx * (1 + h.press * 0.12)).toFixed(2));
    });
    const hi = g.querySelector('.handHi');
    hi.setAttribute('cx', hand.x - 3); hi.setAttribute('cy', hand.y - 3 * squash);
  }

  // ---------- input handling ----------
  function setHandTarget(side, x, y) {
    const h = hands[side];
    const lim = side === 'L' ? [98, 214] : [186, 302];
    h.tx = clamp(x, lim[0], lim[1]);
    h.ty = clamp(y, 288, 336);
    h.lastUse = performance.now();
  }

  function tap(side, strength = 1) {
    hands[side].press = Math.max(hands[side].press, strength);
    hands[side].lastUse = performance.now();
  }

  function svgToPx(x, y) {
    const r = el.svg.getBoundingClientRect();
    const { x: VB_X, y: VB_Y, w: VB_W, h: VB_H } = window.QQRig.VB;
    const s = Math.min(r.width / VB_W, r.height / VB_H);
    const ox = r.left + (r.width - VB_W * s) / 2, oy = r.top + (r.height - VB_H * s) / 2;
    const vx = S.mirror ? 400 - x : x;
    return { x: ox + (vx - VB_X) * s, y: oy + (y - VB_Y) * s };
  }

  function bubble(label, k) {
    const p = svgToPx(k.cx, k.y - 2);
    const b = document.createElement('div');
    b.className = 'bubble';
    b.textContent = label;
    b.style.left = p.x + 'px';
    b.style.top = p.y + 'px';
    el.bubbles.appendChild(b);
    while (el.bubbles.childNodes.length > 6) el.bubbles.removeChild(el.bubbles.firstChild);
    setTimeout(() => b.remove(), 760);
  }

  function onKeyDown(code) {
    const now = performance.now();
    const isRepeat = downKeys.has(code);
    if (S.kbSound && !isRepeat) window.QQSound.tea(S.kbVolume, code === 57);
    st.lastKeyAt = now;
    st.recentKeys.push(now);
    st.recentKeys = st.recentKeys.filter((t) => now - t < 1000);
    if (st.recentKeys.length >= 6) st.mouthUntil = now + 500;
    st.bounce = S.reduceMotion ? 0.3 : 1;

    if (S.privacyMode) {
      downKeys.set(code, null);
      if (isRepeat) return;
      // double tap with both hands, at rest position
      exitMouseMode();
      ['L', 'R'].forEach((s) => setHandTarget(s, REST[s].x, REST[s].y));
      tap('L'); tap('R');
      setTimeout(() => { tap('L', 0.7); tap('R', 0.7); }, 110);
      return;
    }

    const r = KB.resolve(code, S.layout);
    if (!r) { downKeys.set(code, null); if (isRepeat) return; tap(st.nextHand); st.nextHand = st.nextHand === 'L' ? 'R' : 'L'; return; }
    const k = KB.KEYS[r.id];
    downKeys.set(code, r.id);
    const keyEl = $('k-' + r.id);
    if (keyEl) keyEl.classList.add('down');
    if (S.keyBubble && !isRepeat) bubble(r.label, k);
    if (isRepeat) return;

    // which hand: by side of the board, alternating near the middle
    let side = k.cx < 200 ? 'L' : 'R';
    if (Math.abs(k.cx - 200) < 14) side = st.nextHand;
    if (r.id === 'Space') side = st.nextHand;
    st.nextHand = side === 'L' ? 'R' : 'L';
    if (side === 'L' && st.mouseMode) exitMouseMode();
    setHandTarget(side, k.cx, k.cy - 1);
    hands[side].x = lerp(hands[side].x, hands[side].tx, 0.6);
    hands[side].y = lerp(hands[side].y, hands[side].ty, 0.6);
    tap(side);
  }

  function onKeyUp(code) {
    const id = downKeys.get(code);
    downKeys.delete(code);
    if (id) {
      // only release highlight if no other held keycode maps to the same key
      for (const v of downKeys.values()) if (v === id) return;
      const keyEl = $('k-' + id);
      if (keyEl) keyEl.classList.remove('down');
    }
  }

  function enterMouseMode() {
    if (!st.mouseMode) st.mouseMode = true;
    st.lastMouse = performance.now();
  }
  function exitMouseMode() {
    st.mouseMode = false;
  }

  function onMouseMove(m) {
    // m: { nx, ny } cursor position normalised over the whole desktop, { dx, dy } offset from pet centre (px)
    enterMouseMode();
    // she faces you: your mouse going left (toward your keyboard) moves hers toward hers;
    // the stage is flipped in mirror mode, so the same mapping then follows your hand directly
    const nx = 1 - m.nx;
    st.mtx = MOUSE_HOME.x + (nx - 0.5) * 26;
    st.mty = MOUSE_HOME.y + (m.ny - 0.5) * 16;
    look(m.dx, m.dy);
  }

  // gaze: a unit-ish vector toward the cursor (full strength ~300 px away)
  function look(dx, dy) {
    const d = Math.hypot(dx, dy) || 1;
    const k = clamp(d / 300, 0, 1);
    st.eyeTX = (dx / d) * k;
    st.eyeTY = (dy / d) * k;
    st.headTiltT = clamp(dx / 260, -1, 1) * 5;
    st.lookAt = performance.now();
  }

  function onMouseDown(btn) {
    if (S.msSound && btn >= 1 && btn <= 3) window.QQSound.click(S.msVolume);
    enterMouseMode();
    tap('L', 0.6);
    if (S.privacyMode) return;
    if (btn === 1) el.btnL.classList.add('down');
    if (btn === 2) el.btnR.classList.add('down');
  }
  function onMouseUp(btn) {
    if (btn === 1) el.btnL.classList.remove('down');
    if (btn === 2) el.btnR.classList.remove('down');
  }
  function onWheel() {
    enterMouseMode();
    el.wheel.style.fill = '#D98B33';
    clearTimeout(onWheel._t);
    onWheel._t = setTimeout(() => { el.wheel.style.fill = ''; }, 140);
  }

  function handleInput(e) {
    if (!e || S.paused) return;
    const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
    if (e.t === 'mm' || e.t === 'look') e = { t: e.t, nx: num(e.nx), ny: num(e.ny), dx: num(e.dx), dy: num(e.dy) };
    try {
    switch (e.t) {
      case 'kd': onKeyDown(e.code); break;
      case 'ku': onKeyUp(e.code); break;
      case 'mm': onMouseMove(e); break;
      case 'md': onMouseDown(e.button); break;
      case 'mu': onMouseUp(e.button); break;
      case 'wh': onWheel(); break;
      case 'look': look(e.dx, e.dy); break;
    }
    } catch (err) { console.error(err); }
  }

  // ---------- frame loop ----------
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); // keep the loop alive whatever happens below
    try { step(now); } catch (err) { console.error(err); }
  }
  function step(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    const t = now / 1000;
    const rm = S.reduceMotion;
    const k = 1 - Math.pow(0.0005, dt); // ~fast smoothing
    const ks = 1 - Math.pow(0.02, dt);  // slow smoothing

    // mouse mode timeout
    if (st.mouseMode && now - st.lastMouse > 1400) exitMouseMode();
    st.leanT = st.mouseMode ? (rm ? -3 : -7) : 0;
    st.lean = lerp(st.lean, st.leanT, ks);
    // looking at the cursor fades back to the middle after a while without mouse moves
    if (now - st.lookAt > 4000) { st.eyeTX *= 1 - dt * 0.8; st.eyeTY *= 1 - dt * 0.8; st.headTiltT *= 1 - dt * 0.8; }
    // typing → looks down at the keyboard (eased in, eased back out)
    const typing = now - st.lastKeyAt < 1200 && !st.mouseMode;
    st.focus = lerp(st.focus, typing ? 1 : 0, 1 - Math.pow(typing ? 0.002 : 0.06, dt));
    st.headTilt = lerp(st.headTilt, st.headTiltT * (1 - st.focus * 0.7) + (st.mouseMode ? -2 : 0), ks);

    // mouse device follows the cursor
    st.mx = lerp(st.mx, st.mouseMode ? st.mtx : st.mx, k);
    st.my = lerp(st.my, st.mouseMode ? st.mty : st.my, k);
    el.mouseWrap.setAttribute('transform', `translate(${st.mx.toFixed(2)} ${st.my.toFixed(2)})`);

    // hands
    ['L', 'R'].forEach((s) => {
      const h = hands[s];
      if (s === 'L' && st.mouseMode) { h.tx = st.mx; h.ty = st.my - 3; }
      else if (now - h.lastUse > 380) { h.tx = REST[s].x; h.ty = REST[s].y; }
      h.x = lerp(h.x, h.tx, k);
      h.y = lerp(h.y, h.ty, k);
      h.press = Math.max(0, h.press - dt * 9);
    });

    // body
    st.bounce = Math.max(0, st.bounce - dt * 7);
    const breathe = rm ? 0 : Math.sin(t * 2.1) * 1.3;
    const dip = st.bounce * (rm ? 0.6 : 1.6);
    el.character.style.transform = `translateY(${(breathe + dip).toFixed(2)}px) rotate(${st.lean.toFixed(2)}deg)`;
    const fz = st.focus * (rm ? 0.6 : 1);
    // the whole head leans toward the cursor and dips when typing
    el.head.style.transform = `translate(${(st.eyeX * (rm ? 2 : 5) * (1 - fz)).toFixed(2)}px, ${(fz * 7 + st.eyeY * 2).toFixed(2)}px) rotate(${(st.headTilt + (rm ? 0 : Math.sin(t * 1.05) * 0.8)).toFixed(2)}deg)`;
    el.tail.style.transform = `rotate(${rm ? 0 : (Math.sin(t * 1.6) * 7).toFixed(2)}deg)`;
    el.ahoge.style.transform = `rotate(${rm ? 0 : (Math.sin(t * 2.6 + 1) * 4 - st.bounce * 4).toFixed(2)}deg)`;

    // ear twitch
    if (!rm && now > st.earTwitchAt) { st.earTwitch = 1; st.earTwitchAt = now + 4000 + Math.random() * 6000; }
    st.earTwitch = Math.max(0, st.earTwitch - dt * 5);
    const tw = Math.sin(st.earTwitch * Math.PI * 3) * st.earTwitch * 6;
    el.earL.style.transform = `rotate(${(-tw).toFixed(2)}deg)`;
    el.earR.style.transform = `rotate(${(tw * 0.5).toFixed(2)}deg)`;

    // eyes + blink
    st.eyeX = lerp(st.eyeX, st.eyeTX, k);
    st.eyeY = lerp(st.eyeY, st.eyeTY, k);
    if (now > st.blinkAt) { st.blinkT = 1; st.blinkAt = now + 2600 + Math.random() * 3800; }
    st.blinkT = Math.max(0, st.blinkT - dt * 7);
    const blink = 1 - Math.sin(st.blinkT * Math.PI) * 0.92;
    // the whole face (eyes, nose, mouth, blush) slides toward where she looks, inside the head,
    // so she seems to turn her head; looking down at the keys while typing
    const amp = (rm ? 0.45 : 1) * (RIG.FACE_AMP || 1);
    const fx = st.eyeX * 26 * amp * (1 - fz * 0.6);
    const noBlink = el.eyeL && el.eyeL.dataset.noblink;
    const fy = (st.eyeY * 20 * (1 - fz) + fz * 26) * amp;
    el.faceMove.setAttribute('transform', `translate(${fx.toFixed(2)} ${fy.toFixed(2)})`);
    const eyeT = noBlink ? '' : `scaleY(${blink.toFixed(3)})`;
    el.eyeL.style.transform = eyeT;
    el.eyeR.style.transform = eyeT;

    // mouth
    // the open mouth only shows while you talk into the microphone
    const MIC = window.QQMic;
    const open = !!(MIC && MIC.speaking && MIC.open);
    if (open !== st.talkShown) {
      st.talkShown = open;
      el.mouthOpen.style.display = open ? '' : 'none';
      el.mouthIdle.style.display = open ? 'none' : '';
      talkParts.forEach((e) => { e.style.display = (e.dataset.talk === 'on') === open ? '' : 'none'; });
    }

    // arms follow the (rotated) shoulders
    ['L', 'R'].forEach((s) => {
      const h = hands[s];
      // the armpit slides a little with the paw, so the whole shoulder works when she reaches
      const fol = RIG.SHOULDER_FOLLOW || 0;
      const shx = clamp((h.x - REST[s].x) * fol, -24, 24), shy = clamp((h.y - REST[s].y) * fol * 0.5, -8, 12);
      const sh = rotPt({ x: SHOULDER[s].x + shx, y: SHOULDER[s].y + shy + breathe + dip }, st.lean);
      drawArm(s, sh, { x: h.x, y: h.y + h.press * 3 });
    });
  }
  requestAnimationFrame(frame);

  // ---------- window interaction (drag, menu, click-through) ----------
  let ignoring = null;
  function setIgnore(v) {
    if (!api || ignoring === v) return;
    ignoring = v;
    api.setIgnoreMouse(v);
  }
  // PSD images: only their painted pixels count (coarse silhouette from psd/layers.js)
  const HIT = window.QQ_PSD_HIT;
  function overImage(t, x, y) {
    const ctm = t.getScreenCTM && t.getScreenCTM();
    if (!HIT || !ctm) return true;
    const pt = el.svg.createSVGPoint(); pt.x = x; pt.y = y;
    const p = pt.matrixTransform(ctm.inverse());
    const gx = Math.floor(p.x / HIT.cell), gy = Math.floor(p.y / HIT.cell);
    if (gy < 0 || gy >= HIT.h || gx < 0 || gx >= HIT.w) return false;
    const runs = HIT.rows[gy];
    for (let i = 0; i < runs.length; i += 2) if (gx >= runs[i] && gx < runs[i] + runs[i + 1]) return true;
    return false;
  }
  function overPet(x, y) {
    const t = document.elementFromPoint(x, y);
    if (!(t && t !== el.svg && t.closest && t.closest('#stage'))) return false;
    return t.tagName === 'image' ? overImage(t, x, y) : true;
  }
  function hoverAt(cx, cy) {
    if (S.clickThrough) return;
    if (document.body.classList.contains('dragging')) return;
    setIgnore(!overPet(cx, cy));
  }
  window.addEventListener('mousemove', (e) => hoverAt(e.clientX, e.clientY));
  window.addEventListener('mouseleave', () => { if (!document.body.classList.contains('dragging')) setIgnore(true); });
  window.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || !overPet(e.clientX, e.clientY) || !api) return;
    document.body.classList.add('dragging');
    api.dragStart();
  });
  window.addEventListener('mouseup', () => {
    if (!document.body.classList.contains('dragging')) return;
    document.body.classList.remove('dragging');
    if (api) api.dragEnd();
  });
  window.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (api) api.showMenu();
  });

  if (window.QQMic) {
    // a tiny hop when they start talking, smaller ones on the syllables
    // (how big is the user's choice: micBounce, percent)
    const hop = () => (S.micBounce == null ? 1 : Math.max(0, Math.min(3, S.micBounce / 100))) * (S.reduceMotion ? 0.4 : 1);
    window.QQMic.onOnset = () => { st.bounce = Math.max(st.bounce, 0.7 * hop()); };
    window.QQMic.onFlap = () => { st.bounce = Math.max(st.bounce, 0.3 * hop()); };
    window.QQMic.reportTo(api);
  }
  if (api) {
    if (api.onMicRetry) api.onMicRetry(() => window.QQMic && window.QQMic.retry(S));
    api.onInput(handleInput);
    if (api.onHover) api.onHover((p) => { if (p) hoverAt(p.x, p.y); else if (!document.body.classList.contains('dragging')) setIgnore(true); });
    if (api.onDragBegan) api.onDragBegan(() => document.body.classList.add('dragging'));
    api.onSettings((s) => { const ct = S.clickThrough; applySettings(s); if (ct !== S.clickThrough) ignoring = null; });
    api.onDragEnded(() => { document.body.classList.remove('dragging'); ignoring = null; });
    api.getSettings().then((s) => applySettings(s));
    setIgnore(true);
  }

  // expose for preview/testing
  window.QQPet = { input: handleInput, applySettings, state: st, hands };
})();
