# Voix du présentateur

Toutes les phrases lues par le présentateur sont dans `audio/voix/`.
- `audio/voix/INDEX.csv` (s'ouvre dans Excel ou Numbers) : une ligne par enregistrement — identifiant, fichier, type, thème, difficulté, texte lu — rangées par type puis par thème, chaque réponse sous sa question.
- Phrases fixes et thèmes : `intro-0` … `intro-10`, `manche-1..3`, `annonce-0..2`, `theme-…`, `alarme`, `mini`, `fin`.
- Questions : `q/<empreinte>.mp3`, et la bonne réponse correspondante : `r/<empreinte>.mp3` (l'empreinte vient du texte de la question).

Refaire un enregistrement précis :

```
python3 outils/voix/voix.py chercher "plus long fleuve"
python3 outils/voix/voix.py refaire q/q19yj261
python3 outils/voix/voix.py refaire intro-0 --texte "Bonsoir à tous !" --ton "encore plus enjoué"
```

Après un ajout de questions : `node outils/voix/phrases.js` puis `python3 outils/voix/voix.py lots`.
La clé Gemini se met dans `GEMINI_API_KEY` ou `~/.ludik-gemini-key`, jamais dans le dépôt.
