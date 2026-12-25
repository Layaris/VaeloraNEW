"""Corpo della Guerriera: base anatomica femminile CC0 (MPFB2), atletica, posata sullo stesso scheletro del Guerriero.
Le ossa sono identiche per nome, gerarchia e posizione: tutte le mosse e le prese valgono. Cambia la carne: ogni osso del corpo femminile si porta dietro la sua parte
fino all'osso fermo del Guerriero (lungo l'osso si allunga, di traverso resta com'è). L'altezza vera (1,75 m) la dà la scala del nodo 'scheletro', uguale per tutto."""
import comune
comune.eredita('corpo.py', globals(), ("bu.crea(dati, 'm', 1.0, .45, .6, 1.0, extra=FORME", "bu.crea(dati, 'f', .72, .42, .6, 1.0, extra=FORME"),
    ("    fisse = json.load(open(os.path.join(QUI, 'ossa-riposo.json')))['ossa']\n", "    nate = {e.name: (np.array(e.head), np.array(e.tail)) for e in ao.data.edit_bones}; fisse = json.load(open(os.path.join(QUI, 'ossa-riposo.json')))['ossa']\n"),
    ('P = volto.modella(P); P = spiana(', 'P = spalle(posa_su(P, pesi_di(ob), nate, {n: (np.array(x[1]), np.array(x[2])) for n, x in fisse.items()})); va = np.array(fisse["head"][1]) - nate["head"][0]; parti = {g: ([np.array(p) + va for p in q], f) for g, (q, f) in parti.items()}; P = volto.modella(P); P = spiana('),
    ('x * .31 * b', 'x * -.06 * b'), ('.012 * ind', '.0 * ind'), ('P[:, 2] += alza_spalle(P)', 'P = collo(P, ph)'), ('(.0022 * np.exp', '(.0018 * np.exp'), ('- .0100 * np.exp(-((s_', '- .0085 * np.exp(-((s_'), ('do * .0040 *', 'do * .0020 *'))
from geo import V, norm, liscio
QUI = comune.G      # le posizioni di riposo delle ossa si leggono da lì
SCALA_CORPO = .94   # nodo 'scheletro' nel file del gioco: 1,86 -> 1,75 m
FORME.clear(); FORME.update({
    'torso/torso-muscle-dorsi-incr': .35, 'torso/torso-vshape-incr': .10, 'stomach/stomach-tone-incr': .8,
    'breast/breast-volume-vert-up': .15, 'breast/breast-trans-up': .30, 'breast/breast-dist-decr': .10,
    **due('arms/*-upperarm-muscle-incr', .45), **due('arms/*-upperarm-shoulder-muscle-incr', .25), **due('arms/*-lowerarm-muscle-incr', .30), **due('legs/*-upperleg-muscle-incr', .35), **due('legs/*-lowerleg-muscle-incr', .35),
    'head/head-oval': .55, 'head/head-invertedtriangular': .20, 'head/head-fat-decr': .15, 'chin/chin-prominent-incr': .25, **due('cheek/*-cheek-bones-incr', .55), 'nose/nose-scale-horiz-decr': .30, 'nose/nose-width3-decr': .30, 'nose/nose-greek-incr': .15,
    **due('eyes/*-eye-corner2-up', .35), **due('eyes/*-eye-bag-decr', .4), 'mouth/mouth-lowerlip-volume-incr': .4, 'mouth/mouth-upperlip-volume-incr': .4, 'neck/neck-double-decr': .6})
TRONCO = ('pelvis', 'spine_01', 'spine_02', 'spine_03')
def pesi_di(ob):
    nomi = [g.name for g in ob.vertex_groups]; W = {n: np.zeros(len(ob.data.vertices)) for n in nomi}
    for i, v in enumerate(ob.data.vertices):
        for g in v.groups: W[nomi[g.group]][i] = g.weight
    return W
def posa_su(P, W, da, a):
    """P (n,3) con i pesi W {osso: (n,)}: ogni osso porta la carne dal riposo 'da' al riposo 'a' ({osso: (testa, coda)}).
    Bacino, schiena, collo e testa si spostano soltanto: se girassero con l'osso la schiena si inarcherebbe. Gli arti girano e si allungano lungo l'osso."""
    O, T = np.zeros_like(P), np.zeros(len(P)); tr = V(0, .014, .018)
    for n, w in W.items():
        if n not in da or w.max() <= 0: continue
        (h0, t0), (h1, t1) = da[n], a[n]
        if n in TRONCO: Q = P + tr
        elif n in ('neck_01', 'head'): Q = P + (a['head'][0] - da['head'][0]) * (.5 if n == 'neck_01' else 1) + tr * (.5 if n == 'neck_01' else 0)
        elif n.startswith('clavicle'): k = (abs(t1[0]) - abs(h1[0])) / (abs(t0[0]) - abs(h0[0])); s = np.sign(h0[0]); x = np.abs(P[:, 0]) - abs(h0[0]); Q = np.stack([s * (abs(h1[0]) + np.where(x > 0, x * k, x)), P[:, 1] + .012, P[:, 2] + .020], 1)
        else: d0, d1 = t0 - h0, t1 - h1; l0, l1 = np.linalg.norm(d0), np.linalg.norm(d1); R = np.array(Vector(d0).rotation_difference(Vector(d1)).to_matrix()); u = d0 / l0; X = P - h0; al = (X @ u)[:, None] * u; Q = h1 + (al * (l1 / l0) + (X - al)) @ R.T
        O += w[:, None] * Q; T += w
    return O / np.maximum(T, 1e-9)[:, None]
def collo(P, ph):
    """Il collo sta dentro la mandibola: sotto la linea che va dall'orecchio al mento la carne rientra, così il viso ha il suo contorno e la sua ombra anche di tre quarti."""
    x, y, z = P.T; S, A = volto.SCALA, volto.ALZA; y0 = ph[1] + (y - ph[1] - A[1]) / S[1]; riga = np.interp(y0, [-.150, -.135, -.105, -.070, -.045, -.028, -.018, .02], [1.6115, 1.6140, 1.6220, 1.6345, 1.6470, 1.6600, 1.6700, 1.700]); riga = ph[2] + (riga - ph[2]) * S[2] + A[2]
    m = liscio(-.001, .013, riga - z) * liscio(1.555, 1.600, z) * liscio(.055, .020, y) * liscio(.10, .06, np.abs(x)); su = np.exp(-((riga - z + .004) / .007) ** 2) * liscio(.030, .040, np.abs(x)) * liscio(-.02, -.035, y) * liscio(-.13, -.10, y)
    return np.stack([x * (1 - .17 * m) + np.sign(x) * .0015 * su, y, z], 1)
def spalle(P):
    """Spalle da donna sulle ossa del Guerriero: il deltoide rientra verso il collo di tre centimetri e la gabbia si stringe un poco; più giù il braccio torna sul suo osso, così mani e prese non si spostano."""
    x, y, z = P.T; a = np.abs(x); m = liscio(.10, .20, a) * liscio(.375, .245, a) * liscio(1.26, 1.36, z) * liscio(1.62, 1.54, z); g = liscio(1.18, 1.30, z) * liscio(1.52, 1.42, z) * liscio(.24, .16, a); return np.stack([x * (1 - .05 * g) - np.sign(x) * .030 * m, y, z - .006 * m], 1)
