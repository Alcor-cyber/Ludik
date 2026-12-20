/* Ludik — Action ou vérité */
{
  const K = Ludik.kit;
  const ACTIONS = [
    'Imite {autre} pendant 30 secondes, jusqu\'à ce que quelqu\'un devine.',
    'Parle avec un accent de ton choix jusqu\'à ton prochain tour.',
    'Fais une déclaration d\'amour passionnée à un objet de la pièce.',
    'Laisse {autre} écrire ton prochain statut sur un réseau social.',
    'Chante le refrain de la dernière chanson que tu as écoutée.',
    'Fais dix pompes. Ou essaie, au moins.',
    'Échange un vêtement avec {autre} jusqu\'à la fin de la partie.',
    'Raconte une blague. Si personne ne rit, tu bois une gorgée.',
    'Montre la dernière photo de ta galerie.',
    'Danse sans musique pendant 20 secondes.',
    'Fais le tour de la pièce en marchant comme un manchot.',
    'Appelle quelqu\'un et chante-lui joyeux anniversaire.',
    'Garde un glaçon dans ta main jusqu\'à ce qu\'il fonde. Ou abandonne avec dignité.',
    'Fais un compliment sincère à chaque joueur.',
    'Laisse {autre} te coiffer comme il veut.',
    'Parle uniquement en chuchotant jusqu\'à ton prochain tour.',
    'Mime ton film préféré, les autres doivent deviner.',
    'Fais une imitation de la personne à ta gauche.',
    'Invente un slogan publicitaire pour {autre}.',
    'Prends la pose de statue jusqu\'au tour suivant.',
    'Lis à voix haute le dernier message que tu as envoyé.',
    'Fais un discours de remerciement comme aux Oscars.',
    'Laisse le groupe choisir ton fond d\'écran pour la soirée.',
    'Raconte ta journée façon commentateur sportif.',
    'Fais deviner un animal uniquement avec des bruits.',
    'Termine chacune de tes phrases par « mon capitaine » jusqu\'à ton prochain tour.',
    'Fais un massage des épaules de 30 secondes à {autre}.',
    'Récite l\'alphabet à l\'envers. Bonne chance.',
    'Envoie un emoji au hasard au troisième contact de ta liste.',
    'Fais semblant d\'être un serveur et prends la commande de tout le monde.',
  ];
  const VERITES = [
    'Quel est ton plus gros mensonge à tes parents ?',
    'Qui, dans cette pièce, serait le pire colocataire ?',
    'Quelle est la chose la plus gênante dans ton historique de recherche ?',
    'As-tu déjà fait semblant d\'être malade pour éviter quelqu\'un ?',
    'Quel est ton plaisir coupable musical ?',
    'Quelle est la pire excuse que tu aies inventée ?',
    'Qui t\'a fait la meilleure première impression ici ?',
    'Quel est ton pire rendez-vous amoureux ?',
    'Quel talent caché as-tu ?',
    'As-tu déjà lu les messages de quelqu\'un en cachette ?',
    'Qu\'est-ce que tu n\'oserais jamais avouer à ta famille ?',
    'Quelle est ta plus grande peur, la vraie ?',
    'Quel surnom aurais-tu donné à {autre} en secret ?',
    'Quelle est la dernière chose qui t\'a fait pleurer ?',
    'Si tu devais échanger de vie avec quelqu\'un ici, qui ?',
    'Quelle est la pire chose que tu aies faite au travail ?',
    'As-tu déjà oublié le prénom de quelqu\'un en pleine conversation ?',
    'Quel est le cadeau le plus nul que tu aies reçu, et de qui ?',
    'Quelle habitude bizarre as-tu quand tu es seul ?',
    'Quelle célébrité te fait de l\'effet ?',
    'Qu\'as-tu pensé de {autre} la première fois ?',
    'Quelle est ta pire honte en soirée ?',
    'As-tu déjà été jaloux de quelqu\'un ici ?',
    'Quelle règle as-tu enfreinte récemment ?',
    'Quel est ton plus grand regret ?',
    'Quelle application ouvres-tu en premier le matin, et combien de temps y restes-tu ?',
    'Qu\'est-ce qu\'on dit de toi et qui est vrai, mais que tu nies ?',
    'Quelle est la chose la plus chère que tu aies cassée ?',
    'Quel est ton rêve le plus étrange dont tu te souviennes ?',
    'Si tu pouvais effacer un souvenir, lequel ?',
  ];

  Ludik.ajouterJeu({
    id: 'action-verite', nom: 'Action ou vérité', accroche: 'Le classique. Personne n\'y échappe.',
    min: 2, couleur: '#fffaf0', texte: '#141210', lancer,
  });

  function lancer(scene, noms, quitter) {
    const joueur = K.pioche(noms);
    const action = K.pioche(ACTIONS), verite = K.pioche(VERITES);
    suivant();

    function suivant() {
      const nom = joueur();
      const r = K.ecran(scene, `
        <p class="nom-geant">${K.esc(nom)}</p>
        <p class="consigne">Action ou vérité ?</p>
        <div class="duo">
          <button class="gros" id="a" type="button">Action</button>
          <button class="gros rose" id="v" type="button">Vérité</button>
        </div>`);
      const carte = (type, texte) => {
        const autres = noms.filter(n => n !== nom);
        const t = K.esc(texte).replace(/\{autre\}/g, () => `<b>${K.esc(K.hasard(autres) || 'quelqu\'un')}</b>`);
        const r2 = K.ecran(scene, `
          <p class="etiquette">${type} pour ${K.esc(nom)}</p>
          <p class="defi">${t}</p>
          <div class="duo">
            <button class="gros clair" id="q" type="button">Tablée</button>
            <button class="gros" id="s" type="button">Joueur suivant</button>
          </div>`);
        K.clic(r2, '#s', suivant);
        K.clic(r2, '#q', quitter);
      };
      K.clic(r, '#a', () => carte('Action', action()));
      K.clic(r, '#v', () => carte('Vérité', verite()));
    }
  }
}
