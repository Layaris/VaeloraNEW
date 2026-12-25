"""Pesca, miniera, erbe, cucina e protezioni (dati/mestieri.json, docs/14.3-14.6 e 11.6): una forma per oggetto, con il nome uguale al suo id."""
from ricerche import *
from ricerche import _cristallo, _roccia, tondo_
from armi import _legno_vivo

# ------------------------------------------------------------------ pesci
def occhio(x, y, z, r, M, iride='#e8b83c', gira_=0):
    F = Foglio(x - r * 1.1, y - r * 1.1, x + r * 1.1, y + r * 1.1, .12, f'oc{x}'); d = np.hypot(F.X - x, F.Y - y) / r; F.sagoma((d < 1).astype(np.float32)); F.h = np.sqrt(np.clip(1 - d * d, 0, 1)) * r * .8; i = lin(iride)
    def m(s): c = misto(np.broadcast_to(i, s.h.shape + (3,)), lin('#1a0e06'), gr(.72, .95, d)); c = misto(c, lin('#050303'), gr(.52, .46, d)); lu = gr(.2, .12, np.hypot(F.X - x + r * .28, F.Y - y + r * .3) / r); return misto(c, lin('#ffffff'), lu), 0., .05, lin('#ffffff') * lu[..., None] * .8
    F.strato(1, m); F.fine(lambda a, b, h: (a, -b, h + z), trasf=M)
def corpo(asse, prof, ell, dorso, fianco, ventre, M, q=3.4, testa=.24, segni=None, seme='pesce', ruv=.24, bocca=.2, lustro=.35):
    """corpo di pesce: capo a sinistra, scaglie che si coprono, branchia, bocca; segni(s, v, c) dipinge macchie e righe. v = -1 dorso, +1 ventre"""
    A = liscia(asse, passi=14); D, S, V = lin(dorso), lin(fianco), lin(ventre)
    def scaglie(F, t):
        iy = np.floor(F.Y / q); dv = F.Y / q - iy; u = F.X / q / 1.05
        def d(k): w = u + .5 * ((iy + k) % 2); return np.hypot((w - np.round(w)) * 1.25, dv - k)
        prima = d(-1) < 1.12; r = np.where(prima, d(-1), d(0)) / 1.12; F.sc = r; sul = gr(testa + .01, testa + .05, t - .035 * np.cos(F.A * 2)) * gr(.99, .9, t); F.sul = sul; F.h += (r ** 1.5 * .55 - .3) * sul * min(q / 3.4, 1.2)
        g_ = t - .035 * np.cos(F.A * 2) - testa; F.h += np.exp(-(g_ / .018) ** 2) * .9 - np.exp(-((g_ - .035) / .012) ** 2) * 1.2; F.h += np.exp(-((g_ + .07) / .02) ** 2) * .35
        b = np.sin(F.A) - bocca - t * 1.4; F.boc = np.exp(-(b / .07) ** 2) * gr(testa * .5, testa * .4, t); F.h -= F.boc * 1.5; F.h += F.rumore(5, ott=2) * .2
    def pelle(s):
        v = np.sin(s.A) + s.rumore(7, ott=2) * .12; c = misto(np.broadcast_to(D, s.h.shape + (3,)), S, gr(-.85, -.05, v)); c = misto(c, V, gr(.1, .8, v))
        if segni: c = segni(s, v, c)
        o = gr(.78, 1., s.sc) * s.sul; c = misto(c, c * .38, o * .75); c = misto(c, np.clip(c * 1.5 + .12, 0, 1), gr(.75, .3, s.sc) * s.sul * lustro); c = misto(c, np.clip(c * 1.3 + .06, 0, 1), (1 - s.sul) * .35 * gr(-.4, .3, v)); c = misto(c, lin('#120805'), s.boc * .9); return misto(c, c * .3, gr(.1, .6, s.incavo) * .7), .18, np.clip(ruv + s.rumore(3, ott=2) * .08, .1, .6)
    tubo(A, prof, pelle, M, ell=ell, passo=.24, seme=seme, rilievo=scaglie); return A
def pinna(sag, radice, c1, c2, M, z=0., raggi=1.5, seme='pin', piega=0., punte=1.2, spine=False, luce=None):
    """pinna a ventaglio: raggi dalla radice, orlo sfrangiato, chiara dove passa la luce"""
    P = np.concatenate(_sp2(sag)); F = Foglio(P[:, 0].min() - 2, P[:, 1].min() - 2, P[:, 0].max() + 2, P[:, 1].max() + 2, .2, seme); rx, ry = radice; an = np.arctan2(F.Y - ry, F.X - rx); d = np.hypot(F.X - rx, F.Y - ry); L = d.max() * .8; k = np.sin(an * L / raggi * 1.05); F.sagoma(((F.filo(sag) - (np.clip(-k, 0, 1) * punte * gr(.35, .9, d / L))) > .1).astype(np.float32)); F.h = tondo_(F.ds, 1.) * .9 + np.clip(k, -.3, 1) * (1.2 if spine else .7) * gr(1.05, .3, d / L); a, b = lin(c1), lin(c2)
    F.strato(1, lambda s: (misto(misto(np.broadcast_to(a, s.h.shape + (3,)), b, gr(.15, .95, d / L)), a * .45, np.clip(-k, 0, 1) * .5), 0., .34, (lin(luce) * (gr(.3, 1, d / L) * .8)[..., None] if luce else b * .1 * gr(.3, 1, d / L)[..., None]))); F.fine(lambda x, y, h: (x, -y, h * .7 + z + ((x - rx) ** 2 + (y - ry) ** 2) * piega), retro=z == 0 and not piega, trasf=M)
def _sp2(q):
    from base import _spezzate
    return _spezzate(q)
def _macchie(s, n, r, a, b, su=(-1, .2), da=.27, sc=1.):
    """tondi sparsi sul fianco: ritorna la maschera"""
    q = np.random.default_rng(n); m = np.zeros_like(s.h); L = s.Y.max(); k = 0; P = []
    while len(P) < n and k < 4000:
        k += 1; y = q.uniform(da, .93) * L; w = q.uniform(math.asin(su[0]), math.asin(su[1])) * s.r0 * sc; o = q.uniform(a, b) * r
        if all(math.hypot(y - y2, w - w2) > (o + o2) * 1.5 for y2, w2, o2 in P): P.append((y, w, o))
    for y, w, o in P: m = np.maximum(m, gr(o * 1.15, o * .75, np.hypot((s.X - w), s.Y - y)))
    return m
MP = lambda a=8: matrice((6, -20, a))
def trota_di_lumeria():   # trota viva: dorso oliva, riga rosata, macchie scure e rosse
    M = MP(27); ros, scu, cor = lin('#e8889a'), lin('#1c2010'), lin('#d8401c')
    def segni(s, v, c): c = misto(c, ros, np.exp(-((v + .02) / .2) ** 2) * gr(.12, .3, s.t) * .75); m = _macchie(s, 46, 1.25, .6, 1.25, (-.98, -.05)); c = misto(c, scu, m * .9); r = _macchie(s, 9, 1.35, .8, 1.1, (-.12, .3), .3); return misto(c, cor, r)
    corpo([(-46, 4, 0), (-24, 0, 1), (4, -1, 2), (26, 2, 1), (38, 5, 0)], lambda t: np.interp(t, [0, .04, .12, .26, .45, .65, .85, 1], [2.4, 5.6, 9.4, 13.4, 14.8, 12.2, 7.2, 5.]), .56, '#5c6a2e', '#a8b070', '#f6ecd4', M, 2.7, segni=segni)
    pinna('M34 1 C40 -3 44 -10 52 -14 C50 -6 48 0 48 5 C48 11 51 17 54 24 C46 21 40 14 35 10 Z', (28, 5), '#6a6430', '#d8a868', M, seme='coda'); pinna('M-8 -13 C-6 -22 0 -27 8 -29 C10 -22 14 -16 18 -12 L6 -11 Z', (4, 4), '#5c6430', '#c8b070', M, seme='dor'); pinna('M24 -8 C26 -13 31 -15 34 -14 C33 -10 32 -7 31 -5 Z', (26, -2), '#7a5a2c', '#e07038', M, raggi=1.1, seme='adi')
    pinna('M-4 13 C-3 20 0 26 7 29 C10 24 11 18 10 12 Z', (0, 4), '#a86a3a', '#f0a058', M, seme='ven'); pinna('M18 11 C20 17 24 22 30 23 C31 17 30 12 28 8 Z', (20, 4), '#a86a3a', '#f0a058', M, seme='ana'); pinna('M-19 5 C-14 8 -7 13 -4 21 C-12 20 -19 14 -22 9 Z', (-22, 4), '#a87a44', '#f4b878', M, z=9, piega=.004, seme='pet'); occhio(-36, -1.4, 4.6, 2.9, M); return 1, 1
def carpa_dorata():   # grassa, scaglie grandi come monete, barbigli
    M = MP(8); cal = lin('#ffde7a'); segni = lambda s, v, c: misto(misto(c, cal, gr(.7, .2, s.sc) * s.sul * .45), lin('#b03c10'), gr(.2, .75, s.rumore(16, ott=2)) * gr(.2, -.5, v) * .7)
    corpo([(-43, 6, 0), (-22, 0, 2), (4, -2, 2), (26, 2, 1), (36, 4, 0)], lambda t: np.interp(t, [0, .05, .14, .3, .46, .66, .86, 1], [3.4, 7.6, 13.6, 20.4, 22.4, 17.4, 9., 6.6]), .56, '#c8641a', '#f0a428', '#ffeab0', M, 5.4, testa=.27, segni=segni, ruv=.18, bocca=.42, lustro=.6)
    pinna('M31 -1 C38 -6 42 -14 51 -18 C50 -9 48 -1 47 4 C48 11 51 18 53 27 C44 23 37 16 32 10 Z', (24, 4), '#d06014', '#ffc860', M, seme='coda'); pinna('M-13 -20 C-13 -29 -8 -34 -2 -34 C8 -31 18 -26 26 -16 L18 -11 L2 -17 Z', (2, 6), '#c8580e', '#ffc458', M, spine=True, seme='dor')
    pinna('M-6 19 C-7 27 -4 34 2 37 C7 32 9 25 9 18 Z', (-2, 8), '#d0500e', '#ffb648', M, seme='ven'); pinna('M16 15 C17 22 21 28 28 29 C30 22 29 15 27 10 Z', (18, 5), '#d0500e', '#ffb648', M, seme='ana'); pinna('M-18 8 C-11 11 -5 18 -3 27 C-12 26 -20 19 -22 13 Z', (-21, 6), '#d8641a', '#ffd080', M, z=13, piega=.004, seme='pet')
    for v, z in ((0, 6), (1, 3)): tubo(liscia([(-42 + v * 3, 10, z), (-44 + v * 4, 15, z + 2), (-41 + v * 5, 19, z + 3)], passi=8), (1.1, .8, .3), cuoio('#ffd08a', '#c86a1c', '#5a2406'), M)
    occhio(-32.5, -1.6, 7.4, 3.2, M, '#f0d060'); return 1, 1
