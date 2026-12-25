"""I modelli dei mestieri (docs/14.3-14.6): attrezzi, galleggiante, tre vene, cinque erbe, falò. Tutti nostri, dagli stessi attrezzi delle icone.
Uso: python3 art/sorgenti/mestieri/ricetta.py [nomi...] --uscita <cartella di lavoro> [--prova]     poi: node tools/comprimi.mjs <cartella>/<nome>.glb apps/client/public/modelli/cose/<nome>.glb (vene, erbe) o mestieri/<nome>.glb (attrezzi)
Spazio del motore: Y in alto, X a destra, metri. Origine a terra per vene, erbe e falò; nel pugno per canna e piccone, che si allungano verso +Y come la sciabola.
Si costruisce fitto e dipinto, poi ogni pezzo si sfoltisce e il colore, il rilievo, il metallo e la brace si cuociono su un solo foglio. I pezzi si allontanano mentre cuociono, così non si sporcano a vicenda.
I nodi portano il nome della parte: nelle vene `roccia` resta e `metallo` si nasconde quando la vena è vuota."""
import os, sys, time, math
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(QUI, '../icone'))
import numpy as np, bpy, bmesh
import base, mestieri as me_, oggetti
from mestieri import *
from mestieri import _roccia, _gambo, _legno_vivo
from mathutils.bvhtree import BVHTree
from mathutils import Vector

_init = base.Foglio.__init__; GROSSO = [1.6]                      # da vicino una vena si guarda da due metri, non da mezzo: la grana può essere più larga
def _largo(s, x0, y0, x1, y1, passo=.25, seme='x', giro=False): _init(s, x0, y0, x1, y1, passo * GROSSO[0], seme, giro)
base.Foglio.__init__ = _largo
_maglia = base.maglia; _fine = base.Foglio.fine; DOPPIO = [False]
def _fine_(s, mappa=None, retro=False, trasf=None, soglia=.5):
    DOPPIO[0] = retro; r = _fine(s, mappa, retro, trasf, soglia); DOPPIO[0] = False; return r
base.Foglio.fine = _fine_
def _dritta(P, dentro, C, A, E, trasf=None, giro=False, rovescio=False, mat='pittura'):
    """i tubi che scendono nascono rivoltati: nelle icone non si vede, qui la cottura guarderebbe dal lato sbagliato"""
    if giro:
        n = np.cross(P[1:, :-1] - P[:-1, :-1], P[:-1, 1:] - P[:-1, :-1]); f = P[:-1, :-1] - P[:-1, :-1].mean(1, keepdims=True); rovescio = bool((n * f).sum() < 0)
    if DOPPIO[0]:                                                             # fronte e retro si toccano sul bordo: niente fessure
        from scipy import ndimage as nd
        P = P.copy(); b = dentro & ~nd.binary_erosion(dentro); w = nd.gaussian_filter(b.astype('f4'), 1.8) + 1e-9      # e il contorno perde gli scalini della griglia
        for k in (0, 1): P[..., k] = np.where(b, nd.gaussian_filter(np.where(b, P[..., k], 0), 1.8) / w, P[..., k])
        P[..., 2] = np.where(b, 0, P[..., 2])
    return _maglia(P, dentro, C, A, E, trasf, giro, rovescio, mat)
base.maglia = _dritta
IO = np.eye(4); gruppi = []
def parte(nome): gruppi.append((len(base._ogg), nome))              # da qui in poi i pezzi appartengono a questa parte
def gruppo(i): return [n for k, n in gruppi if k <= i][-1]
def T(*m): return list(m)
def ruota(x=0, y=0, z=0): return matrice((x, y, z))
def sposta(x=0, y=0, z=0): return matrice(sposta=(x, y, z))

# ------------------------------------------------------------------ attrezzi
def canna_():
    """2,6 metri: impugnatura fasciata, mulinello di legno, nodi del bambù, anelli per la lenza"""
    parte('canna'); y = np.linspace(-34, 226, 40); A = np.stack([np.sin((y + 34) / 260 * 1.5) ** 3 * -7, -y, 0 * y], 1)
    def nodi(F, t):
        for k in (.27, .38, .48, .57, .655, .73, .8, .865, .925): F.h += np.exp(-((t - k) / .004) ** 2) * .55; F.strato(np.exp(-((t - k - .005) / .006) ** 2) * .8, tinta('#4a2c10', .5))
        for a, b in ((.31, .325), (.52, .53), (.76, .768)): m = gr(a - .002, a, t) * gr(b + .002, b, t); F.h += m * .35; F.strato(m, ROSSO)
    for a in range(0, 39, 6):                                                    # a tratti: un pezzo unico così lungo non avrebbe abbastanza disegno
        q = A[a:a + 7]; r0, r1 = (np.interp(k / 39, np.linspace(0, 1, 6), (2.6, 2.4, 2.1, 1.7, 1.2, .7)) for k in (a, min(a + 6, 39))); u0, u1 = a / 39, min(a + 6, 39) / 39; tubo(q, (r0, r1), BAMBU, IO, rilievo=lambda F, t: nodi(F, u0 + (u1 - u0) * t), seme=f'canna{a}', passo=.2)
    tubo([(0, 30, 0), (0, 4, 0), (0, -16, 0)], (3.4, 3.2, 3.1), CUOIO, IO, rilievo=rilievo(lambda F, t: np.abs(np.sin(F.Y * 1.1 + F.A * .5)) ** .5 * .55)); tornito([(29, 2.6), (30, 4.1), (33, 4.4), (36, 3.4), (37, .3)], OTTONE, IO, 0); tornito([(-19, 2.5), (-18, 3.5), (-15, 3.5), (-14, 2.6)], OTTONE, IO, 0)
    M = T(sposta(5.6, 25, 0)); gi = np.linspace(0, 2 * math.pi, 70); ce = lambda r: np.stack([np.sin(gi) * r, -np.cos(gi) * r], 1)      # il mulinello sta sotto la canna, davanti alla mano
    for z in (-2.6, 2.6): fregio([ce(6.6)], [ce(4.6)], LEGNO, M, z=z, alt=1.2, bis=.9, w=.8, retro=True, fondo=OTTONE, seme=f'mu{z}')
    tornito([(-2.4, 4.4), (2.4, 4.4)], stoffa('#fffbe8', '#dcd0a8', '#8a7a50', .5, 0), T(ruota(90), *M), 0); tubo([(0, 0, 3), (4.4, -2, 5)], (1., .9), OTTONE, M); tubo([(4.4, -2, 4.4), (4.4, -2, 9)], (1.4, 1.8, 1.4), LEGNO_NERO, M); tubo([(-6, 0, 0), (0, 0, 0)], (1.5, 1.3), OTTONE, M)
    for k in (.36, .55, .7, .82, .91, .99): i = k * 39; p = np.array([np.interp(i, range(40), A[:, j]) for j in range(3)]); anello(p[0] + 1.9 - k * .6, p[1], 1.5 - k * .6, .32, OTTONE, IO, z=0, piega=80)
    return dict(tri=4600, px=1024, scala=.01, punta=(A[-1][0] * .01, 2.26, 0))
