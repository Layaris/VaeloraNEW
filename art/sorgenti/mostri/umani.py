"""I corpi umani dei nemici: predone, predona e bruto. Ricrea tutto da zero:
  python3 art/sorgenti/mostri/umani.py <cartella mpfb2> <cartella di lavoro> [predone|predona|bruto ...] [--prova]
Corpo di partenza CC0 (vedi CREDITS.md), poi tutto nostro: proporzioni, volto, abiti scolpiti come volumi attorno al corpo, colori, tre livelli.
Le mosse di spada vengono dai movimenti del nostro guerriero, arco e parata dal nostro scheletro (moto_umani.py).
Tessuti: materiale 'corpo', la specie li tinge. Pelle, cuoio, ferro, capelli: materiale 'occhi', che non si tinge mai."""
import sys, os, json, struct, io, time, subprocess
import bpy, numpy as np
from mathutils import Vector
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
QUI = os.path.dirname(os.path.abspath(__file__)); RADICE = os.path.abspath(QUI + '/../../..'); USCITA = RADICE + '/apps/client/public/modelli/mostri'
sys.path[:0] = [QUI, os.path.abspath(QUI + '/../personaggi/paesani')]
from forma import V, unita, Rumore, gradino, Campo, rete, asse
import quadrupedi as Q
from corpo import Corpo, due
from posa import asse as gira_asse

RUM, RUM2 = Rumore(41), Rumore(67); PASSO = float(os.environ.get('PASSO', .0048))   # PASSO=.009 per una prova veloce
G2 = lambda A: np.stack([A[..., 0], A[..., 2], -A[..., 1]], -1)      # da Blender (z in alto, fronte -y) al gioco (y in alto, fronte +z)
mix = lambda a, b, t: a + (np.asarray(b, float) - a) * np.asarray(t)[..., None]
NOMI = {'pelvis': 'bacino', 'spine_01': 'lombi', 'spine_02': 'dorso', 'spine_03': 'torace', 'neck_01': 'collo', 'head': 'testa', 'clavicle': 'clavicola', 'upperarm': 'omero', 'lowerarm': 'avambraccio', 'hand': 'mano', 'thigh': 'femore', 'calf': 'tibia', 'foot': 'piede', 'ball': 'punta'}
def nome_osso(n):
    if n in NOMI: return NOMI[n]
    b, _, l = n.rpartition('_'); b = b if b in NOMI else 'hand' if b.split('_')[0] in ('index', 'middle', 'ring', 'pinky', 'thumb') else None
    return None if b is None else NOMI[b] + ('_s' if l == 'l' else '_d')
CATENA = ['bacino', 'lombi', 'dorso', 'torace', 'collo', 'testa'] + [x + l for l in ('_s', '_d') for x in ('clavicola', 'omero', 'avambraccio', 'mano', 'femore', 'tibia', 'piede', 'punta')] + ['arma', 'arco', 'corda']
PADRE = dict(bacino=None, lombi='bacino', dorso='lombi', torace='dorso', collo='torace', testa='collo', arma='mano_d', arco='mano_s', corda='arco')
for l in ('_s', '_d'): PADRE.update({'clavicola' + l: 'torace', 'omero' + l: 'clavicola' + l, 'avambraccio' + l: 'omero' + l, 'mano' + l: 'avambraccio' + l, 'femore' + l: 'bacino', 'tibia' + l: 'femore' + l, 'piede' + l: 'tibia' + l, 'punta' + l: 'piede' + l})
IX = {n: i for i, n in enumerate(CATENA)}

# ---------------------------------------------------------------- le tre schede
MANO = {**due('hands/*-hand-scale-incr', .15)}
SCHEDE = {
 'predone': dict(sesso='m', altezza=1.78, muscoli=.74, peso=.40, alto=.5, proporzioni=.85, vecchio=.22, testa=1.0, origine=dict(asian=.6, caucasian=.4), forme={**MANO, 'torso/torso-vshape-incr': .2, 'head/head-diamond': .4, 'head/head-fat-decr': .6, **due('cheek/*-cheek-bones-incr', .45), **due('cheek/*-cheek-volume-decr', .75), 'nose/nose-hump-incr': .5, 'nose/nose-width2-incr': .4, 'nose/nose-scale-depth-incr': .3, 'eyebrows/eyebrows-trans-down': .7, 'eyebrows/eyebrows-angle-down': .7, 'eyebrows/eyebrows-trans-forward': .6, 'chin/chin-width-incr': .3, 'chin/chin-prominent-incr': .3, 'mouth/mouth-angles-down': .4, **due('eyes/*-eye-height2-decr', .12)}),
 'predona': dict(sesso='f', altezza=1.68, muscoli=.66, peso=.36, alto=.55, proporzioni=.95, vecchio=.05, testa=1.0, origine=dict(asian=.65, caucasian=.35), forme={'head/head-oval': .4, 'head/head-triangular': .2, 'head/head-fat-decr': .3, **due('cheek/*-cheek-bones-incr', .4), 'nose/nose-scale-horiz-decr': .3, 'nose/nose-hump-incr': .2, 'chin/chin-triangle': .4, 'chin/chin-width-decr': .3, 'eyebrows/eyebrows-angle-down': .5, 'eyebrows/eyebrows-trans-down': .3, **due('eyes/*-eye-corner2-up', .5), 'mouth/mouth-angles-down': .15}),
 'bruto': dict(sesso='m', altezza=1.92, muscoli=1., peso=.80, alto=.5, proporzioni=.55, vecchio=.30, testa=.95, origine=dict(asian=.5, caucasian=.5), forme={**due('hands/*-hand-scale-incr', .6), 'torso/torso-muscle-pectoral-incr': 1., 'torso/torso-muscle-dorsi-incr': 1., 'torso/torso-scale-depth-incr': .5, 'torso/measure-shoulder-dist-incr': .8, 'stomach/stomach-pregnant-incr': .22, **due('arms/*-upperarm-shoulder-muscle-incr', 1.4), **due('arms/*-upperarm-muscle-incr', 1.8), **due('arms/*-lowerarm-muscle-incr', 1.7), 'neck/neck-scale-horiz-incr': 1., 'neck/neck-scale-depth-incr': .8,
        'head/head-square': .8, 'head/head-fat-incr': .2, 'forehead/forehead-scale-vert-decr': .5, 'chin/chin-width-incr': .9, 'chin/chin-bones-incr': .9, 'chin/chin-prominent-incr': .5, 'nose/nose-width2-incr': .8, 'nose/nose-width3-incr': .7, 'nose/nose-hump-incr': .6, 'nose/nose-flaring-incr': .5, 'eyebrows/eyebrows-trans-down': 1., 'eyebrows/eyebrows-trans-forward': 1., 'eyebrows/eyebrows-angle-down': .6, 'mouth/mouth-scale-horiz-incr': .4, 'mouth/mouth-angles-down': .5, **due('eyes/*-eye-height2-decr', .14)}),
}
VOLTO = dict(predone=dict(pelle=(.590, .405, .300), barba=.75, capelli=(.085, .066, .055), iride=(.26, .17, .08), sfregio=1.), predona=dict(pelle=(.690, .490, .375), barba=0., capelli=(.080, .058, .052), iride=(.22, .30, .16), sfregio=0.), bruto=dict(pelle=(.560, .375, .285), barba=1., capelli=(.110, .080, .060), iride=(.20, .15, .10), sfregio=1.))