def persico_muschiato():   # verde muschio a fasce scure, pinne rosse, cresta di spine
    M = MP(9); ner = lin('#141c08')
    def segni(s, v, c):
        n = s.rumore(6, ott=2) * .014; b = sum(np.exp(-((s.t + n + v * .012 - k) / (.017 + .012 * gr(.3, -.8, v))) ** 2) for k in (.3, .41, .52, .63, .74, .86)); return misto(c, ner, np.clip(b, 0, 1) * gr(.55, -.05, v) * .82)
    corpo([(-45, 7, 0), (-24, 1, 2), (2, -1, 2), (26, 3, 1), (37, 5, 0)], lambda t: np.interp(t, [0, .05, .14, .28, .42, .64, .86, 1], [2.6, 6.2, 11.4, 17.6, 19.2, 14.4, 7.2, 5.2]), .52, '#4a5c1c', '#a8b44c', '#f4eec0', M, 3., segni=segni)
    pinna('M32 1 C39 -3 43 -9 51 -11 C48 -4 47 1 47 5 C47 10 49 15 53 21 C44 19 38 14 33 10 Z', (26, 5), '#8a4418', '#f0602c', M, seme='coda'); pinna('M-17 -13 L-15 -28 L-8 -32 L0 -31 L6 -26 L10 -16 L2 -11 Z', (-2, 14), '#4e5c26', '#c8c474', M, raggi=2.6, punte=2.6, spine=True, seme='dor'); pinna('M12 -12 C14 -22 19 -25 25 -24 C26 -18 27 -12 28 -6 L20 -6 Z', (18, 2), '#5c6428', '#c8c474', M, seme='do2')
    pinna('M-9 17 C-9 25 -6 31 0 34 C4 28 5 22 4 16 Z', (-6, 6), '#b43410', '#ff7a3a', M, seme='ven'); pinna('M15 14 C16 21 20 26 27 27 C29 20 28 14 26 10 Z', (18, 4), '#b43410', '#ff7a3a', M, seme='ana'); pinna('M-20 8 C-13 10 -7 15 -4 23 C-13 23 -20 17 -23 12 Z', (-23, 7), '#a86a34', '#f4b468', M, z=11, piega=.004, seme='pet'); occhio(-34.5, 0, 5.4, 3.1, M, '#f0b83c'); return 1, 1
def anguilla_di_nebbia():   # lunga, liscia, color nebbia, con un filo di luce sul fianco
    M = matrice((10, -14, 0)); A = [(-40, -14, 6), (-26, -22, 10), (-6, -20, 8), (6, -6, 2), (-4, 8, 0), (-22, 16, 4), (-20, 32, 10), (4, 35, 10), (26, 26, 4), (36, 8, 0), (44, -12, -2)]; L = liscia(A, passi=16); lu = lin('#bfe8ff'); r = lambda t: np.interp(t, [0, .015, .05, .1, .5, .8, .95, 1], [2.6, 5., 7.2, 8.2, 8.4, 6., 2.6, .6])
    D = unita(np.gradient(L, axis=0)); N = np.stack([-D[:, 1], D[:, 0]], 1); t = np.linspace(0, 1, len(L))
    def ril(F, t): F.h += F.rumore(9, ott=2) * .25; g_ = t - .012 * np.cos(F.A * 2) - .1; F.h += np.exp(-(g_ / .006) ** 2) * .7 - np.exp(-((g_ - .012) / .004) ** 2) * .9; F.boc = np.exp(-((np.sin(F.A) - .22) / .1) ** 2) * gr(.055, .045, t); F.h -= F.boc * 1.2
    def pelle(s): v = -np.cos(s.A) * .85 - .05 + s.rumore(6, ott=2) * .12; c = misto(np.broadcast_to(lin('#3c4c66'), s.h.shape + (3,)), lin('#8ea4bc'), gr(-.6, .1, v)); c = misto(c, lin('#f0f2ee'), gr(.15, .75, v)); c = misto(c, lin('#22304a'), gr(.25, .8, s.rumore(5, ott=3)) * gr(.2, -.4, v) * .7); f = np.exp(-((np.abs(np.sin(s.A)) - .62) / .07) ** 2) * gr(.12, .18, s.t); p = f * (.55 + .45 * np.sin(s.Y * 1.1)); c = misto(c, lin('#04060a'), s.boc * .9); return misto(c, lu, p * .8), 0., .13, lu * (p * .9)[..., None]
    # pinna continua sul dorso e sotto la coda
    for v, da in ((-1, .22), (1, .5)):
        i = np.arange(int(len(L) * da), len(L)); w = np.sin(np.clip((t[i] - da) / (1 - da), 0, 1) * math.pi) ** .5 * 5.4 + 1.; F = Foglio(0, 0, 14, len(i) - 1, 1, f'pa{v}'); q = F.X / 14; k = np.sin(F.Y * 1.5); R = r(t[i])[:, None] * .82; P = L[i][:, None, :2] + v * N[i][:, None] * (R + q[:F.H] * w[:, None] * (1 + k * .06 * q))[..., None]; a = lin('#5a6e8c'); b = lin('#c8dcec'); C = misto(misto(np.broadcast_to(a, q.shape + (3,)), b, q), a * .5, np.clip(-k, 0, 1) * .5); maglia(np.stack([P[..., 0], -P[..., 1], L[i][:, None, 2] + k * .4], -1), np.ones(q.shape, bool), C, np.stack([q * 0, q * 0 + .3, q * 0], -1), C * .06, M); maglia(np.stack([P[..., 0], -P[..., 1], L[i][:, None, 2] + k * .4 - .3], -1), np.ones(q.shape, bool), C, np.stack([q * 0, q * 0 + .3, q * 0], -1), C * .06, M, rovescio=True)
    tubo(L, r, pelle, M, ell=.95, passo=.26, seme='ang', rilievo=ril); pinna('M-26 -17 C-20 -15 -15 -11 -13 -5 C-20 -5 -26 -9 -28 -13 Z', (-28, -17), '#54688a', '#c4d8ea', M, z=17, piega=.004, seme='pet'); [occhio(-36 + k * 4.4, -20.6 + k * 6.4, 12.8, 2., M, '#ffe9a0') for k in (0, 1)]; return 1, 1
def luccio_vetusto():   # muso a becco, verde antico con macchie crema, cicatrici
    M = MP(36); cre, cic = lin('#e8e2a8'), lin('#f0e4d0')
    def segni(s, v, c): m = _macchie(s, 44, 1.5, .7, 1.3, (-.8, .45), .32); c = misto(c, cre, m * .85); n = np.exp(-((s.t - .52 - v * .05) / .006) ** 2) + np.exp(-((s.t - .56 - v * .05) / .005) ** 2) + np.exp(-((s.t - .6 - v * .04) / .005) ** 2); return misto(c, cic, np.clip(n, 0, 1) * gr(-.75, -.55, v) * gr(.25, .1, v) * .9)
    corpo([(-50, 2, 0), (-30, 0, 1), (0, -1, 2), (26, 1, 1), (38, 4, 0)], lambda t: np.interp(t, [0, .02, .08, .16, .24, .34, .55, .74, .88, 1], [1.8, 3.2, 4., 6.2, 9., 11.4, 12., 9.8, 5.6, 4.2]), .62, '#2c4226', '#6a8450', '#f0ecce', M, 2.5, testa=.29, segni=segni, bocca=.05)
    pinna('M34 1 C40 -4 44 -11 53 -14 C50 -6 49 0 49 5 C49 11 52 17 55 23 C46 21 40 14 35 9 Z', (28, 4), '#5a5426', '#d09050', M, seme='coda'); pinna('M15 -9 C16 -18 21 -23 28 -24 C30 -17 32 -11 32 -5 Z', (22, 4), '#5a5426', '#d09050', M, seme='dor'); pinna('M16 9 C18 17 23 22 29 22 C31 16 32 11 31 6 Z', (20, 0), '#6a4a20', '#d88448', M, seme='ana'); pinna('M-4 11 C-3 18 1 23 7 24 C9 18 9 14 8 10 Z', (0, 2), '#6a4a20', '#d88448', M, seme='ven'); pinna('M-20 6 C-14 7 -8 11 -5 18 C-13 18 -20 13 -22 9 Z', (-22, 5), '#7a5a2c', '#e0a860', M, z=7.5, piega=.004, seme='pet')
    for k in range(7): tubo([(-48 + k * 2.6, 2.6, 2.6 + k * .28), (-48 + k * 2.6 + .3, 4.6 + (k % 2), 2.8 + k * .28)], (.55, .1), OSSO, M, passo=.2)
    occhio(-33.5, -3.4, 4.2, 2.7, M, '#f0c040'); return 1, 1
