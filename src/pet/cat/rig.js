/* 打工Mona — Mona the cat, in the soft hand-drawn style of her owner's drawing:
 * thick, soft warm-brown outlines; a chubby, fluffy, solid little body; cream fur with orange
 * tabby stripes on the head, cheeks and a ringed tail; small blue bean eyes; ω mouth (opens
 * with a pink tongue when talking); round ears with fluffy insides; short stubby legs that
 * only stretch out when she types or reaches for the mouse. Sits behind the keyboard the
 * Clack-Clack way. viewBox 0 -18 400 378. Element ids match what pet.js animates.
 */
(function (global) {
  const C = {
    line: '#B8743F',          // soft warm brown
    fur: '#FFF3E3', furLight: '#FFFAF2', furShade: '#FBE0C2',
    stripe: '#F1B072', earOut: '#E9CBA8', earIn: '#B98455',
    eye: '#6CC0EA', nose: '#F3A0A6', mouthIn: '#F08C9C', tongue: '#F7B3C0',
    blush: '#F9B9BE', bean: '#F7AFC0',
  };
  const VB = { x: 0, y: -18, w: 400, h: 378 };
  const OL = 4.5;            // thick, soft outline
  const R = 'stroke-linejoin="round" stroke-linecap="round"';

  const defs = `
  <defs>
    <linearGradient id="body" x1="0" y1="130" x2="0" y2="310" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${C.fur}"/><stop offset="1" stop-color="${C.furShade}"/>
    </linearGradient>
    <radialGradient id="headG" cx="200" cy="80" r="96" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${C.furLight}"/><stop offset="1" stop-color="${C.fur}"/>
    </radialGradient>
    <linearGradient id="leg" x1="0" y1="210" x2="0" y2="320" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${C.fur}"/><stop offset="1" stop-color="#FCE6CC"/>
    </linearGradient>
    <!-- the legs grow out of the body: their outline fades in below the shoulders -->
    <!-- a faint brown wash over her face, deepest around the nose -->
    <radialGradient id="faceTan" cx="200" cy="112" r="62" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#D9A877" stop-opacity=".42"/>
      <stop offset=".6" stop-color="#E2B98E" stop-opacity=".22"/>
      <stop offset="1" stop-color="#E2B98E" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="legFade" x1="0" y1="206" x2="0" y2="242" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="1"/>
    </linearGradient>
    <mask id="legMask" maskUnits="userSpaceOnUse" x="-100" y="-100" width="600" height="600" style="mask-type:alpha">
      <rect x="-100" y="-100" width="600" height="600" fill="url(#legFade)"/>
    </mask>
  </defs>`;

  function tail() {
    // a fat ringed tail curling up on her right
    const d = 'M262 286 C 304 294 340 276 346 244 C 350 222 338 206 322 206';
    return `
    <g id="tail" style="transform-origin:262px 286px">
      <path d="${d}" fill="none" stroke="${C.line}" stroke-width="${32 + OL * 2}" stroke-linecap="round"/>
      <path d="${d}" fill="none" stroke="${C.fur}" stroke-width="32" stroke-linecap="round"/>
      <path d="M292 274 q 8 10 4 22 M318 266 q 12 6 12 20 M336 240 q 12 2 16 14 M334 218 q 10 -4 18 2" fill="none" stroke="${C.stripe}" stroke-width="6" ${R}/>
    </g>`;
  }

  // a chubby, solid, fluffy loaf; the keyboard hides her lap
  const BODY_PATH = 'M150 140 C 112 160 96 214 100 262 C 102 288 108 304 114 316 L 286 316 C 292 304 298 288 300 262'
    + ' C 304 214 288 160 250 140 Z';

  function body() {
    const d = BODY_PATH;
    return `
    <g id="torso">
      <path d="${d}" fill="url(#body)" stroke="${C.line}" stroke-width="${OL}" ${R}/>
      <!-- fluffy belly + chest -->
      <path d="M146 168 Q 158 184 170 176 Q 178 192 190 182 Q 200 196 210 182 Q 222 192 230 176 Q 242 184 254 168
               C 262 214 252 262 200 276 C 148 262 138 214 146 168 Z" fill="${C.furLight}"/>
      <!-- fur tufts on the flanks -->
      <path d="M104 238 q 8 2 10 10 M108 210 q 8 0 10 8 M296 238 q -8 2 -10 10 M292 210 q -8 0 -10 8" fill="none" stroke="${C.line}" stroke-width="3" ${R} opacity=".7"/>
    </g>`;
  }

  function ears() {
    const ear = (s) => {
      const f = s === 'L' ? '' : 'transform="translate(400 0) scale(-1 1)"';
      const o = s === 'L' ? '152px 62px' : '248px 62px';
      return `
      <g id="ear${s}" style="transform-origin:${o}"><g ${f}>
        <!-- same fur as the face, reaching down into the head so the head's outline is covered:
             the ear grows out of the head with no line at the join -->
        <path d="M122 76 C 116 46 122 16 138 4 C 160 10 178 26 188 42 L 194 58 Q 156 70 126 92 Z" fill="url(#headG)"/>
        <path d="M122 76 C 116 46 122 16 138 4 C 160 10 178 26 188 42" fill="none" stroke="${C.line}" stroke-width="${OL}" ${R}/>
        <path d="M134 62 C 132 42 136 26 144 20 C 156 26 166 36 172 46 C 160 52 146 56 134 62 Z" fill="${C.earIn}"/>
        <path d="M142 52 q 6 -3 9 3 M146 40 q 6 -2 8 4 M153 58 q 5 -4 10 -2" fill="none" stroke="#FFF3E3" stroke-width="2.2" ${R} opacity=".85"/>
      </g></g>`;
    };
    return ear('L') + ear('R');
  }

  // big round head, slightly wider at the cheeks, with soft fluffy bumps
  const HEAD_PATH = 'M200 22 C 252 22 286 54 288 96 C 296 102 296 112 288 116 C 284 146 248 166 200 166'
    + ' C 152 166 116 146 112 116 C 104 112 104 102 112 96 C 114 54 148 22 200 22 Z';

  function eye(s, cx) {
    // blue bean; the top is flat toward the outer corner of the eye (EYE_STYLE 'corner'),
    // or flat all across (EYE_STYLE 'lid'). Drawn for the left eye and mirrored for the right.
    const m = s === 'L' ? '' : `transform="translate(${2 * cx} 0) scale(-1 1)"`;
    const rx = 11.5, ry = 10.1, cy = 100;
    const f = (v) => v.toFixed(2);
    const style = global.QQ_EYE_STYLE || 'corner';
    let d;
    if (style === 'lid') {
      // flat all across the top: a relaxed, slightly sleepy look
      const yc = cy - ry * 0.5, xo = rx * Math.sqrt(1 - 0.25);
      d = `M${f(cx - xo)} ${f(yc)} L ${f(cx + xo)} ${f(yc)} A ${rx} ${ry} 0 1 1 ${f(cx - xo)} ${f(yc)} Z`;
    } else if (style === 'slant') {
      // straight lid, a touch lower toward the nose (Mona's real-life "hmph")
      const o = { x: cx - rx * 0.66, y: cy - ry * 0.75 }, i = { x: cx + rx * 0.9, y: cy - ry * 0.44 };
      d = `M${f(o.x)} ${f(o.y)} L ${f(i.x)} ${f(i.y)} A ${rx} ${ry} 0 1 1 ${f(o.x)} ${f(o.y)} Z`;
    } else {
      // flat near the outer corner, still round toward the nose
      const yf = cy - ry * 0.55, xo = rx * Math.sqrt(1 - 0.55 * 0.55);
      const e = { x: cx + rx * 0.92, y: cy - ry * 0.39 };
      d = `M${f(cx - xo)} ${f(yf)} L ${f(cx)} ${f(yf)} C ${f(cx + 4)} ${f(yf)} ${f(cx + rx * 0.7)} ${f(cy - ry * 0.8)} ${f(e.x)} ${f(e.y)}`
        + ` A ${rx} ${ry} 0 1 1 ${f(cx - xo)} ${f(yf)} Z`;
    }
    const hy = 98.5;
    return `
      <g id="eye${s}" style="transform-origin:${cx}px 100px"><g ${m}>
        <path d="${d}" fill="${C.eye}" stroke="${C.eye}" stroke-width="1" stroke-linejoin="round"/>
        <ellipse cx="${cx + 2.6}" cy="${hy}" rx="3.2" ry="2.9" fill="#FFFFFF"/>
      </g></g>`;
  }

  function face() {
    return `
      <ellipse cx="200" cy="112" rx="70" ry="52" fill="url(#faceTan)"/>
      <ellipse cx="160" cy="122" rx="15" ry="8" fill="${C.blush}" opacity=".55"/>
      <ellipse cx="240" cy="122" rx="15" ry="8" fill="${C.blush}" opacity=".55"/>
      <!-- cheek stripes -->
      <path d="M128 112 L 146 113 M126 122 L 144 121 M272 112 L 254 113 M274 122 L 256 121" fill="none" stroke="${C.stripe}" stroke-width="4" ${R}/>
      <g id="eyes">${eye('L', 173)}${eye('R', 227)}</g>
      <path d="M194 110 Q 200 107 206 110 Q 203 115 200 116 Q 197 115 194 110 Z" fill="${C.nose}"/>
      <g id="mouth">
        <!-- a little 人-shaped mouth under the nose -->
        <path id="mouthIdle" d="M190 126 Q 196 123.5 200 117 Q 204 123.5 210 126" fill="none" stroke="${C.line}" stroke-width="3" ${R}/>
        <g id="mouthOpen" style="display:none">
          <path d="M189 125 Q 196 122 200 117 Q 204 122 211 125 Q 209 137 200 138 Q 191 137 189 125 Z" fill="${C.mouthIn}" stroke="${C.line}" stroke-width="3" ${R}/>
          <path d="M193 131 Q 200 126 207 131 Q 204 137 200 137 Q 196 137 193 131 Z" fill="${C.tongue}"/>
        </g>
      </g>`;
  }

  function head() {
    return `
      <g id="ahoge" style="transform-origin:200px 24px">
        <path d="M194 25 Q 192 10 202 4 Q 200 14 208 18 Q 203 21 204 26" fill="${C.fur}" stroke="${C.line}" stroke-width="3.5" ${R}/>
      </g>
      <clipPath id="headClip"><path d="${HEAD_PATH}"/></clipPath>
      <!-- the head's outline is left out where it sits on her body: head and body are one fluffy piece -->
      <mask id="chinMask" maskUnits="userSpaceOnUse" x="-100" y="-100" width="600" height="600" style="mask-type:luminance">
        <rect x="-100" y="-100" width="600" height="600" fill="#fff"/>
        <path d="${BODY_PATH}" fill="#000" stroke="#000" stroke-width="2"/>
      </mask>
      <path d="${HEAD_PATH}" fill="url(#headG)"/>
      <path d="${HEAD_PATH}" fill="none" stroke="${C.line}" stroke-width="${OL}" ${R} mask="url(#chinMask)"/>
      <g clip-path="url(#headClip)">
        <!-- tabby stripes on the top of her head -->
        <path d="M186 30 Q 188 44 190 54 M200 26 L 200 56 M214 30 Q 212 44 210 54 M170 38 Q 176 46 178 54 M230 38 Q 224 46 222 54"
          fill="none" stroke="${C.stripe}" stroke-width="5" ${R}/>
        <g id="faceMove">${face()}</g>
      </g>
      ${ears()}`;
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
    // stubby legs; pet.js fills in the paths every frame and stretches them when she reaches
    const arm = (s) => `
      <g id="arm${s}">
        <!-- outlines first (leg + paw), then the fills on top: the paw flows out of the leg with no seam -->
        <g mask="url(#legMask)">
          <path class="armOutline" d="" fill="none" stroke="${C.line}" stroke-width="${26 + OL * 2}" stroke-linecap="round"/>
          <path class="gloveOutline" d="" fill="none" stroke="${C.line}" stroke-width="${26 + OL * 2}" stroke-linecap="round"/>
          <ellipse class="hand" cx="0" cy="0" rx="16" ry="12" fill="${C.line}" stroke="${C.line}" stroke-width="${OL * 2}"/>
        </g>
        <path class="armFill" d="" fill="none" stroke="url(#leg)" stroke-width="26" stroke-linecap="round"/>
        <path class="gloveFill" d="" fill="none" stroke="url(#leg)" stroke-width="26" stroke-linecap="round"/>
        <ellipse class="cuff" cx="0" cy="0" rx="0" ry="0" style="display:none"/>
        <ellipse class="hand" cx="0" cy="0" rx="16" ry="12" fill="#FCE6CC"/>
        <ellipse class="handHi" cx="0" cy="0" rx="4.5" ry="3.4" fill="${C.bean}"/>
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
      <g id="head" style="transform-origin:200px 160px">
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
    build, VB, HAND: { rx: 16, ry: 12 }, FACE_AMP: 0.45,
    // shoulders low on her round body: the legs are short stubs until she reaches for something
    SHOULDER: { L: { x: 160, y: 206 }, R: { x: 240, y: 206 } },
    SHOULDER_FOLLOW: 0.25,
    REST: { L: { x: 168, y: 290 }, R: { x: 232, y: 290 } },
    skin: 'mona',
  };
})(typeof window !== 'undefined' ? window : globalThis);