# ---------------------------------------------------------------- corpo a riposo, pugni chiusi, distanza dalla pelle
class Umano:
    def __init__(s, dati, nome):
        c = Corpo(dati, SCHEDE[nome]); s.nome, s.H = nome, SCHEDE[nome]['altezza']; o = c.ossa; H = lambda n: o[n][1]; v = c.v.copy(); D, P = {}, {}; norm = lambda a: a / np.linalg.norm(a); s.presa = {}
        for k in 'lr':      # le dita si chiudono attorno all'impugnatura
            dm = norm(H('middle_01_' + k) - H('hand_' + k)); lat = norm(H('index_01_' + k) - H('pinky_01_' + k)); lat = norm(lat - dm * (lat @ dm)); nn = np.cross(dm, lat) * (1 if k == 'l' else -1)
            for dito, an3 in (('index', (60, 80, 48)), ('middle', (64, 84, 50)), ('ring', (68, 84, 50)), ('pinky', (70, 82, 48)), ('thumb', (24, 36, 44))):
                R = np.eye(3); piega = np.cross(dm, nn); g = .90
                if dito == 'thumb': dt = norm(H('thumb_02_' + k) - H('thumb_01_' + k)); piega = norm(np.cross(dt, norm(nn * .8 - lat * .9)))
                for i in (1, 2, 3):
                    n = f'{dito}_0{i}_{k}'; pa = o[n][0]; P[n] = H(n) if i == 1 else P[pa] + D[pa] @ (H(n) - H(pa)); R = R @ gira_asse(piega, np.radians(an3[i - 1]) * g); D[n] = R; w = c.w[n]; j = w > 0; v[j] += w[j, None] * (P[n] + (c.v[j] - H(n)) @ R.T - c.v[j])
            s.presa['_s' if k == 'l' else '_d'] = G2(np.mean([P[f'{d}_02_{k}'] for d in ('index', 'middle', 'ring', 'pinky')], 0) * .55 + np.mean([H(f'{d}_01_{k}') for d in ('index', 'middle', 'ring', 'pinky')], 0) * .45 + nn * .012); s.presa['asse_' + k] = G2(lat)
        s.v = G2(v); s.q = c.f; s.T = np.array([t for q in c.f for t in ((q[0], q[1], q[2]), (q[0], q[2], q[3]) if len(q) > 3 else (q[0], q[1], q[2]))]); s.T = s.T[[len(set(t)) == 3 for t in s.T.tolist()]]; s.T = np.unique(s.T, axis=0)
        s.J = {}
        for n, (q, h, t) in o.items():
            m = nome_osso(n)
            if m and n in ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head') or n.rpartition('_')[0] in NOMI: s.J[m] = G2(h)
        s.J.update(arma=s.presa['_d'], arco=s.presa['_s'], corda=s.presa['_s']); s.fine = {l: G2(o['ball_' + k][2]) for l, k in (('_s', 'l'), ('_d', 'r'))}
        W = np.zeros((len(s.v), len(CATENA)))
        for n, w in c.w.items(): m = nome_osso(n) or 'bacino'; W[:, IX[m]] += w
        s.W = W / W.sum(1, keepdims=True); s.N = Q.normali(s.v, s.T); s.sotto_testa = s.J['testa'][1]
        s.occhi = [(G2(c.parti[f'helper-{k}-eye'][0]), [t for q in c.parti[f'helper-{k}-eye'][1] for t in ((q[0], q[1], q[2]), (q[0], q[2], q[3]) if len(q) > 3 else None) if t]) for k in 'lr']; s.E = np.mean([(a.max(0) + a.min(0)) / 2 for a, _ in s.occhi], 0); s.xo = abs((s.occhi[0][0].max(0) + s.occhi[0][0].min(0))[0] / 2)
        # campioni fitti della pelle: servono a misurare la distanza e a ereditare i pesi
        k = 4; b = np.array([(i / k, j / k, 1 - (i + j) / k) for i in range(k + 1) for j in range(k + 1 - i)]) * .94 + .02; t = s.T; s.cP = np.einsum('kj,ijd->ikd', b, s.v[t]).reshape(-1, 3); s.cN = unita(np.einsum('kj,ijd->ikd', b, s.N[t]).reshape(-1, 3)); s.cW = np.einsum('kj,ijd->ikd', b, s.W[t]).reshape(-1, len(CATENA)).astype(np.float32); s.alb = cKDTree(s.cP)
        m = s.v.max(0); x1 = m[0] + .06; s.xs = np.arange(0, x1, PASSO); s.ys = np.arange(-.02, m[1] + .20, PASSO); s.zs = np.arange(s.v[:, 2].min() - .16, m[2] + .06, PASSO); s.X = np.stack(np.meshgrid(s.xs, s.ys, s.zs, indexing='ij'), -1).reshape(-1, 3).astype(np.float32); s.f = (len(s.xs), len(s.ys), len(s.zs))
        d, i = s.alb.query(s.X, workers=-1); e = s.X - s.cP[i]; se = (e * s.cN[i]).sum(1); s.d = np.where(d < .008, se, np.sign(se) * d).astype(np.float32).reshape(s.f); s.vic = i
        W_ = s.cW[i]; g = lambda *n: sum(W_[:, IX[x]] for x in n); s.braccio = g('omero_s', 'avambraccio_s', 'mano_s'); s.gamba = g('femore_s', 'tibia_s', 'piede_s', 'punta_s'); s.capo = g('testa', 'collo'); s.u = s.lungo_braccio(s.X)
        s.m1, s.m2, s.m3 = s.sfuma(1.6), s.sfuma(3.2), s.sfuma(6.)
    def sfuma(s, k): D = np.concatenate([s.d[k_:0:-1] for k_ in (int(4 * k) + 2,)] + [s.d], 0); return gaussian_filter(D, k)[int(4 * k) + 2:].astype(np.float32).ravel()
    def lungo_braccio(s, x):
        """0 alla spalla, 1 al gomito, 2 al polso."""
        x = np.abs(x) * V(1, 0, 0) + x * V(0, 1, 1); a, b, c = s.J['omero_s'], s.J['avambraccio_s'], s.J['mano_s']; t1 = ((x - a) @ (b - a)) / ((b - a) @ (b - a)); t2 = ((x - b) @ (c - b)) / ((c - b) @ (c - b)); d1 = np.linalg.norm(x - a - np.clip(t1, 0, 1)[:, None] * (b - a), axis=1); d2 = np.linalg.norm(x - b - np.clip(t2, 0, 1)[:, None] * (c - b), axis=1); return np.where(d1 < d2, np.minimum(t1, 1), 1 + np.maximum(t2, 0)).astype(np.float32)
    def pesi(s, p, k=6):
        d, i = s.alb.query(p, k=k); w = 1 / (d + .004); return (s.cW[i] * w[..., None]).sum(1) / w.sum(1, keepdims=True)

# ---------------------------------------------------------------- gli abiti: volumi attorno al corpo
class Strato:
    """D: distanza sul lato sinistro; Ds: solo se i due lati sono diversi. orlo: distanza dal taglio, per cuciture e bordi."""
    def __init__(s, nome, u, D, orlo=None, Dd=None): s.nome = nome; f = u.f; assi = (u.xs.astype(np.float32), u.ys.astype(np.float32), u.zs.astype(np.float32)); s.cam = Campo(D.reshape(f) if Dd is None else Dd.reshape(f), *assi, None if Dd is None else D.reshape(f)); s.orlo = None if orlo is None else Campo(orlo.reshape(f).astype(np.float32), *assi)
