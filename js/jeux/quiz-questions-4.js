/* Ludik — banque du Quiz, tome 4 : encore des questions difficiles.
   Même format : [difficulté, question, bonne réponse, mauvaise, mauvaise, mauvaise] */
{
  const T = (c, liste) => liste.forEach(([d, q, ...r]) => Ludik.QUIZ.push({ c, d, q, r }));

  T('Années 2000', [
    [3, 'Quel ouragan dévaste La Nouvelle-Orléans en 2005 ?', 'Katrina', 'Rita', 'Sandy', 'Wilma'],
    [3, 'En quelle année Facebook est-il fondé ?', '2004', '2002', '2006', '2005'],
    [3, 'Quel téléphone Apple est présenté pour la première fois en 2007 ?', 'L\'iPhone', 'L\'iPod Touch', 'L\'iPad', 'Le Newton'],
    [3, 'Qui remporte l\'élection présidentielle française de 2007 ?', 'Nicolas Sarkozy', 'Ségolène Royal', 'François Bayrou', 'Jacques Chirac'],
    [3, 'Quel candidat arrive au second tour de la présidentielle de 2002 face à Jacques Chirac ?', 'Jean-Marie Le Pen', 'Lionel Jospin', 'François Bayrou', 'Arlette Laguiller'],
    [3, 'Quelle banque américaine fait faillite en septembre 2008 ?', 'Lehman Brothers', 'Goldman Sachs', 'Bear Stearns', 'Morgan Stanley'],
    [3, 'En quelle année le Concorde effectue-t-il son dernier vol commercial ?', '2003', '2000', '2005', '2001'],
    [3, 'Quel site de partage de vidéos est racheté par Google en 2006 ?', 'YouTube', 'Dailymotion', 'Vimeo', 'MySpace'],
    [3, 'Qui gagne la première saison de « Star Academy » en France (2001) ?', 'Jenifer', 'Nolwenn Leroy', 'Mario', 'Grégory Lemarchal'],
    [3, 'En quelle année un tsunami dévaste-t-il les côtes de l\'océan Indien un 26 décembre ?', '2004', '2003', '2005', '2006'],
    [3, 'Quelle sonde de la NASA se pose sur Mars en 2004 avec sa jumelle Opportunity ?', 'Spirit', 'Curiosity', 'Pathfinder', 'Phoenix'],
    [3, 'Quel réseau social professionnel est lancé en 2003 ?', 'LinkedIn', 'Viadeo', 'Xing', 'Glassdoor'],
  ]);

  T('Années 90', [
    [3, 'Quel traité signé en 1992 crée l\'Union européenne ?', 'Le traité de Maastricht', 'Le traité de Rome', 'Le traité de Lisbonne', 'Le traité d\'Amsterdam'],
    [3, 'En quelle année Nelson Mandela est-il libéré de prison ?', '1990', '1989', '1994', '1992'],
    [3, 'En quelle année Hong Kong est-il rétrocédé à la Chine ?', '1997', '1999', '1995', '1984'],
    [3, 'Quel ordinateur d\'IBM bat Garry Kasparov aux échecs en 1997 ?', 'Deep Blue', 'Watson', 'AlphaZero', 'Deep Thought'],
    [3, 'Quel pays se sépare pacifiquement en deux le 1er janvier 1993 ?', 'La Tchécoslovaquie', 'La Yougoslavie', 'L\'URSS', 'La Belgique'],
    [3, 'En quelle année le Tamagotchi déferle-t-il dans les cours de récré françaises ?', '1997', '1993', '2000', '1995'],
    [3, 'Quel moteur de recherche est fondé en 1998 par Larry Page et Sergey Brin ?', 'Google', 'Yahoo!', 'AltaVista', 'Lycos'],
    [3, 'Quelle équipe la France bat-elle 3-0 en finale du Mondial 1998 ?', 'Le Brésil', 'L\'Italie', 'La Croatie', 'L\'Allemagne'],
  ]);

  T('Séries et télé', [
    [3, 'Dans « Game of Thrones », comment s\'appelle l\'épée d\'Arya Stark ?', 'Aiguille', 'Glace', 'Longclaw', 'Feunoyr'],
    [3, 'Dans « Kaamelott », qui joue le roi Arthur ?', 'Alexandre Astier', 'Franck Pitiot', 'Jean-Christophe Hembert', 'Thomas Cousseau'],
    [3, 'Quel personnage de « How I Met Your Mother » dit « Legendary » ?', 'Barney Stinson', 'Ted Mosby', 'Marshall Eriksen', 'Lily Aldrin'],
    [3, 'Dans « Lost », quel est le numéro de vol de l\'avion qui s\'écrase ?', 'Oceanic 815', 'Oceanic 316', 'Ajira 108', 'Pan Am 42'],
    [3, 'Dans « La Casa de Papel », quel est le nom du cerveau du braquage ?', 'Le Professeur', 'Berlin', 'Tokyo', 'Nairobi'],
    [3, 'Dans « Docteur House », comment s\'appelle le meilleur ami de House ?', 'Wilson', 'Foreman', 'Chase', 'Cuddy'],
    [3, 'Dans « Sherlock » (BBC), quel acteur joue le docteur Watson ?', 'Martin Freeman', 'Benedict Cumberbatch', 'Andrew Scott', 'Mark Gatiss'],
    [3, 'Quelle série d\'animation pour adultes se déroule à South Park, dans quel État ?', 'Le Colorado', 'Le Montana', 'L\'Utah', 'Le Wyoming'],
    [3, 'Dans « Squid Game », quel est le premier jeu mortel ?', '1, 2, 3, soleil', 'Le jeu des billes', 'Le tir à la corde', 'Le pont de verre'],
  ]);

  T('Corps humain', [
    [3, 'Quel est le plus petit os du corps humain ?', 'L\'étrier', 'Le marteau', 'L\'enclume', 'Le coccyx'],
    [3, 'Quel est le muscle le plus puissant du corps, relativement à sa taille ?', 'Le masséter', 'Le biceps', 'Le quadriceps', 'Le cœur'],
    [3, 'Combien de paires de chromosomes possède l\'être humain ?', '23', '22', '24', '46'],
    [3, 'Quel est le nom du plus long nerf du corps humain ?', 'Le nerf sciatique', 'Le nerf vague', 'Le nerf optique', 'Le nerf fémoral'],
    [3, 'Quelle glande, en forme de papillon, se situe dans le cou ?', 'La thyroïde', 'L\'hypophyse', 'La surrénale', 'Le thymus'],
    [3, 'Quel os forme le front ?', 'L\'os frontal', 'L\'os pariétal', 'L\'os occipital', 'L\'os temporal'],
    [3, 'Comment s\'appelle la partie du cerveau qui gère l\'équilibre ?', 'Le cervelet', 'Le cortex', 'L\'hippocampe', 'Le thalamus'],
    [3, 'Quelle est la plus grosse artère du corps ?', 'L\'aorte', 'La carotide', 'La fémorale', 'La pulmonaire'],
  ]);

  T('BD et mangas', [
    [3, 'Qui a créé le personnage de Gaston Lagaffe ?', 'André Franquin', 'Peyo', 'Morris', 'Hergé'],
    [3, 'Quel est le vrai nom de l\'auteur Hergé ?', 'Georges Remi', 'Henri Gérard', 'Hervé Germain', 'Gérard Hébert'],
    [3, 'Dans « One Piece », quel est le rêve de Luffy ?', 'Devenir le roi des pirates', 'Trouver All Blue', 'Devenir amiral', 'Battre Barbe Blanche'],
    [3, 'Qui est l\'auteur de « Dragon Ball » ?', 'Akira Toriyama', 'Eiichirō Oda', 'Masashi Kishimoto', 'Naoki Urasawa'],
    [3, 'Dans « Naruto », comment s\'appelle le village caché de la Feuille ?', 'Konoha', 'Suna', 'Kiri', 'Kumo'],
    [3, 'Quel dessinateur a créé Lucky Luke ?', 'Morris', 'Goscinny', 'Uderzo', 'Franquin'],
    [3, 'Dans « Death Note », comment s\'appelle le dieu de la mort qui lâche le cahier ?', 'Ryuk', 'Rem', 'Light', 'L'],
    [3, 'Quel festival de BD se tient chaque année en janvier en France ?', 'Angoulême', 'Lyon', 'Saint-Malo', 'Blois'],
    [3, 'Dans « Astérix », comment s\'appelle le barde du village ?', 'Assurancetourix', 'Abraracourcix', 'Panoramix', 'Cétautomatix'],
    [3, 'Dans « Tintin », quel est le nom du château du capitaine Haddock ?', 'Moulinsart', 'Marlinspike', 'Ker-Mor', 'Boisdormant'],
    [3, 'Dans « Fullmetal Alchemist », quel frère a perdu son corps entier ?', 'Alphonse', 'Edward', 'Roy', 'Scar'],
    [3, 'Qui a dessiné « Blake et Mortimer » à l\'origine ?', 'Edgar P. Jacobs', 'Hergé', 'Jacques Martin', 'Bob de Moor'],
    [3, 'Quel héros de BD belge est un reporter accompagné d\'un écureuil, Spip ?', 'Spirou', 'Tintin', 'Ric Hochet', 'Gil Jourdan'],
  ]);

  T('Dessins animés', [
    [3, 'Quel est le premier long métrage d\'animation de Disney (1937) ?', 'Blanche-Neige et les Sept Nains', 'Pinocchio', 'Fantasia', 'Bambi'],
    [3, 'Dans « Il était une fois… la Vie », comment s\'appelle le vieux sage barbu ?', 'Maestro', 'Pierrot', 'Psi', 'Le Nabot'],
    [3, 'Comment s\'appelle le chien de Tintin dans la version anglaise ?', 'Snowy', 'Fluffy', 'Whitey', 'Snoopy'],
    [3, 'Dans « Les Indestructibles », comment s\'appelle la créatrice de costumes ?', 'Edna Mode', 'Mirage', 'Hélène', 'Violette'],
    [3, 'De quelle série de jeux vidéo sont issus les « Lapins Crétins » ?', 'Rayman', 'Prince of Persia', 'Beyond Good & Evil', 'Assassin\'s Creed'],
    [3, 'Quel studio parisien a réalisé l\'animation de « Moi, moche et méchant » ?', 'Illumination Mac Guff', 'Xilam', 'Folimage', 'TAT Productions'],
  ]);

  T('Marques et logos', [
    [3, 'Quelle marque automobile a pour logo quatre anneaux entrelacés ?', 'Audi', 'Opel', 'Volkswagen', 'Seat'],
    [3, 'Que représente le logo de Starbucks ?', 'Une sirène', 'Une reine', 'Une déesse grecque', 'Une sorcière'],
    [3, 'Quelle entreprise a créé le Walkman ?', 'Sony', 'Panasonic', 'Philips', 'Toshiba'],
  ]);

  T('Animaux', [
    [3, 'De quelle couleur est la langue de la girafe ?', 'Bleu-noir', 'Rose', 'Rouge', 'Jaune'],
    [3, 'Comment s\'appelle le petit du lièvre ?', 'Le levraut', 'Le lapereau', 'Le lièvreau', 'Le marcassin'],
    [3, 'Quel insecte produit la soie ?', 'Le bombyx du mûrier', 'L\'araignée', 'La guêpe', 'La fourmi'],
    [3, 'Comment s\'appelle le cri de l\'éléphant ?', 'Il barrit', 'Il brame', 'Il rugit', 'Il blatère'],
    [3, 'Comment s\'appelle le cri du cerf ?', 'Il brame', 'Il barrit', 'Il hennit', 'Il glapit'],
    [3, 'Quel poisson est capable de changer de sexe au cours de sa vie ?', 'Le poisson-clown', 'Le saumon', 'La truite', 'Le thon'],
  ]);

  T('Sciences', [
    [3, 'Quel est le métal le plus conducteur d\'électricité ?', 'L\'argent', 'Le cuivre', 'L\'or', 'L\'aluminium'],
    [3, 'Quel est le gaz rare utilisé dans les enseignes lumineuses rouges ?', 'Le néon', 'L\'argon', 'Le krypton', 'Le xénon'],
  ]);

  T('Espace', [
    [3, 'Quel astronaute français a vécu à bord de l\'ISS lors de la mission Proxima ?', 'Thomas Pesquet', 'Jean-Loup Chrétien', 'Claudie Haigneré', 'Philippe Perrin'],
  ]);

  T('Jeux vidéo', [
    [3, 'Quelle entreprise a créé le personnage de Sonic ?', 'Sega', 'Nintendo', 'Sony', 'Atari'],
    [3, 'Quel jeu de combat oppose Ryu et Ken ?', 'Street Fighter', 'Tekken', 'Mortal Kombat', 'King of Fighters'],
    [3, 'Dans « Tetris », combien de carrés composent chaque pièce ?', '4', '3', '5', '6'],
    [3, 'Quel est le nom du héros de la série « Halo » ?', 'Master Chief', 'Marcus Fenix', 'Commander Shepard', 'Kratos'],
    [3, 'Quel jeu de Nintendo met en scène des villageois animaux sur une île ?', 'Animal Crossing', 'Pikmin', 'Splatoon', 'Kirby'],
    [3, 'De quel pays vient le créateur de « Tetris », Alekseï Pajitnov ?', 'L\'URSS (Russie)', 'La Pologne', 'La Hongrie', 'L\'Ukraine'],
  ]);

  T('Culture générale', [
    [3, 'Quel est l\'anniversaire de mariage des 50 ans ?', 'Les noces d\'or', 'Les noces d\'argent', 'Les noces de diamant', 'Les noces de platine'],
    [3, 'Quel est l\'anniversaire de mariage des 25 ans ?', 'Les noces d\'argent', 'Les noces d\'or', 'Les noces de perle', 'Les noces de cristal'],
    [3, 'Combien y a-t-il de fuseaux horaires sur le territoire français (outre-mer compris) ?', '12', '5', '8', '24'],
    [3, 'Dans le jeu d\'échecs, quelle pièce se déplace en « L » ?', 'Le cavalier', 'Le fou', 'La tour', 'La dame'],
    [3, 'Combien de cartes compte un jeu de tarot ?', '78', '52', '54', '32'],
    [3, 'Quelle pierre précieuse est verte ?', 'L\'émeraude', 'Le rubis', 'Le saphir', 'L\'améthyste'],
  ]);

  T('Langue française', [
    [3, 'Quel est le pluriel de « bail » ?', 'Baux', 'Bails', 'Bailles', 'Bauls'],
    [3, 'Quel est le pluriel de « corail » ?', 'Coraux', 'Corails', 'Corailles', 'Coraus'],
    [3, 'Quel est le féminin de « hébreu » ?', 'Hébraïque', 'Hébreuse', 'Hébrette', 'Hébreue'],
    [3, 'Que signifie « sibyllin » ?', 'Obscur, énigmatique', 'Bruyant', 'Très rapide', 'Joyeux'],
    [3, 'Quel mot désigne une figure de style qui exagère ?', 'L\'hyperbole', 'La litote', 'L\'euphémisme', 'L\'oxymore'],
    [3, 'Que signifie « un cacique » ?', 'Un notable influent', 'Un cactus', 'Un oiseau tropical', 'Un poison'],
    [3, 'Que désigne « une gageure » ?', 'Une entreprise quasi impossible', 'Un salaire', 'Une cage', 'Un pari perdu'],
    [3, 'Que signifie « thuriféraire » ?', 'Un flatteur zélé', 'Un marchand de thé', 'Un prêtre en colère', 'Un fabricant de tuiles'],
  ]);

  T('Histoire', [
    [3, 'Quel roi de France a été surnommé « le Bien-Aimé » ?', 'Louis XV', 'Louis XIV', 'Louis XVI', 'Henri IV'],
    [3, 'Quel empereur romain aurait fait incendier Rome en 64 selon la légende ?', 'Néron', 'Caligula', 'Tibère', 'Commode'],
    [3, 'Quelle reine d\'Égypte s\'est alliée à Marc Antoine ?', 'Cléopâtre VII', 'Néfertiti', 'Hatchepsout', 'Néfertari'],
    [3, 'En quelle année tombe l\'Empire romain d\'Occident ?', '476', '410', '1453', '395'],
    [3, 'Quelle bataille de 1805 est surnommée « la bataille des Trois Empereurs » ?', 'Austerlitz', 'Iéna', 'Wagram', 'Eylau'],
    [3, 'Quel navigateur a réalisé le premier tour du monde (expédition achevée en 1522) ?', 'L\'expédition de Magellan', 'Christophe Colomb', 'Vasco de Gama', 'James Cook'],
    [3, 'Quelle dynastie a régné sur la Chine de 1644 à 1912 ?', 'Les Qing', 'Les Ming', 'Les Han', 'Les Tang'],
  ]);

  T('Cinéma', [
    [3, 'Quel film a remporté la première Palme d\'or sous ce nom (1955) ?', 'Marty', 'La Dolce Vita', 'Le Salaire de la peur', 'Orfeu Negro'],
    [3, 'Dans « Le Parrain », quel acteur joue Vito Corleone ?', 'Marlon Brando', 'Al Pacino', 'Robert De Niro', 'James Caan'],
    [3, 'Quel film de Jean-Pierre Jeunet se déroule à Montmartre en 2001 ?', 'Le Fabuleux Destin d\'Amélie Poulain', 'Delicatessen', 'La Cité des enfants perdus', 'Micmacs à tire-larigot'],
    [3, 'Quel est le film le plus vu au cinéma en France (entrées) ?', 'Titanic', 'Bienvenue chez les Ch\'tis', 'Intouchables', 'La Grande Vadrouille'],
  ]);

  T('Musique', [
    [3, 'Quel compositeur a écrit « Les Quatre Saisons » ?', 'Antonio Vivaldi', 'Jean-Sébastien Bach', 'Mozart', 'Haendel'],
    [3, 'De quel pays vient le groupe U2 ?', 'L\'Irlande', 'L\'Écosse', 'L\'Angleterre', 'Le pays de Galles'],
    [3, 'Quel instrument jouait Miles Davis ?', 'La trompette', 'Le saxophone', 'Le piano', 'La contrebasse'],
  ]);

  T('Sport', [
    [3, 'Combien de fois Eddy Merckx a-t-il remporté le Tour de France ?', '5', '4', '6', '7'],
    [3, 'Quel boxeur s\'appelait d\'abord Cassius Clay ?', 'Mohamed Ali', 'Joe Frazier', 'George Foreman', 'Sonny Liston'],
    [3, 'Quelle est la longueur d\'une piscine olympique ?', '50 mètres', '25 mètres', '100 mètres', '33 mètres'],
  ]);

  T('Bouffe et gastronomie', [
    [3, 'De quel pays vient le kimchi ?', 'La Corée', 'Le Japon', 'La Chine', 'Le Vietnam'],
    [3, 'Quel ingrédient donne sa couleur verte au pesto ?', 'Le basilic', 'Le persil', 'La roquette', 'La coriandre'],
    [3, 'Quel vin est produit à Saint-Émilion ?', 'Un bordeaux rouge', 'Un bourgogne blanc', 'Un vin d\'Alsace', 'Un champagne'],
    [3, 'De quel animal provient le foie gras ?', 'Le canard ou l\'oie', 'Le poulet', 'La dinde', 'Le porc'],
    [3, 'Quelle pâtisserie en forme de couronne est fourrée à la crème pralinée ?', 'Le paris-brest', 'Le saint-honoré', 'L\'opéra', 'Le fraisier'],
    [3, 'Quel fruit sec est utilisé pour faire le massepain ?', 'L\'amande', 'La noisette', 'La pistache', 'La noix'],
  ]);

  T('Mythologie', [
    [3, 'Quel est le nom romain de Poséidon ?', 'Neptune', 'Pluton', 'Mars', 'Vulcain'],
    [3, 'Quel chien à trois têtes garde les Enfers ?', 'Cerbère', 'Orthos', 'Typhon', 'Ladon'],
  ]);

  T('Géographie', [
    [3, 'Combien de pays traverse le Danube ?', '10', '6', '8', '12'],
    [3, 'Quel est le plus grand lac d\'Afrique ?', 'Le lac Victoria', 'Le lac Tanganyika', 'Le lac Malawi', 'Le lac Tchad'],
  ]);

  T('Arts et lettres', [
    [3, 'Quel mouvement artistique fonde André Breton en 1924 ?', 'Le surréalisme', 'Le dadaïsme', 'Le cubisme', 'Le fauvisme'],
    [3, 'Qui a écrit « 1984 » ?', 'George Orwell', 'Aldous Huxley', 'Ray Bradbury', 'H. G. Wells'],
  ]);

  T('WTF', [
    [3, 'Combien de temps faut-il à la lumière de la Lune pour atteindre la Terre ?', 'Un peu plus d\'une seconde', 'Huit minutes', 'Une minute', 'Une heure'],
    [3, 'Quel pays a une forêt en forme de guitare vue du ciel ?', 'L\'Argentine', 'L\'Espagne', 'Le Mexique', 'Le Brésil'],
  ]);

  /* Seconde fournée, plus pointue */
  T('Sciences', [
    [3, 'Quel est le symbole chimique de l\'étain ?', 'Sn', 'Et', 'St', 'Ti'],
    [3, 'Quel est le symbole chimique du plomb ?', 'Pb', 'Pl', 'Po', 'Ld'],
    [3, 'Quel physicien a énoncé le principe d\'incertitude ?', 'Werner Heisenberg', 'Erwin Schrödinger', 'Paul Dirac', 'Max Born'],
    [3, 'Quelle est l\'unité du champ magnétique dans le Système international ?', 'Le tesla', 'Le weber', 'Le gauss', 'Le henry'],
    [3, 'Quel est le nom de la molécule porteuse de l\'information génétique ?', 'L\'ADN', 'L\'ATP', 'L\'hémoglobine', 'La kératine'],
    [3, 'Quel est le nom du zéro absolu en degrés Celsius, arrondi ?', '−273 °C', '−100 °C', '−459 °C', '−173 °C'],
    [3, 'Quel mathématicien a démontré le grand théorème de Fermat en 1994 ?', 'Andrew Wiles', 'Grigori Perelman', 'Terence Tao', 'Alain Connes'],
    [3, 'Combien vaut 0 factorielle (0!) ?', '1', '0', 'Indéfini', 'L\'infini'],
    [3, 'Quel gaz les plantes rejettent-elles lors de la photosynthèse ?', 'Le dioxygène', 'Le dioxyde de carbone', 'L\'azote', 'Le méthane'],
    [3, 'Quel est le minéral le plus dur sur l\'échelle de Mohs ?', 'Le diamant', 'Le corindon', 'Le quartz', 'La topaze'],
    [3, 'Quel est le minéral le plus tendre sur l\'échelle de Mohs ?', 'Le talc', 'Le gypse', 'La calcite', 'Le quartz'],
  ]);

  T('Espace', [
    [3, 'Quel est le nom de la sonde européenne qui s\'est posée sur une comète en 2014 ?', 'Philae', 'Rosetta', 'Huygens', 'Giotto'],
    [3, 'Comment s\'appelle le premier satellite artificiel, lancé en 1957 ?', 'Spoutnik 1', 'Explorer 1', 'Vostok 1', 'Luna 1'],
    [3, 'Quel est le nom de la station spatiale soviétique puis russe en orbite de 1986 à 2001 ?', 'Mir', 'Saliout', 'Skylab', 'Tiangong'],
    [3, 'Quel est le nom du deuxième homme à avoir marché sur la Lune ?', 'Buzz Aldrin', 'Michael Collins', 'Pete Conrad', 'Alan Shepard'],
  ]);

  T('Géographie', [
    [3, 'Quelle est la capitale du Bhoutan ?', 'Thimphou', 'Katmandou', 'Dacca', 'Lhassa'],
    [3, 'Quelle est la capitale de l\'Éthiopie ?', 'Addis-Abeba', 'Asmara', 'Djibouti', 'Mogadiscio'],
    [3, 'Quelle est la capitale du Paraguay ?', 'Asunción', 'Montevideo', 'La Paz', 'Sucre'],
    [3, 'Quelle mer borde à la fois l\'Égypte et l\'Arabie saoudite ?', 'La mer Rouge', 'La mer Morte', 'Le golfe Persique', 'La mer d\'Oman'],
    [3, 'Quel est le point le plus bas de la surface terrestre émergée ?', 'Les rives de la mer Morte', 'La vallée de la Mort', 'La dépression de Qattara', 'Le lac Assal'],
    [3, 'Quel archipel français se trouve au large de Terre-Neuve ?', 'Saint-Pierre-et-Miquelon', 'Les Kerguelen', 'Wallis-et-Futuna', 'Les Glorieuses'],
    [3, 'Dans quel département se trouve le mont Saint-Michel ?', 'La Manche', 'L\'Ille-et-Vilaine', 'Le Calvados', 'Les Côtes-d\'Armor'],
    [3, 'Quel est le plus grand désert froid du monde ?', 'L\'Antarctique', 'Le Gobi', 'L\'Arctique', 'Le désert de Patagonie'],
  ]);

  T('Histoire', [
    [3, 'Quel roi de France est mort lors d\'un tournoi en 1559 ?', 'Henri II', 'François Ier', 'Henri III', 'Charles IX'],
    [3, 'En quelle année a eu lieu la bataille de Hastings ?', '1066', '1099', '1215', '987'],
    [3, 'Qui fut le premier empereur romain ?', 'Auguste', 'Jules César', 'Néron', 'Tibère'],
    [3, 'En quelle année a été signée la Magna Carta en Angleterre ?', '1215', '1066', '1492', '1314'],
    [3, 'Quelle guerre a opposé la France et l\'Angleterre de 1337 à 1453 ?', 'La guerre de Cent Ans', 'La guerre de Trente Ans', 'La guerre de Sept Ans', 'La guerre des Deux-Roses'],
    [3, 'Quelle reine a régné sur le Royaume-Uni de 1837 à 1901 ?', 'Victoria', 'Élisabeth Ire', 'Anne', 'Marie II'],
  ]);

  T('Culture générale', [
    [3, 'Quel est l\'anniversaire de mariage des 10 ans ?', 'Les noces d\'étain', 'Les noces de cristal', 'Les noces de laine', 'Les noces de bois'],
    [3, 'Combien de lames compte un jeu de tarot en atouts (sans l\'Excuse) ?', '21', '22', '20', '24'],
    [3, 'Combien de kilos pèse un quintal ?', '100', '1 000', '50', '10'],
    [3, 'Combien de centimètres mesure environ un pouce ?', '2,54', '2,2', '3', '1,8'],
    [3, 'Quel est le prix Nobel qui n\'a pas été créé par Alfred Nobel lui-même ?', 'L\'économie', 'La paix', 'La littérature', 'La chimie'],
    [3, 'Dans quelle ville siège la Cour internationale de justice ?', 'La Haye', 'Genève', 'Strasbourg', 'Bruxelles'],
    [3, 'Combien de carats titre l\'or pur ?', '24', '18', '22', '14'],
    [3, 'Quel mot désigne une personne qui collectionne les timbres ?', 'Un philatéliste', 'Un numismate', 'Un cartophile', 'Un vexillologue'],
    [3, 'Quel mot désigne une personne qui collectionne les pièces de monnaie ?', 'Un numismate', 'Un philatéliste', 'Un glyptographe', 'Un héraldiste'],
    [3, 'Comment appelle-t-on l\'étude des drapeaux ?', 'La vexillologie', 'L\'héraldique', 'La sigillographie', 'La philatélie'],
  ]);

  T('Animaux', [
    [3, 'Quel animal a la morsure la plus puissante mesurée ?', 'Le crocodile marin', 'Le requin blanc', 'L\'hippopotame', 'Le lion'],
    [3, 'Quel animal est le symbole du WWF ?', 'Le panda géant', 'Le tigre', 'L\'ours polaire', 'Le gorille'],
    [3, 'Quel serpent est le plus long du monde ?', 'Le python réticulé', 'L\'anaconda vert', 'Le cobra royal', 'Le boa constricteur'],
    [3, 'Quel mammifère marin est surnommé « la licorne des mers » ?', 'Le narval', 'Le béluga', 'Le dugong', 'Le morse'],
    [3, 'Quel animal est le plus venimeux d\'Australie selon la toxicité du venin ?', 'Le taïpan du désert', 'Le serpent-tigre', 'La veuve noire', 'Le cobra'],
    [3, 'Quel insecte est le seul à produire du miel consommé par l\'homme à grande échelle ?', 'L\'abeille mellifère', 'Le bourdon', 'La guêpe', 'Le frelon'],
  ]);

  T('Cinéma', [
    [3, 'Quel film de Jean Renoir (1937) se déroule dans un camp de prisonniers ?', 'La Grande Illusion', 'La Règle du jeu', 'Le Crime de M. Lange', 'Toni'],
    [3, 'Qui a réalisé « Les Enfants du paradis » ?', 'Marcel Carné', 'Jean Renoir', 'Julien Duvivier', 'Jean Cocteau'],
    [3, 'Quel film d\'Orson Welles commence par le mot « Rosebud » ?', 'Citizen Kane', 'La Soif du mal', 'Le Procès', 'Othello'],
    [3, 'Quelle actrice joue Ellen Ripley dans « Alien » ?', 'Sigourney Weaver', 'Jamie Lee Curtis', 'Linda Hamilton', 'Carrie Fisher'],
    [3, 'Dans « Le Dîner de cons », qui joue François Pignon ?', 'Jacques Villeret', 'Thierry Lhermitte', 'Francis Huster', 'Daniel Prévost'],
    [3, 'Quel acteur a remporté trois Oscars du meilleur acteur ?', 'Daniel Day-Lewis', 'Jack Nicholson', 'Tom Hanks', 'Marlon Brando'],
  ]);

  T('Musique', [
    [3, 'Quel chanteur était le leader du groupe Queen ?', 'Freddie Mercury', 'Brian May', 'Roger Taylor', 'John Deacon'],
    [3, 'Quel guitariste a joué l\'hymne américain à Woodstock en 1969 ?', 'Jimi Hendrix', 'Eric Clapton', 'Carlos Santana', 'Jimmy Page'],
    [3, 'Quel festival britannique se tient dans une ferme du Somerset ?', 'Glastonbury', 'Reading', 'Download', 'Isle of Wight'],
  ]);

  T('Sport', [
    [3, 'Quel pays a remporté le premier Tournoi des Six Nations (en 2000, à six) ?', 'L\'Angleterre', 'La France', 'Le pays de Galles', 'L\'Irlande'],
    [3, 'Quelle nageuse française a été sacrée championne olympique du 400 m nage libre en 2004 ?', 'Laure Manaudou', 'Camille Muffat', 'Coralie Balmy', 'Charlotte Bonnet'],
    [3, 'Quelle est la hauteur d\'un panier de basket ?', '3,05 m', '2,90 m', '3,20 m', '3,50 m'],
    [3, 'Quel club de football a remporté la première Ligue des champions (1956) ?', 'Le Real Madrid', 'Le Stade de Reims', 'Benfica', 'L\'AC Milan'],
  ]);

  T('Arts et lettres', [
    [3, 'Quel tableau de Monet a donné son nom à l\'impressionnisme ?', 'Impression, soleil levant', 'Les Nymphéas', 'La Gare Saint-Lazare', 'Les Coquelicots'],
    [3, 'Quel écrivain a refusé le prix Nobel de littérature en 1964 ?', 'Jean-Paul Sartre', 'Albert Camus', 'André Gide', 'Samuel Beckett'],
    [3, 'Qui a écrit « Don Quichotte » ?', 'Miguel de Cervantès', 'Lope de Vega', 'Calderón', 'Quevedo'],
  ]);

  T('Mythologie', [
    [3, 'Qui est le messager des dieux dans la mythologie grecque ?', 'Hermès', 'Apollon', 'Iris', 'Arès'],
    [3, 'Quel est le nom romain d\'Héra ?', 'Junon', 'Minerve', 'Diane', 'Vénus'],
    [3, 'Quel héros grec a tué le Minotaure ?', 'Thésée', 'Persée', 'Jason', 'Achille'],
    [3, 'Qui a aidé Thésée à sortir du labyrinthe grâce à un fil ?', 'Ariane', 'Phèdre', 'Médée', 'Antigone'],
    [3, 'Quel est le point faible d\'Achille ?', 'Le talon', 'Le genou', 'Le cou', 'Le dos'],
  ]);

  T('Jeux vidéo', [
    [3, 'Quel jeu de 1972 est considéré comme le premier grand succès commercial du jeu vidéo ?', 'Pong', 'Space Invaders', 'Pac-Man', 'Tetris'],
    [3, 'Quel personnage de Nintendo est un gorille portant une cravate ?', 'Donkey Kong', 'Diddy Kong', 'Funky Kong', 'Cranky Kong'],
    [3, 'Quelle console portable Nintendo sort en 1989 ?', 'La Game Boy', 'La Game Gear', 'La Lynx', 'La DS'],
    [3, 'Dans « Pac-Man », combien de fantômes poursuivent le héros ?', '4', '3', '5', '6'],
    [3, 'Quel studio japonais a créé « Final Fantasy » ?', 'Square', 'Capcom', 'Konami', 'Namco'],
    [3, 'Quelle franchise met en scène des Ezio et Altaïr ?', 'Assassin\'s Creed', 'Prince of Persia', 'Hitman', 'Dishonored'],
  ]);

  T('Bouffe et gastronomie', [
    [3, 'Quelle ville est la capitale mondiale autoproclamée de la gastronomie, ville de Paul Bocuse ?', 'Lyon', 'Paris', 'Bordeaux', 'Strasbourg'],
    [3, 'Quel légume est la base de la soupe « vichyssoise » ?', 'Le poireau', 'La carotte', 'Le navet', 'Le céleri'],
    [3, 'Quel cépage est roi en Bourgogne pour les vins rouges ?', 'Le pinot noir', 'Le merlot', 'Le cabernet sauvignon', 'La syrah'],
  ]);

  T('Marques et logos', [
    [3, 'De quel pays vient la marque automobile Škoda ?', 'La République tchèque', 'La Pologne', 'La Slovaquie', 'La Hongrie'],
    [3, 'Quel était le premier nom de la marque Nike ?', 'Blue Ribbon Sports', 'Swoosh', 'Onitsuka', 'Phil Knight Co.'],
    [3, 'Quelle marque de luxe a été fondée par Thierry Hermès en 1837, à l\'origine comme ?', 'Sellier-harnacheur', 'Parfumeur', 'Joaillier', 'Chapelier'],
    [3, 'Quelle marque est née de la fusion de Peugeot et Fiat Chrysler en 2021 ?', 'Stellantis', 'Renault Group', 'Opel', 'Groupe PSA'],
    [3, 'De quel pays vient la marque Nokia ?', 'La Finlande', 'La Suède', 'La Norvège', 'Le Danemark'],
    [3, 'Quelle marque de soda a été inventée par un pharmacien d\'Atlanta en 1886 ?', 'Coca-Cola', 'Pepsi', 'Dr Pepper', 'Sprite'],
    [3, 'Quel est le nom de la mascotte de Michelin ?', 'Bibendum', 'Bonhomme Michelin', 'Mister Tyre', 'Pneumo'],
    [3, 'Quelle entreprise a créé le jeu « Monopoly » commercialisé en 1935 ?', 'Parker Brothers', 'Hasbro', 'Mattel', 'Milton Bradley'],
  ]);

  T('Séries et télé', [
    [3, 'Dans « Game of Thrones », quelle est la devise de la maison Stark ?', 'L\'hiver vient', 'Feu et sang', 'Nous ne semons pas', 'Un Lannister paie toujours ses dettes'],
    [3, 'Dans « Breaking Bad », quel est le métier de Walter White au début ?', 'Professeur de chimie', 'Pharmacien', 'Médecin', 'Avocat'],
    [3, 'Quelle série raconte la vie d\'une agence de publicité new-yorkaise des années 60 ?', 'Mad Men', 'Suits', 'Boardwalk Empire', 'The Crown'],
    [3, 'Quelle série française met en scène un commissaire joué par Roger Hanin ?', 'Navarro', 'Julie Lescaut', 'Maigret', 'Commissaire Moulin'],
    [3, 'Dans « Kaamelott », comment s\'appelle la reine ?', 'Guenièvre', 'Mevanwi', 'Séli', 'Morgane'],
  ]);
}
