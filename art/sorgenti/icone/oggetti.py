"""Oggetti da una casella: pozioni, tonici, monete, pergamene, libri, pietre, cristalli, materiali di mostro."""
from accessori import *
from armi import _legno_vivo, _sp
CARTA = stoffa('#fff4d6', '#d8bd8a', '#8a6638', .8, 0, .3)
SUGHERO = cuoio('#d8a870', '#8a5c34', '#3c2412', .8, .8)
CERA = cuoio('#d8503c', '#8c1416', '#300408', .24, .8)

def ampolla(prof, liv, c, M, x=0, spes=2.2, luce=1., ell=1.):
    """vetro soffiato con dentro il liquido che si accende verso il fondo. prof = [(y, raggio)] dall'imbocco al fondo; liv = altezza del liquido"""
    Y, R = np.array(liscia(prof, passi=10)).T; R = np.maximum(R, .05); a = lin(c); q = Y >= liv
    def liquido(F):
        t = (F.Y - liv) / (Y[-1] - liv); n = F.rumore(9, ott=4); b = F.rumore(3.2, ott=2); f = np.clip(np.cos(F.A + .5) * .5 + .5, 0, 1); k = np.clip(.16 + t * .5 + n * .25, 0, 1) * (.35 + .65 * f); bolle = gr(.62, .8, b) * .5
        return misto(np.broadcast_to(a * .1, F.h.shape + (3,)), a, k * .8), 0., .12, a * (luce * (k ** 1.4 * 1.5 + bolle))[..., None] + (luce * k ** 4 * .28)[..., None]
    P = [(liv, .05), (liv + .3, float(np.interp(liv, Y, R)) - spes)] + [(y, max(r - spes, .05)) for y, r in zip(Y[q], R[q]) if y > liv + .4]; P[-1] = (P[-1][0] - spes * .6, .05); tornito(P, liquido, M, x, ell, seme=f'liq{c}')
    F = foglio_tondo(R.max(), Y[0], Y[-1], .5, 'vetro'); F.strato(1, tinta('#eaf4f2', var=0)); C, A, E = F._dipingi(); r = np.interp(F.Y, Y, R); maglia(np.stack([x + np.sin(F.A) * r, -F.Y, np.cos(F.A) * r * ell], -1), F.sag > .5, C, A, E, M, mat='vetro')
    # labbro e riflessi veri del vetro: un anello di vetro spesso
    anello(x, Y[0], R[0] + .3, 1.5, metallo('#ffffff', '#9fb0b0', '#38484a', .12, 0, .6, met=0), M, piega=90, ell=ell)
def _tappo(y0, y1, r, M, cera=None): tornito([(y0, .1), (y0 + .8, r * .94), (y0 + 3, r * 1.08), (y1, r * .85)], cera or SUGHERO, M, 0, rilievo=lambda F: F.__setattr__('h', F.rumore(2.4, ott=2) * .5))
def pozione(n, c, oro):
    M = matrice((14, -16, {1: 6, 20: -5, 45: 4, 70: 0}[n])); s = FASCE[{1: 1, 20: 10, 45: 20, 70: 32}[n]]
    if n == 1: ampolla([(-26, 8), (-18, 7.4), (-10, 9), (0, 22), (14, 28), (28, 24), (36, 14), (38, 1)], 2, c, M); _tappo(-38, -20, 7, M); treccia3([(math.sin(a) * 9, -12, math.cos(a) * 9) for a in np.linspace(0, 2 * math.pi, 30)], 2.6, TELA, M, 6)
    if n == 20: ampolla([(-28, 9), (-18, 8), (-10, 10), (-2, 24), (10, 31), (24, 31), (34, 24), (40, 14), (41, 1)], -1, c, M); _tappo(-41, -21, 8, M); treccia3([(math.sin(a) * 10.5, -13, math.cos(a) * 10.5) for a in np.linspace(0, 2 * math.pi, 30)], 3.4, ROSSO, M, 7); nappa(13, -10, 30, ROSSO, M, z=27, w=4.5); tornito([(33, 25.5), (38, 21), (42, 17), (44, 18)], RAME, M, 0)
    if n >= 45:
        g45 = n == 45; ampolla([(-28, 9), (-19, 8), (-12, 10), (-6, 22), (4, 32), (18, 34), (30, 27), (38, 15), (40, 1)] if g45 else [(-24, 8), (-17, 8), (-10, 13), (0, 30), (12, 36), (24, 33), (34, 22), (39, 1)], -4, c, M); m = OTTONE_VECCHIO if g45 else ORO
        tornito([(-40, .1), (-38, 5), (-34, 9), (-30, 7), (-26, 10), (-22, 10.5)] if g45 else [(-46, .1), (-41, 4), (-38, 3), (-34, 8), (-30, 11), (-27, 8), (-22, 11), (-17, 11.5)], m, M, 0); tornito([(31, 27.5), (36, 21), (41, 16), (45, 22), (47, 21)], m, M, 0)
        for k in range(4 if g45 else 6): a = k * 2 * math.pi / (4 if g45 else 6) + .35; Y = np.linspace(-14, 34, 22); R = np.interp(Y, [-14, -6, 4, 18, 30, 36], [10.5, 23, 33.5, 35, 28.5, 22]) if g45 else np.interp(Y, [-14, -10, 0, 12, 24, 34], [11, 14, 31, 37, 34, 23]); tubo(np.stack([np.sin(a) * R, Y, np.cos(a) * R], 1), 1.7, m, M)
        if not g45: rombo(0, -43, 5, c, M, a=1.4, forza=.8); loto(0, 14, .78, ORO, M, z=33); rombo(0, 11, 5, c, M, z=36.5)
        else: anello(0, 0, 9, 2.2, OSSO, M, z=33) if 0 else treccia3([(math.sin(a) * 11, -13, math.cos(a) * 11) for a in np.linspace(0, 2 * math.pi, 30)], 3, VERDE, M, 7)
    return 1, 1
