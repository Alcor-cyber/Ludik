/* Ludik — liste de toutes les phrases du présentateur (identifiant, texte, type, thème, difficulté).
   Usage : node outils/voix/phrases.js  →  écrit outils/voix/phrases.json
   Les questions sont repérées par la même empreinte que dans js/quiz.js (cleQ), ce qui permet de les retrouver
   même si la banque est réordonnée. */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..');
global.Ludik = { QUIZ: [] };
for (const f of fs.readdirSync(path.join(R, 'js/jeux')).filter(f => f.startsWith('quiz-questions')).sort((a, b) => a.length - b.length || a.localeCompare(b)))
  eval(fs.readFileSync(path.join(R, 'js/jeux', f), 'utf8'));
const cleQ = q => { let h = 5381; for (const ch of q) h = (h * 33 ^ ch.charCodeAt(0)) >>> 0; return 'q' + h.toString(36); };
const slug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const P = [], f = (id, t, type, theme = '', d = '') => P.push({ id, t, type, theme, d });
const FIXES = [
  ['intro-0', 'Mesdames et messieurs, bonsoir ! Bienvenue dans le grand Quiz Ludik !'],
  ['intro-1', 'Manche un : Classique ! Les plus rapides marquent des points !'],
  ['intro-2', 'Manche deux : Au plus rapide ! Un seul gagnant par question !'],
  ['intro-3', 'Manche trois : Sprint final ! Rapide… et gare au malus !'],
  ['intro-4', 'Des thèmes pour tous les goûts : histoire, sciences, cinéma, sport, et bien d\'autres encore !'],
  ['intro-5', 'Le cinquante-cinquante retire deux mauvaises réponses !'],
  ['intro-6', 'Le Block empêche un adversaire de répondre !'],
  ['intro-7', 'Le Vol vous fait empocher les points d\'un adversaire !'],
  ['intro-8', 'Le fois-deux double vos points… et votre malus !'],
  ['intro-9', 'Et entre les manches, huit mini-jeux pour regagner des jokers !'],
  ['intro-10', 'Que le meilleur gagne !'],
  ['manche-1', 'Manche un : Classique !'], ['manche-2', 'Manche deux : Au plus rapide !'], ['manche-3', 'Manche trois : Sprint final !'],
  ['annonce-0', 'Première question !'], ['annonce-1', 'Question suivante !'], ['annonce-2', 'Dernière question !'],
  ['alarme', 'Alerte ! Un voleur a frappé !'], ['mini', 'Place au mini-jeu !'], ['fin', 'Et c\'est terminé ! Bravo à tous, et à bientôt !'],
  ['test-q', 'Question test ! Choisissez bonne réponse !'], ['test-r', 'La bonne réponse était : bonne réponse !'],
];
FIXES.forEach(([id, t]) => f(id, t, 'phrase fixe'));
[...new Set(Ludik.QUIZ.map(q => q.c)), 'Test'].forEach(c => f('theme-' + slug(c), `Thème : ${c === 'Test' ? 'test' : c} !`, 'thème', c));
const vus = new Set();
for (const q of Ludik.QUIZ) {
  const k = cleQ(q.q);
  if (vus.has(k)) continue;
  vus.add(k);
  f('q/' + k, q.q, 'question', q.c, q.d);
  f('r/' + k, `La bonne réponse était : ${q.r[0]} !`, 'réponse', q.c, q.d);
}
// Textes retouchés à la main (voix.py refaire --texte)
const ret = path.join(__dirname, 'retouches.json');
if (fs.existsSync(ret)) { const r = JSON.parse(fs.readFileSync(ret, 'utf8')); P.forEach(p => { if (r[p.id]) p.t = r[p.id]; }); }
fs.writeFileSync(path.join(__dirname, 'phrases.json'), JSON.stringify(P, null, 0).replace(/},{/g, '},\n{'));
console.log(P.length, 'phrases');