def smax(a, b, k=.006): h = np.maximum(k - np.abs(a - b), 0) / k; return np.maximum(a, b) + h * h * k * .25
def smin(a, b, k=.006): return -smax(-a, -b, k)
class Guardaroba:
    def __init__(s, u, nome):
        s.u, s.nome = u, nome; X = u.X; s.x, s.y, s.z = X[:, 0], X[:, 1], X[:, 2]; s.vita = u.J['bacino'][1] + .055; s.y0 = u.J['torace'][1]; s.st = {}
        near = u.d.ravel() < .16; s.near = near; R1 = np.zeros(len(X), np.float32); R2 = R1.copy()
        def pieghe(k, g=RUM, o=2): r = np.zeros(len(X), np.float32); r[near] = g.nuvole(X[near] * np.array(k), o) - .5; return r
        s.p_lun, s.p_tra, s.p_gro = pieghe((22, 4.5, 22)), pieghe((9, 30, 9), RUM2), pieghe((7, 7, 7), RUM2, 3)
        def ell(y, q): i = (np.abs(u.v[:, 1] - y) < .02) & (u.W[:, [IX['bacino'], IX['lombi'], IX['dorso'], IX['femore_s'], IX['femore_d']]].sum(1) > .8); return q(u.v[i])
        s.rx, s.rz, s.zc = ell(s.vita, lambda v: np.abs(v[:, 0]).max()), ell(s.vita, lambda v: np.ptp(v[:, 2]) / 2), ell(s.vita, lambda v: (v[:, 2].max() + v[:, 2].min()) / 2)
        getattr(s, 'veste_' + ('bruto' if nome == 'bruto' else 'predone'))()
    def giro(s, x=None): x = s.u.X if x is None else x; return np.arctan2(x[:, 0] / s.rx, (x[:, 2] - s.zc) / s.rz)
    def metti(s, nome, D, orlo=None, Dd=None): s.st[nome] = Strato(nome, s.u, np.asarray(D, np.float32), orlo, None if Dd is None else np.asarray(Dd, np.float32)); return s.st[nome].cam.D.ravel()
    def gonna(s, orlo_y, largo, strappi=.012, sp=.010):
        th = s.giro(); t = np.clip((s.vita - s.y) / (s.vita - orlo_y), 0, 1.3); rx, rz = s.rx + .018 + largo * t ** .8, s.rz + .018 + largo * .95 * t ** .8; on = t * (.010 * np.sin(8 * th + 5 * s.p_gro) + .006 * np.sin(17 * th + 9 * s.p_gro)); e = (np.sqrt((s.x / rx) ** 2 + ((s.z - s.zc) / rz) ** 2) - 1) * np.minimum(rx, rz) - on
        cav = smax(e, -(e + sp), .004); d = np.where(s.y < s.vita - .05, cav, e); hem = orlo_y + strappi * (RUM(np.stack([th * 9, 0 * th, 0 * th], 1)) * 2 - 1) + .022 * np.cos(th * 2) - s.y; return smax(smax(d, hem, .004), s.y - s.vita - .02, .01), -hem
    def fascia(s, base, c, mezza, sp): return smax(base - sp, np.abs(c) - mezza, .005), mezza - np.abs(c)
    def gambe(s, u, calz=.014):
        ku = u.J['tibia_s'][1]; mol = gradino(ku - .20, ku - .10, s.y); d = u.m2 - calz - .010 * gradino(ku - .22, ku - .13, s.y) * gradino(ku + .02, ku - .08, s.y) - .013 * s.p_lun - .012 * s.p_tra * gradino(ku + .30, ku, np.abs(s.y)); d = d + 9 * (u.capo + u.braccio > .5); alto = s.vita + .01; s.metti('calzoni', smax(smax(d, s.y - alto), ku - .175 - s.y))
        g = np.arctan2(s.x - u.J['tibia_s'][0], s.z - u.J['tibia_s'][2]) / (2 * np.pi); f = (s.y / .040 + g + 40) % 1; d = u.m1 - .0085 - .0040 * f ** .7 + 9 * (s.gamba_no()); s.metti('fasce', smax(smax(d, s.y - (ku - .13)), .10 - s.y), np.minimum(f, 1 - f) * .04)
        suola = .010 * gradino(.026, .018, s.y); d = np.minimum(u.m2, u.m3 * .6 + u.m2 * .4) - .009 - suola + 9 * s.gamba_no(); s.metti('stivali', smax(smax(d, s.y - .155 - .012 * np.sin(g * 6.28)), -s.y, .003), .155 - s.y)
    def gamba_no(s): return s.u.gamba < .4
    def busto(s, manica, collo_y, sp=.013, orlo_y=None, largo=.07):
        u = s.u; ug = (manica - u.u) * .26; tor = 9. * ((s.u.capo > .5) & (s.y > collo_y + .03)); go = gradino(.6, .95, u.u) * gradino(1.35, 1.02, u.u) * u.braccio
        d = np.where(u.braccio > .5, u.m1, u.m2) - sp - .014 * s.p_gro - .012 * s.p_lun * (1 - u.braccio) - (.014 * s.p_tra + .005 * go) * u.braccio - .004 * gradino(manica - .25, manica - .05, u.u) * u.braccio; giu = s.vita - .012 - s.y
        scollo = s.y - collo_y - .55 * np.minimum(s.z - u.J['collo'][2] - .02, .0) + .9 * np.maximum(s.z - u.J['collo'][2] - .03, 0) * gradino(.10, .0, s.x)
        d = smax(smax(smax(d, -ug * (u.braccio > .3) - 9 * (u.braccio <= .3)), giu), scollo) + tor; o = np.minimum(np.where(u.braccio > .3, ug, 9), -scollo)
        if orlo_y: g, og = s.gonna(orlo_y, largo); d = smin(d, g, .02); o = np.where(s.y < s.vita - .05, og, o)
        return d, o
    def capelli(s, sp=.011, nodo=True):
        u = s.u; y, z = s.y - u.E[1], s.z - u.E[2]; r = np.zeros(len(s.y), np.float32); n = s.near & (u.capo > .3); r[n] = RUM.nuvole(u.X[n] * V(120, 26, 40), 2) - .5; d = u.m1 - sp - .020 * r + 9 * (u.capo < .3); taglio = smax((z + .088 - 1.35 * y - .030 * r - .010 * np.cos(s.x * 95)) / 1.7, -(y + .080 + .35 * (z + .15)), .01); d = smax(d, taglio, .010)
        if nodo: c = V(0, u.E[1] + .098, u.E[2] - .155); e = np.sqrt((s.x / .034) ** 2 + ((s.y - c[1]) / .030) ** 2 + ((s.z - c[2]) / .036) ** 2) - 1; d = smin(d, e * .032 - .006 * r, .018)
        s.metti('capelli', d)
    # ---- predone: camicia a mezza manica stretta in vita, brache, fasce ai polpacci, stivali bassi, cinghia di traverso
    def veste_predone(s):
        u = s.u; f = s.nome == 'predona'; s.gambe(u); s.metti('camicia', *s.busto(.80 if not f else .50, u.J['collo'][1] - .005, .013 if not f else .010, s.vita - .24, .065)); cam = s.st['camicia'].cam.D.ravel()
        cin = s.fascia(np.minimum(cam, s.st['calzoni'].cam.D.ravel()), s.y - s.vita - .004 * np.sin(s.giro() * 2), .031, .0085); s.metti('cintura', cin[0] + 9 * (u.braccio > .5), cin[1])
        n = unita(V(.62, .75, .0)); tr = []
        for seg in (1, -1): c = (s.x * seg) * n[0] - (s.y - s.y0 + .02) * n[1] * 1. + 0 * s.z; e = s.fascia(cam, c, .023, .0075); tr.append((smax(smax(e[0], s.vita - s.y), s.y - u.J['collo'][1] - .02) + 9 * (u.u > .05) * (u.braccio > .3), e[1]))
        s.metti('tracolla', tr[0][0], np.maximum(tr[0][1], tr[1][1]), tr[1][0])
        w = u.u; f_ = ((w * 5.2) % 1); br = np.minimum(np.minimum(w - 1.30, 1.90 - w) * .25, .05); s.metti('bracciali', smax(u.m1 - .0088 - .003 * f_ ** .7 + 9 * (u.braccio < .5), -br, .004), br)
        s.capelli()
        base = np.minimum.reduce([s.st[k].cam.D.ravel() for k in ('camicia', 'cintura', 'tracolla', 'calzoni')]); s.accessori(u, cam, base)
    def accessori(s, u, cam, base):
        E = u.E; y, z, x = s.y - E[1], s.z - E[2], s.x; ck = u.J['collo']; tutto = np.minimum(base, u.d.ravel()); capo = np.minimum(u.m1, s.st['capelli'].cam.D.ravel())
        f3 = lambda a, k: gaussian_filter(np.concatenate([np.minimum(a, .2).reshape(u.f)[int(4 * k) + 2:0:-1], np.minimum(a, .2).reshape(u.f)], 0), k)[int(4 * k) + 2:].ravel()
        # cappuccio: gonfio sulla nuca, punta molle dietro, mantellina sulle spalle
        t2 = f3(capo, 4.); cap = t2 - .024 - .012 * gradino(.02, -.12, y) - .020 * s.p_gro - .011 * s.p_lun + 9 * ((s.y < ck[1] + .02) & (u.capo < .2)); pu = np.sqrt((x / .050) ** 2 + ((y - .085) / .060) ** 2 + ((z + .185) / .070) ** 2) - 1; cap = smin(cap, pu * .05, .06); boc = (np.sqrt((x / .074) ** 2 + ((y + .012) / .100) ** 2) - 1) * .074; cap = smax(cap, -smax(boc, -.055 - z, .01), .012)
        so = f3(tutto, 5.); r = np.sqrt((x / 1.15) ** 2 + (s.z - ck[2] + .01) ** 2); scia = so - .017 - .014 * s.p_gro - .012 * s.p_lun; rr = .225 + .018 * np.sin(5 * np.arctan2(x, s.z) + 6 * s.p_gro) - r; scia = smax(smax(smax(scia, -rr), s.y - ck[1] - .06, .02), ck[1] - .20 - s.y); gola = smax(boc, .0 - z + -.02, .01); tot = smin(smax(cap, ck[1] - .03 - s.y), scia, .060); tot = smax(tot, -smax(boc, -.055 - z, .01), .012); s.metti('acc_cappuccio', tot, np.where(s.y < ck[1] + .03, rr, np.where(z > -.075, boc, 9)))
        m = np.minimum(u.m2 - .0085 - .007 * s.p_gro - .004 * s.p_tra, u.d.ravel() - .0042); m = f3(m, .8); lim = smax(smax(y + .022 + .10 * np.maximum(-z - .02, 0), -(y + .118 + .25 * z)), -z - .135, .01); s.metti('acc_maschera', smax(m, lim) + 9 * (u.capo < .4), -lim)
        fa = s.fascia(f3(capo, 1.2), y - .052 + .10 * (z + .08), .019, .0055); s.metti('acc_fascia', fa[0] + 9 * (u.capo < .4), fa[1])
        # gilet di cuoio senza maniche, aperto davanti
        g = f3(cam, 1.5) - .0095 - .006 * s.p_gro; ap = np.where(s.z > ck[2], .016 + .30 * np.maximum(s.y - s.y0 - .06, 0) + .20 * np.maximum(s.vita - .02 - s.y, 0) - x, -9); sb = (u.u - .02) * .26 - 9 * (u.braccio < .25); ori = np.maximum.reduce([ap, sb, s.vita - .115 - s.y, s.y - ck[1] - .012 + 1.2 * np.maximum(s.z - ck[2], 0)]); s.metti('acc_gilet', smax(np.where(s.y < s.vita + .03, np.minimum(g, f3(np.minimum(base, .2), 2.) - .010), g), ori), -ori)
        # mantella corta e pelliccia
        man = f3(base, 6.) - .021 - .018 * s.p_gro - .020 * s.p_lun; giu = s.y0 - .10 + .03 * np.cos(2 * np.arctan2(x, s.z)) + .02 * s.p_lun * 3 - s.y; o = np.maximum.reduce([giu, (u.u - .62) * .26 - 9 * (u.braccio < .3), s.y - ck[1] - .035]); s.metti('acc_mantella', smax(man, o, .008), -o)
        n = s.near & (s.y > s.y0 - .12); r = np.zeros(len(x), np.float32); r[n] = RUM.nuvole(u.X[n] * V(46, 16, 46), 3) - .5; pe = f3(base, 4.) - .040 - .055 * r; o = np.maximum.reduce([s.y0 + .085 - s.y - .05 * np.cos(np.arctan2(x, s.z) * 2) + .10 * r, (u.u - .42) * .26 - 9 * (u.braccio < .3), s.y - ck[1] - .045]); s.metti('acc_pelliccia', smax(pe, o, .02), -o)
        # corazza a lamelle: file di piastrine legate, spallacci tondi
        th = s.giro(); fi = s.y / .038; ri = fi % 1; co = (th * s.rx / .030 + .5 * (np.floor(fi) % 2)) % 1; pia = .0042 * (1 - ri) + .0016 * gradino(.02, .12, np.minimum(co, 1 - co)); l = f3(cam, 2.) - .012 - pia; o = np.maximum.reduce([(u.u - .0) * .26 - 9 * (u.braccio < .25), s.vita + .012 - s.y, s.y - ck[1] + .040 + 1.0 * np.maximum(s.z - ck[2], 0)]); s.metti('acc_corazza', smax(l, o), -o)
        us = u.u; fi = us * 5.5; ri = fi % 1; sp = f3(np.minimum(cam, u.m1), 3.) - .024 - .0060 * ri; o = np.maximum.reduce([(us - .66) * .26, (-.16 - us) * .26, -(s.x - u.J['omero_s'][0] + .040), (u.J['omero_s'][1] - .05 - .75 * (s.x - u.J['omero_s'][0]) - .10) - s.y]); s.metti('acc_spallacci', smax(sp, o) + 9 * (u.capo > .5), -o)
        # benda sull'occhio (il cappello di paglia e' in varianti.py)
        b1, b2 = (s.fascia(f3(capo, 1.2), y - .014 - .50 * (u.xo - sx), .0060, .0042) for sx in (x, -x)); oc = (np.sqrt(((x - u.xo) / .023) ** 2 + ((y + .002) / .020) ** 2) - 1) * .02; toppa = smax(u.m2 - .0060, smax(oc, -z - .03)); ba, bb = (b[0] + 9 * (u.capo < .4) for b in (b1, b2)); s.metti('acc_benda', np.minimum(toppa, smax(ba, -oc)), np.maximum(-oc, b1[1]), bb)
    # ---- bruto: petto nudo sotto una pettorina, braccia nude, cinturone alto, brache larghe
    def veste_bruto(s):
        u = s.u; s.gambe(u, .020); s.capelli(.006, False); cal = s.st['calzoni'].cam.D.ravel(); ck = u.J['collo']; d, o = s.gonna(s.vita - .30, .06, .02, .012); s.metti('grembiule', smax(np.where(True, d, d), np.abs(s.giro()) - 9), o)
        t = np.minimum(np.minimum(u.m2, cal), s.st['grembiule'].cam.D.ravel()); c = s.fascia(t, s.y - s.vita - .015, .062, .013); s.metti('cintura', c[0] + 9 * (u.braccio > .5), c[1]); n = unita(V(.66, .75, 0)); tr = []
        for seg in (1, -1): c = (s.x * seg) * n[0] - (s.y - s.y0 - .01) * n[1]; e = s.fascia(u.m2, c, .034, .011); tr.append((smax(smax(e[0], s.vita - s.y), s.y - ck[1] - .02) + 9 * (u.u > .05) * (u.braccio > .3), e[1]))
        s.metti('tracolla', tr[0][0], np.maximum(tr[0][1], tr[1][1]), tr[1][0]); w = u.u; f_ = ((w * 4.2) % 1); br = np.minimum(np.minimum(w - 1.22, 1.93 - w) * .27, .05); s.metti('bracciali', smax(u.m1 - .0105 - .004 * f_ ** .7 + 9 * (u.braccio < .5), -br, .004), br)
        base = np.minimum.reduce([s.st[k].cam.D.ravel() for k in ('cintura', 'tracolla', 'calzoni')] + [u.d.ravel()]); s.accessori(u, u.m2 - .002, base)
        x, y, z = s.x, s.y - u.E[1], s.z - u.E[2]; a = u.m2 - .012; bu = (np.sqrt(((x - u.xo) / .017) ** 2 + ((y - .002) / .010) ** 2) - 1) * .010; o = np.maximum.reduce([y - .040, -(y + .125 + .2 * z), -z - .115]); s.metti('acc_maschera_ferro', smax(smax(a, o), -smax(bu, -z - .03), .003) + 9 * (u.capo < .4), np.minimum(-o, bu))

