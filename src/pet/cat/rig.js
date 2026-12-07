/* 打工Mona — Mona the cat (vector, soft & round).
 * viewBox 0 -18 400 378. A chubby cream cat lying behind the keyboard, Clack-Clack style:
 * big flat Persian face with fluffy cheeks, ginger forehead with tabby stripes, orange-tipped
 * ears, round blue eyes, pink nose, ω mouth, and two fat paws that press the keys.
 * Element ids match what pet.js animates.
 */
(function (global) {
  const C = {
    line: '#6E4A35',      // warm brown outline
    fur: '#FFF6EA',       // cream
    furShade: '#F6E3CC',
    ginger: '#F2C38E',    // forehead / ear colour
    stripe: '#E39A52',
    earIn: '#F7B5AE',
    eye: '#3E6E9E', eyeLight: '#7DB3DE', pupil: '#1D2F45', eyeLine: '#2A3548',
    nose: '#F29AA0', mouthIn: '#E06C78', blush: '#F7A8B0',
  };
  const VB = { x: 0, y: -18, w: 400, h: 378 };
  const LW = 5;

  // fluffy Persian head: smooth round top, then a ruff of fur tufts around the cheeks and chin
  const HEAD = (() => {
    const cx = 200, cy = 162, rx = 112, ry = 90;
    const P = (deg, k = 1) => {
      const a = (deg * Math.PI) / 180;
      return [cx + Math.cos(a) * rx * k * (1 + 0.06 * Math.max(0, Math.sin(a))), cy + Math.sin(a) * ry * k];
    };
    const f = (v) => v.toFixed(1);
    let d = '';
    const start = P(-8);
    d += `M${f(start[0])} ${f(start[1])}`;
    // ruff: tufts from the right cheek, under the chin, to the left cheek
    const n = 11;
    for (let i = 0; i < n; i++) {
      const a0 = -8 + (196 / n) * i, a1 = -8 + (196 / n) * (i + 1);
      const mid = (a0 + a1) / 2;
      const c = P(mid, 1.1), e = P(a1);
      d += ` Q${f(c[0])} ${f(c[1])} ${f(e[0])} ${f(e[1])}`;
    }
    // smooth top back to the start
    const l = P(188), r = start;
    d += ` C ${f(l[0] - 4)} ${f(cy - 40)} ${f(cx - 70)} ${f(cy - ry - 6)} ${cx} ${f(cy - ry - 4)}`;
    d += ` C ${f(cx + 70)} ${f(cy - ry - 6)} ${f(r[0] + 4)} ${f(cy - 40)} ${f(r[0])} ${f(r[1])} Z`;
    return d;
  })();

  function tail() {
    // a fluffy tail curling up on her right, behind the body
    const d = 'M276 334 C 330 338 356 302 350 264 C 347 242 330 236 322 250';
    return `
    <g id="tail" style="transform-origin:276px 334px">
      <path d="${d}" fill="none" stroke="${C.line}" stroke-width="40" stroke-linecap="round"/>
      <path d="${d}" fill="none" stroke="${C.fur}" stroke-width="31" stroke-linecap="round"/>
      <path d="M332 330 Q 341 322 344 310 M346 290 Q 352 283 352 272" fill="none" stroke="${C.ginger}" stroke-width="7" stroke-linecap="round"/>
    </g>`;
  }

  function body() {
    // her round loaf of a body; the keyboard hides most of it
    const d = 'M108 338 C 98 290 114 236 156 224 L 244 224 C 286 236 302 290 292 338 Z';
    return `
    <g id="torso">
      <path d="${d}" fill="${C.fur}" stroke="${C.line}" stroke-width="${LW}" stroke-linejoin="round"/>
      <path d="M150 250 Q 200 280 250 250" fill="none" stroke="${C.furShade}" stroke-width="10" stroke-linecap="round"/>
    </g>`;
  }

  function ears() {
    const ear = (s) => {
      const f = s === 'L' ? '' : 'transform="translate(400 0) scale(-1 1)"';
      const o = s === 'L' ? '118px 112px' : '282px 112px';
      return `
      <g id="ear${s}" style="transform-origin:${o}"><g ${f}>
        <path d="M98 128 Q 98 80 112 58 Q 140 66 166 90 Z" fill="${C.ginger}" stroke="${C.line}" stroke-width="${LW}" stroke-linejoin="round"/>
        <path d="M110 114 Q 111 86 119 74 Q 136 80 152 94 Z" fill="${C.earIn}"/>
        <path d="M117 96 l 7 4 M 120 84 l 6 5" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>
      </g></g>`;
    };
    return ear('L') + ear('R');
  }

  function eye(s, cx) {
    return `
      <g id="eye${s}" style="transform-origin:${cx}px 176px">
        <circle cx="${cx}" cy="176" r="19" fill="${C.eye}" stroke="${C.eyeLine}" stroke-width="3"/>
        <circle cx="${cx}" cy="180" r="12.5" fill="${C.eyeLight}"/>
        <circle cx="${cx}" cy="177" r="8" fill="${C.pupil}"/>
        <circle cx="${cx - 6}" cy="169" r="5.6" fill="#FFFFFF"/>
        <circle cx="${cx + 6}" cy="184" r="2.6" fill="#FFFFFF"/>
      </g>`;
  }

  function face() {
    return `
      <ellipse cx="132" cy="207" rx="16" ry="8.5" fill="${C.blush}" opacity=".55"/>
      <ellipse cx="268" cy="207" rx="16" ry="8.5" fill="${C.blush}" opacity=".55"/>
      <!-- the ginger bridge of her flat nose -->
      <ellipse cx="200" cy="186" rx="11" ry="15" fill="${C.ginger}" opacity=".7"/>
      <g id="eyes">${eye('L', 158)}${eye('R', 242)}</g>
      <path d="M191 195 Q 200 191 209 195 Q 205 203 200 205 Q 195 203 191 195 Z" fill="${C.nose}" stroke="#8E5A4A" stroke-width="2" stroke-linejoin="round"/>
      <path d="M200 205 L 200 209" stroke="${C.line}" stroke-width="3" stroke-linecap="round"/>
      <g id="mouth">
        <path id="mouthIdle" d="M186 208 Q 193 217 200 209 Q 207 217 214 208" fill="none" stroke="${C.line}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path id="mouthOpen" style="display:none" d="M187 208 Q 200 232 213 208 Q 206 214 200 209 Q 194 214 187 208 Z" fill="${C.mouthIn}" stroke="${C.line}" stroke-width="3" stroke-linejoin="round"/>
      </g>`;
  }

  function head() {
    return `
      <g id="ahoge" style="transform-origin:200px 72px">
        <path d="M192 74 Q 192 54 204 44 Q 202 58 212 64 Q 206 70 204 76 Z" fill="${C.fur}" stroke="${C.line}" stroke-width="4" stroke-linejoin="round"/>
      </g>
      ${ears()}
      <clipPath id="headClip"><path d="${HEAD}"/></clipPath>
      <path d="${HEAD}" fill="${C.fur}" stroke="${C.line}" stroke-width="${LW}" stroke-linejoin="round"/>
      <g clip-path="url(#headClip)">
        <!-- ginger forehead with tabby stripes -->
        <path d="M132 92 Q 200 56 268 92 Q 248 134 200 140 Q 152 134 132 92 Z" fill="${C.ginger}" opacity=".85"/>
        <path d="M186 82 Q 189 100 192 116 M200 78 L 200 118 M214 82 Q 211 100 208 116" fill="none" stroke="${C.stripe}" stroke-width="4" stroke-linecap="round"/>
        <path d="M112 136 Q 124 132 132 140 M288 136 Q 276 132 268 140" fill="none" stroke="${C.ginger}" stroke-width="4" stroke-linecap="round"/>
        <!-- soft muzzle -->
        <ellipse cx="200" cy="214" rx="38" ry="22" fill="#FFFFFF" opacity=".7"/>
        <g id="faceMove">${face()}</g>
      </g>
      <!-- whiskers -->
      <path d="M96 196 L 120 201 M 98 210 L 121 208 M304 196 L 280 201 M 302 210 L 279 208" stroke="${C.line}" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>`;
  }

  function keyboardShell() {
    return `
    <g id="keyboard">
      <rect x="90" y="290" width="220" height="58" rx="9" fill="#5E574F"/>
      <rect x="90" y="287" width="220" height="56" rx="9" fill="#ECE7DC" stroke="#5E574F" stroke-width="2.4"/>
      <g id="keys"></g>
    </g>`;
  }

  function mouse() {
    return `
    <!-- the mouse points away from her (buttons toward the viewer) -->
    <g id="mouseDev" transform="rotate(180)">
      <path d="M-13 -2 C -13 -16 13 -16 13 -2 L 13 6 C 13 18 -13 18 -13 6 Z"
        fill="#F7F4EE" stroke="#6B645B" stroke-width="2.2"/>
      <path id="mouseBtnL" d="M-11.8 -3 C -11.8 -11.6 -1 -12.3 -1 -12.3 L -1 -1 L -11.8 -1 Z" fill="#F7F4EE"/>
      <path id="mouseBtnR" d="M11.8 -3 C 11.8 -11.6 1 -12.3 1 -12.3 L 1 -1 L 11.8 -1 Z" fill="#F7F4EE"/>
      <path d="M0 -14 L 0 -1 M -12.5 -1 L 12.5 -1" stroke="#6B645B" stroke-width="1.6"/>
      <rect id="mouseWheel" x="-2" y="-11" width="4" height="6" rx="2" fill="#F0A04B"/>
      <path d="M-13 -2 C -13 -16 13 -16 13 -2 L 13 6 C 13 18 -13 18 -13 6 Z" fill="none" stroke="#6B645B" stroke-width="2.2"/>
    </g>`;
  }

  function arms() {
    // fat fluffy front legs; pet.js fills in the paths every frame
    const arm = (s) => `
      <g id="arm${s}">
        <path class="armOutline" d="" fill="none" stroke="${C.line}" stroke-width="27" stroke-linecap="round"/>
        <path class="gloveOutline" d="" fill="none" stroke="${C.line}" stroke-width="27" stroke-linecap="round"/>
        <path class="armFill" d="" fill="none" stroke="${C.fur}" stroke-width="18" stroke-linecap="round"/>
        <path class="gloveFill" d="" fill="none" stroke="${C.fur}" stroke-width="18" stroke-linecap="round"/>
        <ellipse class="cuff" cx="0" cy="0" rx="0" ry="0" style="display:none"/>
        <ellipse class="hand" cx="0" cy="0" rx="15" ry="12" fill="${C.fur}" stroke="${C.line}" stroke-width="4.5"/>
        <ellipse class="handHi" cx="0" cy="0" rx="4" ry="2.6" fill="#FFFFFF" opacity=".85"/>
      </g>`;
    return arm('L') + arm('R');
  }

  function build() {
    return `
<svg id="rig" viewBox="${VB.x} ${VB.y} ${VB.w} ${VB.h}" xmlns="http://www.w3.org/2000/svg">
  <g id="stage">
    <g id="character" style="transform-origin:200px 340px">
      ${tail()}
      ${body()}
      <g id="headFlip">
      <g id="head" style="transform-origin:200px 236px">
        ${head()}
      </g>
      </g>
    </g>
    ${keyboardShell()}
    <g id="mouseWrap" transform="translate(66 322)">${mouse()}</g>
    ${arms()}
  </g>
</svg>`;
  }

  global.QQRig = { build, VB, HAND: { rx: 15, ry: 12 }, FACE_AMP: 0.5, skin: 'mona' };
})(typeof window !== 'undefined' ? window : globalThis);