def pesce_lanterna():   # tondo, scuro, con la lanterna accesa davanti alla bocca e i denti sottili
    M = matrice((6, -16, 6)); luc = '#ffb038'; a = lin(luc)
    def segni(s, v, c): m = _macchie(s, 26, 1.1, .6, 1.2, (-.7, .75), .34); s.pun = m; return misto(c, a * 1., m)
    corpo([(-30, 12, 0), (-14, 7, 2), (6, 5, 2), (24, 6, 1), (32, 6, 0)], lambda t: np.interp(t, [0, .04, .14, .32, .5, .7, .88, 1], [9., 15, 21, 25.6, 24.6, 16.4, 8.2, 6.]), .66, '#4a1c14', '#a8401c', '#f0a050', M, 3.4, testa=.36, segni=segni, bocca=9)
    # bocca larga e curva con i denti
    B = liscia([(-36, 2, 9), (-30, 10, 14), (-21, 16, 17), (-11, 17, 17.5)], passi=14); tubo(B, (2.2, 2.8, 2.6, 1.2), tinta('#1c0805', .5), M, passo=.25); tubo(B + [0, 2.6, .4], (1.6, 2., 1.8, .7), cuoio('#d87038', '#8a3010', '#2c0c04', .3), M, passo=.25); tubo(B - [0, 2.4, .2], (1.2, 1.6, 1.4, .6), cuoio('#d87038', '#8a3010', '#2c0c04', .3), M, passo=.25)
    for k in range(3, 38, 4): p = B[k]; tubo([p + [0, -1.6 if k % 8 == 3 else 2.4, 1.2], p + [-.4, 2.2 if k % 8 == 3 else -1.6, 2.2]], (1., .15), OSSO, M, passo=.2)
    pinna('M28 1 C35 -4 40 -10 48 -12 C46 -4 45 1 45 6 C45 12 47 18 50 25 C41 22 34 16 29 11 Z', (22, 6), '#7a2810', '#ffa048', M, seme='coda', luce='#ff7a1c'); pinna('M4 -17 C6 -26 12 -31 20 -31 C22 -23 25 -15 27 -6 L16 -9 Z', (10, 4), '#7a2810', '#ffa048', M, seme='dor', luce='#ff7a1c'); pinna('M6 27 C7 34 12 39 19 40 C22 33 24 25 25 16 Z', (12, 10), '#7a2810', '#ffa048', M, seme='ana', luce='#ff7a1c'); pinna('M-4 10 C4 11 11 16 13 25 C4 26 -4 21 -7 15 Z', (-7, 10), '#8a3414', '#ffb860', M, z=17, piega=.003, seme='pet')
    tubo(liscia([(-14, -14, 4), (-18, -30, 6), (-28, -41, 8), (-39, -40, 9), (-43, -30, 10)], passi=12), (2.6, 1.7, 1.3, 1.1, 1.), cuoio('#c86030', '#6a2410', '#200804'), M); sfera(-43, -23, 7, luc, M, 7., z=10, vene=.6); anello(-43, -30, 2.4, 1., ORO, M, z=10); occhio(-20, -3, 14.6, 4.4, M, '#ffe068'); return 1, 1

# ------------------------------------------------------------------ esche
def verme_di_terra():   # verme grasso che si arriccia su una zolla, con l'anello chiaro
    M = matrice((14, -14, 0)); _roccia(24, [matrice(scala=(1.35, .5, 1), sposta=(0, -30, -4)), M], sasso('#8a6038', '#4a2e18', '#1a0e06', .95), None, 6)
    r = np.random.default_rng(8); [_roccia(q, [matrice(sposta=(x, y, z)), M], sasso('#8a6038', '#4a2e18', '#1a0e06', .95), None, int(q * 9)) for x, y, z, q in ((-34, -35, 14, 5), (30, -36, 16, 6.4), (8, -38, 22, 4.4))]
    A = [(-24, 26, 16), (-34, 8, 14), (-24, -12, 12), (-6, -12, 14), (0, 4, 18), (12, 14, 18), (26, 4, 14), (24, -16, 12), (10, -30, 12), (18, -44, 14)]
    def ril(F, t): F.h += np.abs(np.sin(F.Y * .95)) ** .5 * 1.1 * (1 - gr(.3, .32, t) * gr(.42, .4, t) * .8) + gr(.3, .315, t) * gr(.42, .405, t) * 1.2
    def pelle(s): v = np.sin(s.A + .6); c = misto(np.broadcast_to(lin('#e08a7c'), s.h.shape + (3,)), lin('#9c3c34'), np.clip(.5 - np.cos(s.A) * .1 + s.rumore(8, ott=2) * .5, 0, 1)); c = misto(c, lin('#ffd0b8'), gr(.3, .315, s.t) * gr(.42, .405, s.t) * .8); c = misto(c, lin('#5c1814'), gr(.05, .4, s.incavo) * .9); return c, 0., .16
    tubo(liscia(A, passi=14), (2., 7.4, 7.6, 7.4, 7., 6.4, 5., 1.4), pelle, M, rilievo=ril); return 1, 1
def grillo_verde():   # grillo di profilo: zampe a molla, ali venate, antenne lunghe
    M = matrice((10, -20, 8)); V, S = cuoio('#c8f070', '#5a9a24', '#1c3c0a', .2, .7), cuoio('#e8e080', '#8a8a28', '#2c300a', .3)
    seg = lambda F, t: F.__setattr__('h', F.h + np.abs(np.sin(F.Y * .62)) ** .5 * 1.1 * gr(.35, .45, t))
    tubo(liscia([(-30, 0, 0), (-14, -2, 0), (8, 4, 0), (34, 14, 0)], passi=12), (7, 10.5, 11.5, 11, 9, 6, 1.4), V, M, ell=.86, rilievo=seg); _roccia(9.6, [matrice(scala=(.9, 1.06, .95), sposta=(-34, 0, 0)), M], V, None, 3, spig=.05); occhio(-37.5, -4.6, 6.4, 3.6, M, '#8a2c10')
    tubo([(-24, -3, 0), (-19, -3, 0), (-14, -3, 0)], (9.6, 12.6, 11.), S, M, ell=.92)
    F = Foglio(-20, -14, 44, 12, .2, 'ala'); F.sagoma('M-18 -4 C-10 -13 14 -11 42 8 C26 11 0 9 -14 5 Z'); F.h = tondo_(F.ds, 3) * 2.4; ve = [liscia([(-16, 0), (6, -5 + k * 3.2), (40, 7.5)], passi=9) for k in range(4)] + [np.array([(x, -8 + abs(x) * .1), (x + 4, 8)]) for x in range(-10, 34, 6)]; o = F.cordone(ve, .9, .7); F.strato(1, cuoio('#e4ffa0', '#88b83c', '#345414', .25)); F.strato(gr(.3, .7, o) * .8, S); F.fine(lambda x, y, h: (x, -y + 5, h + 8.6 + np.clip(-(y + 4), 0, 9) * -.5), trasf=M)
    for z, d in ((9, 0), (-9, 5)): tubo(liscia([(8 + d, 6, z), (22 + d, -14, z + 6), (31 + d, -32, z + 7)], passi=10), (3.4, 5.6, 4.8, 2.6, 1.8), V, M); tubo(liscia([(31 + d, -32, z + 7), (38 + d, -4, z + 8), (43 + d, 30, z + 7)], passi=10), (2., 1.6, 1.2), S, M); tubo([(43 + d, 30, z + 7), (50 + d, 33, z + 7)], (1.4, .5), S, M); [tubo([(35 + d + k * 1.5, -14 + k * 8, z + 8), (38.5 + d + k * 1.5, -14 + k * 8, z + 8)], (.7, .1), S, M, passo=.2) for k in range(5)]
    for x, z, k in ((-22, 9, -1), (-10, 10, 1), (-22, -9, -1.4), (-10, -9, 1.3)): tubo(liscia([(x, 6, z), (x + k * 6, 16, z + 4), (x + k * 7, 28, z + 4), (x + k * 7 - 4, 32, z + 4)], passi=8), (2.2, 1.6, 1.2, .5), S, M)
    for v in (0, 1): tubo(liscia([(-39, -8, 3 - v * 5), (-46 + v * 3, -28, 4 - v * 6), (-32 + v * 8, -46, 4 - v * 6), (-6 + v * 10, -50 + v * 4, 0)], passi=12), (1., .8, .5, .2), S, M, passo=.25)
    return 1, 1

# ------------------------------------------------------------------ minerali e lavorati
ROCCIA_VIVA = sasso('#a89a8a', '#5a5048', '#1c1814', .85)
def _grezzo(M, mat, pepite, seme, ro=ROCCIA_VIVA, forma=(1.12, .92, 1)):
    """sasso spaccato con il metallo che esce: grumi colati e vene in rilievo sulla faccia verso chi guarda"""
    _roccia(35, [matrice(scala=forma, sposta=(0, -4, -6)), M], ro, None, seme, spig=.85)
    for k, (x, y, z, r_, e) in enumerate(pepite): _roccia(r_, [matrice((k * 40, k * 25, k * 15), scala=(1.2, e, 1)), matrice(sposta=(x, -y, z)), M], mat, None, seme + k + 1, spig=.35)
RAME_VIVO = metallo('#ffd9bc', '#e08a5c', '#8a4426', .36, .3, 1., patina='#5aa890', quanta=-.2, met=.72); ARGENTO_VIVO = metallo('#ffffff', '#e4edf8', '#76859c', .2, .4, 1.1, met=.62); NERO_VIVO = metallo('#c8d0e8', '#3a3c4c', '#0c0c14', .2, .5, 1.3)
def rame():
    M = matrice((12, -18, 0)); _grezzo(M, RAME_VIVO, [(-14, -10, 24, 13, .9), (4, 2, 29, 12, 1), (20, -14, 20, 9, 1), (-20, 14, 22, 9, .8), (12, 20, 22, 10, .8), (-2, -27, 16, 8, .8), (29, 6, 15, 7, 1)], 12); return 1, 1
