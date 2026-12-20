/* Ludik — boîte à outils commune aux jeux : Ludik.kit */
{
  const K = {};

  K.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  K.melanger = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  K.hasard = a => a[Math.random() * a.length | 0];

  /* Pioche sans répétition jusqu'à épuisement du paquet */
  K.pioche = liste => { let tas = []; return () => { if (!tas.length) tas = K.melanger(liste); return tas.pop(); }; };

  /* Remplace l'écran du jeu */
  K.ecran = (scene, html) => {
    scene.innerHTML = `<div class="ecran">${html}</div>`;
    scene.scrollTop = 0;
    return scene.firstElementChild;
  };
  K.clic = (racine, sel, fn) => racine.querySelector(sel).addEventListener('click', fn);

  /* « Passez le téléphone à… » puis carte secrète */
  K.passer = (scene, nom, secret, suite) => {
    const r = K.ecran(scene, `
      <p class="consigne">Passez le téléphone à</p>
      <p class="nom-geant">${K.esc(nom)}</p>
      <button class="gros" id="k-voir" type="button">C'est moi, voir</button>`);
    K.clic(r, '#k-voir', () => {
      const r2 = K.ecran(scene, `<div class="secret">${secret}</div>
        <button class="gros" id="k-ok" type="button">Compris, cacher</button>`);
      K.clic(r2, '#k-ok', suite);
    });
  };

  /* Distribue un secret à chaque joueur, à tour de rôle */
  K.distribuer = (scene, noms, secretDe, fin) => {
    let i = 0;
    const suivant = () => i < noms.length ? K.passer(scene, noms[i], secretDe(noms[i], i++), suivant) : fin();
    suivant();
  };

  /* Vote : on touche un nom, puis on confirme */
  K.vote = (scene, noms, { titre = 'Qui est-ce ?', aide = '', verbe = 'Accuser' } = {}, suite) => {
    const r = K.ecran(scene, `
      <h3>${titre}</h3>
      ${aide ? `<p>${aide}</p>` : ''}
      <div class="pions">${noms.map(n => `<button type="button" class="pion" data-n="${K.esc(n)}">${K.esc(n)}</button>`).join('')}</div>
      <button class="gros" id="k-conf" type="button" disabled>Choisissez un joueur</button>`);
    let choix = null;
    r.querySelector('.pions').addEventListener('click', e => {
      const b = e.target.closest('.pion');
      if (!b) return;
      r.querySelectorAll('.pion').forEach(x => x.classList.toggle('choisi', x === b));
      choix = b.dataset.n;
      const c = r.querySelector('#k-conf');
      c.disabled = false;
      c.textContent = `${verbe} ${choix}`;
    });
    K.clic(r, '#k-conf', () => choix && suite(choix));
  };

  /* Écran de fin */
  K.fin = (scene, { titre, texte = '', rejouer, quitter }) => {
    const r = K.ecran(scene, `
      <p class="victoire">${titre}</p>
      ${texte}
      <div class="duo">
        <button class="gros" id="k-rej" type="button">Rejouer</button>
        <button class="gros clair" id="k-quit" type="button">Tablée</button>
      </div>`);
    K.clic(r, '#k-rej', rejouer);
    K.clic(r, '#k-quit', quitter);
  };

  /* Compteur − / + */
  K.pasHtml = (id, val, fmt = v => v) => `<div class="pas" id="${id}"><button type="button" data-d="-1" aria-label="Moins">−</button><output>${fmt(val)}</output><button type="button" data-d="1" aria-label="Plus">+</button></div>`;
  K.pas = (racine, id, { val, min, max, fmt = v => v, change }) => {
    const el = racine.querySelector('#' + id);
    const o = { val };
    el.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      o.val = Math.min(max, Math.max(min, o.val + +b.dataset.d));
      el.querySelector('output').textContent = fmt(o.val);
      change?.(o.val);
    });
    return o;
  };

  /* Petits sons, sans fichier */
  let ctx;
  K.son = (freq = 660, duree = 0.08, type = 'square', volume = 0.15) => {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(volume, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duree);
      o.connect(g).connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + duree);
    } catch {}
  };
  K.boum = () => { K.son(90, 0.9, 'sawtooth', 0.35); K.son(55, 1.2, 'square', 0.25); };

  Ludik.kit = K;
}