def pozione_vita(n): return pozione(n, '#e01408', 1)
def pozione_mana(n): return pozione(n, '#1450f0', 1)
def tonico():   # fiasca piatta impagliata, con una foglia
    M = matrice((10, -18, -9)); ampolla([(-30, 8), (-22, 7.4), (-15, 10), (-8, 24), (2, 28), (26, 27), (36, 24), (39, 1)], -6, '#2cc048', M, ell=.62); _tappo(-42, -24, 7, M)
    tornio_f([(12, 29.5), (26, 28.8), (37, 25.5), (41, 22)], SABBIA, M, x=0, ell=.64, rilievo=lambda F: F.__setattr__('h', (np.sin(F.X * 1.1) * np.sin(F.Y * 1.4 + (np.floor(F.X * 1.1 / math.pi) % 2) * math.pi) * .5 + .5) * 2.2)); treccia3([(math.sin(a) * 10, -16, math.cos(a) * 8) for a in np.linspace(0, 2 * math.pi, 30)], 2.6, CUOIO, M, 6)
    for x, y, a, l in ((4, 0, -34, 34), (-2, -2, 24, 28)): T = [matrice((0, 0, a), (x, -y, 21)), M]; fregio(f'M0 {l} C-13 {l*.7} -11 {l*.2} 0 0 C11 {l*.2} 13 {l*.7} 0 {l} Z', [f'M0 0 L0 {l*.9}'] + [f'M0 {l*k} L{v*7} {l*(k+.16)}' for k in (.2, .4, .6) for v in (1, -1)], cuoio('#a8d070', '#3e6c28', '#142a0c', .5), T, alt=1.6, bis=4, w=1, retro=False, seme=f'fo{a}')
    return 1, 1
def infuso():   # ciotola di giada fumante con mestolo di legno
    M = matrice((34, -16, 0)); G = cuoio('#a8dcc0', '#3c7a62', '#12342a', .22); prof = [(-6, 42), (0, 41), (14, 36), (26, 24), (31, 17), (37, 20), (39, 18)]; tornito(prof, G, M, 0, rilievo=lambda F: (F.cordone([np.stack([F.x, 7 + np.sin(F.x * .3) * 3.4], 1), np.stack([F.x, 7 - np.sin(F.x * .3) * 3.4], 1)], 1.8, 1.6),)); tornito([(-6, 39), (6, 34), (16, 20), (18, .1)], G, M, 0)
    F = Foglio(-39, -39, 39, 39, .35, 'te'); d = np.hypot(F.X, F.Y); F.sagoma(gr(38.4, 38, d)); n = F.rumore(12, ott=3); an = np.arctan2(F.Y, F.X); F.h = np.sin(d * .8 + an * 2 + n * 3) * .5; a = lin('#ff8a1c'); F.strato(1, lambda s: (a * (.35 + .2 * n[..., None]), 0., .1, a * (np.clip(.4 + n * .6 + np.sin(d * .35 + an) * .35, 0, 1.4))[..., None])); F.fine(lambda x, y, h: (x, 1.5 + h, y), trasf=M)
    anello(0, -6, 40.5, 2.4, ORO, M, piega=90); tubo([(6, 2, 6), (22, -16, 14), (46, -38, 22)], (4.4, 2.6, 3), LEGNO, M, rilievo=_legno_vivo)
    for x, z, r in ((-12, 10, 7), (-20, -6, 6), (4, 20, 5)): fregio(f'M0 {-r*1.5} C{r} {-r*.6} {r*.8} {r*.6} 0 {r*1.5} C{-r*.8} {r*.6} {-r} {-r*.6} 0 {-r*1.5} Z', [f'M0 {-r} L0 {r}'], cuoio('#ffe08a', '#c87a20', '#5a2608', .5), [matrice((-80, x * 5, 0), (x, 4, z)), M], alt=1, bis=2, w=.8, retro=False)
    return 1, 1
def incenso():
    M = matrice((18, -14, 0)); tornito([(6, 30), (10, 33), (16, 31), (26, 27), (36, 14), (38, 20), (42, 21)], BRONZO, M, 0, rilievo=lambda F: F.strato(gr(.3, .7, F.cordone([spirale(x, 20, 6, 1.7, 90, 1) for x in np.arange(-90, 91, 18.)], 1.8, 1.6)), OTTONE)); tornito([(5, 29), (12, 1)], tinta('#3a322c', .95), M, 0)
    for x, z, a in ((-9, 4, -8), (1, -4, 3), (10, 5, 12)): Q = [matrice((0, 0, -a), (x, -8, z)), M]; tubo([(0, 0, 0), (0, -44, 0)], 1.8, cuoio('#b86a4a', '#5a2a1c', '#200c08'), Q); tubo([(0, -44, 0), (0, -49, 0)], (2.2, .6), lambda s: (lin('#ff6a1a') * np.ones(s.h.shape + (3,)), 0., .6, lin('#ff5a10') * 4 * np.ones(s.h.shape + (3,))), Q)
    return 1, 1
def lacrima():
    M = matrice((6, -14, 6)); c = '#38b8ff'; ampolla([(-34, 1), (-24, 5), (-10, 13), (4, 22), (18, 26), (30, 21), (37, 10), (39, .1)], -12, c, M, luce=1.2, spes=2.6); tornito([(-42, 1), (-38, 4.4), (-32, 3), (-27, 6), (-22, 8)], ORO, M, 0); anello(0, -44, 5, 1.5, ORO, M)
    for a in (0.2, 2.3, 4.4): Y = np.linspace(-24, 30, 20); R = np.interp(Y, [-24, -10, 4, 18, 30], [6.5, 14, 23, 27, 22]); w = a + Y * .03; tubo(np.stack([np.sin(w) * R, Y, np.cos(w) * R], 1), (1.8, 1.6, .5), ORO, M)
    return 1, 1

def _moneta(x, y, z, giro_, r=19):
    T = matrice(giro_, (x, -y, z)); F = Foglio(-r - 1, -r - 1, r + 1, r + 1, .3, f'mo{x}{y}'); d = np.hypot(F.X, F.Y); q = np.maximum(np.abs(F.X), np.abs(F.Y)); F.sagoma(gr(r + .1, r - .2, d) * gr(3.8, 4.2, q)); F.h = 1.6 + np.exp(-((d - r + 1.8) / 1.3) ** 2) * 1.1 + np.exp(-((q - 5.2) / .9) ** 2) * .8; o = F.cordone([l for k in range(4) for l in gira2([spirale(11.4, 0, 3.6, 1.3, 90, 1)], 90 * k + 45)], 1.5, .7); F.h -= (d > r - .8) * .6; F.strato(1, ORO_TONDO); F.fine(trasf=T, retro=True)
    tornito([(-1.6, r - .2), (1.6, r - .2)], ORO_TONDO, [matrice((90, 0, 0)), T], 0)
