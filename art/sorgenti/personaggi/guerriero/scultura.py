"""Rilievi scolpiti da noi: belva della fibbia, muso del bracciale, drago dell'emblema, fregi delle piastre.
Si lavora su una tavoletta quadrata come con la creta: masse tonde, corde a sezione tonda o a spigolo, solchi. Coordinate -1..1, y verso il basso."""
import functools, math
import numpy as np
from disegni import sfoca
def curva2(P, n=60):
    """Curva morbida (Catmull-Rom) per i punti dati."""
    P = np.asarray(P, float)
    if len(P) == 2: t = np.linspace(0, 1, n)[:, None]; return P[0] * (1 - t) + P[1] * t
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); s = np.linspace(0, len(P) - 1 - 1e-6, n); i = s.astype(int); t = (s - i)[:, None]; a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
    return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3)
class Creta:
    def __init__(s, n=512, sx=1.0, sy=1.0):
        """sx, sy: mezza larghezza e mezza altezza della tavoletta (n righe per 2*sy)."""
        s.p = n / (2 * sy); s.H, s.W = n, int(round(2 * sx * s.p)); s.sx, s.sy = sx, sy; s.h = np.zeros((s.H, s.W)); s.m = np.zeros((s.H, s.W)); s.x = (np.arange(s.W) + .5) / s.p - sx; s.y = (np.arange(s.H) + .5) / s.p - sy
    def _zona(s, x0, x1, y0, y1):
        a, b = np.searchsorted(s.x, [x0, x1]); c, d = np.searchsorted(s.y, [y0, y1]); return np.s_[max(c, 0):max(d, 0), max(a, 0):max(b, 0)]
    def _unisci(s, z, q, dentro, k):
        h = s.h[z]; s.h[z] = np.where(dentro, _smax(h, q, k), h); s.m[z] = np.maximum(s.m[z], dentro)
    def massa(s, x, y, rx, ry, alt, rot=0.0, base=0.0, k=.03, forma=2.0, spec=True):
        """Cupola ellittica alta 'alt' sopra 'base'."""
        for g in ((1, -1) if spec and abs(x) > 1e-6 else (1,)):
            r = max(rx, ry) * 1.05; z = s._zona(g * x - r, g * x + r, y - r, y + r); X, Y = np.meshgrid(s.x[z[1]] - g * x, s.y[z[0]] - y); c, q = math.cos(rot * g), math.sin(rot * g); u, v = (X * c + Y * q) / rx, (-X * q + Y * c) / ry; d = (np.abs(u) ** forma + np.abs(v) ** forma) ** (1 / forma); s._unisci(z, base + alt * np.sqrt(np.clip(1 - d * d, 0, 1)), d < 1, k)
        return s
    def _dist(s, C, R, g):
        C = C * [g, 1]; r = R.max(); z = s._zona(C[:, 0].min() - r, C[:, 0].max() + r, C[:, 1].min() - r, C[:, 1].max() + r); X, Y = np.meshgrid(s.x[z[1]], s.y[z[0]]); best = np.full(X.shape, 9.0); dove = np.zeros(X.shape); dd = np.full(X.shape, 9.0)
        for i in range(len(C) - 1):
            a, b = C[i], C[i + 1]; e = b - a; t = np.clip(((X - a[0]) * e[0] + (Y - a[1]) * e[1]) / (e @ e + 1e-12), 0, 1); d = np.hypot(X - a[0] - t * e[0], Y - a[1] - t * e[1]) / np.maximum(R[i] + (R[i + 1] - R[i]) * t, 1e-4); k = d < best; best = np.where(k, d, best); dove = np.where(k, (i + t) / (len(C) - 1), dove)
        return z, best, dove
    def corda(s, P, r0, r1=None, alt=.1, a1=None, base=0.0, spig=0.0, k=.02, n=40, rm=None, spec=True, liscia=True):
        """Corda lungo P: raggio da r0 a r1 (rm nel mezzo), altezza da alt ad a1. spig 0 tondo, 1 a spigolo."""
        P = np.asarray(P, float); C = curva2(P, n) if liscia else P; t = np.linspace(0, 1, len(C)); r1 = r0 if r1 is None else r1; a1 = alt if a1 is None else a1; R = np.interp(t, [0, .5, 1], [r0, rm if rm is not None else (r0 + r1) / 2, r1])
        for g in ((1, -1) if spec else (1,)):
            z, d, w = s._dist(C, R, g); q = base + (alt + (a1 - alt) * w) * ((1 - spig) * np.sqrt(np.clip(1 - d * d, 0, 1)) + spig * np.clip(1 - d, 0, 1)); s._unisci(z, q, d < 1, k)
        return s
    def solco(s, P, r0, r1=None, prof=.05, n=40, spec=True, rm=None):
        C = curva2(P, n); t = np.linspace(0, 1, len(C)); r1 = r0 if r1 is None else r1; R = np.interp(t, [0, .5, 1], [r0, rm if rm is not None else (r0 + r1) / 2, r1])
        for g in ((1, -1) if spec else (1,)): z, d, w = s._dist(C, R, g); s.h[z] -= prof * np.clip(1 - d * d, 0, 1) ** 2 * (d < 1)
        return s
    def buca(s, P, prof, bordo=.03, spec=False):
        """Scava dentro un contorno chiuso."""
        from PIL import Image, ImageDraw
        P = curva2(np.vstack([P, P[:1]]), 160)
        for g in ((1, -1) if spec else (1,)):
            im = Image.new('L', (s.W, s.H)); ImageDraw.Draw(im).polygon([((x * g + s.sx) * s.p, (y + s.sy) * s.p) for x, y in P], fill=255); q = sfoca(np.asarray(im) / 255., bordo * s.p); s.h = s.h * (1 - np.clip(q * 1.6 - .3, 0, 1)) + np.minimum(s.h, prof) * np.clip(q * 1.6 - .3, 0, 1)
        return s