def piccone_():
    """95 centimetri: testa forgiata a due punte lungo X, collare a fasce con la nostra spirale d'ottone, manico fasciato"""
    parte('piccone'); M = sposta(0, 32, 0); f_ = metallo('#9c9a96', '#4a4c52', '#17191d', .42, 1.2, .3, patina='#6a4026', quanta=.02, met=.55); vivo = metallo('#f0f2f4', '#aab0b8', '#50565e', .24, .8, .6, met=.6)
    tubo(liscia([(0, 58, 0), (1.4, 26, 0), (-1, -6, 0), (0, -24, 0)], passi=14), (4.8, 4., 3.7, 4.2), LEGNO, M, ell=1.15, rilievo=_legno_vivo, seme='man'); tubo([(0, 57, 0), (1, 40, 0), (1.3, 27, 0)], (5.6, 5.2, 5.2), CUOIO, M, rilievo=rilievo(lambda F, t: np.abs(np.sin(F.Y * .6 + F.A * .5)) ** .5 * 1.2)); tubo([(0, 63.4, 0), (0, 63, 0), (0, 60, 0), (0, 56, 0)], (.3, 4.4, 6.8, 6.2), OTTONE, M)
    asse = liscia([(-49, -11, 0), (-38, -21.5, 0), (-24, -28.5, 0), (-8, -32, 0), (8, -32, 0), (24, -29, 0), (38, -22.5, 0), (50, -13, 0)], passi=8)
    def forgiata(F, t):                                                        # sezione a rombo, martellate, punte affilate
        k = np.sin(np.pi * np.clip(t, .02, .98)) ** .6; F.h -= np.abs(np.sin(F.A * 2)) ** 1.4 * 1.5 * k; F.h += F.rumore(6, ott=3) * .35 * k; F.strato(gr(.17, .08, np.minimum(t, 1 - t)) * .9, vivo)
    tubo(asse, (.25, 2.9, 5., 6.2, 6.9, 6.9, 6.2, 5., 2.9, .25), f_, M, ell=.78, rilievo=forgiata, seme='testa', passo=.25)
    def fasce(F, t):
        for u in (.12, .88): q = np.exp(-((t - u) / .07) ** 2); F.h += q * 1.1; F.strato(gr(.4, .7, q), OTTONE)
        F.h -= np.abs(np.sin(F.A * 2)) * .7
    tubo([(-10.4, -32, 0), (-10, -32, 0), (10, -32, 0), (10.4, -32, 0)], (6.5, 9.4, 9.4, 6.5), f_, M, ell=1., rilievo=fasce, seme='coll', passo=.22); tornito([(-51, .2), (-48, 3.8), (-44, 4.4), (-40, 4.6)], OTTONE, M, 0)
    for v in (1, -1): sp = spirale(0, -32, 4.6, 1.5, 90, 1); tubo(np.c_[sp, np.full(len(sp), v * 9.2)], (.5, 1.1, 1.1, .8), OTTONE, M, seme=f'sp{v}', passo=.2)
    return dict(tri=3600, px=1024, scala=.0082)
def galleggiante_():
    """il galleggiante sull'acqua: l'origine sta sul pelo dell'acqua"""
    parte('galleggiante'); tornito([(-30, .5), (-29, 1.4), (-15, 1.5), (-13, 3), (-6, 9.4), (2, 13)], tinta('#e0301c', .2, var=.1), IO, 0); tornito([(2, 13), (3, 13.5), (12, 11.4), (20, 5), (26, 1.8), (32, .5)], tinta('#fff4dc', .22, var=.08), IO, 0); tornito([(1, 12.8), (2, 14), (3.4, 13.4)], tinta('#2a1208', .3), IO, 0); tornito([(-31, .3), (-30, 2.1), (-27, 2.2), (-26, 1.4)], OTTONE, IO, 0)
    return dict(tri=700, px=256, scala=.004)

# ------------------------------------------------------------------ vene
def _bvh():
    V, P, n = [], [], 0
    for o, *_ in base._ogg: v = np.empty(len(o.data.vertices) * 3, 'f4'); o.data.vertices.foreach_get('co', v); v = v.reshape(-1, 3); q = np.empty(len(o.data.loops), 'i4'); o.data.loops.foreach_get('vertex_index', q); V.append(v); P.append(q.reshape(-1, 4) + n); n += len(v)
    return BVHTree.FromPolygons(np.concatenate(V).tolist(), np.concatenate(P).tolist())
