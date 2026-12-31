"""Le mosse del Ninja con l'arco. Il corpo basso, i passi, le frenate e i colpi subiti sono quelli dei pugnali (pugnali.py); braccia, busto e tiri sono suoi.
L'arco sta nella sinistra e non cambia mai mano: lamas è l'asta verso l'alto, taglio la direzione in cui si tira. La destra tiene la corda (due = 1), la lascia di colpo e resta aperta dietro, poi sale alla faretra, sfila la freccia seguente e la porta sulla corda.
Di profilo al bersaglio: spalla sinistra avanti, petto girato a destra, testa che guarda dritto lungo la freccia. La freccia va dalla guancia al pugno sinistro, sempre in linea: la posizione della destra si ricava da quella dell'arco (tiro)."""
import math
import numpy as np
import movimenti as mv
import pugnali_base as pu      # il corpo di quando l'arco è nato: pugnali.py dopo è cambiato
from movimenti import V, T, Passo, Mossa, con, norm, liscio
ELSA, LAMA, COPPIA, TIRA = .0, 0., 1, True
ARRIVA = (.100, .955)          # il braccio dell'arco si distende davvero
# secondi disegnati e istante in cui la freccia parte. In gioco i colpi base si stringono sull'intervallo vero, 1 / 1,7 = 0,588 s (dati/classi.json)
RITMI = dict(attacco1=(.52, .40), attacco2=(.52, .40), attacco3=(.56, .40), attacco4=(.56, .40), attacco5=(.72, .40))
CODA = .42
SU, AVANTI = (-.17, .0, .985), (.06, -1., .0)
def alto(mira, su): m = norm(V(*mira)); s = V(*su); return tuple(norm(s - m * (s @ m)))
def tiro(u, ml, d, mira=AVANTI, su=SU, **k):
    """Arco puntato con la freccia sulla corda: d = metri fra il pugno sinistro e la cocca (a riposo 0,11; alla guancia 0,62)."""
    m, a = norm(V(*mira)), V(*alto(mira, su)); e = max(0., min(1., (d - .50) / .12)); q = .245 if m[2] < .5 else .215; ml = tuple(V(*ml) + m * q * e); d = min(d + (q - (.080 if m[2] < .5 else .085)) * e, .838)      # tendendo, il braccio dell'arco si distende tutto
    return T(u, **{**dict(ml=ml, lamas=tuple(a), taglio=tuple(m), md=tuple(V(*ml) - m * d + a * .060), lama=tuple(norm(a + V(.55, 0, 0) * e)), due=1, pugnor=.9, terra=1, pugno=1), **k})
def punta(u, ml, mira=AVANTI, su=SU, **k): return T(u, ml=tuple(V(*ml) + V(0, -.205, 0) * (ml[1] < -.70)), lamas=alto(mira, su), taglio=tuple(norm(V(*mira))), terra=1, **k)      # solo la sinistra
Rz = lambda a, *v: tuple(mv.rz(math.radians(a)) @ V(*v))
# a riposo l'arco sta nella mano lungo il fianco, a gomito morbido: la punta alta avanti e su, così da ogni parte se ne vede la curva
PIEGATO, SOTTO = (.10, -.80, .59), (.30, -.55, -.78)
PORTA = dict(ml=(.325, -.100, -.520), lamas=PIEGATO, taglio=SOTTO, terra=.7, pugno=1)
FERMO = dict(pu.FERMO, **PORTA, md=(-.285, -.03, -.560), lama=(.10, -.97, -.22), due=0, pugnor=.45, gol=(.40, .90, -.20), gor=(-.35, 1, 0))
G_ = tiro(0, (.105, -.50, -.115), .20, (-.12, -.86, -.50), (-.42, -.42, .80))[1]
BASSO = (-.90, .22, -.50)
GUARDIA = dict(pu.GUARDIA, **G_, bac=(-.01, .0, -.205), bacr=(6, 0, -26), pet=(11, 0, -32), tes=(2, 0, -3), tl=0, tr=8, gor=BASSO, gol=(.45, .50, -.75), sr=(0, 0), sl=(0, 0)); GUARDIA['due'] = 1
PG, PF = dict(l=(.13, -.42, 0), r=(-.16, .34, -60)), dict(l=(.205, -.060, 18), r=(-.215, .055, -30)); STA = dict(primo=-.8, altro=.9, sposta=.095, anca=7., petto=-7., avanti=(0., 0.), fermo=(0, 0, 4))      # il peso dalla parte dell'arco
pu_cammina, pu_corre, pu_ritocca = pu.cammina, pu.corre, pu.ritocca
def riposo(p, u, t):
    """Fermo: dritto e leggero, il peso su una gamba; passa sull'altra e intanto si guarda alle spalle, l'arco lo segue di poco."""
    import quiete; w = 2 * math.pi * u; f = g = quiete.finestra(u, .32, .39, .50, .59); s, e = quiete.giro(p, u, STA); p['pet'] = p['pet'] + V(0, -1.5 * g, 12 * g); p['tes'] = p['tes'] + V(0, 0, 36 * g)
    p['md'] = p['md'] + V(-.004 * e, .010 * math.sin(w + 1), .006 * e); p['ml'] = p['ml'] + V(.005 * e, .008 * math.sin(w + .4), .006 * e); p['lamas'] = norm(p['lamas'] + V(.02 * math.sin(w + 1), 0, .04 * math.sin(w + 1.6) + .03 * e))
