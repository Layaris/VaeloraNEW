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
    c.massa(0, -.22, .50, .42, .42, k=.05); c.massa(.30, .02, .20, .20, .46, rot=.35, k=.05); c.massa(0, .05, .175, .42, .80, k=.06, forma=2.6); c.massa(.115, .24, .15, .11, .80, rot=.2, k=.04)
    # sopracciglia: due cunei grossi che scendono verso il naso e fuori si alzano a fiamma. Da sei metri devono leggersi
    c.corda([(.045, -.05), (.17, -.20), (.35, -.31), (.60, -.60)], .105, .012, .46, .16, base=.50, rm=.135, spig=.45, k=.02); c.corda([(.08, -.28), (.17, -.46), (.22, -.70)], .055, .010, .26, .10, base=.42, rm=.066, spig=.4)
    c.buca([(.10, -.02), (.20, -.11), (.36, -.16), (.41, -.07), (.29, .025), (.17, .04)], .24, .012, True); c.massa(.265, -.055, .085, .046, .24, rot=-.35, base=.24, k=.008); c.solco([(.262, -.055), (.264, -.054)], .024, .024, .14)
    c.corda([(.14, .045), (.26, .050), (.42, -.030)], .024, .008, .12, .06, base=.44, rm=.036, spig=.3, k=.012)
    for y, l, p in ((-.08, .10, .06), (.02, .13, .08), (.115, .14, .07)): c.solco([(0, y + .02), (l * .55, y - .012), (l * 1.1, y - .055)], .020, .006, p)
    # tartufo in fondo a una canna lunga, narici larghe, labbro grosso
    c.massa(0, .275, .165, .085, 1.0, k=.03, forma=2.4); c.massa(.115, .285, .080, .070, .95, rot=.45, k=.02); c.buca([(.045, .302), (.090, .260), (.155, .288), (.120, .332), (.070, .332)], .52, .008, True)
    c.corda([(.0, .385), (.10, .375), (.22, .315), (.37, .280), (.50, .36), (.47, .50)], .050, .024, .26, .14, base=.60, rm=.070, spig=.35, k=.02)
    # bocca socchiusa, larga e bassa: due zanne corte sopra, due sotto, e basta
    c.buca([(0, .43), (.12, .425), (.23, .385), (.38, .355), (.43, .43), (.40, .54), (.31, .625), (.12, .655), (-.12, .655), (-.31, .625), (-.40, .54), (-.43, .43), (-.38, .355), (-.23, .385), (-.12, .425)], .06, .014)
    c.massa(0, .60, .16, .075, .24, k=.02)
    c.corda([(.200, .360), (.215, .45), (.195, .535)], .062, .008, .84, .50, rm=.050, spig=.30, k=.004); c.corda([(.300, .665), (.315, .59), (.325, .505)], .052, .008, .66, .40, rm=.042, spig=.30, k=.004); c.corda([(.080, .415), (.080, .470)], .036, .010, .54, .36, base=.06, rm=.030, spig=.3, k=.004)
    # mandibola: un arco pieno che gira sotto, staccato dalla guancia
    c.corda([(.50, .44), (.45, .60), (.31, .735), (.13, .785), (0, .775)], .036, .095, .52, .74, base=.12, rm=.078, spig=.40, k=.02); c.corda([(.58, .34), (.56, .54), (.42, .77), (.22, .88)], .050, .022, .28, .36, base=.12, rm=.054, spig=.55, k=.015); c.solco([(0, .70), (.16, .70), (.32, .64)], .014, .006, .10)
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