TINTI = {'calzoni', 'camicia', 'grembiule', 'acc_cappuccio', 'acc_maschera', 'acc_fascia', 'acc_mantella'}      # stoffa: prende il colore della specie
TRI = {'stoffa': (5600, 1700, 620), 'cuoio': (3600, 1000, 340), 'pelle': (4200, 1100, 330), 'capelli': (900, 300, 110), 'acc_cappuccio': (2400, 700, 190), 'acc_maschera': (700, 220, 60), 'acc_fascia': (420, 140, 0), 'acc_gilet': (1800, 560, 160), 'acc_mantella': (1800, 560, 170), 'acc_pelliccia': (2600, 800, 220), 'acc_corazza': (2400, 640, 170), 'acc_spallacci': (1500, 420, 120), 'acc_cappello': (800, 260, 90), 'acc_benda': (420, 140, 0), 'acc_maschera_ferro': (900, 280, 70)}
VISTI = dict(predone=('acc_cappuccio', 'acc_maschera', 'acc_fascia', 'acc_gilet', 'acc_mantella', 'acc_pelliccia', 'acc_corazza', 'acc_spallacci', 'acc_benda'), predona=('acc_maschera', 'acc_fascia', 'acc_gilet', 'acc_mantella'), bruto=('acc_cappuccio', 'acc_pelliccia', 'acc_spallacci', 'acc_corazza', 'acc_maschera_ferro', 'acc_fascia'))