def allerta(p, u, t):
    """Guardia: rimbalza sugli avampiedi con la freccia già sulla corda; le due mani si muovono insieme, la linea della freccia respira."""
    w = 2 * math.pi * u; m = 6 * w; b = math.sin(m); r = math.sin(m - .9); a = math.sin(w); c = math.sin(2 * w + .6)
    p['bac'] = p['bac'] + V(.016 * c, .024 * a, .011 * b); p['bacr'] = p['bacr'] + V(1.4 * a, 1.0 * c, 2.2 * math.sin(2 * w + .4)); p['pet'] = p['pet'] + V(1.2 * r - 1.4 * a, 1.0 * c, 2.6 * math.sin(2 * w - .2)); p['tes'] = p['tes'] + V(-1.0 * r + 1.2 * a, .8 * c, -2.4 * math.sin(2 * w - .5))
    d = V(.008 * math.cos(m / 2), .012 * a, .012 * r + .010 * c); q = .012 * math.sin(2 * w + 1.2); mira = norm(V(*GUARDIA['taglio'])); p['ml'] = p['ml'] + d; p['md'] = p['md'] + d - mira * q
def cammina(f):
    """Camminata: l'arco resta lungo il fianco e dondola poco, la destra è libera."""
    g0 = pu_cammina(f)
    def g(p, u, t):
        g0(p, u, t); a = 2 * math.pi * u; l = math.cos(a - .30); s2 = math.sin(2 * a - 1.1); p['ml'] = V(.330, -.105 + .075 * l, -.520 + .010 * s2); p['gol'] = V(.40, .95, .0); p['lamas'] = norm(V(*PIEGATO) + V(.06, 0, .07 * math.cos(a - .9))); p['taglio'] = V(*SOTTO); p['terra'] = V(.7)
        p['md'] = V(-.300 + .010 * l, -.070 - .170 * l, -.565 + .030 * l * l + .008 * s2); p['lama'] = norm(V(.10, -.95, -.25 - .10 * l)); p['due'], p['pugnor'], p['pugno'] = V(0.), V(.45), V(1.)
    return g
def corre(f):
    """Corsa bassa: l'arco teso in avanti lungo il fianco sinistro, come un timone; la destra spinge col ritmo delle gambe."""
    g0 = pu_corre(f)
    def g(p, u, t):
        g0(p, u, t); a = 2 * math.pi * u; q = math.cos(a - .15); d = math.cos(a - .75); s2 = math.sin(2 * a - .9)
        p['ml'] = V(.395, -.050 + .110 * q, -.430 + .016 * s2 - .03 * q); p['gol'] = V(.60, .85, .0); p['lamas'] = norm(V(.20, -.84, .46 + .08 * d)); p['taglio'] = V(.42, -.45, -.79); p['terra'] = V(.8); p['sl'] = V(-2, -4 * q)
        p['lama'] = norm(V(.25, -.80 - .10 * d, .45)); p['due'], p['pugnor'], p['pugno'] = V(0.), V(.70), V(1.)
    return g
# ---- i colpi
# i poli dei gomiti sono visti dal petto, che di profilo guarda a destra: il gomito destro in fuori è dietro lungo la freccia, il sinistro sta sotto il braccio dell'arco
TIRA_, DIETRO, GOMITO = (-.50, -.51, .78), (-.25, .92, -.30), (.25, .50, -.85)      # tendendo il gomito sta dietro la freccia, sopra la spalla e dalla sua parte: visto di spalle non passa mai davanti alla testa (31/12)
ARR = dict(due=0, pugnor=.12); SALE = (-.88, .30, .10)      # il gomito sale passando di fuori: dritto dal basso all'alto la spalla si rovesciava in un fotogramma
ALTO = (-.62, .0, .80)      # il gomito dietro, piegato, sopra la spalla
def lascia(u, x=(0, 0, 0)):
    """Partita la freccia: le dita si aprono e la destra scorre indietro lungo la mascella."""
    return T(u, md=(-.135 + x[0], .0 + x[1], .172 + x[2]), lama=(.62, .02, .78), gor=ALTO, **ARR)
SPALLA = (-.180, .105, .150)      # dove si ferma la mano che ha lasciato la corda: accanto alla spalla
def apre(u=.40, x=(0, 0, 0), d=.55, tiene=.036):
    """Lo scocco come gesto intero (31/12, terza volta): la mano scorre indietro lungo la mascella e si ferma vicino alla spalla, col gomito piegato e alto; petto e scapole si aprono con lei in tre o quattro fotogrammi, poi rallenta senza fermarsi.
    Prima il braccio finiva teso di lato, palmo in su: chi indica una porta. u: istante dello scocco; d: secondi veri della mossa in gioco; tiene: quanto dura la coda"""
    a = u + .100 / d; b = a + tiene / d; A = V(*SPALLA) + V(*x); g = dict(lama=(.80, .05, .60), gor=ALTO, **ARR)
    return [lascia(u + .036 / d, tuple(V(*x) * .3)), T(u + .068 / d, md=tuple(A + V(.018, -.040, .010)), sr=(3, -9), sl=(-3, 0), **g), T(a, md=tuple(A), sr=(4, -14), sl=(-3, -2), **g), T(b, md=tuple(A + V(-.012, .030, -.008)), sr=(3, -14), **g)], b