def aurei():
    r = np.random.default_rng(2)
    for x, z, n in ((-19, -14, 8), (18, -12, 6), (-1, 8, 4)):
        for k in range(n): _moneta(x + r.uniform(-1.6, 1.6), 30 - k * 4.4, z, (-58 + r.uniform(-3, 3), r.uniform(-4, 4), r.uniform(0, 90)))
    _moneta(29, 20, 18, (-20, -26, 12)); _moneta(-27, 33, 20, (-52, 10, 40)); _moneta(9, 37, 28, (-56, -6, 10)); return 1, 1
def rotolo():
    """la pergamena generica: chiusa, arrotolata, con un nastro color ocra annodato. Nessun segno: non promette niente"""
    M = matrice((10, -22, -38)); F = foglio_tondo(16, -36, 36, .3, 'rot'); F.h = F.rumore(12, ott=3) * .7 + np.interp(F.A, [-math.pi, .9, .96, math.pi], [0, 1.2, -1.2, 0]); F.strato(1, CARTA); F.strato(gr(5, 0, np.minimum(F.Y - F.y0, F.y1 - F.Y) + F.rumore(4, ott=3) * 3) * .7, tinta('#6a3e18', .9)); F.strato(gr(.09, .02, np.abs(F.A - .96)) * .8, tinta('#4a2a10', .9)); F.fine(lambda *_: (np.sin(F.A) * (16 + F.h), -F.Y, np.cos(F.A) * (16 + F.h)), trasf=M)
    for v in (1, -1):
        tornito([(0, 14.6), (1, 14)], CARTA, [matrice((0, 0, 0 if v < 0 else 180)), matrice(sposta=(0, v * -34 if v > 0 else 34, 0)), M], 0); tornito([(0, 4.6), (4, 6.8), (8, 4.4), (13, 5.8), (17, .2)], ORO, [matrice((0, 0, 180 if v < 0 else 0)), matrice(sposta=(0, -36 * v, 0)), M], 0); tubo([(0, v * 30, 0), (0, v * 39, 0)], 5, LEGNO, M)
    NA = stoffa('#e6b860', '#a8742a', '#4a2c0c', .6); F = foglio_tondo(18, -5, 5, .25, 'nas2'); F.h = np.clip(np.sin(np.clip((F.Y + 5) / 10, 0, 1) * math.pi), 0, 1) ** .4 * 1.4 + F.rumore(3, sx=6, sy=1) * .5; F.strato(1, NA); F.fine(lambda *_: (np.sin(F.A) * (17 + F.h), -F.Y, np.cos(F.A) * (17 + F.h)), trasf=M)
    for v in (1, -1): fregio([np.array([(v * a, b) for a, b in ((0, 0), (8, -9), (19, -10), (18, 2), (8, 4))])], None, NA, M, z=19, alt=3, bis=3, retro=False, seme=f'f{v}'); fregio([np.array([(v * a, b) for a, b in ((0, 1), (6, 3), (15, 26), (8, 23), (4, 28))])], None, NA, M, z=18, alt=1.6, bis=1.4, retro=False, seme=f'g{v}')
    cabochon(0, 0, 4.6, '#c08a34', M, z=20, forza=0, ell=1); return 1, 1
def pergamena(tipo='incisione'):
    """tre carte diverse: ritorno (azzurra, la porta), rinnovo (verde, due onde che si rincorrono), incisione (rossa, lo scalpello)"""
    ink, seta, cera_ = {'ritorno': ('#123a78', stoffa('#7ab4e8', '#2460a8', '#0a2040', .6), cuoio('#58a0e8', '#1a4c98', '#081c3c', .24, .8)), 'rinnovo': ('#14582c', stoffa('#84cc80', '#2c7a3c', '#0c2c14', .6), cuoio('#60c070', '#1c6a34', '#08280f', .24, .8)), 'incisione': ('#6a1408', ROSSO, CERA)}[tipo]
    M = matrice((8, -14, 14)); F = Foglio(-27, -34, 27, 34, .25, 'perg'); F.sagoma('M-26 -34 L26 -34 L25 -10 L26.5 12 L25.5 34 L-25 34 L-26.5 10 L-25 -14 Z'); F.h = F.rumore(12, ott=3) * 1.2; segno, ink = tinta(ink, .8, var=.1), tinta('#5a3420', .8, var=.1); t = np.zeros_like(F.h); r = np.random.default_rng(5)
    S = ([[(-3, -2.6), (3, -2.8)], [(-1.4, -2.6), (-2.6, 3)], [(1.4, -2.6), (1.2, 1), (3, 3)]], [[(-3, 0), (3, -.6)], [(-1, -3), (-3, 3)], [(1.4, -.4), (3, 3)]], [[(-2.6, -3), (-2.8, 3)], [(-2.6, -2.8), (2.8, -3), (2.4, 2.8)]], [[(-3, -2), (3, -2.4)], [(-2.4, .6), (2.4, .2)], [(-3, 3), (3.2, 2.6)]], [[(0, -3.4), (-3, .6)], [(0, -2), (3.2, 1)], [(0, 0), (0, 3.4)]])
    e = {'ritorno': ['M-13 12 L-13 -8 Q-12 -24 0 -26 Q12 -24 13 -8 L13 12', 'M-18 12 L18 12', spirale(0, -7, 8, 1.7, 90, 1)], 'rinnovo': [spirale(-8, -8, 9, 1.4, 0, 1), spirale(8, 2, 9, 1.4, 180, 1), 'M-17 -4 Q-14 14 3 11', 'M17 -2 Q14 -20 -3 -17'], 'incisione': ['M0 -28 L7 -16 L4 8 L0 15 L-4 8 L-7 -16 Z', 'M0 -26 L0 12', 'M-17 -14 L-11 -10', 'M-17 -4 L-10 -2', 'M17 -14 L11 -10', 'M17 -4 L10 -2']}[tipo]; big = np.maximum.reduce([F.linee([q], 3.2) for q in e])
    for x in (-19, 19, ): # colonne di segni inventati, scritti dall'alto in basso col pennello
        for y in (20, 28):
            for q in S[r.integers(5)]: t = np.maximum(t, F.linee([np.array(q) * .85 + [x, y]], 1.3))
    F.strato(1, CARTA); F.strato(t * .7, ink); F.strato(big * .92, segno); F.strato(gr(3, 0, F.ds + F.rumore(4, ott=2) * 2) * .7, tinta('#5a3214', .9)); F.fine(lambda x, y, h: (x, -y, h + 6 * np.cos(x / 27 * 1.4) + (np.abs(y) / 34) ** 6 * 6), trasf=M)
    for y in (-36, 36): F = foglio_tondo(7, -28, 28, .3, f'ro{y}'); F.h = F.rumore(6, ott=2) * .5 + np.interp(F.A, [-math.pi, math.pi], [-1, 1]); F.strato(1, CARTA); F.fine(lambda x, yy, h: (yy, -y + np.sin(x / 7) * (7 + h), 8 + np.cos(x / 7) * (7 + h)), trasf=M); [tornito([(0, 5), (3, 6.4), (6, 4), (10, 5), (13, .2)], ORO, [matrice((0, 0, 90 if v > 0 else -90)), matrice(sposta=(v * 28, -y, 8)), M], 0) for v in (1, -1)]
    pezza('M-29 21 L29 21 L29 28 L-29 28 Z', seta, lambda x, y, h: (x, -y, h + 9 + 6 * np.cos(x / 27 * 1.4)), M, alt=1.4, bis=1.2, seme='nas', passo=.25)
    for v in (1, -1): fregio([np.array([(v * a, b) for a, b in ((1, 24), (9, 24), (15, 50), (9, 46), (4, 52))])], None, seta, M, z=15, alt=1.2, bis=1, retro=False, seme=f'co{v}')
    _bollo(0, 25, 10.5, M, 17, cera=cera_); return 1, 1