# ---------------------------------------------------------------- reti
def compatta(P, F): u, i = np.unique(F, return_inverse=True); return P[u], i.reshape(-1, 3)
def pezzi_grossi(P, F, minimo=300):
    """Via le briciole staccate dalla griglia."""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
    n = len(P); _, l = cc(coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), shape=(n, n)), directed=False); c = np.bincount(l[F[:, 0]]); return compatta(P, F[c[l[F[:, 0]]] > minimo])
class Parte:
    def __init__(s, nome, P, F, strati, tinta, n0=None): s.nome, s.P, s.F, s.strati, s.tinta = nome, P, F, strati, tinta
def costruisci(u, g):
    R = []; st = g.st
    def dal_campo(nome, chi, contro=()):
        a = [st[k].cam for k in chi]; D = np.minimum.reduce([c.D for c in a]); Dl = np.minimum.reduce([c.D if c.Ds is None else c.Ds for c in a]); P, q = rete(D, *a[0].assi, Dl); F = np.concatenate([q[:, :3], q[:, [0, 2, 3]]]); c = P[F].mean(1); k = np.ones(len(F), bool)
        for x in contro: k &= st[x].cam(c) > -.0045      # quello che sta sotto un altro strato non serve
        P, F = pezzi_grossi(P, F[k]); R.append(Parte(nome, P, F, chi, chi[0] in TINTI)); print('  ', nome, len(F))
    stoffa = [k for k in st if k in TINTI and not k.startswith('acc_')]; cuoio = [k for k in st if k not in TINTI and not k.startswith('acc_') and k != 'capelli']; dal_campo('stoffa', stoffa, cuoio); dal_campo('cuoio', cuoio); dal_campo('capelli', ['capelli'])
    c = u.v[u.T].mean(1); k = np.ones(len(u.T), bool)
    for x in stoffa + cuoio + ['capelli']: k &= st[x].cam(c) > -.007
    P, F = compatta(u.v, u.T[k]); R.append(Parte('pelle', P, F, ['pelle'], False))
    for n in VISTI[g.nome]: dal_campo(n, [n])
    return R

def zone(u, P, F, nome):
    """Pezze da stendere: davanti e dietro per il busto, dentro e fuori per braccia e gambe."""
    c = P[F].mean(1); n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); W = u.pesi(c, 3); g = lambda *a: sum(W[:, IX[x + l] if x + l in IX else IX[x]] for x in a for l in (('_s', '_d') if x not in IX else ('',))); fam = np.stack([g('bacino', 'lombi', 'dorso', 'torace', 'clavicola'), g('testa', 'collo'), g('omero'), g('avambraccio'), g('mano'), g('femore'), g('tibia'), g('piede', 'punta')], 1).argmax(1); s = c[:, 0] > 0; lab = fam * 8 + 4 * (s & (fam >= 2)); d = np.zeros(len(c), int)
    J = u.J; t = fam <= 1; zc = np.where(fam == 1, J['testa'][2] - .005, J['torace'][2] + .02); d[t] = (c[t, 2] > zc[t]); d[fam == 1] = np.where(c[fam == 1, 2] > J['testa'][2] + .015, 1, 0)
    for k, (a, b) in {2: ('omero', 'avambraccio'), 3: ('avambraccio', 'mano'), 5: ('femore', 'tibia'), 6: ('tibia', 'piede')}.items(): z = fam == k; A, B = J[a + '_s'], J[b + '_s']; q = np.abs(c[z]) * V(1, 0, 0) + c[z] * V(0, 1, 1); w = unita(B - A); r = q - A - ((q - A) @ w)[:, None] * w; d[z] = r @ unita(np.cross(w, np.cross(V(1, 0, 0) if k < 5 else V(0, 0, 1), w))) > 0
    d[fam == 4] = (c[fam == 4, 2] * .4 + c[fam == 4, 1] > .4 * J['arma'][2] + J['arma'][1]); d[fam == 7] = c[fam == 7, 1] > .03
    if nome in ('acc_cappello',): return (n[:, 1] > 0).astype(int)
    lab = lab + d; E = {}      # bordi puliti
    for i, t in enumerate(F):
        for a, b in ((0, 1), (1, 2), (2, 0)): E.setdefault((min(t[a], t[b]), max(t[a], t[b])), []).append(i)
    ad = np.array([v[:2] for v in E.values() if len(v) > 1]); vic = [[] for _ in F]; [(vic[a].append(b), vic[b].append(a)) for a, b in ad]
    for _ in range(6):
        L = lab.copy()
        for i, v in enumerate(vic):
            q = [L[j] for j in v]; k = max(set(q), key=q.count) if q else L[i]
            if q.count(k) >= 2 and q.count(L[i]) < 2: lab[i] = k
    return lab