def argento():   # fili e lamelle d'argento che crescono dalla roccia chiara
    M = matrice((12, -18, 0)); _grezzo(M, ARGENTO_VIVO, [(-6, 0, 27, 9, 1), (14, 10, 25, 8, .8), (-20, 16, 21, 7, 1)], 31, sasso('#d0ccc4', '#787478', '#2a2a30', .8)); r = np.random.default_rng(4)
    for k in range(26): x, y = r.uniform(-24, 26), r.uniform(-24, 20); z = 30 - (x * x + y * y) / 60; a = math.atan2(y - 4, x) + r.normal(0, .5); l = r.uniform(9, 20); tubo(liscia([(x, y, z - 6), (x + math.cos(a) * l * .5, y + math.sin(a) * l * .5 - 3, z + 5), (x + math.cos(a + .7) * l, y + math.sin(a + .7) * l - 4, z + 3)], passi=8), (2.6, 2., .4), ARGENTO_VIVO, M, passo=.35, seme=f'fa{k}')
    return 1, 1
def ferro_nero():   # cubi neri lucidi, come nascono davvero, con un riflesso blu
    M = matrice((12, -18, 0)); _roccia(33, [matrice(scala=(1.2, .7, 1), sposta=(0, -18, -8)), M], sasso('#7a6a60', '#3a322e', '#100d0c', .9), None, 9, spig=.8); r = np.random.default_rng(7)
    for x, y, z, l, g_ in ((-15, -4, 12, 17, 14), (9, -11, 6, 22, -18), (22, 12, 16, 13, 30), (-2, 16, 25, 13, -8), (-28, 16, 10, 11, 40), (30, -8, 6, 9, 10)):
        V = [(a * l * .62, b * l * .62, c * l * .62) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]; sfaccetta(V, '#4c5272', .22, met=.6, trasf=[matrice((r.uniform(10, 40), 30 + r.uniform(-12, 12), g_)), matrice(sposta=(x, -y, z)), M], var=.55, seme=int(l + x + 60))
    return 1, 1
def _lingotto(sag, m, M, marchio, z=0, alt=16, bis=9, seme='li'):
    fregio(sag, None, m, M, z=z, alt=alt, bis=bis, retro=False, passo=.24, seme=seme); fregio(marchio[0], marchio[1], m, M, z=z + alt - .8, alt=1.8, bis=1.6, w=2., retro=False, fondo=marchio[2], seme=seme + 'm')
def rame_lavorato():   # tre barre di rame legate con lo spago
    M = [matrice((-38, 0, 0)), matrice((0, -26, 8))]
    for k, (x, y, z, a) in enumerate(((0, 16, -8, 2), (3, -14, -8, -3), (0, 0, 13, 5))): _lingotto('M-40 -12 L40 -12 L44 13 L-44 13 Z', RAME_VIVO, [matrice((0, 0, a), (x, -y, z)), *M], ('M-20 -6 L20 -6 L22 6 L-22 6 Z', [spirale(0, 0, 4.4, 1.4, 0, 1)], RAME), seme=f'ra{k}', alt=17, bis=8)
    for x in (-27, 27): tubo(liscia([(x, 30, 2), (x, 24, 15), (x, 14, 28), (x, 5, 31.5), (x, -6, 31.5), (x, -13, 28), (x, -22, 15), (x, -26, 2)], passi=6), 2.4, CORDA, M, rilievo=rilievo(lambda F, t: np.sin(F.Y * 1.6 + F.A * 2) * .5))
    return 1, 1
CORDA = stoffa('#f0dcae', '#b08c54', '#4c3418', .85, 0, .3)
def argento_lavorato():   # pane tondo d'argento a petali, con il loto e due dischi piccoli
    M = matrice((-24, -20, 6)); a = np.linspace(0, 2 * math.pi, 241)
    def disco(R, T, z, seme, orn): R_ = R * (1 + .045 * np.cos(a * 8)); fregio([np.stack([np.sin(a) * R_, -np.cos(a) * R_], 1)], orn, ARGENTO_VIVO, T, z=z, alt=9, bis=6, w=2.2, retro=False, fondo=metallo('#ffffff', '#8a94a4', '#2c323e', .25), seme=seme)
    disco(17, [matrice((8, 14, 0), (-27, -26, -4)), M], 0, 'd2', [spirale(0, 0, 9, 1.6, 0, 1)]); disco(15, [matrice((8, -10, 0), (30, -30, 2)), M], 0, 'd3', [spirale(0, 0, 8, 1.6, 120, 1)])
    disco(36, [matrice(sposta=(0, 6, 8)), M], 0, 'd1', [np.stack([np.sin(a) * 28, -np.cos(a) * 28], 1)] + [l for k in range(8) for l in gira2([spirale(0, -21, 5, 1.2, 90, 1)], k * 45)]); loto(0, -5, .62, metallo('#ffffff', '#dfe6ee', '#6a7484', .14), [matrice(sposta=(0, 0, 8)), M], z=8.4); return 1, 1
def ferro_nero_lavorato():   # due lingotti neri incrociati, con il filo azzurro della tempra
    M = [matrice((-36, 0, 0)), matrice((0, -24, 6))]; t = metallo('#7484b0', '#0e111c', '#040509', .28, .5, .3, met=.45); az = acceso('#4a90ff', 1.1)
    for k, T in enumerate(([matrice((0, 0, 24), (0, 0, -10)), *M], [matrice((0, 0, -16), (0, 0, 9)), *M])): _lingotto('M-41 -15 L41 -15 L46 16 L-46 16 Z', t, T, ('M-26 -7 L26 -7 L28 7 L-28 7 Z', ['M-20 0 L-8 0 M8 0 L20 0', spirale(0, 0, 4.6, 1.4, 0, 1)], az), alt=19, bis=10, seme=f'fn{k}')
    return 1, 1

# ------------------------------------------------------------------ erbe
def foglia(l, w, T, c, seme, punta=.62, denti=0, nerv=5, curva=.012, arco=.0, ruv=.46, lucida=0.):
    """foglia da (0,0) verso l'alto: lamina, nervature, orlo a denti, piega lungo la costa e curva verso chi guarda"""
    t = np.linspace(0, 1, 60); p = np.sin(math.pi * t ** punta) ** .85 * w * (1 + (denti * np.abs(np.sin(t * 30)) if denti else 0)); lato = np.c_[p, -t * l]; F = Foglio(-w * 1.25, -l - 1, w * 1.25, 1, .2, f'fg{seme}'); F.sagoma([np.vstack([lato, (lato * [-1, 1])[::-1]])]); v = [np.array([(0, 0), (0, -l * .95)])] + [np.array([(0, -l * k), (s * w * .8, -l * (k + .17))]) for k in np.linspace(.12, .74, nerv) for s in (1, -1)]; F.h = tondo_(F.ds, 1.2) * .8 + F.rumore(5, ott=2) * .35; o = F.linee(v, .8); F.h -= F.sfoca(o, .35) * .8; F.h += np.sin(np.abs(F.X) * .4 - F.Y * nerv * 6.28 / l * .9) * .3
    a, b, d = (lin(x) for x in c); F.strato(1, lambda s: (misto(misto(misto(np.broadcast_to(b, s.h.shape + (3,)), d, np.clip(gr(.55, 0, s.ds / w) * .3 + gr(.3, -.6, s.rumore(6, ott=3)) * .5, 0, 1)), a, np.clip(gr(1.4, .1, s.ds) * .6 + gr(0, 1, -s.Y / l) * .3, 0, 1)), a * 1.05, o * .7), 0., ruv - lucida, a * .05)); F.fine(lambda x, y, h: (x, -y, h + np.abs(x) * .28 - ((-y) ** 2) * curva + (-y) * arco), retro=False, trasf=T)
def _gambo(P, r, c, M): tubo(liscia(P, passi=10), r, cuoio(*c, .5), M, rilievo=rilievo(lambda F, t: F.rumore(2, ott=2, sx=1, sy=8) * .3))
def _posa(x, y, z, a, M, su=0, giro=0): return [matrice((su, giro, -a)), matrice(sposta=(x, -y, z)), M]
def salvia_del_borgo():   # mazzetto di salvia vellutata con due spighe viola, legato con lo spago
    M = matrice((8, -16, 6)); c = ('#dfead0', '#8fae86', '#3e5a3e'); g_ = ('#c0c890', '#6e8050', '#2a3418'); r = np.random.default_rng(3)
    for x, a in ((-9, -13), (0, 0), (9, 14), (4, 6)): _gambo([(x * .3, 46, 0), (0, 28, 2), (x, 0, 2), (x * 2.2, -22, 0)], (2.2, 2., 1.2), g_, M)
    for k, (dx, a) in enumerate(((-9, -16), (12, 14))):   # spighe
        for j in range(9):
            y = -14 - j * 3.9; x = dx + math.tan(a * g) * (-y - 14) * 1.1
            for v in (-1, 0, 1): cabochon(x + v * (4.6 - j * .36), y + abs(v) * 1.4, 2.9 - j * .16, '#8a5ae0' if (j + v) % 2 else '#b08af0', M, z=3 + (v == 0) * 2.4, forza=.28, ell=1.25)
    for k, (x, y, z, a, l, w) in enumerate(((-6, 22, 0, -62, 36, 8.4), (6, 22, 0, 62, 36, 8.4), (-6, 10, 3, -40, 37, 9), (7, 10, 3, 42, 37, 9), (0, 6, 5, -12, 38, 9), (4, 16, 8, 24, 34, 8.6), (-4, 18, 9, -30, 32, 8.4), (0, 24, 12, 4, 29, 8))): foglia(l, w, _posa(x, y, z, a, M, -8), c, k, nerv=7, ruv=.78, curva=.006)
    treccia3([(math.sin(a) * 5.4, 31, math.cos(a) * 5.4 + 3) for a in np.linspace(0, 2 * math.pi, 30)], 2.6, CORDA, M, 6); treccia3([(math.sin(a) * 5.2, 35, math.cos(a) * 5.2 + 3) for a in np.linspace(0, 2 * math.pi, 30)], 2.6, CORDA, M, 6); return 1, 1