def _bollo(x, y, r, M, z, seme=1, cera=None):
    F = Foglio(x - r * 1.3, y - r * 1.3, x + r * 1.3, y + r * 1.3, max(.15, r / 90), f'bo{seme}'); d = np.hypot(F.X - x, F.Y - y) / r; an = np.arctan2(F.Y - y, F.X - x); b = 1 + .07 * np.sin(an * 5 + 1) + .05 * np.sin(an * 9 + 2) + .03 * np.sin(an * 14); F.sagoma(gr(b, b - .02, d)); F.h = r * .22 * np.sqrt(np.clip((b - d) / .22, 0, 1)); i = gr(.7, .66, d); F.h -= i * r * .1; F.h += np.exp(-((d - .7) / .05) ** 2) * r * .05
    k = F.pieno(gira2([np.array(p) for p in ([(-.12, -.05), (.12, -.05), (.1, .5), (-.1, .5)], [(-.48, -.42), (.36, -.42), (.5, -.24), (.36, -.06), (-.48, -.06)])], 35, x, y, r)); F.h += np.clip(F.dist(k) / (r * .05), 0, 1) * r * .12; F.strato(1, cera or CERA); F.fine(lambda a, c, h: (a, -c, h + z), trasf=M)
def sigillo(): M = matrice((14, -18, 0)); fregio('M-14 0 L4 0 L-2 50 L-10 43 L-20 47 Z', None, ROSSO, M, z=-4, alt=1.6, bis=2); fregio('M2 0 L18 0 L26 44 L16 41 L8 49 Z', None, ROSSO, M, z=-3, alt=1.6, bis=2, seme='g'); _bollo(0, -6, 38, M, 0); return 1, 1
def libro():
    M = matrice((8, 26, -7)); P = CARTA
    fregio('M-30 -40 L32 -40 L32 40 L-30 40 Z', None, CUOIO_ROSSO, M, z=-15, alt=3, bis=3, retro=False); F = Foglio(-29, -38, 29.5, 38, .4, 'pag'); F.strato(1, P); F.fine(lambda x, y, h: (x, -y, 2 + h), trasf=M)
    for a, b, q in (((30, -38), (30, 38), 0), ((-29, 38), (30, 38), 1)): F = Foglio(-38, -14, 38, 3, .2, f'tag{q}'); F.h = np.sin(F.Y * 4.2 + F.rumore(20) * 1.5) * .35; F.strato(1, P); F.fine((lambda x, y, h: (29.5 + h, -x, y)) if not q else (lambda x, y, h: (np.clip(x, -29, 29.5), -38 - h, y)), trasf=M)
    cop = pezza('M-34 -42 L32 -42 L34 -40 L34 40 L32 42 L-34 42 Z', CUOIO_ROSSO, lambda x, y, h: (x, -y, h + 2), M, alt=3.4, bis=2.4, orn=['M-22 -34 L26 -34 L26 34 L-22 34 Z', spirale(-13, -25, 5, 1.5, 0, 1), spirale(17, -25, 5, 1.5, 180, -1), spirale(-13, 25, 5, 1.5, 0, -1), spirale(17, 25, 5, 1.5, 180, 1)], mo=ORO, wo=1.4, seme='cop', passo=.2)
    F = foglio_tondo(10, -42, 42, .3, 'dor'); F.h = sum(np.exp(-((F.Y - y) / 2) ** 2) * 1.6 for y in (-28, -10, 10, 28)); F.strato(1, CUOIO_ROSSO); F.strato(sum(gr(2.2, 1.8, np.abs(F.Y - y)) for y in (-28, 28)), ORO); F.fine(lambda x, y, h: (-33 - np.cos(x / 10) * (5 + h), -y, -5 + np.sin(x / 10) * (10 + h)), trasf=M)
    for x, y in ((28, -36), (28, 36)): v = 1 if y > 0 else -1; fregio(f'M{x+7} {y+v*7} L{x-10} {y+v*7} L{x-6} {y-v*1} L{x+7} {y-v*11} Z', None, ORO, M, z=5, alt=2.4, bis=2, retro=False)
    loto(2, 2, .8, ORO, M, z=5.5); rombo(2, -1, 6, '#ffb020', M, z=8.6, a=1.3, forza=.9); pezza('M22 -5 L40 -5 L40 5 L22 5 Z', CUOIO, lambda x, y, h: (x - np.clip(x - 34, 0, 9) * .7, -y, h + 5 - np.clip(x - 33, 0, 9) * 2), M, alt=2, bordo=1.4, mb=ORO, seme='fer', passo=.2)
    fregio('M-18 38 L-11 38 L-11 56 L-14.5 52 L-18 56 Z', None, ROSSO, M, z=-4, alt=1, bis=1); return 1, 1