# ---------------------------------------------------------------- colori
def cuci(o, a, b, p): return gradino(a - .0012, a, o) * gradino(b + .0012, b, o) * (RUM(p * 110) > .42)
def tinge(chi, u, p, n, o, ao, vol):
    """colore, ruvidita', metallo, rilievo dipinto (metri) per uno strato. Le stoffe sono chiare: il colore lo da' la specie."""
    x, y, z = p.T; g1 = RUM.nuvole(p * 9, 3); g2 = RUM2.nuvole(p * 30, 3); g3 = RUM.nuvole(p * 140, 2); uno = np.ones(len(p)); T = lambda c: np.tile(np.array(c, float), (len(p), 1)); me = 0 * uno; orlo = np.zeros(len(p)) if o is None else gradino(.012, .001, o) * (o > -.02)
    if chi in TINTI:
        fili = RUM(p * V(700, 90, 700)) * .5 + RUM2(p * V(120, 800, 120)) * .5; base = {'calzoni': (.50, .47, .43), 'grembiule': (.66, .62, .55), 'acc_mantella': (.60, .56, .50), 'acc_maschera': (.62, .58, .53), 'acc_fascia': (.80, .74, .66)}.get(chi, (.76, .71, .63)); c = T(base) * (.80 + .22 * g1 + .20 * fili)[:, None]; c = mix(c, c * V(.62, .56, .48), gradino(.55, .80, g2 * .6 + g1 * .5) * .55); c = mix(c, V(.34, .27, .19), gradino(.62, .15, y) * gradino(.40, .75, g1) * .55 * (chi == 'calzoni')); c = mix(c, c * .55, orlo * .55)
        if o is not None: c = mix(c, c * 1.45, cuci(o, .0125, .0150, p) * .7)
        cons = gradino(.60, .85, g2) * .35; c = mix(c, c * 1.35, cons * gradino(.4, .9, np.abs(n[:, 1]))); return c, .93 * uno, me, .00035 * fili + .0003 * g3
    if chi in ('fasce', 'bracciali'):
        f = 0 if o is None else gradino(.004, .0005, np.abs(o)); fili = RUM(p * V(500, 160, 500)); c = T((.52, .44, .33) if chi == 'fasce' else (.40, .27, .17)) * (.72 + .30 * g1 + .26 * fili)[:, None]; c = mix(c, c * .42, f * .7 * (chi == 'fasce')); c = mix(c, V(.24, .18, .12), gradino(.40, .12, y) * gradino(.3, .7, g1) * .7 * (chi == 'fasce')); return c, .88 * uno, me, .0004 * fili
    if chi == 'capelli': f = RUM(p * V(460, 46, 90)) * .55 + RUM2(p * V(130, 14, 30)) * .45; return T(V(.20, .135, .090) if u.nome != 'predona' else V(.13, .085, .070)) * (.25 + 1.5 * f)[:, None], .58 * uno, me, .0022 * f
    if chi == 'acc_pelliccia': f = RUM(p * V(330, 60, 330)) * .6 + RUM2.nuvole(p * V(120, 30, 120), 2) * .6; c = mix(T((.235, .175, .125)), V(.44, .345, .24), gradino(.30, .90, f)); return c * (.70 + .6 * g1)[:, None], .92 * uno, me, .0022 * f
    if chi == 'acc_cappello':
        r = np.hypot(x, z - u.E[2] + .085); a = np.arctan2(x, z - u.E[2] + .085); f = RUM(np.stack([a * 90, r * 20, 0 * r], 1)); gi = (r / .017) % 1; c = T((.60, .47, .26)) * (.62 + .55 * f)[:, None]; c = mix(c, c * .50, gradino(.18, .02, np.minimum(gi, 1 - gi)) * .7); c = mix(c, V(.24, .18, .11), gradino(.55, .8, g2) * .5); return c, .86 * uno, me, .0006 * f - .0006 * gradino(.2, 0, np.minimum(gi, 1 - gi))
    if chi in ('acc_corazza', 'acc_spallacci'):
        q = y / .038 if chi == 'acc_corazza' else u.lungo_braccio(p) * 5.5; ri = q % 1; th = np.arctan2(x / vol.rx, (z - vol.zc) / vol.rz); co = (th * vol.rx / .030 + .5 * (np.floor(q) % 2)) % 1; bo = gradino(.10, .02, np.minimum(ri, 1 - ri)); fo = gradino(.10, .05, np.hypot((co - .5) * .8, ri - .72)) if chi == 'acc_corazza' else 0 * x; gr = gradino(.55, .75, g3); c = T((.235, .215, .205)) * (.7 + .5 * g2)[:, None]; c = mix(c, V(.44, .27, .14), gradino(.58, .78, g1) * .6); c = mix(c, V(.62, .58, .52), gradino(.70, .98, ri if chi == 'acc_spallacci' else 1 - ri) * gr * .6); c = mix(c, V(.46, .10, .07), fo * .9); c = mix(c, c * .3, bo * .6); c = mix(c, V(.60, .44, .20), orlo * .75); return c, .42 + .30 * g2, .75 * (1 - fo) * (1 - .5 * gradino(.58, .78, g1)), -.0010 * bo - .0004 * gr
    if chi == 'acc_maschera_ferro': gr = gradino(.55, .75, g3); c = T((.27, .26, .26)) * (.65 + .6 * g2)[:, None]; c = mix(c, V(.42, .24, .12), gradino(.55, .75, g1) * .75); c = mix(c, V(.70, .66, .60), gradino(.006, .001, o) * (o > -.01) * .6); fe = gradino(.0022, .0008, np.abs(np.abs(x) - .014)) * gradino(-.050, -.056, y - u.E[1]) * gradino(-.098, -.090, y - u.E[1]) * (z > u.E[2] - .02); c = mix(c, V(.02, .02, .02), fe); return c, .45 + .3 * g2, .8 * (1 - fe) * uno, -.0010 * gr * .5 - .002 * fe
    # cuoio
    b = {'stivali': (.205, .135, .090), 'cintura': (.300, .180, .100), 'tracolla': (.270, .165, .100), 'acc_gilet': (.330, .215, .130), 'acc_benda': (.07, .06, .055)}[chi]; ven = np.abs(RUM.nuvole(p * 75, 2) - .5); c = T(b) * (.62 + .45 * g1 + .35 * g2)[:, None]; c = mix(c, c * 1.75 + .02, gradino(.56, .78, g2) * .45); c = mix(c, c * .55, gradino(.035, .0, ven) * .5); c = mix(c, c * .45, orlo * .6)
    if o is not None and chi != 'stivali': c = mix(c, V(.62, .52, .36), cuci(o, .0068, .0088, p) * .85)
    if chi == 'stivali': c = mix(c, V(.080, .062, .050), gradino(.024, .016, y)); c = mix(c, V(.33, .26, .18), gradino(.10, .02, y) * gradino(.35, .7, g1) * .6)
    if chi == 'cintura':      # fibbia di bronzo davanti
        a, b_ = np.abs(x), np.abs(y - vol.vita - (.015 if u.nome == 'bruto' else 0)); k = 1.6 if u.nome == 'bruto' else 1.; r = np.maximum(a / (.030 * k), b_ / (.027 * k)); fi = gradino(1.06, .98, r) * gradino(.60, .68, r) * (z > vol.zc); lin = gradino(.0035, .0020, np.abs(x + .002)) * (r < .8) * (z > vol.zc); fi = np.maximum(fi, lin); c = mix(c, V(.60, .42, .18) * (.7 + .5 * g2)[:, None], fi); me = .85 * fi; return c, np.where(fi > .5, .38, .62 + .2 * g2), me, .0012 * fi - .0006 * gradino(.035, 0, ven)
    return c, .60 + .22 * g2, me, -.0007 * gradino(.035, 0, ven)
def pelle(u, p, n, ao):
    v = VOLTO[u.nome]; q = p - u.E; ax, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2]; g1 = RUM.nuvole(p * 22, 3); g2 = RUM2.nuvole(p * 90, 3); po = RUM.nuvole(p * 520, 2); viso = gradino(-.15, -.11, y) * gradino(-.10, -.05, z); G = lambda a, b: np.exp(-(a / b) ** 2); c = np.tile(np.array(v['pelle']), (len(p), 1)) * (.80 + .22 * g1 + .16 * g2)[:, None]
    ros = viso * np.clip(G(ax, .013) * G(y + .038, .016) + .8 * G(ax - .042, .018) * G(y + .038, .018), 0, 1); c = mix(c, c * V(1.18, .80, .72), ros * .7); c = mix(c, c * V(.60, .52, .54), viso * G(ax - u.xo, .022) * G(y + .004, .015) * .60)      # occhi infossati
    b = v['barba']; zb = viso * gradino(-.052, -.064, y + .010 * np.cos(ax * 55)) * gradino(.004, .012, np.hypot(ax * .55, (y + .070) * 1.0)); zb = np.maximum(zb, viso * G(y + .058, .006) * gradino(.030, .022, ax)); c = mix(c, np.array(v['capelli']) * 1.2 + .03, b * zb * (.45 + .45 * gradino(.35, .65, RUM(p * 640))))
    la = viso * gradino(1.12, .9, np.hypot(ax / .0255, (y + .0715) / .0080)) * (z > -.02); c = mix(c, V(.42, .20, .17) if b else V(.56, .22, .19), la * .75); c = mix(c, c * .35, viso * G(y + .0712, .0014) * gradino(.028, .024, ax) * .9)
    so = viso * G(y - .0215 + .22 * np.maximum(.030 - ax, 0) + .20 * np.maximum(ax - .040, 0), .0055 if b else .0036) * gradino(.008, .014, ax) * gradino(.058, .048, ax); c = mix(c, np.array(v['capelli']), so * (.60 + .4 * gradino(.35, .6, RUM(p * V(700, 300, 300))))); c = mix(c, V(.05, .035, .03), viso * np.clip(G(np.hypot((ax - u.xo) / 1.7, y - .0015) - .0085, .0016), 0, 1) * (z > -.02) * .75)
    if v['sfregio']: t = q[:, 0] - .020 - .35 * (y + .03); s = viso * G(t, .0016 + .0008 * g2) * gradino(-.066, -.056, y) * gradino(.044, .030, y) * (q[:, 0] > 0); c = mix(c, V(.66, .40, .34), s * .8)
    sp = gradino(.55, .85, g1 * .7 + g2 * .4); c = mix(c, c * V(.62, .55, .48), sp * .45)
    return c, .58 + .16 * g2, 0 * ax, .00025 * po + .0006 * b * zb * RUM(p * 640)
def occhio(u, p):
    s = np.where(p[:, 0] > 0, 1, -1); c = V(0, 0, 0) + np.stack([s * u.xo, 0 * s + u.E[1], 0 * s + u.E[2]], 1); d = p - c; r = np.hypot(d[:, 0] + s * .0004, d[:, 1] - .0004); g = RUM.nuvole(p * 900, 2); c = np.tile(V(.66, .60, .55), (len(p), 1)); c = mix(c, V(.60, .34, .28), gradino(.008, .0125, r) * .6); c = mix(c, np.array(VOLTO[u.nome]['iride']) * 1.3 * (.6 + .8 * g)[:, None], gradino(.0063, .0057, r)); c = mix(c, V(.03, .02, .02), gradino(.0009, .0003, np.abs(r - .0060)) * .8); c = mix(c, V(.01, .01, .01), gradino(.0027, .0022, r)); c = c * gradino(.013, .002, d[:, 1])[:, None] ** .5; l = np.hypot(d[:, 0] - .0018, d[:, 1] - .0022); c = mix(c, V(1, 1, .97), gradino(.0013, .0008, l)); return c, .10 + 0 * r, 0 * r, 0 * r

