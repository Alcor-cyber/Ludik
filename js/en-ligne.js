/* Ludik — mode en ligne : une salle, chacun sur son téléphone.
   L'hôte fait tourner la partie : il tire les rôles, compte les votes et fait avancer les phases.
   Les autres téléphones affichent l'état de la salle et envoient leurs votes, traits et réponses.

   Base Firebase Realtime Database :
     salles/CODE  { hote, jeu, joueurs/{id}, etat, secrets/{id}, prive, votes/{id}, devine }
     traits/CODE  { … traits du dessin … }
*/
{
  const K = Ludik.kit;
  const $ = s => document.querySelector(s);
  const LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const COULEURS = ['#ff3c7d', '#2d5bff', '#141210', '#ff8a1f', '#16a34a', '#9333ea', '#e11d48', '#0891b2', '#a16207', '#64748b'];
  const LIBELLE = { civ: 'Civil', inf: 'Infiltré', amn: 'Amnésique' };

  const lire = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
  const ecrire = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };

  let moi = lire('ludik.id');
  if (!moi) { moi = Math.random().toString(36).slice(2, 12); ecrire('ludik.id', moi); }

  let db = null, decalage = 0;
  let code = null, refSalle = null, refTraits = null;
  let salle = null, traits = [], dernier = '', derniereCle = '', scene = null;
  let traite = null, minuteur = null, choixVote = null, monTrait = null, envoye = null;
  const reg = { inf: 1, amn: false, duree: 3, imp: 1, nbq: 10, temps: 2, cat: 0 };
  const TEMPS = [10, 15, 20, 30];
  const CATS = () => ['Toutes', ...new Set(Ludik.QUIZ.map(q => q.c))];

  /* ---------- Firebase ---------- */
  function charger() {
    if (db) return Promise.resolve();
    const v = '10.12.2';
    const script = src => new Promise((ok, ko) => {
      const s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = ko;
      document.head.append(s);
    });
    const deja = window.firebase?.database ? Promise.resolve() : script(`https://www.gstatic.com/firebasejs/${v}/firebase-app-compat.js`)
      .then(() => script(`https://www.gstatic.com/firebasejs/${v}/firebase-database-compat.js`));
    return deja.then(() => {
        if (!firebase.apps.length) firebase.initializeApp(window.LUDIK_FIREBASE);
        db = firebase.database();
        db.ref('.info/serverTimeOffset').on('value', s => { decalage = s.val() || 0; });
      });
  }
  const maintenant = () => Date.now() + decalage;

  /* ---------- Accueil en ligne ---------- */
  Ludik.enLigne = () => {
    const pret = !!window.LUDIK_FIREBASE;
    $('#ligne-pret').hidden = !pret;
    $('#ligne-config').hidden = pret;
    const p = $('#pseudo');
    if (!p.value) p.value = lire('ludik.pseudo', '') || (Ludik.joueurs[0] ?? '');
    const h = location.hash.slice(1);
    if (/^[A-Z]{4}$/.test(h)) $('#code').value = h;
    const ancienne = lire('ludik.salle');
    $('#reprendre').hidden = !ancienne;
    if (ancienne) $('#reprendre').textContent = `Revenir dans la salle ${ancienne}`;
  };

  function pseudo() {
    const n = $('#pseudo').value.trim();
    if (!n) { Ludik.toast('Votre prénom, d\'abord.'); $('#pseudo').focus(); return null; }
    ecrire('ludik.pseudo', n);
    return n;
  }

  $('#creer').addEventListener('click', async () => {
    const nom = pseudo(); if (!nom) return;
    try {
      await charger();
      let c, essai = 0;
      do {
        c = Array.from({ length: 4 }, () => LETTRES[Math.random() * LETTRES.length | 0]).join('');
      } while ((await db.ref('salles/' + c + '/hote').get()).exists() && ++essai < 10);
      await db.ref('salles/' + c).set({ hote: moi, cree: firebase.database.ServerValue.TIMESTAMP, jeu: 'infiltre', etat: { phase: 'salon', n: 0 } });
      await db.ref('traits/' + c).remove();
      entrer(c, nom);
    } catch (e) { erreur(e); }
  });

  $('#rejoindre').addEventListener('click', async () => {
    const nom = pseudo(); if (!nom) return;
    const c = $('#code').value.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(c)) return Ludik.toast('Le code fait quatre lettres.');
    try {
      await charger();
      if (!(await db.ref('salles/' + c + '/hote').get()).exists()) return Ludik.toast(`Aucune salle ${c}.`);
      entrer(c, nom);
    } catch (e) { erreur(e); }
  });

  $('#code').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); });

  $('#reprendre').addEventListener('click', async () => {
    const c = lire('ludik.salle');
    const nom = pseudo(); if (!nom || !c) return;
    try {
      await charger();
      if (!(await db.ref('salles/' + c + '/hote').get()).exists()) {
        ecrire('ludik.salle', null); $('#reprendre').hidden = true;
        return Ludik.toast('Cette salle a fermé.');
      }
      entrer(c, nom);
    } catch (e) { erreur(e); }
  });

  function erreur(e) {
    console.error(e);
    Ludik.toast('Connexion impossible. Vérifiez le réseau.');
  }

  /* ---------- Entrer / quitter ---------- */
  async function entrer(c, nom) {
    code = c;
    ecrire('ludik.salle', c);
    refSalle = db.ref('salles/' + c);
    refTraits = db.ref('traits/' + c);
    const moiRef = refSalle.child('joueurs/' + moi);
    const deja = (await moiRef.get()).val();
    await moiRef.update({ nom, t: deja?.t ?? firebase.database.ServerValue.TIMESTAMP, co: true });
    moiRef.child('co').onDisconnect().set(false);
    dernier = ''; salle = null; traits = [];
    scene = Ludik.ouvrirScene('Salle ' + c, quitter);
    scene.addEventListener('click', clic);
    refSalle.on('value', s => {
      salle = s.val();
      if (!salle || !salle.hote) { Ludik.toast('La salle a été fermée.'); return Ludik.fermer(); }
      if (!salle.joueurs?.[moi]) { Ludik.toast('Vous avez quitté la salle.'); return Ludik.fermer(); }
      afficher();
      if (salle.hote === moi) reagir();
    });
    refTraits.on('value', s => {
      traits = Object.values(s.val() || {});
      peindre();
      if (salle?.hote === moi) reagir();
    });
  }

  function quitter() {
    clearInterval(minuteur);
    if (!refSalle) return;
    refSalle.off(); refTraits.off();
    if (salle?.hote === moi) { refSalle.remove(); refTraits.remove(); }
    else refSalle.child('joueurs/' + moi).remove();
    refSalle.child('joueurs/' + moi + '/co').onDisconnect().cancel();
    ecrire('ludik.salle', null);
    scene?.removeEventListener('click', clic);
    refSalle = refTraits = salle = code = null;
    if (location.hash) history.replaceState(null, '', location.pathname);
    Ludik.enLigne();
  }

  /* ---------- Aides ---------- */
  const ids = () => Object.keys(salle.joueurs || {}).sort((a, b) => (salle.joueurs[a].t || 0) - (salle.joueurs[b].t || 0));
  const nom = id => K.esc(salle.joueurs?.[id]?.nom ?? 'Un absent');
  const nomBrut = id => salle.joueurs?.[id]?.nom ?? 'Un absent';
  const couleur = id => COULEURS[Math.max(0, ids().indexOf(id)) % COULEURS.length];
  const hote = () => salle.hote === moi;
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

  function maj(etat, extra = {}) {
    traite = null;
    return refSalle.update({ etat: { ...etat, n: (salle.etat?.n || 0) + 1 }, votes: null, devine: null, reponses: null, ...extra });
  }

  /* Carte secrète : touchez pour la retourner */
  function carte() {
    const s = salle.secrets?.[moi];
    if (!s) return '';
    return `<button type="button" class="carte-mot" data-a="retourner">
      <span class="verso">Touchez pour voir votre mot</span>
      <span class="recto"><span class="etiquette">${K.esc(s.titre)}</span><span class="mot">${K.esc(s.mot)}</span>${s.texte ? `<span>${K.esc(s.texte)}</span>` : ''}</span>
    </button>`;
  }

  /* ---------- Les jeux en ligne ---------- */
  const JEUX = {
    infiltre: {
      nom: 'Infiltré', min: 3,
      reglages: n => {
        const max = Math.max(1, Math.floor((n - 1) / 2));
        reg.inf = Math.min(Math.max(1, reg.inf), max);
        return pas('inf', 'Infiltrés', reg.inf) + `<div class="reglage"><span>Amnésique, sans mot</span><button type="button" class="bascule" data-a="amn" aria-pressed="${reg.amn}">${reg.amn ? 'Oui' : 'Non'}</button></div>`;
      },
      lancer(liste) {
        const max = Math.max(1, Math.floor((liste.length - 1) / 2));
        if (reg.amn && reg.inf + 1 > max) return Ludik.toast(`Trop d'imposteurs pour ${liste.length} joueurs.`);
        const m = K.melanger(liste);
        const roles = Object.fromEntries(liste.map(id => [id, 'civ']));
        m.slice(0, reg.inf).forEach(id => roles[id] = 'inf');
        if (reg.amn) roles[m[reg.inf]] = 'amn';
        const p = K.melanger(K.hasard(Ludik.PAIRES));
        const mots = { civ: p[0], inf: p[1] };
        const secrets = Object.fromEntries(liste.map(id => [id, roles[id] === 'amn'
          ? { titre: 'Votre rôle', mot: 'Amnésique', texte: 'Vous n\'avez pas de mot. Écoutez, devinez, bluffez.' }
          : { titre: 'Votre mot', mot: mots[roles[id]], texte: 'Ne le montrez à personne.' }]));
        maj(parole(liste, roles, 1), { secrets, prive: { roles, mots, nb: reg.inf } });
      },
      apresVote(cible) {
        const { roles } = salle.prive;
        const vivants = salle.etat.vivants.filter(id => id !== cible);
        if (roles[cible] === 'amn') return maj({ phase: 'devine', qui: cible, vivants, manche: salle.etat.manche, consigne: 'Éliminé. L\'amnésique peut encore gagner en trouvant le mot des civils.' });
        maj({ phase: 'resultat', elimine: cible, role: roles[cible], vivants, manche: salle.etat.manche });
      },
      apresDevine(ok) {
        const e = salle.etat;
        if (ok) return finInfiltre(`${nomBrut(e.qui)} l'emporte seul`);
        maj({ phase: 'resultat', elimine: e.qui, role: 'amn', vivants: e.vivants, manche: e.manche, rate: true });
      },
      continuer() {
        const { roles, nb } = salle.prive;
        const v = salle.etat.vivants.filter(id => salle.joueurs[id]);
        const imp = v.filter(id => roles[id] !== 'civ').length;
        if (!imp) return finInfiltre('Les civils gagnent');
        if (v.length - imp <= 1) return finInfiltre(nb > 1 ? 'Les infiltrés gagnent' : 'L\'infiltré gagne');
        maj(parole(v, roles, (salle.etat.manche || 1) + 1));
      },
      motCherche: () => salle.prive.mots.civ,
    },

    'imposteur-dessin': {
      nom: 'Imposteur dessin', min: 3,
      reglages: () => '',
      lancer(liste) {
        const { cat, mot } = Ludik.motSecret();
        const imps = [K.hasard(liste)];
        const debut = Math.random() * liste.length | 0;
        const ordre = [];
        for (let t = 0; t < 2; t++) for (let i = 0; i < liste.length; i++) ordre.push(liste[(debut + i) % liste.length]);
        refTraits.remove();
        maj({ phase: 'dessin', ordre, pos: 0, tours: 2, joueurs: liste }, { secrets: secretsImposteur(liste, imps, cat, mot, 'Dessinez sans vous trahir.', 'Un trait précis, mais pas trop.'), prive: { imps, mot, cat } });
      },
      apresVote: apresVoteImposteur,
      apresDevine: apresDevineImposteur,
      motCherche: () => salle.prive.mot,
    },

    'imposteur-chrono': {
      nom: 'Imposteur chrono', min: 3,
      reglages: n => {
        reg.duree = Math.min(10, Math.max(1, reg.duree));
        const maxImp = n >= 7 ? 2 : 1;
        reg.imp = Math.min(reg.imp, maxImp);
        return pas('duree', 'Durée', reg.duree, ' min') + (maxImp > 1 ? pas('imp', 'Imposteurs', reg.imp) : '');
      },
      lancer(liste) {
        const { cat, mot } = Ludik.motSecret();
        const imps = K.melanger(liste).slice(0, liste.length >= 7 ? reg.imp : 1);
        maj({ phase: 'chrono', fin: maintenant() + reg.duree * 60000, premier: K.hasard(liste), joueurs: liste },
          { secrets: secretsImposteur(liste, imps, cat, mot, 'Fondez-vous dans la masse.', 'Ne le dites jamais.'), prive: { imps, mot, cat } });
      },
      apresVote: apresVoteImposteur,
      apresDevine: apresDevineImposteur,
      motCherche: () => salle.prive.mot,
    },
  };

  /* ---------- Quiz ---------- */
  JEUX.quiz = {
    nom: 'Quiz', min: 2,
    reglages: () => {
      reg.temps = Math.min(TEMPS.length - 1, Math.max(0, reg.temps));
      const cats = CATS();
      return pas('nbq', 'Questions', reg.nbq) + pas('temps', 'Temps par question', TEMPS[reg.temps], ' s')
        + `<div class="reglage"><span>Thème</span><button type="button" class="bascule" data-a="cat">${K.esc(cats[reg.cat % cats.length])}</button></div>`;
    },
    lancer(liste) {
      const cats = CATS();
      const cat = cats[reg.cat % cats.length];
      const pool = Ludik.QUIZ.filter(q => cat === 'Toutes' || q.c === cat);
      const qs = K.melanger(pool).slice(0, reg.nbq).map(q => {
        const ordre = K.melanger([0, 1, 2, 3]);
        return { q: q.q, c: q.c, choix: ordre.map(i => q.r[i]), bonne: ordre.indexOf(0) };
      });
      const prive = { qs, temps: TEMPS[reg.temps], joueurs: liste };
      maj(etatQuestion(prive, 0), { scores: null, prive });
    },
  };

  function etatQuestion({ qs, temps, joueurs }, i) {
    const q = qs[i];
    const debut = maintenant() + 1500; // le temps que la question arrive sur tous les téléphones
    return { phase: 'question', i, total: qs.length, q: q.q, c: q.c, choix: q.choix, debut, fin: debut + temps * 1000, joueurs };
  }
  const question = i => maj(etatQuestion(salle.prive, i));

  function corriger() {
    const e = salle.etat;
    const cle = 'corr' + e.n;
    if (traite === cle) return;
    traite = cle;
    const rep = salle.reponses || {};
    const bonne = salle.prive.qs[e.i].bonne;
    const scores = { ...(salle.scores || {}) };
    const gains = {}, choisis = {}, compte = [0, 0, 0, 0];
    e.joueurs.forEach(id => {
      scores[id] = scores[id] || 0;
      const r = rep[id];
      if (!r) return;
      choisis[id] = r.k;
      compte[r.k]++;
      if (r.k === bonne) {
        const f = Math.max(0, Math.min(1, (e.fin - r.t) / (e.fin - e.debut)));
        gains[id] = Math.round((500 + 500 * f) / 10) * 10;
        scores[id] += gains[id];
      }
    });
    maj({ phase: 'correction', i: e.i, total: e.total, q: e.q, c: e.c, choix: e.choix, bonne, compte, gains, choisis, joueurs: e.joueurs }, { scores });
  }

  function classement(liste) {
    const sc = salle.scores || {};
    return [...liste].sort((a, b) => (sc[b] || 0) - (sc[a] || 0)).map(id => ({ id, nom: nomBrut(id), pts: sc[id] || 0 }));
  }
  const classementHtml = (cl, max = 99) => `<ol class="classement">${cl.slice(0, max).map(c => `<li class="${c.id === moi ? 'moi' : ''}"><span>${K.esc(c.nom)}</span><b>${c.pts}</b></li>`).join('')}</ol>`;

  function parole(vivants, roles, manche) {
    let o = K.melanger(vivants);
    while (roles[o[0]] === 'amn' && o.length > 1) o.push(o.shift());
    return { phase: 'parole', ordre: o, vivants, manche };
  }

  function finInfiltre(titre) {
    const { roles, mots } = salle.prive;
    const v = salle.etat.vivants || [];
    maj({ phase: 'fin', titre, lignes: [`Civils : ${mots.civ}`, `Infiltrés : ${mots.inf}`],
      bilan: Object.keys(roles).map(id => ({ nom: nomBrut(id), role: LIBELLE[roles[id]], mort: !v.includes(id), imp: roles[id] !== 'civ' })) });
  }

  function secretsImposteur(liste, imps, cat, mot, conseilImp, conseil) {
    return Object.fromEntries(liste.map(id => [id, imps.includes(id)
      ? { titre: 'Votre rôle', mot: 'Imposteur', texte: `Catégorie : ${cat}. ${conseilImp}` }
      : { titre: `Catégorie : ${cat}`, mot, texte: conseil }]));
  }

  function apresVoteImposteur(cible) {
    const { imps } = salle.prive;
    if (imps.includes(cible)) return maj({ phase: 'devine', qui: cible, consigne: 'Démasqué ! L\'imposteur peut encore gagner en trouvant le mot.' });
    finImposteur('L\'imposture gagne', `${nomBrut(cible)} était innocent.`);
  }
  function apresDevineImposteur(ok) {
    finImposteur(ok ? 'L\'imposture gagne' : 'Les enquêteurs gagnent', ok ? 'Démasqué, mais le mot a été trouvé.' : 'Démasqué, et le mot lui a échappé.');
  }
  function finImposteur(titre, ligne) {
    const { imps, mot, cat } = salle.prive;
    maj({ phase: 'fin', titre, lignes: [ligne, `${imps.length > 1 ? 'Imposteurs' : 'Imposteur'} : ${imps.map(nomBrut).join(' et ')}`, `Le mot : ${mot} (${cat})`] });
  }

  function lancerVote(votants, titre) {
    maj({ phase: 'vote', votants, candidats: votants, titre, vivants: salle.etat.vivants || null, manche: salle.etat.manche || null });
  }

  /* ---------- L'hôte fait avancer la partie ---------- */
  function reagir(forcer = false) {
    const e = salle.etat || {};
    const cle = e.phase + e.n;
    if (traite === cle) return;

    if (e.phase === 'vote') {
      const v = salle.votes || {};
      const votants = e.votants.filter(id => salle.joueurs[id] && (!forcer || v[id]));
      if (!votants.length || !votants.every(id => v[id])) return;
      traite = cle;
      const compte = {};
      votants.forEach(id => { compte[v[id]] = (compte[v[id]] || 0) + 1; });
      const max = Math.max(...Object.values(compte));
      const tete = e.candidats.filter(id => compte[id] === max);
      if (tete.length > 1 && !e.revote) return maj({ ...e, candidats: tete, revote: true, titre: 'Égalité ! On revote' });
      return JEUX[salle.jeu].apresVote(K.hasard(tete));
    }

    if (e.phase === 'question') {
      const r = salle.reponses || {};
      const presents = e.joueurs.filter(id => salle.joueurs[id]);
      if (presents.length && presents.every(id => r[id])) corriger();
      return;
    }

    if (e.phase === 'dessin') {
      const t = traits.find(x => x.pos === e.pos && x.pid === e.ordre[e.pos]);
      const absent = !salle.joueurs[e.ordre[e.pos]];
      if (!t && !absent) return;
      traite = cle;
      if (e.pos + 1 >= e.ordre.length) return lancerVote(e.joueurs.filter(id => salle.joueurs[id]), 'Qui est l\'imposteur ?');
      return maj({ ...e, pos: e.pos + 1 });
    }
  }

  /* ---------- Affichage ---------- */
  function afficher() {
    if (!salle || !scene) return;
    const html = vue();
    if (html === dernier) return;
    dernier = html;
    const valeurs = {};
    scene.querySelectorAll('input[id]').forEach(i => { valeurs[i.id] = i.value; });
    const focus = document.activeElement?.id;
    const vu = scene.querySelector('.carte-mot.vu');
    scene.innerHTML = `<div class="ecran">${html}</div>`;
    const ecranCle = (salle.etat?.phase || '') + (salle.etat?.n ?? '');
    if (ecranCle !== derniereCle) { derniereCle = ecranCle; scrollTo(0, 0); }
    for (const id in valeurs) { const i = scene.querySelector('#' + id); if (i) i.value = valeurs[id]; }
    if (focus) scene.querySelector('#' + focus)?.focus();
    if (vu) scene.querySelector('.carte-mot')?.classList.add('vu');
    apres();
  }

  function pas(k, label, val, suffixe = '') {
    return `<div class="reglage"><span>${label}</span><div class="pas"><button type="button" data-a="reg" data-k="${k}" data-d="-1" aria-label="Moins">−</button><output>${val}${suffixe}</output><button type="button" data-a="reg" data-k="${k}" data-d="1" aria-label="Plus">+</button></div></div>`;
  }

  function vue() {
    const e = salle.etat || { phase: 'salon' };
    const jeu = JEUX[salle.jeu] || JEUX.infiltre;
    const liste = ids();
    const fermer = `<div class="duo"><button class="gros" data-a="rejouer" type="button">Rejouer</button><button class="gros clair" data-a="salon" type="button">Changer de jeu</button></div>`;

    switch (e.phase) {
      case 'salon': {
        const lj = liste.map(id => `<li class="${salle.joueurs[id].co === false ? 'absent' : ''}" style="--c:${couleur(id)}">${nom(id)}${id === salle.hote ? ' <small>hôte</small>' : ''}${id === moi ? ' <small>vous</small>' : ''}</li>`).join('');
        return `
          <p class="etiquette">Code de la salle</p>
          <p class="code-salle">${code}</p>
          <button class="gros clair" data-a="inviter" type="button">Inviter</button>
          <ul class="presents">${lj}</ul>
          ${hote() ? `
            <h3>Choisir un jeu</h3>
            <div class="pions">${Object.entries(JEUX).map(([id, j]) => `<button type="button" class="pion ${salle.jeu === id ? 'choisi' : ''}" data-a="jeu" data-id="${id}">${j.nom}</button>`).join('')}</div>
            ${jeu.reglages(liste.length)}
            <button class="gros large" data-a="lancer" type="button" ${liste.length < jeu.min ? 'disabled' : ''}>${liste.length < jeu.min ? `Il faut ${jeu.min} joueurs` : 'Lancer la partie'}</button>`
          : `<p>Jeu choisi : <b>${jeu.nom}</b></p><p class="attente">${nom(salle.hote)} va lancer la partie…</p>`}`;
      }

      case 'parole': {
        const mort = !e.vivants.includes(moi);
        return `
          <h3>Manche ${e.manche}</h3>
          ${mort ? '<p class="attente">Vous êtes éliminé. Profitez du spectacle.</p>' : carte()}
          <p>Chacun décrit son mot en un mot ou une courte phrase, dans cet ordre.</p>
          <ol class="ordre">${e.ordre.map(id => `<li>${nom(id)}</li>`).join('')}</ol>
          ${hote() ? '<button class="gros large" data-a="au-vote" type="button">Passer au vote</button>' : `<p class="attente">${nom(salle.hote)} lancera le vote.</p>`}`;
      }

      case 'dessin': {
        const cur = e.ordre[e.pos];
        const tour = Math.floor(e.pos / (e.ordre.length / e.tours)) + 1;
        return `
          <p class="tour-de"><span class="pastille" style="background:${couleur(cur)}"></span>${cur === moi ? '<b>À vous de dessiner</b>' : `À <b>${nom(cur)}</b> de dessiner`} · tour ${tour}/${e.tours}</p>
          <canvas id="toile" class="toile"></canvas>
          ${cur === moi ? `<div class="duo"><button class="gros clair" data-a="effacer" type="button" id="eff">Effacer</button><button class="gros" data-a="valider" type="button" id="val">Valider le trait</button></div>
            <p class="aide">Un seul trait, sans lever le doigt.</p>` : ''}
          ${carte()}`;
      }

      case 'chrono':
        return `
          ${carte()}
          <p><b>${nom(e.premier)}</b> pose la première question.</p>
          <div class="chrono" id="ch">–:––</div>
          ${hote() ? '<button class="gros large" data-a="au-vote" type="button">Voter maintenant</button>' : ''}`;

      case 'vote': {
        const v = salle.votes || {};
        const votants = e.votants.filter(id => salle.joueurs[id]);
        const reste = votants.filter(id => !v[id]);
        const suivi = `<p class="attente">${reste.length ? `En attente de ${reste.map(nom).join(', ')}` : 'Dépouillement…'}</p>`;
        const clore = hote() && reste.length && Object.keys(v).length ? '<button class="lien-btn" data-a="clore" type="button">Clore le vote sans les retardataires</button>' : '';
        if (!votants.includes(moi)) return `<h3>${K.esc(e.titre)}</h3><p>Vous ne votez pas cette fois.</p>${suivi}${clore}`;
        if (v[moi]) return `<h3>${K.esc(e.titre)}</h3><p>Vous avez désigné <b>${nom(v[moi])}</b>.</p>${suivi}${clore}`;
        return `
          <h3>${K.esc(e.titre)}</h3>
          <p>Débattez, puis désignez un joueur.</p>
          <div class="pions">${e.candidats.filter(id => id !== moi && salle.joueurs[id]).map(id => `<button type="button" class="pion" data-a="choix" data-id="${id}">${nom(id)}</button>`).join('')}</div>
          <button class="gros large" data-a="voter" id="k-conf" type="button" disabled>Choisissez un joueur</button>
          ${suivi}${clore}`;
      }

      case 'resultat':
        return `
          <p class="nom-geant">${nom(e.elimine)}</p>
          <p class="role role-${e.role}">était ${LIBELLE[e.role]}</p>
          ${e.rate ? '<p>Et le mot lui a échappé.</p>' : ''}
          ${hote() ? '<button class="gros large" data-a="continuer" type="button">Continuer</button>' : `<p class="attente">${nom(salle.hote)} va continuer.</p>`}`;

      case 'devine': {
        const d = salle.devine;
        const titre = `<p class="nom-geant">${nom(e.qui)}</p><p>${K.esc(e.consigne)}</p>`;
        if (!d) {
          if (e.qui === moi) return titre + `
            <label for="devine" class="etiq">Votre proposition</label>
            <input id="devine" class="champ" maxlength="40" autocomplete="off" placeholder="Le mot">
            <button class="gros large" data-a="deviner" type="button">Proposer</button>`;
          return titre + `<p class="attente">Il réfléchit…</p>`;
        }
        const bon = hote() && norm(d) === norm(jeu.motCherche());
        return titre + `<p class="etiquette">Proposition</p><p class="mot">${K.esc(d)}</p>
          ${hote() ? `${bon ? '<p>C\'est exactement le mot.</p>' : ''}<div class="duo"><button class="gros" data-a="juge" data-ok="1" type="button">Trouvé</button><button class="gros clair" data-a="juge" data-ok="0" type="button">Raté</button></div>`
          : `<p class="attente">${nom(salle.hote)} tranche…</p>`}`;
      }

      case 'question': {
        const r = salle.reponses || {};
        const mien = r[moi];
        const joue = e.joueurs.includes(moi);
        const nb = e.joueurs.filter(id => r[id]).length;
        return `
          <p class="etiquette">${K.esc(e.c)} · Question ${e.i + 1}/${e.total}</p>
          <p class="question">${K.esc(e.q)}</p>
          <div class="jauge"><i id="jauge"></i></div>
          <div class="reponses">${e.choix.map((t, k) => `<button type="button" class="rep r${k} ${mien?.k === k ? 'choisi' : ''}" data-a="repondre" data-k="${k}" ${mien || !joue ? 'disabled' : ''}><b>${'ABCD'[k]}</b><span>${K.esc(t)}</span></button>`).join('')}</div>
          <p class="attente">${mien ? 'Réponse enregistrée. ' : ''}${nb}/${e.joueurs.length} réponses</p>`;
      }

      case 'correction': {
        const mine = e.choisis?.[moi];
        const g = e.gains?.[moi];
        const dernier = e.i + 1 >= e.total;
        return `
          <p class="etiquette">${K.esc(e.c)} · Question ${e.i + 1}/${e.total}</p>
          <p class="question">${K.esc(e.q)}</p>
          <div class="reponses">${e.choix.map((t, k) => `<div class="rep r${k} ${k === e.bonne ? 'bonne' : 'fausse'} ${mine === k ? 'choisi' : ''}"><b>${k === e.bonne ? '✓' : 'ABCD'[k]}</b><span>${K.esc(t)}</span><i>${e.compte?.[k] || 0}</i></div>`).join('')}</div>
          ${e.joueurs.includes(moi) ? `<p class="gain ${g ? 'ok' : ''}">${g ? `+${g} points` : mine == null ? 'Pas de réponse' : 'Raté'}</p>` : ''}
          ${classementHtml(classement(e.joueurs), 5)}
          ${hote() ? `<button class="gros large" data-a="suivante" type="button">${dernier ? 'Voir le classement final' : 'Question suivante'}</button>` : `<p class="attente">${nom(salle.hote)} passe à la suite.</p>`}`;
      }

      case 'fin':
        return `
          <p class="victoire">${K.esc(e.titre)}</p>
          ${e.classement ? `<ol class="classement final">${e.classement.map(c => `<li class="${c.id === moi ? 'moi' : ''}"><span>${K.esc(c.nom)}</span><b>${c.pts}</b></li>`).join('')}</ol>` : ''}
          ${(e.lignes || []).map(l => `<p>${K.esc(l)}</p>`).join('')}
          ${e.bilan ? `<ul class="bilan">${e.bilan.map(b => `<li class="${b.mort ? 'mort' : ''}"><span>${K.esc(b.nom)}</span><b class="${b.imp ? 'role-inf' : ''}">${K.esc(b.role)}</b></li>`).join('')}</ul>` : ''}
          ${hote() ? fermer : `<p class="attente">${nom(salle.hote)} va relancer.</p>`}`;
    }
    return '<p class="attente">Chargement…</p>';
  }

  /* Après chaque affichage : dessin, chrono, vote en cours */
  function apres() {
    clearInterval(minuteur);
    const e = salle.etat || {};
    if (e.phase === 'dessin') { monTrait = null; brancherToile(e); }
    if (e.phase === 'chrono') {
      let bip = -1;
      const tic = () => {
        const reste = Math.max(0, Math.ceil((e.fin - maintenant()) / 1000));
        const ch = $('#ch');
        if (ch) { ch.textContent = `${Math.floor(reste / 60)}:${String(reste % 60).padStart(2, '0')}`; ch.classList.toggle('urgent', reste <= 10); }
        if (reste <= 10 && reste > 0 && reste !== bip) { bip = reste; K.son(1000, 0.05); }
        if (reste <= 0) {
          clearInterval(minuteur);
          K.son(440, 0.6, 'sawtooth', 0.25);
          if (hote() && salle.etat.phase === 'chrono') lancerVote(e.joueurs.filter(id => salle.joueurs[id]), 'Temps écoulé : qui est l\'imposteur ?');
        }
      };
      tic();
      minuteur = setInterval(tic, 250);
    }
    if (e.phase === 'question') {
      let bip = -1;
      const tic = () => {
        const total = e.fin - e.debut;
        const reste = Math.max(0, e.fin - maintenant());
        const j = $('#jauge');
        if (j) { j.style.width = Math.min(100, reste / total * 100) + '%'; j.classList.toggle('urgent', reste < 5000); }
        const sec = Math.ceil(reste / 1000);
        if (sec <= 3 && sec > 0 && sec !== bip) { bip = sec; K.son(1000, 0.05); }
        if (reste <= 0) {
          clearInterval(minuteur);
          if (hote() && salle.etat.phase === 'question') setTimeout(corriger, 600);
        }
      };
      tic();
      minuteur = setInterval(tic, 100);
    }
    if (e.phase === 'vote' && choixVote) {
      const b = scene.querySelector(`.pion[data-id="${choixVote}"]`);
      if (b) choisir(b); else choixVote = null;
    }
  }

  /* ---------- Toile de dessin ---------- */
  function brancherToile(e) {
    const toile = $('#toile');
    if (!toile) return;
    const c = toile.getContext('2d');
    const dpr = devicePixelRatio || 1;
    const w = toile.clientWidth;
    toile.width = w * dpr; toile.height = w * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    peindre();
    if (e.ordre[e.pos] !== moi) return;
    const point = ev => { const b = toile.getBoundingClientRect(); return [+((ev.clientX - b.left) / b.width).toFixed(3), +((ev.clientY - b.top) / b.height).toFixed(3)]; };
    let trace = false;
    toile.addEventListener('pointerdown', ev => {
      if (envoye === salle.etat.n) return;
      if (monTrait) return Ludik.toast('Un seul trait : effacez-le pour recommencer.');
      trace = true;
      toile.setPointerCapture(ev.pointerId);
      monTrait = { pid: moi, pos: e.pos, c: couleur(moi), p: [point(ev)] };
      peindre();
    });
    toile.addEventListener('pointermove', ev => { if (trace) { monTrait.p.push(point(ev)); peindre(); } });
    const lever = () => { trace = false; };
    toile.addEventListener('pointerup', lever);
    toile.addEventListener('pointercancel', lever);
  }

  function peindre() {
    const toile = $('#toile');
    if (!toile) return;
    const c = toile.getContext('2d');
    const w = toile.clientWidth;
    c.clearRect(0, 0, w, w);
    for (const t of [...traits, monTrait].filter(Boolean)) {
      c.strokeStyle = t.c; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round';
      c.beginPath();
      t.p.forEach(([x, y], i) => i ? c.lineTo(x * w, y * w) : c.moveTo(x * w, y * w));
      if (t.p.length === 1) c.lineTo(t.p[0][0] * w + 0.1, t.p[0][1] * w);
      c.stroke();
    }
  }

  /* ---------- Actions ---------- */
  function choisir(b) {
    scene.querySelectorAll('.pion[data-a=choix]').forEach(x => x.classList.toggle('choisi', x === b));
    choixVote = b.dataset.id;
    const c = $('#k-conf');
    c.disabled = false;
    c.textContent = `Désigner ${salle.joueurs[choixVote]?.nom ?? ''}`;
  }

  const ACTIONS = {
    retourner: b => b.classList.toggle('vu'),
    inviter: async () => {
      const url = location.origin + location.pathname + '#' + code;
      const texte = `Rejoins ma salle Ludik : code ${code}`;
      try {
        if (navigator.share) await navigator.share({ title: 'Ludik', text: texte, url });
        else { await navigator.clipboard.writeText(`${texte}\n${url}`); Ludik.toast('Lien copié.'); }
      } catch {}
    },
    jeu: b => refSalle.update({ jeu: b.dataset.id }),
    reg: b => {
      const k = b.dataset.k, d = +b.dataset.d;
      reg[k] += d;
      if (k === 'duree') reg.duree = Math.min(10, Math.max(1, reg.duree));
      if (k === 'imp') reg.imp = Math.min(2, Math.max(1, reg.imp));
      if (k === 'inf') reg.inf = Math.max(1, reg.inf);
      if (k === 'nbq') reg.nbq = Math.min(30, Math.max(5, reg.nbq + d * 4));
      if (k === 'temps') reg.temps = Math.min(TEMPS.length - 1, Math.max(0, reg.temps));
      dernier = ''; afficher();
    },
    amn: () => { reg.amn = !reg.amn; dernier = ''; afficher(); },
    lancer: () => {
      const liste = ids().filter(id => salle.joueurs[id].co !== false);
      const jeu = JEUX[salle.jeu];
      if (liste.length < jeu.min) return Ludik.toast(`Il faut ${jeu.min} joueurs connectés.`);
      choixVote = null;
      jeu.lancer(liste);
    },
    'au-vote': () => {
      const e = salle.etat;
      if (e.phase === 'parole') return lancerVote(e.vivants.filter(id => salle.joueurs[id]), 'Qui éliminer ?');
      lancerVote(e.joueurs.filter(id => salle.joueurs[id]), 'Qui est l\'imposteur ?');
    },
    choix: choisir,
    voter: () => {
      if (!choixVote) return;
      refSalle.child('votes/' + moi).set(choixVote);
      choixVote = null;
    },
    effacer: () => { monTrait = null; peindre(); },
    valider: () => {
      if (!monTrait || monTrait.p.length < 2) return Ludik.toast('Tracez d\'abord votre trait.');
      envoye = salle.etat.n;
      refTraits.push(monTrait);
      const b = scene.querySelector('.duo');
      if (b) b.outerHTML = '<p class="attente">Trait envoyé.</p>';
    },
    deviner: () => {
      const v = $('#devine')?.value.trim();
      if (!v) return;
      refSalle.child('devine').set(v);
    },
    clore: () => reagir(true),
    repondre: b => {
      const e = salle.etat;
      if (e.phase !== 'question' || salle.reponses?.[moi] || maintenant() > e.fin) return;
      scene.querySelectorAll('.rep').forEach(x => { x.disabled = true; x.classList.toggle('choisi', x === b); });
      refSalle.child('reponses/' + moi).set({ k: +b.dataset.k, t: maintenant() });
    },
    suivante: () => {
      const e = salle.etat;
      if (e.i + 1 < e.total) return question(e.i + 1);
      const cl = classement(e.joueurs);
      maj({ phase: 'fin', titre: cl[0].pts ? `${cl[0].nom} gagne` : 'Personne ne marque', classement: cl, lignes: [] });
    },
    cat: () => { reg.cat = (reg.cat + 1) % CATS().length; dernier = ''; afficher(); },
    juge: b => JEUX[salle.jeu].apresDevine(b.dataset.ok === '1'),
    continuer: () => JEUX[salle.jeu].continuer(),
    rejouer: () => { refTraits.remove(); ACTIONS.lancer(); },
    salon: () => { refTraits.remove(); maj({ phase: 'salon' }, { secrets: null, prive: null, scores: null }); },
  };

  function clic(e) {
    const b = e.target.closest('[data-a]');
    if (!b || b.disabled || !salle) return;
    ACTIONS[b.dataset.a]?.(b);
  }

  scene = null;
}