def zanna():   # zanna di lupo, con la radice scura e un laccio
    for A, r, T in (([(-20, -30, 0), (-6, -24, 4), (6, -4, 6), (6, 20, 4), (-6, 40, 0)], (11, 12.5, 11, 7, .5), matrice((0, 0, -10), (18, -2, -14), .9)), ([(-22, -32, 0), (-8, -26, 4), (5, -6, 6), (6, 20, 4), (-6, 42, 0)], (12, 13.5, 11.5, 7, .5), matrice((0, 0, 14), (-8, 0, 8)))):
        def ril(F, t): F.h += F.rumore(1.6, ott=2, sx=1, sy=20) * .5 + gr(.3, .2, t) * F.rumore(4, ott=3) * 1.4; F.strato(gr(.42, .02, t + F.rumore(9) * .05) * .85, cuoio('#b08a5c', '#5a3820', '#1c0e08', .6)); F.solco([np.array([(x, 5), (x + 3, 60)]) for x in (-14, 6, 20)], .7, .9)
        tubo(liscia(A, passi=12), r, cuoio('#fffbea', '#d8c69a', '#84683c', .3, .6), T, rilievo=ril, ell=.8); tornito([(28, 13), (33, 13)], CUOIO_NERO, [matrice((0, 0, 60)), matrice(sposta=(0, 0, 0)), T], 0) if 0 else None
    return 1, 1
def artiglio():
    for x, a, k in ((-20, -16, .82), (20, 18, .82), (0, 0, 1)): tubo(liscia([(-8, 36, 0), (-14, 14, 6), (-8, -12, 9), (12, -34, 4)], passi=14), (12, 11, 7.5, .5), cuoio('#ff9a86', '#8a1c1c', '#1e0406', .2, 1.), matrice((0, -20, -a), (x, -abs(x) * .2, 8 if not x else -6), k), ell=.7, rilievo=lambda F, t: (F.__setattr__('h', F.rumore(1.8, ott=2, sx=1, sy=16) * .7), F.strato(gr(.2, .06, t), CUOIO_NERO)), seme=f'ar{x}')
    return 1, 1
def corno():
    M = matrice((0, -14, 6)); A = liscia([(-26, 34, 0), (-34, 6, 6), (-20, -20, 10), (8, -30, 8), (36, -24, 0)], passi=16)
    def ril(F, t): F.h += np.abs(np.sin(F.Y * .42)) ** .6 * 1.4 * gr(1, .5, t) + F.rumore(2, ott=2, sx=1, sy=9) * .5; o = F.cordone([spirale(0, y, 5, 1.6, 90, 1) for y in (26, 42, 57)] + [np.array([(x, y) for x in np.linspace(-46, 46, 20)]) for y in (15, 67)], 1.6, -1.2); F.strato(gr(.3, .7, o), tinta('#3a1c0c', .8)); F.strato(gr(.6, .95, t) * .8, cuoio('#8a6a4c', '#33231a', '#0e0806', .3))
    tubo(A, (15, 13.5, 11, 7, .6), OSSO, M, rilievo=ril); tubo([A[0], A[0] + (A[1] - A[0]) * .01 + [0.8, 5, 0]], (16.4, 16.4), OTTONE_VECCHIO, M); tubo(liscia([(-26, 30, 14), (-6, 40, 16), (16, 22, 12), (26, -18, 8)], passi=12), 1.4, CUOIO_ROSSO, M); return 1, 1
def fibbia():   # ferro nero storto
    M = matrice((10, -18, 14)); F = fregio('M-36 -26 L-20 -32 L22 -30 L37 -22 L35 0 L38 24 L20 31 L-22 28 L-37 22 L-34 -2 Z M-22 -16 L-21 14 L23 17 L22 -16 Z', None, metallo('#efe4d4', '#847a6e', '#38312b', .36, 1.8, 1., patina='#8a4826', quanta=.02), M, alt=7, bis=6, borchie=([(-29, -20), (29, -20), (29, 20), (-29, 18)], 3), matb=OTTONE_VECCHIO); tubo([(-30, 2, 4), (-6, -2, 11), (16, -4, 10), (38, -3, 8)], (4.2, 3.6, 1.6), FERRO, M); tornito([(-5, 6), (5, 6)], FERRO, [matrice(sposta=(0, 0, 0)), matrice(sposta=(-30, -2, 3)), M], 0)
    pezza('M-66 -14 L-24 -15 L-24 15 L-62 17 L-58 9 L-68 4 L-60 -4 Z', CUOIO_NERO, lambda x, y, h: (x + 6, -y, h - 3), M, alt=3, cuci=2.4, strappi=0, seme='pezzo', passo=.2); return 1, 1
def ingranaggio():
    for r, m, T, mt in ((27, 10, matrice((16, -26, 10), (12, 10, -10)), ORO), (19, 8, matrice((16, -26, 0), (-20, -20, 8)), OTTONE)):
        F = Foglio(-r * 1.25, -r * 1.25, r * 1.25, r * 1.25, .2, f'ing{r}'); d = np.hypot(F.X, F.Y); a = np.arctan2(F.Y, F.X); den = gr(-.2, .2, np.cos(a * m)); R = r * (1 + .2 * den); raggi = np.abs(np.sin(a * 2.5)) * d; buco = gr(r * .78, r * .76, d) * gr(r * .36, r * .38, d) * gr(3.6, 4, raggi); F.sagoma(gr(R + .15, R - .15, d) * (1 - buco) * gr(r * .13, r * .15, d)); F.h = np.sqrt(np.clip(F.ds / 1.8, 0, 1)) * 4 + np.exp(-((d - r * .88) / 1) ** 2) * 1.4 + np.exp(-((d - r * .24) / 1.4) ** 2) * 2.4; F.strato(1, mt); F.fine(trasf=T, retro=True); cabochon(0, 0, r * .15, '#ff5a20', T, z=3, forza=1., ell=1)
    return 1, 1
