/* Ludik — Imposteur dessin : un trait chacun, l'imposteur ne connaît pas le mot. */
{
  const K = Ludik.kit;
  const COULEURS = ['#ff3c7d', '#2d5bff', '#141210', '#ff8a1f', '#16a34a', '#9333ea', '#e11d48', '#0891b2', '#a16207', '#64748b'];
  const TOURS = 2;

  Ludik.ajouterJeu({
    id: 'imposteur-dessin', nom: 'Imposteur dessin', accroche: 'Un trait chacun. L\'un d\'eux dessine à l\'aveugle.',
    min: 3, couleur: '#ff3c7d', texte: '#fff', lancer,
  });

  function lancer(scene, noms, quitter) {
    const r = K.ecran(scene, `
      <h3>Imposteur dessin</h3>
      <p class="aide">Tout le monde reçoit le même mot, sauf l'imposteur qui ne connaît que la catégorie. Chacun ajoute un seul trait au dessin, ${TOURS} tours de table. Puis on vote.</p>
      <button class="gros" id="go" type="button">Distribuer</button>`);
    K.clic(r, '#go', () => partie(scene, noms, quitter));
  }

  function partie(scene, noms, quitter) {
    const { cat, mot } = Ludik.motSecret();
    const imp = K.hasard(noms);
    const couleur = Object.fromEntries(noms.map((n, i) => [n, COULEURS[i % COULEURS.length]]));
    const rejouer = () => lancer(scene, noms, quitter);

    K.distribuer(scene, noms, nom => nom === imp
      ? `<p class="etiquette">Ton rôle</p><p class="mot">Imposteur</p><p>Catégorie : <b>${cat}</b>. Dessine sans te trahir.</p>`
      : `<p class="etiquette">Catégorie : ${cat}</p><p class="mot">${K.esc(mot)}</p><p>Un trait précis pour prouver que tu sais, assez vague pour ne pas aider l'imposteur.</p>`, dessin);

    function dessin() {
      const debut = Math.random() * noms.length | 0;
      const ordre = [];
      for (let t = 0; t < TOURS; t++) for (let i = 0; i < noms.length; i++) ordre.push(noms[(debut + i) % noms.length]);
      const traits = [];
      let pos = 0, actuel = null;

      const r = K.ecran(scene, `
        <p class="tour-de" id="qui"></p>
        <canvas id="toile" class="toile"></canvas>
        <div class="duo">
          <button class="gros clair" id="eff" type="button">Effacer</button>
          <button class="gros" id="ok" type="button">Valider</button>
        </div>`);
      const toile = r.querySelector('#toile');
      const c = toile.getContext('2d');

      function taille() {
        const dpr = devicePixelRatio || 1;
        const w = toile.clientWidth;
        toile.width = w * dpr; toile.height = w * dpr;
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        peindre();
      }
      function peindre() {
        const w = toile.clientWidth;
        c.clearRect(0, 0, w, w);
        for (const t of [...traits, actuel].filter(Boolean)) {
          c.strokeStyle = t.c; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round';
          c.beginPath();
          t.p.forEach(([x, y], i) => i ? c.lineTo(x * w, y * w) : c.moveTo(x * w, y * w));
          if (t.p.length === 1) c.lineTo(t.p[0][0] * w + 0.1, t.p[0][1] * w);
          c.stroke();
        }
      }
      function maj() {
        const nom = ordre[pos];
        r.querySelector('#qui').innerHTML = `<span class="pastille" style="background:${couleur[nom]}"></span>À <b>${K.esc(nom)}</b> · tour ${Math.floor(pos / noms.length) + 1}/${TOURS}`;
        r.querySelector('#ok').disabled = !actuel;
        r.querySelector('#eff').disabled = !actuel;
      }
      const point = e => { const b = toile.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; };
      let trace = false;
      toile.addEventListener('pointerdown', e => {
        if (actuel) return Ludik.toast('Un seul trait : effacez-le pour recommencer.');
        trace = true;
        toile.setPointerCapture(e.pointerId);
        actuel = { c: couleur[ordre[pos]], p: [point(e)] };
        peindre();
      });
      toile.addEventListener('pointermove', e => { if (trace) { actuel.p.push(point(e)); peindre(); } });
      const lever = () => { if (trace) { trace = false; maj(); } };
      toile.addEventListener('pointerup', lever);
      toile.addEventListener('pointercancel', lever);
      K.clic(r, '#eff', () => { actuel = null; peindre(); maj(); });
      K.clic(r, '#ok', () => {
        traits.push(actuel); actuel = null;
        if (++pos >= ordre.length) return voter(traits);
        maj();
      });
      const ro = new ResizeObserver(taille);
      ro.observe(toile);
      maj();
    }

    function voter() {
      K.vote(scene, noms, { titre: 'Qui est l\'imposteur ?', aide: 'Regardez bien les traits, débattez, puis votez.' }, accuse => {
        if (accuse !== imp) {
          return fin("L'imposteur gagne", `<p>${K.esc(accuse)} était innocent. L'imposteur était <b>${K.esc(imp)}</b>.</p>`);
        }
        const r = K.ecran(scene, `
          <p class="nom-geant">${K.esc(imp)}</p><p class="role role-inf">était l'imposteur</p>
          <p>Il peut encore gagner : qu'il propose le mot à voix haute.</p>
          <button class="gros" id="rev" type="button">Révéler le mot</button>`);
        K.clic(r, '#rev', () => {
          const r2 = K.ecran(scene, `<p class="etiquette">Le mot était</p><p class="mot">${K.esc(mot)}</p>
            <div class="duo"><button class="gros" id="ok" type="button">Trouvé</button><button class="gros clair" id="ko" type="button">Raté</button></div>`);
          K.clic(r2, '#ok', () => fin("L'imposteur gagne", `<p>Démasqué, mais il a trouvé le mot.</p>`));
          K.clic(r2, '#ko', () => fin('Les artistes gagnent', `<p>${K.esc(imp)} a été démasqué.</p>`));
        });
      });
    }

    function fin(titre, texte) {
      K.fin(scene, { titre, texte: texte + `<p>Le mot : <b>${K.esc(mot)}</b> (${cat})</p>`, rejouer, quitter });
    }
  }
}
