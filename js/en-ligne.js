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
  const reg = { inf: 1, amn: false, duree: 3, imp: 1 };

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
    if (lire('ludik.salle') === 'TEST') ecrire('ludik.salle', null);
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
      } while ((c === 'TEST' || (await db.ref('salles/' + c + '/hote').get()).exists()) && ++essai < 10);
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
      if (c === 'TEST') return salleTest(nom);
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
    derniereCle = ''; dernier = ''; // une salle recréée (TEST) repart des mêmes numéros d'écran
    // Chaque ouverture de salle repart d'une partie neuve : rien ne survit de la précédente
    traite = null; choixVote = null; planifie.clear();
    Object.values(JEUX).forEach(j => j.reinit?.());
    let premiere = true, avant = null;
    if (c !== 'TEST') ecrire('ludik.salle', c); // la salle TEST reste secrète : jamais proposée au retour
    refSalle = db.ref('salles/' + c);
    refTraits = db.ref('traits/' + c);
    const moiRef = refSalle.child('joueurs/' + moi);
    const deja = (await moiRef.get()).val();
    await moiRef.update({ nom, t: deja?.t ?? firebase.database.ServerValue.TIMESTAMP, co: true });
    moiRef.child('co').onDisconnect().set(false);
    dernier = ''; salle = null; traits = [];
    scene = Ludik.ouvrirScene('', quitter, { appuiLong: true });
    scene.addEventListener('click', clic);
    refSalle.on('value', s => {
      salle = s.val();
      if (!salle || !salle.hote) { Ludik.toast('La salle a été fermée.'); return Ludik.fermer(); }
      if (!salle.joueurs?.[moi]) { Ludik.toast('Vous avez quitté la salle.'); return Ludik.fermer(); }
      const enJeu = !['salon', 'fin'].includes(salle.etat?.phase || 'salon');
      if (salle.hote === moi && enJeu) {
        // L'hôte rouvre la salle : nouvelle partie
        if (premiere) { premiere = false; avant = salle.joueurs; return arreter(null); }
        // Un joueur a quitté la salle : la partie s'arrête
        const partis = Object.keys(avant || {}).filter(id => !salle.joueurs[id]);
        if (partis.length) {
          const noms = partis.map(id => avant[id]?.nom || 'Un joueur');
          avant = salle.joueurs;
          return arreter(`${noms.join(' et ')} ${noms.length > 1 ? 'ont' : 'a'} quitté la salle : partie arrêtée.`);
        }
      }
      premiere = false; avant = salle.joueurs;
      afficher();
      if (salle.hote === moi) { reagir(); bots(); }
    });
    refTraits.on('value', s => {
      traits = Object.values(s.val() || {});
      peindre();
      if (salle?.hote === moi) reagir();
    });
  }

  /* Retour au salon, sans rien garder de la partie en cours */
  function arreter(message) {
    refTraits?.remove();
    return maj({ phase: 'salon', message }, { scores: null, cumul: null, jokers: null, bonus: null, prive: null, secrets: null });
  }

  function quitter() {
    clearInterval(minuteur);
    document.body.classList.remove('plateau');
    delete document.body.dataset.q;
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

  function classement(liste) {
    const sc = salle.scores || {};
    return [...liste].sort((a, b) => (sc[b] || 0) - (sc[a] || 0)).map(id => ({ id, nom: nomBrut(id), pts: sc[id] || 0 }));
  }
  // deltas : { id: points gagnés ou perdus } → score en vert ou rouge, avec un « +N / −N » qui gigote à côté
  // Les lignes partent de leur ancienne place (score d'avant) et glissent vers la nouvelle : on voit qui double qui
  const classementHtml = (cl, max = 99, deltas = {}, suspense = false) => {
    const avant = [...cl].sort((a, b) => (b.pts - (deltas[b.id] || 0)) - (a.pts - (deltas[a.id] || 0)));
    const n = Math.min(max, cl.length);
    return `<ol class="classement ${suspense ? 'suspense' : ''}">${cl.slice(0, max).map((c, i) => {
    const d = deltas[c.id] || 0, sens = d > 0 ? 'monte' : d < 0 ? 'baisse' : '';
    const dep = Math.min(max, avant.findIndex(x => x.id === c.id)) - i;
    const style = suspense ? ` style="--r:${n - 1 - i};--top:${(i <= 1 && n > 2 ? 0.9 : 0) + (i === 0 && n > 1 ? 1.4 : 0)}s"` : dep ? ` style="--dep:${dep}"` : '';
    return `<li class="${c.id === moi ? 'moi' : ''} ${sens} ${dep > 0 ? 'double' : dep < 0 ? 'double-par' : ''}"${style}><span>${K.esc(c.nom)}</span>${d ? `<em class="delta">${d > 0 ? '+' : '−'}${Math.abs(d)}</em>` : ''}<b>${c.pts}</b></li>`;
  }).join('')}</ol>`;
  };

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

    if (JEUX[salle.jeu]?.reagir?.(e)) return;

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
    const ph = salle.etat?.phase || '';
    const plateau = salle.jeu === 'quiz' && (ph.startsWith('q-') || ph === 'fin');
    document.body.classList.toggle('plateau', plateau);
    if (plateau) document.body.dataset.q = ph; else delete document.body.dataset.q;
    const html = vue();
    if (html === dernier) return;
    dernier = html;
    const valeurs = {};
    scene.querySelectorAll('input[id]').forEach(i => { valeurs[i.id] = i.value; });
    const focus = document.activeElement?.id;
    const vu = scene.querySelector('.carte-mot.vu');
    scene.innerHTML = `<div class="ecran">${html}</div>`;
    const ecranCle = (salle.etat?.phase || '') + (salle.etat?.n ?? '');
    if (ecranCle !== derniereCle) { derniereCle = ecranCle; scrollTo(0, 0); scene.firstElementChild.classList.add('neuf'); }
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
    const perso = jeu.vue?.(e);
    if (perso != null) return perso;
    const fermer = `<div class="duo"><button class="gros" data-a="rejouer" type="button">Rejouer</button><button class="gros clair" data-a="salon" type="button">Changer de jeu</button></div>`;

    switch (e.phase) {
      case 'salon': {
        const lj = liste.map(id => `<li class="${salle.joueurs[id].co === false ? 'absent' : ''}" style="--c:${couleur(id)}">${nom(id)}${id === salle.hote ? ' <small>hôte</small>' : ''}${id === moi ? ' <small>vous</small>' : ''}</li>`).join('');
        return `
          ${e.message ? `<p class="alerte">${K.esc(e.message)}</p>` : ''}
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
    JEUX[salle.jeu]?.apres?.(e);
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
    juge: b => JEUX[salle.jeu].apresDevine(b.dataset.ok === '1'),
    continuer: () => JEUX[salle.jeu].continuer(),
    rejouer: () => { refTraits.remove(); ACTIONS.lancer(); },
    salon: () => { refTraits.remove(); maj({ phase: 'salon' }, { secrets: null, prive: null, scores: null, jokers: null, bonus: null }); },
  };

  function clic(e) {
    const b = e.target.closest('[data-a]');
    if (!b || b.disabled || !salle) return;
    (ACTIONS[b.dataset.a] || JEUX[salle.jeu]?.actions?.[b.dataset.a])?.(b);
  }

  /* ---------- Salle TEST : vous êtes l'hôte, trois bots jouent avec vous ---------- */
  const BOTS = ['Bot Gaston', 'Bot Lucette', 'Bot Firmin'];
  async function salleTest(nomHote) {
    await db.ref('salles/TEST').set({
      hote: moi, test: true, cree: firebase.database.ServerValue.TIMESTAMP, jeu: 'quiz', etat: { phase: 'salon', n: 0 },
      joueurs: Object.fromEntries(BOTS.map((b, i) => ['bot' + i, { nom: b, t: 9e12 + i, co: true, bot: true }])),
    });
    await db.ref('traits/TEST').remove();
    planifie.clear();
    entrer('TEST', nomHote);
  }

  const planifie = new Set();
  const entre = (a, b) => a + Math.random() * (b - a);
  function gribouillis() {
    let x = entre(.2, .8), y = entre(.2, .8);
    return Array.from({ length: 14 }, () => {
      x = Math.min(.92, Math.max(.08, x + entre(-.08, .08)));
      y = Math.min(.92, Math.max(.08, y + entre(-.08, .08)));
      return [+x.toFixed(3), +y.toFixed(3)];
    });
  }

  /* Les bots jouent depuis le téléphone de l'hôte */
  function bots() {
    if (!salle?.test) return;
    const e = salle.etat || {};
    const plus = (cle, delai, fn) => {
      const k = e.n + ':' + cle;
      if (planifie.has(k)) return;
      planifie.add(k);
      setTimeout(() => { if (salle?.etat?.n === e.n) fn(); }, Math.max(300, delai));
    };
    for (const b of Object.keys(salle.joueurs || {}).filter(id => salle.joueurs[id].bot)) {
      if (e.phase === 'vote' && e.votants?.includes(b) && !salle.votes?.[b]) {
        plus(b, entre(1500, 4000), () => refSalle.child('votes/' + b).set(K.hasard(e.candidats.filter(x => x !== b && salle.joueurs[x]))));
      }
      if (e.phase === 'devine' && e.qui === b && !salle.devine) {
        plus(b, 2500, () => refSalle.child('devine').set(K.hasard(['Aucune idée', 'Le chat', 'Fromage', 'Paris', 'Une chaise'])));
      }
      if (e.phase === 'dessin' && e.ordre[e.pos] === b) {
        plus(b, entre(1200, 2500), () => refTraits.push({ pid: b, pos: e.pos, c: couleur(b), p: gribouillis() }));
      }
      if (e.phase === 'q-mini-intro' && e.joueurs.includes(b) && !salle.reponses?.[b]) {
        plus(b, entre(800, 2500), () => refSalle.child('reponses/' + b).set({ ok: 1 }));
      }
      if (e.phase === 'q-entracte' && e.joueurs.includes(b) && !salle.reponses?.[b]) {
        plus(b, entre(2000, 6000), () => refSalle.child('reponses/' + b).set({ passe: 1 }));
      }
      if (e.phase === 'q-mini-gratte' && e.lots?.[b] && !salle.reponses?.[b]) {
        plus(b, entre(2500, 6000), () => refSalle.child('reponses/' + b).set({ gratte: 1 }));
      }
      if (e.phase === 'q-mini' && e.joueurs.includes(b) && !salle.reponses?.[b] && Ludik.quizMiniBot) {
        const x = Ludik.quizMiniBot(e);
        plus(b, e.debut - maintenant() + x.delai, () => refSalle.child('reponses/' + b).set({ v: x.v, txt: x.txt, ...(x.temps != null && { temps: x.temps }) }));
      }
      if (e.phase === 'q-jokers' && e.joueurs.includes(b) && !salle.reponses?.[b]) {
        plus(b, entre(1200, 5000), () => {
          const pris = salle.jokers?.[b] || {}, bonus = salle.bonus?.[b] || {};
          const joues = t => pris[t] ? (pris[t].n || 1) : 0;
          const libres = ['moitie', 'block', 'vol', 'x2'].filter(t => 1 + (bonus[t] || 0) - joues(t) > 0);
          if (libres.length && Math.random() < .35) {
            const t = K.hasard(libres), j = { g: e.g, t: maintenant(), n: joues(t) + 1 };
            if (t === 'block' || t === 'vol') j.cible = K.hasard(e.joueurs.filter(x => x !== b && salle.joueurs[x]));
            refSalle.child(`jokers/${b}/${t}`).set(j);
          }
          refSalle.child('reponses/' + b).set({ pret: 1 });
        });
      }
      if (e.phase === 'q-question' && e.joueurs.includes(b) && !salle.reponses?.[b]) {
        const min = Math.max(0, e.debut - maintenant()) + 800;
        const max = Math.min(min + 7000, e.fin - maintenant() - 300);
        plus(b, entre(min, Math.max(min, max)), () => {
          const bonne = salle.prive.qs[e.g].bonne;
          const k = Math.random() < .55 ? bonne : K.hasard([0, 1, 2, 3].filter(x => x !== bonne));
          refSalle.child('reponses/' + b).set({ k, t: maintenant() });
        });
      }
    }
  }

  /* ---------- Pour les jeux en ligne définis ailleurs (quiz.js) ---------- */
  Ludik.jeuEnLigne = (id, def) => { JEUX[id] = def; };
  Ludik.salleCtx = {
    get salle() { return salle; }, get moi() { return moi; }, get scene() { return scene; },
    maj, hote, nom, nomBrut, maintenant, classement, classementHtml,
    ecrire: (chemin, v) => refSalle.child(chemin).set(v),
    base: () => db, // pour les données hors salle (questions signalées)
    rafraichir: () => { dernier = ''; afficher(); },
    minuteur: (fn, ms = 100) => { clearInterval(minuteur); fn(); minuteur = setInterval(fn, ms); },
    arret: () => clearInterval(minuteur),
    premiere: cle => { if (traite === cle) return false; traite = cle; return true; },
    finBoutons: () => `<div class="duo"><button class="gros" data-a="rejouer" type="button">Rejouer</button><button class="gros clair" data-a="salon" type="button">Changer de jeu</button></div>`,
  };

  scene = null;
}