def _cristallo(h, r, T, c, forza=.6, lati=6, seme=1):
    q = np.random.default_rng(seme); V = [(0, h * .56, 0), (0, -h * .5, 0)]; 
    for k in range(lati): a = k / lati * 2 * math.pi + .3; w = r * q.uniform(.85, 1.1); V += [(math.cos(a) * w, h * q.uniform(.18, .28), math.sin(a) * w), (math.cos(a) * w * .88, -h * q.uniform(.3, .4), math.sin(a) * w * .88)]
    sfaccetta(V, c, .06, luce=c, forza=forza, trasf=T, var=.65, seme=seme)
def scheggia():
    M = matrice((10, -14, 0)); c = '#0c8ce0'
    for h, r, a, x, y, z, k in ((74, 13, -6, -2, -5, 0, 1), (46, 10, 26, 19, 14, 8, 2), (42, 9.5, -30, -22, 15, 8, 3), (28, 7, 48, 28, 27, 14, 4), (26, 7, -52, -28, 30, 14, 5), (30, 8, 6, 5, 24, 20, 6)): _cristallo(h, r, [matrice((8, k * 20, -a), (x, -y, z)), M], c, .42, seme=k)
    F = Foglio(-34, 22, 34, 44, .3, 'roc'); F.sagoma('M-32 36 L-24 28 L-8 24 L14 25 L28 30 L33 38 L20 43 L-18 43 Z'); F.h = np.sqrt(np.clip(F.ds / 8, 0, 1)) * 22 + F.rumore(9, ott=4) * 5; F.strato(1, sasso('#8a96a8', '#343c4a', '#0e1218')); F.fine(trasf=M); return 1, 1
def _roccia(r, M, mat, crepe=None, seme=3, forma=(1, 1, 1), c='#ff4a10', forza=5., spig=.55, cuore_=False):
    """sasso scheggiato: sfera tagliata da piani, rumore, crepe di luce"""
    q = np.random.default_rng(seme); F = foglio_tondo(r, 0, math.pi * r, .35, f'roc{seme}'); th = F.Y / r; D = np.stack([np.sin(th) * np.sin(F.A), np.cos(th), np.sin(th) * np.cos(F.A)], -1); R = np.full(F.h.shape, 1.); N = unita(q.normal(0, 1, (22, 3)))
    for n in N: k = D @ n; R = np.minimum(R, np.where(k > .05, q.uniform(.74, .98) / np.maximum(k, .05), 9))
    f = lambda sc, s_: nd.map_coordinates(np.random.default_rng(s_).uniform(-1, 1, (24, 24, 24)), [(D[..., i] * sc + 11) % 22 for i in range(3)], order=2); R = 1 - (1 - R) * spig * 1.6 + f(3, 1) * .035 + f(8, 2) * .02
    F.h = (R - 1) * r; 
    if crepe:
        w = f(1.7, seme + 5) + f(4, seme + 6) * .3; k = np.exp(-(w / crepe) ** 2); F.h -= k * r * .1; F.strato(1, mat); a = lin(c); F.strato(gr(.25, .8, k), lambda s: (np.broadcast_to(a * .3, s.h.shape + (3,)), 0., .6, a * (forza * k ** 2)[..., None] + (forza * .12 * k ** 6)[..., None]))
    else: F.strato(1, mat)
    P = D * (r + F.h)[..., None] * np.array(forma)
    if cuore_: y = P[..., 1]; w = np.interp(y, [-r * 1.05, -r * .5, r * .2, r], [.3, .74, 1.12, 1.05]); P = np.stack([P[..., 0] * w + np.interp(y, [-r, r], [7, 0]), y * 1.12 + np.abs(P[..., 0]) * .12 * (y > 0), P[..., 2] * w], -1)
    maglia(P, F.sag > .5, *F._dipingi(), M)
def cuore():
    M = matrice((6, -20, -12)); ro = sasso('#9a8c84', '#38302d', '#0f0b0a'); _roccia(33, M, ro, .085, 3, (1.06, 1.06, .9), forza=4, cuore_=True); a = '#ff4a10'
    for A, r in ((([(-8, -30, 6), (-12, -42, 6), (-22, -48, 4)]), (8, 6.4, 5.6)), (([(10, -28, 4), (16, -40, 4), (12, -50, 2)]), (9, 7.4, 6)), ([(26, -16, 4), (36, -24, 4), (43, -24, 2)], (6.4, 5, 4))): tubo(liscia(A, passi=8), r, ro, M, rilievo=lambda F, t: (F.__setattr__('h', F.rumore(5, ott=3) * 1.6), F.strato(gr(.93, .97, t), rovente(ro, dove=lambda s: np.ones_like(s.h)))), seme=f'v{r[0]}'); tubo([A[-1], np.array(A[-1]) + (np.array(A[-1]) - A[-2]) * .02], (r[-1] * .9, .1), lambda s: (lin(a) * np.ones(s.h.shape + (3,)), 0., .6, lin(a) * 3 * np.ones(s.h.shape + (3,))), M)
    return 1, 1
def pietra():   # pietra del ricordo: ciottolo inciso legato da un cordone
    M = matrice((10, -20, -14)); F = foglio_tondo(34, 0, math.pi * 34, .3, 'pr'); q = F.Y / 34; F.h = F.rumore(14, ott=4) * 1.6; o = F.linee([spirale(8, 55, 13, 2.2, 90, 1), spirale(-18, 40, 6, 1.5, 0, 1), spirale(28, 70, 6, 1.5, 180, 1), [(-6, 78), (4, 74), (14, 80), (24, 76)]], 2.6); F.h -= F.sfoca(o, .5) * 1.8; a = lin('#6ad0ff'); F.strato(1, sasso('#aab4be', '#46505a', '#161a20', .5)); F.strato(gr(.3, .8, o), lambda s: (np.broadcast_to(a * .3, s.h.shape + (3,)), 0., .5, np.broadcast_to(a * 2.2, s.h.shape + (3,))))
    R = lambda h: 34 + h; F.fine(lambda x, y, h: (np.sin(x / 34) * np.sin(q) * R(h) * 1.06, np.cos(q) * R(h) * 1.12, np.cos(x / 34) * np.sin(q) * R(h) * .7), trasf=M); treccia3([(math.sin(a) * 34.5 * 1.04, 21, math.cos(a) * 34.5 * .68) for a in np.linspace(0, 2 * math.pi, 50)], 3.6, ROSSO, M, 8); nappa(22, 22, 28, ROSSO, M, z=20, w=5); return 1, 1