def _vena(seme, ro, massi, corsi, semina):
    """massi spaccati affondati nel terreno; i corsi (giro da, giro a, alto da, alto a) sono fasce di minerale che attraversano la pietra, viste da ogni lato"""
    parte('roccia')
    for k, (x, y, z, r, fx, fy, fz, g_) in enumerate(massi): _roccia(r, T(ruota(k * 37 + seme, k * 71, k * 23), matrice(scala=(fx, fy, fz)), ruota(0, g_, 0), sposta(x, y, z)), ro, None, seme * 7 + k, spig=1.05)
    B = _bvh(); parte('metallo'); r = np.random.default_rng(seme); n = 0
    for a0, a1, y0, y1 in corsi:
        L = max(8, int(abs(a1 - a0) / 7.5))
        for i in range(L):
            t = i / (L - 1); a = (a0 + (a1 - a0) * t) * g; y = y0 + (y1 - y0) * t + math.sin(t * 9 + a0) * 5 + r.normal(0, 2.4); d = Vector((-math.sin(a), -.12, -math.cos(a))).normalized(); p, nn, *_ = B.ray_cast(Vector((math.sin(a) * 2.2, y / 100 + .26, math.cos(a) * 2.2)), d)
            if p and p.y > .02: semina(n, np.array(p) * 100, np.array(nn), math.sin(math.pi * (.12 + .76 * t)), r); n += 1
RAME_VENA = metallo('#ffc49a', '#c8683a', '#6a2e18', .4, .4, .8, patina='#4a9c84', quanta=-.12, met=.6); ARGENTO_VENA = metallo('#ffffff', '#c4d0e0', '#5a6880', .26, .4, .9, met=.6)
def _verso(nn, giro=0):
    """matrice che porta +Z sulla normale della pietra"""
    z = unita(np.asarray(nn, float)); x = unita(np.cross([0, 1, .01], z)); y = np.cross(z, x); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2] = x, y, z; return M @ matrice((0, 0, giro))
MASSI = [(0, 26, 0, 58, 1.08, .92, .95, 10), (-46, 8, 14, 36, 1.1, .85, 1, 40), (44, 6, 20, 33, 1.05, .9, 1, -30), (20, 2, -40, 34, 1.2, .8, 1, 80), (-30, 0, -34, 28, 1.1, .8, 1, 15), (6, -2, 50, 22, 1.3, .7, 1, 60), (70, -4, -10, 15, 1.2, .8, 1, 0), (-74, -4, -6, 14, 1.1, .8, 1, 30)]
def _girati(a, k=(1, 1, 1)): c, s = math.cos(a * g), math.sin(a * g); return [(x * c + z * s, y * k[1], -x * s + z * c, r * k[0], fx, fy * k[2], fz, q + a) for x, y, z, r, fx, fy, fz, q in MASSI]
def vena_rame():
    def s(n, p, nn, f, r): q = r.uniform(5, 10.5) * (.55 + .5 * f); _roccia(q, T(ruota(n * 40, n * 25, n * 15), matrice(scala=(1.4, 1., .7)), _verso(nn, r.uniform(-50, 50)), sposta(*(p - nn * q * .12))), RAME_VENA, None, 50 + n, spig=.95)
    _vena(11, sasso('#b09a80', '#66523e', '#241a12', .9), MASSI, [(-70, 80, 34, 66), (-30, 50, 18, 30), (110, 230, 62, 28), (150, 260, 20, 44)], s); return dict(tri=6500, px=1024, scala=.0105)
def vena_argento():
    def s(n, p, nn, f, r):
        q = r.uniform(4.4, 8.6) * (.6 + .5 * f); _roccia(q, T(ruota(n * 40, n * 25, n * 15), matrice(scala=(1.5, .8, .7)), _verso(nn, r.uniform(-50, 50)), sposta(*(p - nn * q * .1))), ARGENTO_VENA, None, 90 + n, spig=.95)
        if n % 3 == 0:                                                      # i fili d'argento che si arricciano fuori dalla pietra
            a = r.uniform(0, 6.28); l = r.uniform(6, 12); tubo(liscia([(0, 0, -3), (math.cos(a) * l * .4, math.sin(a) * l * .4, 6), (math.cos(a + .6) * l * .9, math.sin(a + .6) * l * .9, 7), (math.cos(a + 1.3) * l, math.sin(a + 1.3) * l, 2)], passi=8), (1.7, 1.3, .3), ARGENTO_VENA, T(_verso(nn), sposta(*p)), seme=f'fa{n}')
    _vena(23, sasso('#c4c6cc', '#6c7078', '#24262c', .85), _girati(75, (.98, 1.1, 1.12)), [(-80, 60, 70, 30), (-20, 70, 60, 80), (100, 250, 30, 66), (170, 270, 74, 40)], s); return dict(tri=7000, px=1024, scala=.0105)
def vena_ferro_nero():
    def s(n, p, nn, f, r):
        for j in range(1 + (r.random() < .45)): l = r.uniform(7, 15) * (.6 + .5 * f) * (1 - j * .35); V = [(a * l * .6, b * l * .6, c * l * .6) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]; sfaccetta(V, '#403e42', .52, met=.3, trasf=T(ruota(r.uniform(5, 40), r.uniform(-30, 30), r.uniform(0, 90)), _verso(nn), sposta(*(p + nn * l * .2 + r.normal(0, 1, 3) * j * 5))), var=.5, seme=n * 3 + j)
    _vena(37, sasso('#a47460', '#583a2e', '#1c100c', .9), _girati(200, (1., .9, .95)), [(-60, 70, 24, 60), (0, 60, 66, 40), (110, 240, 56, 26), (180, 280, 30, 58)], s); return dict(tri=6500, px=1024, scala=.0105)