def _smax(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return a * (1 - h) + b * h + k * h * (1 - h)
def ombra(h, p, luce=(-.45, -.65, .62), col=(.62, .5, .33)):
    """Anteprima: rilievo illuminato, con le cavità scure."""
    gy, gx = np.gradient(h * p); n = np.stack([-gx, -gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); l = np.array(luce) / np.linalg.norm(luce); d = np.clip(n @ l, 0, 1); hv = l + [0, 0, 1]; hv /= np.linalg.norm(hv); sp = np.clip(n @ hv, 0, 1) ** 22; cav = np.clip(1 + (h - sfoca(h, .03 * p)) * 9, .35, 1.25); return np.clip(np.array(col) * ((.22 + .85 * d) * cav)[..., None] + sp[..., None] * .45, 0, 1)

@functools.lru_cache(None)
def belva(n=640):
    """Testa di belva della fibbia: criniera a fiamme, corna corte, occhi incassati, muso arricciato, fauci aperte con le zanne."""
    c = Creta(n, 1.0, 1.06)
    # criniera: tre giri di fiamme che escono dal volto, le più lontane sotto
    for a, L, r, h in ((-158, .92, .11, .16), (-140, .98, .12, .17), (-20, .88, .11, .15), (0, .96, .12, .15), (20, .94, .12, .15), (40, .92, .11, .15), (58, .90, .10, .14)):
        t = math.radians(a) if a > -100 else math.radians(a + 90); d = np.array([math.cos(t), math.sin(t)]); q = np.array([-d[1], d[0]]); o = np.array([0, .02]); c.corda([o + d * .42, o + d * (L * .75) + q * .07, o + d * L - q * .04 + [0, -.05]], r * 1.45, .010, h, .06, spig=.55)
    for a, L, r, h in ((-32, .80, .10, .21), (-10, .80, .10, .22), (12, .82, .10, .22), (32, .82, .095, .21), (50, .82, .09, .20), (66, .80, .08, .18)):
        t = math.radians(a); d = np.array([math.cos(t), math.sin(t)]); q = np.array([-d[1], d[0]]); c.corda([d * .40, d * (L * .72) - q * .05, d * L + q * .05], r * 1.5, .010, h, .08, spig=.5); c.solco([d * .55, d * (L * .74) - q * .045, d * (L * .92) + q * .02], .016, .005, .04)
    # corna e cresta
    c.corda([(.40, -.52), (.56, -.72), (.60, -.90), (.54, -1.02)], .125, .010, .30, .10, spig=.45); c.solco([(.47, -.60), (.56, -.76), (.575, -.92)], .022, .008, .05)
    c.corda([(.62, -.42), (.80, -.56), (.93, -.80)], .10, .008, .24, .08, spig=.5); c.solco([(.68, -.46), (.80, -.58), (.89, -.73)], .020, .006, .05)
    for x, y, L, r in ((0, -.62, .36, .085), (.15, -.62, .28, .07), (.28, -.57, .24, .06)): c.corda([(x, y + .14), (x * 1.15, y - L * .5), (x * 1.25, y - L)], r, .008, .30, .10, spig=.55)
    # cranio, fronte, zigomi, muso
    c.massa(0, -.18, .56, .56, .40, k=.06); c.massa(0, -.42, .34, .24, .47, k=.06); c.massa(.36, .06, .22, .20, .47, rot=.4, k=.05); c.massa(0, .08, .24, .26, .62, k=.06); c.massa(.15, .17, .16, .13, .66, rot=.25, k=.04)
    # fronte rugosa: pieghe che scendono verso il naso
    for x0, y0, x1, y1, x2, y2, r in ((.05, -.60, .07, -.38, .045, -.16, .035), (.15, -.58, .18, -.40, .10, -.20, .040), (.27, -.53, .30, -.40, .20, -.27, .036)): c.corda([(x0, y0), (x1, y1), (x2, y2)], r * .5, r * .5, .035, .05, base=.47, rm=r, k=.02)
    c.corda([(0, -.55), (0, -.30), (0, -.02)], .030, .055, .06, .10, base=.52, k=.03)
    # arcate sopracciliari a fiamma: scendono al centro, si alzano fuori
    c.corda([(.055, -.09), (.18, -.215), (.36, -.29), (.56, -.40)], .062, .012, .14, .06, base=.47, rm=.080, spig=.35, k=.02); c.corda([(.10, -.20), (.25, -.31), (.42, -.40), (.52, -.52)], .030, .008, .08, .05, base=.46, rm=.040, spig=.4)
    # orbite e occhi
    c.buca([(.115, -.075), (.21, -.165), (.355, -.205), (.375, -.13), (.27, -.055), (.16, -.030)], .33, .018, True); c.massa(.262, -.112, .072, .055, .17, base=.31, k=.01); c.solco([(.258, -.112), (.260, -.111)], .022, .022, .10); c.corda([(.105, -.095), (.20, -.158), (.37, -.205)], .026, .014, .12, .08, base=.45, rm=.030, spig=.3, k=.01)
    c.corda([(.12, -.050), (.23, -.035), (.36, -.105)], .016, .010, .09, .06, base=.44, rm=.024); c.corda([(.16, .02), (.27, .02), (.40, -.05)], .012, .008, .06, .04, base=.46, rm=.022)
    # canna del naso con le grinze, narici
    for y, l in ((-.055, .10), (.0, .125), (.055, .14)): c.corda([(.015, y + .012), (l * .6, y - .018), (l * 1.15, y + .035)], .012, .008, .05, .02, base=.62, rm=.022)
    c.massa(0, .155, .115, .062, .82, k=.03); c.massa(.085, .165, .062, .050, .80, rot=.5, k=.02); c.buca([(.045, .165), (.085, .145), (.118, .175), (.080, .200)], .56, .010, True); c.solco([(0, .19), (0, .29)], .012, .014, .10, spec=False)
    # labbro superiore arricciato, baffi
    c.corda([(.02, .27), (.14, .285), (.27, .245), (.40, .30), (.47, .42)], .040, .030, .13, .08, base=.58, rm=.052, k=.02); c.corda([(.20, .20), (.33, .175), (.46, .22), (.56, .16)], .030, .008, .08, .04, base=.50, rm=.038, spig=.3)
    for i in range(3): c.solco([(.10 + i * .055, .20 + i * .006), (.12 + i * .055, .235)], .010, .006, .04)
    # fauci: scavo profondo, lingua, denti
    c.buca([(0, .315), (.16, .325), (.29, .305), (.385, .36), (.36, .52), (.24, .63), (.10, .665), (-.10, .665), (-.24, .63), (-.36, .52), (-.385, .36), (-.29, .305), (-.16, .325)], .06, .018)
    c.massa(0, .56, .17, .11, .20, k=.02); c.solco([(0, .47), (0, .64)], .012, .010, .05, spec=False)
    c.corda([(.225, .295), (.235, .40), (.205, .515)], .050, .006, .56, .30, spig=.35, k=.005); c.corda([(.195, .665), (.200, .57), (.175, .475)], .044, .006, .50, .26, spig=.35, k=.005)
    for x, L in ((.035, .065), (.095, .075), (.150, .070)): c.corda([(x, .305), (x, .305 + L)], .028, .012, .50, .38, k=.005)
    for x, L in ((.035, .050), (.095, .055), (.300, .05)): c.corda([(x, .650 - x * .12), (x, .650 - x * .12 - L)], .024, .010, .42, .32, k=.005)
    # labbro e mandibola di sotto, barba a ciuffi
    c.corda([(.47, .42), (.42, .56), (.28, .685), (.12, .72), (0, .725)], .034, .055, .30, .46, base=.10, rm=.052, k=.02); c.corda([(.56, .34), (.53, .54), (.38, .72), (.20, .80)], .050, .030, .30, .28, rm=.060, spig=.3)
    for x0, x1, L, r in ((0, 0, .30, .085), (.11, .14, .26, .07), (.23, .28, .22, .06), (.36, .43, .18, .055)): y = .77 - x0 * .22; c.corda([(x0, y - .03), ((x0 + x1) / 2 + .01, y + L * .5), (x1, min(y + L, 1.04))], r, .006, .40, .10, spig=.5); c.solco([(x0, y), ((x0 + x1) / 2 + .005, y + L * .6)], .012, .006, .05)
    # guance: ciocche che partono dallo zigomo
    for x0, y0, x1, y1, x2, y2 in ((.42, .00, .60, -.02, .74, -.16), (.46, .12, .64, .13, .80, .02), (.48, .25, .66, .30, .80, .22), (.50, .40, .64, .50, .76, .46)): c.corda([(x0, y0), (x1, y1), (x2, y2)], .060, .008, .34, .16, spig=.45, rm=.055); c.solco([(x0 + .03, y0), (x1, y1 - .005), (x2 - .04, y2 + .03)], .012, .005, .045)
    h = sfoca(c.h, .0045 * c.p); return dict(h=h, m=sfoca(c.m, .006 * c.p), p=c.p)
@functools.lru_cache(None)
def muso(n=900):
    """Piastra del bracciale: ventaglio in cima, muso allungato di belva, zanne che abbracciano la costola, polsino a punta."""
    c = Creta(n, .46, 1.0)
    c.massa(0, -.50, .44, .46, .20, k=.03, forma=2.6); c.massa(0, .30, .34, .75, .15, k=.03, forma=3.0); c.massa(0, .80, .44, .22, .20, k=.03, forma=3.0)
    # ventaglio: nervature fino all'orlo
    for a, L, r in ((0, .50, .050), (17, .50, .045), (34, .49, .042), (52, .46, .040), (72, .42, .036)):
        t = math.radians(a); d = np.array([math.sin(t), -math.cos(t)]); o = np.array([0, -.42]); c.corda([o + d * .16, o + d * L * .7, o + d * L], r, .010, .13, .05, base=.16, spig=.45)
    c.corda([(0, -.97), (.17, -.93), (.33, -.80), (.42, -.60), (.41, -.38), (.30, -.22)], .022, .018, .10, base=.17, rm=.026)
    # cranio e occhi
    c.massa(0, -.42, .23, .26, .46, k=.05); c.corda([(0, -.72), (0, -.50), (0, -.24)], .035, .050, .10, base=.42, spig=.35, k=.02)
    c.corda([(.035, -.36), (.12, -.46), (.24, -.53), (.34, -.64)], .040, .008, .14, .07, base=.42, rm=.052, spig=.4); c.corda([(.07, -.50), (.14, -.60), (.18, -.74)], .030, .007, .12, .05, base=.40, spig=.4)
    c.buca([(.055, -.355), (.12, -.425), (.215, -.450), (.205, -.375), (.115, -.325)], .28, .012, True); c.massa(.140, -.378, .042, .036, .15, base=.27, k=.008); c.solco([(.137, -.378), (.139, -.377)], .013, .013, .08)
    c.corda([(.07, -.325), (.14, -.310), (.24, -.375)], .014, .008, .08, .05, base=.40, rm=.020)
    # corna laterali e guance
    c.corda([(.20, -.38), (.33, -.40), (.42, -.52)], .050, .008, .26, .12, spig=.5); c.corda([(.18, -.24), (.31, -.24), (.41, -.34)], .048, .008, .26, .12, spig=.5); c.corda([(.15, -.12), (.27, -.08), (.38, -.17)], .042, .008, .26, .12, spig=.5)
    # canna, grinze, narici
    c.massa(0, -.14, .125, .25, .52, k=.05)
    for y in (-.24, -.175, -.11): c.corda([(.01, y + .01), (.055, y - .016), (.115, y + .022)], .009, .006, .05, .02, base=.50, rm=.016)
    c.massa(0, .045, .105, .060, .62, k=.025); c.massa(.068, .055, .046, .042, .60, rot=.5, k=.015); c.buca([(.040, .055), (.070, .040), (.094, .064), (.064, .082)], .40, .008, True)
    # labbra e zanne lunghe che scendono ai lati della costola
    c.corda([(.01, .125), (.08, .135), (.155, .085), (.215, .02)], .030, .012, .14, .08, base=.42, rm=.036); c.corda([(.10, .12), (.125, .28), (.075, .43)], .038, .006, .50, .24, spig=.4, k=.01); c.corda([(.19, .04), (.26, .24), (.22, .46), (.13, .60)], .042, .007, .34, .20, spig=.45, rm=.038)
    # costola centrale con scanalature, filetti
    c.corda([(0, .14), (0, .45), (0, .80)], .060, .045, .30, .32, spig=.6, k=.02); c.solco([(.075, .48), (.080, .60), (.085, .72)], .010, .010, .05); c.corda([(.27, .30), (.29, .48), (.30, .64)], .016, .016, .07, base=.14)
    # polsino a punta con volute e chiodi
    c.corda([(0, .66), (.13, .70), (.28, .66), (.43, .60)], .026, .018, .12, base=.20, rm=.032); c.corda([(0, .985), (.16, .955), (.32, .93), (.44, .86)], .026, .020, .12, base=.20)
    for a0, r0, x, y, v in ((.6, .072, .19, .82, 1), (3.6, .045, .33, .79, -1)): t = np.linspace(0, 1, 26); q = r0 * (1 - .78 * t); c.corda(np.stack([x + np.cos(a0 + v * t * 8.2) * q, y + np.sin(a0 + v * t * 8.2) * q], 1), .017, .010, .10, base=.22, liscia=False)
    for x, y in ((0, .82), (.40, .74)): c.massa(x, y, .032, .032, .16, base=.20, k=.006)
    h = sfoca(c.h, .003 * c.p); return dict(h=h, m=sfoca(c.m, .004 * c.p), p=c.p)
@functools.lru_cache(None)
def drago(n=720):
    """Emblema della schiena: drago arrotolato attorno a una perla, cresta di spine, scaglie, zampe e nuvole. Medaglione traforato."""
    c = Creta(n, 1.0, 1.08); K = dict(spec=False)
    # anello di fiamme e nuvole
    for i in range(14):
        a = i * 2 * math.pi / 14 + .2; d = np.array([math.cos(a), math.sin(a)]); q = np.array([-d[1], d[0]]); c.corda([d * .74, d * .88 + q * .06, d * (1.0 if i % 2 else .92) - q * .06], .085, .008, .16, .06, spig=.5, **K)
    for i in range(9):
        a = i * 2 * math.pi / 9 + .55; x, y = math.cos(a) * .80, math.sin(a) * .80; t = np.linspace(0, 1, 26); q = .105 * (1 - .8 * t); v = 1 if i % 2 else -1; c.corda(np.stack([x + np.cos(a + v * t * 8.5) * q, y + np.sin(a + v * t * 8.5) * q], 1), .034, .018, .16, liscia=False, base=.08, **K)
    a = np.linspace(0, 2 * math.pi, 90); c.corda(np.stack([np.cos(a), np.sin(a)], 1) * .80, .050, .050, .13, spig=.3, liscia=False, **K)      # il cerchio che tiene insieme il traforo; la perla fra le fiamme, in basso
    c.massa(-.12, .66, .20, .20, .20, spec=False); c.massa(-.12, .66, .125, .125, .34, k=.01, spec=False)
    for u_ in (-2.6, -1.9, -1.2, -.4, .5, 1.3): e = np.array([math.cos(u_), math.sin(u_)]); q = np.array([-e[1], e[0]]); c.corda([np.array([-.12, .66]) + e * .14, np.array([-.12, .66]) + e * .23 + q * .03, np.array([-.12, .66]) + e * .33 - q * .02], .055, .006, .24, .08, spig=.5, n=14, **K)
    # corpo a spirale: dalla coda, fuori, alla testa, dentro
    P = curva2([(.30, .98), (.78, .80), (.92, .35), (.55, .05), (.0, .22), (-.52, .44), (-.90, .10), (-.80, -.45), (-.35, -.80), (.18, -.78), (.44, -.45), (.24, -.16)], 900); L_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; P = np.stack([np.interp(np.linspace(0, L_[-1], 150), L_, P[:, k]) for k in (0, 1)], 1); t = np.linspace(0, 1, 150)
    r = np.interp(t, [0, .25, .6, .9, 1], [.025, .105, .155, .150, .150]); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); N = np.stack([T[:, 1], -T[:, 0]], 1); N = N * (1 if N[100] @ P[100] > 0 else -1)
    # cresta di spine sul lato esterno
    for i in range(8, 146, 6): L = r[i] * 1.15; b = P[i] + N[i] * r[i] * .7; c.corda([b, b + N[i] * L * .7 - T[i] * L * .25, b + N[i] * L * 1.1 - T[i] * L * .75], r[i] * .42, .005, .30, .12, spig=.5, n=12, **K)
    z = np.s_[:, :]; X, Y = np.meshgrid(c.x, c.y); best = np.full(X.shape, 9.); dove = np.zeros(X.shape); lato = np.zeros(X.shape)
    for i in range(149):
        a_, e = P[i], P[i + 1] - P[i]; u = np.clip(((X - a_[0]) * e[0] + (Y - a_[1]) * e[1]) / (e @ e), 0, 1); dx, dy = X - a_[0] - u * e[0], Y - a_[1] - u * e[1]; d = np.hypot(dx, dy) / r[i]; k = d < best; best = np.where(k, d, best); dove = np.where(k, i + u, dove); lato = np.where(k, (dx * N[i, 0] + dy * N[i, 1]) / r[i], lato)
    S_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; s = np.interp(dove, np.arange(150), S_); al = np.sqrt(np.clip(1 - best ** 2, 0, 1)); fila_ = np.floor((lato + 1) * 2.6); q = ((s / .062 + .5 * (fila_ % 2)) % 1); w = ((lato + 1) * 2.6) % 1; sc = np.sqrt(np.clip(1 - ((w - .5) / .62) ** 2 - ((q - .35) / .75) ** 2, 0, 1)); ventre = lato < -.52; gr = .5 + .5 * np.cos(s * 2 * math.pi / .040); h = .20 + .26 * al + np.where(ventre, .030 * gr, .095 * sc) * al; c._unisci(z, h, best < 1, .02)
    # zampe con artigli
    for i, v in ((34, 1), (58, -1), (86, -1), (112, 1)):
        b, d, t_ = P[i], N[i] * v, T[i]; g = b + d * .17 + t_ * .10; f = g + d * .12 - t_ * .06; c.corda([b, g, f], .075, .048, .40, .36, **K)
        for u_ in (-.6, 0, .6): e = d * math.cos(u_) + t_ * math.sin(u_); c.corda([f, f + e * .085, f + e * .15 + t_ * .04], .032, .005, .38, .16, spig=.4, n=12, **K)
    # criniera a fiamme dietro la testa e nuvole che riempiono il traforo
    for u_, L in ((-2.7, .40), (-2.2, .46), (-1.7, .44), (-1.2, .42), (-.6, .44), (0, .42), (.5, .38)): e = np.array([math.cos(u_), math.sin(u_)]); q = np.array([-e[1], e[0]]); o = np.array([.10, -.22]); c.corda([o + e * .12, o + e * L * .65 + q * .05, o + e * L - q * .05], .080, .007, .40, .14, spig=.5, n=16, **K)
    for x, y, r0, a0, v in ((-.62, -.05, .13, .4, 1), (-.28, .02, .10, 2.6, -1), (.62, -.42, .10, 1.0, 1), (.30, .52, .12, 2.0, -1), (.60, .62, .08, .2, 1), (-.52, .74, .12, 5.0, -1), (-.55, -.55, .09, 3.0, 1)): t_ = np.linspace(0, 1, 26); q = r0 * (1 - .8 * t_); c.corda(np.stack([x + np.cos(a0 + v * t_ * 8.5) * q, y + np.sin(a0 + v * t_ * 8.5) * q], 1), .036, .018, .17, liscia=False, base=.06, **K)
    # testa al centro, di tre quarti: esce dalla spirale e guarda fuori
    o_, g_ = np.array([.0, -.20]), 1.36; co = c.corda; ma = c.massa; so = c.solco; bu_ = c.buca
    ma(.03 * g_ + o_[0], .02 * g_ + o_[1], .24 * g_, .21 * g_, .48, rot=-.3, k=.04, spec=False); ma(-.13 * g_ + o_[0], .09 * g_ + o_[1], .15 * g_, .105 * g_, .54, rot=.35, k=.04, spec=False); ma(-.235 * g_ + o_[0], .115 * g_ + o_[1], .062 * g_, .052 * g_, .60, k=.02, spec=False)
    co(o_ + g_ * np.array([(-.10, -.02), (.02, -.09), (.15, -.12), (.27, -.22)]), .040, .008, .16, .08, base=.49, spig=.4, **K); ma(.005 * g_ + o_[0], -.015 * g_ + o_[1], .038 * g_, .030 * g_, .16, base=.50, k=.006, spec=False); so(o_ + g_ * np.array([(.0, -.015), (.002, -.014)]), .012, .012, .10, spec=False)
    co(o_ + g_ * np.array([(.10, -.10), (.24, -.24), (.22, -.40), (.10, -.46)]), .050, .008, .46, .20, spig=.3, **K); co(o_ + g_ * np.array([(.17, -.04), (.34, -.12), (.40, -.27)]), .044, .007, .44, .18, spig=.3, **K)
    bu_(o_ + g_ * np.array([(-.24, .165), (-.12, .175), (.02, .150), (.03, .185), (-.08, .235), (-.20, .225)]), .18, .008); co(o_ + g_ * np.array([(-.25, .165), (-.12, .165), (.04, .12)]), .022, .020, .10, base=.50, **K); co(o_ + g_ * np.array([(-.20, .255), (-.08, .27), (.06, .205)]), .040, .040, .42, **K)
    for x in (-.215, -.15, -.09): co(o_ + g_ * np.array([(x, .165), (x + .004, .215)]), .016, .004, .50, .30, n=8, **K)
    for P2 in ([(-.24, .10), (-.38, .02), (-.36, -.16), (-.24, -.22)], [(-.22, .15), (-.36, .20), (-.40, .34), (-.28, .40)], [(.14, .13), (.26, .20), (.28, .33)], [(.18, .05), (.31, .06), (.38, .15)]): co(o_ + g_ * np.array(P2), .024, .005, .44, .26, rm=.018, **K)
    h = sfoca(c.h, .0035 * c.p); return dict(h=h, m=sfoca(c.m, .005 * c.p), p=c.p)
if __name__ == '__main__':
    import sys; from PIL import Image
    d = globals()[sys.argv[1]](); a = ombra(d['h'], d['p']); a = a * np.clip(d['m'] * 3 - 1, 0, 1)[..., None] + .25 * (1 - np.clip(d['m'] * 3 - 1, 0, 1))[..., None]; Image.fromarray((a * 255).astype(np.uint8)).save(sys.argv[2])
