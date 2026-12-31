"""Rilievi nostri dell'armatura pesante: testa di drago-leone degli spallacci, muso alto dei bracciali, scudo del ginocchio, fermaglio del petto."""
import functools, math
import numpy as np
from disegni import sfoca
from scultura import Creta, curva2

def ciuffo(c, P, r, h, base=.06, tagli=2, sp=.55, spec=True):
    """Lingua di criniera a spigolo con i solchi del pelo."""
    c.corda(P, r * .75, .006, h, h * .30, base=base, rm=r, spig=sp, k=.012, spec=spec); C = curva2(P, 30); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); N = np.stack([-T[:, 1], T[:, 0]], 1); t = np.linspace(0, 1, 30)[:, None]
    for i in range(tagli): o = (i + 1) / (tagli + 1) * 2 - 1; c.solco((C + N * o * r * .95 * (1 - t ** 1.6))[3:26:4], .016, .004, .045, spec=spec)

@functools.lru_cache(None)
def testa(n=640):
    """Testa di drago-leone vista di fronte: canna del naso lunga, arcate a fiamma, fauci aperte, criniera che corre all'indietro. h da 0 a circa 1."""
    c = Creta(n, 1.0, 1.0)
    for P, r, h in (([(.42, -.30), (.70, -.42), (.97, -.66)], .13, .20), ([(.48, -.05), (.76, -.10), (.99, -.26)], .13, .22), ([(.46, .22), (.74, .24), (.97, .12)], .12, .20), ([(.40, .46), (.62, .56), (.84, .50)], .11, .18), ([(.30, .66), (.44, .82), (.62, .86)], .09, .16), ([(.22, -.48), (.36, -.72), (.40, -.97)], .12, .24)): ciuffo(c, P, r, h)
    ciuffo(c, [(0, -.42), (0, -.70), (0, -.98)], .13, .34, .10, 2, .8, spec=False)
    # cranio, zigomi, canna
    c.massa(0, -.22, .52, .44, .42, k=.05); c.massa(.30, .00, .22, .20, .48, rot=.35, k=.05); c.massa(0, -.02, .20, .36, .74, k=.07, forma=2.4); c.massa(.13, .12, .17, .12, .78, rot=.2, k=.04)
    # arcate a fiamma che salgono oltre la fronte
    c.corda([(.05, -.06), (.17, -.19), (.34, -.30), (.52, -.56)], .085, .012, .34, .12, base=.46, rm=.11, spig=.35, k=.025); c.corda([(.09, -.24), (.18, -.42), (.24, -.66)], .055, .010, .26, .10, base=.42, rm=.066, spig=.4)
    c.buca([(.10, -.045), (.20, -.135), (.35, -.185), (.385, -.11), (.28, -.02), (.17, .0)], .30, .012, True); c.massa(.255, -.085, .080, .046, .20, rot=-.40, base=.28, k=.008); c.solco([(.252, -.084), (.254, -.083)], .022, .022, .12)
    c.corda([(.13, .005), (.24, .010), (.40, -.075)], .020, .008, .10, .05, base=.46, rm=.030, spig=.3, k=.012)
    for y, l, p in ((-.12, .09, .06), (-.06, .13, .08), (.0, .15, .08), (.055, .15, .06)): c.solco([(0, y + .02), (l * .55, y - .012), (l * 1.1, y - .055)], .016, .006, p)
    # tartufo e narici, labbro arricciato
    c.massa(0, .145, .17, .080, 1.0, k=.03, forma=2.4); c.massa(.120, .155, .078, .066, .95, rot=.45, k=.02); c.buca([(.045, .172), (.090, .132), (.155, .160), (.120, .202), (.070, .202)], .55, .008, True)
    c.corda([(.0, .245), (.10, .235), (.23, .185), (.38, .185), (.50, .30), (.45, .46)], .040, .020, .20, .10, base=.60, rm=.058, spig=.35, k=.02)
    # fauci
    c.buca([(0, .29), (.12, .285), (.23, .255), (.39, .26), (.44, .36), (.42, .52), (.33, .66), (.12, .69), (-.12, .69), (-.33, .66), (-.42, .52), (-.44, .36), (-.39, .26), (-.23, .255), (-.12, .285)], .06, .014)
    c.massa(0, .57, .15, .12, .26, k=.02); c.solco([(0, .48), (0, .66)], .012, .010, .06, spec=False)
    for x, y0, y1, r in ((.030, .27, .35, .028), (.085, .265, .35, .028), (.295, .262, .36, .028)): c.corda([(x, y0), (x, y1)], r, .006, .54, .36, base=.06, rm=r * .8, spig=.3, k=.004)
    c.corda([(.200, .235), (.225, .40), (.190, .585)], .070, .006, .86, .50, rm=.056, spig=.30, k=.004); c.corda([(.365, .27), (.38, .385), (.35, .50)], .042, .005, .60, .38, rm=.030, spig=.30, k=.004)
    c.corda([(.185, .715), (.215, .59), (.255, .44)], .060, .006, .70, .40, rm=.050, spig=.30, k=.004)
    for x, y0, y1, r in ((.030, .715, .63, .026), (.085, .71, .63, .026)): c.corda([(x, y0), (x, y1)], r, .006, .48, .32, base=.06, rm=r * .8, spig=.3, k=.004)
    c.corda([(.48, .42), (.43, .56), (.30, .72), (.13, .775), (0, .765)], .024, .065, .36, .60, base=.12, rm=.052, spig=.45, k=.02); c.corda([(.55, .34), (.52, .53), (.38, .75), (.20, .86)], .050, .022, .28, .36, base=.12, rm=.054, spig=.55, k=.015)
    ciuffo(c, [(.20, .80), (.26, .90), (.26, 1.0)], .075, .32, .10, 1); c.corda([(0, .81), (0, .91), (0, 1.0)], .085, .008, .46, .14, base=.10, rm=.080, spig=.6, spec=False)
    for x0, y0, a, L in ((.46, -.20, -.55, .16), (.47, .02, -.25, .16), (.46, .22, .05, .15)): c.solco([(x0, y0), (x0 + L * .5 * math.cos(a), y0 + L * .5 * math.sin(a) + .012), (x0 + L * math.cos(a), y0 + L * math.sin(a))], .013, .004, .05)
    return dict(h=sfoca(c.h, .0035 * c.p), m=sfoca(c.m, .006 * c.p), p=c.p)

