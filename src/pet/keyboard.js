/* Mini 60% keyboard: geometry, keycode → key mapping, layouts, legends. */
(function (global) {
  // keycodes are libuiohook VC_* codes (scan-code based), as sent by uiohook-napi
  // rows of [id, widthUnits, keycode]
  const ROWS = [
    [['Backquote', 1, 41], ['1', 1, 2], ['2', 1, 3], ['3', 1, 4], ['4', 1, 5], ['5', 1, 6], ['6', 1, 7], ['7', 1, 8], ['8', 1, 9], ['9', 1, 10], ['0', 1, 11], ['Minus', 1, 12], ['Equal', 1, 13], ['Backspace', 2, 14]],
    [['Tab', 1.5, 15], ['Q', 1, 16], ['W', 1, 17], ['E', 1, 18], ['R', 1, 19], ['T', 1, 20], ['Y', 1, 21], ['U', 1, 22], ['I', 1, 23], ['O', 1, 24], ['P', 1, 25], ['BracketLeft', 1, 26], ['BracketRight', 1, 27], ['Backslash', 1.5, 43]],
    [['CapsLock', 1.75, 58], ['A', 1, 30], ['S', 1, 31], ['D', 1, 32], ['F', 1, 33], ['G', 1, 34], ['H', 1, 35], ['J', 1, 36], ['K', 1, 37], ['L', 1, 38], ['Semicolon', 1, 39], ['Quote', 1, 40], ['Enter', 2.25, 28]],
    [['ShiftLeft', 2.25, 42], ['Z', 1, 44], ['X', 1, 45], ['C', 1, 46], ['V', 1, 47], ['B', 1, 48], ['N', 1, 49], ['M', 1, 50], ['Comma', 1, 51], ['Period', 1, 52], ['Slash', 1, 53], ['ShiftRight', 2.75, 54]],
    [['ControlLeft', 1.25, 29], ['MetaLeft', 1.25, 3675], ['AltLeft', 1.25, 56], ['Space', 6.25, 57], ['AltRight', 1.25, 3640], ['Fn', 1.25, -1], ['ContextMenu', 1.25, 3677], ['ControlRight', 1.25, 3613]],
  ];

  const BASE_LEGEND = {
    Backquote: '`', Minus: '-', Equal: '=', Backspace: '⌫', Tab: 'Tab', BracketLeft: '[', BracketRight: ']',
    Backslash: '\\', CapsLock: 'Caps', Semicolon: ';', Quote: "'", Enter: 'Enter', ShiftLeft: 'Shift',
    Comma: ',', Period: '.', Slash: '/', ShiftRight: 'Shift', ControlLeft: 'Ctrl', MetaLeft: 'Win',
    AltLeft: 'Alt', Space: '', AltRight: 'Alt', Fn: 'Fn', ContextMenu: '☰', ControlRight: 'Ctrl',
  };

  // legend overrides per layout (physical position id → printed char)
  const LAYOUTS = {
    qwerty: {},
    azerty: {
      Backquote: '²', '1': '&', '2': 'é', '3': '"', '4': "'", '5': '(', '6': '-', '7': 'è', '8': '_', '9': 'ç', '0': 'à', Minus: ')',
      Q: 'A', W: 'Z', A: 'Q', Semicolon: 'M', Quote: 'ù', Backslash: '*', BracketLeft: '^', BracketRight: '$',
      Z: 'W', M: ',', Comma: ';', Period: ':', Slash: '!',
    },
    qwertz: {
      Backquote: '^', Minus: 'ß', Equal: '´', Y: 'Z', Z: 'Y', BracketLeft: 'Ü', BracketRight: '+',
      Semicolon: 'Ö', Quote: 'Ä', Backslash: '#', Slash: '-', AltRight: 'AltGr',
    },
    dvorak: {
      Minus: '[', Equal: ']', Q: "'", W: ',', E: '.', R: 'P', T: 'Y', Y: 'F', U: 'G', I: 'C', O: 'R', P: 'L',
      BracketLeft: '/', BracketRight: '=', A: 'A', S: 'O', D: 'E', F: 'U', G: 'I', H: 'D', J: 'H', K: 'T', L: 'N',
      Semicolon: 'S', Quote: '-', Z: ';', X: 'Q', C: 'J', V: 'K', B: 'X', N: 'B', M: 'M', Comma: 'W', Period: 'V', Slash: 'Z',
    },
  };

  // keys that are not on a 60% board: keycode → [positionId, bubble label]
  const EXTRA = {
    1: ['Backquote', 'Esc'],
    59: ['1', 'F1'], 60: ['2', 'F2'], 61: ['3', 'F3'], 62: ['4', 'F4'], 63: ['5', 'F5'], 64: ['6', 'F6'],
    65: ['7', 'F7'], 66: ['8', 'F8'], 67: ['9', 'F9'], 68: ['0', 'F10'], 87: ['Minus', 'F11'], 88: ['Equal', 'F12'],
    3639: ['Equal', 'PrtSc'], 70: ['Equal', 'ScrLk'], 3653: ['Equal', 'Pause'],
    3666: ['Backspace', 'Ins'], 3667: ['Backspace', 'Del'], 3655: ['Backslash', 'Home'], 3663: ['Backslash', 'End'],
    3657: ['Backspace', 'PgUp'], 3665: ['Enter', 'PgDn'],
    57416: ['Slash', '↑'], 57419: ['AltRight', '←'], 57424: ['ContextMenu', '↓'], 57421: ['ControlRight', '→'],
    3676: ['MetaLeft', 'Win'], 69: ['Backspace', 'NumLk'],
    3612: ['Enter', 'Enter'],
    // numpad
    82: ['M', '0'], 79: ['J', '1'], 80: ['K', '2'], 81: ['L', '3'], 75: ['U', '4'], 76: ['I', '5'], 77: ['O', '6'],
    71: ['7', '7'], 72: ['8', '8'], 73: ['9', '9'], 83: ['Period', '.'], 78: ['Equal', '+'], 74: ['Minus', '-'],
    3637: ['Slash', '/'], 55: ['8', '*'],
    // e0-prefixed arrows / nav as reported by some hooks
    61000: ['Slash', '↑'], 61003: ['AltRight', '←'], 61008: ['ContextMenu', '↓'], 61005: ['ControlRight', '→'],
    60999: ['Backslash', 'Home'], 61007: ['Backslash', 'End'], 61001: ['Backspace', 'PgUp'], 61009: ['Enter', 'PgDn'],
    61010: ['Backspace', 'Ins'], 61011: ['Backspace', 'Del'],
  };

  const BUBBLE_NAME = {
    Backspace: 'Backspace', Space: 'Space', Enter: 'Enter', MetaLeft: 'Win', ContextMenu: 'Menu', CapsLock: 'Caps',
  };

  const GEOM = { x0: 99, y0: 293, width: 202, rowH: 9.6, keyH: 8, gap: 0.9, units: 15 };

  const KB_CX = GEOM.x0 + GEOM.width / 2;
  const KB_CY = GEOM.y0 + ((ROWS.length - 1) * GEOM.rowH + GEOM.keyH) / 2;

  function buildKeys() {
    const u = GEOM.width / GEOM.units;
    const keys = {};
    const byCode = {};
    ROWS.forEach((row, r) => {
      let x = GEOM.x0;
      row.forEach(([id, w, code]) => {
        const k = { id, x: x + GEOM.gap / 2, y: GEOM.y0 + r * GEOM.rowH, w: w * u - GEOM.gap, h: GEOM.keyH, row: r, code };
        // The keyboard faces Qiuqiu, so seen from the viewer it is turned 180°:
        // space bar nearest to her, number row nearest to the viewer, Q/A/Z on the viewer's right.
        k.x = 2 * KB_CX - k.x - k.w;
        k.y = 2 * KB_CY - k.y - k.h;
        k.cx = k.x + k.w / 2; k.cy = k.y + k.h / 2;
        keys[id] = k;
        if (code >= 0) byCode[code] = id;
        x += w * u;
      });
    });
    return { keys, byCode };
  }

  const { keys: KEYS, byCode: BY_CODE } = buildKeys();
  const ACCENT = new Set(['Backquote', 'Enter']);

  function legendFor(id, layout) {
    const ov = (LAYOUTS[layout] || {})[id];
    if (ov !== undefined) return ov;
    if (BASE_LEGEND[id] !== undefined) return BASE_LEGEND[id];
    return id;
  }

  function renderKeys(container, layout, showLegends, mirrored) {
    const NS = 'http://www.w3.org/2000/svg';
    container.innerHTML = '';
    Object.values(KEYS).forEach((k) => {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'key' + (ACCENT.has(k.id) ? ' accent' : ''));
      g.setAttribute('id', 'k-' + k.id);
      const shadow = document.createElementNS(NS, 'rect');
      shadow.setAttribute('x', k.x); shadow.setAttribute('y', k.y + 1.2);
      shadow.setAttribute('width', k.w); shadow.setAttribute('height', k.h);
      shadow.setAttribute('rx', 1.6); shadow.setAttribute('class', 'keyShadow');
      const cap = document.createElementNS(NS, 'rect');
      cap.setAttribute('x', k.x); cap.setAttribute('y', k.y);
      cap.setAttribute('width', k.w); cap.setAttribute('height', k.h);
      cap.setAttribute('rx', 1.6); cap.setAttribute('class', 'keyCap');
      g.appendChild(shadow); g.appendChild(cap);
      if (showLegends) {
        const t = document.createElementNS(NS, 'text');
        const label = legendFor(k.id, layout);
        t.textContent = label;
        t.setAttribute('x', k.cx); t.setAttribute('y', k.cy); t.setAttribute('dominant-baseline', 'central');
        t.setAttribute('class', 'keyLegend');
        t.setAttribute('font-size', label.length > 2 ? 3.4 : 4.6);
        // legends are printed for Qiuqiu, so they read upside-down to the viewer
        // (the mirrored stage already flips x, so only y is flipped then)
        t.setAttribute('transform', mirrored
          ? `translate(0 ${2 * k.cy}) scale(1 -1)`
          : `rotate(180 ${k.cx} ${k.cy})`);
        g.appendChild(t);
      }
      container.appendChild(g);
    });
  }

  /** keycode → { id, label } or null */
  function resolve(keycode, layout) {
    if (BY_CODE[keycode] !== undefined) {
      const id = BY_CODE[keycode];
      let label = BUBBLE_NAME[id] || legendFor(id, layout);
      if (keycode === 1) label = 'Esc';
      return { id, label };
    }
    if (EXTRA[keycode]) return { id: EXTRA[keycode][0], label: EXTRA[keycode][1] };
    return null;
  }

  global.QQKeyboard = { KEYS, GEOM, renderKeys, resolve, LAYOUTS: Object.keys(LAYOUTS) };
})(typeof window !== 'undefined' ? window : globalThis);