def menta_di_fiume():   # verde viva, foglie a denti in coppie incrociate, gocce d'acqua
    M = matrice((10, -18, -8)); c = ('#b8f49a', '#3a9c44', '#0e4a22'); _gambo([(6, 48, 0), (2, 26, 1), (-1, 0, 2), (0, -26, 2)], (2.6, 2.2, 1.4), ('#c89a7a', '#7a4a3c', '#2c140e'), M)
    for k, (y, l, w, d) in enumerate(((32, 29, 11, 74), (16, 34, 13, 66), (0, 32, 12, 54), (-14, 26, 10, 42))):
        for v in (1, -1): foglia(l, w, _posa(v * 1.5, y, 2 + k * 1.4, v * d, M, -6, v * 8), c, k * 2 + v, denti=.16, nerv=6, curva=.008, lucida=.16)
        foglia(l * .72, w * .86, _posa(0, y + 2, 5 + k * 1.4, (-14, 16, -10, 12)[k], M, 34), c, 20 + k, denti=.16, nerv=5, curva=.012, lucida=.16)
    for v, a in ((1, 22), (-1, -24), (.3, 2)): foglia(19, 7, _posa(0, -24, 8, a, M), ('#dcffb0', '#6cc858', '#1c6a2c'), 40 + a, denti=.16, nerv=4, curva=.01, lucida=.16)
    for x, y, r_, z in ((-21, 6, 2.9, 11), (24, -7, 3.3, 13), (-13, -20, 2.4, 13), (17, 22, 2.6, 11)): goccia_(x, y, r_, M, z)
    return 1, 1
def goccia_(x, y, r, M, z):
    F = Foglio(x - r * 1.1, y - r * 1.3, x + r * 1.1, y + r * 1.3, .12, f'go{x}'); d = np.hypot((F.X - x) / r, (F.Y - y) / r / 1.15); F.sagoma((d < 1).astype(np.float32)); F.h = np.sqrt(np.clip(1 - d * d, 0, 1)) * r * .8; lu = gr(.3, .16, np.hypot((F.X - x) / r + .3, (F.Y - y) / r + .36)); q = gr(.2, .95, d) * gr(-.6, .9, (F.Y - y) / r); F.strato(1, lambda s: (misto(misto(np.broadcast_to(lin('#5ab8a0'), s.h.shape + (3,)), lin('#eaffff'), q), lin('#ffffff'), lu), 0., .04, lin('#ffffff') * (lu * .9 + q * .2)[..., None])); F.fine(lambda a, b, h: (a, -b, h + z), trasf=M)
def radice_di_giada():   # radice contorta color giada, lucida dove la terra è caduta, con le foglie in cima
    M = matrice((8, -20, 10)); terra = sasso('#8a6a48', '#4a3420', '#1a100a', .95); a = lin('#58e0a8')
    def giada(s): n = s.rumore(8, ott=4); c = misto(np.broadcast_to(lin('#2f9a78'), s.h.shape + (3,)), lin('#c8f6dc'), np.clip(.4 + n * .8 + s.cresta * .6, 0, 1)); c = misto(c, lin('#1a6a54'), gr(.15, .7, s.incavo) * .5); return c, 0., .16, a * (.07 + .16 * gr(.1, .8, n))[..., None]
    def nodi(F, t): F.h += np.exp(-((((F.Y * .09 + F.rumore(22) * .5) % 1) - .5) / .09) ** 2) * 1.1 + F.rumore(7, ott=3, sx=1.4, sy=1) * .8; F.strato(gr(.05, .45, F.rumore(9, ott=3)) * .85, terra)
    tubo(liscia([(0, -14, 4), (-3, 0, 8), (2, 14, 8), (-4, 28, 6), (-14, 42, 4), (-26, 48, 2)], passi=12), (8, 13, 12, 9, 5, .6), giada, M, rilievo=nodi, seme='r0')
    for k, (P, r_) in enumerate((([(5, 4, 8), (20, 12, 10), (28, 26, 8), (40, 34, 4)], (9, 7, 4.4, .5)), ([(-6, 6, 8), (-22, 10, 12), (-34, 22, 8), (-44, 24, 4)], (8.4, 6, 3.6, .5)), ([(0, 24, 8), (12, 34, 12), (14, 47, 8)], (7, 4.6, .5)), ([(16, 10, 14), (30, 6, 16), (38, 12, 12)], (4, 2.6, .4)))): tubo(liscia(P, passi=12), r_, giada, M, rilievo=nodi, seme=f'r{k+1}')
    c = ('#c8f0a8', '#4e9a50', '#16482a')
    for k, (x, ang, l) in enumerate(((-3, -58, 30), (3, 56, 30), (-2, -30, 36), (3, 26, 37), (0, -3, 38))): _gambo([(x, -10, 4), (x + math.sin(ang * g) * 6, -10 - math.cos(ang * g) * 6, 5)], (2, 1.6), c, M); foglia(l, 8.4, _posa(x + math.sin(ang * g) * 4, -10 - math.cos(ang * g) * 4, 4 + k, ang, M, -6), c, 60 + k, nerv=5, lucida=.12)
    return 1, 1
def petalo(l, w, T, seme):   # petalo di fuoco: brace alla base, orlo nero
    ro, gi = lin('#ff3c0a'), lin('#ffc848'); t = np.linspace(0, 1, 50); p = np.sin(math.pi * np.clip(t, 0, 1) ** .9) ** .7 * w * (.55 + .6 * t); p[-1] = 0; q = np.c_[p, -t * l]; F = Foglio(-w * 1.3, -l - 1, w * 1.3, 1, .2, f'pt{seme}'); F.sagoma([np.vstack([q, (q * [-1, 1])[::-1]])]); u = -F.Y / l; fi = np.sin(F.X * (2.2 - u * .8) + F.rumore(6) * 1.5); F.h = tondo_(F.ds, 1.4) * 1. + fi * .35
    F.strato(1, lambda s: ((lambda k: (misto(misto(np.broadcast_to(ro, s.h.shape + (3,)), gi, gr(.55, .05, u)), lin('#2c0806'), np.clip(gr(.62, 1.02, u + fi * .06) + gr(1.4, .2, s.ds) * .55 * gr(.3, .7, u), 0, 1)), 0., .5, (ro * (gr(1., .25, u) * .9)[..., None] + gi * (gr(.5, 0, u) * 1.)[..., None]) * (.75 + .25 * fi[..., None])))(0))); F.fine(lambda x, y, h: (x, -y, h + np.abs(x) * .2 + np.sin(np.clip(-y / l, 0, 1) * 2.4) * l * .22), trasf=T)
def fior_di_brace():   # fiore che arde: petali neri al bordo e brace al centro, faville
    M = matrice((16, -18, 0)); _gambo([(8, 50, -6), (4, 32, -2), (0, 14, 0), (0, -2, 0)], (2.4, 2.4, 3), ('#a87858', '#5a3426', '#1e0c08'), M); c = ('#c89a68', '#5a4628', '#1c140a')
    for k, (x, y, a, l) in enumerate(((5, 36, 66, 30), (3, 30, -68, 32), (6, 42, -40, 20))): foglia(l, 7.4, _posa(x, y, -4, a, M, -10), c, 80 + k, denti=.1, nerv=5)
    for giro_, n, l, w, su, z in ((0, 7, 34, 10.5, 12, 0), (26, 7, 26, 8.6, 30, 3), (8, 5, 17, 6.4, 52, 6)):
        for k in range(n): petalo(l, w, [matrice((su, 0, 0)), matrice((0, 0, -(giro_ + k * 360 / n))), matrice(sposta=(0, 6, z)), M], k + n)
    r = np.random.default_rng(5)
    for k in range(16): a, d = r.uniform(0, 6.28), r.uniform(1, 6.4); cabochon(math.cos(a) * d, -6 + math.sin(a) * d, 1.5, '#ffd860', M, z=15 - d * .4, forza=2.4)
    for k in range(9): x, y = r.uniform(-30, 30), r.uniform(-49, -30); tubo([(x, y, 14), (x + 1, y - 2, 14), (x + 1.4, y - 4, 14)], (.2, 1.1, .2), acceso('#ff9a3c', 5), M, passo=.4)
    return 1, 1
def muschio_lunare():   # cuscino di muschio su un sasso, con le capsule che fanno luce di luna
    M = matrice((20, -16, 0)); _roccia(31, [matrice(scala=(1.3, .62, 1.05), sposta=(0, -20, 0)), M], sasso('#8a90a4', '#3e4456', '#141824', .9), None, 14); r = np.random.default_rng(9); n = 5200; a = r.uniform(0, 6.283, n); q = r.uniform(0, 1, n) ** .5; P = np.stack([np.cos(a) * q * 36, 12 - np.sqrt(np.clip(1 - q * q, 0, 1)) * 22 + 6 * q * q + np.sin(np.cos(a) * q * 9) * 3.4 + np.cos(np.sin(a) * q * 8) * 2, np.sin(a) * q * 30], 1); D = np.stack([np.cos(a) * q * .9, -1 + q * .5 + r.normal(0, .25, n), np.sin(a) * q * .9 + .25], 1) + r.normal(0, .22, (n, 3))
    pelo(P, D, 8.5, ('#dff0ff', '#6a86c0', '#1c2a54'), M, spes=1.15, seme=6, cad=.05)
    for k in range(17):
        a, d = k * 2.4, 5 + (k % 6) * 5.4; x, z = math.cos(a) * d, math.sin(a) * d * .8; y = 12 - math.sqrt(max(0, 1 - (d / 36) ** 2)) * 22; h = 13 + (k * 5) % 14; tubo(liscia([(x, y, z), (x + 1, y - h * .6, z + 1), (x + 3 * math.cos(a), y - h, z + 2)], passi=8), (.9, .7, .6), cuoio('#d8e4ff', '#8a9ad0', '#2c3868'), M, passo=.3); cabochon(x + 3 * math.cos(a), y - h - 2, 2.9 + (k % 3) * .5, '#b8d8ff', M, z=z + 1.5, forza=4.5, ell=1.35)
    return 1, 1

