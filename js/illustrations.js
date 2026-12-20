/* Ludik — illustrations des cartes de jeu (SVG, 100 × 100) */
{
  const T = 'stroke="#141210" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"';
  const svg = c => `<svg class="illu" viewBox="0 0 100 100" aria-hidden="true">${c}</svg>`;
  Ludik.ILLUS = {
    infiltre: svg(`
      <circle cx="50" cy="60" r="26" fill="#ffe0bd" ${T}/>
      <path d="M30 40 L34 14 Q50 7 66 14 L70 40 Z" fill="#141210" ${T}/>
      <rect x="32" y="30" width="36" height="6" fill="#ff3c7d"/>
      <ellipse cx="50" cy="40" rx="40" ry="7" fill="#141210" ${T}/>
      <rect x="29" y="52" width="18" height="11" rx="4" fill="#141210" ${T}/>
      <rect x="53" y="52" width="18" height="11" rx="4" fill="#141210" ${T}/>
      <path d="M47 56 H53" fill="none" ${T}/>
      <path d="M42 75 Q50 79 58 74" fill="none" ${T}/>`),
    'imposteur-dessin': svg(`
      <rect x="10" y="18" width="62" height="70" rx="4" fill="#fff" transform="rotate(-6 41 53)" ${T}/>
      <path d="M20 66 C26 40 36 74 44 50 S58 40 60 60" fill="none" stroke="#2d5bff" stroke-width="5" stroke-linecap="round"/>
      <path d="M22 34 Q32 28 40 34" fill="none" stroke="#ff8a1f" stroke-width="5" stroke-linecap="round"/>
      <g transform="rotate(32 74 48)">
        <rect x="67" y="12" width="14" height="50" fill="#ffd23f" ${T}/>
        <rect x="67" y="4" width="14" height="9" rx="2" fill="#ff8ab0" ${T}/>
        <path d="M67 62 L74 78 L81 62 Z" fill="#ffe0bd" ${T}/>
        <path d="M72 73 L74 78 L76 73 Z" fill="#141210"/>
      </g>`),
    'imposteur-chrono': svg(`
      <rect x="43" y="6" width="14" height="10" rx="3" fill="#ffd23f" ${T}/>
      <path d="M50 16 V24" ${T}/>
      <path d="M74 26 L81 19" ${T}/>
      <circle cx="50" cy="58" r="34" fill="#fff" ${T}/>
      <path d="M50 58 L50 28 A30 30 0 0 1 76 43 Z" fill="#ffd23f"/>
      <path d="M50 30 V35 M78 58 H73 M50 86 V81 M22 58 H27" ${T}/>
      <path d="M50 58 L66 44" stroke="#ff3c7d" stroke-width="5" stroke-linecap="round"/>
      <circle cx="50" cy="58" r="4" fill="#141210"/>`),
    'patate-chaude': svg(`
      <path d="M64 34 Q70 16 84 16" fill="none" ${T}/>
      <path d="M84 6 L87 13 L95 12 L89 18 L93 25 L85 22 L80 28 L80 20 L73 16 L81 14 Z" fill="#ffd23f" ${T}/>
      <ellipse cx="46" cy="62" rx="36" ry="27" transform="rotate(-18 46 62)" fill="#d9a066" ${T}/>
      <ellipse cx="34" cy="58" rx="4" ry="2.5" fill="#a86f3a"/>
      <ellipse cx="54" cy="72" rx="4" ry="2.5" fill="#a86f3a"/>
      <ellipse cx="58" cy="52" rx="3" ry="2" fill="#a86f3a"/>
      <ellipse cx="30" cy="74" rx="3" ry="2" fill="#a86f3a"/>
      <path d="M14 46 Q8 42 10 34 M20 92 Q14 92 12 86" fill="none" stroke="#141210" stroke-width="3" stroke-linecap="round"/>`),
    'qui-de-nous': svg(`
      <path d="M28 88 Q50 58 72 88 Z" fill="#fff" ${T}/>
      <circle cx="50" cy="48" r="14" fill="#fff" ${T}/>
      <path d="M46 46 V48 M54 46 V48" ${T}/>
      <path d="M44 55 Q50 52 56 55" fill="none" ${T}/>
      <g stroke="#ff3c7d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M6 14 L28 32 M28 32 L17 31 M28 32 L25 21"/>
        <path d="M94 14 L72 32 M72 32 L83 31 M72 32 L75 21"/>
        <path d="M96 66 L76 60 M76 60 L84 54 M76 60 L83 67"/>
      </g>`),
    'action-verite': svg(`
      <circle cx="50" cy="52" r="40" fill="none" stroke="#141210" stroke-width="3" stroke-dasharray="6 7"/>
      <g transform="rotate(-38 50 52)">
        <rect x="38" y="44" width="24" height="42" rx="9" fill="#16a34a" ${T}/>
        <rect x="45" y="22" width="10" height="24" fill="#16a34a" ${T}/>
        <rect x="43" y="16" width="14" height="7" rx="2" fill="#ffd23f" ${T}/>
        <rect x="41" y="58" width="18" height="14" rx="2" fill="#fff" ${T}/>
      </g>
      <path d="M14 22 Q20 12 30 10 M86 82 Q80 92 70 94" fill="none" stroke="#ff3c7d" stroke-width="4" stroke-linecap="round"/>`),
  };
}
