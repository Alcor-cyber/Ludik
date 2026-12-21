/* Ludik — noyau de l'application.
   Pour ajouter un jeu : créer js/jeux/mon-jeu.js et appeler
   Ludik.ajouterJeu({ id, nom, accroche, min, max, couleur, texte, lancer(scene, joueurs, quitter) })
   lancer peut renvoyer une fonction de nettoyage (minuteurs, sons), appelée à la sortie.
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

  let saisie = false, neuf = -1;
  function dessinerJoueurs() {
    const liste = joueurs.map((j, i) => `<li${i === neuf ? ' class="neuf"' : ''}>${esc(j)}<button type="button" data-i="${i}" aria-label="Retirer ${esc(j)}">×</button></li>`).join('');
    const ajout = saisie
      ? `<li class="saisie"><form id="ajout" autocomplete="off"><input id="nom" maxlength="18" placeholder="Prénom" aria-label="Prénom du joueur" enterkeyhint="done" autocapitalize="words"></form></li>`
      : `<li class="plus"><button type="button" id="plus" aria-label="Ajouter un joueur">+</button></li>`;
    $('#joueurs').innerHTML = liste + ajout;
    neuf = -1;
    if (saisie) $('#nom').focus();
  }

  function ajouter(nom) {
    nom = nom.trim();
    if (!nom) return false;
    if (joueurs.some(j => j.toLowerCase() === nom.toLowerCase())) { toast(`${nom} est déjà à table.`); return false; }
    if (joueurs.length >= 20) { toast('Vingt convives, la table est pleine.'); return false; }
    joueurs.push(nom);
    neuf = joueurs.length - 1;
    sauver();
    return true;
  }

  function dessinerJeux() {
    const cartes = jeux.map(j => `
      <button type="button" class="jeu" data-id="${esc(j.id)}" style="--c:${j.couleur || 'var(--papier)'};--t:${j.texte || 'var(--encre)'}">
        ${window.Ludik?.ILLUS?.[j.id] || ''}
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
    appuiLong = false;
    const scene = $('#scene');
    scene.innerHTML = '';
    afficherPartie();
    nettoyage = jeu.lancer(scene, [...joueurs], fermer);
  }

  let nettoyage = null;
  function fermer() {
    if (typeof nettoyage === 'function') nettoyage();
    nettoyage = null;
    $('#partie').hidden = true;
    $('#scene').innerHTML = '';
    $('#accueil').hidden = false;
    scrollTo(0, defilement);
  }

  /* Une page à la fois : l'accueil disparaît pendant la partie */
  let defilement = 0;
  function afficherPartie() {
    if ($('#partie').hidden) defilement = scrollY;
    $('#accueil').hidden = true;
    $('#partie').hidden = false;
    scrollTo(0, 0);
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
    if (!reduit) bruitages(performance.now());
    intro.onclick = () => { clearTimeout(t); finir(); };
  }

  /* Bruitages de l'ouverture, calés sur les animations CSS (le navigateur peut les taire tant qu'on n'a pas touché l'écran) */
  function bruitages(t0) {
    // Le kit sonore se charge juste après ce script : on l'attend, sans décaler le calage
    const K = Ludik.kit, ecoule = performance.now() - t0;
    if (!K?.bruit) { if (ecoule < 1500) setTimeout(() => bruitages(t0), 20); return; }
    const plus = (ms, f) => setTimeout(f, Math.max(0, ms - ecoule));
    // Dés qui roulent puis s'arrêtent
    for (const [debut, n] of [[150, 9], [450, 9]]) for (let i = 0; i < n; i++) plus(debut + i * (60 + i * 12), () => K.bruit(0.04, 0.18 - i * 0.012, 2200 + Math.random() * 1500, 3));
    // Cartes qui glissent
    plus(250, () => K.bruit(0.35, 0.1, 900, 0.6)); plus(550, () => K.bruit(0.35, 0.1, 1100, 0.6));
    // Les cinq tuiles L U D I K qui tombent, de plus en plus aigu
    [0, 1, 2, 3, 4].forEach(i => plus(840 + i * 130, () => { K.son(180 + i * 30, 0.12, 'triangle', 0.25); K.bruit(0.05, 0.12, 800, 1); }));
    // Petit jingle final
    [[523, 1600], [659, 1720], [784, 1840], [1047, 1980]].forEach(([f, t], k) => plus(t, () => K.son(f, k === 3 ? 0.4 : 0.14, 'triangle', 0.18)));
  }

  /* Un « toc » discret sur chaque bouton (les mini-jeux gardent leurs propres sons) */
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest('button, [data-a], .pion, .jeu, a[href]');
    if (!b || b.disabled || b.closest('.mini-scene')) return;
    Ludik.kit?.clic?.();
  }, { capture: true, passive: true });

  /* --- Événements --- */
  $('#joueurs').addEventListener('submit', e => {
    e.preventDefault();
    ajouter($('#nom').value);
    dessinerJoueurs(); // le champ reste ouvert pour le joueur suivant
  });

  $('#joueurs').addEventListener('focusout', e => {
    if (e.target.id !== 'nom') return;
    const nom = e.target.value;
    setTimeout(() => { // laisse passer un éventuel envoi
      if (!saisie || document.activeElement?.id === 'nom') return;
      ajouter(nom);
      saisie = false;
      dessinerJoueurs();
    }, 0);
  });

  $('#joueurs').addEventListener('click', e => {
    if (e.target.closest('#plus')) { saisie = true; dessinerJoueurs(); return; }
    const b = e.target.closest('button[data-i]');
    if (!b) return;
    joueurs.splice(+b.dataset.i, 1);
    sauver(); dessinerJoueurs();
  });

  $('#jeux').addEventListener('click', e => {
    const c = e.target.closest('.jeu[data-id]');
    if (c) lancer(c.dataset.id);
  });

  /* Bouton retour : un clic suffit en local ; en salle, il faut rester appuyé puis confirmer */
  let appuiLong = false, appui = null;
  const retour = $('#retour');
  retour.addEventListener('click', () => {
    if (!appuiLong) return fermer();
    if (!retour.dataset.fait) toast('Restez appuyé pour quitter la salle.');
    delete retour.dataset.fait;
  });
  const lacher = () => { clearTimeout(appui); retour.classList.remove('charge'); };
  retour.addEventListener('pointerdown', () => {
    if (!appuiLong) return;
    retour.classList.add('charge');
    appui = setTimeout(() => { lacher(); retour.dataset.fait = 1; navigator.vibrate?.(30); confirmerSortie(); }, 900);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => retour.addEventListener(t, lacher));
  retour.addEventListener('contextmenu', e => e.preventDefault());

  function confirmerSortie() {
    if (document.querySelector('.confirme')) return;
    document.querySelector('.toast')?.classList.remove('vu');
    const d = document.createElement('div');
    d.className = 'confirme';
    d.innerHTML = `<div class="boite" role="alertdialog" aria-modal="true" aria-labelledby="conf-t">
      <p id="conf-t" class="conf-titre">Quitter la salle ?</p>
      <p>Vous quitterez la partie en cours.</p>
      <div class="duo"><button type="button" class="gros clair" data-r="rester">Rester</button><button type="button" class="gros rose" data-r="quitter">Quitter</button></div></div>`;
    d.addEventListener('click', e => {
      const r = e.target.closest('[data-r]')?.dataset.r || (e.target === d ? 'rester' : null);
      if (!r) return;
      d.remove();
      if (r === 'quitter') fermer();
    });
    document.body.append(d);
    d.querySelector('[data-r=rester]').focus();
  }

  /* Pas de zoom au pincement (le double appui est neutralisé par touch-action en CSS) */
  ['gesturestart', 'gesturechange'].forEach(g => document.addEventListener(g, e => e.preventDefault(), { passive: false }));

  /* --- Local / en ligne --- */
  function mode(m) {
    $('#vue-mode').hidden = m !== 'mode';
    $('#vue-local').hidden = m !== 'local';
    $('#vue-ligne').hidden = m !== 'ligne';
    $('#nav-retour').hidden = m === 'mode';
    document.querySelector('.pied').hidden = m === 'mode';
    scrollTo(0, 0);
    if (m === 'ligne') window.Ludik.enLigne?.();
  }
  $('#m-local').addEventListener('click', () => mode('local'));
  $('#m-ligne').addEventListener('click', () => mode('ligne'));
  $('#nav-retour').addEventListener('click', () => mode('mode'));

  /* --- API publique pour les jeux --- */
  window.Ludik = {
    ajouterJeu(jeu) { jeux.push(jeu); dessinerJeux(); },
    toast,
    fermer,
    mode,
    ouvrirScene(titre, quandOnQuitte, options = {}) {
      if (typeof nettoyage === 'function') nettoyage();
      appuiLong = !!options.appuiLong;
      $('#partie-titre').textContent = titre;
      $('#scene').innerHTML = '';
      afficherPartie();
      nettoyage = quandOnQuitte;
      return $('#scene');
    },
    get joueurs() { return [...joueurs]; },
  };

  /* --- Mise à jour automatique ---
     À chaque modification publiée : augmenter VERSION ici ET dans version.json. */
  const VERSION = 93;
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
    const m = /^#[A-Z]{4}$/.test(location.hash) ? 'ligne' : 'mode';
    setTimeout(() => mode(m)); // laisse les scripts des jeux se charger
  }

  window.claude?.hot?.snapshot?.(() => ({ joueurs, vu: true }));
  window.claude?.hot?.ready ? window.claude.hot.ready(demarrer) : demarrer(window.claude?.hot?.data ?? {});
}
