/* Ludik — Imposteur chrono : questions et réponses contre la montre. */
{
  const K = Ludik.kit;

  Ludik.ajouterJeu({
    id: 'imposteur-chrono', nom: 'Imposteur chrono', accroche: 'Questions, réponses, et la montre qui tourne.',
    min: 3, couleur: '#141210', texte: '#ffd23f', lancer,
  });

  let minuteur = null;
  const arret = () => clearInterval(minuteur);

  function lancer(scene, noms, quitter) {
    arret();
    const fmt = m => `${m} min`;
    const maxImp = noms.length >= 7 ? 2 : 1;
    const r = K.ecran(scene, `
      <h3>Réglages</h3>
      <div class="reglage"><span>Durée</span>${K.pasHtml('duree', 3, fmt)}</div>
      ${maxImp > 1 ? `<div class="reglage"><span>Imposteurs</span>${K.pasHtml('imp', 1)}</div>` : ''}
      <p class="aide">Tous connaissent le mot, sauf l'imposteur. À tour de rôle, posez une question sur le mot à qui vous voulez, sans jamais le dire. Quand le temps est écoulé, on vote.</p>
      <button class="gros" id="go" type="button">Distribuer</button>`);
    const duree = K.pas(r, 'duree', { val: 3, min: 1, max: 10, fmt });
    const imp = maxImp > 1 ? K.pas(r, 'imp', { val: 1, min: 1, max: maxImp }) : { val: 1 };
    K.clic(r, '#go', () => partie(duree.val, imp.val));

    function partie(minutes, nbImp) {
      const { cat, mot } = Ludik.motSecret();
      const imps = K.melanger(noms).slice(0, nbImp);
      const rejouer = () => { arret(); lancer(scene, noms, quitter); };

      K.distribuer(scene, noms, nom => imps.includes(nom)
        ? `<p class="etiquette">Ton rôle</p><p class="mot">Imposteur</p><p>Catégorie : <b>${cat}</b>. Fonds-toi dans la masse.</p>`
        : `<p class="etiquette">Catégorie : ${cat}</p><p class="mot">${K.esc(mot)}</p><p>Ne le dis jamais. Débusque l'imposteur.</p>`, chrono);

      function chrono() {
        let reste = minutes * 60, pause = false;
        const r = K.ecran(scene, `
          <p><b>${K.esc(K.hasard(noms))}</b> pose la première question.</p>
          <div class="chrono" id="ch"></div>
          <div class="duo">
            <button class="gros clair" id="pause" type="button">Pause</button>
            <button class="gros" id="vote" type="button">Voter</button>
          </div>`);
        const ch = r.querySelector('#ch');
        const aff = () => { ch.textContent = `${Math.floor(reste / 60)}:${String(reste % 60).padStart(2, '0')}`; ch.classList.toggle('urgent', reste <= 10); };
        aff();
        K.son(880, 0.1);
        minuteur = setInterval(() => {
          if (pause) return;
          reste--;
          aff();
          if (reste <= 10 && reste > 0) K.son(1000, 0.05);
          if (reste <= 0) { arret(); K.son(440, 0.6, 'sawtooth', 0.25); voter(); }
        }, 1000);
        K.clic(r, '#pause', e => { pause = !pause; e.currentTarget.textContent = pause ? 'Reprendre' : 'Pause'; });
        K.clic(r, '#vote', () => { arret(); voter(); });
      }

      function voter() {
        K.vote(scene, noms, { titre: 'Temps écoulé', aide: nbImp > 1 ? 'Désignez l\'un des imposteurs.' : 'Qui est l\'imposteur ?' }, accuse => {
          const qui = `<p>${nbImp > 1 ? 'Les imposteurs étaient' : "L'imposteur était"} <b>${imps.map(K.esc).join(' et ')}</b>.</p>`;
          if (!imps.includes(accuse)) return fin("Victoire de l'imposture", `<p>${K.esc(accuse)} était innocent.</p>` + qui);
          const r = K.ecran(scene, `
            <p class="nom-geant">${K.esc(accuse)}</p><p class="role role-inf">était imposteur</p>
            <p>Dernière chance : qu'il propose le mot à voix haute.</p>
            <button class="gros" id="rev" type="button">Révéler le mot</button>`);
          K.clic(r, '#rev', () => {
            const r2 = K.ecran(scene, `<p class="etiquette">Le mot était</p><p class="mot">${K.esc(mot)}</p>
              <div class="duo"><button class="gros" id="ok" type="button">Trouvé</button><button class="gros clair" id="ko" type="button">Raté</button></div>`);
            K.clic(r2, '#ok', () => fin("Victoire de l'imposture", `<p>Démasqué, mais le mot a été trouvé.</p>` + qui));
            K.clic(r2, '#ko', () => fin('Les enquêteurs gagnent', qui));
          });
        });
      }

      function fin(titre, texte) {
        K.fin(scene, { titre, texte: texte + `<p>Le mot : <b>${K.esc(mot)}</b> (${cat})</p>`, rejouer, quitter });
      }
    }
    return arret;
  }
}
