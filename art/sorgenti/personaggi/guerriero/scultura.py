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
    # criniera: poche foglie larghe per lato, le lontane sotto; ognuna ha la sua costa incisa
    for a, L, r, h in ((-46, .86, .150, .24), (-22, .99, .150, .26), (4, 1.0, .155, .26), (30, .98, .145, .26), (56, .94, .120, .24)):
        t = math.radians(a); d = np.array([math.cos(t), math.sin(t)]); q = np.array([-d[1], d[0]]); c.corda([d * .40, d * (L * .70) + q * .06, d * L - q * .05 + [0, -.05]], r, .010, h, .07, rm=r * .95, spig=.45); c.solco([d * .55, d * (L * .74) + q * .05, d * (L * .94) - q * .02 + [0, -.03]], .020, .006, .05)
    for a, L, r, h in ((-34, .74, .125, .34), (-8, .78, .130, .35), (18, .80, .130, .35), (44, .78, .115, .33)):
        t = math.radians(a); d = np.array([math.cos(t), math.sin(t)]); q = np.array([-d[1], d[0]]); c.corda([d * .38, d * (L * .72) - q * .05, d * L + q * .05], r, .010, h, .09, rm=r * .95, spig=.45); c.solco([d * .52, d * (L * .74) - q * .045, d * (L * .92) + q * .02], .018, .005, .05)
    # criniera a punte: due lame grandi come orecchie, due piccole accanto, una cresta in mezzo. Niente corna
    for p, r_, h_ in (([(.34, -.46), (.56, -.66), (.80, -1.0)], .150, .34), ([(.20, -.52), (.30, -.74), (.38, -.95)], .105, .30), ([(.50, -.30), (.74, -.44), (.99, -.62)], .125, .30)): c.corda(p, r_, .008, h_, .12, rm=r_ * .85, spig=.5); q_ = np.array(p) + [.012, .02]; c.solco([q_[0], q_[1], q_[2] * .95], .022, .006, .06)
    c.corda([(0, -.42), (0, -.74), (0, -1.04)], .125, .008, .40, .12, rm=.095, spig=.6)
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
    c.buca([(0, .315), (.16, .325), (.29, .305), (.385, .36), (.36, .52), (.24, .63), (.10, .665), (-.10, .665), (-.24, .63), (-.36, .52), (-.385, .36), (-.29, .305), (-.16, .325)], .06, .018); Xf, Yf = np.meshgrid(c.x, c.y); c.m = np.maximum(c.m, (Xf / .42) ** 2 + ((Yf - .48) / .24) ** 2 < 1)
    c.massa(0, .56, .17, .11, .20, k=.02); c.solco([(0, .47), (0, .64)], .012, .010, .05, spec=False)
    c.corda([(.165, .290), (.185, .44), (.150, .600)], .070, .006, .62, .36, spig=.30, k=.005); c.corda([(.265, .680), (.285, .575), (.315, .440)], .056, .006, .54, .30, spig=.30, k=.005)
    c.corda([(0, .305), (.09, .315), (.17, .300)], .022, .014, .40, base=.02, k=.01); c.corda([(0, .650), (.10, .640), (.19, .610)], .022, .014, .34, base=.02, k=.01)      # gengive lisce: nessuna fila di denti
    # labbro e mandibola di sotto, barba a ciuffi
    c.corda([(.47, .42), (.42, .56), (.28, .685), (.12, .72), (0, .725)], .034, .055, .30, .46, base=.10, rm=.052, k=.02); c.corda([(.56, .34), (.53, .54), (.38, .72), (.20, .80)], .050, .030, .30, .28, rm=.060, spig=.3)
    for x0, x1, L, r in ((0, 0, .32, .160), (.17, .19, .25, .110), (.34, .42, .17, .085)): y = .77 - x0 * .25; c.corda([(x0, y - .04), ((x0 + x1) / 2 + .01, y + L * .5), (x1, min(y + L, 1.04))], r, .006, .40, .10, rm=r * .85, spig=.45); c.solco([(x0, y), ((x0 + x1) / 2 + .005, y + L * .7)], .014, .006, .05)
    # guance: ciocche che partono dallo zigomo
    for x0, y0, x1, y1, x2, y2 in ((.42, .00, .60, -.02, .74, -.16), (.46, .12, .64, .13, .80, .02), (.48, .25, .66, .30, .80, .22), (.50, .40, .64, .50, .76, .46)): c.corda([(x0, y0), (x1, y1), (x2, y2)], .060, .008, .34, .16, spig=.45, rm=.055); c.solco([(x0 + .03, y0), (x1, y1 - .005), (x2 - .04, y2 + .03)], .012, .005, .045)
    # muso largo da leone: le fattezze si allargano di un quinto al centro, la criniera resta dov'è
    X = np.broadcast_to(c.x, c.h.shape); Y = np.broadcast_to(c.y[:, None], c.h.shape); a = np.abs(X); w = np.interp(Y, [-.30, .05, .38, .72, 1.0], [0, 1, .30, -.55, -.9]); g_ = X * (1 - .20 * w * np.clip((.86 - a) / .40, 0, 1)); q = np.clip((g_ + c.sx) * c.p - .5, 0, c.W - 1.001); k = q.astype(int); fr = q - k; R_ = np.arange(c.H)[:, None]; al = lambda M: M[R_, k] * (1 - fr) + M[R_, k + 1] * fr
    c.h, c.m = al(c.h), al(c.m); h = sfoca(c.h, .0045 * c.p); return dict(h=h, m=sfoca(c.m, .006 * c.p), p=c.p)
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
    c.massa(-.12, .50, .13, .13, .30, k=.01, spec=False)
    for u_ in (-2.6, -1.9, -1.2, -.4, .5, 1.3): e = np.array([math.cos(u_), math.sin(u_)]); q = np.array([-e[1], e[0]]); c.corda([np.array([-.12, .50]) + e * .14, np.array([-.12, .50]) + e * .23 + q * .03, np.array([-.12, .50]) + e * .33 - q * .02], .055, .006, .24, .08, spig=.5, n=14, **K)
    # corpo a spirale: dalla coda, fuori, alla testa, dentro
    P = curva2([(.30, -.98)] + [(math.cos(a) * q, math.sin(a) * q) for a, q in zip(np.linspace(-.85, 4.35, 12), np.linspace(.84, .72, 12))] + [(.08, -.62), (.42, -.42), (.46, -.08), (.22, .04)], 900); L_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; P = np.stack([np.interp(np.linspace(0, L_[-1], 150), L_, P[:, k]) for k in (0, 1)], 1); t = np.linspace(0, 1, 150)
    r = np.interp(t, [0, .25, .6, .9, 1], [.018, .085, .125, .135, .150]); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); N = np.stack([T[:, 1], -T[:, 0]], 1); N = N * (1 if N[100] @ P[100] > 0 else -1)
    # cresta di spine sul lato esterno
    for i in range(8, 146, 6): L = r[i] * 1.15; b = P[i] + N[i] * r[i] * .7; c.corda([b, b + N[i] * L * .7 - T[i] * L * .25, b + N[i] * L * 1.1 - T[i] * L * .75], r[i] * .42, .005, .30, .12, spig=.5, n=12, **K)
    z = np.s_[:, :]; X, Y = np.meshgrid(c.x, c.y); best = np.full(X.shape, 9.); dove = np.zeros(X.shape); lato = np.zeros(X.shape)
    for i in range(149):
        a_, e = P[i], P[i + 1] - P[i]; u = np.clip(((X - a_[0]) * e[0] + (Y - a_[1]) * e[1]) / (e @ e), 0, 1); dx, dy = X - a_[0] - u * e[0], Y - a_[1] - u * e[1]; d = np.hypot(dx, dy) / r[i]; k = d < best; best = np.where(k, d, best); dove = np.where(k, i + u, dove); lato = np.where(k, (dx * N[i, 0] + dy * N[i, 1]) / r[i], lato)
    S_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; s = np.interp(dove, np.arange(150), S_); al = np.sqrt(np.clip(1 - best ** 2, 0, 1)); fila_ = np.floor((lato + 1) * 2.6); q = ((s / .062 + .5 * (fila_ % 2)) % 1); w = ((lato + 1) * 2.6) % 1; sc = np.sqrt(np.clip(1 - ((w - .5) / .62) ** 2 - ((q - .35) / .75) ** 2, 0, 1)); ventre = lato < -.52; gr = .5 + .5 * np.cos(s * 2 * math.pi / .040); h = .20 + .26 * al + np.where(ventre, .030 * gr, .130 * sc) * al; h = h * np.interp(dove, [0, 116, 138, 149], [1, 1, .74, .60]); c._unisci(z, h, best < 1, .02)
    # zampe con artigli
    for i, v in ((30, 1), (52, -1), (74, 1), (98, -1)):
        b, d, t_ = P[i], N[i] * v, T[i]; g = b + d * .17 + t_ * .10; f = g + d * .12 - t_ * .06; c.corda([b, g, f], .075, .048, .40, .36, **K)
        for u_ in (-.6, 0, .6): e = d * math.cos(u_) + t_ * math.sin(u_); c.corda([f, f + e * .085, f + e * .15 + t_ * .04], .032, .005, .38, .16, spig=.4, n=12, **K)
    # nuvole che riempiono il traforo
    for x, y, r0, a0, v in ((-.44, -.30, .11, .4, 1), (.30, .42, .12, 2.0, -1), (-.42, .32, .09, 3.0, 1), (-.10, -.42, .09, 1.0, 1)): t_ = np.linspace(0, 1, 26); q = r0 * (1 - .8 * t_); c.corda(np.stack([x + np.cos(a0 + v * t_ * 8.5) * q, y + np.sin(a0 + v * t_ * 8.5) * q], 1), .036, .018, .17, liscia=False, base=.06, **K)
    # testa al centro, di profilo: criniera di fiamme, corna ramificate, muso lungo, fauci aperte sulla perla
    o_, g_ = np.array([.02, -.02]), 1.62; bu_ = c.buca
    def co(P2, r0, r1, a0, a1=None, **q): c.corda(o_ + g_ * np.array(P2, float), r0 * g_, r1 * g_, a0, a1, spec=False, **q)
    def ma(x, y, rx, ry, a0, **q): c.massa(o_[0] + g_ * x, o_[1] + g_ * y, rx * g_, ry * g_, a0, spec=False, **q)
    def so(P2, r0, r1, pr): c.solco(o_ + g_ * np.array(P2, float), r0 * g_, r1 * g_, pr, spec=False)
    for u_, L, r_ in ((-1.05, .36, .055), (-.62, .42, .060), (-.20, .44, .062), (.22, .42, .060), (.62, .38, .056), (1.05, .32, .050), (1.45, .26, .042)): e = np.array([math.cos(u_), math.sin(u_)]); q = np.array([-e[1], e[0]]); b = np.array([.07, .02]); co([b + e * .10, b + e * L * .55 + q * .05, b + e * L - q * .06], r_, .005, .52, .30, rm=r_ * .85, spig=.5, k=.01); so([b + e * .16 + q * .01, b + e * L * .55 + q * .05, b + e * L * .88 - q * .03], .010, .004, .07)
    ma(.045, .0, .155, .130, .60, k=.03); ma(.05, .095, .115, .090, .60, rot=.3, k=.03); co([(.02, .015), (-.12, .045), (-.27, .085)], .095, .060, .62, .60, k=.03); ma(-.285, .070, .055, .046, .70, k=.02)
    co([(-.27, .03), (-.33, -.01), (-.31, -.06), (-.26, -.05)], .016, .008, .60, .50, k=.006); bu_(o_ + g_ * np.array([(-.318, .070), (-.298, .055), (-.280, .068), (-.296, .082)]), .12, .006)
    for x in (-.20, -.145, -.09): co([(x, .055), (x + .012, .0), (x + .045, -.030)], .016, .006, .66, .60, k=.006)
    co([(-.10, -.005), (.0, -.085), (.12, -.125), (.25, -.22)], .034, .006, .76, .56, rm=.042, spig=.45, k=.01); co([(-.07, .045), (.02, .055), (.10, .01)], .016, .008, .70, .62, k=.006); ma(-.005, .000, .036, .026, .74, k=.004); so([(-.008, .0), (-.006, .001)], .011, .011, .12)
    for P2 in ([(.06, -.11), (.17, -.24), (.18, -.40), (.07, -.50)], [(.13, -.07), (.29, -.19), (.40, -.36)]): co(P2, .046, .007, .74, .44, rm=.036, spig=.35, k=.008); [so([np.array(P2[1]) * (1 - t) + np.array(P2[0]) * t + [-.04, -.012], np.array(P2[1]) * (1 - t) + np.array(P2[0]) * t + [.04, .012]], .007, .007, .06) for t in (.15, .45, .75)]
    co([(.17, -.28), (.27, -.33), (.30, -.42)], .028, .005, .66, .44, spig=.4, k=.008)
    bu_(o_ + g_ * np.array([(-.29, .135), (-.16, .130), (.0, .105), (.03, .150), (-.05, .215), (-.18, .225)]), .30, .010)
    co([(-.31, .120), (-.20, .130), (-.08, .115), (.04, .075), (.11, .10)], .020, .014, .74, .62, k=.006); co([(.10, .15), (.02, .225), (-.10, .262), (-.215, .235), (-.245, .200)], .046, .020, .60, .60, rm=.036, k=.012)
    for x, y, L in ((-.265, .135, .075), (-.205, .135, .045), (-.150, .130, .040), (-.095, .125, .035)): co([(x, y), (x + .010, y + L)], .015, .003, .70, .56, n=8, k=.004)
    for x, y, L in ((-.215, .225, .060), (-.150, .240, .038), (-.090, .240, .034)): co([(x, y), (x - .004, y - L)], .013, .003, .66, .54, n=8, k=.004)
    for P2 in ([(-.04, .25), (-.06, .33), (-.14, .38)], [(.04, .22), (.05, .32), (-.02, .40)], [(-.13, .26), (-.19, .31), (-.26, .31)]): co(P2, .030, .005, .52, .30, spig=.45, k=.008)
    for P2 in ([(-.27, .06), (-.42, .0), (-.40, -.16), (-.28, -.20)], [(-.24, .12), (-.40, .17), (-.42, .32), (-.31, .37)]): co(P2, .017, .005, .52, .30, rm=.013, k=.006)
    h = sfoca(c.h, .0035 * c.p); return dict(h=h, m=sfoca(c.m, .005 * c.p), p=c.p)
