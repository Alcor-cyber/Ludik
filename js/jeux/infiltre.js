/* Ludik — Infiltré : les civils partagent un mot, les infiltrés en ont un voisin. */
{
  const K = Ludik.kit;
  const PAIRES = [
    ['Chat', 'Chien'], ['Café', 'Thé'], ['Plage', 'Piscine'], ['Pizza', 'Quiche'], ['Vélo', 'Trottinette'],
    ['Avion', 'Hélicoptère'], ['Mer', 'Lac'], ['Montagne', 'Colline'], ['Guitare', 'Violon'], ['Football', 'Rugby'],
    ['Tennis', 'Badminton'], ['Neige', 'Grêle'], ['Lune', 'Soleil'], ['Pomme', 'Poire'], ['Fraise', 'Framboise'],
    ['Croissant', 'Pain au chocolat'], ['Bière', 'Cidre'], ['Vin rouge', 'Vin rosé'], ['Champagne', 'Mousseux'], ['Paris', 'Londres'],
    ['Noël', 'Anniversaire'], ['Mariage', 'Baptême'], ['Médecin', 'Infirmier'], ['Pompier', 'Policier'], ['Lion', 'Tigre'],
    ['Requin', 'Dauphin'], ['Abeille', 'Guêpe'], ['Cinéma', 'Théâtre'], ['Série', 'Film'], ['Fourchette', 'Cuillère'],
    ['Douche', 'Bain'], ['Lit', 'Canapé'], ['Bougie', 'Lampe'], ['Livre', 'Magazine'], ['Train', 'Métro'],
    ['Taxi', 'Bus'], ['Ski', 'Snowboard'], ['Sushi', 'Ramen'], ['Burger', 'Kebab'], ['Crêpe', 'Gaufre'],
    ['Chocolat', 'Caramel'], ['Glace', 'Sorbet'], ['Fromage', 'Beurre'], ['Moustache', 'Barbe'], ['Lunettes', 'Lentilles'],
    ['Montre', 'Bracelet'], ['Parapluie', 'Imperméable'], ['Fantôme', 'Vampire'], ['Sorcière', 'Fée'], ['Pirate', 'Viking'],
    ['Château', 'Palais'], ['Prison', 'Commissariat'], ['Boulangerie', 'Pâtisserie'], ['Supermarché', 'Marché'], ['Camping', 'Hôtel'],
    ['Valise', 'Sac à dos'], ['Plongée', 'Surf'], ['Yoga', 'Pilates'], ['Boxe', 'Judo'], ['Dentiste', 'Coiffeur'],
    ['Tatouage', 'Piercing'], ['Karaoké', 'Discothèque'], ['Selfie', 'Portrait'], ['Facteur', 'Livreur'], ['Banane', 'Mangue'],
    ['Tomate', 'Poivron'], ['Ketchup', 'Mayonnaise'], ['Pyjama', 'Peignoir'], ['Escargot', 'Limace'], ['Grenouille', 'Crapaud'],
    ['Pingouin', 'Manchot'], ['Fusée', 'Satellite'], ['Raclette', 'Fondue'], ['Apéro', 'Brunch'], ['Tente', 'Cabane'],
  ];
  Ludik.PAIRES = PAIRES;
  const LIBELLE = { civ: 'Civil', inf: 'Infiltré', amn: 'Amnésique' };

  Ludik.ajouterJeu({
    id: 'infiltre', nom: 'Infiltré', accroche: 'Un mot presque pareil. Trouvez qui ment.',
    min: 3, couleur: '#2d5bff', texte: '#fff', lancer,
  });

  function lancer(scene, noms, quitter) {
    const n = noms.length;
    const maxImp = Math.max(1, Math.floor((n - 1) / 2));
    let amn = false;
    const r = K.ecran(scene, `
      <h3>Réglages</h3>
      <div class="reglage"><span>Infiltrés</span>${K.pasHtml('inf', Math.min(maxImp, n < 6 ? 1 : n < 9 ? 2 : 3))}</div>
      <div class="reglage"><span>Amnésique, sans mot</span><button type="button" class="bascule" id="amn" aria-pressed="false">Non</button></div>
      <p class="aide">Les civils partagent un mot. Les infiltrés en ont un très proche, sans savoir qu'ils sont infiltrés. L'amnésique n'a rien et doit bluffer.</p>
      <button class="gros" id="go" type="button">Distribuer les mots</button>`);
    const inf = K.pas(r, 'inf', { val: Math.min(maxImp, n < 6 ? 1 : n < 9 ? 2 : 3), min: 1, max: maxImp });
    K.clic(r, '#amn', e => {
      amn = !amn;
      e.currentTarget.setAttribute('aria-pressed', amn);
      e.currentTarget.textContent = amn ? 'Oui' : 'Non';
    });
    K.clic(r, '#go', () => {
      if (amn && inf.val + 1 > maxImp) return Ludik.toast(`Trop d'imposteurs pour ${n} joueurs : retirez un infiltré.`);
      partie(scene, noms, inf.val, amn, quitter);
    });
  }

  function partie(scene, noms, nbInf, avecAmn, quitter) {
    const ordre = K.melanger(noms.map((_, i) => i));
    const roles = noms.map(() => 'civ');
    ordre.slice(0, nbInf).forEach(i => roles[i] = 'inf');
    if (avecAmn) roles[ordre[nbInf]] = 'amn';
    const paire = K.melanger(K.hasard(PAIRES));
    const mots = { civ: paire[0], inf: paire[1], amn: '' };
    const gens = noms.map((nom, i) => ({ nom, role: roles[i], vivant: true }));
    const rejouer = () => lancer(scene, noms, quitter);

    K.distribuer(scene, noms, (nom, i) => roles[i] === 'amn'
      ? `<p class="etiquette">Ton rôle</p><p class="mot">Amnésique</p><p>Tu n'as pas de mot. Écoute les autres, devine, bluffe.</p>`
      : `<p class="etiquette">Ton mot</p><p class="mot">${K.esc(mots[roles[i]])}</p><p>Ne le montre à personne.</p>`, tour);

    function tour() {
      const vivants = gens.filter(g => g.vivant);
      let o = K.melanger(vivants);
      while (o[0].role === 'amn' && o.length > 1) o.push(o.shift());
      const r = K.ecran(scene, `
        <h3>Tour de parole</h3>
        <p>Chacun décrit son mot en un seul mot ou une courte phrase, dans cet ordre.</p>
        <ol class="ordre">${o.map(g => `<li>${K.esc(g.nom)}</li>`).join('')}</ol>
        <button class="gros" id="v" type="button">Passer au vote</button>`);
      K.clic(r, '#v', () => K.vote(scene, vivants.map(g => g.nom), { titre: 'Qui éliminer ?', aide: 'Débattez, puis désignez un joueur.', verbe: 'Éliminer' }, elimine));
    }

    function elimine(nom) {
      const g = gens.find(x => x.nom === nom);
      g.vivant = false;
      const r = K.ecran(scene, `
        <p class="nom-geant">${K.esc(nom)}</p>
        <p class="role role-${g.role}">était ${LIBELLE[g.role]}</p>
        ${g.role === 'amn'
          ? `<p>Dernière chance : l'amnésique propose à voix haute le mot des civils.</p>
             <button class="gros" id="rev" type="button">Révéler le mot des civils</button>`
          : `<button class="gros" id="suite" type="button">Continuer</button>`}`);
      if (g.role === 'amn') {
        K.clic(r, '#rev', () => {
          const r2 = K.ecran(scene, `<p class="etiquette">Le mot des civils</p><p class="mot">${K.esc(mots.civ)}</p>
            <div class="duo"><button class="gros" id="ok" type="button">Trouvé</button><button class="gros clair" id="ko" type="button">Raté</button></div>`);
          K.clic(r2, '#ok', () => fin(`${g.nom} l'emporte seul`));
          K.clic(r2, '#ko', verifier);
        });
      } else K.clic(r, '#suite', verifier);
    }

    function verifier() {
      const v = gens.filter(g => g.vivant);
      const imp = v.filter(g => g.role !== 'civ').length;
      const civ = v.length - imp;
      if (!imp) return fin('Les civils gagnent');
      if (civ <= 1) return fin(nbInf > 1 ? 'Les infiltrés gagnent' : "L'infiltré gagne");
      tour();
    }

    function fin(titre) {
      K.fin(scene, {
        titre, rejouer, quitter,
        texte: `<p>Civils : <b>${K.esc(mots.civ)}</b> · Infiltrés : <b>${K.esc(mots.inf)}</b></p>
          <ul class="bilan">${gens.map(g => `<li class="${g.vivant ? '' : 'mort'}"><span>${K.esc(g.nom)}</span><b class="role-${g.role}">${LIBELLE[g.role]}</b></li>`).join('')}</ul>`,
      });
    }
  }
}
