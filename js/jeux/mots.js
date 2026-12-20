/* Ludik — mots secrets par catégorie, partagés par les jeux d'imposteur */
Ludik.MOTS = {
  'Animal': ['Girafe', 'Éléphant', 'Pieuvre', 'Escargot', 'Kangourou', 'Papillon', 'Crocodile', 'Hibou', 'Tortue', 'Serpent', 'Flamant rose', 'Pingouin', 'Hérisson', 'Requin', 'Paon'],
  'Objet': ['Parapluie', 'Ciseaux', 'Ampoule', 'Lunettes', 'Clé', 'Montre', 'Brosse à dents', 'Chaise', 'Valise', 'Téléphone', 'Bougie', 'Aspirateur', 'Sèche-cheveux', 'Cadenas', 'Miroir'],
  'Nourriture': ['Pizza', 'Banane', 'Ananas', 'Glace', 'Hamburger', 'Croissant', 'Carotte', 'Champignon', 'Cerise', 'Œuf au plat', 'Baguette', 'Raclette', 'Sushi', 'Pastèque', 'Crêpe'],
  'Lieu': ['Plage', 'Château', 'Phare', 'Pyramide', 'Igloo', 'Tour Eiffel', 'Volcan', 'Île déserte', 'Cirque', 'Prison', 'Piscine', 'Cimetière', 'Aéroport', 'Boulangerie', 'Station de ski'],
  'Métier': ['Pompier', 'Cuisinier', 'Pirate', 'Astronaute', 'Plongeur', 'Clown', 'Magicien', 'Peintre', 'Chirurgien', 'Jardinier', 'Facteur', 'Dentiste', 'Coiffeur', 'Arbitre', 'DJ'],
  'Transport': ['Vélo', 'Hélicoptère', 'Sous-marin', 'Montgolfière', 'Tracteur', 'Fusée', 'Voilier', 'Skateboard', 'Train', 'Ambulance', 'Téléphérique', 'Trottinette', 'Calèche', 'Moto', 'Paquebot'],
  'Sport': ['Ski', 'Surf', 'Bowling', 'Tennis', 'Golf', 'Boxe', 'Basket', 'Pétanque', 'Escalade', 'Natation', 'Fléchettes', 'Patin à glace', 'Parachute', 'Karaté', 'Haltérophilie'],
  'Fête': ['Anniversaire', 'Mariage', 'Halloween', 'Noël', 'Nouvel An', 'Carnaval', 'Feu d\'artifice', 'Karaoké', 'Piñata', 'Barbecue', 'Bal masqué', 'Enterrement de vie de garçon', 'Pique-nique', 'Fête foraine', 'Concert'],
};
Ludik.motSecret = () => {
  const cats = Object.keys(Ludik.MOTS);
  const cat = cats[Math.random() * cats.length | 0];
  const liste = Ludik.MOTS[cat];
  return { cat, mot: liste[Math.random() * liste.length | 0] };
};