# ------------------------------------------------------------------ piatti
def _vapore(M, y, xs, z=14):
    for k, x in enumerate(xs): soffio([(x, y), (x + 5, y - 9), (x - 3, y - 18), (x + 3, y - 28)], 3.6, .5, M, z, 30 + k)
def _cotto(asse, prof, M, seme='cot', ell=.62):
    """pesce arrostito: pelle dorata e croccante, tagli della brace, occhio bianco"""
    def pelle(s): v = np.sin(s.A) + s.rumore(6, ott=3) * .3; c = misto(np.broadcast_to(lin('#c06a1e'), s.h.shape + (3,)), lin('#f4bc5c'), gr(-.1, .9, v)); c = misto(c, lin('#4c1c08'), np.clip(gr(-.3, -1, v) * .7 + s.br, 0, 1)); return misto(c, lin('#2a0c04'), gr(.15, .8, s.incavo) * .6), 0., .24
    def ril(F, t): F.h += F.rumore(3, ott=3) * .5; br = sum(np.exp(-((t - k - .03 * np.sin(F.A)) / .012) ** 2) for k in (.34, .46, .58, .7)) * gr(-.75, -.4, np.sin(F.A)) * gr(.8, .5, np.sin(F.A)); F.br = np.clip(br, 0, 1) * .95; F.h -= F.br * 1.6; F.h += np.exp(-((t - .22 - .03 * np.cos(F.A * 2)) / .012) ** 2) * .8
    tubo(liscia(asse, passi=14), prof, pelle, M, ell=ell, passo=.26, seme=seme, rilievo=ril)
_br = ('#7a3a10', '#d88a30')
def trota_alla_brace():   # trota infilzata sullo spiedo sopra due braci accese, con un rametto
    M = matrice((8, -18, 24)); N = matrice((14, -14, 0)); tubo([(-52, 1, 0), (0, 0, 0), (52, 0, 0)], (.8, 2., 2.2), LEGNO, M, rilievo=_legno_vivo)
    _cotto([(-38, 2, 2), (-18, 0, 3), (8, -1, 3), (28, 1, 2)], lambda t: np.interp(t, [0, .05, .14, .3, .5, .75, 1], [2.6, 6.4, 10.6, 14.4, 14.6, 10., 5.4]), M); pinna('M26 -3 C32 -7 36 -13 43 -15 C42 -7 41 -2 41 2 C42 8 44 13 46 18 C38 16 32 11 27 7 Z', (20, 1), *_br, M, seme='c1'); pinna('M-6 -13 C-3 -21 4 -23 11 -21 C12 -16 13 -13 15 -10 Z', (4, 2), *_br, M, seme='c2'); pinna('M-4 13 C-2 19 3 22 9 21 C9 17 9 14 8 11 Z', (0, 2), *_br, M, seme='c3'); occhio(-29, -1.6, 7.4, 2.3, M, '#f8f0e0')
    for x, y, z, q, k in ((-20, 34, 4, 11, 3), (4, 38, 10, 12, 5), (26, 36, 0, 10, 8)): _roccia(q, [matrice(scala=(1.25, .7, 1), sposta=(x, -y, z)), N], sasso('#5a504c', '#1c1614', '#080505', .95), .09, k, c='#ff7a1c', forza=5.)
    for k, (x, a) in enumerate(((-12, 40), (-4, 62), (4, 48))): foglia(17, 4.6, _posa(x, 8, 13, a, M), ('#c8e098', '#5e8a40', '#22401c'), 90 + k, nerv=4)
    _vapore(N, -20, (-14, 8)); return 1, 1
COCCIO = cuoio('#e0a878', '#9a5430', '#381608', .4); MAIOLICA = cuoio('#f8f4e4', '#dcd2b8', '#8a7a5c', .16, .5)
def _piatto_tondo(M, r, mat, orlo, y=0):
    tornito([(y - 3, r), (y - 2, r + 1), (y, r - .6), (y + 5, r * .82), (y + 9, r * .6), (y + 11, r * .5), (y + 13, r * .5)], mat, M, 0); tornito([(y - 3, r - .4), (y + 1, r * .84), (y + 5, r * .7), (y + 5.6, .1)], mat, M, 0); anello(0, y - 2.6, r, 1.3, orlo, M, piega=90)
def carpa_alla_salvia():   # carpa dorata su un piatto tondo, foglie di salvia e fette d'agrume
    M = matrice((48, -14, 0)); _piatto_tondo(M, 45, MAIOLICA, OTTONE); T = [matrice((-90, 0, -14)), matrice(sposta=(0, 3.5, 0)), M]
    _cotto([(-33, 3, 2), (-16, 0, 4), (6, -1, 4), (24, 2, 2)], lambda t: np.interp(t, [0, .05, .14, .32, .5, .74, 1], [3, 8, 13.4, 18.6, 18., 11., 5.6]), T, 'cot2', .6); pinna('M22 -3 C28 -8 32 -13 38 -14 C38 -7 37 -2 37 2 C38 9 39 14 40 20 C33 17 27 12 23 7 Z', (16, 1), *_br, T, seme='c4', z=2); pinna('M-8 -16 C-6 -24 6 -26 17 -17 L15 -10 Z', (4, 2), *_br, T, seme='c5', z=2); occhio(-24, -2, 9.4, 2.5, T, '#f8f0e0')
    for k, (x, y, a) in enumerate(((-6, 20, 100), (8, 19, 74), (20, 17, 110), (-22, 18, 62), (0, -4, 30), (6, -6, -40))): foglia(17, 5.2, [matrice((0, 0, -a)), matrice(sposta=(x, -y, 3 if k < 4 else 13)), *T], ('#d8ecc0', '#7ea070', '#34502c'), 95 + k, nerv=5, ruv=.7, curva=.01)
    for x, y in ((-28, -18), (-16, -24), (28, 19)):
        F = Foglio(-8, -8, 8, 8, .15, f'li{x}'); d = np.hypot(F.X, F.Y); an = np.arctan2(F.Y, F.X); F.sagoma(gr(7.4, 7.1, d)); sp = gr(.16, .3, np.abs(((an / 6.283 * 8) % 1) - .5) * 0 + np.abs(np.sin(an * 4))) * gr(6.2, 5.6, d) * gr(.6, 1.4, d); F.h = 1.8 + sp * .4; F.strato(1, tinta('#fff4c8', .4)); F.strato(gr(6.4, 6.9, d), tinta('#f0a818', .35)); F.strato(sp, tinta('#ffc83c', .15, luce='#ffb020', forza=.12)); F.fine(trasf=[matrice((6, 8, x)), matrice(sposta=(x, -y, 3)), *T])
    _vapore(matrice((8, -14, 0)), -14, (-10, 12), 40); return 1, 1
def _brodo(M, y, r, c, c2, seme):
    F = Foglio(-r - 1, -r - 1, r + 1, r + 1, .3, seme); d = np.hypot(F.X, F.Y); F.sagoma(gr(r, r - .5, d)); n = F.rumore(11, ott=3); F.h = np.sin(d * .7 + n * 3) * .35; a, b = lin(c), lin(c2); oc = _punti(F, 26, r * .86, 1.1, 2.6); F.strato(1, lambda s: (misto(misto(np.broadcast_to(a, s.h.shape + (3,)), a * .5, np.clip(.5 + n, 0, 1) * .6), b, oc * .75), 0., .07, a * .12)); F.fine(lambda x, z, h: (x, -y + h, z), trasf=M)
def _punti(F, n, R, a, b):
    m = np.zeros_like(F.h)
    for _ in range(n): t, q, o = F.caso.uniform(0, 6.28), math.sqrt(F.caso.uniform(0, 1)) * R, F.caso.uniform(a, b); d = np.hypot(F.X - math.cos(t) * q, F.Y - math.sin(t) * q) / o; m = np.maximum(m, gr(1, .8, d))
    return m
def zuppa_del_viandante():   # scodella di legno scura con brodo chiaro, filetti, menta e cucchiaio
    M = matrice((38, -16, 0)); prof = [(-9, 40), (-6, 41.5), (4, 39), (16, 31), (26, 20), (30, 18), (33, 20)]; tornito(prof, LEGNO, M, 0, rilievo=lambda F: (F.__setattr__('h', F.rumore(1.4, ott=3, sx=1, sy=9) * .4 + np.exp(-((F.Y + 1) / 1.1) ** 2) * .9), F.strato(gr(.3, .8, np.exp(-((F.Y - 6) / 2.4) ** 2)), ROSSO))); tornito([(-9, 39), (0, 37), (8, 32)], LEGNO, M, 0); _brodo(M, -3, 37.6, '#e8b04c', '#fff0b0', 'br1')
    for k, (x, z, a, l) in enumerate(((-14, 6, 20, 17), (8, 14, -34, 15), (4, -12, 70, 16), (-20, -12, -50, 13))): F = Foglio(-l * .55, -l, l * .55, l, .22, f'fi{k}'); F.sagoma([np.array([(math.sin(t) * l * .46 * (1 + .1 * math.sin(t * 3 + k)), -math.cos(t) * l * .8) for t in np.linspace(0, 6.283, 50)])]); F.h = tondo_(F.ds, 3) * 4.4 + np.sin(F.Y * 1.6 + np.abs(F.X) * .9) * .35; F.strato(1, cuoio('#fffaf0', '#f0dcc4', '#b88a64', .4)); F.strato(gr(2, .4, F.ds) * .7, cuoio('#c8b878', '#6a7a3a', '#2a3414', .3)); F.fine(lambda x, y, h: (x, h, y), trasf=[matrice((0, a, 0)), matrice(sposta=(x, 1.6, z)), M])
    for k, (x, z, a) in enumerate(((-2, 4, 10), (4, 2, 130), (-5, -1, 250), (20, 0, 60), (-26, 6, 200))): foglia(13, 5, [matrice((-78, 0, 0)), matrice((0, a, 0)), matrice(sposta=(x, 5.6, z)), M], ('#b8f49a', '#3a9c44', '#0e4a22'), 110 + k, denti=.16, nerv=4, curva=.012, lucida=.1)
    tubo(liscia([(16, 0, 10), (28, -16, 4), (48, -36, -2)], passi=10), (5, 2.6, 2.4, 3.4), LEGNO, M, rilievo=_legno_vivo); _vapore(matrice((8, -14, 0)), -16, (-16, 2, 16), 40); return 1, 1
