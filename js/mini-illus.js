/* Ludik — illustrations des mini-jeux du Quiz (page des règles et roulette) */
{
  const T = '#040b38', J = '#ffd23f', B = '#2d6bff', R = '#ff4d6d', V = '#1fbf5f', W = '#fff';
  const s = (corps, extra = '') => `<svg class="illu-mini" viewBox="0 0 120 120" aria-hidden="true" ${extra}>${corps}</svg>`;
  Ludik.MINI_ILLUS = {
    chrono: s(`
      <rect x="52" y="8" width="16" height="12" rx="3" fill="${J}" stroke="${T}" stroke-width="4"/>
      <rect x="84" y="24" width="12" height="10" rx="3" fill="${J}" stroke="${T}" stroke-width="4" transform="rotate(40 90 29)"/>
      <circle cx="60" cy="66" r="44" fill="${J}" stroke="${T}" stroke-width="5"/>
      <circle cx="60" cy="66" r="34" fill="${B}" stroke="${T}" stroke-width="4"/>
      <g stroke="${W}" stroke-width="3" stroke-linecap="round" opacity=".8">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(k => `<line x1="60" y1="36" x2="60" y2="41" transform="rotate(${k * 30} 60 66)"/>`).join('')}</g>
      <path d="M60 66 L60 42" stroke="${J}" stroke-width="5" stroke-linecap="round"/>
      <circle cx="60" cy="66" r="5" fill="${J}" stroke="${T}" stroke-width="2"/>
      <text x="60" y="94" text-anchor="middle" font-family="Bowlby One, Impact, sans-serif" font-size="16" fill="${W}">? ? ?</text>`),
    memo: s(`
      <rect x="14" y="14" width="42" height="42" rx="10" fill="${J}" stroke="${T}" stroke-width="4"/>
      <rect x="64" y="14" width="42" height="42" rx="10" fill="${B}" stroke="${T}" stroke-width="4" opacity=".55"/>
      <rect x="14" y="64" width="42" height="42" rx="10" fill="${R}" stroke="${T}" stroke-width="4" opacity=".55"/>
      <rect x="64" y="64" width="42" height="42" rx="10" fill="${V}" stroke="${T}" stroke-width="4"/>
      <g stroke="${W}" stroke-width="4" stroke-linecap="round"><path d="M35 4 V9 M5 35 H10 M14 14 L10 10"/><path d="M85 116 V111 M115 85 H110 M106 106 L110 110"/></g>
      <text x="35" y="44" text-anchor="middle" font-family="Bowlby One, Impact, sans-serif" font-size="22" fill="${T}">1</text>
      <text x="85" y="94" text-anchor="middle" font-family="Bowlby One, Impact, sans-serif" font-size="22" fill="${T}">2</text>`),
    buzzer: s(`
      <g stroke="${J}" stroke-width="5" stroke-linecap="round"><path d="M22 30 L32 40 M98 30 L88 40 M60 8 V22 M10 60 H24 M110 60 H96"/></g>
      <ellipse cx="60" cy="96" rx="46" ry="14" fill="${B}" stroke="${T}" stroke-width="5"/>
      <rect x="14" y="78" width="92" height="18" fill="${B}"/>
      <path d="M14 78 V96 M106 78 V96" stroke="${T}" stroke-width="5"/>
      <ellipse cx="60" cy="78" rx="46" ry="14" fill="#1636c4" stroke="${T}" stroke-width="5"/>
      <path d="M28 76 C28 40 92 40 92 76 Z" fill="${R}" stroke="${T}" stroke-width="5"/>
      <ellipse cx="52" cy="54" rx="10" ry="6" fill="${W}" opacity=".55" transform="rotate(-25 52 54)"/>`),
    cible: s(`
      <circle cx="56" cy="62" r="46" fill="${W}" stroke="${T}" stroke-width="5"/>
      <circle cx="56" cy="62" r="34" fill="${R}"/><circle cx="56" cy="62" r="23" fill="${W}"/><circle cx="56" cy="62" r="12" fill="${R}"/>
      <circle cx="56" cy="62" r="46" fill="none" stroke="${T}" stroke-width="5"/>
      <path d="M58 60 L100 18" stroke="${T}" stroke-width="5" stroke-linecap="round"/>
      <path d="M92 12 L110 10 L108 28 Z" fill="${J}" stroke="${T}" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="58" cy="60" r="4" fill="${T}"/>`),
    intrus: s(`
      ${[0, 1, 2].flatMap(l => [0, 1, 2].map(c => {
        const x = 22 + c * 30, y = 22 + l * 30, intrus = l === 1 && c === 2;
        return `<g transform="translate(${x} ${y})">${Array.from({ length: intrus ? 5 : 6 }, (_, k) => `<ellipse cx="0" cy="-7" rx="4.5" ry="7" fill="#ff8fb0" stroke="${T}" stroke-width="1.5" transform="rotate(${k * 360 / (intrus ? 5 : 6) + l * 20 + c * 35})"/>`).join('')}<circle r="4" fill="${J}" stroke="${T}" stroke-width="1.5"/></g>`;
      })).join('')}
      <circle cx="82" cy="52" r="20" fill="rgba(255,255,255,.25)" stroke="${J}" stroke-width="6"/>
      <path d="M96 66 L112 84" stroke="${J}" stroke-width="10" stroke-linecap="round"/>
      <path d="M96 66 L112 84" stroke="${T}" stroke-width="3" stroke-linecap="round" opacity=".4"/>`),
    calcul: s(`
      <rect x="10" y="18" width="100" height="72" rx="10" fill="#163a2a" stroke="${J}" stroke-width="6"/>
      <text x="60" y="52" text-anchor="middle" font-family="Bowlby One, Impact, sans-serif" font-size="24" fill="${W}">7 × 8</text>
      <text x="60" y="80" text-anchor="middle" font-family="Bowlby One, Impact, sans-serif" font-size="22" fill="${J}">= ?</text>
      <rect x="22" y="96" width="34" height="14" rx="4" fill="${B}" stroke="${T}" stroke-width="3"/>
      <rect x="64" y="96" width="34" height="14" rx="4" fill="${J}" stroke="${T}" stroke-width="3"/>
      <path d="M92 26 l10 -10" stroke="${W}" stroke-width="6" stroke-linecap="round"/>`),
    stop: s(`
      <rect x="8" y="64" width="104" height="26" rx="10" fill="${T}" stroke="${W}" stroke-width="4"/>
      <rect x="54" y="66" width="22" height="22" fill="${J}"/>
      <rect x="62" y="58" width="6" height="38" rx="3" fill="${R}" stroke="${T}" stroke-width="2"/>
      <path d="M30 40 L18 52 L30 52 Z M90 40 L102 52 L90 52 Z" fill="${W}" opacity=".7"/>
      <polygon points="45,6 75,6 92,23 92,45 75,62 45,62 28,45 28,23" fill="${R}" stroke="${T}" stroke-width="4" transform="translate(0 -2) scale(.82) translate(13 8)"/>
      <text x="60" y="38" text-anchor="middle" font-family="Bowlby One, Impact, sans-serif" font-size="15" fill="${W}">STOP</text>`),
    moutons: s(`
      <path d="M0 74 Q60 56 120 74 V120 H0 Z" fill="#5fb83a"/>
      <path d="M0 74 Q60 56 120 74" fill="none" stroke="${T}" stroke-width="3"/>
      ${[[18, 70, .9], [58, 80, 1.15], [88, 66, .8]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><g fill="${T}"><rect x="-8" y="6" width="3" height="9" rx="1"/><rect x="5" y="6" width="3" height="9" rx="1"/></g><g fill="${W}" stroke="#c9c2b0"><circle cx="-8" cy="0" r="7"/><circle cx="0" cy="-4" r="8"/><circle cx="8" cy="0" r="7"/><circle cx="0" cy="4" r="7"/></g><ellipse cx="14" cy="-2" rx="5" ry="6" fill="${T}"/></g>`).join('')}
      <circle cx="92" cy="24" r="17" fill="${J}" stroke="${T}" stroke-width="4"/>
      <path d="M80 36 L72 46 L86 39 Z" fill="${J}" stroke="${T}" stroke-width="3" stroke-linejoin="round"/>
      <text x="92" y="32" text-anchor="middle" font-family="Bowlby One, Impact, sans-serif" font-size="22" fill="${T}">?</text>`),
  };
}