def dipingi(u, g, parti, lato):
    """parti: [(Parte, P, F, uv)] gia' ridotte. Una tela sola per colore, rilievo e (ombra, ruvidita', metallo)."""
    C, N_, O = np.full((lato, lato, 3), .4), np.zeros((lato, lato, 3)) + V(.5, .5, 1), np.zeros((lato, lato, 3)) + V(1, .85, 0); tot = np.zeros((lato, lato), bool); sotto = [k for k in g.st if not k.startswith('acc_')]
    for pa, P, F, uv in parti:
        tri, bar = Q.riempi(uv, lato); m = (tri >= 0) & ~tot; t = tri[m]; b = bar[m][..., None]; I = F[t]; N = Q.normali(P, F); p = (P[I] * b).sum(1); n0 = unita((N[I] * b).sum(1)); e1, e2 = P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]; w = uv[t]; d1, d2 = w[:, 1] - w[:, 0], w[:, 2] - w[:, 0]; det = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; det = np.where(np.abs(det) < 1e-12, 1e-12, det)[:, None]; Ta = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det; Bi = -(e2 * d1[:, :1] - e1 * d2[:, :1]) / det; Ta = unita(Ta - n0 * (Ta * n0).sum(1, keepdims=True)); Bi = unita(Bi - n0 * (Bi * n0).sum(1, keepdims=True))
        campi = [g.st[k] for k in pa.strati if k in g.st]
        if campi:
            f = lambda x: np.minimum.reduce([c.cam(x) for c in campi]); q = p.copy()
            for _ in range(2): q -= np.clip(f(q), -.02, .02)[:, None] * n0
            d = np.zeros_like(q); e = .0032
            for j in range(3): h = np.zeros(3); h[j] = e; d[:, j] = f(q + h) - f(q - h)
            n = unita(d); ok = (n * n0).sum(1) > .3; n[~ok] = n0[~ok]; chi = np.stack([c.cam(q - n * .002) for c in campi], 1).argmin(1)
        elif pa.nome == 'pelle': _, i = u.alb.query(p, k=5); n = unita(u.cN[i].mean(1)); n = np.where(((n * n0).sum(1) > .3)[:, None], n, n0); q = p; chi = np.zeros(len(p), int)
        else: n, q, chi = n0, p, np.zeros(len(p), int)
        ao = 0.; campo = lambda x: np.minimum.reduce([g.st[k].cam(x) for k in set(sotto) | set(pa.strati) if k in g.st] + [u.pelle_cam(x)])
        for h, w_ in ((.008, .26), (.018, .28), (.040, .26), (.080, .20)): ao = ao + w_ * np.clip(1 - np.maximum(campo(q + n * h), 0) / h, 0, 1)
        ao = np.clip(1 - ao * .95, .20, 1); ao = np.maximum(ao, .75) if pa.nome == 'occhi' else ao; col, ru, me, ril = np.zeros((len(p), 3)), np.zeros(len(p)), np.zeros(len(p)), np.zeros(len(p)); e = .0011
        for k in range(max(1, len(campi))):
            z = chi == k
            if not z.any(): continue
            nome = campi[k].nome if campi else pa.nome; orl = campi[k].orlo if campi else None; fa = (lambda x, nn, a: pelle(u, x, nn, a)) if nome == 'pelle' else (lambda x, nn, a: occhio(u, x)) if nome == 'occhi' else (lambda x, nn, a: tinge(nome, u, x, nn, None if orl is None else orl(x), a, g)); r = fa(q[z], n[z], ao[z]); col[z], ru[z], me[z], ril[z] = r
            if lato > 600 and nome != 'occhi': ha = fa(q[z] + Ta[z] * e, n[z], ao[z])[3]; hb = fa(q[z] + Bi[z] * e, n[z], ao[z])[3]; n[z] = unita(n[z] - Ta[z] * ((ha - r[3]) / e)[:, None] - Bi[z] * ((hb - r[3]) / e)[:, None])
        ts = np.stack([(n * Ta).sum(1), (n * Bi).sum(1), (n * n0).sum(1)], 1); ts[:, 2] = np.maximum(ts[:, 2], .2); C[m] = col * (.55 + .45 * ao)[:, None]; N_[m] = unita(ts) * .5 + .5; O[m] = np.stack([ao, ru, me], 1); tot |= m
    print(f'  tela {lato}: coperta {tot.mean():.0%}'); im = lambda A: (np.clip(Q.allarga(A, tot, 8), 0, 1) * 255 + .5).astype(np.uint8); return im(C), im(N_), im(O)

# ---------------------------------------------------------------- file
def scrivi(percorso, nome, u, geo, tela, anim, extra):
    """geo: [(nodo, tinta?, P, N, uv, W, F)]."""
    from PIL import Image; buf = bytearray(); viste, acc = [], []; f32 = lambda a: np.ascontiguousarray(a, np.float32)
    def vista(b, tg=None):
        while len(buf) % 4: buf.append(0)
        viste.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(b), **({'target': tg} if tg else {}))); buf.extend(b); return len(viste) - 1
    def A(a, tipo, ct, tg=None, mm=False):
        r = dict(bufferView=vista(a.tobytes(), tg), componentType=ct, count=len(a), type=tipo)
        if mm: r['min'], r['max'] = np.atleast_1d(a.min(0)).tolist(), np.atleast_1d(a.max(0)).tolist()
        acc.append(r); return len(acc) - 1
    no = len(CATENA); nodi = [dict(name=n, translation=(u.J[n] - (u.J[PADRE[n]] if PADRE[n] else 0)).tolist()) for n in CATENA]
    for n in CATENA:
        if PADRE[n]: nodi[IX[PADRE[n]]].setdefault('children', []).append(IX[n])
    inv = np.tile(np.eye(4), (no, 1, 1)); inv[:, 3, :3] = -np.array([u.J[n] for n in CATENA]); me, fig = [], []
    for nodo, tinta, P, N, uv, W, F in geo:
        J = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, J, 1); w = np.where(w < .02, 0, w); w /= w.sum(1, keepdims=True); J = np.where(w > 0, J, 0); at = dict(POSITION=A(f32(P), 'VEC3', 5126, 34962, True), NORMAL=A(f32(N), 'VEC3', 5126, 34962), TEXCOORD_0=A(f32(uv), 'VEC2', 5126, 34962), JOINTS_0=A(np.ascontiguousarray(J, np.uint8), 'VEC4', 5121, 34962), WEIGHTS_0=A(f32(w), 'VEC4', 5126, 34962)); me.append(dict(name=nodo, primitives=[dict(attributes=at, indices=A(np.ascontiguousarray(F.ravel(), np.uint32), 'SCALAR', 5125, 34963), material={True: 0, False: 1, 'corpo': 0, 'occhi': 1, 'ritaglio': 2, 'doppio': 3, 'corpo2': 4, 'occhi2': 5, 'ritaglio2': 6, 'doppio2': 7}[tinta])])); fig.append(len(nodi)); nodi.append(dict(name=nodo, mesh=len(me) - 1, skin=0))
    ims = []
    for n, im in zip(('corpo_colore', 'corpo_normal', 'corpo_orm', 'abiti_colore', 'abiti_normal', 'abiti_orm'), tela): b = io.BytesIO(); Image.fromarray(im).save(b, 'PNG'); ims.append(dict(name=n, mimeType='image/png', bufferView=vista(b.getvalue())))
    mat = lambda n, o=0: dict(name=n, doubleSided=n == 'corpo', normalTexture=dict(index=1 + o), occlusionTexture=dict(index=2 + o), pbrMetallicRoughness=dict(baseColorTexture=dict(index=o), metallicRoughnessTexture=dict(index=2 + o), metallicFactor=1)); fila = lambda o: [mat('corpo', o), mat('occhi', o), {**mat('occhi', o), 'doubleSided': True, 'alphaMode': 'MASK', 'alphaCutoff': .5}, {**mat('occhi', o), 'doubleSided': True}]; nodi.append(dict(name=nome, children=[0, *fig], extras=extra)); an = []
    for n, (t, q, tr) in (anim or {}).items():
        ti = A(f32(t), 'SCALAR', 5126, None, True); s, ch = [], []
        for i in range(no): s.append(dict(input=ti, output=A(f32(q[:, i]), 'VEC4', 5126), interpolation='LINEAR')); ch.append(dict(sampler=len(s) - 1, target=dict(node=i, path='rotation')))
        for k, v in tr.items(): s.append(dict(input=ti, output=A(f32(v), 'VEC3', 5126), interpolation='LINEAR')); ch.append(dict(sampler=len(s) - 1, target=dict(node=IX[k], path='translation')))
        an.append(dict(name=n, samplers=s, channels=ch))
    j = dict(asset=dict(version='2.0', generator='Vaelora art/sorgenti/mostri'), scene=0, scenes=[dict(nodes=[len(nodi) - 1])], nodes=nodi, meshes=me, materials=fila(0) + (fila(3) if len(tela) > 3 else []) if any(isinstance(g[1], str) for g in geo) else fila(0)[:2], skins=[dict(joints=list(range(no)), skeleton=0, inverseBindMatrices=A(f32(inv.reshape(no, 16)), 'MAT4', 5126))], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], textures=[dict(source=i, sampler=0) for i in range(len(tela))], images=ims, accessors=acc, bufferViews=viste)
    if an: j['animations'] = an
    while len(buf) % 4: buf.append(0)
    j['buffers'] = [dict(byteLength=len(buf))]; js = json.dumps(j).encode(); js += b' ' * (-len(js) % 4); open(percorso, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(buf)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(buf), b'BIN\0') + buf)

