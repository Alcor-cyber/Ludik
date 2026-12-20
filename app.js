/* Ludik — noyau de l'application.
   Pour ajouter un jeu : créer js/jeux/mon-jeu.js et appeler
   Ludik.ajouterJeu({ id, nom, accroche, min, max, couleur, texte, lancer(scene, joueurs, fin) })
*/
{
  const $ = s => document.querySelector(s);
  const CLE = 'ludik.joueurs';
  const jeux = [];
  let joueurs = [];

  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

  function sauver() {
    try { localStorage.setItem(CLE, JSON.stringify(joueurs)); } catch {}
  }

  let minuteur;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('vu');
    clearTimeout(minuteur);
    minuteur = setTimeout(() => t.classList.remove('vu'), 2200);
  }

  function dessinerJoueurs() {
    $('#joueurs').innerHTML = joueurs.length
      ? joueurs.map((j, i) => `<li>${esc(j)}<button type="button" data-i="${i}" aria-label="Retirer ${esc(j)}">×</button></li>`).join('')
      : '<li class="vide">Personne à table. Ambiance feutrée.</li>';
    $('#compte').textContent = pluriel(joueurs.length, 'joueur');
  }

  function dessinerJeux() {
    const cartes = jeux.map(j => `
      <button type="button" class="jeu" data-id="${esc(j.id)}" style="--c:${j.couleur || 'var(--papier)'};--t:${j.texte || 'var(--encre)'}">
        <strong>${esc(j.nom)}</strong>
        <small>${esc(j.accroche || '')}</small>
        <small>${j.min || 2}${j.max ? '–' + j.max : '+'} joueurs</small>
      </button>`).join('');
    const dos = Array.from({ length: Math.max(0, 3 - jeux.length) }, () => '<div class="jeu dos"><span>Bientôt</span></div>').join('');
    const note = jeux.length ? '' : '<p class="note">Le paquet est encore neuf. Les jeux arrivent.</p>';
    $('#jeux').innerHTML = cartes + dos + note;
    $('#nbjeux').textContent = pluriel(jeux.length, 'jeu').replace('jeus', 'jeux');
  }

  function lancer(id) {
    const jeu = jeux.find(j => j.id === id);
    if (!jeu) return;
    const min = jeu.min || 2;
    if (joueurs.length < min) return toast(`Il faut au moins ${min} joueurs.`);
    if (jeu.max && joueurs.length > jeu.max) return toast(`${jeu.max} joueurs maximum pour ce jeu.`);
    $('#partie-titre').textContent = jeu.nom;
    const scene = $('#scene');
    scene.innerHTML = '';
    $('#partie').hidden = false;
    jeu.lancer(scene, [...joueurs], fermer);
  }

  function fermer() {
    $('#partie').hidden = true;
    $('#scene').innerHTML = '';
  }

  /* --- Ouverture --- */
  function ouverture() {
    const intro = $('#intro');
    let fini = false;
    const finir = () => {
      if (fini) return;
      fini = true;
      intro.classList.add('fin');
      setTimeout(() => { intro.hidden = true; }, 480);
    };
    const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(finir, reduit ? 600 : 2900);
    intro.onclick = () => { clearTimeout(t); finir(); };
  }

  /* --- Événements --- */
  $('#ajout').addEventListener('submit', e => {
    e.preventDefault();
    const champ = $('#nom');
    const nom = champ.value.trim();
    if (!nom) return;
    if (joueurs.some(j => j.toLowerCase() === nom.toLowerCase())) { toast(`${nom} est déjà à table.`); return; }
    if (joueurs.length >= 20) { toast('Vingt convives, la table est pleine.'); return; }
    joueurs.push(nom);
    champ.value = '';
    champ.focus();
    sauver(); dessinerJoueurs();
  });

  $('#joueurs').addEventListener('click', e => {
    const b = e.target.closest('button[data-i]');
    if (!b) return;
    joueurs.splice(+b.dataset.i, 1);
    sauver(); dessinerJoueurs();
  });

  $('#jeux').addEventListener('click', e => {
    const c = e.target.closest('.jeu[data-id]');
    if (c) lancer(c.dataset.id);
  });

  $('#retour').addEventListener('click', fermer);

  /* --- API publique pour les jeux --- */
  window.Ludik = {
    ajouterJeu(jeu) { jeux.push(jeu); dessinerJeux(); },
    toast,
    fermer,
    get joueurs() { return [...joueurs]; },
  };

  /* --- Mise à jour automatique ---
     À chaque modification publiée : augmenter VERSION ici ET dans version.json. */
  const VERSION = 6;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  async function verifierMaj() {
    try {
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      const { v } = await r.json();
      if (v === VERSION) return;
      const deja = sessionStorage.getItem('ludik.maj');
      if (deja == v) return; // évite une boucle si le cache résiste
      sessionStorage.setItem('ludik.maj', v);
      location.reload();
    } catch {}
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) verifierMaj(); });
  addEventListener('pageshow', verifierMaj);

  /* --- Démarrage --- */
  function demarrer(data) {
    if (Array.isArray(data?.joueurs)) joueurs = data.joueurs;
    else { try { joueurs = JSON.parse(localStorage.getItem(CLE)) || []; } catch { joueurs = []; } }
    dessinerJoueurs();
    dessinerJeux();
    if (!data?.vu) ouverture(); else $('#intro').hidden = true;
  }

  window.claude?.hot?.snapshot?.(() => ({ joueurs, vu: true }));
  window.claude?.hot?.ready ? window.claude.hot.ready(demarrer) : demarrer(window.claude?.hot?.data ?? {});
}