@functools.lru_cache(None)
def guardia(n=900):
    """Piastra alta dell'avambraccio: ala a tre punte oltre il gomito, muso di drago al centro, campo liscio (sarà blu) e cornice."""
    c = Creta(n, .50, 1.0)
    for P, r, h in (([(0, -.20), (.0, -.55), (.0, -.96)], .085, .30), ([(.10, -.18), (.20, -.44), (.25, -.74)], .070, .24), ([(.17, -.06), (.31, -.24), (.40, -.48)], .062, .22), ([(.19, .06), (.33, .0), (.45, -.16)], .050, .18)): ciuffo(c, P, r, h, .10, 1, .75, spec=P[0][0] > 0)
    c.massa(0, -.06, .21, .22, .42, k=.05); c.massa(0, .10, .115, .22, .62, k=.05); c.corda([(.03, -.02), (.11, -.10), (.23, -.17), (.32, -.30)], .044, .008, .20, .08, base=.40, rm=.056, spig=.4)
    c.buca([(.055, -.015), (.12, -.08), (.215, -.10), (.205, -.03), (.115, .02)], .26, .010, True); c.massa(.140, -.032, .040, .032, .15, base=.26, k=.008)
    for y in (.03, .09, .15): c.corda([(.01, y + .01), (.055, y - .016), (.115, y + .022)], .010, .006, .06, .02, base=.54, rm=.018)
    c.massa(0, .255, .110, .055, .74, k=.025); c.massa(.070, .265, .048, .042, .72, rot=.5, k=.015); c.buca([(.040, .265), (.070, .250), (.094, .274), (.064, .292)], .45, .008, True)
    c.corda([(.01, .325), (.08, .335), (.165, .285), (.24, .20)], .032, .012, .20, .08, base=.44, rm=.038); c.corda([(.10, .32), (.13, .46), (.08, .60)], .038, .006, .56, .26, spig=.4, k=.01); c.corda([(.20, .24), (.28, .42), (.24, .62), (.15, .74)], .040, .007, .32, .18, spig=.45, rm=.036)
    c.corda([(0, .36), (0, .60), (0, .86)], .050, .036, .26, .28, spig=.7, k=.02, spec=False); c.corda([(0, .78), (.14, .82), (.30, .78), (.46, .70)], .024, .018, .14, base=.12, rm=.030); c.corda([(0, .975), (.18, .945), (.34, .92), (.47, .84)], .026, .020, .14, base=.12)
    return dict(h=sfoca(c.h, .003 * c.p), m=sfoca(c.m, .004 * c.p), p=c.p)