def scoria():
    M = matrice((12, -18, 0)); ro = sasso('#8a7c74', '#2c2624', '#0c0908'); _roccia(25, [matrice(sposta=(-12, -10, 4)), M], ro, .16, 5, (1.05, .9, 1)); _roccia(19, [matrice(sposta=(20, -16, 8)), M], ro, .18, 6); _roccia(17, [matrice(sposta=(8, 15, -2)), M], ro, .18, 8); return 1, 1
def polvere():   # sacchetto aperto con brace in polvere
    M = matrice((20, -14, 0)); tornio_f([(y, max(r_, .1)) for y, r_ in liscia([(-10, 17), (-3, 14), (6, 23), (20, 32), (32, 30), (39, 20), (42, .1)], passi=8)], CUOIO, M, x=0, rilievo=lambda F: pieghe(F, F.A / 1.4, 4, 9, 3, gr(24, -2, F.Y)), seme='sac'); tornio_f([(-19, 23), (-14, 20), (-9, 15)], CUOIO_CHIARO, M, x=0, rilievo=lambda F: pieghe(F, F.A / 1.4, 5, 9, 3.4), seme='boc'); treccia3([(math.sin(a) * 16.4, -5, math.cos(a) * 16.4) for a in np.linspace(0, 2 * math.pi, 40)], 3, ROSSO, M, 7); [nappa(8 + k * 7, -2, 24 - k * 4, ROSSO, M, z=17, w=3.4, seme=f'k{k}') for k in (0, 1)]
    _roccia(17, [matrice(scala=(1.12, .62, 1.1), sposta=(0, 18, 0)), M], sasso('#c8643a', '#5a1c0c', '#1a0604', .8), .22, 9, forza=6.); r = np.random.default_rng(3)
    for _ in range(26): x, y, z = r.normal(0, 12), -22 - abs(r.normal(0, 11)), r.normal(0, 8); q = r.uniform(.7, 2); tubo([(x, y, z), (x + r.uniform(-1, 1), y - q * 1.6, z), (x + r.uniform(-2, 2), y - q * 3.4, z)], (.2, q * .8, .15), lambda s: (lin('#ff7a20') * np.ones(s.h.shape + (3,)), 0., .6, lin('#ff6414') * 4.5 * np.ones(s.h.shape + (3,))), M, passo=.6)
    return 1, 1
def insegna():   # stendardo strappato appeso alla traversa: un solo segno grande
    M = matrice((3, -14, -5)); tubo([(-45, -37, 0), (0, -38, 1), (45, -37, 0)], 3.4, LEGNO_NERO, M); [tornito([(-6, .2), (-2, 4.6), (2, 3.4), (6, 5), (9, 4)], ORO_TONDO, [matrice((0, 0, v * -90)), matrice(sposta=(v * 47, 37, 0)), M], 0) for v in (1, -1)]
    P = 'M-37 -35 L37 -35 L38 0 L36 26 L29 18 L22 36 L12 25 L3 47 L-7 28 L-16 38 L-23 22 L-34 32 L-38 2 Z'; pezza(P, ROSSO, lambda x, y, h: (x, -y, h + np.sin(x * .13 + y * .03) * 4), M, alt=1.8, opera=lambda F: (pieghe(F, F.X / 46, 3, 9, 3.4), F.strato(gr(4.6, 4.2, np.abs(F.Y + 29.5)) * .95, ORO)), strappi=3.4, passo=.25, seme='ins', orn=[spirale(0, 1, 18, 1.75, 200, 1)], mo=ORO, wo=6.2)
    for x in (-30, -10, 10, 30): anello(x, -37, 4.6, 1.5, CUOIO, M, piega=0)
    return 1, 1
def carapace():   # guscio intero visto dall'alto: placche di vetro verde marino, orlo a denti, cresta
    M = matrice((24, -16, -14)); a = np.linspace(0, 2 * math.pi, 361); den = 1 + .055 * np.abs(np.sin(a * 8)) ** .7; B = np.stack([np.sin(a) * 37 * den * (1 - .1 * np.cos(a)), -np.cos(a) * 45 * den], 1); F = Foglio(-44, -52, 44, 52, .22, 'cara'); F.sagoma([B]); q = np.clip(1 - (F.X / 41) ** 2 - (F.Y / 50) ** 2, 0, 1); F.h = np.sqrt(np.clip(F.ds / 5, 0, 1)) * 4 + np.sqrt(q) * 25
    L = ['M-9 -30 L9 -30 L15 -16 L9 -3 L-9 -3 L-15 -16 Z', 'M-9 -3 L9 -3 L14 11 L8 25 L-8 25 L-14 11 Z', 'M-9 -30 L-13 -40 M9 -30 L13 -40 M-8 25 L-12 38 M8 25 L12 38', 'M15 -16 L30 -19 M-15 -16 L-30 -19 M14 11 L31 10 M-14 11 L-31 10 M9 -3 L32 -5 M-9 -3 L-32 -5', [np.stack([np.sin(a) * 30, -np.cos(a) * 38], 1)]]; L = [np.array(p) for l in L for p in (_sp(l) if isinstance(l, str) else l)]
    F.solco(L, 2.4, 2.6); s_ = gr(4.5, 0, F.dist((1 - gr(.2, .6, F.linee(L, 1.2))).astype(np.float32))); F.h += np.exp(-(F.X / 2.6) ** 2) * 2.2 * gr(42, 34, np.abs(F.Y)); m = cuoio('#a8f4ea', '#12757e', '#042630', .12, .7); F.strato(1, m); F.strato(gr(.1, .8, F.rumore(12, ott=4)) * .5, tinta('#0a4650', .12)); F.strato(s_ * .4, cuoio('#e8fff8', '#74ccc0', '#1a565a', .12)); F.strato(gr(3.6, .6, F.ds) * .75, cuoio('#e8fff8', '#8adccc', '#1e5e60', .12)); F.fine(lambda x, y, h: (x, -y, h), trasf=M); return 1, 1
