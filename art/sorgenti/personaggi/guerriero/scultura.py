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
    """Testa di belva della fibbia: due ciuffi alti come orecchie e una cresta, criniera a lingue sui fianchi, fronte corrugata, muso arricciato, fauci spalancate con quattro zanne e i denti piccoli."""
    c = Creta(n, 1.0, 1.06); rs = np.random.RandomState(3)
    def lingua(P, r, h, base=.06, tagli=2, sp=.55):
        """Ciuffo di criniera: foglia a spigolo con i solchi dei peli che seguono la curva e un'ombra netta sul bordo."""
        c.corda(P, r * .75, .006, h, h * .30, base=base, rm=r, spig=sp, k=.012); C = curva2(P, 30); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); N = np.stack([-T[:, 1], T[:, 0]], 1); t = np.linspace(0, 1, 30)[:, None]
        for i in range(tagli): o = (i + 1) / (tagli + 1) * 2 - 1; Q = C + N * o * r * .95 * (1 - t ** 1.6); c.solco(Q[3:26:4], .016, .004, .040)
    # giro lontano, poi quello vicino, poi le orecchie e la cresta: ogni strato copre la radice dell'altro
    for P, r, h in (([(.50, -.18), (.76, -.18), (.95, -.40)], .100, .20), ([(.50, .08), (.80, .14), (1.0, -.06)], .135, .22), ([(.46, .34), (.66, .46), (.86, .36)], .110, .20), ([(.38, .56), (.50, .70), (.68, .68)], .070, .16)): lingua(P, r, h)
    for P, r, h in (([(.17, -.46), (.24, -.64), (.24, -.80)], .100, .22), ([(.50, -.30), (.70, -.44), (.88, -.72)], .100, .24), ([(.34, -.40), (.56, -.62), (.62, -1.02)], .160, .32)): lingua(P, r, h, .08, 3)
    lingua([(0, -.36), (0, -.62), (0, -.90)], .115, .36, .10, 0, .8)
    for P, r, h in (([(.46, -.10), (.64, -.12), (.80, -.27)], .085, .22), ([(.46, .11), (.66, .13), (.84, .05)], .085, .22), ([(.45, .33), (.60, .41), (.77, .40)], .075, .20)): lingua(P, r, h, .17)
    # cranio largo, zigomi, muso che sporge
    c.massa(0, -.20, .56, .50, .40, k=.05); c.massa(.33, .02, .22, .19, .46, rot=.35, k=.05); c.massa(0, .02, .22, .30, .64, k=.07, forma=2.4); c.massa(.155, .165, .19, .125, .66, rot=.22, k=.05)
    # arcate: due masse a cuneo che scendono verso il naso, con sopra i solchi della fronte
    c.corda([(.040, -.075), (.17, -.185), (.33, -.255), (.52, -.40)], .075, .014, .20, .07, base=.46, rm=.098, spig=.30, k=.03)
    for P, p in (([(.025, -.16), (.04, -.32), (.03, -.48)], .085), ([(.085, -.22), (.12, -.38), (.10, -.55)], .080), ([(.17, -.29), (.23, -.42), (.22, -.58)], .070), ([(.28, -.34), (.35, -.44), (.36, -.56)], .055)): c.solco(P, .020, .006, p, rm=.026)
    # orbite scavate, occhio a mandorla con pupilla, borsa sotto
    c.buca([(.105, -.055), (.20, -.140), (.350, -.185), (.385, -.12), (.28, -.030), (.17, -.010)], .30, .014, True); c.massa(.255, -.092, .088, .050, .20, rot=-.38, base=.28, k=.008); c.solco([(.250, -.090), (.252, -.089)], .024, .024, .12)
    c.corda([(.13, -.018), (.24, -.010), (.38, -.085)], .018, .008, .08, .05, base=.44, rm=.028, spig=.3, k=.012); c.solco([(.17, .045), (.28, .045), (.41, -.03)], .018, .006, .06); c.solco([(.20, .085), (.31, .095), (.44, .03)], .014, .005, .045)
    # dorso del naso con le grinze del ringhio: solchi a V, poi il tartufo largo
    for y, l, p in ((-.085, .09, .06), (-.035, .125, .075), (.018, .15, .075), (.070, .15, .06)): c.solco([(0, y + .020), (l * .55, y - .012), (l * 1.1, y - .050)], .016, .006, p)
    c.massa(0, .150, .135, .070, .84, k=.03, forma=2.4); c.massa(.098, .165, .066, .055, .80, rot=.45, k=.02); c.buca([(.040, .168), (.080, .140), (.128, .165), (.100, .195), (.060, .195)], .52, .008, True); c.solco([(0, .10), (0, .22)], .014, .012, .09, spec=False)
    # labbro di sopra: sale sulle zanne e scende netto all'angolo; baffi incisi
    c.corda([(.0, .245), (.10, .232), (.22, .195), (.38, .215), (.480, .330), (.430, .47)], .036, .020, .14, .10, base=.58, rm=.050, spig=.35, k=.02)
    for i in range(4): c.solco([(.10 + i * .062, .150 + .010 * i), (.135 + i * .070, .205 + .012 * i)], .012, .005, .05)
    # fauci: scavo scuro, lingua, gengive, quattro zanne grandi e i denti piccoli
    B = [(0, .290), (.12, .280), (.23, .255), (.370, .270), (.430, .355), (.365, .520), (.265, .670), (.10, .715), (-.10, .715), (-.265, .670), (-.365, .520), (-.430, .355), (-.370, .270), (-.23, .255), (-.12, .280)]
    c.buca(B, .05, .014); Xf, Yf = np.meshgrid(c.x, c.y); c.m = np.maximum(c.m, (Xf / .42) ** 2 + ((Yf - .49) / .25) ** 2 < 1)
    c.massa(0, .60, .15, .10, .22, k=.02); c.solco([(0, .52), (0, .68)], .012, .010, .06, spec=False)
    for x, y0, y1, r in ((.030, .268, .345, .026), (.082, .264, .345, .026), (.128, .256, .335, .024), (.285, .262, .350, .026)): c.corda([(x, y0), (x, y1)], r, .006, .50, .34, base=.06, rm=r * .8, spig=.3, k=.004)
    c.corda([(.205, .235), (.222, .380), (.190, .535)], .056, .005, .66, .40, rm=.046, spig=.30, k=.004); c.corda([(.350, .280), (.362, .385), (.340, .470)], .036, .005, .56, .36, rm=.030, spig=.30, k=.004)
    for x, y0, y1, r in ((.028, .735, .655, .024), (.078, .730, .650, .024), (.125, .720, .640, .022)): c.corda([(x, y0), (x, y1)], r, .006, .44, .30, base=.06, rm=r * .8, spig=.3, k=.004)
    c.corda([(.190, .735), (.215, .610), (.245, .465)], .050, .005, .56, .34, rm=.040, spig=.30, k=.004)
    # mandibola: labbro spesso, osso che gira fino alla guancia, barba a tre ciuffi
    c.corda([(.455, .43), (.415, .57), (.300, .735), (.13, .785), (0, .775)], .022, .060, .32, .54, base=.12, rm=.050, spig=.45, k=.02); c.corda([(.53, .33), (.505, .53), (.375, .75), (.20, .86)], .050, .022, .26, .34, base=.12, rm=.052, spig=.55, k=.015); c.solco([(.40, .70), (.24, .800), (.08, .835)], .012, .010, .06)
    lingua([(.24, .80), (.30, .90), (.31, 1.0)], .070, .30, .10, 1); lingua([(.12, .83), (.15, .94), (.13, 1.04)], .075, .34, .12, 1); c.corda([(0, .82), (0, .93), (0, 1.05)], .085, .006, .44, .14, base=.10, rm=.080, spig=.6)
    c.solco([(.035, .86), (.030, .99)], .010, .004, .05)
    # pelo inciso sulle guance e sulle tempie
    for x0, y0, a, L in ((.44, -.24, -.65, .14), (.47, -.02, -.30, .14), (.46, .20, .05, .14), (.41, -.17, -.45, .12), (.42, .10, -.12, .12)): c.solco([(x0, y0), (x0 + L * .5 * math.cos(a), y0 + L * .5 * math.sin(a) + .012), (x0 + L * math.cos(a), y0 + L * math.sin(a))], .013, .004, .05)
    # proporzioni della tavola: viso largo e criniera corta, mandibola che si stringe, angoli della bocca tirati su dal ringhio
    X, Y = np.meshgrid(c.x, c.y); s = np.interp(Y, [.02, .28, .55, .85], [1.20, 1.04, .90, .80]); s = sfoca(s, .04 * c.p); a = np.abs(X); lim = .60 * s; x = np.where(a < lim, a / s, .60 + (a - lim) * .40 / np.maximum(1 - lim, .05)); x = np.sign(X) * np.minimum(x, 1.6)
    Y0 = sfoca(np.interp(Y, [-1.06, -.50, -.17, .22, .36, .66, 1.06], [-1.06, -.45, -.09, .15, .275, .70, 1.05]), .04 * c.p); y = Y0 + .10 * np.clip((np.abs(x) - .14) / .26, 0, 1) ** 1.5 * np.exp(-((Y - .34) / .15) ** 2); gx, gy = (x + 1.0) * c.p - .5, (y + 1.06) * c.p - .5
    def leggi(k): i, j = np.clip(gx, 0, c.W - 2.01), np.clip(gy, 0, c.H - 2.01); a, b = i.astype(int), j.astype(int); u, v = i - a, j - b; return (k[b, a] * (1 - u) * (1 - v) + k[b, a + 1] * u * (1 - v) + k[b + 1, a] * (1 - u) * v + k[b + 1, a + 1] * u * v) * ((np.abs(x) < .995))
    c.h, c.m = leggi(c.h), leggi(c.m); h = sfoca(c.h, .0035 * c.p); return dict(h=h, m=sfoca(c.m, .006 * c.p), p=c.p)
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