SFILA = []      # quando la freccia esce dalla faretra, in frazione della mossa: l'ultimo prende() scritto
def prende(a, b):
    """La freccia seguente, da a a b: dalla spalla la mano scavalca di poco e scende sulle penne, dietro; sfila verso l'alto, passa accanto alla testa e scende sulla corda. Un gesto corto: la mano era già lì."""
    t = lambda x: a + (b - a) * x; SFILA[:] = [round(t(.20), 4)]
    return [T(t(0), md=(-.150, .185, .155), lama=(.72, -.40, .55), due=0, pugnor=.30, gor=(-.80, .10, .55)), T(t(.17), md=(-.055, .235, .150), lama=(.58, -.78, .20), due=.4, pugnor=.70, gor=(-.90, .28, .24), sr=(8, -4)),
        T(t(.34), md=(-.140, .150, .240), lama=(.60, -.76, -.16), due=.9, pugnor=.8, gor=(-.90, .10, .20), sr=(8, 0)), T(t(.54), md=(-.270, -.020, .200), lama=(.80, -.48, .08), due=.9, gor=(-.80, -.30, .10), sr=(4, 2)), T(t(.76), md=(-.205, -.235, .090), lama=(.66, -.34, .60), due=.95, gor=(-.80, -.20, -.36), sr=(0, 0))]