SCUDO = ([-1, -.80, -.56, -.30, .02, .32, .62, .86, 1], [.03, .24, .66, .92, .98, .88, .62, .28, .03])      # metà larghezza dello scudo del ginocchio, dalla punta alta a quella bassa
PIASTRE = (-.22, .20, .60)      # dove finiscono la prima e la seconda piastra, in mezzo; ai lati l'orlo risale
def chevron(x, y): return y + .62 * x      # x = distanza dal mezzo
@functools.lru_cache(None)
def ginocchio(n=640):
    """Scudo del ginocchio: quattro piastre d'acciaio a punta che si coprono dall'alto in basso, una costa in mezzo, cornice d'oro e quattro ribattini."""
    c = Creta(n, .86, 1.0); X, Y = np.meshgrid(c.x, c.y); x = np.abs(X); t = chevron(x, Y); g = np.array([-1.3, *PIASTRE, 1.6]); k = np.clip(np.digitize(t, g) - 1, 0, len(g) - 2); u = np.clip((t - g[k]) / (g[k + 1] - g[k]), 0, 1)
    e = np.interp(Y, *SCUDO) - x / .86; H = .20 + .22 * (1 - (x / .86) ** 2) + .20 * u ** 1.6 + .10 * np.clip(1 - x / .10, 0, 1)
    for y0 in PIASTRE: H = np.maximum(H, (.56 + .10 * (1 - x)) * np.clip(1.5 - np.abs(t - y0 + .045) / .034, 0, 1))      # il filo d'oro sull'orlo di ogni piastra
    for q, y0 in ((.56, -.44), (.60, -.02)): r = np.hypot(x - q, Y - y0) / .062; H = np.maximum(H, .74 * np.sqrt(np.clip(1 - r * r, 0, 1)))
    H = np.maximum(H, .84 * np.sqrt(np.clip(1 - ((e - .085) / .10) ** 2, 0, 1))); c.m[:] = 1; return dict(h=sfoca(H, .0045 * c.p), m=c.m, p=c.p)

@functools.lru_cache(None)
def fermaglio(n=300):
    """Rombo con quattro petali: chiude le due fasce d'oro sul petto."""
    c = Creta(n, 1.0, 1.0); X, Y = np.meshgrid(c.x, c.y); q = np.abs(X) / .80 + np.abs(Y) / .98; c.m = (q < 1).astype(float); c.h = np.where(q < 1, .18 + .22 * np.clip((1 - q) / .10, 0, 1), 0); k = np.abs(q - .62); c.h -= .16 * np.clip(1 - k / .08, 0, 1)
    for a in range(4): t = a * math.pi / 2; c.corda([(0, 0), (.22 * math.cos(t) - .05 * math.sin(t), .26 * math.sin(t) + .05 * math.cos(t)), (.38 * math.cos(t), .46 * math.sin(t))], .10, .02, .40, .16, base=.22, spig=.5, spec=False)
    c.massa(0, 0, .14, .14, .72, k=.02); return dict(h=sfoca(c.h, .006 * c.p), m=sfoca(c.m, .006 * c.p), p=c.p)


@functools.lru_cache(None)
def fibbietta(n=260):
    """Passante d'oro delle cinghie: cornice grossa, traversa con la spina e quattro teste di chiodo."""
    c = Creta(n, 1.0, 1.0); X, Y = np.meshgrid(c.x, c.y); q = np.maximum(np.maximum(np.abs(X), np.abs(Y)), (np.abs(X) + np.abs(Y)) * .72); c.m = (q < .97).astype(float); H = .18 + .62 * np.sqrt(np.clip(1 - ((q - .76) / .22) ** 2, 0, 1)); H = np.maximum(H, .55 * np.clip(1.4 - np.abs(X) / .16, 0, 1) * (q < .8)); H = np.maximum(H, .75 * np.sqrt(np.clip(1 - (X / .13) ** 2, 0, 1)) * (np.abs(Y) < .8))
    for a in (-1, 1):
        for b in (-1, 1): H = np.maximum(H, .62 + .38 * np.sqrt(np.clip(1 - ((X - a * .66) ** 2 + (Y - b * .66) ** 2) / .028, 0, 1)) * ((X - a * .66) ** 2 + (Y - b * .66) ** 2 < .028))
    c.h = np.where(c.m > .5, H, 0); return dict(h=sfoca(c.h, .008 * c.p), m=sfoca(c.m, .006 * c.p), p=c.p)