# ------------------------------------------------------------------ erbe: si vedono da ogni lato, nascono da terra
def _foglia_da(giro, su, l, w, c, k, y=0, r=0, x=0, z=0, **n):
    """foglia che nasce a r dal gambo, voltata verso `giro`, alzata di `su` gradi da terra, con la faccia in alto e la punta che ricade"""
    foglia(l, w, T(ruota(0, 180, 0), ruota(90 - su, 0, 0), sposta(0, y, r), ruota(0, giro, 0), sposta(x, 0, z)), c, k, **n)
def _terra(r, c, seme):
    F = base.foglio_tondo(r, 0, r * 1.2, .5, f'te{seme}'); F.h = F.rumore(5, ott=3) * 1.2 + F.rumore(14) * 1.5; F.strato(1, sasso(*c, .95)); F.fine(lambda x, y, h: (np.sin(F.A) * (y / 1.2 + h * .8), (1 - (y / r / 1.2) ** 2) * r * .22 - 1.5 + h * .6, np.cos(F.A) * (y / 1.2 + h * .8)))
def salvia(lontano=False):
    """lontano: poche foglie larghe e tre spighe grosse, perché da 25 metri si deve ancora vedere il viola"""
    parte('pianta'); r = np.random.default_rng(3); c = ('#dfead0', '#8fae86', '#3e5a3e'); g_ = ('#c0c890', '#6e8050', '#2a3418'); k = 0
    for n, su, l, w, y in (((7, 24, 38, 12.5, 2), (5, 48, 34, 12, 8)) if lontano else ((8, 22, 38, 9.4, 2), (7, 42, 36, 9, 7), (6, 60, 30, 8, 13), (4, 74, 22, 6.4, 18))):
        for i in range(n): _foglia_da(i * 360 / n + k * 11 + r.uniform(-9, 9), su + r.uniform(-6, 6), l * r.uniform(.86, 1.1), w, c, k, y, 1.6, nerv=7, ruv=.78, curva=.012); k += 1
    righe, giro_, grosso = (6, 3, 5.5) if lontano else (9, 4, 4.7)
    for j, (a, i, h) in enumerate(((20, 7, 74), (150, 14, 63), (265, 13, 66))):
        M = T(ruota(i, 0, 0), ruota(0, a, 0)); tubo(liscia([(0, 0, 0), (.6, -h * .4, 0), (0, -h * .8, .6), (0, -h * .96, 0)], passi=8), (1.7, 1.4, .8), cuoio(*g_, .5), M, seme=f'g{j}')
        for q in range(righe + 1):                                                 # l'ultimo giro chiude la punta: mai uno stelo nudo
            y = h * .47 + q * h * .5 / righe; e = grosso * (1 - .5 * q / righe); cima = q == righe
            for v in range(giro_): b = v * 360 / giro_ + q * 180 / giro_; F = base.foglio_tondo(e * .8, 0, e * 1.9, .45, f'fi{q}{v}'); t = F.Y / F.Y.max(); F.strato(1, tinta('#8a3cc4' if (q + v) % 2 else '#b684e4', .45, var=.3, luce='#8040c0', forza=.05)); F.fine(tornio(F, [(0, .3), (e * .5, e * .5), (e * 1.3, e * .8), (e * 1.9, .3)]), trasf=T(ruota(22 if cima else 62, 0, 0), sposta(0, y, 1), ruota(0, b, 0), *M)); base._ogg[-1][0]['peso'] = 1.5
    if lontano: return dict(tri=1050, px=512, scala=.0072)
    return dict(tri=5200, px=1024, scala=.0072)
def menta():
    parte('pianta'); r = np.random.default_rng(8); c = ('#b8f49a', '#3a9c44', '#0e4a22'); k = 0
    for j, (x, z, h, a, i) in enumerate(((0, 0, 78, 0, 3), (11, 6, 62, 60, 12), (-12, 4, 66, 290, 10), (2, -12, 56, 180, 13), (-5, 13, 46, 350, 18))):
        M = T(ruota(i, 0, 0), ruota(0, a, 0), sposta(x, 0, z)); tubo(liscia([(0, 0, 0), (.8, -h * .4, 0), (-.4, -h * .75, 0), (0, -h, 0)], passi=8), (1.9, 1.6, .9), cuoio('#c89a7a', '#7a4a3c', '#2c140e', .5), M, seme=f'm{j}'); n = int(h / 13)
        for q in range(n):
            y = 9 + q * (h - 10) / n; l = 24 * (1 - q / n * .45) * r.uniform(.9, 1.08)
            for v in range(4 if q == n - 1 else 2): foglia(l, l * .4, T(ruota(0, 180, 0), ruota(62 - q / n * 26, 0, 0), sposta(0, y, 1), ruota(0, v * (90 if q == n - 1 else 180) + q * 90 + 20, 0), *M), c, k, denti=.16, nerv=6, curva=.014, lucida=.16); k += 1
        for v in range(3): foglia(12, 4.6, T(ruota(0, 180, 0), ruota(24, 0, 0), sposta(0, h - 3, .6), ruota(0, v * 120, 0), *M), ('#dcffb0', '#6cc858', '#1c6a2c'), k, denti=.16, nerv=4, curva=.01, lucida=.16); k += 1
    return dict(tri=5200, px=1024, scala=.0068)