def pelo_brina():
    M = matrice((0, -10, 0)); r = np.random.default_rng(1); m = 1500; a = r.uniform(-1, 1, m); q = r.uniform(0, 1, m); x = a * (8 + q * 20); y = 22 - q * 46; pelo(np.c_[x, y, 8 - np.abs(a) * 8 + r.uniform(-3, 3, m)], np.c_[a * .8 + .1, -.9 + r.normal(0, .1, m), .25 + r.uniform(-.2, .3, m)], 26, ('#ffffff', '#a8c4dc', '#38506c'), M, spes=1.25, seme=3, cad=.12); presa(FASCE[1], 18, 34, 11, M, x=0, stile='spira', mat1=CUOIO); pelo(np.c_[a[:300] * 8, np.full(300, 33.), r.uniform(-4, 6, 300)], np.c_[a[:300] * .7, np.full(300, .9), np.full(300, .2)], 13, ('#ffffff', '#a8c4dc', '#38506c'), M, spes=1.1, seme=4)
    for x, y, h in ((-14, -18, 13), (12, -26, 15), (2, -4, 11), (20, 2, 10), (-20, 4, 10)): _cristallo(h, h * .26, [matrice((0, 20, -x), (x, -y, 18)), M], '#5ac8ff', .5, 5, int(h))
    return 1, 1
def linfa():   # nodo di legno vivo che gocciola linfa
    M = matrice((8, -16, -8)); _roccia(24, [matrice(sposta=(-2, 6, 0)), M], LEGNO_NERO, .2, 12, (1.15, .95, .9), c='#58e020', forza=2.6); [tubo(in3(liscia(A, passi=12), z), r, LEGNO, M, rilievo=_legno_vivo) for A, r, z in (([(-20, 10), (-34, -10), (-22, -34), (-4, -40)], (9, 7, 5, .8), 4), ([(16, 8), (32, -4), (36, -24), (24, -40)], (9, 7, 5, .8), 2), ([(-8, -16), (4, -30), (18, -28)], (6, 4, .6), 14))]
    for x, y, l, w in ((-8, 14, 26, 4.4), (8, 16, 17, 3.6), (18, 8, 12, 3)): tubo([(x, y, 18), (x, y + l * .7, 19), (x, y + l, 19)], (w * .5, w * .7, w), gemma('#58e020', 1.1), M); cabochon(x, y + l + 1, w * 1.25, '#58e020', M, z=17, forza=1.3)
    return 1, 1
def cera():
    M = matrice((26, -24, 0)); 
    F = Foglio(-34, -20, 34, 20, .25, 'pane'); F.sagoma('M-30 -18 L30 -18 Q34 -18 34 -14 L34 14 Q34 18 30 18 L-30 18 Q-34 18 -34 14 L-34 -14 Q-34 -18 -30 -18 Z'); F.h = np.sqrt(np.clip(F.ds / 4, 0, 1)) * 18 + F.rumore(9, ott=2) * .6; F.strato(1, CERA); F.fine(trasf=[matrice(sposta=(0, -6, 0)), M]); _bollo(0, 6, 14, M, 17)
    for x in (-19, 21): F = Foglio(-20, x - 4, 20, x + 4, .3, 'las'); F.h = np.clip(np.sin((F.Y - x + 4) / 8 * math.pi), 0, 1) * .8 + 1; F.strato(1, CARTA); F.fine(lambda a, y, h: (y, -6 - a, 18.4 + h - np.clip(np.abs(a) - 14, 0, 9) ** 2 * .5), trasf=M)
    return 1, 1
def materiale():   # un solo lingotto grande, con il nostro marchio a spirale: il segnaposto generico
    M = [matrice((-34, 0, 0)), matrice((0, -24, 9))]; m = metallo('#fff0dc', '#a08c78', '#40342a', .34, 1.6, 1.1, patina='#7a4626', quanta=-.02)
    fregio('M-40 -22 L40 -22 L47 24 L-47 24 Z', None, m, M, alt=24, bis=13, retro=False, passo=.25, seme='ling'); fregio('M-27 -9 L27 -9 L30 10 L-30 10 Z', [spirale(0, .5, 8, 1.6, 0, 1), 'M-24 0 L-13 0', 'M13 0 L24 0'], m, M, z=22.5, alt=2.2, bis=2, w=2.2, retro=False, fondo=ORO_TONDO, seme='marc'); return 1, 1

U = [0]
FORME = {'pozione_vita': (pozione_vita, [1, 20, 45, 70], {'alone': .3}), 'pozione_mana': (pozione_mana, [1, 20, 45, 70], {'alone': .3}), **{k: (f, U, o) for k, f, o in (
    ('tonico', tonico, {'alone': .2}), ('infuso', infuso, {'alone': .2}), ('incenso', incenso, {'alone': .5}), ('lacrima', lacrima, {'alone': .3}), ('aurei', aurei, {}), ('pergamena', rotolo, {}), ('pergamena_del_ritorno', lambda: pergamena('ritorno'), {}), ('pergamena_del_rinnovo', lambda: pergamena('rinnovo'), {}), ('pergamena_dell_incisione', pergamena, {}), ('libro', libro, {}), ('sigillo', sigillo, {}), ('cera', cera, {}),
    ('zanna', zanna, {}), ('artiglio', artiglio, {}), ('corno', corno, {}), ('fibbia', fibbia, {}), ('ingranaggio', ingranaggio, {}), ('insegna', insegna, {}), ('carapace', carapace, {}), ('pelo', pelo_brina, {}), ('linfa', linfa, {'alone': .4}), ('scoria', scoria, {'alone': .5}),
    ('scheggia', scheggia, {'alone': .3}), ('cuore', cuore, {'alone': .5}), ('pietra', pietra, {'alone': .4}), ('polvere', polvere, {'alone': .5}), ('materiale', materiale, {}))}}
