#!/usr/bin/env python3
"""Ludik — les voix du présentateur (Gemini, voix « Sadachbia », style animateur télé des années 60).

La clé Gemini n'est jamais dans le dépôt : variable GEMINI_API_KEY, ou fichier ~/.ludik-gemini-key.

  node outils/voix/phrases.js                 met à jour la liste des phrases (après un ajout de questions)
  python3 outils/voix/voix.py index           réécrit audio/voix/INDEX.csv et liste.json
  python3 outils/voix/voix.py chercher TEXTE  trouve une phrase (identifiant, fichier, texte)
  python3 outils/voix/voix.py refaire ID|TEXTE [--texte "nouveau texte"] [--ton "consigne"]
                                              réenregistre une seule phrase
  python3 outils/voix/voix.py lots [TAILLE] [MAX_REQUETES]
                                              enregistre toutes les phrases manquantes, par lots
                                              (quota Google : 100 requêtes par jour)
"""
import json, base64, urllib.request, urllib.error, subprocess, os, time, sys, re, csv, unicodedata

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.normpath(os.path.join(ICI, '..', '..'))
OUT = os.path.join(RACINE, 'audio', 'voix')
TMP = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'ludik-voix')
VOIX = 'Sadachbia'
MODELE = 'gemini-2.5-flash-preview-tts'
TON = ("Tu es un animateur de jeu télévisé français des années 60, survolté, enthousiaste, qui s'amuse énormément, "
       "qui s'exclame et appuie sur les mots, avec un sourire dans la voix. Prononce \"quiz\" à l'anglaise (kouize).")
FILTRE = 'highpass=f=250,lowpass=f=6500,equalizer=f=2200:t=q:w=1.5:g=4,aecho=0.8:0.2:25:0.06,volume=1.3'
ROGNE = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,'


def phrases():
    return json.load(open(os.path.join(ICI, 'phrases.json')))


def cle():
    k = os.environ.get('GEMINI_API_KEY')
    if not k:
        f = os.path.expanduser('~/.ludik-gemini-key')
        if os.path.exists(f): k = open(f).read().strip()
    if not k: sys.exit('Clé Gemini absente : GEMINI_API_KEY ou ~/.ludik-gemini-key')
    return k


def requete(texte):
    corps = {"contents": [{"parts": [{"text": texte}]}],
             "generationConfig": {"responseModalities": ["AUDIO"],
                                  "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": VOIX}}}}}
    for _ in range(8):
        req = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{MODELE}:generateContent',
                                     data=json.dumps(corps).encode(),
                                     headers={'Content-Type': 'application/json', 'x-goog-api-key': cle()})
        try:
            r = json.load(urllib.request.urlopen(req, timeout=600))
            return base64.b64decode(r['candidates'][0]['content']['parts'][0]['inlineData']['data'])
        except urllib.error.HTTPError as e:
            msg = e.read().decode()
            q = re.search(r'Quota exceeded.{0,160}', msg)
            print('HTTP', e.code, q.group(0) if q else msg[:200], flush=True)
            if 'per_day' in msg or 'PerDay' in msg: sys.exit('Quota du jour atteint.')
            m = re.search(r'"retryDelay": "(\d+)', msg)
            time.sleep(int(m.group(1)) + 2 if m else 30)
        except Exception as e:
            print('ERR', e, flush=True); time.sleep(15)
    return None


def pcm_vers_wav(pcm, wav):
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', '-', wav], input=pcm, check=True)


def exporter(wav, dest, debut=None, fin=None):
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    coupe = (['-ss', f'{debut:.3f}', '-to', f'{fin:.3f}'] if debut is not None else [])
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *coupe, '-i', wav, '-af', ROGNE + FILTRE, '-b:a', '40k', dest], check=True)


def duree(wav):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav],
                                capture_output=True, text=True).stdout)