def serpe(c, P, R, alto, scaglia=.075, verso=1, fondo=.12):
    """Corpo coperto di scaglie lungo P (raggi R, altezze alto): dorso tondo, scaglie a embrice, ventre a costole."""
    P = curva2(P, 400); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = 90; P = np.stack([np.interp(np.linspace(0, L[-1], n), L, P[:, k]) for k in (0, 1)], 1); t = np.linspace(0, 1, n); r = np.interp(t, np.linspace(0, 1, len(R)), R); al = np.interp(t, np.linspace(0, 1, len(alto)), alto); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); N = np.stack([T[:, 1], -T[:, 0]], 1) * verso
    X, Y = np.meshgrid(c.x, c.y); best = np.full(X.shape, 9.); dove = np.zeros(X.shape); lato = np.zeros(X.shape)
    for i in range(n - 1): a_, e = P[i], P[i + 1] - P[i]; u = np.clip(((X - a_[0]) * e[0] + (Y - a_[1]) * e[1]) / (e @ e), 0, 1); dx, dy = X - a_[0] - u * e[0], Y - a_[1] - u * e[1]; d = np.hypot(dx, dy) / r[i]; k = d < best; best = np.where(k, d, best); dove = np.where(k, i + u, dove); lato = np.where(k, (dx * N[i, 0] + dy * N[i, 1]) / r[i], lato)
    s = dove / (n - 1) * L[-1]; f = (lato + 1) * 2.4; q = (s / scaglia + .5 * (np.floor(f) % 2)) % 1; w = f % 1; sc = np.sqrt(np.clip(1 - ((w - .5) / .62) ** 2 - ((q - .35) / .75) ** 2, 0, 1)); h = np.interp(dove, np.arange(n), al); z = np.s_[:, :]; c._unisci(z, fondo + h * (.55 * np.sqrt(np.clip(1 - best ** 2, 0, 1)) + .45 * sc * np.sqrt(np.clip(1 - best ** 2, 0, 1))), best < 1, .015); return P, N, r
