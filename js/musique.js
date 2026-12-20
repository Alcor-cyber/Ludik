/* Ludik — l'orchestre du plateau : musiques composées et jouées en direct (Web Audio), sans fichier.
   Esprit jeu télévisé des années 60 : swing, bossa, twist, galop. Chaque morceau tourne en boucle,
   et l'orchestre baisse d'un ton quand le présentateur parle. */
(() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  const M = Ludik.musique = { actif: false, jouer() {}, stop() {}, baisser() {} };
  if (!AC) return;

  const CLE = 'ludik.musique';
  let permis = (() => { try { return localStorage.getItem(CLE) !== 'non'; } catch { return true; } })();

  let ctx, maitre, bruitBuf;
  const audio = () => {
    if (ctx) return ctx;
    ctx = new AC();
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'lowpass'; filtre.frequency.value = 7000; // un peu de patine « vieux poste »
    maitre = ctx.createGain(); maitre.gain.value = 0;
    maitre.connect(filtre).connect(ctx.destination);
    const n = ctx.sampleRate;
    bruitBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = bruitBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  };
  // iOS : le son ne démarre qu'après un toucher
  document.addEventListener('pointerdown', () => { if (ctx?.state === 'suspended') ctx.resume(); else if (!ctx && courant) { audio(); demarrer(); } }, { capture: true, passive: true });

  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  /* ---------- Instruments ---------- */
  const env = (g, t, a, v, dec, fin) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.setTargetAtTime(v * 0.0001, t + a, dec);
    if (fin) g.gain.setValueAtTime(0, fin);
  };
  const osc = (type, f, t, duree, dest, detune = 0) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune;
    o.connect(dest); o.start(t); o.stop(t + duree + 0.05); return o;
  };
  const INSTR = {
    vibra(m, t, d, v) {
      const g = ctx.createGain(), trem = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      env(g, t, 0.005, v, 0.45);
      trem.gain.value = 0.75; lfo.frequency.value = 5.5; lg.gain.value = 0.25;
      lfo.connect(lg).connect(trem.gain); lfo.start(t); lfo.stop(t + 1.6);
      g.connect(trem).connect(maitre);
      osc('sine', hz(m), t, 1.5, g); const h = ctx.createGain(); h.gain.value = 0.12; h.connect(g); osc('sine', hz(m) * 4, t, 0.3, h);
    },
    orgue(m, t, d, v) {
      const g = ctx.createGain(), f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 2200;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.55, t + 0.01);
      g.gain.setValueAtTime(v * 0.55, t + d * 0.9); g.gain.linearRampToValueAtTime(0.0001, t + d);
      g.connect(f).connect(maitre);
      osc('square', hz(m), t, d, g); osc('sine', hz(m + 12), t, d, g); osc('triangle', hz(m - 12), t, d, g);
    },
    cuivre(m, t, d, v) {
      const g = ctx.createGain(), f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.Q.value = 2;
      f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(2600, t + 0.06); f.frequency.setTargetAtTime(1300, t + 0.08, 0.15);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.6, t + 0.03);
      g.gain.setValueAtTime(v * 0.5, t + Math.max(0.04, d * 0.85)); g.gain.linearRampToValueAtTime(0.0001, t + d);
      g.connect(f).connect(maitre);
      osc('sawtooth', hz(m), t, d, g, -6); osc('sawtooth', hz(m), t, d, g, 7);
    },
    flute(m, t, d, v) {
      const g = ctx.createGain(), o = osc('triangle', hz(m), t, d, g), vib = ctx.createOscillator(), vg = ctx.createGain();
      vib.frequency.value = 5; vg.gain.value = hz(m) * 0.008; vib.connect(vg).connect(o.frequency); vib.start(t); vib.stop(t + d + 0.05);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.8, t + 0.04);
      g.gain.setValueAtTime(v * 0.7, t + d * 0.85); g.gain.linearRampToValueAtTime(0.0001, t + d);
      g.connect(maitre);
    },
    piano(m, t, d, v) {
      const g = ctx.createGain(); env(g, t, 0.004, v, 0.25, t + 1.2);
      g.connect(maitre); osc('triangle', hz(m), t, 1.1, g); osc('sine', hz(m) * 2, t, 0.5, g, 3);
    },
    basse(m, t, d, v) {
      const g = ctx.createGain(), f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 700;
      env(g, t, 0.008, v, 0.22, t + Math.min(d, 0.6) + 0.05);
      g.connect(f).connect(maitre); osc('triangle', hz(m), t, Math.min(d, 0.6), g); osc('sine', hz(m), t, Math.min(d, 0.6), g);
    },
  };
  const bruit = (t, duree, v, type, freq, q = 1) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = bruitBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(f).connect(g).connect(maitre); s.start(t, Math.random() * 0.5); s.stop(t + duree + 0.02);
  };
  const FUT = {
    hat: (t, v = 1) => bruit(t, 0.04, 0.05 * v, 'highpass', 7500),
    ride: (t, v = 1) => bruit(t, 0.28, 0.035 * v, 'bandpass', 5200, 0.6),
    brosse: (t, v = 1) => bruit(t, 0.16, 0.07 * v, 'bandpass', 1900, 0.7),
    caisse: (t, v = 1) => { bruit(t, 0.12, 0.13 * v, 'bandpass', 1700, 0.9); const g = ctx.createGain(); env(g, t, 0.002, 0.08 * v, 0.03); g.connect(maitre); osc('triangle', 190, t, 0.1, g); },
    rim: (t, v = 1) => bruit(t, 0.03, 0.12 * v, 'bandpass', 2600, 4),
    grosse: (t, v = 1) => { const g = ctx.createGain(), o = ctx.createOscillator(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.18); env(g, t, 0.003, 0.32 * v, 0.09, t + 0.4); o.connect(g).connect(maitre); o.start(t); o.stop(t + 0.42); },
  };

  /* ---------- Harmonie ---------- */
  const QUAL = { M7: [0, 4, 7, 11], 6: [0, 4, 7, 9], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], m6: [0, 3, 7, 9], dim: [0, 3, 6, 9], M: [0, 4, 7, 12], m: [0, 3, 7, 12] };
  const accord = s => { const [, r, q] = s.match(/^(-?\d+) ?(.*)$/); return { r: +r, t: QUAL[q || 'M'] }; };

  /* ---------- Styles : rythmes de basse, d'accompagnement et de batterie (16 pas par mesure) ---------- */
  const STYLES = {
    swing: {
      basse: (c, n, pas) => pas % 4 ? null : [c.r, c.r + c.t[pas === 4 ? 1 : 2], c.r + c.t[2], n.r + (n.r > c.r ? -1 : 1)][pas / 4],
      comp: [4, 12], compDur: 0.18,
      batt: (p, F, t, v) => { if ([0, 4, 8, 12].includes(p)) F.ride(t, v); if ([6, 14].includes(p)) F.ride(t, 0.6 * v); if ([4, 12].includes(p)) { F.hat(t, 0.8 * v); F.brosse(t, 0.7 * v); } if (p === 0) F.grosse(t, 0.4 * v); },
    },
    bossa: {
      basse: (c, n, pas) => ({ 0: c.r, 6: c.r + 7, 8: c.r + 7, 14: c.r })[pas],
      comp: [0, 3, 6, 10, 12], compDur: 0.14,
      batt: (p, F, t, v) => { if (p % 2 === 0) F.hat(t, (p % 4 ? 0.6 : 1) * v); if ([0, 3, 6, 10, 12].includes(p)) F.rim(t, 0.6 * v); if ([0, 6, 8, 14].includes(p)) F.grosse(t, 0.5 * v); },
    },
    twist: {
      basse: (c, n, pas) => pas % 2 ? null : c.r + [0, 4, 7, 9, 10, 9, 7, 4][pas / 2] - (c.t[1] === 3 && [1, 7].includes(pas / 2) ? 1 : 0),
      comp: [4, 12], compDur: 0.3,
      batt: (p, F, t, v) => { if (p % 2 === 0) F.hat(t, v); if ([4, 12].includes(p)) F.caisse(t, v); if ([0, 8, 10].includes(p)) F.grosse(t, v); },
    },
    galop: {
      basse: (c, n, pas) => ({ 0: c.r, 8: c.r + 7 })[pas],
      comp: [4, 12], compDur: 0.12,
      batt: (p, F, t, v) => { F.hat(t, (p % 4 ? 0.5 : 1) * v); if ([4, 12].includes(p)) F.caisse(t, 0.8 * v); if ([0, 8].includes(p)) F.grosse(t, v); },
    },
    valse: { // 3/4 : 12 pas par mesure
      mesure: 12,
      basse: (c, n, pas) => ({ 0: c.r })[pas],
      comp: [4, 8], compDur: 0.2,
      batt: (p, F, t, v) => { if (p === 0) F.grosse(t, 0.6 * v); if ([4, 8].includes(p)) F.brosse(t, 0.6 * v); if (p % 4 === 0) F.ride(t, 0.6 * v); },
    },
    suspense: { // pulsation sourde, pour les mini-jeux de concentration
      basse: (c, n, pas) => pas % 4 ? null : c.r,
      comp: [], compDur: 0.1,
      batt: (p, F, t, v) => { if (p % 2 === 0) F.hat(t, 0.6 * v); if ([0, 8].includes(p)) F.grosse(t, 0.7 * v); if (p === 12) F.rim(t, 0.5 * v); },
    },
  };

  /* ---------- Les morceaux ----------
     ton : note MIDI de la tonique · grille : un accord par mesure (degré en demi-tons + qualité)
     motifs : mélodie en « notes de l'accord » (0-3 = fondamentale, tierce, quinte, septième ; +4 = octave), [pas, note, durée en pas] */
  const MORCEAUX = {
    accueil: { tempo: 112, style: 'bossa', ton: 53, lead: 'vibra', comp: 'piano', grille: ['0M7', '0M7', '2m7', '7 7', '4m7', '9 7', '2m7', '7 7'],
      A: [[0, 2, 3], [3, 3, 3], [6, 4, 4], [12, 3, 2], [14, 2, 2], [16, 1, 6], [24, 2, 2], [26, 3, 4]],
      B: [[0, 4, 2], [2, 3, 2], [4, 2, 4], [10, 1, 2], [12, 2, 4], [16, 3, 8], [26, 2, 2], [28, 1, 2]] },
    intro: { tempo: 150, style: 'swing', swing: 0.3, ton: 60, lead: 'cuivre', comp: 'piano', grille: ['0 6', '9m7', '2m7', '7 7', '0 6', '9 7', '2m7', '7 7'],
      A: [[0, 0, 2], [2, 1, 2], [4, 2, 2], [6, 4, 6], [16, 3, 2], [18, 2, 2], [20, 3, 4], [26, 4, 2], [28, 2, 4]],
      B: [[0, 4, 4], [6, 4, 2], [8, 3, 4], [14, 2, 2], [16, 4, 3], [20, 5, 2], [22, 4, 2], [24, 2, 6]] },
    manche1: { tempo: 124, style: 'swing', swing: 0.28, ton: 55, lead: 'vibra', comp: 'piano', vol: 0.8, grille: ['0 6', '0 6', '5 7', '5 7', '0 6', '9 7', '2m7', '7 7'],
      A: [[0, 2, 2], [2, 4, 2], [4, 2, 4], [12, 1, 4], [16, 2, 2], [18, 3, 2], [20, 2, 8]],
      B: [[0, 4, 2], [4, 3, 2], [6, 2, 4], [12, 3, 4], [16, 1, 8], [28, 2, 2]] },
    manche2: { tempo: 152, style: 'twist', ton: 57, lead: 'orgue', comp: 'cuivre', vol: 0.8, grille: ['0 7', '0 7', '5 7', '0 7', '7 7', '5 7', '0 7', '7 7'],
      A: [[0, 4, 2], [2, 4, 2], [4, 2, 2], [6, 3, 4], [12, 2, 2], [14, 1, 2], [16, 0, 4], [22, 2, 2], [24, 3, 4]],
      B: [[0, 2, 4], [4, 2, 2], [6, 3, 2], [8, 4, 6], [16, 3, 2], [18, 2, 2], [20, 1, 4], [26, 0, 4]] },
    manche3: { tempo: 168, style: 'galop', ton: 50, lead: 'cuivre', comp: 'piano', vol: 0.8, grille: ['0m', '0m', '5m', '0m', '8 7', '7 7', '0m', '7 7'],
      A: [[0, 0, 2], [2, 1, 2], [4, 2, 2], [6, 4, 2], [8, 2, 4], [16, 4, 2], [18, 3, 2], [20, 2, 4], [24, 1, 4]],
      B: [[0, 4, 1], [1, 3, 1], [2, 4, 2], [4, 2, 4], [8, 4, 1], [9, 3, 1], [10, 4, 2], [12, 2, 4], [16, 1, 8]] },
    chrono: { tempo: 100, style: 'suspense', ton: 50, lead: 'vibra', comp: 'piano', grille: ['0m7', '0m7', '1M7', '0m7'],
      A: [[0, 2, 6], [8, 1, 6], [16, 0, 4], [24, 3, 6]], B: [[0, 4, 4], [8, 3, 4], [16, 2, 8]] },
    memo: { tempo: 116, style: 'valse', ton: 62, lead: 'flute', comp: 'vibra', grille: ['0M7', '5M7', '2m7', '7 7'],
      A: [[0, 2, 4], [4, 3, 4], [8, 4, 4], [12, 2, 8], [20, 1, 4]], B: [[0, 4, 8], [8, 3, 4], [12, 1, 12]] },
    buzzer: { tempo: 138, style: 'suspense', ton: 52, lead: 'orgue', comp: 'piano', grille: ['0m', '0m', '8 7', '7 7'],
      A: [[0, 0, 1], [4, 0, 1], [8, 2, 1], [12, 1, 2], [16, 0, 1], [20, 4, 1], [24, 3, 2]], B: [[0, 4, 2], [4, 3, 2], [8, 2, 2], [12, 1, 4]] },
    cible: { tempo: 160, style: 'twist', ton: 55, lead: 'cuivre', comp: 'orgue', grille: ['0 7', '5 7', '0 7', '7 7'],
      A: [[0, 2, 1], [2, 2, 1], [4, 4, 2], [8, 3, 2], [12, 2, 2], [16, 1, 2], [20, 2, 4]], B: [[0, 4, 4], [6, 3, 2], [8, 2, 4], [16, 0, 4]] },
    intrus: { tempo: 120, style: 'swing', swing: 0.3, ton: 58, lead: 'flute', comp: 'piano', grille: ['0 6', '9m7', '2m7', '7 7'],
      A: [[0, 3, 3], [3, 2, 3], [6, 1, 2], [8, 2, 6], [16, 4, 3], [19, 3, 5]], B: [[0, 2, 2], [4, 3, 2], [8, 4, 8], [20, 2, 4]] },
    calcul: { tempo: 132, style: 'bossa', ton: 56, lead: 'orgue', comp: 'vibra', grille: ['0m7', '5 7', '10M7', '3M7', '8M7', '2dim', '7 7', '7 7'],
      A: [[0, 2, 2], [2, 3, 2], [4, 4, 4], [10, 3, 2], [12, 2, 4]], B: [[0, 1, 4], [6, 2, 2], [8, 3, 8]] },
    stop: { tempo: 144, style: 'galop', ton: 60, lead: 'vibra', comp: 'piano', grille: ['0M', '7 7', '0M', '7 7', '5M', '0M', '7 7', '0M'],
      A: [[0, 2, 1], [2, 1, 1], [4, 0, 2], [8, 2, 1], [10, 1, 1], [12, 0, 2]], B: [[0, 4, 2], [4, 3, 2], [8, 2, 4], [12, 1, 4]] },
    moutons: { tempo: 126, style: 'galop', ton: 65, lead: 'flute', comp: 'piano', grille: ['0M', '0M', '5M', '7 7', '0M', '9m', '2m7', '7 7'],
      A: [[0, 0, 2], [2, 0, 2], [4, 2, 2], [6, 2, 2], [8, 4, 4], [12, 2, 4]], B: [[0, 3, 2], [2, 3, 2], [4, 1, 2], [6, 1, 2], [8, 0, 8]] },
  };

  /* ---------- Séquenceur ---------- */
  let courant = null, morceau = null, pas = 0, prochain = 0, horloge = null, baisse = false, minuterieFondu = null;
  const VOL = 0.42;

  const note = (c, i, oct) => { const k = ((i % 4) + 4) % 4, o = Math.floor(i / 4); return oct + c.r + c.t[k] + 12 * o; };

  const planifier = () => {
    const m = morceau, st = STYLES[m.style], parMesure = st.mesure || 16;
    const croche = 60 / m.tempo / 4; // durée d'un pas (double-croche)
    while (prochain < ctx.currentTime + 0.15) {
      const mes = Math.floor(pas / parMesure), p = pas % parMesure, n = m.grille.length;
      const c = accord(m.grille[mes % n]), suiv = accord(m.grille[(mes + 1) % n]);
      // Swing : les croches paires arrivent un peu en retard
      const t = prochain + (m.swing && p % 4 === 2 ? croche * m.swing * 2 : 0);
      const v = m.vol || 1;
      const b = st.basse(c, suiv, p);
      if (b != null) INSTR.basse(m.ton - 24 + b, t, croche * 4, 0.34 * v);
      if (st.comp.includes(p)) c.t.slice(0, 4).forEach((x, k) => INSTR[m.comp](m.ton + c.r + x + (c.r + x > 9 ? -12 : 0), t + k * 0.004, croche * 16 * st.compDur, 0.07 * v));
      st.batt(p, FUT, t, v);
      // Mélodie : phrase de deux mesures, forme A A B A, puis une reprise plus légère
      const tour = Math.floor(mes / 2), phrase = m[[0, 0, 1, 0][tour % 4] ? 'B' : 'A'], pos = (mes % 2) * parMesure + p;
      const leger = Math.floor(mes / 8) % 2 === 1;
      for (const [q, i, d] of phrase) if (q === pos && !(leger && q % 4)) INSTR[m.lead](note(c, i, m.ton + 12), t, croche * d * (leger ? 1.4 : 1), (leger ? 0.1 : 0.14) * v);
      pas++; prochain += croche;
    }
  };

  const fondu = (cible, duree = 0.6) => {
    const g = maitre.gain, t = ctx.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(cible, t + duree);
  };

  function demarrer() {
    if (!courant || !permis) return;
    audio();
    if (ctx.state === 'suspended') ctx.resume();
    clearTimeout(minuterieFondu);
    morceau = MORCEAUX[courant]; pas = 0; prochain = ctx.currentTime + 0.12;
    clearInterval(horloge); horloge = setInterval(planifier, 40);
    fondu(baisse ? VOL * 0.35 : VOL, 0.8);
    M.actif = true;
  }

  M.jouer = nom => {
    if (!MORCEAUX[nom]) return M.stop();
    if (courant === nom && horloge) return;
    const avant = !!horloge;
    courant = nom;
    if (!permis) return;
    if (!ctx) return; // attend le premier toucher (voir pointerdown)
    if (avant) { fondu(0, 0.35); clearInterval(horloge); horloge = null; minuterieFondu = setTimeout(demarrer, 380); }
    else demarrer();
  };
  M.stop = () => {
    courant = null; M.actif = false;
    if (!ctx || !horloge) return;
    fondu(0, 0.5); const h = horloge; horloge = null; setTimeout(() => clearInterval(h), 550);
  };
  // L'orchestre se fait discret pendant que le présentateur parle
  M.baisser = oui => { baisse = oui; if (ctx && horloge) fondu(oui ? VOL * 0.35 : VOL, 0.25); };
  M.permis = () => permis;
  M.basculer = () => {
    permis = !permis;
    try { localStorage.setItem(CLE, permis ? 'oui' : 'non'); } catch {}
    if (permis) { const n = courant; courant = null; if (n) { audio(); M.jouer(n); } }
    else if (horloge) { const n = courant; M.stop(); courant = n; }
    return permis;
  };
  M.morceaux = Object.keys(MORCEAUX);

  /* ---------- Le régisseur : choisit le morceau selon l'écran affiché ---------- */
  const QUIZ = { 'q-intro': 'intro', 'q-entracte': 'accueil', 'q-pause': 'accueil' };
  const choisir = () => {
    const partie = document.getElementById('partie');
    if (!partie || partie.hidden) return 'accueil';
    const C = Ludik.salleCtx, s = C?.salle;
    if (!s || !C.scene || !partie.contains(C.scene)) return null;
    const e = s.etat || {}, ph = e.phase || 'salon';
    if (ph === 'salon') return C.hote() ? 'accueil' : null;
    if (s.jeu !== 'quiz') return null;
    const qui = e.musique || 'hote';
    if (qui === 'non' || (qui === 'hote' && !C.hote())) return null;
    if (QUIZ[ph]) return QUIZ[ph];
    if (ph === 'q-mini') return e.jeu;
    if (['q-manche', 'q-annonce', 'q-jokers', 'q-question', 'q-correction', 'q-vol'].includes(ph)) return 'manche' + (e.manche || 1);
    return null; // alarme, roulette, résultats : place aux bruitages
  };
  let force = null;
  M.forcer = n => { force = n; }; // essais : impose un morceau
  M.contexte = () => ctx;
  setInterval(() => { const n = force || choisir(); if (n) M.jouer(n); else if (courant) M.stop(); }, 400);

  /* Petit bouton pour couper la musique */
  const bouton = document.createElement('button');
  bouton.type = 'button'; bouton.className = 'bouton-musique'; bouton.setAttribute('aria-label', 'Musique');
  const dessiner = () => { bouton.textContent = permis ? '♪' : '♪̸'; bouton.classList.toggle('coupe', !permis); };
  bouton.addEventListener('click', () => { M.basculer(); dessiner(); });
  dessiner();
  (document.body ? Promise.resolve() : new Promise(r => addEventListener('DOMContentLoaded', r))).then(() => document.body.appendChild(bouton));
})();