def silences(wav, d):
    r = subprocess.run(['ffmpeg', '-i', wav, '-af', f'silencedetect=noise=-38dB:d={d}', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    return list(zip([float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)],
                    [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]))


def decouper(wav, n):
    """Coupe l'enregistrement d'un lot en n morceaux, aux silences entre les phrases."""
    total = duree(wav)
    def bornes(s):
        b, prec = [], 0.0
        for a, z in s: b.append((prec, a + 0.05)); prec = max(0, z - 0.08)
        return b + [(prec, total)]
    for d in (1.2, 1.0, 1.4, 0.8, 1.6, 0.7, 1.8, 0.6):
        s = [x for x in silences(wav, d) if x[0] > 0.05 and x[1] < total - 0.05]
        if len(s) == n - 1: return bornes(s)
        if len(s) > n - 1 and d >= 1.2:
            s2 = sorted(sorted(s, key=lambda x: x[1] - x[0], reverse=True)[:n - 1])
            if min(z - a for a, z in s2) >= 0.9: return bornes(s2)
    return None


def apparier(wav, lot):
    """Associe les morceaux de l'enregistrement aux phrases, même si la voix en a sauté ou fusionné une.
    Programmation dynamique sur les durées : seule une phrase reconnue sans ambiguïté est gardée ;
    les autres sont rendues pour un prochain lot."""
    import math
    total = duree(wav)
    s = [x for x in silences(wav, 0.7) if x[0] > 0.05 and x[1] < total - 0.05]
    segs, prec = [], 0.0
    for a, z in s: segs.append((prec, a + 0.05)); prec = max(0, z - 0.08)
    segs.append((prec, total))
    n, m = len(segs), len(lot)
    d = [z - a for a, z in segs]
    car = [len(p['t']) for p in lot]
    # Débit de la voix (s par caractère) : médiane des morceaux, robuste si la voix s'arrête en route
    import statistics
    vit = statistics.median(d[k] / car[k] for k in range(min(n, m)))
    att = [c * vit for c in car]
    ec = lambda dur, exp: math.log(max(0.05, dur) / exp) ** 2
    INF = float('inf')
    D = [[INF] * (m + 1) for _ in range(n + 1)]; B = [[None] * (m + 1) for _ in range(n + 1)]
    D[0][0] = 0
    for i in range(n + 1):
        for j in range(m + 1):
            c = D[i][j]
            if c == INF: continue
            opts = []
            if i < n and j < m: opts.append((i + 1, j + 1, c + ec(d[i], att[j]), 'un'))
            if i < n and j + 1 < m: opts.append((i + 1, j + 2, c + ec(d[i], att[j] + att[j + 1]) + 0.4, 'fusion'))
            if i + 1 < n and j < m: opts.append((i + 2, j + 1, c + ec(segs[i + 1][1] - segs[i][0], att[j]) + 0.4, 'coupe'))
            if j < m: opts.append((i, j + 1, c + 1.0, 'saute'))
            if i < n: opts.append((i + 1, j, c + 1.0, 'trop'))
            for a, b, v, k in opts:
                if v < D[a][b]: D[a][b] = v; B[a][b] = (i, j, k)
    # Fin libre : si la voix s'est arrêtée en route, les phrases non lues ne coûtent presque rien
    j = min(range(m + 1), key=lambda x: D[n][x] + 0.05 * (m - x))
    i, chemin = n, []
    while (i, j) != (0, 0):
        pi, pj, k = B[i][j]; chemin.append((pi, pj, k)); i, j = pi, pj
    chemin.reverse()
    # Par prudence, on écarte aussi les deux phrases de part et d'autre d'un accroc (décalage possible)
    douteux = {pj + o for pi, pj, k in chemin if k != 'un' for o in (-2, -1, 0, 1, 2)}
    gardes = [(segs[pi][0], segs[pi][1], lot[pj]) for pi, pj, k in chemin
              if k == 'un' and pj not in douteux and ec(d[pi], att[pj]) < 0.2]
    ok = {g[2]['id'] for g in gardes}
    return gardes, [p for p in lot if p['id'] not in ok]


def fichier(id_): return os.path.join(OUT, id_ + '.mp3')


def index():
    """INDEX.csv : un enregistrement par ligne, rangé par type puis thème, pour s'y retrouver."""
    ordre = {'phrase fixe': 0, 'thème': 1, 'question': 2, 'réponse': 2}  # chaque réponse suit sa question
    P = sorted(phrases(), key=lambda p: (ordre.get(p['type'], 9), p['theme'], p['id'][2:] if '/' in p['id'] else p['id'], p['type']))
    with open(os.path.join(OUT, 'INDEX.csv'), 'w', newline='', encoding='utf-8-sig') as f:
        w = csv.writer(f, delimiter=';')
        w.writerow(['identifiant', 'fichier', 'type', 'thème', 'difficulté', 'texte lu', 'enregistré'])
        for p in P:
            w.writerow([p['id'], f"audio/voix/{p['id']}.mp3", p['type'], p['theme'], p['d'], p['t'], 'oui' if os.path.exists(fichier(p['id'])) else 'non'])
    liste = sorted(os.path.relpath(os.path.join(d, x), OUT)[:-4] for d, _, fs in os.walk(OUT) for x in fs if x.endswith('.mp3'))
    json.dump(liste, open(os.path.join(OUT, 'liste.json'), 'w'))
    # Durées des phrases de l'intro : la vidéo d'ouverture se cale dessus
    durees = {i: round(duree(fichier(i)) * 1000) for i in liste if i.startswith('intro-')}
    with open(os.path.join(RACINE, 'js', 'voix-durees.js'), 'w') as f:
        f.write('/* Ludik — durées (ms) des phrases enregistrées de l\'intro, générées par outils/voix/voix.py index. */\n')
        f.write('Ludik.VOIX_DUREES = ' + json.dumps(dict(sorted(durees.items(), key=lambda x: int(x[0][6:])))) + ';\n')
    print(f'{len(liste)} enregistrements / {len(P)} phrases')


def norm(s):
    return unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode()


def chercher(texte):
    P = phrases()
    exact = [p for p in P if p['id'] == texte]
    return exact or [p for p in P if norm(texte) in norm(p['t'])]


def refaire(qui, nouveau=None, ton=None):
    trouves = chercher(qui)
    if len(trouves) != 1:
        for p in trouves[:20]: print(p['id'], '|', p['t'])
        sys.exit(f'{len(trouves)} phrases correspondent : précisez (identifiant ou texte plus long).')
    p = trouves[0]
    texte = nouveau or p['t']
    os.makedirs(TMP, exist_ok=True)
    pcm = requete(f"{TON} {ton or ''}\nTexte : {texte}")
    if pcm is None: sys.exit('Échec.')
    wav = os.path.join(TMP, 'une.wav'); pcm_vers_wav(pcm, wav); exporter(wav, fichier(p['id']))
    if nouveau:  # garde la trace du texte réellement lu, même après une mise à jour de la liste
        f = os.path.join(ICI, 'retouches.json')
        r = json.load(open(f)) if os.path.exists(f) else {}
        r[p['id']] = nouveau
        json.dump(r, open(f, 'w'), ensure_ascii=False, indent=1)
        P = phrases()
        for x in P:
            if x['id'] == p['id']: x['t'] = nouveau
        json.dump(P, open(os.path.join(ICI, 'phrases.json'), 'w'), ensure_ascii=False)
    print('refait', p['id'], '→', fichier(p['id']))
    index()


def lots(taille=35, max_req=95):
    os.makedirs(TMP, exist_ok=True)
    a_faire = [p for p in phrases() if not os.path.exists(fichier(p['id']))]
    print('à faire', len(a_faire), flush=True)
    consigne = TON + (" Lis les phrases ci-dessous une par une, dans l'ordre, sans rien ajouter ni numéroter, "
                      "et marque un long silence de deux secondes entre chaque phrase.\n\n")
    req, i, ratees = 0, 0, []
    while i < len(a_faire) and req < max_req:
        lot = a_faire[i:i + taille]; i += taille
        pcm = requete(consigne + '\n\n'.join(p['t'] for p in lot)); req += 1
        if pcm is None: ratees += lot; continue
        wav = os.path.join(TMP, 'lot.wav'); pcm_vers_wav(pcm, wav)
        gardes, reste = apparier(wav, lot)
        for a, z, p in gardes: exporter(wav, fichier(p['id']), a, z)
        ratees += reste
        print(f'lot : {len(gardes)}/{len(lot)} phrases gardées — requête {req}', flush=True)
    # Les lots ratés repassent en petits paquets s'il reste du quota
    while ratees and req < max_req:
        lot, ratees = ratees[:10], ratees[10:]
        pcm = requete(consigne + '\n\n'.join(p['t'] for p in lot)); req += 1
        if pcm is None: continue
        wav = os.path.join(TMP, 'lot.wav'); pcm_vers_wav(pcm, wav)
        gardes, reste = apparier(wav, lot)
        for a, z, p in gardes: exporter(wav, fichier(p['id']), a, z)
        ratees += reste
        print(f'petit lot : {len(gardes)}/{len(lot)} — requête {req}', flush=True)
    index()


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: print(__doc__); sys.exit()
    if a[0] == 'index': index()
    elif a[0] == 'chercher':
        for p in chercher(' '.join(a[1:])): print(p['id'], '|', p['type'], '|', p['theme'], '|', p['t'])
    elif a[0] == 'refaire':
        opts = {k: a[a.index(k) + 1] for k in ('--texte', '--ton') if k in a}
        qui = ' '.join(x for j, x in enumerate(a[1:], 1) if x not in opts.values() and x not in ('--texte', '--ton'))
        refaire(qui, opts.get('--texte'), opts.get('--ton'))
    elif a[0] == 'lots': lots(*(int(x) for x in a[1:3]))
    else: print(__doc__)
