/* Ludik — le présentateur : synthèse vocale du téléphone, façon speakerine des années 60.
   Voix grave et posée, phrasé un peu lent, et un léger crépitement de vieux poste pendant qu'il parle. */
(() => {
  const synth = window.speechSynthesis;
  const V = Ludik.voix = { actif: !!synth };
  if (!synth) { V.dire = () => {}; V.stop = () => {}; return; }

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
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    synth.speak(u);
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
  V.dire = (texte, delai = 0) => {
    const t = setTimeout(() => {
      minuteurs.delete(t);
      const u = new SpeechSynthesisUtterance(texte);
      u.lang = 'fr-FR';
      if (voix) u.voice = voix;
      u.rate = 1; u.pitch = 1; u.volume = 1;
      u.onstart = debutCrepite;
      u.onend = u.onerror = finCrepite;
      synth.speak(u);
    }, Math.max(0, delai));
    minuteurs.add(t);
  };
  V.stop = () => {
    for (const t of minuteurs) clearTimeout(t);
    minuteurs.clear();
    synth.cancel();
    enCours = 0; clearInterval(crepite); crepite = null;
  };
})();