def stufato_della_veglia():   # pentola di coccio sul suo treppiede, densa, con un fiore di brace che galleggia
    M = matrice((30, -18, 0)); prof = [(-16, 31), (-13, 34), (-10, 31), (-4, 34), (8, 39), (20, 37), (30, 27), (35, 14)]; tornito(prof, COCCIO, M, 0, rilievo=lambda F: (F.__setattr__('h', F.rumore(5, ott=3) * .5 + np.sin(F.Y * 1.3) * .2), F.strato(gr(.3, .7, F.cordone([spirale(x, 6, 6, 1.6, 90, 1) for x in np.arange(-108, 109, 24.)] + [np.stack([F.x, 0 * F.x - 4], 1), np.stack([F.x, 0 * F.x + 16], 1)], 1.8, 1.4)), cuoio('#fff0cc', '#e0bc84', '#7a5230', .4)))); tornito([(-16, 30), (-8, 28), (-2, 26)], COCCIO, M, 0); _brodo(M, -10, 29, '#8a3414', '#f0a848', 'br2')
    for v in (1, -1): tubo(liscia([(v * 33, -6, 0), (v * 46, -8, 0), (v * 47, 6, 0), (v * 38, 8, 0)], passi=8), (4, 3.4, 3.4, 4), COCCIO, M)
    q = np.random.default_rng(6)
    for k in range(9): t, d = k * 2.4, 6 + (k % 4) * 6.4; x, z = math.cos(t) * d, math.sin(t) * d; _roccia(4.6 + k % 3, [matrice((q.uniform(0, 90), q.uniform(0, 90), 0), scala=(1.2, .8, 1)), matrice(sposta=(x, 10, z)), M], (cuoio('#e8f4f0', '#8ab0a8', '#2c4a4c', .2), cuoio('#d8fce4', '#58b890', '#1c5a44', .2), cuoio('#fff0d8', '#d0a878', '#6a4020', .4))[k % 3], None, k, spig=.4)
    for k in range(6): foglia(12, 4.6, [matrice((-64, 0, 0)), matrice((0, k * 60, 0)), matrice(sposta=(4, 15, 8)), M], ('#ffd060', '#ff5a1a', '#8a1404'), 120 + k, nerv=3, curva=.02)
    cabochon(4, -15, 3.2, '#ffc040', M, z=11, forza=3)
    for k in range(3): a = k * 2.094 + .5; tubo([(math.sin(a) * 26, 27, math.cos(a) * 26), (math.sin(a) * 33, 46, math.cos(a) * 33)], (3.4, 2.4), FERRO, M)
    _vapore(matrice((8, -16, 0)), -20, (-13, 3, 17), 40); return 1, 1

# ------------------------------------------------------------------ attrezzi e protezioni
BAMBU = cuoio('#f0d890', '#b8883c', '#4c3010', .28, .8)
def canna():   # canna di bambù con mulinello di legno, lenza, galleggiante e amo
    M = matrice((4, -10, 0)); A = liscia([(-38, 45, 0), (-14, 17, 4), (12, -14, 4), (30, -36, 1), (43, -47, -2)], passi=18)
    def nodi(F, t):
        for k in (.2, .34, .47, .59, .7, .8, .89): F.h += np.exp(-((t - k) / .006) ** 2) * 1.1; F.strato(np.exp(-((t - k - .008) / .008) ** 2) * .8, tinta('#4a2c10', .5))
        for a, b in ((.38, .4), (.62, .635), (.83, .842)): m = gr(a - .004, a, t) * gr(b + .004, b, t); F.h += m * .7 * (.8 + .4 * np.sin(F.Y * 4)); F.strato(m, ROSSO)
    tubo(A, (3.8, 3.3, 2.4, 1.6, .8), BAMBU, M, rilievo=nodi, seme='canna'); tubo([A[0], A[6], A[13]], 5., CUOIO, M, rilievo=rilievo(lambda F, t: np.abs(np.sin(F.Y * .75 + F.A * .5)) ** .5 * 1.)); tubo([A[0] + [-2.4, 2.8, 0], A[0] + [.6, -.7, 0]], (4., 5.6, 5.2), OTTONE, M)
    P = A[19] + [6.6, 6, 4]; T = [matrice((0, 24, 0)), matrice(sposta=(P[0], -P[1], P[2])), M]
    for z in (-3.6, 3.6): fregio([np.stack([np.sin(np.linspace(0, 6.283, 90)) * 10.4, -np.cos(np.linspace(0, 6.283, 90)) * 10.4], 1)], [np.stack([np.sin(np.linspace(0, 6.283, 90)) * 7.4, -np.cos(np.linspace(0, 6.283, 90)) * 7.4], 1), *[l for k in range(3) for l in gira2([spirale(0, -4.2, 2.2, 1.2, 90, 1)], k * 120)]], LEGNO, T, z=z, alt=2.2, bis=1.4, w=1.2, retro=False, fondo=OTTONE, seme=f'mu{z}')
    tornito([(-3.6, 7), (3.6, 7)], stoffa('#fffbe8', '#dcd0a8', '#8a7a50', .5, 0), [matrice((90, 0, 0)), *T], 0); tubo([(0, 0, 6), (7, -3, 8)], (1.6, 1.4), OTTONE, T); tubo([(7, -3, 7), (7, -3, 14)], (2.2, 2.8, 2.2), LEGNO_NERO, T); cabochon(0, 0, 2.2, '#ff5a20', T, z=6, forza=.8, ell=1)
    filo_ = cuoio('#ffffff', '#f0ead8', '#a89a7c', .4); tubo(np.vstack([P + [2, -4, 0], A[34] + [2.6, 2, 2], A[52] + [1.6, 1.4, 1.5], A[-1]]), .5, filo_, M, passo=.25)
    for k in (34, 52, 66): anello(A[k][0] + 1.8, A[k][1] + 1.6, 1.8, .6, OTTONE, M, z=A[k][2])
    x = 43; tubo(liscia([(43, -47, -2), (45, -20, 0), (41, 2, 2), (42, 14, 2)], passi=10), .5, filo_, M, passo=.25); tornito([(12, .3), (14, 1.2), (18, 4.2), (22, 5.6)], tinta('#e0301c', .2), M, x=42, z=2); tornito([(22, 5.6), (22.6, 5.9), (27, 4.6), (31, 1.6), (33, .4)], tinta('#fff4dc', .2), M, x=42, z=2); tornito([(21.4, 5.6), (22, 6.2), (22.8, 5.8)], tinta('#2a1208', .3), M, x=42, z=2); tubo(liscia([(42, 32, 2), (42, 39, 2), (41, 43, 2), (37, 45, 2), (34, 42, 2), (35, 38, 2)], passi=8), (.6, 1., 1., .9, .2), ACCIAIO_AMO, M, passo=.2); return 1, 1
ACCIAIO_AMO = metallo('#ffffff', '#b8c4cc', '#48545c', .2, .2, 1., met=.7)
def piccone(M=None, acciaio=metallo('#f4f2ee', '#7c8088', '#2c2e34', .32, 1.4, 1.2, patina='#7a4a2c', quanta=-.05), ferro=FERRO):   # piccone di ferro battuto: due punte curve, collare d'ottone, manico fasciato
    M = matrice((4, -20, 38)) if M is None else M; tubo(liscia([(0, 58, 0), (1.4, 26, 0), (-1, -6, 0), (0, -34, 0)], passi=14), (4.8, 4., 3.7, 4.2), LEGNO, M, ell=1.15, rilievo=_legno_vivo, seme='man'); tubo([(0, 57, 0), (1, 40, 0), (1.3, 27, 0)], (5.6, 5.2, 5.2), CUOIO, M, rilievo=rilievo(lambda F, t: np.abs(np.sin(F.Y * .6 + F.A * .5)) ** .5 * 1.2)); tubo([(0, 63, 0), (0, 60, 0), (0, 56, 0)], (4.4, 6.8, 6.2), OTTONE, M)
    sag = 'M-47 -14 C-38 -27 -24 -36 -8 -39 L8 -39 C24 -37 36 -30 46 -20 L49 -12 C37 -20 24 -25 9 -25 L-9 -25 C-22 -25 -34 -21 -47 -14 Z'; F = Foglio(-49, -42, 51, -10, .2, 'pic'); F.sagoma(sag); w = 5.6 * gr(52, 8, np.abs(F.X)) + 1.; F.h = tondo_(F.ds, 5.4) * w + F.rumore(5, ott=3) * .35; F.strato(1, acciaio); F.strato(gr(33, 42, np.abs(F.X)) * .75, metallo('#ffffff', '#ccd4dc', '#5a646e', .18, .6, 1.)); F.solco([liscia([(v * 10, -32), (v * 24, -31), (v * 36, -25)], passi=8) for v in (1, -1)], 1.4, 1.1); F.fine(lambda x, y, h: (x, -y, h), retro=True, trasf=M)
    fregio('M-9 -43 L9 -43 L11 -32 L9 -21 L-9 -21 L-11 -32 Z', [spirale(0, -32, 5.4, 1.5, 90, 1)], ferro, M, z=0, alt=9, bis=3.4, w=1.8, fondo=OTTONE, retro=True, seme='col'); tornito([(-50, .2), (-47, 3.8), (-43, 4.4)], OTTONE, M, 0)
    for x in (-7, 7): [cabochon(x, y, 1.5, '#d8a040', M, z=9, forza=.1, ell=1) for y in (-40, -24)]
    return 1, 1