SCUDO = ([-1, -.86, -.58, -.22, .14, .44, .70, .90, 1], [.05, .40, .80, .98, 1.0, .95, .78, .40, .05])      # metà larghezza della coppa del ginocchio, dall'alto in basso
PIASTRE = (.40,)      # dove finisce la coppa e comincia la lama di sotto, in mezzo; ai lati l'orlo risale appena
def chevron(x, y): return y + .22 * x      # x = distanza dal mezzo
@functools.lru_cache(None)
def ginocchio(n=640):
    """Coppa del ginocchio: una calotta d'acciaio tonda con una costola in mezzo, una lama più bassa che ci scorre sotto e due perni ai lati, dove si aggancia la cinghia. Le quattro piastre a V parevano i gradi di un sergente (diciottesimo giro)."""
    c = Creta(n, .86, 1.0); X, Y = np.meshgrid(c.x, c.y); x = np.abs(X); t = chevron(x, Y); y0 = PIASTRE[0]; sopra = t < y0; e = np.interp(Y, *SCUDO) - x / .86
    cupola = np.sqrt(np.clip(1 - (x / .95) ** 2 - ((Y + .20) / .98) ** 2, 0, 1)); H = np.where(sopra, .22 + .46 * cupola + .14 * np.clip(1 - x / .085, 0, 1) * liscio_(-.80, -.45, Y), .20 + .20 * np.clip((t - y0) / .5, 0, 1) + .10 * (1 - x))
    H = np.maximum(H, np.where(sopra, .62 * np.clip(1.5 - np.abs(t - y0 + .045) / .036, 0, 1), 0)); r = np.hypot(x - .66, Y - .06) / .085; H = np.maximum(H, .84 * np.sqrt(np.clip(1 - r * r, 0, 1)))
    H = np.maximum(H, .84 * np.sqrt(np.clip(1 - ((e - .085) / .10) ** 2, 0, 1))); c.m[:] = 1; return dict(h=sfoca(H, .0045 * c.p), m=c.m, p=c.p)
