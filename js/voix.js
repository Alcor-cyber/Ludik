/* Ludik — le présentateur : synthèse vocale du téléphone, façon speakerine des années 60.
   Voix grave et posée, phrasé un peu lent, et un léger crépitement de vieux poste pendant qu'il parle. */
(() => {
  const synth = window.speechSynthesis || { getVoices: () => [], speak() {}, cancel() {} };
  const V = Ludik.voix = { actif: true };

  // Phrases enregistrées (voix de présentateur) : liste des fichiers disponibles
  const DISPO = new Set();
  fetch('audio/voix/liste.json?t=' + Date.now()).then(r => r.json()).then(l => l.forEach(x => DISPO.add(x))).catch(() => {});
  const lecteur = new Audio();
  lecteur.preload = 'auto';
  let file = [];
  const suivant = () => {
    const id = file.shift();
    if (!id) return Ludik.musique?.baisser(false);
    Ludik.musique?.baisser(true);
    lecteur.muted = false;
    lecteur.src = `audio/voix/${id}.mp3`;
    lecteur.play().catch(() => suivant());
  };
  lecteur.addEventListener('ended', suivant);
  lecteur.addEventListener('error', suivant);
  const jouer = ids => { const libre = !file.length && (lecteur.paused || lecteur.ended); file.push(...ids); if (libre) suivant(); };

  // Une voix française, masculine de préférence
  let voix = null;
  const PREFERE = ['thomas', 'nicolas', 'henri', 'paul', 'daniel', 'mathieu', 'google français', 'french'];
  const choisir = () => {
    const fr = synth.getVoices().filter(v => /^fr(-|_|$)/i.test(v.lang));
    // Les voix « améliorées » / « naturelles » (iOS, Android, Edge) sonnent bien moins robotiques
    const note = v => { const n = v.name.toLowerCase();
      return (/premium|enhanced|amélioré|natural|neural|online/.test(n) ? 100 : 0) + (/google/.test(n) ? 40 : 0)
        + (/fr.FR/i.test(v.lang) ? 20 : 0) + (PREFERE.some(p => n.includes(p)) ? 10 : 0) + (v.localService === false ? 5 : 0); };
    voix = fr.sort((a, b) => note(b) - note(a))[0] || null;
  };
  choisir();
  synth.addEventListener?.('voiceschanged', choisir);

  // iOS n'accepte de parler qu'après un premier toucher : on « réveille » la voix à ce moment-là
  let eveille = false;
  document.addEventListener('pointerdown', () => {
    if (eveille) return;
    eveille = true;
    try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch {}
    // Débloque aussi le lecteur audio (iOS)
    if (!file.length && lecteur.paused) { lecteur.muted = true; lecteur.src = 'audio/voix/intro-0.mp3'; lecteur.play().then(() => { lecteur.pause(); lecteur.muted = false; }).catch(() => { lecteur.muted = false; }); }
  }, { capture: true, passive: true });

  // Crépitement de vieux téléviseur pendant que le présentateur parle
  let crepite = null, enCours = 0;
  const debutCrepite = () => {
    enCours++;
    if (crepite) return;
    crepite = setInterval(() => {
      const K = Ludik.kit;
      if (!K?.bruit) return;
      K.bruit(0.25, 0.012, 2500, 0.4);
      if (Math.random() < 0.5) K.bruit(0.008, 0.05 + Math.random() * 0.05, 4000 + Math.random() * 3000, 2);
    }, 120);
  };
  const finCrepite = () => { enCours = Math.max(0, enCours - 1); if (!enCours) { clearInterval(crepite); crepite = null; } };

  const minuteurs = new Set();
  // ids : une ou plusieurs phrases enregistrées ; sinon la voix du téléphone lit le texte
  V.dire = (texte, delai = 0, ids) => {
    const t = setTimeout(() => {
      minuteurs.delete(t);
      const l = ids ? [].concat(ids) : [];
      if (l.length && l.every(x => DISPO.has(x))) return jouer(l);
      const u = new SpeechSynthesisUtterance(texte);
      u.lang = 'fr-FR';
      if (voix) u.voice = voix;
      u.rate = 1; u.pitch = 1; u.volume = 1;
      u.onstart = () => { debutCrepite(); Ludik.musique?.baisser(true); };
      u.onend = u.onerror = () => { finCrepite(); if (!enCours) Ludik.musique?.baisser(false); };
      synth.speak(u);
    }, Math.max(0, delai));
    minuteurs.add(t);
  };
  V.stop = () => {
    for (const t of minuteurs) clearTimeout(t);
    minuteurs.clear();
    synth.cancel();
    file = []; lecteur.pause(); Ludik.musique?.baisser(false);
    enCours = 0; clearInterval(crepite); crepite = null;
  };
})();