def colpi(M):
    prima = None
    def m(n, pose, l, r, ritorno, **k):
        nonlocal prima
        d, c = RITMI[n]; fine = T(1 + CODA * .92 / d, **con(GUARDIA, yl=0, yr=0, zl=0, zr=0)); G = lambda k_: PG[k_]; a, b = 1 + .08 / d, 1 + .34 / d; q = (a + b) / 2
        piedi = dict(l=[mv.PG['l'], *l, Passo(a, q + .02 / d, *G('l'), .05, .5)], r=[mv.PG['r'], *r, Passo(q, b, *G('r'), .05, .5)])
        x = Mossa(n, d, [*([T(0, **GUARDIA)] if prima is None else []), *pose, fine], piedi, coda=CODA, eventi=[(c, 'colpo'), (ritorno, 'passo')], filo=0, insieme=True, da=(prima, 1.) if prima else None, guida=0., **k); x.morbido = .0075; x.corda = [(0, c), (.985, 9, *SFILA)]; M[n] = prima = x
    # Rifatti il 26/12/2026 sullo studio al rallentatore di docs/39: fra una freccia e l'altra si raccoglie basso, con l'arco coricato vicino alle ginocchia e il petto giù; poi si apre tutto mentre tende, coi piedi distanti quanto una gamba.
    # Di profilo il bersaglio sta dalla parte sinistra: il secondo numero di pet (di lato) piega verso di lui, negativo si getta indietro.
    # Lo scocco è in un fotogramma: a .40 la corda è tesa e il corpo fermo, subito dopo la destra è già dietro e resta aperta fino a che va alla faretra. Il corpo di ogni colpo riparte da dove finisce quello prima, con la freccia già sulla corda
    BASSA = lambda u, **k: tiro(u, (.055, -.55, -.12), .17, (.0, -.92, -.40), (-.62, -.22, .74), **{**dict(bac=(.0, .02, -.225), bacr=(9, 0, -36), pet=(18, 0, -44), tes=(-3, 0, -2), gor=BASSO, sl=(0, 0), sr=(0, 0), tl=0, tr=6), **k})
    APERTA = lambda u, x=(0, 0, 0): T(u + .06, md=tuple(V(*SPALLA) + V(*x)), lama=(.80, .05, .60), gor=ALTO, sr=(4, -13), **ARR)      # le abilità: la mano si ferma accanto alla spalla, col gomito alto
    def scocca(x=(0, 0, 0), u=.40, d=.588, fino=1., coda=True): L, b = apre(u, x, d); return [*L, *prende(b + .018 / d, fino)]
    # Dal 31/12 si distinguono da dietro: il primo in piedi, dritto; il secondo seduto di lato con l'arco sdraiato e il braccio che si apre basso; il terzo un passo indietro, il petto rovesciato e il braccio che si apre in alto. Partita la freccia il peso va sempre sulla gamba dietro
    # 1: da raccolto si alza in piedi, tutto lungo, mentre tende; partita la freccia il petto si apre
    m('attacco1', [tiro(.14, (.04, -.59, -.02), .34, (.02, -1, -.16), (-.28, 0, 1), bac=(.0, .0, -.185), bacr=(6, 0, -44), pet=(11, 0, -58), tes=(-1, -3, 0), sl=(-4, 4), sr=(2, -4), gor=SALE, gol=GOMITO, tl=4, tr=8), tiro(.29, (-.04, -.70, .105), .60, bac=(.0, .0, -.070), bacr=(-1, 0, -52), pet=(-5, 1, -72), tes=(-1, -8, 2), tl=0, tr=0, gor=TIRA_), tiro(.40, (-.045, -.70, .110), .635, bac=(.0, .025, -.055), pet=(-7, -2, -75), tes=(-1, -8, 2)),
        *scocca(), punta(.46, (-.055, -.725, .10), (.04, -1, -.10), (-.22, 0, 1), pet=(-11, -7, -84), tes=(1, 1, 0)), punta(.555, (-.05, -.725, .085), (.035, -1, -.12), (-.22, 0, 1), pet=(-15, -11, -91), tes=(3, 3, 8)), punta(.68, (-.03, -.71, .06), (.03, -1, -.16), (-.24, 0, 1), bac=(.0, .115, -.070), bacr=(-3, -4, -54), pet=(-12, -12, -72), tes=(2, 4, -4)),
        punta(.84, (.05, -.60, -.02), (.0, -.94, -.34), (-.35, 0, 1), pet=(9, 0, -58), bac=(.0, .04, -.175)), BASSA(1)],
        [Passo(.03, .25, .13, -.36, 2, .06, .7)], [Passo(.10, .33, -.17, .32, -64, .05, .6)], .25)
    # 2: scivola di lato e si siede sulla gamba sinistra, l'arco quasi sdraiato, tira da sotto; poi spinge indietro sulla destra
    m('attacco2', [tiro(.14, (.08, -.59, .0), .38, (.03, -1, -.04), (-.65, 0, .76), bac=(.10, -.04, -.290), bacr=(10, 4, -44), pet=(16, 8, -62), tes=(1, -6, 0), gor=SALE, gol=GOMITO, tl=8, tr=14), tiro(.29, (.02, -.68, .05), .60, (.05, -1, .03), (-.88, 0, .47), bac=(.18, -.08, -.345), bacr=(10, 6, -52), pet=(13, 16, -72), tes=(-1, -12, 2), tl=0, tr=10, gor=TIRA_), tiro(.40, (.015, -.685, .05), .635, (.05, -1, .03), (-.88, 0, .47), bac=(.19, -.08, -.360), pet=(12, 16, -74), tes=(-1, -13, 2)),
        *scocca((-.010, .010, -.030)), punta(.46, (.01, -.71, .03), (.04, -1, -.06), (-.90, 0, .4), pet=(9, 12, -84)), punta(.555, (.015, -.71, .025), (.035, -1, -.08), (-.88, 0, .44), pet=(5, 9, -90), tes=(-1, -9, 6)), punta(.68, (.02, -.70, .02), (.03, -1, -.10), (-.86, 0, .5), bac=(.10, .05, -.325), bacr=(6, 3, -54), pet=(4, 8, -70), tes=(0, -6, -4)),
        punta(.84, (.07, -.58, .0), (.0, -.94, -.34), (-.40, 0, .9), pet=(13, 2, -58), bac=(.05, .02, -.255)), BASSA(1, bac=(.02, .02, -.24))],
        [Passo(.0, .22, .36, -.54, 14, .06, .7), Passo(.72, .95, .14, -.50, 2, .06, .6)], [], .22)
    # 3: un passo indietro svelto, tutto il peso sulla gamba dietro e il petto che si rovescia: tira in alto mentre si allontana. Prima saltava: una freccia sì e una no il Ninja rimbalzava come una molla (29/12)
    m('attacco3', [tiro(.12, (.05, -.59, .02), .34, (.02, -1, -.16), (-.28, 0, 1), bac=(.0, .06, -.240), bacr=(8, 0, -44), pet=(13, 0, -60), tes=(-2, -3, 0), gor=SALE, gol=GOMITO, tl=0, tr=10), tiro(.29, (-.02, -.69, .12), .59, (.06, -1, .06), (-.10, 0, 1), bac=(.0, .15, -.150), bacr=(-3, -6, -52), pet=(-8, -10, -70), tes=(2, -2, 2), tl=0, tr=0, gor=TIRA_), tiro(.40, (-.03, -.69, .13), .63, (.06, -1, .08), (-.10, 0, 1), bac=(.0, .22, -.160), bacr=(-5, -9, -54), pet=(-11, -15, -74), tes=(3, 1, 2), tl=0, tr=0),
        *scocca((.010, .020, .050)), punta(.46, (-.035, -.71, .13), (.04, -1, .02), (-.14, 0, 1), pet=(-15, -19, -84), bac=(.0, .245, -.165)), punta(.555, (-.03, -.71, .12), (.03, -1, -.0), (-.15, 0, 1), pet=(-18, -22, -90), tes=(3, 4, 6)), punta(.68, (-.01, -.70, .11), (.02, -.99, -.04), (-.18, 0, 1), bac=(.0, .27, -.180), bacr=(-4, -8, -52), pet=(-13, -20, -68), tes=(2, 6, -4), tl=8, tr=0),
        punta(.84, (.06, -.58, .0), (.0, -.94, -.34), (-.35, 0, 1), pet=(12, 0, -58), bac=(.0, .19, -.245), tl=0), BASSA(1, bac=(.0, .11, -.24))],
        [Passo(.16, .36, .14, -.34, 2, .05, .5), Passo(.80, 1.0, .13, -.50, 2, .04, .6)], [Passo(.02, .24, -.17, .66, -64, .10, .7), Passo(.92, 1.12, -.17, .50, -64, .03, .6)], .24)
    # 4: affondo lunghissimo sotto la linea del nemico: il busto segue la freccia, dietro la gamba e il braccio si distendono dalla parte opposta
    m('attacco4', [tiro(.13, (.07, -.58, .06), .40, (.02, -1, -.06), (-.30, 0, 1), bac=(.0, .13, -.200), bacr=(6, -2, -46), pet=(9, -3, -64), tes=(-1, -2, 0), gor=SALE, gol=GOMITO, tl=0, tr=0), tiro(.29, (.0, -.69, .08), .60, (.05, -1, .02), (-.42, 0, .9), gor=TIRA_, bac=(.0, -.20, -.350), bacr=(12, 8, -56), pet=(10, 18, -76), tes=(0, -14, 2), tr=26), tiro(.40, (-.01, -.70, .08), .640, (.05, -1, .02), (-.42, 0, .9), bac=(.0, -.24, -.375), bacr=(12, 9, -58), pet=(9, 20, -79), tes=(0, -16, 2), tr=34),
        *scocca((-.010, .025, .010)), punta(.46, (-.02, -.72, .08), (.03, -1, -.06), (-.46, 0, .9), pet=(8, 18, -87)), punta(.555, (-.017, -.72, .08), (.03, -1, -.07), (-.46, 0, .9), pet=(4, 15, -93), tes=(0, -13, 8)), punta(.68, (-.01, -.715, .08), (.03, -1, -.08), (-.46, 0, .9), bac=(.0, -.24, -.370), bacr=(12, 8, -56), pet=(8, 19, -64), tes=(-1, -10, -6), tr=34),
        punta(.83, (.06, -.59, .02), (.0, -.95, -.30), (-.35, 0, 1), pet=(18, 4, -60), bac=(.0, -.12, -.290)), BASSA(1, bac=(.0, -.03, -.24))],
        [Passo(.02, .31, .15, -.84, 2, .09, .9), Passo(.72, .96, .13, -.56, 2, .06, .6)], [], .31)
    # 5: il tiro lungo. Si raccoglie a piedi uniti e si allunga in punta con l'arco in cielo; poi le gambe si spalancano, l'arco scende sulla mira già teso. Scoccata, il braccio dietro disegna mezzo cerchio e tutto resta fermo
    m('attacco5', [tiro(.18, (.04, -.50, .40), .36, (.04, -.74, .67), (-.14, .4, 1), bac=(.0, -.05, -.020), bacr=(-2, 0, -48), pet=(-12, 0, -66), tes=(-10, -3, 0), gor=TIRA_, gol=GOMITO, sl=(10, 4), sr=(10, 0), tl=8, tr=22), tiro(.28, (-.03, -.68, .18), .57, (.06, -1, .08), (-.14, 0, 1), bac=(.0, .0, -.170), bacr=(4, 0, -56), pet=(-2, 2, -76), tes=(-1, -7, 2), sl=(2, 4), sr=(2, -4), gor=TIRA_, tl=0, tr=0), tiro(.40, (-.05, -.70, .115), .640, (.06, -1, .0), (-.14, 0, 1), bac=(.0, .02, -.245), bacr=(4, 2, -58), pet=(0, 3, -82), tes=(-1, -10, 2)),
        *apre(.40, (0, .015, .010), .72, .15)[0], punta(.45, (-.055, -.73, .10), (.03, -1, -.12), (-.18, 0, 1), pet=(-1, -3, -88)), punta(.62, (-.03, -.72, .11), (.02, -.99, -.16), (-.18, 0, 1), bac=(.0, .07, -.255), bacr=(4, -3, -60), pet=(1, -8, -90), tes=(0, 2, 0)),
        punta(.80, (-.02, -.71, .10), (.02, -.98, -.20), (-.20, 0, 1), bac=(.0, .07, -.250), bacr=(5, -3, -58), pet=(3, -7, -86)), *prende(.78, 1.18), punta(1.02, (.06, -.60, .0), (.0, -.94, -.34), (-.35, -.1, 1), bac=(.0, .05, -.250), bacr=(8, 0, -40), pet=(15, 0, -54), tes=(-2, 0, -2)), tiro(1.20, (.09, -.54, -.06), .19, (-.06, -.92, -.38), (-.38, -.25, .90), gor=BASSO)],
        [Passo(.0, .12, .11, -.30, 2, .05, .7), Passo(.17, .345, .14, -.70, 2, .14, .8)], [Passo(.02, .14, -.13, .12, -50, .05, .7), Passo(.15, .33, -.18, .54, -66, .08, .7)], .345)
    M['attacco5'].corda = [(0, .40), (1.18, 9, *SFILA)]
    # ---- le abilità con l'arco: durate di gioco/azioni.ts, istante della freccia di effetti/ninja.ts (TEMPI_NINJA)
    fine = lambda d: T(1 + CODA * .92 / d, **con(GUARDIA, yl=0, yr=0, zl=0, zr=0))
    def ab(n, d, pose, l, r, corda, eventi, coda=CODA): x = M[n] = Mossa(n, d, [T(0, **GUARDIA), *pose, T(1 + coda * .92 / d, **con(GUARDIA, yl=0, yr=0, zl=0, zr=0))], dict(l=[mv.PG['l'], *l], r=[mv.PG['r'], *r]), coda=coda, eventi=eventi, filo=0, insieme=True, guida=0.); x.morbido = .0075; x.corda = [*corda[:-1], (*corda[-1], *(SFILA if len(corda) > 1 else ()))]
    # Freccia Perforante (0,55 s, parte a 0,35): il ginocchio destro va a terra mentre l'arco sale col busto; tenuta con la corda tesa; il braccio dietro resta aperto
    k = 1 / .55
    ab('freccia_perforante', .55, [tiro(.07 * k, (.06, -.54, -.04), .30, (.0, -.95, -.25), (-.25, 0, 1), bac=(.0, .05, -.330), bacr=(12, 0, -44), pet=(18, 0, -58), tes=(0, -2, 0), gor=SALE, gol=GOMITO, tl=0, tr=46), tiro(.17 * k, (-.02, -.68, .12), .55, (.05, -1, .02), (-.16, 0, 1), bac=(.0, .075, -.475), bacr=(5, 0, -54), pet=(7, 0, -72), tes=(-1, -6, 2), gor=TIRA_, tr=54), tiro(.24 * k, (-.045, -.70, .15), .705, (.06, -1, .015), (-.12, 0, 1), bac=(.0, .085, -.485), pet=(3, 0, -80), tes=(-1, -9, 2)),
        tiro(.35 * k, (-.050, -.70, .15), .730, (.06, -1, .015), (-.12, 0, 1), bac=(.0, .090, -.487), pet=(2, 0, -83), tes=(-1, -10, 2)), lascia(.385 * k), punta(.38 * k, (-.055, -.735, .13), (.04, -1, -.08), (-.16, 0, 1), pet=(3, 0, -90), bac=(.0, .10, -.480), sl=(-3, 12)), APERTA(.46 * k - .06), punta(.55 * k, (-.03, -.71, .08), (.03, -.93, -.36), (-.18, -.3, .95), pet=(5, 0, -86), tes=(-1, -4, 0), bac=(.0, .08, -.470)), T(.56 * k, md=(-.190, .145, .140), lama=(.78, -.10, .60), due=0, pugnor=.2),
        *prende(.62 * k, .85 * k), punta(.74 * k, (.06, -.58, -.04), (.0, -.90, -.44), (-.36, -.3, .9), bac=(.0, .06, -.330), pet=(17, 0, -52), bacr=(12, 0, -36), tr=24)],
        [Passo(.0, .10 * k, .14, -.52, 4, .05, .7), Passo(.72 * k, .92 * k, *PG['l'], .05, .5)], [Passo(.02 * k, .15 * k, -.13, .42, -34, .04, .3), Passo(.62 * k, .82 * k, *PG['r'], .05, .5)], [(0, .35 * k), (.87 * k, 9)], [(.35 * k, 'colpo'), (.10 * k, 'passo')], coda=.50)
    # Raffica (0,65 s, cinque frecce da 0,30 ogni 0,05): basso e largo, la mano non lascia mai la corda più di un battito e l'arco apre il ventaglio
    k = 1 / .65; V5 = [0, -1, 1, -2, 2]; P = [tiro(.10 * k, (.05, -.60, .04), .40, bac=(.0, .02, -.290), bacr=(9, 0, -46), pet=(12, 2, -62), tes=(-1, -4, 0), gor=SALE, gol=GOMITO, tl=0, tr=10), tiro(.21 * k, (-.02, -.69, .10), .64, (.05, -1, .0), (-.45, 0, .9), bac=(.0, .035, -.330), pet=(7, 4, -74), tes=(-1, -9, 2))]
    for i, g in enumerate(V5):
        t = .30 + .05 * i; mi = lambda y, z=.0: (.05 + .16 * y / 2, -1, z); w = V5[i + 1] if i < 4 else g; P.append(tiro(t * k, (-.03 + .02 * g, -.695, .10), .67, mi(g), (-.45, 0, .9), pet=(7, 4, -76 - 2.5 * g), bac=(.004 * g, .035 + .006 * i, -.332)))
        P.append(tiro((t + .025) * k, (-.03 + .01 * (g + w), -.710, .092), .42, mi((g + w) / 2, -.02), (-.47, 0, .9)) if i < 4 else lascia((t + .035) * k))
    P += [punta(.535 * k, (.0, -.72, .08), (.10, -1, -.08), (-.48, 0, .9), pet=(8, 3, -84), sl=(-2, 10)), APERTA(.61 * k - .06), punta(.68 * k, (.02, -.66, .02), (.03, -.93, -.36), (-.40, -.1, .9), bac=(.0, .04, -.300), pet=(12, 0, -66), tes=(0, 0, 0)), *prende(.69 * k, .93 * k), punta(.84 * k, (.07, -.57, -.04), (.0, -.90, -.44), (-.38, -.3, .9), pet=(18, 0, -50), bac=(.0, .05, -.250))]
    ab('raffica', .65, P, [Passo(.0, .14 * k, .19, -.58, 8, .05, .7), Passo(.78 * k, .96 * k, *PG['l'], .05, .5)], [Passo(.08 * k, .22 * k, -.17, .26, -64, .04, .6), Passo(.88 * k, 1.06 * k, *PG['r'], .04, .5)], [(0, .30 * k), *[((.325 + .05 * i) * k, (.35 + .05 * i) * k) for i in range(4)], (.97 * k, 9)], [((.30 + .05 * i) * k, 'colpo') for i in range(5)] + [(.14 * k, 'passo')], coda=.50)
    # Cielo di Frecce (0,60 s, parte a 0,45): il corpo si carica basso, poi si apre tutto verso l'alto
    k = 1 / .60; C = (.05, -.52, .85); S = (-.16, .84, .53)
    ab('cielo_frecce', .60, [tiro(.12 * k, (.06, -.50, -.08), .34, (.0, -.80, -.45), (-.30, -.4, .85), bac=(.0, .02, -.360), bacr=(16, 0, -44), pet=(27, 0, -56), tes=(-4, -2, 0), gor=SALE, gol=GOMITO, tl=0, tr=16), tiro(.26 * k, (.03, -.56, .36), .54, (.04, -.70, .70), (-.18, .7, .7), bac=(.0, .05, -.150), bacr=(-2, 0, -52), pet=(-12, 0, -68), tes=(-20, -4, 0), sl=(6, 4), gor=TIRA_), tiro(.36 * k, (-.02, -.475, .55), .690, C, S, bac=(.0, .055, -.115), bacr=(-7, 0, -56), pet=(-24, 0, -76), tes=(-34, -6, 2), sl=(10, 4), tr=0),
        tiro(.45 * k, (-.025, -.48, .56), .715, C, S, bac=(.0, .055, -.110), pet=(-25, 0, -78), tes=(-35, -7, 2)), T(.49 * k, md=(-.30, .12, .30), lama=(-.40, .50, .70), gor=TIRA_, **ARR), punta(.485 * k, (-.015, -.585, .735), (.04, -.55, .80), S, pet=(-26, 0, -84), sl=(12, 10)), T(.60 * k, md=(-.33, .22, .32), lama=(-.35, .10, .90), pugnor=.2, due=0), punta(.66 * k, (.0, -.54, .42), (.04, -.80, .52), (-.18, .5, .85), bac=(.0, .055, -.130), pet=(-18, 0, -78), tes=(-30, -4, 0), sl=(6, 4)), T(.69 * k, md=(-.36, .20, .10), due=0),
        punta(.82 * k, (.06, -.62, .06), (.02, -.96, -.20), (-.30, 0, 1), pet=(8, 0, -58), tes=(-6, 0, -2), bac=(.0, .05, -.200), bacr=(6, 0, -42), sl=(0, 0)), *prende(.76 * k, 1.0 * k)],
        [Passo(.02, .16 * k, .13, -.44, 2, .05, .7), Passo(.84 * k, .98 * k, *PG['l'], .04, .5)], [], [(0, .45 * k), (1.0 * k, 9)], [(.45 * k, 'colpo'), (.16 * k, 'passo')], coda=.55)
    # Occhio di Falco (0,5 s, al massimo a 0,35): due dita della destra passano davanti agli occhi e la testa si pianta sul bersaglio
    k = 2.
    ab('occhio_falco', .50, [T(.12 * k, bac=(.0, .04, -.190), bacr=(6, 0, -40), pet=(6, 0, -50), tes=(5, -2, -16), md=(-.02, -.40, .02), lama=(.60, -.45, .66), due=0, pugnor=.30, gor=(-.85, .10, -.45), ml=(.22, -.44, -.22), lamas=(-.25, -.62, .74), taglio=(.10, -.80, -.62), terra=1, gol=(.80, .40, -.40)), T(.22 * k, md=(.03, -.27, .24), lama=(.86, -.30, .42), tes=(2, -3, -10)), T(.35 * k, md=(-.17, -.24, .245), lama=(.70, -.50, .50), gor=(-.95, .0, -.10), pugnor=.22, bac=(.0, .035, -.165), pet=(2, 0, -56), tes=(-5, -5, 2), ml=(.20, -.50, -.20)), T(.48 * k, md=(-.33, -.24, .20), lama=(.35, -.55, .75), pugnor=.30, tes=(-5, -4, 2)), T(.60 * k, md=(-.36, -.30, .0), lama=(-.05, -.20, .97), pugnor=.5, tes=(-3, 0, 0), pet=(11, 0, -46)), T(.76 * k, **{**GUARDIA, 'due': .8})],
        [], [], [(.74 * k, 9)], [(.35 * k, 'colpo')])
    # Respiro del Vento (0,5 s, al massimo a 0,35): il petto si riempie, la destra sale dal ventre e si apre di lato col palmo in fuori, l'arco scende largo
    ab('respiro_vento', .50, [T(.13 * k, bac=(.0, .02, -.300), bacr=(12, 0, -36), pet=(22, 0, -44), tes=(8, 0, -4), md=(-.10, -.34, -.38), lama=(.75, -.60, .10), due=0, pugnor=.25, gor=(-.80, .45, -.40), ml=(.22, -.40, -.32), lamas=(-.15, -.75, .64), taglio=(.10, -.64, -.76), terra=1, gol=(.80, .40, -.40)), T(.25 * k, md=(-.14, -.40, .02), lama=(.60, -.30, .74), pugnor=.08, bac=(.0, .03, -.170), pet=(4, 0, -40), tes=(-2, 0, -2), ml=(.36, -.36, -.26), lamas=(.0, -.66, .75), taglio=(.36, -.72, -.60), gol=(.20, .70, -.70)), T(.35 * k, md=(-.53, -.10, .20), lama=(-.20, -.10, .97), gor=(-.80, .40, -.45), bac=(.0, .025, -.085), bacr=(-2, 0, -34), pet=(-10, 0, -36), tes=(-12, 0, 0), ml=(.46, -.24, -.24), lamas=(.12, -.64, .76), taglio=(.62, -.58, -.50), sr=(8, 0), sl=(8, 0)), T(.47 * k, md=(-.55, -.05, .15), pet=(-9, 0, -36), tes=(-10, 0, 0)), T(.60 * k, md=(-.38, -.26, -.08), lama=(-.10, -.10, .97), pugnor=.4, pet=(9, 0, -36), tes=(-2, 0, 0), bac=(.0, .04, -.190), sr=(0, 0), sl=(0, 0)), T(.78 * k, **{**GUARDIA, 'due': .8})],
        [], [], [(.76 * k, 9)], [(.35 * k, 'colpo')])
