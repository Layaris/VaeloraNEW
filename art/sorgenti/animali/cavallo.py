"""Destriero del Sole: cavallo d'oro, criniera e coda chiare, balza bianca con il segno del sole in fronte.
Uso: python cavallo.py <cartella di lavoro> [argilla | tutto]     poi: node finisci.mjs <cartella di lavoro> cavallo"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from corpo import *

# ------------------------------------------------------------------ ossa (lato sinistro). Al garrese 1,55 m.
TO, TF, TU = V(0, 2.03, .955), unita(V(0, -.80, .60)), unita(V(0, .60, .80))       # testa: nuca, verso del muso, verso della fronte
KT = .97
def H(x, u, f): return V(x * KT * 1.06, 0, 0) + TO + TU * u * KT + TF * f * KT
G = [('corpo', None, (0, 1.18, 0)), ('bacino', 'corpo', (0, 1.30, -.28)), ('torace', 'corpo', (0, 1.25, .12)),
     ('coscia_s', 'bacino', (.13, 1.22, -.50)), ('gamba_s', 'coscia_s', (.175, .97, -.36)), ('stinco_s', 'gamba_s', (.155, .605, -.775)), ('piede_s', 'stinco_s', (.150, .205, -.745)), ('zoccolo_s', 'piede_s', (.150, .090, -.685)),
     ('coda1', 'bacino', (0, 1.42, -.78)), ('coda2', 'coda1', (0, 1.33, -.92)), ('coda3', 'coda2', (0, 1.08, -.99)), ('coda4', 'coda3', (0, .80, -1.01)),
     ('spalla_s', 'torace', (.09, 1.40, .36)), ('braccio_s', 'spalla_s', (.150, 1.10, .62)), ('avambraccio_s', 'braccio_s', (.155, .93, .42)), ('canna_s', 'avambraccio_s', (.148, .52, .450)), ('pastoia_s', 'canna_s', (.144, .205, .437)), ('unghia_s', 'pastoia_s', (.144, .090, .492)),
     ('collo1', 'torace', (0, 1.32, .50)), ('collo2', 'collo1', (0, 1.57, .68)), ('collo3', 'collo2', (0, 1.80, .81)), ('testa', 'collo3', (0, 1.975, .915)), ('mascella', 'testa', tuple(H(0, -.10, .10))), ('orecchio_s', 'testa', tuple(H(.045, .035, .00))), ('ciuffo', 'testa', tuple(H(0, .05, .02))),
     ('crine1', 'collo1', (0, 1.62, .44)), ('crine2', 'collo2', (0, 1.84, .60)), ('crine3', 'collo3', (0, 2.03, .76)), ('sella', 'corpo', (0, 1.50, .06))]
SK = Ossa(G)

def base(y, x):
    """Assi di un muscolo inclinato: y = verso della lunghezza, x = lato."""
    y = unita(V(*y)); x = V(*x); x = unita(x - y * (x @ y)); return np.stack([x, y, np.cross(x, y)])
def volume():
    F = Forma(); f, u, t = F.fuso, F.uovo, F.tubo
    # tronco: groppa piena, rene corto, torace profondo, ventre che sale verso il fianco
    t([('bacino', (0, 1.235, -.80), (.105, .150)), ('bacino', (0, 1.255, -.62), (.215, .245)), ('bacino', (0, 1.250, -.42), (.250, .268)), ('corpo', (0, 1.180, -.16), (.272, .272)), ('corpo', (0, 1.118, .10), (.295, .328)), ('torace', (0, 1.115, .34), (.272, .368)), ('torace', (0, 1.150, .53), (.215, .318)), ('torace', (0, 1.150, .665), (.140, .215))], .06, 6)
    f('torace', (0, 1.435, .16), (0, 1.480, .36), (.050, .07), (.055, .075), .09); f('torace', (0, 1.48, .36), (0, 1.44, .52), (.055, .075), (.06, .09), .09)                      # garrese
    f('corpo', (.055, 1.41, -.42), (.065, 1.375, .12), (.045, .035), (.045, .035), .06)                                                                                     # muscoli lungo la schiena
    u('bacino', (.120, 1.345, -.50), (.130, .155, .225), .05); u('bacino', (.10, 1.36, -.66), (.085, .11, .13), .06)                                                         # groppa divisa in due
    u('torace', (.080, 1.075, .695), (.088, .115, .075), .05); f('torace', (.055, .93, .60), (.05, .84, .36), (.07, .06), (.08, .05), .09)                                    # petto
    # collo: largo alla base, cresta arcuata, gola asciutta
    t([('collo1', (0, 1.270, .47), (.175, .315)), ('collo1', (0, 1.455, .610), (.140, .268)), ('collo2', (0, 1.650, .725), (.112, .218)), ('collo3', (0, 1.830, .815), (.092, .172)), ('collo3', (0, 1.945, .880), (.078, .130)), ('testa', (0, 1.980, .935), (.066, .098))], .06, 6)
    t([('collo1', (0, 1.54, .40), (.036, .05)), ('collo1', (0, 1.72, .50), (.034, .05)), ('collo2', (0, 1.895, .625), (.032, .048)), ('collo3', (0, 2.030, .775), (.030, .044)), ('testa', (0, 2.050, .900), (.026, .036))], .07, 5)                     # cresta
    f('collo1', (.125, 1.20, .64), (.070, 1.70, .87), (.050, .065), (.036, .05), .07); f('collo2', (.105, 1.42, .52), (.066, 1.84, .76), (.045, .08), (.034, .055), .07)          # fasce del collo
    # testa: fronte larga, canna dritta, guancia tonda, muso fine
    h = lambda o, a, b, ra, rb, k=.02, op=1: f(o, H(*a), H(*b), ra, rb, k, op); e = lambda o, c, r, k=.02, op=1: u(o, H(*c), r, k, op, np.stack([V(1, 0, 0), TU, TF]))
    t([('testa', H(0, -.035, -.01), (.058, .070)), ('testa', H(0, -.045, .09), (.080, .080)), ('testa', H(0, -.050, .19), (.074, .076)), ('testa', H(0, -.050, .32), (.052, .062)), ('testa', H(0, -.052, .44), (.043, .050)), ('testa', H(0, -.058, .535), (.045, .046)), ('testa', H(0, -.068, .582), (.034, .032))], .02, 6)
    e('mascella', (.040, -.140, .105), (.040, .092, .102), .022); h('mascella', (.030, -.150, .17), (.018, -.112, .46), (.026, .030), (.020, .018), .025); e('mascella', (0, -.108, .500), (.030, .020, .040), .025); e('testa', (0, -.088, .562), (.034, .018, .026), .022)
    h('testa', (.066, -.064, .20), (.047, -.066, .36), (.010, .012), (.008, .010), .014); e('testa', (.066, -.016, .150), (.022, .017, .040), .016); h('testa', (0, .010, .08), (0, -.016, .50), (.020, .010), (.012, .006), .035)   # cresta della guancia, arcata, canna del naso
    e('testa', (.040, -.046, .545), (.018, .026, .032), .014); e('testa', (.056, -.044, .556), (.009, .012, .019), .008, -1); h('testa', (.062, -.093, .60), (.052, -.097, .480), (.011, .0028), (.010, .0022), .005, -1); e('testa', (.0835, -.036, .158), (.012, .0155, .022), .008, -1)   # narice, bocca, orbita
    a, b = H(.043, .024, .012), H(.0525, .116, -.056); L = unita(V(.80, 0, 0) + TF * .35); F.tubo([('orecchio_s', a + (b - a) * q, (w, s)) for q, w, s in ((-.10, .020, .018), (.25, .030, .017), (.62, .024, .012), (.88, .012, .008), (1., .006, .006))], .010, 6, L)
    fr = unita(np.cross(b - a, L)); fr = fr if fr[2] > 0 else -fr
    for q0, q1 in zip(np.linspace(.14, .72, 9)[:-1], np.linspace(.14, .72, 9)[1:]): F.fuso('orecchio_s', a + (b - a) * q0 + fr * .016, a + (b - a) * q1 + fr * .011, (.018, .014), (.014, .011), .004, -1, L)
    # zampa davanti
    f('spalla_s', (.125, 1.38, .37), (.170, 1.11, .58), (.060, .120), (.092, .108), .045); f('braccio_s', (.165, 1.11, .58), (.160, .94, .43), (.076, .098), (.064, .092), .06); u('braccio_s', (.150, 1.09, .40), (.066, .145, .125), .03)
    t([('avambraccio_s', (.155, .97, .425), (0.0704, 0.0994)), ('avambraccio_s', (.153, .82, .440), (0.0616, 0.0821)), ('avambraccio_s', (.149, .64, .450), (0.0407, 0.0475)), ('canna_s', (.148, .545, .454), (0.0440, 0.0475)), ('canna_s', (.147, .485, .452), (0.0407, 0.0443)), ('canna_s', (.146, .430, .444), (0.0297, 0.0367)), ('canna_s', (.145, .300, .438), (0.0270, 0.0356)), ('pastoia_s', (.144, .205, .440), (0.0352, 0.0410)), ('pastoia_s', (.144, .145, .466), (0.0297, 0.0324)), ('unghia_s', (.144, .092, .490), (0.0418, 0.0464))], .022, 5)
    f('avambraccio_s', (.178, .93, .47), (.166, .72, .475), (.026, .034), (.014, .018), .025); f('canna_s', (.145, .46, .415), (.144, .22, .405), (.013, .012), (.015, .014), .012); u('pastoia_s', (.144, .190, .404), (.022, .026, .020), .016)
    # zampa dietro: coscia larga, garretto secco
    f('coscia_s', (.125, 1.24, -.48), (.168, 1.00, -.37), (.125, .200), (.090, .112), .045); f('coscia_s', (.115, 1.25, -.72), (.150, .92, -.60), (.092, .118), (.066, .082), .045); u('gamba_s', (.165, .955, -.36), (.055, .085, .065), .08)
    t([('gamba_s', (.168, .985, -.42), (0.0792, 0.1296)), ('gamba_s', (.166, .835, -.545), (0.0616, 0.0950)), ('gamba_s', (.160, .705, -.680), (0.0396, 0.0540)), ('stinco_s', (.156, .625, -.760), (0.0396, 0.0562)), ('stinco_s', (.154, .540, -.775), (0.0363, 0.0497)), ('stinco_s', (.153, .450, -.768), (0.0292, 0.0410)), ('stinco_s', (.151, .310, -.755), (0.0281, 0.0389)), ('piede_s', (.150, .205, -.742), (0.0363, 0.0432)), ('piede_s', (.150, .145, -.712), (0.0308, 0.0335)), ('zoccolo_s', (.150, .092, -.688), (0.0418, 0.0464))], .022, 5)
    u('stinco_s', (.156, .652, -.822), (.017, .036, .022), .025); f('gamba_s', (.150, .80, -.66), (.156, .67, -.80), (.016, .020), (.011, .013), .03); u('piede_s', (.150, .190, -.782), (.022, .026, .020), .016)
    # muscoli sopra il corpo, uniti con pieghe strette: sono i solchi tra l'uno e l'altro a farlo sembrare vivo
    f('spalla_s', (.150, 1.37, .33), (.185, 1.13, .60), (.050, .062), (.062, .080), .020); u('braccio_s', (.198, 1.15, .40), (.052, .125, .100), .020, 1, base((0, 1, -.55), (1, 0, 0)))       # spalla e tricipite
    f('collo1', (.132, 1.25, .665), (.082, 1.74, .865), (.056, .055), (.034, .038), .018)                                                                                                    # fascia del collo
    u('bacino', (.165, 1.300, -.47), (.095, .115, .170), .024); u('coscia_s', (.172, 1.110, -.615), (.062, .200, .092), .022, 1, base((0, 1, -.12), (1, 0, 0))); u('coscia_s', (.176, 1.085, -.41), (.064, .150, .092), .022, 1, base((0, 1, -.25), (1, 0, 0)))      # groppa, coscia dietro e davanti
    f('coda1', (0, 1.44, -.76), (0, 1.32, -.915), (.046, .046), (.026, .026), .05); return F
ASSI = (asse([(0, .11, .0055), (.11, .34, .0085)]), asse([(.06, .72, .0085), (.72, 1.52, .0125), (1.52, 2.30, .0062)]), asse([(-.98, -.62, .0100), (-.62, .38, .0125), (.38, .96, .0100), (.96, 1.52, .0060)]))

OCCHIO, SGUARDO = H(.0645, -.0365, .158), unita(V(.86, 0, 0) + TU * .34 + TF * .20)
def zoccoli():
    """Zoccolo vero: corona, parete inclinata, suola piana a terra."""
    R = []; a = np.arange(12) * 2 * np.pi / 12
    for osso, x, z0, z1 in (('unghia_s', .144, .492, .525), ('zoccolo_s', .150, -.686, -.652)):
        sez = lambda y, z, w, l: np.stack([x + w * np.sin(a) * (1 - .10 * (np.cos(a) < -.6)), 0 * a + y, z + l * np.cos(a) * np.where(np.cos(a) < 0, .86, 1)], 1)
        P, F = anelli([sez(.104, z0 - .003, .036, .040), sez(.092, z0, .0435, .0485), sez(.046, (z0 + z1) / 2, .050, .058), sez(.0, z1, .0565, .067)]); R.append((P, F, osso, 2))
    return R
def pezzi(): P, F = palla(OCCHIO, (.0225, .0225, .0225), SGUARDO, 12, 5, .55); return zoccoli() + [(P, F, 'testa', 1)]

def verso(p, n, w):
    b = lambda *a: sum(w[:, SK.ix[x + l]] for x in a for l in (('_s', '_d') if x + '_s' in SK.ix else ('',)))[:, None]; te = b('testa', 'mascella', 'orecchio'); gz = b('avambraccio', 'canna', 'pastoia', 'unghia', 'stinco', 'piede', 'gamba', 'zoccolo')
    d = V(0, -.55, -1.) + V(0, -.8, 0) * (1 - np.abs(n[:, 1:2])); d = d * (1 - gz) + V(0, -1, -.1) * gz; cl = b('collo1', 'collo2', 'collo3'); d = d * (1 - cl) + V(0, -.8, -.7) * cl; return d * (1 - te) - TF * te - TU * te * .25

ORO, SCURO, CHIARO, BIANCO, MUSO = map(tinta, ('#6f5130', '#37251a', '#977648', '#c9bba2', '#2a211e'))
def sole(p):
    """Il segno in fronte: disco con raggi storti che si allunga in una lista fino al naso."""
    q = p - TO; x, f, u = np.abs(q[:, 0]), q @ TF, q @ TU; r = np.hypot(x * 1.0, f - .225); a = np.arctan2(x, f - .225); R = .027 + .017 * np.clip(np.cos(a * 8), 0, 1) ** 1.5; s = gradino(R + .003, R - .003, r); li = gradino(.004, -.002, x - (.0105 + .004 * np.sin(f * 21) - .010 * gradino(.40, .52, f))) * gradino(.23, .26, f) * gradino(.54, .50, f); return np.maximum(s, li) * gradino(-.045, -.02, u)
def colora(p, n, w, tp, ex, A, ao):
    b = lambda *a: sum(w[:, SK.ix[x + l]] for x in a for l in (('_s', '_d') if x + '_s' in SK.ix else ('',))); N1, N2 = RUM.nuvole(p * 5, 3) - .5, RUM2.nuvole(p * 34, 3) - .5; te = b('testa', 'mascella')
    su = n[:, 1]; col = np.tile(ORO, (len(p), 1)); col = mescola(col, CHIARO, np.clip(.26 - .72 * su + .40 * N1, 0, .80)); col = mescola(col, SCURO, np.clip(gradino(.25, .95, su) * .58 + .30 * N1, 0, .7)); pom = gradino(.52, .68, RUM2.nuvole(p * 13, 2)) * gradino(.80, .95, p[:, 1]) * gradino(.4, 0, te); col = mescola(col, CHIARO, pom * .42)      # pomellature: lune chiare sui fianchi
    col = col * (.78 + .42 * A[:, None]) * (1 + .22 * N2[:, None]) * (.90 + .22 * RUM.nuvole(p * 15 + 3, 2)[:, None]); ps = pelo_steso(p, np.tile(V(0, 1, 0), (len(p), 1)), 150., .05, 7); al = p[:, 1] + .10 * N2 + .08 * N1 + .07 * (ps - .5); av = p[:, 2] > 0; col = mescola(col, SCURO * .55 * (.75 + .5 * A[:, None]), gradino(.86, .50, al) * .90)      # zampe brune
    q0 = np.where(av, .225, .285); bal = gradino(q0 + .055, q0 - .045, al) * (.80 + .2 * A); col = mescola(col, BIANCO * (.66 + .40 * A[:, None]), bal); fa = gradino(.21, .02, p[:, 1] + .10 * N2) * np.clip(.35 + 1.6 * RUM2.nuvole(p * 22, 3) - .5, 0, 1); col = mescola(col, tinta('#6b553c'), fa * .75)      # calze sfumate nel pelo, sporche in basso
    t1 = unita(np.cross(n, V(.3, .1, 1.))); t2 = np.cross(n, t1); cu = sum(CAM(p + d * h) + CAM(p - d * h) for d, h in ((t1, .040), (t2, .040))) / .14 + te * sum(CAM(p + d * .013) + CAM(p - d * .013) for d in (t1, t2)) / .10; cu = (cu - np.median(cu)) * (1 - te * .5)
    col = mescola(col, SCURO * .62, np.clip(-cu * 2.3, 0, .46) * (1 - bal)); col = mescola(col, CHIARO * 1.08, np.clip(cu * 1.3, 0, .34) * (1 - bal))                                      # solchi scuri, muscoli chiari
    q = p - TO; f, u = q @ TF, q @ TU; mu = te * gradino(.30, .53, f + .10 * N2 + .02 * (A - .5)); col = mescola(col, MUSO * (.75 + .5 * A[:, None]), mu * .92); col = mescola(col, SCURO * .8, te * gradino(.060, .028, np.linalg.norm(p * [1, 1, 1] - OCCHIO, axis=1)) * .75); seg = sole(p) * te; col = mescola(col, BIANCO, seg); col = mescola(col, tinta('#c79a86'), seg * gradino(.48, .54, f) * .8); ruv = .50 + .10 * (1 - A) + .12 * bal + .12 * seg; ruv = np.where(mu > .5, .44, ruv)
    nar = te * gradino(.024, .012, np.linalg.norm((p - H(.056, -.044, .556)), axis=1)); col = mescola(col, tinta('#1c1210'), nar); boc = te * gradino(.007, .002, np.abs(u + .098)) * (f > .47) * (np.abs(p[:, 0]) > .02); col = mescola(col, tinta('#2a1c18'), boc * .8); oc = b('orecchio') * gradino(.35, .75, n @ unita(TU * .3 + TF * .9)); col = mescola(col, SCURO * .55, oc * .8); quanto = (1 - .7 * mu) * (1 - .4 * te)
    z = tp == 2; k = np.sin(p[:, 1] * 330 + 6 * N2) * .5 + .5; col[z] = (mescola(np.tile(tinta('#5d4a3a'), (len(p), 1)), tinta('#9a8266'), np.clip(p[:, 1] / .10 + .5 * N2, 0, 1)) * (.86 + .16 * k[:, None]))[z]; ruv[z] = .46; quanto[z] = .15
    z = tp == 1
    if z.any():
        v = unita(p[z] - OCCHIO); a = np.arccos(np.clip(v @ SGUARDO, -1, 1)); l = unita(np.cross(V(0, 1, 0), SGUARDO)); s = np.cross(SGUARDO, l); pu = np.hypot((v @ l) / .52, (v @ s) / .30); c = mescola(np.tile(tinta('#5a2f12'), (z.sum(), 1)), tinta('#a8662a'), gradino(.2, -.5, v @ s) * .8); c = mescola(c, V(.012, .009, .010), gradino(1.08, .92, pu)); c = mescola(c, V(.03, .02, .018), gradino(.74, .84, a)); lu = np.arccos(np.clip(v @ unita(SGUARDO + s * .42 + l * .22), -1, 1)); col[z] = mescola(c, V(1, .98, .94), gradino(.17, .09, lu)); ruv[z] = .06; quanto[z] = 0
    return np.clip(col, 0, 1), np.clip(ruv, .05, 1), 0 * ruv, quanto
PELO = (340., .038, .0013)
def rilievo(p, n, w, tp, ex):
    """Vene del muso e delle zampe, costole appena accennate, pieghe del collo."""
    te = w[:, SK.ix['testa']] + w[:, SK.ix['mascella']]; to = w[:, SK.ix['corpo']] + w[:, SK.ix['torace']]; v = np.abs(RUM.nuvole(p * 11, 2) - .5); co = np.sin((p[:, 2] + .22 * (p[:, 1] - 1.1)) * 88) * gradino(.95, 1.05, p[:, 1]) * gradino(1.36, 1.24, p[:, 1]) * gradino(-.26, -.14, p[:, 2]) * gradino(.24, .12, p[:, 2]); return (tp == 0) * (.0016 * gradino(.030, .004, v) * (te * .8 + gradino(.95, .80, p[:, 1]) * .6) + .0020 * co * to + .0008 * RUM2.nuvole(p * 60, 2))
def zone(c, n, o):
    b = o[:-2] if o[-2:] in ('_s', '_d') else o
    if b == 'orecchio': return 30 + (n @ unita(TU * .3 + TF * .9) > .1)
    if b in ('testa', 'mascella'): return 10
    if b in ('avambraccio', 'canna', 'pastoia', 'unghia'): return 20 + (c[0] > np.interp(c[1], (.09, .5, .95), (.144, .148, .155)))
    if b in ('gamba', 'stinco', 'piede', 'zoccolo'): return 22 + (c[0] > np.interp(c[1], (.09, .6, .95), (.150, .156, .168)))
    return 25 if n[0] < -.35 and c[1] < 1.12 and c[0] > .04 else 0
LENTI = [(H(0, -.06, .20), 1.9, .46)]
VISTE = [((3.6, 1.5, .2), (0, 1.08, .18), 52), ((2.4, 1.75, 3.2), (0, 1.12, .2), 52), ((-2.2, 1.9, -3.2), (0, 1.1, 0), 52), ((.05, 1.55, 4.2), (0, 1.15, .3), 52), ((1.15, 1.95, 1.75), H(0, -.05, .22), 60), ((.25, 1.95, 2.55), H(0, -.05, .22), 60)]
SIGMA = {'': .040, 'testa': .012, 'mascella': .012, 'orecchio': .006, 'canna': .014, 'pastoia': .010, 'unghia': .006, 'stinco': .016, 'piede': .010, 'zoccolo': .006, 'avambraccio': .022, 'gamba': .030, 'coscia': .060, 'spalla': .060, 'braccio': .045, 'bacino': .06, 'corpo': .07, 'torace': .06, 'collo1': .05, 'collo2': .04, 'collo3': .035}

# ------------------------------------------------------------------ criniera, ciuffo, coda: strisce di crini
def crini(cam, W, P):
    """[(punti lungo la striscia, larghezze, verso della larghezza, colonna del quadro, tinta, pesi)]: criniera quasi tutta a destra, qualche ciocca a sinistra; ciuffo sulla fronte; coda lunga."""
    g = np.random.default_rng(11); R = []; nul = lambda: np.zeros(len(SK.ossa)); fuori = lambda q, s: q + cam.normale(q[None])[0] * (s - cam(q[None])[0])
    def cima(z, ya, yb): y = np.linspace(yb, ya, 400); d = cam(np.stack([0 * y, y, 0 * y + z], 1)); return V(0, y[np.argmax(d < 0)], z)
    # lungo la cresta: dalla nuca al garrese
    zs = np.linspace(.975, .32, 70); cr = np.array([cima(z, 1.3, 2.25) for z in zs]); lu = np.r_[0, np.cumsum(np.linalg.norm(np.diff(cr, axis=0), axis=1))]; lu /= lu[-1]; su = lambda t: np.array([np.interp(t, lu, cr[:, i]) for i in range(3)])
    def collo(q, giu):
        w = nul(); a = [SK.p[k] for k in ('testa', 'collo3', 'collo2', 'collo1')]; b = np.array([-1, *[np.interp(q[1], [a[3][1] - .02, a[2][1] + .1, a[1][1] + .12, a[0][1] + .10], [3., 2., 1., 0.])]])[1]; k = int(b); f = b - k; nomi = ('collo3', 'collo3', 'collo2', 'collo1', 'collo1'); cr_ = ('crine3', 'crine3', 'crine2', 'crine1', 'crine1')
        for n, c, x in ((nomi[k], cr_[k], 1 - f), (nomi[k + 1], cr_[k + 1], f)): w[SK.ix[n]] += x * (1 - giu); w[SK.ix[c]] += x * giu
        return w
    passo_ = [(-1, 13, .018, .48), (-1, 9, .034, .40), (1, 7, .016, .27)]
    for lato, quante, alto, lungo in passo_:                                           # ciocche: tre strisce che si stringono in una punta, ognuna lunga a modo suo
        for i in range(quante):
            t0 = np.clip((i + .5 + g.normal(0, .25)) / quante, .01, .94); L0 = lungo * (1 - .50 * gradino(.74, .94, t0)) * (.55 + .60 * np.sin(np.pi * min(t0 * 1.25 + .12, 1)) ** .8) * g.uniform(.62, 1.38); on = g.uniform(0, 6); vento = g.normal(0, .10); fulcro = None
            for j, dt in enumerate((0., -.013, .013)):
                t = np.clip(t0 + dt, .005, .995); q = su(t) + V(0, .003, 0); av = unita(su(min(t + .03, 1)) - su(max(t - .03, 0))); L = L0 * (1., .86, .74)[j] * g.uniform(.92, 1.08); via = [q]; d = unita(V(lato * 1., .10, 0))
                for k in range(1, 6): d = unita(d * .45 + V(lato * .10, -1., -.22 + vento + .20 * np.sin(on + k * 1.1)) * (.35 + .25 * k)); c = via[-1] + d * L / 5; h_ = (alto + .004 * j) * (.8 + .22 * k); c = fuori(c, h_) if cam(c[None])[0] < h_ else c; via.append(c)
                if j == 0: fulcro = np.array(via)
                else: st = np.linspace(0, .75, 6)[:, None] ** 1.3; via = [x * (1 - s_) + f_ * s_ for x, f_, s_ in zip(via, fulcro, st)]
                R.append((np.array(via), np.array([.082, .092, .085, .066, .040, .010]) * g.uniform(.85, 1.15), av, g.integers(0, 4), g.uniform(.74, 1.10), np.array([collo(via[0], x) for x in (0, .25, .5, .72, .9, 1.)])))
    for i in range(9):   # ciuffo folto che cade sulla fronte, un poco da una parte
        x = (i - 4) * .0100; q = H(x, .032, .006); via = [q]; d = unita(TU * .5 + TF * .8 + V(x * 12, 0, 0)); L = (.27 - .016 * abs(i - 5)) * g.uniform(.72, 1.12)
        for k in range(1, 6): d = unita(d * .4 + (TF * 1. - TU * .10 + V(x * 5 + .16 + g.normal(0, .07), 0, 0)) * (.3 + .3 * k)); c = via[-1] + d * L / 5; h_ = .008 + .004 * k + .002 * (i % 3); via.append(fuori(c, h_) if cam(c[None])[0] < h_ else c)
        w = [nul() for _ in range(6)]; [(z.__setitem__(SK.ix['testa'], 1 - f), z.__setitem__(SK.ix['ciuffo'], f)) for z, f in zip(w, (0, .2, .45, .7, .88, 1))]; R.append((np.array(via), np.array([.034, .046, .046, .038, .024, .006]), V(1, 0, 0), g.integers(0, 4), g.uniform(.78, 1.05), np.array(w)))
    co = np.array([SK.p['coda1'] + V(0, .02, .02), SK.p['coda1'] * .4 + SK.p['coda2'] * .6 + V(0, .035, -.02), SK.p['coda2'] + V(0, -.02, -.035), SK.p['coda3'] + V(0, 0, -.025), SK.p['coda4'], V(0, .46, -.965)]); lc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(co, axis=0), axis=1))]; asse_ = lambda s: np.array([np.interp(s, lc, co[:, i]) for i in range(3)])
    for i in range(28):   # coda: ogni striscia parte dal torso della coda e scende attorno all'asse
        a = i * 2.4; s0 = .02 + .20 * (i % 6) / 5; r = .028 + .055 * g.random(); L = lc[-1] - s0 - g.uniform(0, .26); via, w = [], []
        for k, t in enumerate(np.linspace(0, 1, 7)):
            s = s0 + L * t; c = asse_(min(s, lc[-1])); gira = V(np.sin(a), 0, np.cos(a)) * (.022 + (r * 1.15 + .012) * np.sin(np.pi * min(t * .85 + .10, 1)) ** .8); via.append(c + gira + V(.012 * np.sin(5 * t + i), 0, 0)); z = nul(); b = np.interp(s, lc[[0, 2, 3, 4]], [0, 1, 2, 3]); j = min(int(b), 2); z[SK.ix[f'coda{j + 1}']] += 1 - (b - j); z[SK.ix[f'coda{j + 2}']] += b - j; w.append(z)
        R.append((np.array(via), np.array([.044, .080, .104, .108, .090, .056, .010]), V(np.cos(a), 0, -np.sin(a)), g.integers(0, 4), -g.uniform(.80, 1.05), np.array(w)))
    return R
def dirada(R, ogni, largo, punti):
    """Da lontano: una striscia ogni tante, più larga, con meno pieghe."""
    return [(v[i], l[i] * largo, a, c, t, w[i]) for v, l, a, c, t, w in R[::ogni] for i in [np.unique(np.linspace(0, len(v) - 1, punti).round().astype(int))]]
def strisce(R, cam):
    X, NN, U, C, WW, F = [], [], [], [], [], []; o = 0; chiaro, radice, manto = tinta('#b79f77') ** 2.2, tinta('#6d5233') ** 2.2, tinta('#5a4129') ** 2.2
    for via, la, lt, col, tono, w in R:
        n = len(via); t = np.linspace(0, 1, n); av = unita(np.gradient(via, axis=0)); l = unita(np.asarray(lt) - av * (av @ np.asarray(lt))[:, None]); no = unita(np.cross(av, l)); cn = cam.normale(via, .03); vic = np.exp(-np.maximum(cam(via), 0) / .08)[:, None]; no = np.where((no * cn).sum(1, keepdims=True) < 0, -no, no); no = unita(no * .55 + cn * vic + V(0, .06, 0))
        for z in (-1, 1): X.append(via + l * (z * la / 2)[:, None]); NN.append(unita(no + l * z * .35)); U.append(np.stack([np.full(n, (col + .5 + .46 * z) / 6), .02 + .96 * t], 1)); C.append(((radice + (chiaro - radice) * gradino(0, .55, t)[:, None]) if tono > 0 else (manto + (chiaro - manto) * gradino(.10, .62, t)[:, None])) * abs(tono) * (1 - .38 * gradino(.6, 1, t))[:, None]); WW.append(w)
        for i in range(n - 1): a, b = o + i, o + n + i; F += [(a, b, b + 1), (a, b + 1, a + 1)]
        o += 2 * n
    return dict(P=np.concatenate(X), N=np.concatenate(NN), uv=np.concatenate(U), C=np.clip(np.concatenate(C), 0, 1), W=np.concatenate(WW), F=np.array(F))

if __name__ == '__main__':
    import pickle; lav, che = sys.argv[1], (sys.argv[2:] or ['tutto'])[0]; F = volume(); cam = CAM = campo(F, ASSI); P0, Q0 = cam.rete; print('rete fitta', len(Q0)); S = V(-1, 1, 1)
    if che == 'argilla':
        parti = [(dict(P=P0, F=np.vstack([Q0[:, :3], Q0[:, [0, 2, 3]]])), (.42, .33, .24))]
        for P, F_, o, t in pezzi(): parti += [(dict(P=P, F=F_), (.05, .04, .04) if t == 1 else (.2, .16, .13)), (dict(P=P * S, F=F_[:, ::-1]), (.05, .04, .04) if t == 1 else (.2, .16, .13))]
        guarda(parti, lav + '/cavallo_argilla', VISTE); sys.exit()
    P, T = meta(P0, Q0, 4700, LENTI); W = pesa(F, SK, P, T, SIGMA); nb = len(P); print('corpo', len(T) * 2); tipo = np.zeros(len(T), int); parte = tipo.copy(); extra = np.zeros((len(T), 1)); PP, TT, WW, SC = [P], [T], [W], [P.copy()]; d = np.linalg.norm(P - H(0, -.05, .22), axis=1); SC[0] = P + (P - H(0, -.05, .22)) * (.55 * gradino(.42, .25, d))[:, None]
    for i, (q, f, o, tp) in enumerate(pezzi()): w = np.zeros((len(q), len(SK.ossa))); w[:, SK.ix[o]] = 1; k = sum(map(len, PP)); PP.append(q); TT.append(f + k); WW.append(w); SC.append(q.mean(0) + (q - q.mean(0)) * (2.6 if tp == 1 else 1.) + V(0, 4 + i, 0)); tipo = np.r_[tipo, np.full(len(f), tp)]; parte = np.r_[parte, np.full(len(f), i + 1)]; extra = np.r_[extra, np.zeros((len(f), 1))]
    P, T, W, Sc = map(np.concatenate, (PP, TT, WW, SC)); lab = pezze(P, T, W, SK, zone, parte); uv = svolgi(Sc, T, lab, .003); lato = 512 if che == 'prova' else 1024; tx = quadri(cam, P, T, uv, W, tipo, extra, lato, verso, colora, rilievo, PELO); N = normali(P, T); corpo = intero(P, T, N, uv, W, SK)
    from quadrupedi import tavola_ciuffi; crine = tavola_ciuffi(512, sfumo=.06); R = crini(cam, W, P); g_ = [strisce(x, cam) for x in (R, dirada(R, 2, 1.7, 4), dirada(R, 6, 3.2, 3))]; k = np.cumsum([0] + [len(x['P']) for x in g_]); cr = {n: np.concatenate([x[n] for x in g_]) for n in 'P N uv C W'.split()}; cr['F'] = np.concatenate([x['F'] + a for x, a in zip(g_, k)]); liv = [len(x['F']) for x in g_]; print('triangoli', len(corpo['F']), 'crini', liv)
    scrivi_glb(lav + '/cavallo.glb', 'cavallo', SK, [('corpo', corpo, materiale('corpo')), ('crini', cr, dict(name='crini', alphaMode='MASK', alphaCutoff=.34, doubleSided=True, pbrMetallicRoughness=dict(baseColorTexture=dict(index=3), metallicFactor=0, roughnessFactor=.62)))], [('corpo_colore', tx[0]), ('corpo_rilievo', tx[1]), ('corpo_orm', tx[2]), ('crini_colore', crine)], None, dict(livelli=dict(crini=liv)))
    pickle.dump(dict(D=cam.D, assi=cam.assi, P=P[:nb], W=W[:nb]), open(lav + '/cavallo.pkl', 'wb')); from PIL import Image; Image.fromarray(tx[0]).save(lav + '/cavallo_bc.png')
    cr2 = g_[0]; guarda([(corpo, tx), (cr2, (crine, np.full((8, 8, 3), (128, 128, 255), 'u1'), np.full((8, 8, 3), (255, 150, 0), 'u1')))], lav + '/cavallo_vista', VISTE)