def giada():
    parte('pianta'); terra = sasso('#8a6a48', '#4a3420', '#1a100a', .95); a = lin('#58e0a8'); _terra(30, ('#8a6a48', '#4a3420', '#1e130b'), 1)
    def ma(s): n = s.rumore(8, ott=4); c = misto(np.broadcast_to(lin('#2f9a78'), s.h.shape + (3,)), lin('#c8f6dc'), np.clip(.4 + n * .8 + s.cresta * .6, 0, 1)); c = misto(c, lin('#1a6a54'), gr(.15, .7, s.incavo) * .5); return c, 0., .16, a * (.05 + .2 * gr(.1, .8, n))[..., None]
    def nodi(F, t): F.h += np.exp(-((((F.Y * .09 + F.rumore(22) * .5) % 1) - .5) / .09) ** 2) * 1.1 + F.rumore(7, ott=3) * .8; F.strato(gr(.05, .45, F.rumore(9, ott=3)) * .8, terra)
    tubo(liscia([(0, -21, 0), (-1, -14, 0), (1, -4, 1), (0, 8, 0)], passi=12), (4, 8.6, 9.4, 8), ma, IO, rilievo=nodi, seme='r0')                     # la radice affiora: si capisce subito che cosa si raccoglie
    for k, (b, l, h) in enumerate(((15, 34, 8), (95, 28, 10), (170, 36, 7), (240, 30, 11), (305, 26, 8))): tubo(liscia([(0, -6, 3), (0, -h, l * .32), (2, -h * .55, l * .66), (-1, 5, l)], passi=10), (6.4, 4.6, 3.2, 1.), ma, ruota(0, b, 0), rilievo=nodi, seme=f'r{k + 1}')
    c = ('#c8f0a8', '#4e9a50', '#16482a'); k = 0
    for n, su, l, w, y in ((6, 34, 40, 10.6, 18), (5, 56, 42, 10.4, 20), (4, 76, 36, 8.6, 21)):
        for i in range(n): _foglia_da(i * 360 / n + n * 17, su, l * (1 + .1 * math.sin(i * 2.6)), w, c, 60 + k, y, 1.5, nerv=5, lucida=.12, curva=.013); k += 1
    return dict(tri=5200, px=1024, scala=.0085)
def brace():
    parte('pianta'); _terra(24, ('#6a5a50', '#2c221e', '#0e0908'), 2); tubo(liscia([(0, 2, 0), (2, -16, 1), (-1, -34, -1), (0, -52, 0)], passi=10), (2.8, 2.5, 3.4), cuoio('#a87858', '#5a3426', '#1e0c08', .5), IO, rilievo=rilievo(lambda F, t: F.rumore(2, ott=2, sy=8) * .4)); c = ('#c89a68', '#5a4628', '#1c140a')
    for k, (a, y, su, l) in enumerate(((20, 6, 24, 38), (105, 9, 30, 35), (190, 5, 22, 39), (275, 10, 32, 34), (60, 20, 40, 26), (235, 24, 42, 24))): _foglia_da(a, su, l, 8.6, c, 80 + k, y, 1.6, denti=.1, nerv=5, curva=.013)
    k = 0
    for giro_, n, l, w, su, y in ((0, 7, 34, 10.5, 34, 52), (26, 7, 29, 9, 56, 53), (8, 5, 22, 7, 76, 54)):
        for i in range(n): petalo(l, w, T(ruota(0, 180, 0), ruota(90 - su, 0, 0), ruota(0, giro_ + i * 360 / n, 0), sposta(0, y, 0)), k); k += 1
    r = np.random.default_rng(5)
    for q in range(14): a, d = r.uniform(0, 6.28), r.uniform(.6, 5); tubo([(math.cos(a) * d * .5, -52, math.sin(a) * d * .5), (math.cos(a) * d, -63 + d * .5, math.sin(a) * d)], (.5, .7, 1.3), acceso('#ffc040', 2.4), IO, seme=f's{q}')
    return dict(tri=5200, px=1024, scala=.0082, luce=.9)