def liscio_(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def _profilo(n=620):
    """Testa di drago di profilo, verso sinistra: canna lunga che si alza sul naso, sopracciglio a fiamma, corna spinte indietro, bocca aperta, barba."""
    c = Creta(n, 1.0, 1.0); K = dict(spec=False); co = lambda *a, **k: c.corda(*a, **{**K, **k}); so = lambda *a, **k: c.solco(*a, **{**K, **k}); ma = lambda *a, **k: c.massa(*a, **{**K, **k})
    def lingua(P, r, h, base=.08): co(P, r * .8, .006, h, h * .4, base=base, rm=r, spig=.5, k=.012); C = curva2(P, 24); so(C[2:20:3], r * .16, .004, h * .22)
    # criniera all'indietro, in due file
    for P, r, h in (([(.24, .30), (.52, .52), (.82, .50)], .10, .24), ([(.30, .10), (.62, .22), (.95, .10)], .11, .28), ([(.30, -.12), (.64, -.12), (.97, -.30)], .11, .28), ([(.10, .40), (.26, .68), (.52, .80)], .085, .22)): lingua(P, r, h)
    for P, r, h in (([(.20, .22), (.42, .36), (.64, .34)], .080, .24), ([(.24, .0), (.48, .04), (.70, -.06)], .085, .26)): lingua(P, r, h, .24)
    # corna: quello lontano dietro, quello vicino davanti, ad anelli
    for P, r, b in (([(.04, -.30), (.16, -.56), (.42, -.72), (.52, -.98)], .080, .14), ([(.14, -.22), (.38, -.42), (.68, -.48), (.90, -.74)], .105, .30)):
        co(P, r, .010, .46, .26, base=b, rm=r * .82, spig=.25, k=.01); q = curva2(P, 50)
        for u in (.14, .27, .40, .53, .66): i = int(u * 49); t = q[i + 1] - q[i]; t = t / np.linalg.norm(t); m_ = np.array([-t[1], t[0]]); so([q[i] - m_ * r, q[i] + t * .02, q[i] + m_ * r], .016, .016, .085)
    # cranio, guancia, canna del naso
    ma(.06, -.03, .32, .29, .52, base=.16, k=.05); ma(.12, .18, .22, .19, .50, base=.18, rot=.3, k=.05); co([(.02, -.06), (-.26, .00), (-.54, .06)], .190, .120, .60, .56, base=.16, k=.05, rm=.140); ma(-.60, .035, .115, .095, .66, base=.18, k=.03)
    co([(-.56, -.03), (-.70, -.10), (-.68, -.22), (-.58, -.24)], .034, .010, .52, .40, base=.20, k=.01); c.buca([(-.68, .045), (-.635, .005), (-.590, .035), (-.63, .072)], .34, .010)
    for x in (-.44, -.32, -.20): so([(x - .03, -.10), (x + .005, -.02), (x - .02, .07)], .016, .006, .09)
    # occhio nell'ombra, sopracciglio
    c.buca([(-.16, -.015), (-.06, -.11), (.08, -.12), (.10, -.04), (.0, .03), (-.10, .04)], .28, .014); ma(-.015, -.040, .070, .045, .24, base=.28, rot=-.2, k=.008); so([(-.022, -.040), (-.020, -.039)], .022, .022, .14)
    co([(-.22, -.04), (-.06, -.175), (.12, -.22), (.34, -.34)], .070, .010, .40, .18, base=.46, rm=.090, spig=.4, k=.02)
    # bocca: labbro di sopra, vuoto, mandibola, denti pochi
    co([(-.70, .115), (-.52, .175), (-.30, .165), (-.12, .20), (.04, .30)], .038, .030, .42, .30, base=.30, rm=.050, spig=.3, k=.015); c.buca([(-.62, .225), (-.40, .225), (-.14, .27), (.0, .36), (-.12, .43), (-.32, .42), (-.52, .38)], .05, .012)
    co([(.12, .34), (-.08, .47), (-.32, .50), (-.54, .44), (-.60, .36)], .085, .030, .56, .52, base=.14, rm=.066, spig=.35, k=.02)
    for P, r in (([(-.60, .17), (-.585, .26), (-.555, .335)], .040), ([(-.30, .19), (-.29, .27)], .030), ([(-.17, .21), (-.165, .28)], .028)): co(P, r, .005, .66, .40, base=.10, spig=.3, k=.004, n=12)
    for P, r in (([(-.50, .43), (-.495, .345), (-.47, .27)], .036), ([(-.24, .46), (-.235, .385)], .026)): co(P, r, .005, .62, .38, base=.10, spig=.3, k=.004, n=12)
    for P, r, h in (([(-.34, .54), (-.36, .70), (-.52, .84)], .070, .34), ([(-.14, .53), (-.12, .74), (-.24, .94)], .080, .36), ([(.04, .46), (.10, .68), (.04, .88)], .070, .30)): lingua(P, r, h, .14)
    co([(-.62, .10), (-.86, .16), (-.94, .40), (-.80, .54)], .030, .008, .34, .22, base=.24, rm=.024, k=.006)      # il baffo
    return c
@functools.lru_cache(None)
def drago(n=760):
    """Il drago della schiena: uno solo, di traverso. La testa di profilo sta a sinistra del mezzo e guarda in basso; dal collo il corpo sale a destra, gira in tondo sopra le corna e scende a sinistra, passa SOTTO la barba, risale a destra e taglia il collo passandogli DAVANTI, con la coda a fiamma che esce in alto. Niente specchio (diciottesimo giro: prima era uno stemma simmetrico).
    Fra testa, corna e spire si vede il cuoio cremisi."""
    from scipy import ndimage as nd; from scultura import serpe
    c = Creta(n, 1.16, 1.08); K = dict(spec=False); co = lambda *a, **k: c.corda(*a, **{**K, **k}); so = lambda *a, **k: c.solco(*a, **{**K, **k})
    def fiamma(b, g, L, w, h, piega=.22, base=.02):
        d = np.array([math.cos(g), math.sin(g)]); q = np.array([-d[1], d[0]]); b = np.asarray(b, float); P = [b, b + d * L * .40 + q * piega * L * .55, b + d * L * .78 + q * piega * L * .25, b + d * L - q * piega * L * .55]; co(P, w, .006, h, h * .45, base=base, rm=w * .72, spig=.45, n=22); so([P[0] + d * L * .1, P[1], P[2]], w * .20, .004, h * .22, n=18)
    C = np.array([(.20, .14), (.52, .22), (.82, .02), (.78, -.36), (.44, -.52), (.16, -.76), (-.28, -.88), (-.62, -.62), (-.70, -.26), (-.92, .06), (-.80, .42), (-.44, .60), (-.12, .84), (.30, .86), (.62, .64), (.76, .32), (.60, .04), (.42, -.20), (.50, -.46)])
    ra = [.120, .145, .160, .160, .154, .148, .144, .140, .136, .132, .126, .120, .112, .104, .094, .082, .068, .050, .030]; al = [.34, .38, .40, .40, .40, .38, .36, .36, .36, .36, .36, .36, .34, .32, .34, .38, .38, .32, .24]
    def spire(a, b, fondo, passo=6, dal=8):
        P_, N_, r_ = serpe(c, C[a:b], ra[a:b], al[a:b], .072, -1, fondo)
        for i in range(dal, len(P_) - 6, passo):
            for v in (1, -1):
                e = P_[i] + N_[i] * r_[i] * .82 * v; d = e - P_[i]
                if v * (N_[i] @ P_[i]) > 0: fiamma(e, math.atan2(d[1], d[0]) - .75 * v, r_[i] * (1.75 + .5 * math.sin(i * 1.3)), r_[i] * .50, .24, -.5 * v, fondo * .6)      # cresta solo sul dorso, verso fuori, inclinata verso la coda
        return P_
    spire(0, 7, .10); spire(6, 15, .08)
    # fiamme sciolte e una zampa ad artigli che esce dalla spira di sinistra, solo da quella parte
    for (x, y), g, L, w, p in (((.70, -.62), -48, .30, .075, .5), ((-.10, -.92), -100, .22, .070, -.5), ((-.98, -.20), 178, .20, .060, .5), ((.36, .90), 62, .24, .066, -.5)): fiamma((x, y), math.radians(g), L, w, .28, p)
    co([(-.70, .44), (-.90, .62), (-.78, .82)], .090, .060, .40, .44, base=.16, rm=.070, k=.02)
    for g, L in ((150, .26), (112, .28), (72, .26)): fiamma((-.76, .82), math.radians(g), L, .046, .40, .5, .18)
    # la coda taglia il collo passandogli davanti
    om = np.zeros_like(c.h); X, Y = np.meshgrid(c.x, c.y); Q = curva2(C[14:], 60)
    for q in Q: om = np.maximum(om, np.clip(1.6 - np.hypot(X - q[0], Y - q[1]) / .085, 0, 1))
    c.h *= 1 - .45 * om * (c.m > .5); P_ = spire(14, 19, .34, 9, 12)
    for g, L in ((-118, .34), (-84, .40), (-46, .32), (-8, .22)): fiamma(P_[-3], math.radians(g), L, .062, .36, .35 * (1 if g > -90 else -1), .34)
    # la testa sopra a tutto, girata e china
    t = _profilo(); k, x0, y0, a = .90, -.10, .02, math.radians(-16); xx, yy = (X - x0) / k, (Y - y0) / k; u_, v_ = xx * math.cos(a) + yy * math.sin(a), -xx * math.sin(a) + yy * math.cos(a); fx, fy = (u_ + t.sx) * t.p - .5, (v_ + t.sy) * t.p - .5
    pr = lambda M: nd.map_coordinates(M, [fy, fx], order=1, cval=0.0); d = pr(t.m) > .5; om = np.clip(sfoca(d.astype(float), .030 * c.p) * 1.5, 0, 1); c.h = np.where(d, .34 + .80 * pr(t.h), c.h * (1 - .55 * om)); c.m = np.maximum(c.m, d)
    h = sfoca(c.h, .0035 * c.p); m = sfoca(c.m, .005 * c.p); p_ = m > .5; tutto = nd.binary_fill_holes(nd.binary_closing(np.pad(p_, 30), iterations=int(.022 * c.p)))[30:-30, 30:-30] | p_; bu = (tutto & ~p_).astype(float)
    ro = bu * np.clip(1.25 - np.hypot(X - .04, (Y + .34) * 1.2) / .50, 0, 1) ** .5      # rosso attorno a fronte, corna e collo; più lontano il buco è nero
    return dict(h=h * (1 - sfoca(bu, .002 * c.p)), m=np.maximum(m, tutto * 1.), p=c.p, buchi=sfoca(bu, .0022 * c.p), rosso=sfoca(ro, .002 * c.p))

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
