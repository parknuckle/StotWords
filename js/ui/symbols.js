// Hand-drawn SVG reel symbols (viewBox 0 0 100 100).

const svg = (inner, defs = '') =>
  `<svg class="sym" viewBox="0 0 100 100" aria-hidden="true">${defs ? `<defs>${defs}</defs>` : ''}${inner}</svg>`;

const goldGrad = (id) => `<linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff6c4"/><stop offset=".4" stop-color="#f2c24a"/><stop offset=".75" stop-color="#b07408"/><stop offset="1" stop-color="#7a4c05"/></linearGradient>`;

export const SYMBOL_SVG = {
  cherry: svg(`
    <path d="M50 14 C46 30 34 42 30 58" stroke="#2f6b12" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M50 14 C54 32 62 44 68 56" stroke="#2f6b12" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M50 14 C62 6 78 8 84 18 C72 24 60 22 50 14Z" fill="#3f9a1c" stroke="#245a0c" stroke-width="2"/>
    <circle cx="30" cy="68" r="17" fill="url(#chR)" stroke="#5a0206" stroke-width="2.5"/>
    <circle cx="68" cy="66" r="17" fill="url(#chR)" stroke="#5a0206" stroke-width="2.5"/>
    <ellipse cx="24" cy="62" rx="5" ry="3.5" fill="#fff" opacity=".7"/><ellipse cx="62" cy="60" rx="5" ry="3.5" fill="#fff" opacity=".7"/>`,
    `<radialGradient id="chR" cx=".38" cy=".35" r=".7"><stop offset="0" stop-color="#ff6b6b"/><stop offset=".5" stop-color="#d4101a"/><stop offset="1" stop-color="#7a0308"/></radialGradient>`),

  diamond: svg(`
    <path d="M20 38 L34 18 H66 L80 38 L50 84Z" fill="url(#dmB)" stroke="#0b3d74" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M20 38 H80 M34 18 L42 38 L50 84 L58 38 L66 18 M42 38 L50 18 L58 38" stroke="#0b3d74" stroke-width="1.6" fill="none" opacity=".7"/>
    <path d="M34 18 L42 38 H20Z" fill="#fff" opacity=".55"/>`,
    `<linearGradient id="dmB" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#d4f1ff"/><stop offset=".45" stop-color="#4db3ff"/><stop offset="1" stop-color="#145ea8"/></linearGradient>`),

  bar: svg(`
    <rect x="10" y="32" width="80" height="36" rx="7" fill="#151515" stroke="url(#brG)" stroke-width="4"/>
    <text x="50" y="61" text-anchor="middle" font-family="Archivo Black, Arial Black, sans-serif" font-size="27" fill="url(#brG)" letter-spacing="1">BAR</text>`,
    goldGrad('brG')),

  lemon: svg(`
    <path d="M12 52 C14 30 36 20 54 22 C74 24 88 38 88 50 C88 66 70 80 48 80 C28 80 12 70 12 52Z" fill="url(#lmY)" stroke="#9a7b05" stroke-width="2.5"/>
    <path d="M8 52 L14 50 L14 56Z M92 48 L86 46 L87 53Z" fill="#c9a20a"/>
    <ellipse cx="38" cy="38" rx="11" ry="5" fill="#fff" opacity=".55" transform="rotate(-20 38 38)"/>`,
    `<radialGradient id="lmY" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#fffbb0"/><stop offset=".55" stop-color="#ffe11a"/><stop offset="1" stop-color="#c9a20a"/></radialGradient>`),

  seven: svg(`
    <text x="50" y="84" text-anchor="middle" font-family="Archivo Black, Arial Black, sans-serif" font-size="88" fill="url(#svR)" stroke="url(#svG)" stroke-width="4.5" paint-order="stroke">7</text>`,
    `<linearGradient id="svR" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ff5a5a"/><stop offset=".6" stop-color="#d00812"/><stop offset="1" stop-color="#7a0308"/></linearGradient>${goldGrad('svG')}`),

  horseshoe: svg(`
    <path d="M24 20 C12 46 18 84 50 86 C82 84 88 46 76 20" stroke="url(#hsG)" stroke-width="17" fill="none" stroke-linecap="round"/>
    <path d="M24 20 C12 46 18 84 50 86 C82 84 88 46 76 20" stroke="#6b4405" stroke-width="17" fill="none" stroke-linecap="round" opacity=".25" transform="translate(1.5 2)"/>
    <g fill="#5a3803"><circle cx="22" cy="36" r="2.8"/><circle cx="20" cy="54" r="2.8"/><circle cx="27" cy="71" r="2.8"/><circle cx="78" cy="36" r="2.8"/><circle cx="80" cy="54" r="2.8"/><circle cx="73" cy="71" r="2.8"/></g>`,
    goldGrad('hsG')),

  bell: svg(`
    <circle cx="50" cy="14" r="6" fill="url(#blG)" stroke="#6b4405" stroke-width="2"/>
    <path d="M50 18 C30 18 26 36 26 52 C26 64 20 70 14 74 H86 C80 70 74 64 74 52 C74 36 70 18 50 18Z" fill="url(#blG)" stroke="#6b4405" stroke-width="2.5"/>
    <rect x="12" y="72" width="76" height="8" rx="4" fill="url(#blG)" stroke="#6b4405" stroke-width="2"/>
    <circle cx="50" cy="86" r="7" fill="url(#blG)" stroke="#6b4405" stroke-width="2"/>
    <path d="M36 30 C32 40 32 52 33 62" stroke="#fff" stroke-width="5" fill="none" opacity=".5" stroke-linecap="round"/>`,
    goldGrad('blG')),

  cat: svg(`
    <path d="M18 88 C14 62 22 46 30 40 L24 14 L42 30 C46 29 54 29 58 30 L76 14 L70 40 C78 46 86 62 82 88Z" fill="#141018" stroke="#000" stroke-width="2"/>
    <ellipse cx="38" cy="52" rx="7" ry="8" fill="#ffd21a"/><ellipse cx="62" cy="52" rx="7" ry="8" fill="#ffd21a"/>
    <ellipse cx="38" cy="52" rx="2" ry="7" fill="#000"/><ellipse cx="62" cy="52" rx="2" ry="7" fill="#000"/>
    <path d="M47 64 L53 64 L50 68Z" fill="#c45a7a"/>
    <path d="M28 66 L12 62 M28 70 L12 72 M72 66 L88 62 M72 70 L88 72" stroke="#888" stroke-width="1.5"/>`),

  ice: svg(`
    <g stroke="url(#icB)" stroke-width="7" stroke-linecap="round">
      <path d="M50 10 V90 M15 30 L85 70 M15 70 L85 30"/>
    </g>
    <g stroke="url(#icB)" stroke-width="4.5" stroke-linecap="round" fill="none">
      <path d="M40 16 L50 26 L60 16 M40 84 L50 74 L60 84 M16 42 L28 36 L22 24 M84 58 L72 64 L78 76 M16 58 L28 64 L22 76 M84 42 L72 36 L78 24"/>
    </g>
    <circle cx="50" cy="50" r="7" fill="#e8f8ff" stroke="#4aa8d8" stroke-width="2.5"/>`,
    `<linearGradient id="icB" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#e8f8ff"/><stop offset=".5" stop-color="#7fd0f5"/><stop offset="1" stop-color="#2a86c0"/></linearGradient>`),
};

export const symbolSvg = (id) => SYMBOL_SVG[id] || '';