def anello_del_giuramento():   # due fasce che si stringono la mano attorno a un rubino già incrinato
    M = matrice((58, -18, 0)); R = 30; a = np.linspace(0, 2 * math.pi, 121)
    def fascia(F, t): F.h += np.abs(np.sin(F.A * 1.5)) * .5; F.solco([np.stack([F.x * 0 + q, np.linspace(0, F.Y.max(), len(F.x))], 1) for q in (-6, 6)], 1., .9); o = F.cordone([spirale(0, y, 3.4, 1.3, 90, 1) for y in np.arange(8, F.Y.max(), 14.)] + [spirale(18, y, 3.4, 1.3, 90, 1) for y in np.arange(8, F.Y.max(), 14.)], 1.2, .8); F.strato(gr(.3, .7, o), tinta('#3a1a08', .5))
    tubo(np.stack([np.sin(a) * R, 6 + 0 * a, np.cos(a) * R], 1), 5.6, ORO_TONDO, M, chiuso=True, rilievo=fascia, seme='fa1'); tubo(np.stack([np.sin(a) * (R + .4), 14 + np.cos(a) * 1.6, np.cos(a) * (R + .4)], 1), 4., metallo('#ffffff', '#d4dae2', '#5c6676', .22, .4, 1., met=.7), M, chiuso=True, seme='fa2', rilievo=rilievo(lambda F, t: np.abs(np.sin(F.Y * .5 + F.A)) ** .7 * .9))
    N = matrice((8, -18, 0)); T = [matrice(sposta=(3, 15, 20)), N]
    for v in (1, -1): tubo(liscia([(v * 24, 24, 4), (v * 23, 6, 8), (v * 17, -2, 12), (v * 9, -12, 9), (v * 4, -17, 5)], passi=9), (4.6, 5.4, 4.6, 3.4, 1.4), ORO_TONDO, T); [tubo(liscia([(v * 17, -2 + k * 5, 11), (v * 11, -5 + k * 5, 16), (v * (7 - k * .6), -1 + k * 4.6, 17)], passi=6), (2.6, 2.3, 1.2), ORO_TONDO, T) for k in range(3)]
    q = np.arange(8) * math.pi / 4 + .39; V = [(math.cos(t) * 15, math.sin(t) * 13, 6) for t in q] + [(math.cos(t) * 9, math.sin(t) * 7.6, 13) for t in q] + [(math.cos(t) * 9, math.sin(t) * 8, -3) for t in q]; sfaccetta(V, '#e0142c', .05, luce='#ff1c34', forza=.75, trasf=T, var=.6, seme=5); tubo([(-6, -7, 13.4), (-1, -2, 13.6), (-4, 3, 13.6), (2, 8, 13.2)], (.3, .75, .6, .2), acceso('#ffd8c8', 2.4), T, passo=.2); tubo([(-1, -2, 13.6), (5, -4, 13.4)], (.5, .15), acceso('#ffd8c8', 2.), T, passo=.2); return 1, 1
def sale_dell_espiazione():   # sale bianco in cristalli dentro una conchiglia, con la luce che lava via l'ombra
    M = matrice((26, -16, 0)); a = np.linspace(-1.32, 1.32, 121); R = 46 * (1 + .035 * np.abs(np.cos(a * 11.9))) * (1 - .06 * a ** 2); B = np.vstack([np.stack([np.sin(a) * R, -np.cos(a) * R + 12], 1), [(10, 22), (0, 25), (-10, 22)]]); F = Foglio(-48, -40, 48, 27, .22, 'conc'); F.sagoma([B]); an = np.arctan2(F.X, -(F.Y - 22)); d = np.hypot(F.X, F.Y - 22); F.h = np.abs(np.cos(an * 11.9)) ** .6 * 2.6 * gr(4, 26, d) + tondo_(F.ds, 1.6) * 1.2; n = np.sin(d * .55 + F.rumore(12) * 1.4)
    F.strato(1, lambda s: (misto(misto(np.broadcast_to(lin('#f4dcc8'), s.h.shape + (3,)), lin('#c88a78'), np.clip(n * .5 + .3, 0, 1) * .7), lin('#6a4454'), gr(.1, .7, s.incavo) * .6), 0., .2))
    c = lambda x, y, h: (x, -10 - h * .9 - 6 + np.clip((x / 46) ** 2, 0, 1) * 17 + np.clip(((y + 6) / 36) ** 2, 0, 1) * 15, y + 6); F.fine(lambda x, y, h: (x, c(x, y, 0)[1] + h, c(x, y, h)[2]), trasf=M); F.fine(lambda x, y, h: (x, c(x, y, 0)[1] - 2.4 - h * .6, c(x, y, h)[2]), trasf=M)
    _roccia(23, [matrice(scala=(1.25, .5, .95), sposta=(0, -6, 0)), M], cuoio('#ffffff', '#e8eef4', '#a8b8cc', .5), None, 21, spig=.3); r = np.random.default_rng(12)
    for k in range(46):
        t, q = r.uniform(0, 6.28), math.sqrt(r.uniform(0, 1)); x, z = math.cos(t) * q * 26, math.sin(t) * q * 20; l = r.uniform(4, 9.6) * (1.25 - q * .5); y = -4 + 13 * math.sqrt(max(0, 1 - q * q)) + l * .1; V = [(i * l * .5, j * l * .5, w * l * .5) for i in (-1, 1) for j in (-1, 1) for w in (-1, 1)]; sfaccetta(V, '#f4faff', .08, luce='#cfe8ff', forza=.34, trasf=[matrice((r.uniform(0, 90), r.uniform(0, 90), r.uniform(0, 90))), matrice(sposta=(x, y, z)), M], var=.22, seme=k)
    N = matrice((6, -14, 0)); [soffio([(x, -4), (x + 4, -16), (x - 4, -28), (x + 2, -42)], 5, .55, N, 30, 60 + k) for k, x in enumerate((-13, 3, 17))]; return 1, 1
def mantello_del_viandante_senza_nome():   # mantello grigio col cappuccio vuoto, chiuso da una fibbia senza segno
    M = matrice((4, -16, 0)); GR = stoffa('#c8c4bc', '#6a6c72', '#1e2028', .8, .4, .5); OM = stoffa('#4c4c58', '#1c1c26', '#06060a', .9, .3, .4)
    prof = lambda y: np.interp(y, [-12, -4, 6, 20, 36, 50], [13, 24, 29, 31, 35, 41]); F = foglio_tondo(32, -12, 50, .3, 'manto'); pieghe(F, F.A * 1.0, 9, 9, 4.2, gr(-8, 20, F.Y)); F.h += F.rumore(10, ott=3) * .8; bor = 50 - 5 * np.abs(np.sin(F.A * 4.5 + 1)) - 2.4 * np.abs(F.rumore(5)); F.sag = ((F.Y < bor) & (np.abs(F.A) > .16 + .16 * gr(-6, 46, F.Y))).astype(np.float32); F.strato(1, GR); F.strato(gr(6, .5, bor - F.Y) * .7, OM); P = lambda e: (lambda x, y, h: (np.sin(x / 32) * (prof(y) + h - e), -y, np.cos(x / 32) * (prof(y) + h - e) * .66)); F.fine(P(0), trasf=M); F.strati = []; F.strato(1, OM); F.fine(P(1.4), trasf=M)
    G = foglio_tondo(20, -48, -8, .3, 'capp'); pieghe(G, G.A * 1.1, 6, 7, 2.2, .7); an = np.abs(G.A); t = (G.Y + 48) / 40; ap = np.interp(t, [0, .16, .5, .85, 1], [0, .5, .92, .86, .5]); G.sag = (an > ap).astype(np.float32); rr = np.interp(t, [0, .04, .14, .34, .62, .86, 1], [.2, 5.5, 12, 18.4, 20, 17.4, 14]); G.h += np.exp(-((an - ap - .1) / .09) ** 2) * 2.4; G.strato(1, GR); G.strato(np.exp(-((an - ap - .09) / .07) ** 2) * .5, stoffa('#e8e4d8', '#94928e', '#34343a', .8)); Q = lambda e: (lambda x, y, h: (np.sin(x / 20) * (rr + h - e), -y - (1 - np.cos(x / 20)) * 0, np.cos(x / 20) * (rr + h - e) * 1.05 + gr(.5, 0, t) * 5)); G.fine(Q(0), trasf=M); G.strati = []; G.strato(1, OM); G.fine(Q(1.2), trasf=M)
    _roccia(14.5, [matrice(scala=(.92, 1.15, .7), sposta=(0, 27, 2)), M], tinta('#020204', .95, var=0), None, 3, spig=0.); treccia3(liscia([(-20, -7, 13), (-8, -1, 23), (0, 1, 25), (8, -1, 23), (20, -7, 13)], passi=9), 2., CUOIO, M, 6); tornito([(-2, 5.4), (0, 6.2), (2, 5.2), (2.6, .1)], ARGENTO_VIVO, [matrice((90, 0, 0)), matrice(sposta=(0, -2, 25)), M], 0); return 1, 1

U = [0]
FORME = {k: (globals()[k], U, dict(alone=a)) for k, a in (('trota_di_lumeria', .1), ('carpa_dorata', .1), ('persico_muschiato', .1), ('anguilla_di_nebbia', .3), ('luccio_vetusto', .1), ('pesce_lanterna', .8), ('verme_di_terra', .1), ('grillo_verde', .1), ('rame', .1), ('argento', .15), ('ferro_nero', .1), ('rame_lavorato', .1), ('argento_lavorato', .15), ('ferro_nero_lavorato', .3), ('salvia_del_borgo', .1), ('menta_di_fiume', .1), ('radice_di_giada', .2), ('fior_di_brace', .5), ('muschio_lunare', .7), ('trota_alla_brace', .4), ('carpa_alla_salvia', .1), ('zuppa_del_viandante', .1), ('stufato_della_veglia', .3), ('canna', .1), ('piccone', .1), ('anello_del_giuramento', .35), ('sale_dell_espiazione', .35), ('mantello_del_viandante_senza_nome', .1))}