@functools.lru_cache(None)
def emblema(n=760):
    """Emblema della schiena: testa di drago di fronte che esce dal metallo, due colli coperti di scaglie che si aprono come corna e le girano intorno, fiamme irregolari tutto intorno, fermaglio in basso. Traforato, mai un cerchio regolare."""
    c = Creta(n, 1.16, 1.08); co, ma, so = c.corda, c.massa, c.solco; K = dict(spec=False); rs = np.random.RandomState(11)
    def fiamma(b, g, L, w, h, piega=.22, base=.02):
        """Lingua di fiamma: larga alla radice, si torce e finisce a uncino, con la nervatura incisa."""
        d = np.array([math.cos(g), math.sin(g)]); q = np.array([-d[1], d[0]]); b = np.asarray(b, float); P = [b, b + d * L * .40 + q * piega * L * .55, b + d * L * .78 + q * piega * L * .25, b + d * L - q * piega * L * .55]; co(P, w, .006, h, h * .45, base=base, rm=w * .72, spig=.45, n=22, **K); so([P[0] + d * L * .1, P[1], P[2]], w * .20, .004, h * .22, n=18, **K)
    # fiamme sotto a tutto: angolo (gradi, 0 = destra, in senso orario), raggio di partenza, lunghezza, larghezza, piega
    for g, r0, L, w, pi_ in ((-168, .62, .42, .085, .5), (-150, .66, .30, .070, -.4), (-134, .62, .46, .090, .45), (-112, .62, .30, .070, -.5), (-97, .58, .44, .085, .35), (-80, .58, .40, .080, -.4), (-58, .64, .34, .075, .5), (-40, .66, .42, .085, -.4), (-20, .66, .30, .070, .5), (-4, .64, .40, .085, .45), (18, .64, .30, .070, -.5), (36, .62, .38, .080, .4), (56, .56, .32, .070, -.4), (124, .56, .32, .075, .5), (143, .62, .38, .085, -.4), (163, .64, .32, .070, .4), (178, .60, .28, .065, -.4)):
        t = math.radians(g + rs.uniform(-3, 3)); fiamma((math.cos(t) * r0, math.sin(t) * r0), t + rs.uniform(-.25, .25), L * 1.12, w * 1.1, .28, pi_)
    # nodi di metallo che tengono insieme il traforo
    for x, y, r0, a0, v in ((-.60, -.30, .13, .8, 1), (.64, .02, .13, 2.4, -1), (-.54, .36, .12, 3.6, 1), (.46, .46, .12, 1.0, -1), (.16, -.66, .11, 2.2, 1), (-.22, -.64, .10, .4, -1)): t = np.linspace(0, 1, 30); q = r0 * (1 - .8 * t); co(np.stack([x + np.cos(a0 + v * t * 7.6) * q, y + np.sin(a0 + v * t * 7.6) * q], 1), .052, .026, .24, liscia=False, base=.05, **K)
    # due colli scagliosi: nascono dietro le guance, salgono, girano e scendono al fermaglio. Non sono uguali
    for P, R, v in (([(.30, -.50), (.0, -.64), (-.36, -.62), (-.66, -.36), (-.70, .06), (-.50, .40), (-.14, .62)], [.045, .095, .130, .140, .120, .090, .050], -1), ([(-.16, -.38), (.12, -.52), (.42, -.58), (.70, -.32), (.76, .10), (.50, .34), (.12, .62)], [.050, .095, .125, .135, .115, .085, .045], 1)):
        P_, N_, r_ = serpe(c, P, R, [.30, .40, .42, .36, .34, .30, .26], .070, v, .16)
        for i in range(12, 80, 7): b = P_[i] + N_[i] * r_[i] * .75; g = math.atan2(*N_[i][::-1]); fiamma(b, g + .5 * v, r_[i] * 1.5, r_[i] * .42, .26, .5 * v, .14)
    # grandi lingue di fiamma sopra i colli: rompono il giro e fanno la sagoma frastagliata
    for g, r0, L, w, pi_ in ((-158, .56, .56, .105, .55), (-128, .56, .52, .100, -.45), (-104, .48, .58, .100, .40), (-74, .48, .60, .105, -.40), (-46, .58, .56, .110, .50), (-14, .62, .50, .095, -.5), (22, .60, .50, .100, .5), (50, .48, .46, .090, -.45), (132, .46, .48, .095, .5), (164, .56, .54, .105, -.5)):
        t = math.radians(g); fiamma((math.cos(t) * r0, math.sin(t) * r0), t + .35 * (1 if pi_ > 0 else -1), L, w, .34, pi_, .26)
    # fermaglio in basso: coda a giglio
    co([(0, .52), (0, .74), (0, 1.06)], .11, .012, .40, .16, rm=.090, spig=.5, base=.10); co([(.03, .72), (.16, .80), (.25, .70)], .060, .010, .30, .14, rm=.050, base=.10); co([(.03, .84), (.13, .95), (.22, .92)], .050, .008, .28, .12, base=.08); so([(0, .60), (0, .98)], .014, .006, .07, **K)
    # criniera corta dietro al muso
    for g, L in ((-62, .50), (-36, .52), (-8, .46), (22, .44), (50, .42)):
        for s in (1, -1): t = math.radians(g); fiamma((math.cos(t) * .10 * s, -.02 + math.sin(t) * .10), t if s > 0 else math.pi - t, L * (1 + .1 * s), .085, .30, .35 * s, .28)
    # corna: grosse alla radice, si aprono e si voltano in su
    co([(.09, -.18), (.24, -.38), (.26, -.62), (.40, -.86)], .080, .010, .42, .20, rm=.062, spig=.3, base=.30); co([(.23, -.44), (.38, -.52), (.48, -.68)], .046, .007, .34, .16, spig=.3, base=.28)
    for t in (.18, .30, .42, .54): p = curva2([(.09, -.18), (.24, -.38), (.26, -.62), (.40, -.86)], 50)[int(t * 49)]; so([p + [-.055, .012], p + [.055, -.012]], .010, .010, .06)
    # testa: cranio, arcate a fiamma, occhi incassati, canna lunga che scende, narici, labbro con le zanne, baffi
    ma(0, -.12, .225, .20, .72, k=.04); ma(0, .14, .125, .25, .84, k=.04); ma(.135, .02, .095, .10, .66, k=.04); co([(0, -.32), (0, -.08), (0, .18)], .028, .046, .10, base=.76, spig=.5, k=.02, **K)
    co([(.03, -.02), (.12, -.12), (.23, -.17), (.33, -.30)], .046, .008, .18, .08, base=.68, rm=.056, spig=.4, k=.02); c.buca([(.06, .000), (.12, -.055), (.20, -.075), (.195, -.015), (.12, .030)], .48, .010, True); ma(.135, -.022, .038, .032, .20, base=.46, k=.006)
    for y in (.05, .11, .17): co([(.01, y + .01), (.06, y - .015), (.115, y + .02)], .011, .006, .05, .02, base=.83, rm=.017)
    ma(0, .31, .120, .070, .92, k=.025); ma(.078, .312, .050, .044, .90, k=.015); c.buca([(.045, .315), (.075, .300), (.100, .325), (.070, .342)], .62, .008, True); co([(.01, .395), (.09, .405), (.17, .35), (.21, .24)], .034, .012, .16, .08, base=.62, rm=.038); co([(.105, .39), (.118, .49), (.085, .57)], .032, .005, .66, .30, spig=.4, k=.01)
    co([(.14, .32), (.32, .42), (.42, .26), (.36, .12)], .032, .010, .60, .44, rm=.026)
    h = sfoca(c.h, .0035 * c.p); return dict(h=h, m=sfoca(c.m, .005 * c.p), p=c.p)
if __name__ == '__main__':
    import sys; from PIL import Image
    d = globals()[sys.argv[1]](); a = ombra(d['h'], d['p']); a = a * np.clip(d['m'] * 3 - 1, 0, 1)[..., None] + .25 * (1 - np.clip(d['m'] * 3 - 1, 0, 1))[..., None]; Image.fromarray((a * 255).astype(np.uint8)).save(sys.argv[2])
