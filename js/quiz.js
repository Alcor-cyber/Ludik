/* Ludik — Quiz en ligne : manches, rapidité, jokers.
   Une partie = 3 manches. Points selon le rang des bonnes réponses les plus rapides.
     Manche 1 · Classique : rang des plus rapides, pas de malus.
     Manche 2 · Au plus rapide : seul le premier à répondre juste marque ; malus si erreur. Le chrono va jusqu'au bout.
     Manche 3 · Sprint final : rang des plus rapides, malus si erreur.
   Avant chaque question : 5 s d'annonce (thème), puis 15 s pour jouer un joker.
   Jokers, une fois chacun par partie : 50/50, Block, Vol, ×2. Un vol est révélé après la correction.
*/
{
  const K = Ludik.kit;
  const C = () => Ludik.salleCtx;
  const TEMPS = [15, 20, 30, 45, 60];
  const CATS = () => ['Toutes', ...new Set(Ludik.QUIZ.map(q => q.c))];
  const RANG = [1000, 800, 650, 550, 450, 400, 350];
  const ptsRang = r => RANG[r] ?? 300;
  const MALUS = 300;
  const reg = { par: 10, parties: 1, temps: 2, cat: 0, niv: 0, mini: true, voix: 'hote', musique: 'hote', mode: 'test', choixMini: 'intrus' };
  const MODES_TEST = { normal: 'Quiz normal', test: 'Quiz test', mini: 'Mini-jeux', signal: '⚠️ Signalées' };

  /* Questions signalées par les joueurs, et questions retirées de la banque (partagées via Firebase) */
  const cleQ = q => { let h = 5381; for (const ch of q) h = (h * 33 ^ ch.charCodeAt(0)) >>> 0; return 'q' + h.toString(36); };
  let signalements = {}, retirees = {}, ecoute = false, ongletSignal = -1;
  const ecouter = () => {
    if (ecoute || !C()?.base?.()) return;
    ecoute = true;
    const db = C().base();
    db.ref('signalements').on('value', x => { signalements = x.val() || {}; if (S()?.etat?.phase === 'salon') C().rafraichir(); });
    db.ref('retirees').on('value', x => { retirees = x.val() || {}; if (S()?.etat?.phase === 'salon') C().rafraichir(); });
  };
  const dejaSignale = new Set();
  const NIVEAUX = ['Progressive', 'Mélangée', 'Facile', 'Moyenne', 'Difficile'];

  const MANCHES = [
    { nom: 'Classique', regle: 'Les bonnes réponses rapportent selon leur rang : 1 000 points pour la plus rapide, puis 800, 650… Aucune pénalité.', malus: 0 },
    { nom: 'Au plus rapide', regle: 'Seul le premier à répondre juste marque 1 000 points. Le chrono va quand même jusqu\'au bout. Une mauvaise réponse coûte 300 points.', malus: MALUS, seul: true },
    { nom: 'Sprint final', regle: 'Classement des plus rapides, comme en manche 1, mais chaque mauvaise réponse coûte 300 points.', malus: MALUS },
  ];
  const JOKERS = [
    { id: 'moitie', nom: '50/50', aide: 'Retire deux mauvaises réponses de votre écran.' },
    { id: 'block', nom: 'Block', aide: 'Empêche un adversaire de répondre à la question.' },
    { id: 'vol', nom: 'Vol', aide: 'Vous empochez les points gagnés par un adversaire sur la question.' },
    { id: 'x2', nom: '×2', aide: 'Double vos points… et votre malus si vous vous trompez.' },
  ];

  const ANNONCE = 5000, JOKER = 20000, REVELATION = 7000, CORRECTION = 8000, ALARME = 3500;
  let cible = null, derniereQ = -1, dernierSon = -1;

  /* Le décor de plateau : projecteurs (affichés seulement pendant le quiz) */
  if (!document.querySelector('.projos')) {
    const d = document.createElement('div');
    d.className = 'projos'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<i class="p1"></i><i class="p2"></i><i class="p3"></i><i class="p4"></i><b class="sol"></b>';
    document.body.append(d);
  }
  const fanfare = notes => notes.forEach(([f, t, d], k) => setTimeout(() => K.son(f, d || 0.16, 'triangle', 0.2), t));

  /* ---------- Aides ---------- */
  const S = () => C().salle;
  const actifs = e => {
    const out = [];
    for (const [pid, js] of Object.entries(S().jokers || {})) for (const [type, j] of Object.entries(js)) if (j.g === e.g) out.push({ pid, type, ...j });
    return out;
  };
  const utilises = id => S().jokers?.[id] || {};
  // Chaque joker : 1 par partie, plus ceux gagnés aux mini-jeux (bonus), moins ceux déjà joués
  const joues = (id, type) => { const j = utilises(id)[type]; return j ? (j.n || 1) : 0; };
  const dispo = (id, type) => 1 + (S().bonus?.[id]?.[type] || 0) - joues(id, type);
  const pastille = n => n > 1 ? `<i class="pastille">${n}</i>` : '';
  const bloqueur = (id, e) => actifs(e).find(j => j.type === 'block' && j.cible === id);
  const present = id => !!S().joueurs?.[id];

  function deuxFausses(e) {
    const bonne = S().prive.qs[e.g].bonne;
    const h = k => [...(C().moi + e.g + k)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);
    return [0, 1, 2, 3].filter(k => k !== bonne).sort((a, b) => h(a) - h(b)).slice(0, 2);
  }

  function etatManche(p, partie, manche) {
    return { phase: 'q-manche', partie, manche, parties: p.parties, joueurs: p.joueurs, voix: p.voix, musique: p.musique };
  }
  const base = (p, g) => ({
    g, i: g % p.par, par: p.par, partie: Math.floor(g / (3 * p.par)) + 1, manche: Math.floor(g / p.par) % 3 + 1,
    parties: p.parties, c: p.qs[g].c, d: p.qs[g].d || 2, joueurs: p.joueurs, voix: p.voix || 'hote', musique: p.musique || 'hote',
  });
  const etatAnnonce = (p, g) => ({ ...base(p, g), phase: 'q-annonce', fin: C().maintenant() + ANNONCE });
  const etatJokers = (p, g) => ({ ...base(p, g), phase: 'q-jokers', fin: C().maintenant() + JOKER });
  function etatQuestion(p, g) {
    const q = p.qs[g];
    const debut = C().maintenant() + 1500; // le temps que la question arrive partout
    return { ...base(p, g), phase: 'q-question', q: q.q, choix: q.choix, debut, fin: debut + p.temps * 1000 };
  }

  /* Après une question (ou sa révélation) : question suivante, manche suivante, pause ou fin */
  function suivant(e) {
    const p = S().prive, g = e.g + 1;
    if (g >= p.qs.length) {
      // Classement final : total des parties
      const sc = S().scores || {}, cu = S().cumul || {};
      const cl = e.joueurs.map(id => ({ id, nom: C().nomBrut(id), pts: (cu[id] || 0) + (sc[id] || 0) })).sort((a, b) => b.pts - a.pts);
      const lignes = p.parties > 1 ? ['Total des deux parties', ...cl.map(c => { const a = cu[c.id] || 0, b = sc[c.id] || 0; return `${c.nom} : ${a} ${b < 0 ? '−' : '+'} ${Math.abs(b)}`; })] : [];
      return C().maj({ phase: 'fin', titre: cl[0].pts > 0 ? `${cl[0].nom} gagne` : 'Personne ne marque', classement: cl, lignes, joueurs: e.joueurs });
    }
    if (g % p.par) return C().maj(etatAnnonce(p, g));
    const manche = Math.floor(g / p.par) % 3 + 1, partie = Math.floor(g / (3 * p.par)) + 1;
    // Entre deux manches : une minute de pause, écourtée si tout le monde passe
    if (manche > 1) return C().maj({ phase: 'q-entracte', partie, manche, parties: p.parties, joueurs: p.joueurs, mini: !!p.minis, cl: C().classement(e.joueurs), fin: C().maintenant() + ENTRACTE });
    if (manche === 1) {
      // Fin de partie : on met les points de côté, la partie suivante repart de zéro
      const sc = S().scores || {}, cumul = { ...(S().cumul || {}) };
      for (const id of e.joueurs) cumul[id] = (cumul[id] || 0) + (sc[id] || 0);
      return C().maj({ phase: 'q-pause', partie, parties: p.parties, joueurs: p.joueurs, cl: C().classement(e.joueurs) }, { scores: null, cumul });
    }
    C().maj(etatManche(p, partie, manche));
  }

  /* Fin d'un écran minuté, côté hôte */
  function avancer(e) {
    const s = S();
    if (!C().hote() || s.etat.n !== e.n || s.etat.phase !== e.phase || s.etat.pause || !C().premiere('av' + e.n)) return;
    if (e.phase === 'q-annonce') C().maj(etatJokers(s.prive, e.g));
    else if (e.phase === 'q-jokers') C().maj(etatQuestion(s.prive, e.g));
    else if (e.phase === 'q-vol') suivant(e);
    else if (e.phase === 'q-alarme') reveler(e);
    else if (e.phase === 'q-mini') miniResultat(e);
    else if (e.phase === 'q-entracte') C().maj(s.prive.minis ? annonceMini(etatRoue(s.prive, e.partie, e.manche)) : etatManche(s.prive, e.partie, e.manche));
    else if (e.phase === 'q-intro') C().maj(etatManche(s.prive, 1, 1));
    else if (e.phase === 'q-mini-annonce') C().maj({ ...e, phase: 'q-roue', debutRoue: C().maintenant() + 400, fin: C().maintenant() + 400 + ROUE });
    else if (e.phase === 'q-roue') C().maj({ ...e, phase: 'q-mini-intro', fin: C().maintenant() + MINI_OK });
    else if (e.phase === 'q-mini-intro') C().maj(etatMini(s.prive, e.partie, e.manche, e.jeu, e.cible));
    else if (['q-mini-res', 'q-mini-gratte', 'q-mini-lots'].includes(e.phase)) finMini(e);
    else if (e.phase === 'q-correction') apresCorrection(e);
  }

  /* Après la correction : révélation du voleur s'il y en a un, sinon la suite */
  const suite = e => ({ g: e.g, i: e.i, par: e.par, manche: e.manche, partie: e.partie, parties: e.parties, joueurs: e.joueurs, vols: e.vols });
  function apresCorrection(e) {
    if (!e.vols?.length) return suivant(e);
    C().maj({ ...suite(e), phase: 'q-alarme', fin: C().maintenant() + ALARME });
  }
  function reveler(e) {
    const scores = { ...(S().scores || {}) };
    for (const v of e.vols) if (v.pts) { scores[v.pid] = (scores[v.pid] || 0) + v.pts; scores[v.cible] = (scores[v.cible] || 0) - v.pts; }
    C().maj({ ...suite(e), phase: 'q-vol', fin: C().maintenant() + REVELATION }, { scores });
  }


  /* ---------- Mini-jeux entre les manches : le gagnant récupère un joker ---------- */
  /* Générique d'ouverture : [durée en ms] de chaque plan */
  // Écarts larges entre manches et entre jokers : la voix du présentateur lira chaque texte
  const VOIX_REG = { hote: 'Téléphone de l\'hôte', tous: 'Tous les téléphones', non: 'Muet' };
  const NOMBRES = ['un', 'deux', 'trois'];
  const slug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  // Le présentateur : textes de l'intro, calés sur les plans
  const parle = e => { const v = e.voix || 'hote'; return Ludik.voix?.actif && (v === 'tous' || (v === 'hote' && C().hote())); };
  // L'intro est calée sur les phrases enregistrées du présentateur (durées dans js/voix-durees.js)
  const DUREE_VOIX = [4200, 3600, 3600, 3400, 4600, 2800, 2600, 3000, 3000, 3400, 1600];
  const dv = k => Ludik.VOIX_DUREES?.['intro-' + k] ?? DUREE_VOIX[k];
  const cumul = (debut, ks) => ks.reduce((t, k, i) => (t.push(i ? t[i - 1] + dv(ks[i - 1]) + 600 : debut), t), []);
  const T_MANCHES = cumul(900, [1, 2, 3]), T_JOKERS = cumul(900, [5, 6, 7, 8]);
  const PLANS = [Math.max(4000, 300 + dv(0) + 900), T_MANCHES[2] + dv(3) + 1200, Math.max(5500, 300 + dv(4) + 1000),
    T_JOKERS[3] + dv(8) + 1200, Math.max(5000, 300 + dv(9) + 1000), Math.max(3500, 200 + dv(10) + 1200)];
  const INTRO = PLANS.reduce((a, b) => a + b, 0);
  const direIntro = e => {
    const ecoule = C().maintenant() - e.debutIntro, D = k => PLANS.slice(0, k).reduce((a, b) => a + b, 0);
    const temps = [300, ...T_MANCHES.map(t => D(1) + t), D(2) + 300, ...T_JOKERS.map(t => D(3) + t), D(4) + 300, D(5) + 200];
    const textes = ['Mesdames et messieurs, bonsoir ! Bienvenue dans le grand Quiz Ludik !',
      'Manche un : Classique. Les plus rapides marquent des points.', 'Manche deux : Au plus rapide. Un seul gagnant par question.', 'Manche trois : Sprint final. Rapide… et gare au malus !',
      'Des thèmes pour tous les goûts : histoire, sciences, cinéma, sport, et bien d\'autres encore !',
      'Le cinquante-cinquante retire deux mauvaises réponses.', 'Le Block empêche un adversaire de répondre.', 'Le Vol vous fait empocher les points d\'un adversaire.', 'Le fois-deux double vos points… et votre malus !',
      'Et entre les manches, huit mini-jeux pour regagner des jokers !', 'Que le meilleur gagne !'];
    textes.forEach((txt, k) => { const t = temps[k]; if (t - ecoule > -400) Ludik.voix.dire(txt, Math.max(0, t - ecoule), 'intro-' + k); });
  };
  const ENTRACTE = 60000, ANNONCE_MINI = 4200, BELLE = 6000, LOTS = 9000, GRATTE = 30000, MINI_RES = 11000, MINI_INTRO = 3000, ROUE = 5200, MINI_OK = 60000;
  // Le « BZZZ » d'un buzzer de plateau : deux ondes carrées grinçantes et un souffle
  const buzz = bon => {
    const f = bon ? 196 : 98, d = bon ? 0.55 : 0.35;
    K.son(f, d, 'square', 0.22); K.son(f * 1.5 + 3, d, 'sawtooth', 0.12); K.son(f / 2, d, 'square', 0.12);
    K.bruit?.(d * 0.8, 0.08, 900, 0.7);
  };
  const MINIS = {
    chrono: { nom: 'Chrono aveugle', regle: e => `Le chrono disparaît au bout de 3 secondes.<br>Arrêtez-le pile à :<span class="objectif">${e.cible} s</span>` },
    memo: { nom: 'Mémo', regle: () => 'Regardez la suite de couleurs, puis reproduisez-la. Elle s\'allonge à chaque tour : une erreur et c\'est fini.' },
    buzzer: { nom: 'Buzzer', regle: () => 'Attendez que l\'écran passe au vert, puis tapez le plus vite possible. Trop tôt : faux départ.' },
    cible: { nom: 'La Cible', regle: () => 'Touchez les 20 cibles le plus vite possible.' },
  };
  const COULEURS = ['#ffd23f', '#2d6bff', '#ff4d6d', '#1fbf5f'];
  const hasard = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const secondes = ms => (ms / 1000).toFixed(2).replace('.', ',');


  /* ---------- Mini-jeux, seconde fournée : L'Intrus, Calcul mental, Stop à la ligne, Le Compte est bon ---------- */
  const fleche = r => `<svg viewBox="0 0 40 40" style="transform:rotate(${r}deg)"><path d="M20 4 L34 22 H25 V36 H15 V22 H6 Z" fill="#ffd23f" stroke="#040b38" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
  const fleur = (r, n) => `<svg viewBox="0 0 40 40" style="transform:rotate(${r}deg)">${Array.from({ length: n }, (_, k) => `<ellipse cx="20" cy="10" rx="5.5" ry="9" fill="#ff8fb0" stroke="#040b38" stroke-width="1.5" transform="rotate(${k * 360 / n} 20 20)"/>`).join('')}<circle cx="20" cy="20" r="5.5" fill="#ffd23f" stroke="#040b38" stroke-width="1.5"/></svg>`;
  const mouton = (d, s) => `<svg viewBox="0 0 44 32" style="transform:scale(${d ? -s : s},${s})"><g fill="#141210"><rect x="12" y="20" width="3.5" height="10" rx="1.5"/><rect x="27" y="20" width="3.5" height="10" rx="1.5"/></g><g fill="#fff" stroke="#c9c2b0" stroke-width="1"><circle cx="12" cy="15" r="7"/><circle cx="20" cy="11" r="8"/><circle cx="28" cy="15" r="7"/><circle cx="18" cy="19" r="7"/><circle cx="26" cy="20" r="6"/></g><ellipse cx="36" cy="13" rx="5.5" ry="6.5" fill="#141210"/><circle cx="37.5" cy="11.5" r="1.2" fill="#fff"/></svg>`;
  const moutonsN = e => 12 + Math.floor(hasard(e.seed + 7)() * 13);
  const VOIR_MOUTONS = 7000, BELLES = 8;
  // « 14 (+2) », « 10 (−2) » ou « 12 : pile juste ! »
  const ecartMoutons = (val, N) => val === N ? `${val} : pile juste !` : `${val} (${val > N ? '+' : '−'}${Math.abs(val - N)})`;

  const EXT = {
    intrus: {
      nom: 'L\'Intrus', regle: () => 'Cinq grilles, un seul intrus à chaque fois : une nuance, un pétale, une nuance, la seule flèche qui pointe dans sa direction, une nuance. Une erreur coûte 3 secondes.', duree: 110000,
      zone: '<div class="intrus" id="mini-zone"></div><p class="etiquette" id="mini-txt"></p>',
      init(m, rnd) {
        m.manche = 0; m.penal = 0;
        m.intrus = [];
        // Ordre : nuancier, pétales, nuancier, flèches, nuancier
        m.grilles = [0, 2, 0, 1, 0].map(k => {
          const i = Math.floor(rnd() * 49), h = Math.floor(rnd() * 360), rot = Array.from({ length: 49 }, () => rnd());
          const dir = Math.floor(rnd() * 4) * 90;
          const g = Array.from({ length: 49 }, (_, c) => {
            const x = c === i;
            if (k === 0) return `<span class="carre" style="background:hsl(${h} 72% ${x ? 60 : 54}%)"></span>`;
            if (k === 1) return fleche(x ? dir : (dir + 90 * (1 + Math.floor(rot[c] * 3))) % 360); // trois sens mélangés ; un seul pointe dans le quatrième
            return fleur(Math.floor(rot[c] * 360), x ? 5 : 6);
          }).map((html, c) => `<button type="button" data-i="${c}">${html}</button>`).join('');
          m.intrus.push(i);
          return g;
        });
      },
      dessiner(e, t, z, txt) {
        if (m().rendu !== m().manche && m().manche < 5) { m().rendu = m().manche; z.innerHTML = m().grilles[m().manche]; }
        txt.textContent = m().fini ? 'Terminé !' : `Grille ${m().manche + 1}/5`;
      },
      toucher(e, t, ev) {
        const b = ev.target.closest('[data-i]');
        if (!b) return;
        if (+b.dataset.i === m().intrus[m().manche]) {
          K.son(880, 0.12, 'triangle');
          if (++m().manche >= 5) { const v = t - e.debut + m().penal; envoyer(v, `5 intrus en ${secondes(v)} s`); }
        } else { m().penal += 3000; b.classList.add('faux'); K.son(140, 0.3, 'sawtooth'); }
      },
      tard: e => envoyer((5 - m().manche) * 1e6 + e.fin - e.debut, `${m().manche} intrus sur 5`),
      bot: r => { const s = r(24000, 65000); return { delai: s, v: s, txt: `5 intrus en ${secondes(s)} s` }; },
    },

    calcul: {
      nom: 'Calcul mental', regle: () => 'Cinq opérations, quatre propositions. Le plus rapide gagne ; une erreur coûte 3 secondes.', duree: 60000,
      zone: '<div class="calcul" id="mini-zone"><p class="operation" id="mini-op"></p><div class="choix-calcul" id="mini-choix"></div></div><p class="etiquette" id="mini-txt"></p>',
      init(m, rnd) {
        const n = (a, b) => a + Math.floor(rnd() * (b - a + 1));
        const ops = [
          () => { const a = n(23, 89), b = n(14, 78); return [`${a} + ${b}`, a + b]; },
          () => { const a = n(52, 99), b = n(17, 49); return [`${a} − ${b}`, a - b]; },
          () => { const a = n(6, 9), b = n(12, 19); return [`${a} × ${b}`, a * b]; },
          () => { const a = n(4, 9), b = n(4, 9), c = n(5, 29); return [`${a} × ${b} − ${c}`, a * b - c]; },
          () => { const a = n(2, 9), b = n(3, 9), c = n(3, 8); return [`(${a} + ${b}) × ${c}`, (a + b) * c]; },
        ];
        m.q = 0; m.penal = 0;
        m.ops = ops.map(f => {
          const [txt, r] = f();
          const pres = [r, r + (rnd() < .5 ? 1 : -1), r + (rnd() < .5 ? 10 : -10), r + (rnd() < .5 ? 9 : -11)];
          const ordre = pres.map(v => [rnd(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
          return { txt, r, ordre };
        });
      },
      dessiner(e, t, z, txt) {
        const m0 = m();
        if (m0.rendu !== m0.q && m0.q < 5) {
          m0.rendu = m0.q;
          const o = m0.ops[m0.q];
          z.querySelector('#mini-op').textContent = `${o.txt} = ?`;
          z.querySelector('#mini-choix').innerHTML = o.ordre.map(v => `<button type="button" data-v="${v}">${v}</button>`).join('');
        }
        txt.textContent = m0.fini ? 'Terminé !' : `Opération ${m0.q + 1}/5`;
      },
      toucher(e, t, ev) {
        const b = ev.target.closest('[data-v]');
        if (!b || b.disabled) return;
        if (+b.dataset.v === m().ops[m().q].r) {
          K.son(880, 0.1, 'triangle');
          if (++m().q >= 5) { const v = t - e.debut + m().penal; envoyer(v, `5 calculs en ${secondes(v)} s`); }
        } else { m().penal += 3000; b.disabled = true; b.classList.add('faux'); K.son(140, 0.3, 'sawtooth'); }
      },
      tard: e => envoyer((5 - m().q) * 1e6 + e.fin - e.debut, `${m().q} calcul${m().q > 1 ? 's' : ''} sur 5`),
      bot: r => { const s = r(10000, 30000); return { delai: s, v: s, txt: `5 calculs en ${secondes(s)} s` }; },
    },

    stop: {
      nom: 'Stop à la ligne', regle: () => 'Le curseur file de gauche à droite : arrêtez-le dans la zone dorée. Cinq essais, la zone rétrécit et le curseur accélère.', duree: 45000,
      zone: '<div class="stop" id="mini-zone"><div class="piste"><i class="zone-or" id="mini-or"></i><b class="curseur" id="mini-cur"></b></div><p class="stop-tape">STOP</p></div><p class="etiquette" id="mini-txt"></p>',
      init(m, rnd, e) {
        const L = [18, 13, 9, 6, 4];
        m.tours = L.map((w, k) => ({ w, g: rnd() * (100 - w), periode: [1500, 1250, 1050, 880, 760][k] }));
        m.tour = 0; m.t0 = e.debut; m.touches = 0; m.dist = 0; m.pause = 0;
      },
      // Le curseur glisse image par image (transform : fluide même sur un vieux téléphone)
      placer(p) { const c = document.getElementById('mini-cur'); if (c) c.style.transform = `translateX(${p / 100 * c.parentNode.clientWidth}px)`; },
      anim(e, t) { const m0 = m(); if (!m0.fini && t >= m0.pause) EXT.stop.placer(EXT.stop.pos(t)); },
      pos(t) { const o = m().tours[m().tour]; const x = ((t - m().t0) / o.periode) % 2; return (x < 1 ? x : 2 - x) * 100; },
      dessiner(e, t, z, txt) {
        const m0 = m(), o = m0.tours[Math.min(m0.tour, 4)];
        const or = z.querySelector('#mini-or');
        or.style.left = o.g + '%'; or.style.width = o.w + '%';
        if (!m0.fini && t >= m0.pause) z.classList.remove('dedans', 'dehors');
        txt.textContent = m0.fini ? 'Terminé !' : `Essai ${m0.tour + 1}/5`;
      },
      toucher(e, t, ev) {
        const m0 = m();
        if (t < m0.pause) return;
        const o = m0.tours[m0.tour], p = EXT.stop.pos(t);
        const dedans = p >= o.g && p <= o.g + o.w;
        m0.touches += dedans; m0.dist += Math.abs(p - (o.g + o.w / 2));
        EXT.stop.placer(p);
        document.getElementById('mini-zone').classList.add(dedans ? 'dedans' : 'dehors');
        K.son(dedans ? 1000 : 160, 0.2, dedans ? 'triangle' : 'sawtooth');
        m0.pause = t + 900;
        if (++m0.tour >= 5) return envoyer((5 - m0.touches) * 1e6 + Math.round(m0.dist * 100), `${m0.touches}/5 dans la zone`);
        m0.t0 = m0.pause;
      },
      tard: () => envoyer((5 - m().touches) * 1e6 + 5e5, `${m().touches}/5 dans la zone`),
      bot: r => { const h = Math.floor(r(1, 5)); return { delai: r(8000, 14000), v: (5 - h) * 1e6 + Math.round(r(500, 3000)), txt: `${h}/5 dans la zone` }; },
    },

    moutons: {
      nom: 'Le Compte est bon', regle: () => 'Un troupeau broute dans le pré pendant 7 secondes. Combien de moutons ? Le plus juste gagne. En cas d\'égalité, les ex aequo rejouent… et les moutons accélèrent.', duree: 40000,
      zone: '<div class="pre" id="mini-zone"></div><div class="compteur-mouton" id="mini-rep"><button type="button" data-m="-1" aria-label="Moins">−</button><b id="mini-val">10</b><button type="button" data-m="1" aria-label="Plus">+</button><button type="button" class="gros" data-m="ok">Valider</button></div><p class="etiquette" id="mini-txt"></p>',
      init(m, rnd, e) {
        const N = moutonsN(e);
        m.val = 10; m.N = N;
        // Les moutons se promènent un peu ; à chaque belle, ils vont plus vite et plus loin
        const tour = e.tour || 0, ampl = Math.min(260, 35 + tour * 60), duree = Math.max(0.3, 2.6 * Math.pow(0.65, tour));
        m.pre = Array.from({ length: N }, () => {
          const dx = (rnd() * 2 - 1) * ampl, dy = (rnd() * 2 - 1) * ampl * 0.35;
          return `<span style="left:${4 + rnd() * 82}%;top:${6 + rnd() * 76}%;z-index:${Math.floor(rnd() * 9)};--dx:${dx.toFixed(0)}%;--dy:${dy.toFixed(0)}%;--t:${(duree * (0.8 + rnd() * 0.5)).toFixed(2)}s;--d:${(-rnd() * 3).toFixed(2)}s">${mouton(dx < 0, .8 + rnd() * .35)}</span>`;
        }).join('')
          + Array.from({ length: 14 }, () => `<i class="touffe" style="left:${rnd() * 96}%;top:${rnd() * 94}%"></i>`).join('');
      },
      dessiner(e, t, z, txt) {
        const m0 = m(), voir = t < e.debut + VOIR_MOUTONS;
        if (voir && !m0.vu) { m0.vu = true; z.innerHTML = m0.pre; }
        if (!voir && m0.vu !== 'cache') { m0.vu = 'cache'; z.innerHTML = '<p class="pre-cache">Combien de moutons ?</p>'; }
        document.getElementById('mini-rep').classList.toggle('actif', !voir && !m0.fini);
        document.getElementById('mini-val').textContent = m0.val;
        txt.textContent = m0.fini ? `Vous avez dit ${m0.val}. Verdict au classement…` : voir ? `${Math.ceil((e.debut + VOIR_MOUTONS - t) / 1000)} s pour compter…` : '';
      },
      toucher(e, t, ev) {
        const b = ev.target.closest('[data-m]');
        if (!b || t < e.debut + VOIR_MOUTONS) return;
        if (b.dataset.m === 'ok') { const d = Math.abs(m().val - m().N); return envoyer(d * 1e6 + (t - e.debut), ecartMoutons(m().val, m().N)); }
        m().val = Math.max(0, Math.min(60, m().val + +b.dataset.m));
        K.son(700, 0.04);
      },
      tard: () => envoyer(Math.abs(m().val - m().N) * 1e6 + 3e4, `${ecartMoutons(m().val, m().N)}, sans valider`),
      bot: (r, e) => { const d = Math.floor(r(0, 4)), N = moutonsN(e), val = N + (r(0, 1) < .5 ? -d : d), delai = r(10000, 18000); return { delai, v: d * 1e6 + Math.round(delai), txt: ecartMoutons(val, N) }; },
    },
  };
  const m = () => mj;
  for (const [id, x] of Object.entries(EXT)) MINIS[id] = { nom: x.nom, regle: x.regle };

  /* La roue : 8 cases jaunes et bleues, ampoules sur le pourtour */
  const COURT = { chrono: 'Chrono', memo: 'Mémo', buzzer: 'Buzzer', cible: 'Cible', intrus: 'Intrus', calcul: 'Calcul', stop: 'Stop', moutons: 'Moutons' };
  function roue(jeu) {
    const ids = Object.keys(MINIS), n = ids.length, a = 360 / n, c = 150, r = 138;
    const pt = (deg, rr) => { const t = deg * Math.PI / 180; return [(c + rr * Math.sin(t)).toFixed(1), (c - rr * Math.cos(t)).toFixed(1)]; };
    const cases = ids.map((id, k) => {
      const [x1, y1] = pt(k * a, r), [x2, y2] = pt((k + 1) * a, r);
      const fond = k % 2 ? '#2d6bff' : '#ffd23f', txt = k % 2 ? '#fff' : '#0a1a6e';
      return `<path d="M${c} ${c} L${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y2} Z" fill="${fond}" stroke="#040b38" stroke-width="3"/>
        <g transform="rotate(${k * a + a / 2} ${c} ${c})"><g transform="translate(${c} ${c - 70}) scale(.34) translate(-60 -60)">${(Ludik.MINI_ILLUS?.[id] || '').replace(/<\/?svg[^>]*>/g, '')}</g>
        <text x="${c}" y="${c - 112}" text-anchor="middle" font-family="Bowlby One, Impact, sans-serif" font-size="14" fill="${txt}">${COURT[id] || id}</text></g>`;
    }).join('');
    const ampoules = Array.from({ length: 24 }, (_, k) => { const [x, y] = pt(k * 15, 146); return `<circle cx="${x}" cy="${y}" r="4" class="ampoule ${k % 2 ? 'b' : ''}"/>`; }).join('');
    const svg = `<svg viewBox="0 0 300 300"><circle cx="${c}" cy="${c}" r="148" fill="#040b38"/>${cases}${ampoules}</svg>`;
    const k = ids.indexOf(jeu);
    return { svg, tour: 360 * 5 - (k * a + a / 2), pas: a };
  }

  /* La roulette tire le mini-jeu (et la cible du chrono, annoncée dans la règle) */
  function etatRoue(p, partie, manche, jeu = p.minis[((partie - 1) * 2 + manche - 2) % p.minis.length]) {
    const e = { phase: 'q-roue', jeu, partie, manche, parties: p.parties, joueurs: p.joueurs, debutRoue: C().maintenant() + 400, fin: C().maintenant() + 400 + ROUE };
    if (jeu === 'chrono') e.cible = 5 + Math.floor(Math.random() * 16);
    if (p.solo) e.solo = true;
    return e;
  }

  /* Écran « Mini-jeu ! » avant la roulette */
  const annonceMini = e => ({ ...e, phase: 'q-mini-annonce', fin: C().maintenant() + ANNONCE_MINI });

  function etatMini(p, partie, manche, jeu, cible, tour = 0) {
    const debut = C().maintenant() + MINI_INTRO;
    const e = { phase: 'q-mini', jeu, partie, manche, parties: p.parties, joueurs: p.joueurs, debut, seed: Math.floor(Math.random() * 1e9) };
    if (jeu === 'chrono') { e.cible = cible || 5 + Math.floor(Math.random() * 16); e.fin = debut + e.cible * 1000 + 8000; }
    if (jeu === 'buzzer') { e.vert = debut + 4000 + Math.floor(Math.random() * 8000); e.fin = e.vert + 4000; }
    if (jeu === 'memo') e.fin = debut + 90000;
    if (jeu === 'cible') e.fin = debut + 60000;
    if (EXT[jeu]) e.fin = debut + EXT[jeu].duree;
    if (p.solo) e.solo = true;
    if (tour) e.tour = tour;
    return e;
  }

  /* Chrono aveugle : le temps obtenu en grand, coloré selon l'écart */
  function resChrono(x) {
    const niv = x.v <= 100 ? 'or' : x.v <= 200 ? 'vert-clair' : x.v <= 500 ? 'vert' : x.v <= 1000 ? 'orange' : 'rouge';
    return `<span class="res-chrono"><b class="temps-${niv}">${secondes(x.temps)} s</b><small>écart ${secondes(x.v)} s</small></span>`;
  }

  function miniResultat(e) {
    const r = S().reponses || {};
    const res = e.joueurs.map(id => ({ id, v: r[id]?.v ?? 2e9, txt: r[id]?.txt || 'Pas de participation', ...(r[id]?.temps != null && { temps: r[id].temps }) })).sort((a, b) => a.v - b.v);
    // Au Compte est bon, seule la justesse départage : les ex aequo rejouent une belle
    const meme = e.jeu === 'moutons' ? (a, b) => Math.floor(a.v / 1e6) === Math.floor(b.v / 1e6) : (a, b) => a.v === b.v;
    const gagnants = res[0] && res[0].v < 1e9 ? res.filter(x => meme(x, res[0])).map(x => x.id) : [];
    const belle = e.jeu === 'moutons' && gagnants.length > 1 && (e.tour || 0) < BELLES;
    // Les éliminés des belles précédentes gardent leur place derrière les finalistes
    const tous = belle ? res : [...res.map(x => ({ ...x, grp: 0 })), ...(e.reste || [])];
    const lots = belle ? {} : distribuer(tous, meme);
    const reste = belle ? [...res.filter(x => !gagnants.includes(x.id)).map(x => ({ ...x, grp: 1 })), ...(e.reste || []).map(x => ({ ...x, grp: x.grp + 1 }))] : null;
    C().maj({ ...e, phase: 'q-mini-res', res: belle ? res : tous, gagnants, ...(belle && { belle: true, reste }), ...(Object.keys(lots).length && { lots }), fin: C().maintenant() + (belle ? BELLE : MINI_RES) });
  }

  /* Jokers gagnés : 1er seul (≤ 5 questions par manche), 2 premiers (≤ 10), sinon 3 premiers.
     Le 1er en reçoit autant qu'il y a de places primées (3 au plus), le suivant un de moins… tirés au hasard. */
  function distribuer(tous, meme) {
    const par = S().prive?.par || 10, places = S().prive?.solo || par > 10 ? 3 : par > 5 ? 2 : 1;
    const lots = {};
    for (const x of tous) {
      if (x.v >= 1e9) continue;
      const rang = 1 + tous.filter(y => (y.grp || 0) < (x.grp || 0) || ((y.grp || 0) === (x.grp || 0) && y.v < x.v && !meme(x, y))).length;
      const n = Math.min(3, places - rang + 1);
      if (n > 0) lots[x.id] = Array.from({ length: n }, () => K.hasard(JOKERS).id);
    }
    return lots;
  }

  function finMini(e) {
    if (e.belle) return C().maj({ ...etatMini({ ...S().prive, joueurs: e.gagnants, solo: e.solo }, e.partie, e.manche, 'moutons', null, (e.tour || 0) + 1), reste: e.reste });
    // Après le classement, la page d'annonce des jokers distribués
    if (e.phase === 'q-mini-res' && e.lots) return C().maj({ ...e, phase: 'q-mini-gratte', fin: C().maintenant() + GRATTE });
    if (e.phase === 'q-mini-gratte') return C().maj({ ...e, phase: 'q-mini-lots', fin: C().maintenant() + LOTS });
    if (e.solo) return C().maj({ phase: 'salon' });
    const extra = {};
    for (const [id, types] of Object.entries(e.lots || {})) {
      const b = { ...(S().bonus?.[id] || {}) };
      for (const t of types) b[t] = (b[t] || 0) + 1;
      extra[`bonus/${id}`] = b;
    }
    C().maj(etatManche(S().prive, e.partie, e.manche), extra);
  }

  /* Ce que joue chaque téléphone, en local */
  let mj = {};
  function envoyer(v, txt, extra = {}) {
    if (mj.fini) return;
    mj.fini = true; mj.txt = txt;
    C().ecrire('reponses/' + C().moi, { v, txt, ...extra });
  }

  /* Ceux qui ne jouent pas (éliminés d'une belle, ou hors partie) voient qui s'affronte */
  function spectateur(e) {
    const noms = e.joueurs.map(C().nom);
    return `<div class="duel">
        <p class="etiquette">${e.tour ? `Belle n° ${e.tour}${e.tour > 1 ? ' · les moutons foncent' : ''}` : 'En piste'}</p>
        <div class="duel-noms">${noms.map((n, k) => `${k ? '<i>VS</i>' : ''}<span style="--k:${k}">${n}</span>`).join('')}</div>
        <p class="attente">${e.tour ? 'Vous êtes éliminé de la belle. Place au spectacle !' : 'Les joueurs s\'affrontent.'}</p>
      </div>`;
  }

  /* Cartes à gratter : une couche dorée qu'on efface du doigt */
  let grattees = { cle: '', faites: new Set() };
  function brancherGrattage(e) {
    const cle = `${e.n}:${e.fin}`;
    if (grattees.cle !== cle) grattees = { cle, faites: new Set() };
    const mes = e.lots?.[C().moi];
    if (!mes) return;
    const fini = () => { if (grattees.faites.size >= mes.length && !S().reponses?.[C().moi]?.gratte) { C().ecrire('reponses/' + C().moi, { gratte: 1 }); } };
    C().scene.querySelectorAll('.grattage canvas').forEach(cv => {
      const k = +cv.dataset.k, carte = cv.parentElement;
      if (grattees.faites.has(k)) { carte.classList.add('grattee'); return; }
      const w = cv.width = carte.clientWidth * 2, h = cv.height = carte.clientHeight * 2;
      const x = cv.getContext('2d');
      const g = x.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#e9b10c'); g.addColorStop(.5, '#fff1a8'); g.addColorStop(1, '#c99700');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(10,26,110,.55)'; x.font = `400 ${w / 7}px "Bowlby One", Impact, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('Grattez', w / 2, h / 2);
      x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; x.lineWidth = w / 5;
      let avant = null, traits = 0;
      const pos = ev => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) * w / r.width, (ev.clientY - r.top) * h / r.height]; };
      const gratte = ev => {
        if (grattees.faites.has(k)) return;
        const p = pos(ev);
        x.beginPath(); x.moveTo(...(avant || p)); x.lineTo(...p); x.stroke(); avant = p;
        if (++traits % 6) return;
        K.son(300 + Math.random() * 200, 0.02, 'square', 0.03);
        const px = x.getImageData(0, 0, w, h).data; let vide = 0;
        for (let i = 3; i < px.length; i += 64) if (!px[i]) vide++;
        if (vide / (px.length / 64) > 0.5) { grattees.faites.add(k); carte.classList.add('grattee'); fanfare([[659, 0], [988, 120, .3]]); fini(); }
      };
      cv.addEventListener('pointerdown', ev => { avant = null; cv.setPointerCapture(ev.pointerId); gratte(ev); });
      cv.addEventListener('pointermove', ev => { if (ev.buttons || ev.pointerType === 'touch') gratte(ev); });
      cv.addEventListener('pointerup', () => { avant = null; });
    });
    fini();
  }

  // Suspense : le classement se dévoile du dernier au premier
  const revele = n => +(0.4 + n * 0.9 + 0.6 + (n > 2 ? 0.9 : 0) + (n > 1 ? 1.4 : 0)).toFixed(1);
  const pauseRang = (i, n) => (i <= 1 && n > 2 ? 0.9 : 0) + (i === 0 && n > 1 ? 1.4 : 0);
  const rang = (i, n) => `style="--r:${n - 1 - i};--top:${pauseRang(i, n)}s"`;
  const roulement = n => {
    for (let k = 0; k < n; k++) {
      const i = n - 1 - k, top = i === 0;
      // Roulement de tambour avant le 2e et le 1er
      if (pauseRang(i, n)) for (let r = 0; r < 8; r++) setTimeout(() => K.bruit(0.05, 0.12, 180, 1), (400 + k * 900 + pauseRang(i, n) * 1000) - 700 + r * 80);
      setTimeout(() => top ? fanfare([[523, 0], [659, 120], [784, 240], [1047, 380, .4]]) : K.son(330 + k * 40, 0.12, 'triangle', 0.2), 400 + k * 900 + pauseRang(i, n) * 1000);
    }
  };
  function vueSignalees() {
    const sig = Object.entries(signalements).sort((a, b) => Object.keys(b[1].par || {}).length - Object.keys(a[1].par || {}).length);
    const ret = Object.entries(retirees);
    const carte = ([k, x], retiree) => `<div class="signal">
        <p class="signal-meta">${K.esc(x.c || '')}${x.d ? ` · ${['', 'Facile', 'Moyenne', 'Difficile'][x.d]}` : ''}${retiree ? '' : ` · <b>${Object.keys(x.par || {}).length} signalement${Object.keys(x.par || {}).length > 1 ? 's' : ''}</b>`}</p>
        ${retiree ? '' : `<p class="signal-types">${x.types?.voix ? '<span class="type-voix">🔊 Voix</span>' : ''}${x.types?.question || !x.types ? '<span class="type-question">❓ Question</span>' : ''}</p>`}
        <p class="signal-q">${K.esc(x.q)}</p>
        ${x.types?.voix && !retiree ? `<div class="duo"><button type="button" class="gros clair" data-a="qecouter" data-f="q/${k}">▶ Question</button><button type="button" class="gros clair" data-a="qecouter" data-f="r/${k}">▶ Réponse</button></div>` : ''}
        ${x.choix ? `<ul class="signal-rep">${x.choix.map(t => `<li class="${t === x.bonne ? 'bonne' : ''}">${t === x.bonne ? '✓ ' : ''}${K.esc(t)}</li>`).join('')}</ul>` : ''}
        ${retiree ? `<div class="duo"><button type="button" class="gros clair" data-a="qrestaurer" data-k="${k}">Remettre en service</button></div>`
          : `<p class="signal-par">Par ${Object.values(x.par || {}).map(K.esc).join(', ')}</p>
        <div class="duo"><button type="button" class="gros clair" data-a="qgarder" data-k="${k}">${x.types?.voix && !x.types?.question ? 'Réglé' : 'Remettre en service'}</button><button type="button" class="gros" data-a="qretirer" data-k="${k}">Supprimer</button></div>`}
      </div>`;
    return `<p class="etiquette">Questions signalées (${sig.length})</p>
      ${sig.length ? sig.map(x => carte(x, false)).join('') : '<p class="attente">Aucune question signalée. Le public est conquis.</p>'}
      ${ret.length ? `<p class="etiquette">Retirées de la banque (${ret.length})</p>${ret.map(x => carte(x, true)).join('')}` : ''}`;
  }

  const deltasVols = e => {
    const d = {};
    for (const v of e.vols || []) if (v.pts) { d[v.pid] = (d[v.pid] || 0) + v.pts; d[v.cible] = (d[v.cible] || 0) - v.pts; }
    return d;
  };

  /* L'annonce, à tous, des jokers gagnés : cartes regroupées, pastille si plusieurs */
  function lots(e) {
    const l = Object.entries(e.lots || {});
    const rangs = l.map(([id, t]) => [id, t, e.res.findIndex(x => x.id === id)]).sort((a, b) => b[1].length - a[1].length || a[2] - b[2]);
    return `<div class="lots">${rangs.map(([id, types], k) => {
      const compte = {};
      for (const t of types) compte[t] = (compte[t] || 0) + 1;
      return `<div class="lot" style="--k:${k}"><span class="lot-nom">${C().nom(id)} <small>+${types.length} joker${types.length > 1 ? 's' : ''}</small></span>
        <div class="lot-cartes">${Object.entries(compte).map(([t, n], c) => `<b class="lot-carte" style="--c:${c}">${JOKERS.find(x => x.id === t).nom}${pastille(n)}</b>`).join('')}</div></div>`;
    }).join('')}</div>`;
  }

  function vueMini(e) {
    const def = MINIS[e.jeu];
    const joue = e.joueurs.includes(C().moi);
    let jeu = '';
    if (e.jeu === 'buzzer') jeu = '<div class="buzzer" id="mini-zone"><div class="bz-lampe"></div><span id="mini-txt"></span><div class="bz-socle"><div class="bz-bouton"></div></div></div>';
    if (e.jeu === 'chrono') jeu = `<div class="chrono-aveugle" id="mini-zone"><b id="mini-txt">0,00</b><span>Objectif : ${e.cible} s</span><i id="mini-sous">Touchez pour arrêter</i></div>`;
    if (e.jeu === 'memo') jeu = `<div class="memo" id="mini-zone">${COULEURS.map((c, k) => `<button type="button" class="pad" data-pad="${k}" style="--c:${c}" aria-label="Couleur ${k + 1}"></button>`).join('')}</div><p class="etiquette" id="mini-txt"></p>`;
    if (EXT[e.jeu]) jeu = EXT[e.jeu].zone;
    if (e.jeu === 'cible') jeu = '<div class="cibles" id="mini-zone"><button type="button" class="la-cible" id="mini-cible" aria-label="Cible"></button><span id="mini-txt"></span></div>';
    return `
      <p class="nom-manche tv-titre mini-titre">${def.nom}</p>
      <div class="mini-scene">
        <div class="mini-decompte" id="mini-dec"></div>
        ${joue ? jeu : spectateur(e)}
      </div>
      <p class="attente" id="mini-info"></p>`;
  }

  function brancherMini(e) {
    if (mj.n !== e.n || mj.seed !== e.seed) {
      const rnd = hasard(e.seed);
      mj = { n: e.n, seed: e.seed, fini: !!S().reponses?.[C().moi], k: 1, idx: 0, mode: 'voir', t0: e.debut + 500, compte: 0,
        seqs: Array.from({ length: 30 }, (_, k) => Array.from({ length: k + 1 }, () => Math.floor(rnd() * 4))), pos: Array.from({ length: 20 }, () => [10 + rnd() * 80, 10 + rnd() * 72]) };
      EXT[e.jeu]?.init(mj, hasard(e.seed + 1), e);
    }
    mj.rendu = null; if (mj.vu) mj.vu = null;
    const zone = document.getElementById('mini-zone');
    const joue = e.joueurs.includes(C().moi);
    if (zone && joue) zone.closest('.mini-scene').addEventListener('pointerdown', ev => toucher(e, ev), { passive: true });
    let dernierPad = -1;
    C().minuteur(() => {
      const t = C().maintenant();
      const dec = document.getElementById('mini-dec');
      const scene = document.querySelector('.mini-scene');
      const avant = t < e.debut;
      scene?.classList.toggle('attend', avant && joue);
      if (dec) dec.textContent = avant && joue ? Math.ceil((e.debut - t) / 1000) : '';
      const info = document.getElementById('mini-info');
      if (info && joue) {
        // Rien sur les autres joueurs : la surprise est au classement
        info.textContent = mj.fini && !['moutons', 'cible'].includes(e.jeu) ? 'Verdict au classement…' : '';
      }
      if (!avant && joue) dessiner(e, t, p => { if (p !== dernierPad) { dernierPad = p; if (p >= 0) K.son([392, 523, 659, 784][p], 0.18, 'triangle', 0.15); } });
      if (t > e.fin && joue && !mj.fini) {
        if (e.jeu === 'buzzer') envoyer(2e9, 'Pas de buzz');
        if (e.jeu === 'chrono') envoyer(2e9, 'Chrono jamais arrêté');
        if (e.jeu === 'memo') envoyer((100 - (mj.k - 1)) * 1e6 + 90000, `${mj.k - 1} couleur${mj.k > 2 ? 's' : ''} retenue${mj.k > 2 ? 's' : ''}`);
        if (EXT[e.jeu]) EXT[e.jeu].tard(e);
        if (e.jeu === 'cible') envoyer((20 - mj.compte) * 1e6 + 60000, `${mj.compte} cible${mj.compte > 1 ? 's' : ''} sur 20`);
      }
      if (t > e.fin + 1500) { C().arret(); avancer(e); }
    }, 40);
    // Animations continues, au rythme de l'écran
    cancelAnimationFrame(mj.raf);
    if (EXT[e.jeu]?.anim && joue) {
      const boucle = () => { if (!document.getElementById('mini-zone') || S().etat.n !== e.n) return; const t = C().maintenant(); if (t >= e.debut) EXT[e.jeu].anim(e, t); mj.raf = requestAnimationFrame(boucle); };
      mj.raf = requestAnimationFrame(boucle);
    }
  }

  function dessiner(e, t, padSon) {
    const txt = document.getElementById('mini-txt'), zone = document.getElementById('mini-zone');
    if (!zone) return;
    if (EXT[e.jeu]) return EXT[e.jeu].dessiner(e, t, zone, txt);
    if (e.jeu === 'buzzer') {
      const vert = t >= e.vert;
      zone.classList.toggle('vert', vert && !mj.fini);
      zone.classList.toggle('fini', mj.fini);
      if (vert && !mj.bip) { mj.bip = true; K.son(1200, 0.15); }
      txt.textContent = mj.fini ? (mj.txt === 'Faux départ' ? 'Faux départ !' : 'Buzzé !') : vert ? 'BUZZEZ !' : 'Attendez…';
    }
    if (e.jeu === 'chrono') {
      const ecoule = (mj.stop ?? t) - e.debut;
      txt.textContent = !mj.fini && ecoule < 3000 ? secondes(ecoule) : '? ? ?';
      zone.classList.toggle('fini', mj.fini);
      const sous = document.getElementById('mini-sous');
      if (sous) sous.textContent = mj.fini ? 'Arrêté !' : 'Touchez pour arrêter';
    }
    if (e.jeu === 'memo') {
      let allume = -1;
      if (!mj.fini && mj.mode === 'voir') {
        const dt = t - mj.t0;
        if (dt >= 0) {
          const pas = Math.floor(dt / 450);
          if (pas >= mj.k) { mj.mode = 'jouer'; mj.idx = 0; }
          else if (dt % 450 < 300) allume = mj.seqs[mj.k - 1][pas];
        }
      }
      if (mj.flash && t < mj.flash.fin) allume = mj.flash.pad;
      zone.querySelectorAll('.pad').forEach((b, k) => b.classList.toggle('allume', k === allume));
      zone.classList.toggle('a-vous', mj.mode === 'jouer' && !mj.fini);
      padSon(mj.mode === 'voir' ? allume : -1);
      txt.textContent = mj.fini ? 'Terminé !' : mj.mode === 'voir' ? `Regardez… (${mj.k} couleur${mj.k > 1 ? 's' : ''})` : `À vous : ${mj.idx}/${mj.k}`;
    }
    if (e.jeu === 'cible') {
      const c = document.getElementById('mini-cible');
      if (mj.fini) { c.hidden = true; txt.textContent = 'Terminé ! Verdict au classement…'; return; }
      const [x, y] = mj.pos[mj.compte];
      c.style.left = x + '%'; c.style.top = y + '%';
      txt.textContent = `${mj.compte}/20`; // pas de chrono affiché : la surprise est au classement
    }
  }

  function toucher(e, ev) {
    const t = C().maintenant();
    if (mj.fini || t < e.debut || S().etat.n !== e.n) return;
    if (EXT[e.jeu]) return EXT[e.jeu].toucher(e, t, ev);
    if (e.jeu === 'buzzer') {
      // Le dôme s'enfonce et le buzzer retentit
      const z = document.getElementById('mini-zone');
      z?.classList.add('appuye'); setTimeout(() => z?.classList.remove('appuye'), 180);
      buzz(t >= e.vert);
      if (t < e.vert) { K.son(140, 0.4, 'sawtooth'); return envoyer(1e9, 'Faux départ'); }
      return envoyer(t - e.vert, `${Math.round(t - e.vert)} ms`);
    }
    if (e.jeu === 'chrono') {
      mj.stop = t;
      const ecart = Math.abs(t - e.debut - e.cible * 1000);
      return envoyer(ecart, `${secondes(t - e.debut)} s (écart ${secondes(ecart)} s)`, { temps: Math.round(t - e.debut) });
    }
    if (e.jeu === 'memo') {
      const b = ev.target.closest('.pad');
      if (!b || mj.mode !== 'jouer') return;
      const pad = +b.dataset.pad;
      mj.flash = { pad, fin: t + 180 };
      K.son([392, 523, 659, 784][pad], 0.18, 'triangle', 0.15);
      if (mj.seqs[mj.k - 1][mj.idx] !== pad) { K.son(140, 0.4, 'sawtooth'); return envoyer((100 - (mj.k - 1)) * 1e6 + (t - e.debut), `${mj.k - 1} couleur${mj.k > 2 ? 's' : ''} retenue${mj.k > 2 ? 's' : ''}`); }
      mj.idx++;
      if (mj.idx >= mj.k) { mj.k++; mj.mode = 'voir'; mj.t0 = t + 400; }
    }
    if (e.jeu === 'cible') {
      if (!ev.target.closest('.la-cible')) return;
      mj.compte++;
      K.son(880 + mj.compte * 20, 0.06);
      if (mj.compte >= 20) envoyer(t - e.debut, `20 cibles en ${secondes(t - e.debut)} s`);
    }
  }

  /* Pour les bots de la salle TEST */
  Ludik.quizMiniBot = e => {
    const r = (a, b) => a + Math.random() * (b - a);
    if (e.jeu === 'buzzer') { const ms = r(220, 650); return { delai: e.vert - e.debut + ms, v: ms, txt: `${Math.round(ms)} ms` }; }
    if (e.jeu === 'chrono') { const ec = r(-2500, 2500); return { delai: e.cible * 1000 + ec, v: Math.abs(ec), temps: Math.round(e.cible * 1000 + ec), txt: `${secondes(e.cible * 1000 + ec)} s (écart ${secondes(Math.abs(ec))} s)` }; }
    if (EXT[e.jeu]) return EXT[e.jeu].bot(r, e);
    if (e.jeu === 'memo') { const k = Math.floor(r(3, 9)); return { delai: r(15000, 40000), v: (100 - k) * 1e6 + 30000, txt: `${k} couleurs retenues` }; }
    const s = r(14000, 30000); return { delai: s, v: s, txt: `20 cibles en ${secondes(s)} s` };
  };

  /* ---------- Correction (hôte) ---------- */
  function corriger() {
    const s = S(), e = s.etat;
    if (e.phase !== 'q-question' || !C().premiere('corr' + e.n)) return;
    const m = MANCHES[e.manche - 1];
    const bonne = s.prive.qs[e.g].bonne;
    const rep = s.reponses || {};
    const act = actifs(e);
    const scores = { ...(s.scores || {}) };
    const gains = {}, notes = {}, choisis = {}, compte = [0, 0, 0, 0];
    const justes = [];

    for (const id of e.joueurs) {
      scores[id] = scores[id] || 0;
      gains[id] = 0; notes[id] = [];
      const r = rep[id];
      const b = act.find(j => j.type === 'block' && j.cible === id);
      if (b && (!r || b.t < r.t)) { notes[id].push(`Bloqué par ${C().nomBrut(b.pid)}`); continue; }
      if (!r) continue;
      choisis[id] = r.k;
      compte[r.k]++;
      if (r.k === bonne) justes.push({ id, t: r.t });
      else if (m.malus) {
        // Le ×2 est une arme à double tranchant : il double aussi le malus
        const x2 = act.find(j => j.pid === id && j.type === 'x2'), mal = m.malus * (x2 ? 2 : 1);
        gains[id] = -mal; notes[id].push(`Malus −${mal}${x2 ? ' (×2)' : ''}`);
      }
    }

    justes.sort((a, b) => a.t - b.t);
    justes.forEach(({ id }, rang) => {
      if (m.seul && rang > 0) { notes[id].push('Juste, mais pas le premier'); return; }
      let g = m.seul ? 1000 : ptsRang(rang);
      notes[id].push(m.seul ? 'Le plus rapide' : `${rang + 1}${rang ? 'e' : 'er'} plus rapide`);
      if (act.find(j => j.pid === id && j.type === 'x2')) { g *= 2; notes[id].push('×2'); }
      gains[id] = g;
    });

    // Les vols ne sont révélés qu'après la correction
    const voles = new Set(), vols = [];
    act.filter(j => j.type === 'vol').sort((a, b) => a.t - b.t).forEach(v => {
      const pts = gains[v.cible] > 0 && !voles.has(v.cible) ? gains[v.cible] : 0;
      if (pts) voles.add(v.cible);
      vols.push({ pid: v.pid, cible: v.cible, pts });
    });

    for (const id of e.joueurs) scores[id] += gains[id];
    C().maj({ ...e, phase: 'q-correction', bonne, compte, gains, notes, choisis, vols, fin: C().maintenant() + CORRECTION }, { scores });
  }

  /* ---------- Le jeu ---------- */
  Ludik.jeuEnLigne('quiz', {
    nom: 'Quiz', min: 2,
    reinit() { mj = {}; cible = null; derniereQ = -1; dernierSon = -1; },

    reglages() {
      const modeTest = S()?.test ? `<p class="etiquette">Salle TEST : mode</p>
        <div class="pions">${Object.entries(MODES_TEST).map(([k, v]) => `<button type="button" class="pion ${reg.mode === k ? 'choisi' : ''}" data-a="qmode" data-m="${k}">${v}</button>`).join('')}</div>` : '';
      ecouter();
      if (S()?.test && reg.mode === 'signal') return modeTest + vueSignalees();
      if (S()?.test && reg.mode === 'mini') return modeTest + `<p class="etiquette">Quel mini-jeu ?</p>
        <div class="pions">${Object.entries(MINIS).map(([k, v]) => `<button type="button" class="pion ${reg.choixMini === k ? 'choisi' : ''}" data-a="qchoixmini" data-m="${k}">${v.nom}</button>`).join('')}</div>`;
      reg.temps = Math.min(TEMPS.length - 1, Math.max(0, reg.temps));
      const cats = CATS();
      const total = reg.par * 3 * reg.parties;
      const minutes = Math.round(total * (TEMPS[reg.temps] + 25) / 60);
      const ligne = (k, label, val) => `<div class="reglage"><span>${label}</span><div class="pas"><button type="button" data-a="qreg" data-k="${k}" data-d="-1" aria-label="Moins">−</button><output>${val}</output><button type="button" data-a="qreg" data-k="${k}" data-d="1" aria-label="Plus">+</button></div></div>`;
      return modeTest + ligne('parties', 'Parties', reg.parties)
        + ligne('par', 'Questions par manche', reg.par)
        + ligne('temps', 'Temps par question', TEMPS[reg.temps] + ' s')
        + `<div class="reglage"><span>Thème</span><button type="button" class="bascule" data-a="qcat">${K.esc(cats[reg.cat % cats.length])}</button></div>`
        + `<div class="reglage"><span>Difficulté</span><button type="button" class="bascule" data-a="qniv">${NIVEAUX[reg.niv]}</button></div>`
        + `<div class="reglage"><span>Mini-jeux entre les manches</span><button type="button" class="bascule" data-a="qmini" aria-pressed="${reg.mini}">${reg.mini ? 'Oui' : 'Non'}</button></div>`
        + `<div class="reglage"><span>Voix du présentateur</span><button type="button" class="bascule" data-a="qvoix">${VOIX_REG[reg.voix]}</button></div>`
        + `<div class="reglage"><span>Musique</span><button type="button" class="bascule" data-a="qmusique">${VOIX_REG[reg.musique]}</button></div>`
        + `<p class="aide">3 manches par partie, soit ${total} questions, environ ${minutes} minutes${reg.parties > 1 ? ', pause comprise entre les parties' : ''}.</p>`;
    },

    lancer(liste) {
      if (S().test && reg.mode === 'signal') return Ludik.toast('Choisissez un mode de jeu pour lancer.');
      if (S().test && reg.mode === 'mini') {
        const prive = { joueurs: liste, parties: 1, par: reg.par, qs: [], solo: true, minis: [reg.choixMini] };
        return C().maj(annonceMini(etatRoue(prive, 1, 2, reg.choixMini)), { scores: null, cumul: null, jokers: null, bonus: null, prive });
      }
      const cats = CATS();
      const cat = cats[reg.cat % cats.length];
      const niv = NIVEAUX[reg.niv];
      const d = { Facile: 1, Moyenne: 2, Difficile: 3 }[niv];
      const pool = K.melanger(Ludik.QUIZ.filter(q => (cat === 'Toutes' || q.c === cat) && (!d || q.d === d) && !retirees[cleQ(q.q)]));
      let par = reg.par;
      if (pool.length < par * 3 * reg.parties) {
        par = Math.floor(pool.length / (3 * reg.parties));
        if (par < 1) return Ludik.toast('Pas assez de questions dans ce thème.');
        Ludik.toast(`${par} questions par manche : le thème n'en a pas davantage.`);
      }
      let choisies = pool.slice(0, par * 3 * reg.parties);
      if (niv === 'Progressive') {
        // Dans chaque partie : les plus faciles en manche 1, les plus dures en manche 3
        const parPartie = par * 3;
        choisies = Array.from({ length: reg.parties }, (_, i) => choisies.slice(i * parPartie, (i + 1) * parPartie).sort((a, b) => a.d - b.d)).flat();
      }
      // Salle TEST : toujours la même question factice, pour ne rien dévoiler de la vraie banque
      if (S().test && reg.mode === 'test') choisies = choisies.map((_, k) => ({ c: 'Test', d: [1, 2, 3][k % 3], q: `Question test n° ${k + 1} : choisissez « Bonne réponse ».`, r: ['Bonne réponse', 'Mauvaise réponse', 'Autre erreur', 'Toujours faux'] }));
      const qs = choisies.map(q => {
        const ordre = K.melanger([0, 1, 2, 3]);
        return { q: q.q, c: q.c, d: q.d, choix: ordre.map(i => q.r[i]), bonne: ordre.indexOf(0) };
      });
      const prive = { qs, temps: TEMPS[reg.temps], joueurs: liste, par, parties: reg.parties, voix: reg.voix, musique: reg.musique, minis: reg.mini ? K.melanger(Object.keys(MINIS)) : null };
      C().maj({ phase: 'q-intro', parties: prive.parties, joueurs: prive.joueurs, fin: C().maintenant() + INTRO + 300, debutIntro: C().maintenant() + 300, voix: reg.voix, musique: reg.musique }, { scores: null, cumul: null, jokers: null, bonus: null, prive });
    },

    /* L'hôte : tout le monde a répondu, ou bonne réponse en manche 2 */
    reagir(e) {
      if (!e.phase?.startsWith('q-')) return false;
      if (e.phase === 'q-mini-intro') {
        const r = S().reponses || {};
        const presents = e.joueurs.filter(present);
        if (presents.length && presents.every(id => r[id]?.ok)) setTimeout(() => avancer(e), 600);
      }
      if (e.phase === 'q-entracte') {
        const r = S().reponses || {};
        const presents = e.joueurs.filter(present);
        if (presents.length && presents.every(id => r[id]?.passe)) setTimeout(() => avancer(e), 800);
      }
      if (e.phase === 'q-mini-gratte') {
        const r = S().reponses || {};
        const attendus = Object.keys(e.lots || {}).filter(present);
        if (attendus.every(id => r[id]?.gratte)) setTimeout(() => avancer(e), 1500);
      }
      if (e.phase === 'q-mini') {
        const r = S().reponses || {};
        const presents = e.joueurs.filter(present);
        if (presents.length && presents.every(id => r[id])) setTimeout(() => avancer(e), 1500);
      }
      // q-jokers : le chrono va toujours jusqu'au bout, même si tout le monde a choisi
      // q-question : idem, on attend la fin du chrono même si tout le monde a répondu
      return true;
    },

    vue(e) {
      if (!e.phase?.startsWith('q-')) return null;
      const s = S(), moi = C().moi, hote = C().hote(), nom = C().nom;
      const m = MANCHES[(e.manche || 1) - 1];
      const attente = txt => `<p class="attente">${txt}</p>`;
      const joueurs = e.joueurs.filter(present);
      const cl = C().classement(e.joueurs);
      const niveau = ['', 'Facile', 'Moyenne', 'Difficile'][e.d] || '';
      // Pastille de difficulté : couleur + jauge de 3 crans
      const diff = e.d ? `<span class="diff niv${e.d}"><i></i><i></i><i></i>${niveau}</span>` : '';
      const compteur = `<div class="compte-rebours"><b id="qsec"></b><div class="jauge"><i id="jauge"></i></div></div>`;

      if (e.phase === 'q-manche') {
        return `
          <p class="etiquette">Partie ${e.partie}/${e.parties} · Manche ${e.manche}/3</p>
          <p class="nom-manche tv-titre">${m.nom}</p>
          <p class="regle">${m.regle}</p>
          ${e.manche === 1 ? `<p class="etiquette">Vos jokers : un de chaque par partie, d'autres à gagner aux mini-jeux</p>
            <ul class="jokers-aide">${JOKERS.map(j => `<li><b>${j.nom}</b><span>${j.aide}</span></li>`).join('')}</ul>` : ''}
          ${s.scores ? C().classementHtml(cl, 5) : ''}
          ${hote ? '<button class="gros large" data-a="qgo" type="button">C\'est parti</button>' : attente(`${nom(s.hote)} lance la manche.`)}`;
      }

      if (e.phase === 'q-mini') return vueMini(e);

      if (e.phase === 'q-intro') {
        // Chaque plan est une animation CSS calée sur l'horloge commune : tout le monde voit la même image
        const ecoule = C().maintenant() - e.debutIntro;
        let t0 = 0;
        const plan = (k, html) => { const d = PLANS[k], debut = t0; t0 += d; return `<section class="iv-plan" style="--d:${d}ms;animation-delay:${debut - ecoule}ms;--t0:${debut - ecoule}ms">${html}</section>`; };
        const delai = ms => `style="animation-delay:calc(var(--t0) + ${ms}ms)"`;
        const themes = CATS().slice(1);
        const ids = Object.keys(MINIS);
        return `
          <div class="iv">
            <div class="eclats"></div>
            ${plan(0, `<p class="iv-sur" ${delai(400)}>Mesdames et messieurs…</p><h2 class="iv-logo" ${delai(1600)}>Le Quiz<span>Ludik</span></h2>`)}
            ${plan(1, `<p class="iv-titre" ${delai(100)}>3 manches</p>
              <div class="iv-manches">${MANCHES.map((m, k) => `<div class="iv-manche" ${delai(T_MANCHES[k])}><b>${k + 1}</b><strong>${m.nom}</strong><small>${['Les plus rapides marquent', 'Un seul gagnant par question', 'Rapide… et gare au malus'][k]}</small></div>`).join('')}</div>`)}
            ${plan(2, `<p class="iv-titre" ${delai(100)}>${themes.length} thèmes</p>
              <div class="iv-themes">${themes.map((c, k) => `<span ${delai(600 + k * 170)}>${K.esc(c)}</span>`).join('')}</div>`)}
            ${plan(3, `<p class="iv-titre" ${delai(100)}>4 jokers</p>
              <div class="iv-jokers">${JOKERS.map((j, k) => `<div class="iv-joker" ${delai(T_JOKERS[k])}><b>${j.nom}</b><small>${j.aide.split(/[.…]/)[0]}</small></div>`).join('')}</div>`)}
            ${plan(4, `<p class="iv-titre" ${delai(100)}>Et entre les manches…</p>
              <div class="iv-minis">${ids.map((id, k) => `<span ${delai(600 + k * 350)}>${Ludik.MINI_ILLUS?.[id] || ''}</span>`).join('')}</div>
              <p class="iv-sous" ${delai(3800)}>${ids.length} mini-jeux pour regagner des jokers</p>`)}
            ${plan(5, `<h2 class="iv-fin" ${delai(100)}>Que le meilleur gagne !</h2>`)}
          </div>
          ${hote ? '<button class="lien-btn iv-passer" data-a="qpasser" type="button">Passer l\'intro</button>' : ''}`;
      }

      if (e.phase === 'q-mini-annonce') {
        const lettres = [...'MINI-JEU'].map((l, k) => `<span style="--k:${k}">${l}</span>`).join('');
        const cartes = ['🃏', '★', '🃏', '★', '🃏'].map((x, k) => `<i style="--k:${k}">${x}</i>`).join('');
        const confettis = Array.from({ length: 26 }, (_, k) => `<b style="--x:${(k * 37) % 100};--d:${(k * 0.13) % 1.6}s;--c:${COULEURS[k % 4]};--r:${(k * 47) % 360}deg"></b>`).join('');
        return `
          <div class="mini-annonce">
            <div class="eclats"></div>
            <div class="confettis">${confettis}</div>
            <p class="etiquette">${e.solo ? 'Entraînement' : `Avant la manche ${e.manche}`}</p>
            <h2 class="mini-mot">${lettres}<em>!</em></h2>
            <div class="cartes">${cartes}</div>
            <p class="alerte-gen mini-enjeu"><span>${e.solo ? 'Pour la gloire' : 'Un joker à regagner'}</span></p>
          </div>`;
      }

      if (e.phase === 'q-roue') {
        const { svg, tour } = roue(e.jeu);
        const ecoule = Math.max(0, C().maintenant() - e.debutRoue);
        const fini = ecoule >= ROUE;
        return `
          <p class="etiquette">${e.solo ? 'Mini-jeu · entraînement' : `Avant la manche ${e.manche} · un joker à gagner`}</p>
          <p class="nom-manche tv-titre">La roulette</p>
          <div class="roue ${fini ? 'arrive' : ''}" id="roue">
            <i class="roue-fleche"></i>
            <div class="roue-disque" style="--r:${tour}deg;animation-delay:${e.debutRoue - C().maintenant()}ms">${svg}</div>
            <b class="roue-moyeu"></b>
          </div>
          <p class="roue-resultat" id="roue-res">${MINIS[e.jeu].nom}</p>`;
      }

      if (e.phase === 'q-mini-intro') {
        const r = s.reponses || {};
        const joue = e.joueurs.includes(moi);
        const prets = joueurs.filter(id => r[id]?.ok);
        return `
          <p class="etiquette">${e.solo ? 'Mini-jeu · entraînement' : 'Mini-jeu · un joker à récupérer'}</p>
          <div class="illu-regle">${Ludik.MINI_ILLUS?.[e.jeu] || ''}</div>
          <p class="nom-manche tv-titre">${MINIS[e.jeu].nom}</p>
          <p class="regle">${MINIS[e.jeu].regle(e)}</p>
          ${joue ? (r[moi]?.ok ? '<p class="badge-joker">Prêt ! On attend les autres…</p>' : '<button class="gros large ok-mini" data-a="qok" type="button">OK, c\'est parti</button>') : ''}
          <div class="pions prets">${joueurs.map(id => `<span class="pion ${r[id]?.ok ? 'pret' : ''}">${nom(id)}</span>`).join('')}</div>
          ${attente(`${prets.length}/${joueurs.length} prêts`)}`;
      }

      if (e.phase === 'q-mini-res') {
        const noms = (e.gagnants || []).map(nom);
        if (e.belle) return `
          <p class="etiquette">${MINIS[e.jeu].nom}${e.tour ? ` · belle n° ${e.tour}` : ''}</p>
          <div class="bon-compte"><small>Le bon compte</small><b>${moutonsN(e)}</b><span>moutons</span></div>
          <p class="nom-manche tv-titre">Égalité !</p>
          <p class="belle-annonce">${noms.slice(0, -1).join(', ')} et ${noms.at(-1)} rejouent.<br><b>Les moutons accélèrent !</b></p>
          <ol class="classement">${e.res.map(x => `<li class="${x.id === moi ? 'moi' : ''}"><span>${nom(x.id)}</span><b>${K.esc(x.txt)}</b></li>`).join('')}</ol>
          `;
        return `
          <p class="etiquette">${MINIS[e.jeu].nom}</p>
          ${e.tour ? `<p class="etiquette">Après ${e.tour > 1 ? `${e.tour} belles` : 'une belle'}</p>` : ''}
          ${e.jeu === 'moutons' ? `<div class="bon-compte"><small>Le bon compte</small><b>${moutonsN(e)}</b><span>moutons</span></div>` : ''}
          <p class="nom-manche tv-titre titre-suspense" style="--fin:${revele(e.res.length)}s">${noms.length ? (noms.length > 1 ? 'Ex aequo !' : `Bravo ${noms[0]} !`) : 'Personne ne gagne'}</p>
          <ol class="classement suspense">${e.res.map((x, i) => `<li class="${x.id === moi ? 'moi' : ''}" ${rang(i, e.res.length)}><span>${nom(x.id)}</span>${x.temps != null ? resChrono(x) : `<b>${K.esc(x.txt)}</b>`}</li>`).join('')}</ol>
          `;
      }

      if (e.phase === 'q-mini-gratte') {
        const mes = e.lots?.[moi];
        const autres = Object.keys(e.lots || {}).filter(id => id !== moi).map(nom);
        if (!mes) return `
          <p class="etiquette">${MINIS[e.jeu].nom}</p>
          <p class="nom-manche tv-titre">Cartes à gratter</p>
          <div class="duel"><div class="duel-noms">${autres.map((n, k) => `<span style="--k:${k}">${n}</span>`).join('')}</div>
          <p class="attente">${autres.length > 1 ? 'grattent leurs cartes' : 'gratte ses cartes'}… Suspense.</p></div>
          `;
        return `
          <p class="etiquette">${MINIS[e.jeu].nom}</p>
          <p class="nom-manche tv-titre">${mes.length > 1 ? `${mes.length} cartes` : 'Une carte'} à gratter !</p>
          <p class="attente">Grattez du doigt pour découvrir ${mes.length > 1 ? 'vos jokers' : 'votre joker'}.</p>
          <div class="grattages">${mes.map((t, k) => `<div class="grattage" style="--k:${k}"><b>${JOKERS.find(x => x.id === t).nom}</b><small>${JOKERS.find(x => x.id === t).aide}</small><canvas data-k="${k}"></canvas></div>`).join('')}</div>
          `;
      }

      if (e.phase === 'q-mini-lots') return `
          <p class="etiquette">${MINIS[e.jeu].nom}</p>
          <p class="nom-manche tv-titre">Distribution de jokers</p>
          ${lots(e)}
          `;

      if (e.phase === 'q-annonce') {
        const titre = e.i === 0 ? 'Première question' : e.i + 1 === e.par ? 'Dernière question' : 'Question suivante';
        return `
          <div class="annonce">
            <p class="etiquette">Manche ${e.manche} · ${m.nom}</p>
            <p class="annonce-titre">${titre}</p>
            <p class="annonce-num"><span>${e.i + 1}</span><small>/${e.par}</small></p>
            <p class="annonce-theme"><small>Thème</small>${K.esc(e.c)}</p>
            ${diff}
          </div>
          ${compteur}`;
      }

      if (e.phase === 'q-jokers') {
        const r = s.reponses || {};
        const joue = e.joueurs.includes(moi);
        const monJ = actifs(e).find(j => j.pid === moi);
        const prets = joueurs.filter(id => r[id]).length;
        let corps;
        if (!joue) corps = attente('Les joueurs choisissent leurs jokers.');
        else if (monJ) {
          const j = JOKERS.find(x => x.id === monJ.type);
          corps = `<div class="joker-joue"><b>${j.nom}</b><span>${monJ.cible ? `sur ${nom(monJ.cible)}` : j.aide}</span></div>${attente('Joker enregistré. Silence, on tourne…')}`;
        } else if (cible) {
          const cibles = joueurs.filter(id => id !== moi);
          corps = `<div class="choix-cible"><p class="etiquette">${cible === 'block' ? 'Qui bloquer ?' : 'Qui voler ?'}</p>
            <div class="pions">${cibles.map(id => `<button type="button" class="pion" data-a="qcible" data-id="${id}">${nom(id)}</button>`).join('') || '<p>Personne à viser.</p>'}</div>
            <button type="button" class="lien-btn" data-a="qannule">Annuler</button></div>`;
        } else if (r[moi]) {
          corps = attente('Pas de joker pour cette question.');
        } else {
          corps = `<div class="jokers grands">${JOKERS.map(j => { const n = dispo(moi, j.id); return `<button type="button" class="joker ${n > 0 ? '' : 'use'}" data-a="qjoker" data-j="${j.id}" ${n > 0 ? '' : 'disabled'}><b>${j.nom}</b><small>${n > 0 ? j.aide : 'Déjà joué'}</small>${pastille(n)}</button>`; }).join('')}</div>
            <button class="gros clair large" data-a="qpret" type="button">Pas de joker</button>`;
        }
        return `
          <p class="etiquette">Question ${e.i + 1}/${e.par} · ${K.esc(e.c)}</p>
          <p class="nom-manche tv-titre">Jokers</p>
          ${compteur}
          ${corps}
          <div class="pions prets petits">${joueurs.map(id => `<span class="pion ${r[id] ? 'pret' : ''}">${nom(id)}</span>`).join('')}</div>
          ${attente(`${prets}/${joueurs.length} prêts`)}`;
      }

      if (e.phase === 'q-question') {
        const r = s.reponses || {};
        const mien = r[moi];
        const joue = e.joueurs.includes(moi);
        const monJ = actifs(e).find(j => j.pid === moi);
        const bloq = bloqueur(moi, e);
        const cache = monJ?.type === 'moitie' ? deuxFausses(e) : [];
        const fige = !!(mien || !joue || bloq);
        const nb = e.joueurs.filter(id => r[id]).length;
        const infoJ = monJ ? `<p class="badge-joker">Joker ${JOKERS.find(j => j.id === monJ.type).nom}${monJ.cible ? ` sur ${nom(monJ.cible)}` : ''}</p>` : '';
        return `
          <p class="etiquette">Manche ${e.manche} · ${m.nom} · ${e.i + 1}/${e.par}</p>
          <div class="pupitre"><p class="question">${K.esc(e.q)}</p></div>
          <p class="etiquette discret theme-diff">${K.esc(e.c)} ${diff}</p>
          <div class="jauge"><i id="jauge"></i></div>
          ${bloq && !mien ? `<p class="alerte">Bloqué par ${nom(bloq.pid)} !</p>` : ''}
          <div class="reponses">${e.choix.map((t, k) => `<button type="button" class="rep r${k} ${mien?.k === k ? 'choisi' : ''} ${cache.includes(k) ? 'elimine' : ''}" data-a="qrep" data-k="${k}" ${fige || cache.includes(k) ? 'disabled' : ''}><b>${'ABCD'[k]}</b><span>${K.esc(t)}</span></button>`).join('')}</div>
          ${infoJ}
          ${attente(`${mien ? 'Réponse enregistrée. ' : ''}${nb}/${e.joueurs.length} réponses`)}`;
      }

      if (e.phase === 'q-correction') {
        const mine = e.choisis?.[moi];
        const g = e.gains?.[moi] || 0;
        const notes = e.notes?.[moi] || [];
        return `
          <p class="etiquette">Manche ${e.manche} · ${m.nom} · ${e.i + 1}/${e.par}</p>
          <div class="pupitre"><p class="question">${K.esc(e.q)}</p></div>
          <div class="reponses">${e.choix.map((t, k) => `<div class="rep r${k} ${k === e.bonne ? 'bonne' : 'fausse'} ${mine === k ? 'choisi' : ''}"><b>${k === e.bonne ? '✓' : 'ABCD'[k]}</b><span>${K.esc(t)}</span><i>${e.compte?.[k] || 0}</i></div>`).join('')}</div>
          ${e.joueurs.includes(moi) ? `<p class="gain ${g > 0 ? 'ok' : g < 0 ? 'ko' : ''}">${g > 0 ? `+${g}` : g < 0 ? `−${-g}` : mine == null ? 'Pas de réponse' : mine === e.bonne ? '0' : 'Raté'}</p>
            ${notes.length ? `<p class="notes">${notes.map(K.esc).join(' · ')}</p>` : ''}` : ''}
          ${C().classementHtml(cl, 5, e.gains || {})}
          ${dejaSignale.has(cleQ(e.q)) ? '<p class="signale-ok">⚠️ Signalement envoyé, merci.</p>'
            : ongletSignal === e.n ? `<div class="onglet-signal"><p>Quel problème ?</p>
                <div class="duo"><button type="button" class="gros clair" data-a="qsignaler" data-t="question">❓ Question</button><button type="button" class="gros clair" data-a="qsignaler" data-t="voix">🔊 Voix</button></div>
                <button type="button" class="signaler" data-a="qsignal">Annuler</button></div>`
            : '<button type="button" class="signaler" data-a="qsignal">⚠️ Signaler un problème</button>'}
          ${e.pause ? `<p class="en-pause">Pause</p>` : ''}
          ${hote ? `<button class="gros ${e.pause ? '' : 'clair'} large" data-a="qpause" type="button">${e.pause ? 'Reprendre' : 'Pause'}</button>` : e.pause ? attente(`${nom(s.hote)} a mis le jeu en pause.`) : ''}`;
      }

      if (e.phase === 'q-alarme') {
        return `
          <div class="alarme">
            <div class="gyros"><i></i><i></i></div>
            <svg class="voleur" viewBox="0 0 200 200" role="img" aria-label="Un voleur masqué">
              <clipPath id="bonnet"><path d="M42 92 C42 32 158 32 158 92 Z"/></clipPath>
              <path d="M42 92 C42 32 158 32 158 92 Z" fill="#0a1a6e"/>
              <g clip-path="url(#bonnet)" fill="#ffd23f"><rect x="30" y="50" width="140" height="9"/><rect x="30" y="68" width="140" height="9"/></g>
              <path d="M42 92 C42 32 158 32 158 92 Z" fill="none" stroke="#040b38" stroke-width="5"/>
              <circle cx="100" cy="30" r="13" fill="#ffd23f" stroke="#040b38" stroke-width="5"/>
              <circle cx="100" cy="122" r="58" fill="#f6c79a" stroke="#040b38" stroke-width="5"/>
              <rect x="34" y="84" width="132" height="16" rx="8" fill="#0a1a6e" stroke="#040b38" stroke-width="5"/>
              <path d="M44 104 Q100 92 156 104 L152 132 Q100 120 48 132 Z" fill="#141210"/>
              <ellipse cx="76" cy="116" rx="14" ry="9" fill="#fff"/><ellipse cx="124" cy="116" rx="14" ry="9" fill="#fff"/>
              <g class="pupilles"><circle cx="76" cy="116" r="5" fill="#141210"/><circle cx="124" cy="116" r="5" fill="#141210"/></g>
              <path d="M78 152 Q102 166 124 148" fill="none" stroke="#040b38" stroke-width="5" stroke-linecap="round"/>
              <g fill="#8a5a3a" opacity=".55"><circle cx="70" cy="150" r="2"/><circle cx="80" cy="160" r="2"/><circle cx="92" cy="166" r="2"/><circle cx="110" cy="166" r="2"/><circle cx="124" cy="160" r="2"/><circle cx="134" cy="150" r="2"/><circle cx="100" cy="172" r="2"/></g>
            </svg>
            <p class="au-voleur">Au voleur&nbsp;!</p>
            <p class="alerte-gen"><span>Alerte générale</span></p>
          </div>`;
      }

      if (e.phase === 'q-vol') {
        return `
          <p class="nom-manche tv-titre">Le butin</p>
          <ul class="vols">${e.vols.map((v, k) => `<li style="--k:${k}">${v.pts
            ? `<b>${nom(v.pid)}</b> vole <strong>${v.pts} points</strong> à <b>${nom(v.cible)}</b>`
            : `<b>${nom(v.pid)}</b> a tenté de voler <b>${nom(v.cible)}</b>… <strong>il n'y avait rien à prendre</strong>`}</li>`).join('')}</ul>
          ${C().classementHtml(cl, 5, deltasVols(e))}
          `;
      }

      if (e.phase === 'q-entracte') {
        const r = s.reponses || {};
        const joue = e.joueurs.includes(moi);
        const passes = joueurs.filter(id => r[id]?.passe).length;
        return `
          <p class="etiquette">Fin de la manche ${e.manche - 1}</p>
          <p class="nom-manche tv-titre">Pause</p>
          <p class="entracte-suite">Ensuite : ${e.mini ? 'un mini-jeu, puis ' : ''}la manche ${e.manche} · ${MANCHES[e.manche - 1].nom}</p>
          
          ${C().classementHtml(e.cl || cl, 99, {}, true)}
          ${joue ? (r[moi]?.passe ? '<p class="badge-joker">On attend les autres…</p>' : '<button class="gros large" data-a="qpasse" type="button">Passer la pause</button>') : ''}
          <div class="pions prets petits">${joueurs.map(id => `<span class="pion ${r[id]?.passe ? 'pret' : ''}">${nom(id)}</span>`).join('')}</div>
          ${attente(`${passes}/${joueurs.length} veulent reprendre`)}`;
      }

      if (e.phase === 'q-pause') {
        return `
          <p class="victoire tv-titre">Pause</p>
          <p>Fin de la partie ${e.partie - 1}. La partie ${e.partie} repart de zéro, jokers rechargés. Le classement final additionnera les deux parties.</p>
          <p class="etiquette">Classement de la partie ${e.partie - 1}</p>
          ${C().classementHtml(e.cl || cl, 99, {}, true)}
          ${hote ? `<button class="gros large" data-a="qreprise" type="button">Lancer la partie ${e.partie}</button>` : attente(`${nom(s.hote)} relancera après la pause.`)}`;
      }
      return null;
    },

    apres(e) {
      if (e.g !== derniereQ) { derniereQ = e.g; cible = null; }
      // Petits jingles, une fois par écran
      if (`${e.n}:${e.debut ?? e.fin}` !== dernierSon) {
        dernierSon = `${e.n}:${e.debut ?? e.fin}`;
        if (Ludik.voix) {
          Ludik.voix.stop();
          if (parle(e)) {
            const V = Ludik.voix;
            if (e.phase === 'q-intro') direIntro(e);
            if (e.phase === 'q-manche') V.dire(`Manche ${NOMBRES[e.manche - 1]} : ${MANCHES[e.manche - 1].nom} !`, 300, 'manche-' + e.manche);
            if (e.phase === 'q-annonce') V.dire(`${e.i === 0 ? 'Première question' : e.i + 1 === e.par ? 'Dernière question' : 'Question suivante'}. Thème : ${e.c === 'Toutes' ? 'culture générale' : e.c}.`, 700, [`annonce-${e.i === 0 ? 0 : e.i + 1 === e.par ? 2 : 1}`, 'theme-' + slug(e.c)]);
            if (e.phase === 'q-question') V.dire(`${e.q} ${e.choix.map((c, k) => `${'ABCD'[k]} : ${c}.`).join(' ')}`, 200, e.c === 'Test' ? 'test-q' : 'q/' + cleQ(e.q));
            if (e.phase === 'q-correction' && e.choix) V.dire(`La bonne réponse était : ${e.choix[e.bonne]}.`, 300, e.c === 'Test' ? 'test-r' : 'r/' + cleQ(e.q));
            if (e.phase === 'q-alarme') V.dire('Alerte ! Un voleur a frappé !', 400, 'alarme');
            if (e.phase === 'q-mini-annonce') V.dire('Place au mini-jeu !', 500, 'mini');
            if (e.phase === 'fin') V.dire('Et c\'est terminé ! Bravo à tous, et à bientôt !', 600, 'fin');
          }
        }
        if (e.phase === 'q-annonce') fanfare([[523, 0], [659, 140], [784, 280], [1047, 420, .35]]);
        if (e.phase === 'q-jokers') fanfare([[392, 0], [523, 120, .25]]);
        if (e.phase === 'q-alarme') fanfare([0, 1, 2, 3, 4, 5, 6, 7].map(k => [k % 2 ? 660 : 880, k * 380, .34]));
        if (e.phase === 'q-mini-res' && !e.belle) roulement(e.res.length);
        if (e.phase === 'q-entracte' || e.phase === 'q-pause') roulement((e.cl || []).length);
        if (e.phase === 'q-intro') {
          // Un jingle d'ouverture, puis une petite ponctuation à chaque nouveau plan
          let t = 0; const notes = [[392, 0], [523, 160], [659, 320], [784, 480], [1047, 700, .6]];
          PLANS.slice(0, -1).forEach(d => { t += d; notes.push([784, t], [1047, t + 150, .3]); });
          notes.push([523, t + 600], [659, t + 750], [784, t + 900], [1047, t + 1050, .7]);
          fanfare(notes);
        }
        if (e.phase === 'q-mini-annonce') fanfare([[392, 0], [523, 110], [659, 220], [784, 330], [659, 480], [784, 590], [1047, 700, .5]]);
        if (e.phase === 'q-vol') fanfare([[523, 0], [392, 160], [262, 320, .4]]);
      }
      if (e.phase === 'q-mini') return brancherMini(e);
      if (e.phase === 'q-mini-gratte') brancherGrattage(e);
      if (e.phase === 'q-roue') {
        // Le cliquetis suit la même courbe que la rotation : un clic par case
        const { tour, pas } = roue(e.jeu);
        let derniere = -1;
        C().minuteur(() => {
          const t = C().maintenant(), x = Math.min(1, Math.max(0, (t - e.debutRoue) / ROUE));
          const pos = Math.floor((1 - Math.pow(1 - x, 3)) * tour / pas);
          if (pos !== derniere && x < 1) { derniere = pos; K.son(1300, 0.03, 'square', 0.08); }
          if (t >= e.fin) { C().arret(); document.getElementById('roue')?.classList.add('arrive'); fanfare([[523, 0], [659, 120], [784, 240], [1047, 360, .35]]); setTimeout(() => avancer(e), 1400); }
        }, 30);
        return;
      }
      if (e.phase === 'q-mini-intro') { C().minuteur(() => { if (C().maintenant() >= e.fin) { C().arret(); avancer(e); } }, 500); return; }
      const minute = { 'q-mini-res': e.belle ? BELLE : MINI_RES, 'q-mini-lots': LOTS, 'q-mini-gratte': GRATTE, 'q-annonce': ANNONCE, 'q-jokers': JOKER, 'q-vol': REVELATION, 'q-correction': CORRECTION, 'q-alarme': ALARME, 'q-mini-annonce': ANNONCE_MINI, 'q-intro': INTRO, 'q-entracte': ENTRACTE }[e.phase];
      if (minute && e.pause) return;
      if (minute) {
        let bip = -1;
        C().minuteur(() => {
          const reste = Math.max(0, e.fin - C().maintenant());
          const j = document.getElementById('jauge'), sec = document.getElementById('qsec');
          if (j) { j.style.width = Math.min(100, reste / minute * 100) + '%'; j.classList.toggle('urgent', e.phase === 'q-jokers' && reste < 5000); }
          if (sec) sec.textContent = Math.ceil(reste / 1000);
          const s = Math.ceil(reste / 1000);
          if (e.phase === 'q-jokers' && s <= 3 && s > 0 && s !== bip) { bip = s; K.son(1000, 0.05); }
          if (reste <= 0) { C().arret(); avancer(e); }
        });
        return;
      }
      if (e.phase !== 'q-question') return;
      let bip = -1;
      C().minuteur(() => {
        const total = e.fin - e.debut;
        const reste = Math.max(0, e.fin - C().maintenant());
        const j = document.getElementById('jauge');
        if (j) { j.style.width = Math.min(100, reste / total * 100) + '%'; j.classList.toggle('urgent', reste < 5000); }
        const sec = Math.ceil(reste / 1000);
        if (sec <= 3 && sec > 0 && sec !== bip) { bip = sec; K.son(1000, 0.05); }
        if (reste <= 0) {
          C().arret();
          if (C().hote() && S().etat.phase === 'q-question') setTimeout(corriger, 600);
        }
      });
    },

    actions: {
      qreg: b => {
        const k = b.dataset.k, d = +b.dataset.d;
        if (k === 'parties') reg.parties = Math.min(2, Math.max(1, reg.parties + d));
        if (k === 'par') reg.par = Math.min(15, Math.max(3, reg.par + d));
        if (k === 'temps') reg.temps = Math.min(TEMPS.length - 1, Math.max(0, reg.temps + d));
        C().rafraichir();
      },
      qniv: () => { reg.niv = (reg.niv + 1) % NIVEAUX.length; C().rafraichir(); },
      // Ouvre (ou referme) l'onglet : problème de question ou de voix
      qsignal: () => { const e = S().etat; ongletSignal = ongletSignal === e.n ? -1 : e.n; C().rafraichir(); },
      qsignaler: b => {
        const e = S().etat, type = b.dataset.t;
        if (e.phase !== 'q-correction' || !C().base?.()) return;
        const k = cleQ(e.q);
        if (dejaSignale.has(k)) return;
        dejaSignale.add(k);
        C().base().ref('signalements/' + k).update({ q: e.q, c: e.c, d: e.d || 0, bonne: e.choix[e.bonne], choix: e.choix, t: firebase.database.ServerValue.TIMESTAMP, ['par/' + C().moi]: C().nomBrut(C().moi), ['types/' + type]: true })
          .then(() => Ludik.toast(type === 'voix' ? 'Merci, la voix est signalée.' : 'Merci, la question est signalée.'), () => { dejaSignale.delete(k); Ludik.toast('Signalement impossible pour le moment.'); C().rafraichir(); });
        C().rafraichir();
      },
      qecouter: b => { const a = new Audio(`audio/voix/${b.dataset.f}.mp3`); a.play().catch(() => Ludik.toast('Pas encore d\'enregistrement pour cette phrase.')); },
      qgarder: b => { C().base().ref('signalements/' + b.dataset.k).remove(); },
      qretirer: b => {
        const x = signalements[b.dataset.k]; if (!x) return;
        C().base().ref().update({ ['retirees/' + b.dataset.k]: { q: x.q, c: x.c, d: x.d, bonne: x.bonne, choix: x.choix || null }, ['signalements/' + b.dataset.k]: null });
        Ludik.toast('Question retirée de la banque.');
      },
      qrestaurer: b => { C().base().ref('retirees/' + b.dataset.k).remove(); Ludik.toast('Question remise en service.'); },
      qmode: b => { reg.mode = b.dataset.m; C().rafraichir(); },
      qchoixmini: b => { reg.choixMini = b.dataset.m; C().rafraichir(); },
      qok: () => {
        if (S().etat.phase !== 'q-mini-intro') return;
        C().ecrire('reponses/' + C().moi, { ok: 1 });
      },
      qpasse: () => { if (S().etat.phase === 'q-entracte') C().ecrire('reponses/' + C().moi, { passe: 1 }); },
      qpasser: () => { const e = S().etat; if (e.phase === 'q-intro' && C().hote()) avancer(e); },
      qmini: () => { reg.mini = !reg.mini; C().rafraichir(); },
      qmusique: () => { const k = Object.keys(VOIX_REG); reg.musique = k[(k.indexOf(reg.musique) + 1) % k.length]; C().rafraichir(); },
      qvoix: () => { const k = Object.keys(VOIX_REG); reg.voix = k[(k.indexOf(reg.voix) + 1) % k.length]; C().rafraichir(); },
      qcat: () => { reg.cat = (reg.cat + 1) % CATS().length; C().rafraichir(); },
      qgo: () => {
        const e = S().etat, p = S().prive;
        if (e.phase !== 'q-manche') return;
        C().maj(etatAnnonce(p, ((e.partie - 1) * 3 + (e.manche - 1)) * p.par));
      },
      qrep: b => {
        const e = S().etat, moi = C().moi;
        if (e.phase !== 'q-question' || S().reponses?.[moi] || bloqueur(moi, e) || C().maintenant() > e.fin) return;
        C().scene.querySelectorAll('.rep').forEach(x => { x.disabled = true; x.classList.toggle('choisi', x === b); });
        C().ecrire('reponses/' + moi, { k: +b.dataset.k, t: C().maintenant() });
      },
      qpret: () => {
        if (S().etat.phase !== 'q-jokers') return;
        C().ecrire('reponses/' + C().moi, { pret: 1 });
      },
      qjoker: b => {
        const e = S().etat, moi = C().moi, type = b.dataset.j;
        if (e.phase !== 'q-jokers' || dispo(moi, type) <= 0 || actifs(e).some(j => j.pid === moi)) return;
        if (type === 'block' || type === 'vol') { cible = type; return C().rafraichir(); }
        C().ecrire(`jokers/${moi}/${type}`, { g: e.g, t: C().maintenant(), n: joues(moi, type) + 1 });
        C().ecrire('reponses/' + moi, { pret: 1 });
      },
      qcible: b => {
        const e = S().etat;
        if (!cible || e.phase !== 'q-jokers') return;
        if (dispo(C().moi, cible) <= 0) return;
        C().ecrire(`jokers/${C().moi}/${cible}`, { g: e.g, t: C().maintenant(), cible: b.dataset.id, n: joues(C().moi, cible) + 1 });
        C().ecrire('reponses/' + C().moi, { pret: 1 });
        cible = null;
      },
      qannule: () => { cible = null; C().rafraichir(); },
      qpause: () => {
        const e = S().etat;
        if (e.phase !== 'q-correction' || !C().hote()) return;
        if (e.pause) { C().ecrire('etat/fin', C().maintenant() + 4000); C().ecrire('etat/pause', null); }
        else C().ecrire('etat/pause', true);
      },
      qreprise: () => {
        const e = S().etat;
        C().maj(etatManche(S().prive, e.partie, 1), { jokers: null, bonus: null });
      },
    },
  });
}