def muschio(lontano=False):
    """lontano: meno ciuffi e meno capsule, ma più grossi: la sagoma resta tonda e spettinata"""
    parte('pianta'); _roccia(34, T(matrice(scala=(1.3, .5, 1.1)), sposta(0, 2, 0)), sasso('#8a90a4', '#464c5e', '#181c28', .9), None, 14); _roccia(15, T(matrice(scala=(1.2, .6, 1)), sposta(38, 0, 16)), sasso('#8a90a4', '#464c5e', '#181c28', .9), None, 15); r = np.random.default_rng(9); chi, me1, scu = lin('#d8ecff'), lin('#7290c8'), lin('#2c3f74')
    F = base.foglio_tondo(36, 0, 60, .3, 'cus'); q = F.Y / 60; bz = F.rumore(11, ott=2) * 3.6; F.h = bz + np.abs(F.rumore(2.2, ott=2)) * 3. + F.rumore(1., ott=1) * .5; orlo = 1 - gr(.86, 1, q + F.rumore(9, ott=2) * .1)
    F.sagoma((orlo > .02).astype(np.float32)); F.strato(1, lambda s: (lambda k: (misto(misto(np.broadcast_to(me1, s.h.shape + (3,)), scu, gr(.5, .1, k)), chi, gr(.62, 1., k) * .8), 0., .8, chi * (gr(.8, 1.1, k) * .06)[..., None]))(np.clip((s.h - bz) / 3.6 + s.rumore(8, ott=2) * .22, 0, 1.2)))
    alt = lambda q: 14 + np.sqrt(np.clip(1 - (q * .98) ** 2, 0, 1)) * 13; F.fine(lambda x, y, h: (np.sin(F.A) * (q * 40 + h * q), alt(q) + h * (1 - q * .4) - q ** 4 * 9, np.cos(F.A) * (q * 34 + h * q))); base._ogg[-1][0]['peso'] = 16. if lontano else 4.      # il cuscino è grande: vuole più facce dei fili
    def ciuffo(F, t):                                                          # un filo di muschio: scuro alla radice, luna in punta
        k = np.clip(t + F.rumore(2, ott=2) * .1, 0, 1); F.strato(1, lambda s: (misto(misto(np.broadcast_to(scu, s.h.shape + (3,)), me1, gr(.05, .55, k)), chi, gr(.6, 1., k) * .9), 0., .75, chi * (gr(.7, 1., k) * .12)[..., None]))
    n, corpo = (14, 2.4) if lontano else (76, 1.)
    #                                                                     # ciuffi fitti e spettinati su tutto il cuscino, anche sull'orlo
    for k in range(n):
        q_ = ((k + .5) / n) ** .5 * .97; a = k * 2.39996; x, z = math.sin(a) * q_ * 42, math.cos(a) * q_ * 36; y = float(alt(q_)) - q_ ** 4 * 9 - 1; fuori = .25 + q_ * .9
        for v in range(3):
            b = a + (v - 1) * .9 + r.uniform(-.3, .3); l = r.uniform(5.5, 9) * (1.45 if lontano else 1); vx, vz = math.sin(b) * l * fuori, math.cos(b) * l * fuori
            tubo([(x, -y, z), (x + vx * .35, -y - l * .62, z + vz * .35), (x + vx, -y - l * (.92 - q_ * .5), z + vz)], (1.5 * corpo, 1.25 * corpo, .25), None, IO, passo=.7, rilievo=ciuffo, seme=f'm{k}{v}'); base._ogg[-1][0]['peso'] = .4
    for k in range(8 if lontano else 24):                                                        # steli corti che si piegano sotto il peso della capsula
        a, d = k * 2.4, 4 + (k * 7 % 12) * 2.7; x, z = math.cos(a) * d, math.sin(a) * d * .85; y = float(alt(d / 40)); h = 9 + (k * 5) % 7; p = 5 + (k * 3) % 4; dx, dz = math.cos(a + .5), math.sin(a + .5)
        S_ = liscia([(x, -y + 3, z), (x + dx * p * .15, -y - h * .7, z + dz * p * .15), (x + dx * p * .6, -y - h, z + dz * p * .6), (x + dx * p, -y - h * .82, z + dz * p)], passi=7); tubo(S_, (1. * corpo, .8 * corpo, .6), cuoio('#d8e4ff', '#8a9ad0', '#2c3868', .5), IO, seme=f'c{k}')
        e = (2.5 + (k % 3) * .45) * (1.6 if lontano else 1); tornito([(-e * 1.4, .2), (-e, e * .8), (0, e), (e * .8, e * .6), (e * 1.1, .3)], gemma('#8cc8ff', 3., '#6aa8e8'), T(sposta(x + dx * p, y + h * .82 - e * .7, z + dz * p)), 0, seme=f'p{k}')
    return dict(tri=1050, px=512, scala=.0082, luce=2.) if lontano else dict(tri=7600, px=1024, scala=.0082, luce=2.)

# ------------------------------------------------------------------ falò
def falo():
    """cerchio di pietre annerite, legna a capanna, braci, due forcelle con lo spiedo e il paiolo"""
    parte('falo'); r = np.random.default_rng(6); ce = lin('#c8c0b8'); br = lin('#ff5a14')
    F = base.foglio_tondo(40, 0, 44, .5, 'cen'); n1 = F.rumore(5, ott=3); F.h = n1 * 1.6 + np.abs(F.rumore(3, ott=2)) * 2.6; q = F.Y / 44; ac = gr(.02, .5, F.rumore(4, ott=3)) * gr(.85, .2, q); F.strato(1, sasso('#b0a8a0', '#4a4440', '#0c0a0a', .95)); F.strato(ac, lambda s: (np.broadcast_to(br * .35, s.h.shape + (3,)), 0., .7, br * (ac * 2.6)[..., None] + lin('#ffc040') * (ac ** 3 * 1.4)[..., None])); F.fine(lambda x, y, h: (np.sin(F.A) * (q * 41), 5 * (1 - q * q) + h * .8, np.cos(F.A) * (q * 41)))
    for k in range(11): a = k / 11 * 6.283 + r.uniform(-.08, .08); q_ = r.uniform(9.4, 13); _roccia(q_, T(ruota(r.uniform(0, 90), r.uniform(0, 90), 0), matrice(scala=(1.2, .82, .95)), ruota(0, 90 - a / g, 0), sposta(math.cos(a) * 44, q_ * .42, math.sin(a) * 44)), sasso(*(('#a89c90', '#5a5048', '#1a1512', .9), ('#94908c', '#4a4644', '#141210', .9), ('#b4a48c', '#665644', '#1e1610', .9))[k % 3]), None, 60 + k, spig=.9)
    def carbone(F, t):
        _legno_vivo(F, t); b = gr(.42, .74, t + F.rumore(6, ott=3) * .16); cr = 1 - gr(.0, .16, np.abs(F.rumore(4, ott=2, sx=.8, sy=1.4))); F.h -= cr * b * .9; F.strato(b, tinta('#120d0b', .75, var=.4)); F.strato(cr * b, lambda s: (np.broadcast_to(br * .4, s.h.shape + (3,)), 0., .6, br * (cr * b * 2.8)[..., None]))
    for k in range(7):                                                         # ceppi a capanna: la punta brucia
        a = k * 51.4 + r.uniform(-8, 8); l = r.uniform(44, 52); tubo([(0, -2, 34), (r.uniform(-1.5, 1.5), -l * .42, 17), (r.uniform(-3, 3), -l * .8, 1.)], (4.8, 4.4, 3.2), LEGNO if k % 2 else LEGNO_NERO, ruota(0, a, 0), rilievo=carbone, seme=f'ce{k}', ell=.85); tornito([(-.8, .2), (0, 4.5)], tinta('#c89a62', .8, var=.3), T(ruota(52, 0, 0), sposta(0, 2, 34), ruota(0, a, 0)), 0, seme=f't{k}')
    for v in (-1, 1):                                                          # forcelle
        x = v * 62; tubo(liscia([(x, 6, 0), (x + v, -34, 0), (x, -72, 0), (x - v * .4, -84, -6)], passi=10), (3.4, 3., 2.6, 1.8), LEGNO, IO, rilievo=_legno_vivo, seme=f'f{v}'); tubo(liscia([(x, -68, 0), (x + v * .5, -78, 5), (x, -87, 8)], passi=8), (2.4, 2.1, 1.4), LEGNO, IO, rilievo=_legno_vivo, seme=f'g{v}')
        treccia3([(x + math.sin(q) * 3.2, -66 - q * .5, math.cos(q) * 3.2) for q in np.linspace(0, 12.6, 40)], 1.1, CORDA, IO, 5)
    tubo(liscia([(-74, -79, 1), (0, -77, 1), (74, -80, 1)], passi=14), (2., 2.3, 1.8), LEGNO, IO, rilievo=_legno_vivo, seme='sp')
    nero = metallo('#a8a4a0', '#34302e', '#0e0c0c', .42, 1., 1.2, patina='#5a3a22', quanta=-.08); M = T(sposta(0, 53, 1)); tornito([(-9, 14.4), (-8, 16.6), (-6, 16.2), (-3, 14.6), (3, 17.4), (10, 16.8), (17, 10), (20, .3)], nero, M, 0, rilievo=lambda F: setattr(F, 'h', F.rumore(5, ott=3) * .35), seme='pa'); tornito([(-7, .2), (-6.4, 14.6)], tinta('#b0682c', .3, var=.5, luce='#c06018', forza=.12), M, 0, seme='zu')
    an = np.linspace(0, math.pi, 26); tubo(np.stack([np.cos(an) * 15.4, -8 - np.sin(an) * 15, 0 * an], 1), 1., nero, M, seme='ma'); tubo([(0, -74, 1), (0, -76, 1)], 3.1, nero, IO, seme='gan')
    return dict(tri=9000, px=1024, scala=.0092, luce=2.2)

