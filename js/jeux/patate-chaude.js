/* Ludik — Patate chaude : un mot du thème, on passe, et gare au boum. */
{
  const K = Ludik.kit;
  const THEMES = [
    'Un pays', 'Un fruit ou un légume', 'Une marque', 'Un prénom qui commence par M', 'Un animal de la ferme',
    'Un métier', 'Un objet de la cuisine', 'Un film', 'Un chanteur ou une chanteuse', 'Un sport',
    'Une ville de France', 'Un mot qui finit par « tion »', 'Un super-héros', 'Une couleur', 'Un instrument de musique',
    'Une boisson', 'Ce qu\'on emporte en vacances', 'Un mot qui contient « ou »', 'Un dessert', 'Un vêtement',
    'Une capitale', 'Un fromage', 'Un objet rouge', 'Un animal marin', 'Un jeu de société',
    'Une partie du corps', 'Un personnage de dessin animé', 'Un cocktail', 'Une émission de télé', 'Un mot anglais utilisé en français',
    'Un prénom qui finit par « e »', 'Une excuse pour être en retard', 'Un truc qu\'on trouve dans un sac à main', 'Une insulte gentille', 'Un plat de grand-mère',
    'Une chose qui colle', 'Un mot qui rime avec « soirée »', 'Un animal qui vole', 'Une marque de voiture', 'Un mot de cinq lettres',
  ];

  Ludik.ajouterJeu({
    id: 'patate-chaude', nom: 'Patate chaude', accroche: 'Un mot, on passe. Le dernier qui la tient a perdu.',
    min: 2, couleur: '#ff8a1f', texte: '#141210', lancer,
  });

  let horloge = null;
  const arret = () => clearTimeout(horloge);

  function lancer(scene, noms, quitter) {
    arret();
    const scores = Object.fromEntries(noms.map(n => [n, 0]));
    const theme = K.pioche(THEMES);
    manche();

    function manche() {
      const t = theme();
      const r = K.ecran(scene, `
        <p class="etiquette">Thème</p>
        <p class="mot">${t}</p>
        <p class="aide">Dites un mot du thème, puis passez le téléphone à votre voisin. Pas de répétition, pas d'hésitation. Personne ne sait quand ça explose.</p>
        <button class="gros geant" id="go" type="button">Allumer la mèche</button>`);
      K.clic(r, '#go', () => meche(t));
    }

    function meche(t) {
      const total = 20000 + Math.random() * 40000;
      const debut = Date.now();
      const r = K.ecran(scene, `
        <p class="etiquette">${t}</p>
        <button class="patate" id="passe" type="button"><span>Passe !</span></button>`);
      const btn = r.querySelector('#passe');
      K.clic(r, '#passe', () => { btn.classList.remove('saute'); void btn.offsetWidth; btn.classList.add('saute'); });
      const tic = () => {
        const ecoule = Date.now() - debut;
        if (ecoule >= total) return boum();
        K.son(ecoule / total > 0.7 ? 1200 : 900, 0.03);
        horloge = setTimeout(tic, Math.max(110, 650 * (1 - ecoule / total)));
      };
      tic();
    }

    function boum() {
      K.boum();
      K.vote(scene, noms, { titre: 'Boum !', aide: 'Qui tenait la patate ?', verbe: 'Perdu pour' }, perdant => {
        scores[perdant]++;
        const tri = Object.entries(scores).sort((a, b) => b[1] - a[1]);
        const max = Math.max(1, tri[0][1]);
        const r = K.ecran(scene, `
          <h3>Brûlures</h3>
          <ul class="scores">${tri.map(([n, s]) => `<li><span>${K.esc(n)}</span><i style="width:${s / max * 100}%"></i><b>${s}</b></li>`).join('')}</ul>
          <div class="duo">
            <button class="gros clair" id="q" type="button">Tablée</button>
            <button class="gros" id="m" type="button">Manche suivante</button>
          </div>`);
        K.clic(r, '#m', manche);
        K.clic(r, '#q', quitter);
      });
    }
    return arret;
  }
}