def pesi_strato(u, g, pa, P):
    W = u.pesi(P, 8); chi = pa.strati[0]; t = lambda *n: (W.__setitem__(slice(None), 0), [W.__setitem__((slice(None), IX[a]), k) for a, k in n])
    if chi in ('acc_maschera', 'acc_fascia', 'acc_cappello', 'acc_benda', 'acc_maschera_ferro', 'capelli'): t(('testa', 1.))
    if chi in ('acc_corazza', 'acc_gilet', 'acc_mantella', 'acc_pelliccia'): W[:, IX['testa']] *= .1; W[:, IX['collo']] *= .4
    if pa.nome == 'stoffa' or chi == 'acc_gilet':      # la gonna segue le cosce a meta', se no le gambe la bucano o la strappano in mezzo
        k = gradino(g.vita - .02, g.vita - .16, P[:, 1]) * gradino(.35, .75, W[:, [IX[x] for x in ('femore_s', 'femore_d', 'bacino', 'lombi')]].sum(1)); cam = g.st.get('camicia') or g.st.get('grembiule'); fuori = np.abs(cam.cam(P)) < np.abs(g.st['calzoni'].cam(P)); s = gradino(-.10, .10, P[:, 0]); S = np.zeros_like(W); S[:, IX['bacino']] = .42; S[:, IX['femore_s']] = .58 * s; S[:, IX['femore_d']] = .58 * (1 - s); W = np.where((fuori & (k > 0))[:, None], W + (S - W) * k[:, None], W)
    return W / W.sum(1, keepdims=True)

def crea(dati, lav, nome, prova=False):
    import moto_umani as M
    t0 = time.time(); import pickle; tieni = f'{lav}/{nome}_{PASSO}.pkl'   # il corpo misurato si tiene da parte: gli abiti si rifanno senza ricalcolarlo
    if os.path.exists(tieni): u = pickle.load(open(tieni, 'rb'))
    else: u = Umano(dati, nome); pickle.dump(u, open(tieni, 'wb'))
    u.pelle_cam = Campo(u.d, u.xs.astype(np.float32), u.ys.astype(np.float32), u.zs.astype(np.float32)); print(nome, 'corpo', f'{time.time() - t0:.0f}s'); g = Guardaroba(u, nome); print('  abiti', f'{time.time() - t0:.0f}s'); parti = costruisci(u, g); P_o = [(Parte('occhi', a, np.array(f), ['occhi'], False)) for a, f in u.occhi]; anim, moto_extra = M.mosse(u, nome, lav)
    def riduci(P, F, n, lenti):   # i vestiti strappati bloccavano la riduzione di Blender: da lontano la camicia spariva
        X = P
        for l in lenti: X = Q.ingrandisci(X, *l)
        a, b, c = (f'{lav}/{nome}_rid.{x}' for x in ('f32', 'u32', 'u32o')); X.astype('<f4').tofile(a); F.astype('<u4').tofile(b); subprocess.run(['node', os.path.dirname(os.path.abspath(__file__)) + '/riduci.mjs', a, b, str(n), c], check=True); f = np.fromfile(c, '<u4').astype(int).reshape(-1, 3); u_, inv = np.unique(f, return_inverse=True); return P[u_], inv.reshape(-1, 3)
    for suf, liv, lato in (('', 0, 2048), ('_l1', 1, 1024), ('_l2', 2, 512))[:1 if prova else 3]:
        G = []; base = 0
        for pa in parti:
            n = TRI[pa.nome][liv]
            if not n: continue
            viso = [(u.E + V(0, -.03, .0), 1.9, .13)] if pa.nome == 'pelle' and liv < 2 else []; P, F = riduci(pa.P, pa.F, n, viso) if (liv or pa.nome == 'acc_pelliccia') and len(pa.F) > n else Q.semplifica(pa.P, pa.F, n, viso) if len(pa.F) > n else (pa.P, pa.F); G.append([pa, P, F])
        if liv < 2:
            for o in P_o: G.append([o, o.P, o.F])
        PP, FF, LL, k = [], [], [], 0
        for i, (pa, P, F) in enumerate(G): c = P.mean(0); kk = {'pelle': 1.25, 'occhi': 2.2}.get(pa.nome, 1.); PP.append((P - c) * kk + V(i * 3, 0, 0)); FF.append(F + k); LL.append((zone(u, P, F, pa.nome) if pa.nome != 'occhi' else np.zeros(len(F), int)) + 1000 * i); k += len(P)
        uv = Q.svolgi(np.concatenate(PP), np.concatenate(FF), np.concatenate(LL), .003 if lato > 600 else .006); k = 0; pz = []
        for q in G: q.append(uv[k:k + len(q[2])]); k += len(q[2])
        tela = dipingi(u, g, G, lato); geo = {}
        for pa, P, F, w in G:
            N = Q.normali(P, F); W = pesi_strato(u, g, pa, P) if pa.nome != 'occhi' else np.eye(len(CATENA))[np.full(len(P), IX['testa'])]; ch = np.concatenate([F.reshape(-1, 1), np.round(w.reshape(-1, 2) * 1e5)], 1); _, i, inv = np.unique(ch, axis=0, return_index=True, return_inverse=True); vi = F.reshape(-1)[i]; nodo = pa.nome if pa.nome.startswith('acc_') else nome + ('_corpo' if pa.tinta else '_pelle'); a = geo.setdefault((nodo, pa.tinta), [[], [], [], [], [], 0]); a[0].append(P[vi]); a[1].append(N[vi]); a[2].append(w.reshape(-1, 2)[i]); a[3].append(W[vi]); a[4].append(inv.reshape(-1, 3) + a[5]); a[5] += len(vi)
        geo = [(n, t, *map(np.concatenate, a[:5])) for (n, t), a in geo.items()]; tri = {x[0]: len(x[6]) for x in geo}; extra = dict(livello=str(liv), triangoli=sum(v for k, v in tri.items() if not k.startswith('acc_')), **moto_extra); gz = f'{lav}/{nome}{suf}.glb'; scrivi(gz, nome, u, geo, tela, anim if liv == 0 else None, extra); print(f'  livello {liv}:', tri, f'{time.time() - t0:.0f}s')
        subprocess.run(['node', QUI + '/comprimi.mjs', gz, f'{USCITA}/{nome}{suf}.glb', '--leggero'], check=True, cwd=RADICE, stdout=subprocess.DEVNULL); print(f'    {os.path.getsize(f"{USCITA}/{nome}{suf}.glb") / 1e6:.2f} MB, {time.time() - t0:.0f}s')
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; os.makedirs(a[1], exist_ok=True)
    for n in a[2:] or list(SCHEDE): crea(os.path.abspath(a[0]), os.path.abspath(a[1]), n, '--prova' in sys.argv)
