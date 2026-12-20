/* Ludik — Quiz en ligne : manches, rapidité, jokers.
   Une partie = 3 manches. Points selon le rang des bonnes réponses les plus rapides.
     Manche 1 · Classique : rang des plus rapides, pas de malus.
     Manche 2 · Au plus rapide : seul le premier à répondre juste marque ; malus si erreur. La question s'arrête dès la première bonne réponse.
     Manche 3 · Sprint final : rang des plus rapides, malus si erreur.
   Jokers, une fois chacun par partie, avant de répondre : 50/50, Block, Vol, ×2.
*/
{
  const K = Ludik.kit;
  const C = () => Ludik.salleCtx;
  const TEMPS = [10, 15, 20, 30];
  const CATS = () => ['Toutes', ...new Set(Ludik.QUIZ.map(q => q.c))];
  const RANG = [1000, 800, 650, 550, 450, 400, 350];
  const ptsRang = r => RANG[r] ?? 300;
  const MALUS = 300;
  const reg = { par: 10, parties: 1, temps: 2, cat: 0, niv: 0 };
  const NIVEAUX = ['Progressive', 'Mélangée', 'Facile', 'Moyenne', 'Difficile'];

  const MANCHES = [
    { nom: 'Classique', regle: 'Les bonnes réponses rapportent selon leur rang : 1 000 points pour la plus rapide, puis 800, 650… Aucune pénalité.', malus: 0 },
    { nom: 'Au plus rapide', regle: 'Seul le premier à répondre juste marque 1 000 points, et la question s\'arrête aussitôt. Une mauvaise réponse coûte 300 points.', malus: MALUS, seul: true },
    { nom: 'Sprint final', regle: 'Classement des plus rapides, comme en manche 1, mais chaque mauvaise réponse coûte 300 points.', malus: MALUS },
  ];
  const JOKERS = [
    { id: 'moitie', nom: '50/50', aide: 'Retire deux mauvaises réponses de votre écran.' },
    { id: 'block', nom: 'Block', aide: 'Empêche un adversaire de répondre à la question.' },
    { id: 'vol', nom: 'Vol', aide: 'Vous empochez les points gagnés par un adversaire sur la question.' },
    { id: 'x2', nom: '×2', aide: 'Double les points de votre bonne réponse.' },
  ];

  let cible = null, derniereQ = -1;

  /* ---------- Aides ---------- */
  const S = () => C().salle;
  const actifs = e => {
    const out = [];
    for (const [pid, js] of Object.entries(S().jokers || {})) for (const [type, j] of Object.entries(js)) if (j.g === e.g) out.push({ pid, type, ...j });
    return out;
  };
  const utilises = id => S().jokers?.[id] || {};
  const bloqueur = (id, e) => actifs(e).find(j => j.type === 'block' && j.cible === id);
  const present = id => !!S().joueurs?.[id];

  function deuxFausses(e) {
    const bonne = S().prive.qs[e.g].bonne;
    const h = k => [...(C().moi + e.g + k)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);
    return [0, 1, 2, 3].filter(k => k !== bonne).sort((a, b) => h(a) - h(b)).slice(0, 2);
  }

  function etatManche(p, partie, manche) {
    return { phase: 'q-manche', partie, manche, parties: p.parties, joueurs: p.joueurs };
  }
  function etatQuestion(p, g) {
    const q = p.qs[g];
    const debut = C().maintenant() + 1500; // le temps que la question arrive partout
    return {
      phase: 'q-question', g, i: g % p.par, par: p.par, partie: Math.floor(g / (3 * p.par)) + 1, manche: Math.floor(g / p.par) % 3 + 1,
      parties: p.parties, q: q.q, c: q.c, d: q.d || 2, choix: q.choix, debut, fin: debut + p.temps * 1000, joueurs: p.joueurs,
    };
  }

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
      else if (m.malus) { gains[id] = -m.malus; notes[id].push(`Malus −${m.malus}`); }
    }

    justes.sort((a, b) => a.t - b.t);
    justes.forEach(({ id }, rang) => {
      if (m.seul && rang > 0) { notes[id].push('Juste, mais pas le premier'); return; }
      let g = m.seul ? 1000 : ptsRang(rang);
      notes[id].push(m.seul ? 'Le plus rapide' : `${rang + 1}${rang ? 'e' : 'er'} plus rapide`);
      if (act.find(j => j.pid === id && j.type === 'x2')) { g *= 2; notes[id].push('×2'); }
      gains[id] = g;
    });

    const voles = new Set();
    act.filter(j => j.type === 'vol').sort((a, b) => a.t - b.t).forEach(v => {
      const n = C().nomBrut(v.cible);
      if (gains[v.cible] > 0 && !voles.has(v.cible)) {
        gains[v.pid] = (gains[v.pid] || 0) + gains[v.cible];
        notes[v.pid].push(`Vole ${gains[v.cible]} à ${n}`);
        notes[v.cible].push(`Volé par ${C().nomBrut(v.pid)}`);
        gains[v.cible] = 0;
        voles.add(v.cible);
      } else notes[v.pid].push(`Vol à vide sur ${n}`);
    });

    for (const id of e.joueurs) scores[id] += gains[id];
    C().maj({ ...e, phase: 'q-correction', bonne, compte, gains, notes, choisis }, { scores });
  }

  /* ---------- Le jeu ---------- */
  Ludik.jeuEnLigne('quiz', {
    nom: 'Quiz', min: 2,

    reglages() {
      reg.temps = Math.min(TEMPS.length - 1, Math.max(0, reg.temps));
      const cats = CATS();
      const total = reg.par * 3 * reg.parties;
      const minutes = Math.round(total * (TEMPS[reg.temps] + 12) / 60);
      const ligne = (k, label, val) => `<div class="reglage"><span>${label}</span><div class="pas"><button type="button" data-a="qreg" data-k="${k}" data-d="-1" aria-label="Moins">−</button><output>${val}</output><button type="button" data-a="qreg" data-k="${k}" data-d="1" aria-label="Plus">+</button></div></div>`;
      return ligne('parties', 'Parties', reg.parties)
        + ligne('par', 'Questions par manche', reg.par)
        + ligne('temps', 'Temps par question', TEMPS[reg.temps] + ' s')
        + `<div class="reglage"><span>Thème</span><button type="button" class="bascule" data-a="qcat">${K.esc(cats[reg.cat % cats.length])}</button></div>`
        + `<div class="reglage"><span>Difficulté</span><button type="button" class="bascule" data-a="qniv">${NIVEAUX[reg.niv]}</button></div>`
        + `<p class="aide">3 manches par partie, soit ${total} questions, environ ${minutes} minutes${reg.parties > 1 ? ', pause comprise entre les parties' : ''}.</p>`;
    },

    lancer(liste) {
      const cats = CATS();
      const cat = cats[reg.cat % cats.length];
      const niv = NIVEAUX[reg.niv];
      const d = { Facile: 1, Moyenne: 2, Difficile: 3 }[niv];
      const pool = K.melanger(Ludik.QUIZ.filter(q => (cat === 'Toutes' || q.c === cat) && (!d || q.d === d)));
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
      const qs = choisies.map(q => {
        const ordre = K.melanger([0, 1, 2, 3]);
        return { q: q.q, c: q.c, d: q.d, choix: ordre.map(i => q.r[i]), bonne: ordre.indexOf(0) };
      });
      const prive = { qs, temps: TEMPS[reg.temps], joueurs: liste, par, parties: reg.parties };
      C().maj(etatManche(prive, 1, 1), { scores: null, jokers: null, prive });
    },

    /* L'hôte : tout le monde a répondu, ou bonne réponse en manche 2 */
    reagir(e) {
      if (!e.phase?.startsWith('q-')) return false;
      if (e.phase === 'q-question') {
        const r = S().reponses || {};
        const bonne = S().prive?.qs[e.g]?.bonne;
        if (MANCHES[e.manche - 1].seul && e.joueurs.some(id => r[id]?.k === bonne && !bloqueur(id, e))) return corriger(), true;
        const presents = e.joueurs.filter(present);
        if (presents.length && presents.every(id => r[id] || bloqueur(id, e))) corriger();
      }
      return true;
    },

    vue(e) {
      if (!e.phase?.startsWith('q-')) return null;
      const s = S(), moi = C().moi, hote = C().hote(), nom = C().nom;
      const m = MANCHES[(e.manche || 1) - 1];
      const attente = txt => `<p class="attente">${txt}</p>`;
      const joueurs = e.joueurs.filter(present);
      const cl = C().classement(e.joueurs);

      if (e.phase === 'q-manche') {
        return `
          <p class="etiquette">Partie ${e.partie}/${e.parties} · Manche ${e.manche}/3</p>
          <p class="nom-manche">${m.nom}</p>
          <p class="regle">${m.regle}</p>
          ${e.manche === 1 ? `<p class="etiquette">Vos jokers, une fois chacun par partie</p>
            <ul class="jokers-aide">${JOKERS.map(j => `<li><b>${j.nom}</b><span>${j.aide}</span></li>`).join('')}</ul>` : ''}
          ${s.scores ? C().classementHtml(cl, 5) : ''}
          ${hote ? '<button class="gros large" data-a="qgo" type="button">C\'est parti</button>' : attente(`${nom(s.hote)} lance la manche.`)}`;
      }

      if (e.phase === 'q-question') {
        const r = s.reponses || {};
        const mien = r[moi];
        const joue = e.joueurs.includes(moi);
        const act = actifs(e);
        const monJ = act.find(j => j.pid === moi);
        const bloq = bloqueur(moi, e);
        const cache = monJ?.type === 'moitie' ? deuxFausses(e) : [];
        const fige = !!(mien || !joue || bloq);
        const nb = e.joueurs.filter(id => r[id]).length;
        const us = utilises(moi);
        let jokers = '';
        if (joue && !mien && !bloq) {
          if (cible) {
            const cibles = joueurs.filter(id => id !== moi && (cible === 'vol' || (!r[id] && !bloqueur(id, e))));
            jokers = `<div class="choix-cible"><p class="etiquette">${cible === 'block' ? 'Qui bloquer ?' : 'Qui voler ?'}</p>
              <div class="pions">${cibles.map(id => `<button type="button" class="pion" data-a="qcible" data-id="${id}">${nom(id)}</button>`).join('') || '<p>Personne à viser.</p>'}</div>
              <button type="button" class="lien-btn" data-a="qannule">Annuler</button></div>`;
          } else {
            jokers = `<div class="jokers">${JOKERS.map(j => `<button type="button" class="joker ${us[j.id] ? 'use' : ''} ${monJ?.type === j.id ? 'actif' : ''}" data-a="qjoker" data-j="${j.id}" ${us[j.id] || monJ ? 'disabled' : ''} aria-label="${j.nom} : ${j.aide}">${j.nom}</button>`).join('')}</div>`;
          }
        }
        const infoJ = monJ && monJ.type !== 'moitie' ? attente(`Joker ${JOKERS.find(j => j.id === monJ.type).nom} joué${monJ.cible ? ` sur ${nom(monJ.cible)}` : ''}.`) : '';
        return `
          <p class="etiquette">Manche ${e.manche} · ${m.nom} · ${e.i + 1}/${e.par}</p>
          <p class="question">${K.esc(e.q)}</p>
          <p class="etiquette discret">${K.esc(e.c)} · ${['', 'Facile', 'Moyenne', 'Difficile'][e.d] || ''}</p>
          <div class="jauge"><i id="jauge"></i></div>
          ${bloq && !mien ? `<p class="alerte">Bloqué par ${nom(bloq.pid)} !</p>` : ''}
          <div class="reponses">${e.choix.map((t, k) => `<button type="button" class="rep r${k} ${mien?.k === k ? 'choisi' : ''} ${cache.includes(k) ? 'elimine' : ''}" data-a="qrep" data-k="${k}" ${fige || cache.includes(k) ? 'disabled' : ''}><b>${'ABCD'[k]}</b><span>${K.esc(t)}</span></button>`).join('')}</div>
          ${jokers}${infoJ}
          ${attente(`${mien ? 'Réponse enregistrée. ' : ''}${nb}/${e.joueurs.length} réponses`)}`;
      }

      if (e.phase === 'q-correction') {
        const mine = e.choisis?.[moi];
        const g = e.gains?.[moi] || 0;
        const notes = e.notes?.[moi] || [];
        const p = s.prive;
        const suivant = e.g + 1;
        const label = suivant >= p.qs.length ? 'Classement final'
          : suivant % p.par ? 'Question suivante'
          : Math.floor(suivant / p.par) % 3 ? 'Manche suivante' : 'Pause';
        return `
          <p class="etiquette">Manche ${e.manche} · ${m.nom} · ${e.i + 1}/${e.par}</p>
          <p class="question">${K.esc(e.q)}</p>
          <div class="reponses">${e.choix.map((t, k) => `<div class="rep r${k} ${k === e.bonne ? 'bonne' : 'fausse'} ${mine === k ? 'choisi' : ''}"><b>${k === e.bonne ? '✓' : 'ABCD'[k]}</b><span>${K.esc(t)}</span><i>${e.compte?.[k] || 0}</i></div>`).join('')}</div>
          ${e.joueurs.includes(moi) ? `<p class="gain ${g > 0 ? 'ok' : g < 0 ? 'ko' : ''}">${g > 0 ? `+${g}` : g < 0 ? `−${-g}` : mine == null ? 'Pas de réponse' : mine === e.bonne ? '0' : 'Raté'}</p>
            ${notes.length ? `<p class="notes">${notes.map(K.esc).join(' · ')}</p>` : ''}` : ''}
          ${C().classementHtml(cl, 5)}
          ${hote ? `<button class="gros large" data-a="qsuite" type="button">${label}</button>` : attente(`${nom(s.hote)} passe à la suite.`)}`;
      }

      if (e.phase === 'q-pause') {
        return `
          <p class="victoire">Pause</p>
          <p>Fin de la partie ${e.partie - 1}. Les jokers seront rechargés pour la partie ${e.partie}.</p>
          ${C().classementHtml(cl)}
          ${hote ? `<button class="gros large" data-a="qreprise" type="button">Lancer la partie ${e.partie}</button>` : attente(`${nom(s.hote)} relancera après la pause.`)}`;
      }
      return null;
    },

    apres(e) {
      if (e.phase !== 'q-question') return;
      if (e.g !== derniereQ) { derniereQ = e.g; cible = null; }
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
      qcat: () => { reg.cat = (reg.cat + 1) % CATS().length; C().rafraichir(); },
      qgo: () => {
        const e = S().etat, p = S().prive;
        C().maj(etatQuestion(p, ((e.partie - 1) * 3 + (e.manche - 1)) * p.par));
      },
      qrep: b => {
        const e = S().etat, moi = C().moi;
        if (e.phase !== 'q-question' || S().reponses?.[moi] || bloqueur(moi, e) || C().maintenant() > e.fin) return;
        C().scene.querySelectorAll('.rep').forEach(x => { x.disabled = true; x.classList.toggle('choisi', x === b); });
        C().ecrire('reponses/' + moi, { k: +b.dataset.k, t: C().maintenant() });
      },
      qjoker: b => {
        const e = S().etat, moi = C().moi, type = b.dataset.j;
        if (utilises(moi)[type] || actifs(e).some(j => j.pid === moi)) return;
        if (type === 'block' || type === 'vol') { cible = type; return C().rafraichir(); }
        C().ecrire(`jokers/${moi}/${type}`, { g: e.g, t: C().maintenant() });
      },
      qcible: b => {
        const e = S().etat;
        if (!cible) return;
        C().ecrire(`jokers/${C().moi}/${cible}`, { g: e.g, t: C().maintenant(), cible: b.dataset.id });
        cible = null;
      },
      qannule: () => { cible = null; C().rafraichir(); },
      qsuite: () => {
        const e = S().etat, p = S().prive;
        const g = e.g + 1;
        if (g >= p.qs.length) {
          const cl = C().classement(e.joueurs);
          return C().maj({ phase: 'fin', titre: cl[0].pts > 0 ? `${cl[0].nom} gagne` : 'Personne ne marque', classement: cl, joueurs: e.joueurs });
        }
        if (g % p.par) return C().maj(etatQuestion(p, g));
        const manche = Math.floor(g / p.par) % 3 + 1, partie = Math.floor(g / (3 * p.par)) + 1;
        if (manche === 1) return C().maj({ phase: 'q-pause', partie, parties: p.parties, joueurs: p.joueurs });
        C().maj(etatManche(p, partie, manche));
      },
      qreprise: () => {
        const e = S().etat;
        C().maj(etatManche(S().prive, e.partie, 1), { jokers: null });
      },
    },
  });
}
