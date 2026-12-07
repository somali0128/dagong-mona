/* 打工Mona — Mona the cat, drawn in the Clack-Clack style: a flat, softly shaded cat sitting
 * upright behind the keyboard, thin warm outline, colour-point gradients, long front legs that
 * reach down to tap the keys (and stretch over to the mouse).
 * Mona: cream long-haired Persian, ginger ears and ginger mask around the nose, faint tabby
 * stripes on the forehead, fluffy cheeks and chest, round blue eyes, a soft ω mouth.
 * viewBox 0 -18 400 378. Element ids match what pet.js animates.
 */
(function (global) {
  const C = {
    line: '#6B5242',
    fur: '#F8EEDF', furLight: '#FFF9F0', furShade: '#EAD9C2',
    ginger: '#E8AE72', gingerDeep: '#D98F4E',
    earIn: '#F4B9A8',
    eye: '#69B9E8', eyeDeep: '#3C8CC4', pupil: '#2A2420',
    nose: '#E9939A', mouthIn: '#D9707C',
  };
  const VB = { x: 0, y: -18, w: 400, h: 378 };
  const OL = 1.8; // outline width (thin, like Clack-Clack)

  const defs = `
  <defs>
    <!-- ginger colour-point mask around the nose and muzzle -->
    <radialGradient id="mask" cx="200" cy="84" r="40" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${C.ginger}" stop-opacity=".95"/>
      <stop offset=".55" stop-color="${C.ginger}" stop-opacity=".45"/>
      <stop offset="1" stop-color="${C.ginger}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cap" cx="200" cy="10" r="46" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${C.ginger}" stop-opacity=".7"/>
      <stop offset="1" stop-color="${C.ginger}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ear" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${C.gingerDeep}"/><stop offset="1" stop-color="${C.ginger}"/>
    </linearGradient>
    <!-- legs: cream, a little warmer toward the paws -->
    <linearGradient id="leg" x1="0" y1="150" x2="0" y2="320" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${C.fur}"/><stop offset=".7" stop-color="${C.fur}"/><stop offset="1" stop-color="#EFD3B0"/>
    </linearGradient>
    <linearGradient id="body" x1="0" y1="100" x2="0" y2="300" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${C.furLight}"/><stop offset="1" stop-color="${C.furShade}"/>
    </linearGradient>
    <radialGradient id="eyeG" cx=".5" cy=".4" r=".6">
      <stop offset="0" stop-color="#9AD6F7"/><stop offset=".7" stop-color="${C.eye}"/><stop offset="1" stop-color="${C.eyeDeep}"/>
    </radialGradient>
    <!-- the legs grow out of the body: their outline fades in below the shoulders -->
    <linearGradient id="legFade" x1="0" y1="150" x2="0" y2="215" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="1"/>
    </linearGradient>
    <mask id="legMask" maskUnits="userSpaceOnUse" x="-100" y="-100" width="600" height="600" style="mask-type:alpha">
      <rect x="-100" y="-100" width="600" height="600" fill="url(#legFade)"/>
    </mask>
    <linearGradient id="tailG" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${C.fur}"/><stop offset="1" stop-color="${C.ginger}"/>
    </linearGradient>
  </defs>`;

  function tail() {
    // a big fluffy plume curling out on her right
    const d = 'M262 262 C 300 278 338 268 352 236 C 362 212 352 186 336 182';
    return `
    <g id="tail" style="transform-origin:262px 262px">
      <path d="${d}" fill="none" stroke="${C.line}" stroke-width="${30 + OL * 2}" stroke-linecap="round"/>
      <path d="${d}" fill="none" stroke="url(#tailG)" stroke-width="30" stroke-linecap="round"/>
      <path d="M292 272 q 6 -6 6 -14 M318 268 q 6 -8 4 -16 M340 244 q 8 -4 10 -12" fill="none" stroke="${C.furShade}" stroke-width="2.2" stroke-linecap="round"/>
    </g>`;
  }

  function body() {
    // pear-shaped seated body; the keyboard hides her lap
    const d = 'M168 98 C 140 124 116 196 116 262 C 116 284 120 300 124 312 L 276 312 C 280 300 284 284 284 262 C 284 196 260 124 232 98 Z';
    return `
    <g id="torso">
      <path d="${d}" fill="url(#body)" stroke="${C.line}" stroke-width="${OL}" stroke-linejoin="round"/>
      <!-- fluffy chest ruff -->
      <path d="M160 110 Q 168 136 178 128 Q 184 146 194 136 Q 200 152 206 136 Q 216 146 222 128 Q 232 136 240 110 Z" fill="${C.furLight}"/>
      <path d="M150 196 q 4 10 2 22 M250 196 q -4 10 -2 22" fill="none" stroke="${C.furShade}" stroke-width="2" stroke-linecap="round"/>
    </g>`;
  }

  function ears() {
    const ear = (s) => {
      const f = s === 'L' ? '' : 'transform="translate(400 0) scale(-1 1)"';
      const o = s === 'L' ? '160px 30px' : '240px 30px';
      return `
      <g id="ear${s}" style="transform-origin:${o}"><g ${f}>
        <path d="M140 40 Q 140 4 150 -8 Q 170 2 184 20 Z" fill="url(#ear)" stroke="${C.line}" stroke-width="${OL}" stroke-linejoin="round"/>
        <path d="M148 30 Q 148 10 153 2 Q 165 9 174 21 Z" fill="${C.earIn}" opacity=".85"/>
        <path d="M150 22 l 6 3 M 152 12 l 5 4" stroke="#FFF6EA" stroke-width="1.4" stroke-linecap="round"/>
      </g></g>`;
    };
    return ear('L') + ear('R');
  }

  // round Persian head with fluffy cheek tufts
  const HEAD_PATH = 'M200 6 C 236 6 262 26 264 56 L 272 62 L 264 68 C 266 76 266 84 262 90 L 268 98 L 256 100'
    + ' C 246 114 226 122 200 122 C 174 122 154 114 144 100 L 132 98 L 138 90 C 134 84 134 76 136 68 L 128 62 L 136 56'
    + ' C 138 26 164 6 200 6 Z';

  function eye(s, cx) {
    return `
      <g id="eye${s}" style="transform-origin:${cx}px 66px">
        <ellipse cx="${cx}" cy="66" rx="14" ry="13" fill="url(#eyeG)" stroke="${C.line}" stroke-width="1.6"/>
        <ellipse cx="${cx}" cy="67" rx="4.6" ry="9" fill="${C.pupil}"/>
        <circle cx="${cx - 5}" cy="61" r="3.2" fill="#FFFFFF"/>
        <circle cx="${cx + 4}" cy="72" r="1.5" fill="#FFFFFF" opacity=".9"/>
      </g>`;
  }

  function face() {
    return `
      <ellipse cx="200" cy="86" rx="40" ry="30" fill="url(#mask)"/>
      <ellipse cx="160" cy="88" rx="10" ry="5.5" fill="#F6A7AE" opacity=".45"/>
      <ellipse cx="240" cy="88" rx="10" ry="5.5" fill="#F6A7AE" opacity=".45"/>
      <g id="eyes">${eye('L', 174)}${eye('R', 226)}</g>
      <path d="M195 81 Q 200 78 205 81 Q 203 86 200 87 Q 197 86 195 81 Z" fill="${C.nose}" stroke="${C.line}" stroke-width="1"/>
      <path d="M200 87 L 200 90" stroke="${C.line}" stroke-width="1.4" stroke-linecap="round"/>
      <g id="mouth">
        <path id="mouthIdle" d="M193 90 Q 196.5 95 200 90 Q 203.5 95 207 90" fill="none" stroke="${C.line}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
        <path id="mouthOpen" style="display:none" d="M193 90 Q 200 104 207 90 Q 203.5 94 200 90 Q 196.5 94 193 90 Z" fill="${C.mouthIn}" stroke="${C.line}" stroke-width="1.4" stroke-linejoin="round"/>
      </g>`;
  }

  function head() {
    return `
      <g id="ahoge" style="transform-origin:200px 8px">
        <path d="M194 9 Q 194 -4 203 -10 Q 201 -1 208 3 Q 203 6 203 10 Z" fill="${C.fur}" stroke="${C.line}" stroke-width="${OL}" stroke-linejoin="round"/>
      </g>
      ${ears()}
      <clipPath id="headClip"><path d="${HEAD_PATH}"/></clipPath>
      <path d="${HEAD_PATH}" fill="${C.fur}" stroke="${C.line}" stroke-width="${OL}" stroke-linejoin="round"/>
      <g clip-path="url(#headClip)">
        <ellipse cx="200" cy="14" rx="52" ry="34" fill="url(#cap)"/>
        <path d="M193 12 Q 194 22 195 30 M200 10 L 200 31 M207 12 Q 206 22 205 30" fill="none" stroke="${C.gingerDeep}" stroke-width="2" stroke-linecap="round" opacity=".8"/>
        <g id="faceMove">${face()}</g>
      </g>
      <!-- whiskers -->
      <path d="M150 84 L 120 80 M150 89 L 118 90 M151 94 L 122 100 M250 84 L 280 80 M250 89 L 282 90 M249 94 L 278 100"
        fill="none" stroke="${C.line}" stroke-width="1.1" stroke-linecap="round" opacity=".75"/>`;
  }

  function keyboardShell() {
    return `
    <g id="keyboard">
      <rect x="90" y="290" width="220" height="58" rx="9" fill="#2E2B29"/>
      <rect x="90" y="287" width="220" height="56" rx="9" fill="#ECE7DC" stroke="#2E2B29" stroke-width="3"/>
      <g id="keys"></g>
    </g>`;
  }

  function mouse() {
    return `
    <g id="mouseDev" transform="rotate(180)">
      <path d="M-13 -2 C -13 -16 13 -16 13 -2 L 13 6 C 13 18 -13 18 -13 6 Z"
        fill="#F7F4EE" stroke="#6B645B" stroke-width="2.2"/>
      <path id="mouseBtnL" d="M-11.8 -3 C -11.8 -11.6 -1 -12.3 -1 -12.3 L -1 -1 L -11.8 -1 Z" fill="#F7F4EE"/>
      <path id="mouseBtnR" d="M11.8 -3 C 11.8 -11.6 1 -12.3 1 -12.3 L 1 -1 L 11.8 -1 Z" fill="#F7F4EE"/>
      <path d="M0 -14 L 0 -1 M -12.5 -1 L 12.5 -1" stroke="#6B645B" stroke-width="1.6"/>
      <rect id="mouseWheel" x="-2" y="-11" width="4" height="6" rx="2" fill="#C9A24B"/>
      <path d="M-13 -2 C -13 -16 13 -16 13 -2 L 13 6 C 13 18 -13 18 -13 6 Z" fill="none" stroke="#6B645B" stroke-width="2.2"/>
    </g>`;
  }

  function arms() {
    // long soft front legs; pet.js fills in the paths every frame
    const arm = (s) => `
      <g id="arm${s}">
        <g mask="url(#legMask)">
          <path class="armOutline" d="" fill="none" stroke="${C.line}" stroke-width="${26 + OL * 2}" stroke-linecap="round"/>
          <path class="gloveOutline" d="" fill="none" stroke="${C.line}" stroke-width="${26 + OL * 2}" stroke-linecap="round"/>
        </g>
        <path class="armFill" d="" fill="none" stroke="url(#leg)" stroke-width="26" stroke-linecap="round"/>
        <path class="gloveFill" d="" fill="none" stroke="url(#leg)" stroke-width="26" stroke-linecap="round"/>
        <ellipse class="cuff" cx="0" cy="0" rx="0" ry="0" style="display:none"/>
        <ellipse class="hand" cx="0" cy="0" rx="15" ry="10" fill="#F2DDC2" stroke="${C.line}" stroke-width="${OL}"/>
        <ellipse class="handHi" cx="0" cy="0" rx="5" ry="2.4" fill="#FFF9F0" opacity=".9"/>
      </g>`;
    return arm('L') + arm('R');
  }

  function build() {
    return `
<svg id="rig" viewBox="${VB.x} ${VB.y} ${VB.w} ${VB.h}" xmlns="http://www.w3.org/2000/svg">
  ${defs}
  <g id="stage">
    <g id="character" style="transform-origin:200px 340px">
      ${tail()}
      ${body()}
      <g id="headFlip">
      <g id="head" style="transform-origin:200px 112px">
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

  global.QQRig = {
    build, VB, HAND: { rx: 15, ry: 10 }, FACE_AMP: 0.32,
    SHOULDER: { L: { x: 172, y: 150 }, R: { x: 228, y: 150 } },
    REST: { L: { x: 172, y: 296 }, R: { x: 228, y: 296 } },
    skin: 'mona',
  };
})(typeof window !== 'undefined' ? window : globalThis);