MIE = ('fermo', 'guardia', 'cammina', 'corre', 'attacco', 'freccia_', 'raffica', 'cielo_', 'occhio_', 'respiro_')
def ritocca(M):
    m = M['colpito_forte']; tt, vv = m.can['bac']; m.can['bac'] = (tt, [V(v[0], v[1] * (.55 if v[1] > 0 else 1), v[2] - (.05 if v[1] > .05 else 0)) for v in vv])      # la guardia è più lunga di prima: il busto arretra meno, o il piede davanti si staccherebbe
    pu_ritocca(M); per = lambda F, *x: {k: F[k] for k in x}
    for n, m in M.items():
        if not hasattr(m, 'can') or n.startswith(MIE): continue
        # dovunque il corpo è dei pugnali l'arco resta lungo il fianco: il pugno sinistro va in fuori, lontano dalle gambe, e la destra è una mano vuota
        for k, v in (('due', 0.), ('pugnor', .5), ('pugno', 1.), ('terra', .7)): m.can[k] = ([0.], [V(v)])
        if n.startswith(('arresto', 'ferma_')):
            g = n.endswith('g'); F = GUARDIA if g else FERMO; q = 1. if n.startswith('arresto') else .5; V_ = lambda k, *d: tuple(V(*F[k]) + V(*d) * q)
            pu.braccia(m, [T(0, md=(-.36, .02, -.36), lama=(.10, -.90, .30), ml=(.39, -.08, -.40), lamas=(-.10, -.76, .64)), T(.30, md=V_('md', -.10, .04, .06), ml=V_('ml', .10, -.02, .06)), T(.58, md=V_('md', -.04, -.02, .02), ml=V_('ml', .04, -.04, .02), lama=F['lama'], lamas=F['lamas']), T(1., md=F['md'], lama=F['lama'], ml=F['ml'], lamas=F['lamas'])], gor=F['gor'], gol=F['gol'])
            m.can['taglio'] = ([0., .58 * m.durata], [V(.32, -.60, -.72), V(*F['taglio'])])
            if g: m.can['due'] = ([0., .60 * m.durata, .85 * m.durata], [V(0.), V(0.), V(1.)]); m.can['terra'] = ([0., .6 * m.durata], [V(.7), V(1.)]); m.corda = [(.86, 9)]
        elif n.startswith('colpito'):      # la freccia resta fra le dita e la corda si allenta: arco e mani seguono il petto, si aprono un poco col colpo e tornano sulla mira
            f = m.can['bac'][0][-1] / m.durata; G0 = mv.eul(V(*GUARDIA['pet'])); forza = 1.3 if n == 'colpito_forte' else 1.; posa, mira = [], []
            for t, a in ((0, 0), (.22, 1), (.50, .8), (.80, .3), (f, 0)):
                R = mv.eul(m._v('pet', np.array([t * m.durata]))[0]) @ G0.T if a else np.eye(3); a *= forza; g = {k: V(*GUARDIA[k]) for k in ('md', 'ml', 'lama', 'lamas', 'taglio')}
                posa.append(T(t, md=R @ (g['md'] + V(-.10, .06, -.03) * a), ml=R @ (g['ml'] + V(.06, .05, -.04) * a), lama=R @ g['lama'], lamas=norm(R @ (g['lamas'] + V(.12, -.10, .0) * a)))); mira.append(R @ g['taglio'])
            pu.braccia(m, posa, gor=GUARDIA['gor'], gol=GUARDIA['gol']); tt = [t * m.durata for t, _ in posa]; m.can['taglio'] = (tt, mira); m.can['terra'] = ([0.], [V(1.)]); m.can['due'] = ([0., .10 * m.durata, .8 * f * m.durata, f * m.durata], [V(1.), V(.5), V(.5), V(1.)]); m.corda = [(0, .02), (.96 * f, 9)]
        else:
            m.can['taglio'] = ([0.], [V(.22, -.58, -.78)])
            if n in ('schivata', 'salto'): m.corda = [(0, .01)]
        if n in ('schivata', 'salto', 'saluto'): m.can['lamas'] = ([0.], [V(-.05, -.80, .60) @ mv.eul(m._v('pet', np.array([0.]))[0])])