TUTTI = dict(canna=canna_, piccone=piccone_, galleggiante=galleggiante_, vena_rame=vena_rame, vena_argento=vena_argento, vena_ferro_nero=vena_ferro_nero, erba_salvia_del_borgo=salvia, erba_menta_di_fiume=menta, erba_radice_di_giada=giada, erba_fior_di_brace=brace, erba_muschio_lunare=muschio, falo=falo, erba_salvia_del_borgo_lontano=lambda: salvia(True), erba_muschio_lunare_lontano=lambda: muschio(True))

# ------------------------------------------------------------------ dal fitto al leggero
def _attiva(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def _mat_emette(nome):
    m = bpy.data.materials.new('e_' + nome); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o, e, a = (nt.nodes.new(x) for x in ('ShaderNodeOutputMaterial', 'ShaderNodeEmission', 'ShaderNodeAttribute')); a.attribute_name = nome; nt.links.new(a.outputs['Color'], e.inputs[0]); nt.links.new(e.outputs[0], o.inputs[0]); return m
def cuoci(nome, us, tri, px, scala, luce=1., punta=None, prova=False):
    s = bpy.context.scene; alti = [o for o, *_ in base._ogg]; aree = []
    for o in alti:
        b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=2e-4); b.to_mesh(o.data); aree.append(sum(f.calc_area() for f in b.faces)); b.free()
    A = np.sqrt(np.array(aree) + 1e-6) * [o.get('peso', 1.) for o in alti]; quote = A / A.sum() * tri; bassi, lato = [], int(math.ceil(len(alti) ** .5)); passo = 1.15 * max(max(o.dimensions) for o in alti) + .1; posti = [((i % lato) * passo, 0, (i // lato) * passo) for i in range(len(alti))]
    for i, o in enumerate(alti):
        c = o.copy(); c.data = o.data.copy(); s.collection.objects.link(c); _attiva(c); n = sum(len(p.vertices) - 2 for p in c.data.polygons); d = c.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, max(14, quote[i]) / n); d.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d'); b = bmesh.new(); b.from_mesh(c.data); bmesh.ops.triangulate(b, faces=b.faces); bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS'); b.to_mesh(c.data); b.free()
        for at in list(c.data.color_attributes): c.data.color_attributes.remove(at)
        q = c.data.attributes.new('pezzo', 'INT', 'FACE'); q.data.foreach_set('value', np.full(len(c.data.polygons), i, 'i4')); c.location = o.location = posti[i]; c.data.materials.clear(); bassi.append(c)
    bpy.ops.object.select_all(action='DESELECT'); [c.select_set(True) for c in bassi]; bpy.context.view_layer.objects.active = bassi[0]; bpy.ops.object.join(); L = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=False, scale=False); me = L.data
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.0, area_weight=.3); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=3 / px, rotate=True); bpy.ops.object.mode_set(mode='OBJECT'); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(55))
    mb = bpy.data.materials.new('mestieri'); mb.use_nodes = True; me.materials.clear(); me.materials.append(mb); nt = mb.node_tree; im = nt.nodes.new('ShaderNodeTexImage'); nt.nodes.active = im
    quanti = len(alti); bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in alti]; bpy.context.view_layer.objects.active = alti[0]; bpy.ops.object.join(); alti = [bpy.context.object]      # uno solo: con tanti oggetti la cottura non finisce più
    c = s.cycles; c.samples = 1 if prova else 4; c.use_adaptive_sampling = False; b = s.render.bake; b.margin = 6; b.use_selected_to_active = True; b.cage_extrusion = .035; b.max_ray_distance = .09
    def cuoci_(tipo, da_alti=True, camp=None):
        g_ = bpy.data.images.new(tipo, px, px, float_buffer=True); g_.colorspace_settings.name = 'Non-Color'; im.image = g_; bpy.ops.object.select_all(action='DESELECT'); b.use_selected_to_active = da_alti; da_alti and [o.select_set(True) for o in alti]; L.select_set(True); bpy.context.view_layer.objects.active = L; c.samples = camp or c.samples
        bpy.ops.object.bake(type=tipo if tipo in ('NORMAL', 'AO') else 'EMIT'); v = np.empty(px * px * 4, 'f4'); g_.pixels.foreach_get(v); return v.reshape(px, px, 4)[..., :3]
    R = {}
    R['NORMAL'] = cuoci_('NORMAL')
    for k in ('col', 'mer', 'luce'):
        m = _mat_emette(k)
        for o in alti: o.data.materials.clear(); o.data.materials.append(m)
        R[k] = cuoci_(k)
    for o in alti: bpy.data.objects.remove(o)
    from scipy import ndimage as nd
    vuoti = R['mer'][..., 1] < .02; ix = nd.distance_transform_edt(vuoti, return_distances=False, return_indices=True)      # dove il raggio non ha trovato niente si copia il punto buono più vicino
    for k in R: R[k] = R[k][ix[0], ix[1]]
    pz = np.empty(len(me.polygons), 'i4'); me.attributes['pezzo'].data.foreach_get('value', pz); vp = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', vp); V = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); di = np.zeros(len(V), 'i4'); di[vp.reshape(-1, 3)] = pz[:, None]; V -= np.array(posti, 'f4')[di]; V *= scala * 100; me.vertices.foreach_set('co', V.ravel()); me.update()
    if not s.world: s.world = bpy.data.worlds.new('m')
    s.world.light_settings.distance = .5; R['AO'] = cuoci_('AO', False, 8 if prova else 48); ao = np.clip(R['AO'][..., :1], 0, 1)
    srgb = lambda x: np.where(x < .0031308, x * 12.92, 1.055 * np.clip(x, 1e-9, None) ** (1 / 2.4) - .055); lu = R['luce'] * luce; lu[lu.max(-1) < .04] = 0; tetto = max(1., float(np.percentile(lu.max(-1), 99.7))) if lu.any() else 1.
    imm = {'colore': srgb(np.clip(R['col'], 0, 1)), 'rilievo': R['NORMAL'], 'orm': np.dstack([ao, np.clip(R['mer'][..., 1], .08, 1), np.clip(R['mer'][..., 0], 0, 1)])}
    if lu.any(): imm['luce'] = srgb(np.clip(lu / tetto, 0, 1))
    nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial'); p = nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(p.outputs[0], out.inputs[0]); mb.use_backface_culling = not nome.startswith('erba'); I = {}
    for k, v in imm.items():
        f = os.path.join(us, f'{nome}_{k}.png'); Image.fromarray((np.clip(v[::-1], 0, 1) * 255 + .5).astype('u1')).save(f); n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(f); n.image.colorspace_settings.name = 'sRGB' if k in ('colore', 'luce') else 'Non-Color'; I[k] = n
    sp = nt.nodes.new('ShaderNodeSeparateColor'); nm = nt.nodes.new('ShaderNodeNormalMap'); lk = nt.links.new; lk(I['colore'].outputs[0], p.inputs['Base Color']); lk(I['orm'].outputs[0], sp.inputs[0]); lk(sp.outputs[1], p.inputs['Roughness']); lk(sp.outputs[2], p.inputs['Metallic']); lk(I['rilievo'].outputs[0], nm.inputs['Color']); lk(nm.outputs[0], p.inputs['Normal'])
    if 'luce' in I: lk(I['luce'].outputs[0], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = tetto
    gg = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree'); gg.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat'); gn = nt.nodes.new('ShaderNodeGroup'); gn.node_tree = gg; lk(sp.outputs[0], gn.inputs[0])
    nomi = list(dict.fromkeys(n for _, n in gruppi)); gi = np.array([nomi.index(gruppo(i)) for i in range(quanti)])[pz]; fatti = []; me.attributes.remove(me.attributes['pezzo'])
    for j, n in enumerate(nomi):
        o = L.copy(); o.data = me.copy(); s.collection.objects.link(o); b_ = bmesh.new(); b_.from_mesh(o.data); b_.faces.ensure_lookup_table(); bmesh.ops.delete(b_, geom=[b_.faces[i] for i in np.where(gi != j)[0]], context='FACES'); b_.to_mesh(o.data); b_.free(); o.name = o.data.name = n; fatti.append(o)
    bpy.data.objects.remove(L)
    if punta: e = bpy.data.objects.new('punta', None); e.location = punta; e['resta'] = 1; s.collection.objects.link(e); fatti.append(e)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in fatti]; f = os.path.join(us, nome + '.glb'); bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_yup=False, export_animations=False, export_image_format='AUTO', export_tangents=False, export_attributes=False, export_extras=True)
    print(nome, 'triangoli', len(pz), 'pezzi', len(posti), 'alto', round(float(V[:, 1].max() - V[:, 1].min()), 2), 'largo', round(float(np.ptp(V[:, 0])), 2), flush=True)
if __name__ == '__main__':
    a = sys.argv[1:]; prova = '--prova' in a; us = os.path.abspath(a[a.index('--uscita') + 1]); os.makedirs(us, exist_ok=True)
    for n in [x for x in a if x in TUTTI] or TUTTI:
        t = time.time(); pulisci(); gruppi.clear(); GROSSO[0] = 1.6; cuoci(n, us, prova=prova, **TUTTI[n]()); print(n, round(time.time() - t), 's', flush=True)
