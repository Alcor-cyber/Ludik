/* Ludik — Qui de nous ? On lit, on compte, on pointe. */
{
  const K = Ludik.kit;
  const CARTES = [
    'finira millionnaire', 'oubliera son propre anniversaire', 'se perdrait avec un GPS', 'survivrait le plus longtemps sur une île déserte',
    'deviendra célèbre pour une raison absurde', 'pleure devant les dessins animés', 'enverra un message à son ex ce soir',
    'arrivera en retard à son propre mariage', 'adopterait dix chats', 'se ferait arnaquer par téléphone',
    'connaît par cœur les paroles d\'une chanson ringarde', 'gagnerait un jeu télévisé', 'partirait vivre à l\'autre bout du monde sur un coup de tête',
    'mange en cachette la nuit', 'parle à ses plantes', 'finirait en prison pour une bêtise', 'raconte toujours la même histoire',
    'tomberait amoureux en vacances', 'garde des tickets de caisse depuis des années', 'ferait une chute ridicule en public',
    'deviendrait maire de son village', 'rirait à un enterrement', 'dépenserait tout son salaire en un week-end',
    'pourrait écrire un livre sur sa vie amoureuse', 'a le plus de photos de son assiette', 'ferait un excellent espion',
    'se réveillerait sans savoir où il est', 'serait le premier éliminé dans un film d\'horreur', 'chante sous la douche à tue-tête',
    'a déjà menti dans ce jeu', 'deviendrait influenceur', 'organiserait la meilleure fête', 'se fâcherait pour une partie de cartes',
    'a le pire goût musical', 'pourrait vivre sans téléphone une semaine', 'refuse toujours d\'avouer qu\'il a tort',
    'se marierait à Las Vegas', 'cache un talent secret', 'appelle sa mère tous les jours', 'ne sait pas cuire des pâtes',
    'garderait un secret jusqu\'à la tombe', 'ferait le meilleur parent', 'commencerait une bagarre dans un bar',
    'achèterait une voiture sur un coup de tête', 'est le plus mauvais perdant', 'connaît tous les potins',
  ];

  Ludik.ajouterJeu({
    id: 'qui-de-nous', nom: 'Qui de nous ?', accroche: 'On lit, on compte, on pointe du doigt.',
    min: 3, couleur: '#8ecbff', texte: '#141210', lancer,
  });

  let horloge = null;
  const arret = () => clearTimeout(horloge);

  function lancer(scene, noms, quitter) {
    arret();
    const carte = K.pioche(CARTES);
    suivante();

    function suivante() {
      const r = K.ecran(scene, `
        <p class="etiquette">Qui de nous…</p>
        <p class="defi">${carte()} ?</p>
        <p class="aide">Lisez la carte à voix haute. Au signal, chacun pointe quelqu'un du doigt. Le plus désigné boit, s'explique ou chante, au choix de la tablée.</p>
        <button class="gros geant" id="go" type="button">3, 2, 1…</button>`);
      K.clic(r, '#go', () => compte(3));
    }

    function compte(n) {
      const r = K.ecran(scene, `<p class="decompte">${n || 'Pointez !'}</p>
        ${n ? '' : `<div class="duo"><button class="gros clair" id="q" type="button">Tablée</button><button class="gros" id="s" type="button">Carte suivante</button></div>`}`);
      K.son(n ? 660 : 1100, n ? 0.1 : 0.35);
      if (n) horloge = setTimeout(() => compte(n - 1), 800);
      else { K.clic(r, '#s', suivante); K.clic(r, '#q', quitter); }
    }
    return arret;
  }
}