def tutte():
    for k in ('FERMO', 'GUARDIA', 'PG', 'PF', 'STA', 'cammina', 'corre', 'colpi', 'ritocca', 'riposo', 'allerta'): setattr(pu, k, globals()[k])      # restano al loro posto: i passi si calcolano dopo, quando si campiona
    R0 = mv.Registrata
    def registrata(nome, *a, **k):      # morendo l'arco si distende per terra, lungo il corpo
        if nome == 'morte': k['mondo'] = {**k['mondo'], 'lamas': [(0, (-.05, -.94, .33)), (.45, (-.05, -.94, .33)), (.62, (.05, -.85, .50)), (.74, (.12, -.985, .10)), (1, (.12, -.985, .10))]}
        return R0(nome, *a, **k)
    mv.Registrata = registrata
    sposta, mv.SPOSTA = mv.SPOSTA, {k: (0, 0, 0) for k in mv.SPOSTA}      # tirando non si avanza: i passi sono solo dell'arciere
    try: M = pu.tutte()
    finally: mv.SPOSTA, mv.Registrata = sposta, R0
    for m in M:
        if m.nome == 'guardia': m.corda = [(0, 9)]
        if not m.nome.startswith('attacco'): m.arriva = (.040, .86)      # solo nei cinque tiri il braccio dell'arco si distende del tutto
    return M
