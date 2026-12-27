"""Cinghiale. Ricrea tutto da zero: python3 art/sorgenti/mostri/cinghiale.py   (--prova: solo il livello vicino; --posa: anche senza animazioni)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from forma import *
import movimento as M, quadrupedi as Q
from quadrupedi import Testa, mescola, gruppi

QUESTO = sys.modules[__name__]; NOME = 'cinghiale'; ULULA = False; CADUTA = .34
# Massa tutta davanti: garrese a 0,92 m, groppa a 0,73. Zampe corte. Lato sinistro, metri.
G = dict(bacino=(0, .585, -.42), lombi=(0, .635, -.21), dorso=(0, .660, .0), torace=(0, .655, .19), collo1=(0, .645, .335), collo2=(0, .640, .445), testa=(0, .655, .540),
         coda1=(0, .632, -.525), coda2=(0, .585, -.578), coda3=(0, .535, -.600), coda4=(0, .470, -.603), coda5=(0, .410, -.600), codaF=(0, .345, -.592),
         scapola=(.080, .78, .21), omero=(.122, .500, .372), avambraccio=(.118, .385, .232), mano=(.100, .190, .254), ditaA=(.100, .062, .270), puntaA=(.100, .012, .315),
         femore=(.085, .560, -.42), tibia=(.125, .400, -.300), piede=(.105, .230, -.478), ditaP=(.105, .062, -.450), puntaP=(.105, .012, -.405),
         cresta1=(0, .84, .41), cresta2=(0, .94, .22), cresta3=(0, .88, .03), cresta4=(0, .78, -.17))
APE = .30   # la bocca si scolpisce aperta cosi'
TESTA = dict(incl=.50, scala=1.36, occhio=(.0470, .0330, .0860), r_occhio=.0122, sguardo=(.86, .10, .50), taglio=.30, palpebra=.06, cipiglio=.20, palpebra_su=2.25, palpebra_sottile=.55, palpebra_larga=1.0, palpebra_tono=.80, palpebra_piega=.35, guancia_tesa=.024, bocca=(0, -.056, .100), apertura=APE, perno=.020, chiusa=1.27,
             bocca_fine=.300, largo_bocca=.036, naso_z=.33, muso=(.110, .300), canino=.62, orecchio=(.058, .066, -.052))
LARGO = .25; ALTO = .33; MUSO = .49; LENTE = 1.75
ANDATURE = dict(passo=1.57, corsa=5.2, Tp=.50, Tc=.42); COLPI = dict(attacca1=.50, attacca2=.80, attacca3=.42)
AVANZA = dict(attacca2=(.865, 1.33, 12.8))   # la carica galoppa mentre il server la porta avanti: da quando a quando, a che velocita' (m/s)
CER = V(0, TESTA['bocca'][1], TESTA['perno'])
def J(x, a, g=0.):
    """Punto della mandibola scolpita aperta: x di lato, a in avanti dalla cerniera, g sotto il filo della bocca."""
    c, s = np.cos(APE), np.sin(APE); return (x, CER[1] - s * a - g * c, CER[2] + c * a - g * s)
def apri(p): return J(p[0], p[2] - CER[2], CER[1] - p[1])   # da bocca chiusa a bocca scolpita
# Il muso si disegna lungo e si accorcia qui: denti, zanne, narici e colori restano tutti al loro posto, uno rispetto all'altro.
CORTO, DA = .83, .085
def accorcia(z): return z - (1 - CORTO) * np.maximum(z - DA, 0) ** 2 / (np.maximum(z - DA, 0) + .02)
def allunga(z):
    q = np.array(z, float); x = q.copy()
    for _ in range(6): x = x + (q - accorcia(x)) / CORTO
    return x
_telaio, _locale = Q.telaio_testa, Q.locale
def telaio_testa(m): H, D = _telaio(m); return (lambda p: H((p[0], p[1], float(accorcia(p[2]))))), D
def locale(m, p, HD): h = _locale(m, p, _telaio(m)); return np.stack([h[:, 0], h[:, 1], allunga(h[:, 2])], 1)
Q.telaio_testa, Q.locale = telaio_testa, locale
H_, D_ = Q.telaio_testa(QUESTO); K = TESTA['scala']
G['grugno'] = H_((0, -.016, .268)); G['zanna'] = H_(apri((.026, -.066, .222)))

# ---------------------------------------------------------------- ossa in piu': cresta che si rizza, grugno mobile, zanne
M.CATENA += [('cresta1', 'collo1'), ('cresta2', 'torace'), ('cresta3', 'dorso'), ('cresta4', 'lombi'), ('grugno', 'testa'), ('zanna', 'mandibola')]; M.PARI.add('zanna')
class Ossa(M.Scheletro):
    """Chiave in piu' 'cresta' (0 posata, 1 ritta): le punte delle setole salgono e vanno avanti, le radici restano ferme."""
    def posa(s, q):
        p, r, su = super().posa(q); c = q.get('cresta', 0.)
        for n, l in (('cresta1', .8), ('cresta2', 1.), ('cresta3', .85), ('cresta4', .6)): e = V(0, .052, .062) * c * l; su[s.ix[n]] = e; s.P[n] = s.P[n] + s.W[s.padre[n]] @ e
        return p, r, su
M.Scheletro = Ossa

# ---------------------------------------------------------------- forma
def corpo(F, g):
    F.tubo([('torace', (0, .545, .425), (.088, .115)), ('torace', (0, .572, .30), (.168, .244)), ('dorso', (0, .582, .13), (.186, .264)), ('dorso', (0, .580, -.05), (.176, .234)), ('lombi', (0, .574, -.21), (.154, .184)), ('bacino', (0, .570, -.37), (.130, .142)), ('bacino', (0, .560, -.470), (.098, .112)), ('bacino', (0, .553, -.545), (.044, .062))], .05, 14)
    F.tubo([('collo1', (0, .770, .43), (.066, .076)), ('torace', (0, .832, .31), (.086, .090)), ('torace', (0, .864, .19), (.082, .084)), ('dorso', (0, .826, .04), (.066, .066)), ('lombi', (0, .740, -.13), (.048, .046))], .09, 12)     # garrese altissimo
    F.tubo([('torace', (0, .600, .28), (.148, .208)), ('collo1', (0, .622, .39), (.140, .184)), ('collo2', (0, .632, .485), (.124, .154)), ('testa', (0, .640, .565), (.098, .116))], .06, 14)                                       # collo: non si vede, e' la spalla che finisce nella testa
    # davanti: spalla enorme, poi gamba sottile
    F.tubo([('scapola_s', (.092, .745, .205), (.046, .090)), ('scapola_s', (.128, .625, .290), (.060, .118)), ('omero_s', (.134, .510, .325), (.056, .094)), ('omero_s', (.130, .435, .262), (.047, .072)), ('avambraccio_s', (.120, .372, .236), (.0500, .0660)), ('avambraccio_s', (.109, .285, .246), (.0370, .0450)),
            ('avambraccio_s', (.101, .222, .252), (.0270, .0295)), ('mano_s', (.100, .188, .256), (.0245, .0275)), ('mano_s', (.100, .130, .262), (.0205, .0215)), ('ditaA_s', (.100, .066, .270), (.0245, .0235))], .035, 12)
    F.fuso('avambraccio_s', (.116, .425, .176), (.113, .345, .204), (.0170, .0190), (.0115, .0130), .028); F.fuso('avambraccio_s', (.124, .390, .262), (.106, .245, .266), (.0240, .0230), (.0095, .0100), .016); F.uovo('mano_s', (.100, .168, .233), (.0110, .017, .0095), .014)   # gomito, muscolo, osso del polso
    # dietro: basso e stretto
    F.tubo([('femore_s', (.075, .600, -.40), (.060, .125)), ('femore_s', (.112, .510, -.375), (.066, .122)), ('femore_s', (.128, .425, -.325), (.050, .078)), ('tibia_s', (.122, .362, -.350), (.050, .071)), ('tibia_s', (.112, .292, -.420), (.0345, .0445)), ('piede_s', (.105, .236, -.474), (.0250, .0315)), ('piede_s', (.105, .150, -.462), (.0200, .0225)), ('ditaP_s', (.105, .066, -.450), (.0240, .0230))], .045, 12)
    F.tubo([('femore_s', (.078, .545, -.475), (.044, .056)), ('femore_s', (.104, .450, -.445), (.034, .050)), ('tibia_s', (.108, .285, -.494), (.0095, .0110))], .045); F.uovo('piede_s', (.105, .262, -.502), (.0125, .020, .0110), .015); F.fuso('femore_s', (.092, .530, -.25), (.120, .430, -.262), (.030, .050), (.020, .026), .06)
    for o, d in (('ditaA_s', g['ditaA']), ('ditaP_s', g['ditaP'])):   # dita: dentro gli zoccoli veri, che sono pezzi a parte
        x, y, z = d
        for s in (-1, 1): F.fuso(o, (x + s * .0130, .050, z + .004), (x + s * .0155, .0150, z + .028), (.0125, .0185), (.0118, .0125), .004); F.uovo(o, (x + s * .0165, .072, z - .022), (.0080, .0120, .0100), .010)
    c = [g[f'coda{i}'] for i in range(1, 6)] + [g['codaF']]; r = [.024, .0155, .0115, .0105, .0135, .006]; F.tubo([(f'coda{min(i + 1, 5)}', c[i], r[i]) for i in range(6)], .028)

VUOTI = [((0, -.0590, .138), (0, -.0540, .282), (.0270, .0130), (.0185, .0095)), (J(0, .126, -.004), J(0, .250, -.003), (.0215, .0100), (.0120, .0080))]
CAVO = Forma(); [CAVO.fuso('x', *v) for v in VUOTI]
def in_bocca(h): q = h * V(0, 1, 1) + np.abs(h) * V(1, 0, 0); return np.stack([Forma._dist(q, z[0], z[2]) for z in CAVO.pezzi], 1)
OR_A, OR_B = V(.056, .064, -.052), V(.0985, .1490, -.068)
def testa(F, H, D):
    t = Testa(QUESTO, F, H, D); f, u, m = t.f, t.u, 'mandibola'
    u((0, .016, -.025), (.084, .078, .105), .04); f((0, .046, -.05), (0, .036, .07), (.058, .046), (.040, .028), .04)                 # cranio, fronte: una linea sola fino al naso
    f((0, -.002, .055), (0, -.0175, .185), (.063, .073), (.0465, .0465), .035); f((0, -.0175, .185), (0, -.019, .300), (.0465, .0465), (.0300, .0300), .03); f((0, .040, .055), (0, .0080, .185), (.040, .027), (.0300, .0180), .03); f((0, .0080, .185), (0, .001, .295), (.0300, .0180), (.0225, .0120), .022)   # cuneo e canna del naso
    f((.0330, -.034, .09), (.0155, -.0375, .292), (.0290, .0235), (.0150, .0140), .016)                                              # labbro di sopra
    f((.058, .000, -.01), (.050, -.010, .125), (.034, .042), (.018, .024), .035); f((.060, -.056, -.05), (.048, -.058, .085), (.050, .072), (.032, .044), .04); f((.050, -.085, -.09), (.040, -.090, .02), (.044, .044), (.026, .026), .04)   # zigomo, ganascia, barba della gola
    f((.032, .057, .015), (.0400, .0330, .128), (.026, .014), (.0085, .0040), .045); f((.045, -.040, .05), (.0325, -.047, .138), (.016, .024), (.0095, .0110), .016); u((.066, .012, .175), (.010, .010, .036), .024, -1)  # arcata pesante, incavo davanti all'occhio
    u((.0335, -.036, .188), (.0155, .0165, .0300), .016); u((.0365, -.0420, .187), (.0125, .0105, .0140), .007); u((.0370, -.0470, .1875), (.0145, .0115, .0165), .008); u((.0350, -.060, .222), (.0100, .0120, .0110), .008, -1)                    # labbro gonfio sopra le zanne, con la tacca da cui esce la zanna
    u((0, -.0175, .3060), (.0425, .0400, .0145), .010); u((0, -.0300, float(allunga(accorcia(.3165) + .300))), (.30, .30, .300), .004, -1); [u((x_, y_, .3060), (a_, a_, .0130), .008, q_) for x_, y_, a_, q_ in ((0, .0310, .0090, -1), (.0240, .0080, .0110, 1), (.0325, -.0240, .0110, 1), (0, -.0660, .0095, -1))]; u((.0150, -.0200, .3230), (.0078, .0100, .0150), .003, -1)   # grugno a disco con l'orlo, narici, solco
    f((.049, -.070, .030), J(.0370, .100, .016), (.022, .044), (.0200, .0360), .03, o=m); f(J(.0330, .070, .014), J(.0165, .262, .0110), (.0180, .0340), (.0120, .0180), .016, o=m); f(J(0, .060, .032), J(0, .262, .0150), (.0330, .0240), (.0170, .0150), .020, o=m); u(J(0, .266, .0110), (.0170, .0135, .0130), .010, o=m)
    u(J(.0250, .194, .007), (.0130, .0140, .0220), .012, o=m); u(apri((.0325, -.0592, .2125)), (.0145, .0125, .0165), .007, o=m)                                                                        # gengiva della zanna
    f(*VUOTI[0], .003, -1); f(*VUOTI[1], .003, -1, o=m)
    t.occhio(.010, .60); t.orecchio(OR_A, OR_B, (.037, .0410, .0270, .0035), (.0200, .0125, .0072, .0030), lat=(.80, -.42, -.42), conca=.94)
    f((.0590, .0510, .070), (.0435, .0425, .1050), (.0064, .0062), (.0050, .0050), .005)   # orlo pesante sopra l'occhio, che scende verso il naso e ne taglia la cima: sguardo cattivo

def scolpisci(m, passo=1.):
    """Come quella comune, ma con la griglia fitta anche sotto il muso, che qui sta in basso."""
    F = Forma(); corpo(F, G); testa(F, H_, D_); Q.rinforza_bocca(QUESTO, F, H_); f = passo; pz, pp = G['ditaA'][2], G['ditaP'][2]
    xs = asse([(0, .130, .0024 * f), (.130, LARGO, .006 * f)]); ys = asse([(-.012, .080, .0026 * f), (.080, .385, .0065 * f), (.385, 1.0, .0024 * f)])
    zs = asse([(-.70, pp - .04, .006 * f), (pp - .04, pp + .09, .0030 * f), (pp + .09, pz - .04, .008 * f), (pz - .04, pz + .10, .0030 * f), (pz + .10, .43, .005 * f), (.43, 1.02, .0022 * f)])
    D = F.griglia(xs, ys, zs); cam = Campo(D, xs, ys, zs); cam.rete = rete(D, xs, ys, zs); return F, cam
Q.scolpisci = scolpisci

# ---------------------------------------------------------------- pezzi: zanne, denti, zoccoli
def curva(P, n):
    """Curva morbida che passa per i punti."""
    P = np.array(P, float); t = np.linspace(0, len(P) - 1, n); i = np.minimum(t.astype(int), len(P) - 2); u = (t - i)[:, None]; E = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]); a, b, c, d = E[i], E[i + 1], E[i + 2], E[i + 3]
    return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3)
ZANNA = [apri(p) for p in ((.0170, -.0740, .204), (.0290, -.0630, .2120), (.0440, -.0480, .2200), (.0545, -.0250, .2210), (.0570, .0030, .2090))]   # nasce dentro il labbro di sotto, gira in fuori, in su e un po' indietro
FERINO = [(.0230, -.0520, .188), (.0350, -.0570, .188), (.0480, -.0520, .1865), (.0585, -.0360, .1830), (.0620, -.0180, .1770)]                  # corto, esce dalla piega del labbro di sopra e gira in fuori
def zanna(P, r, n, sez, punta):
    """Corno curvo a sezione quasi triangolare, con la punta tagliata di sbieco dall'uso."""
    C = np.array([H_(p) for p in curva(P, n)]); u = np.linspace(0, 1, n); R = r * K * (1 - u ** 2.2) ** .62 + r * K * punta * u; X, F = [], []
    for i in range(n):
        d = unita(C[min(i + 1, n - 1)] - C[max(i - 1, 0)]); a = unita(np.cross(d, V(0, .3, 1))); b = np.cross(d, a)
        for j in range(sez): w = 2 * np.pi * j / sez; k = 1 + .05 * np.cos(3 * w); X.append(C[i] + R[i] * k * (a * np.cos(w) + b * np.sin(w) * .86))
    F = [z for i in range(n - 1) for j in range(sez) for x, y in [(i * sez + j, i * sez + (j + 1) % sez)] for z in ((x, y, y + sez), (x, y + sez, x + sez))]; X.append(C[-1] + unita(C[-1] - C[-2]) * r * K * .35); F += [((n - 1) * sez + j, (n - 1) * sez + (j + 1) % sez, n * sez) for j in range(sez)]
    X, F = np.array(X), np.array(F); c = C[np.minimum(F[:, 0] // sez, n - 1)]; nn = np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]]); return X, F if (nn * (X[F[:, 0]] - c)).sum() > 0 else F[:, ::-1]
PIANTA = np.array([(-.72, -.80), (-.92, -.25), (-.86, .35), (-.42, .96), (.18, .92), (.78, .38), (1., -.20), (.80, -.78), (.05, -1.)])   # impronta di un unghione: dritta verso la fessura, tonda fuori
def unghione(x, y, z, s, largo, lungo, alto, giro=0., cade=0., livelli=((0., .97, 0.), (.10, 1., 0.), (.62, .86, -.05), (1., .66, -.12))):
    P = []; n = len(PIANTA)
    for h, k, dz in livelli: q = PIANTA * k; P += [V(s * a * largo, h * alto, (b + dz) * lungo) for a, b in q]
    P.append(V(0, .06 * alto, -.1 * lungo)); P = np.array(P) @ Rx(cade).T @ Ry(s * giro).T + V(x, y, z); F = [w for i in range(len(livelli) - 1) for j in range(n) for a, b in [(i * n + j, i * n + (j + 1) % n)] for w in ((a, b, b + n), (a, b + n, a + n))] + [(j, len(P) - 1, (j + 1) % n) for j in range(n)]
    F = np.array(F); c = P.mean(0); nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); return P, F if (nn * (P[F].mean(1) - c)).sum() > 0 else F[:, ::-1]
def zoccolo_lontano(d, k):
    """Lo zoccolo del livello lontano: un blocco solo, largo in terra e stretto in alto."""
    P = np.array([(d[0] + a * .031 * k * q, y, d[2] + .0205 + (b * .0300 + c) * k * q) for y, q, c in ((0, 1., 0), (.050, .72, -.008)) for a, b in ((-1, -1), (1, -1), (1, .55), (.35, 1.05), (-.35, 1.05), (-1, .55))]); n = 6
    F = np.array([q for j in range(n) for l in [(j + 1) % n] for q in ((j, l, n + l), (j, n + l, n + j))] + [(n, n + j, n + j + 1) for j in range(1, n - 1)]); nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); g = (nn * (P[F].mean(1) - P.mean(0))).sum(1) < 0; F[g] = F[g][:, ::-1]; return P, F
def denti(T):
    """Incisivi in avanti e molari piatti."""
    R = [('testa', (x, -.0465, z), (x * 1.02, -.0520 - h, z + .001), r, (0, 0, 0), .8) for x, z, h, r in ((.0040, .2880, .0070, .0040), (.0115, .2835, .0065, .0042), (.0215, .182, .0060, .0062), (.0225, .164, .0065, .0070), (.0235, .144, .0070, .0076))]
    return R + [('mandibola', J(x, a, .004), J(x * 1.02, a + e, -.0010 - h), r, (0, 0, 0), .8) for x, a, h, r, e in ((.0030, .2500, .0085, .0034, .006), (.0088, .2470, .0080, .0036, .005), (.0170, .166, .0050, .0060, 0), (.0190, .148, .0055, .0066, 0), (.0205, .128, .0060, .0072, 0))]
TESTA.update(lingua=[J(0, .080, .006), J(0, .115, .000), J(0, .150, -.002), J(0, .185, -.002), J(0, .212, .000), J(0, .232, .003)], largo_lingua=.0150 * K)
LIVELLO = [9400]   # triangoli del corpo del livello che si sta facendo
class Pezzi(list):
    """Gli stessi pezzi per tutti, ma zanne e cresta del livello lontano sono fatte apposta: da lontano non devono sparire."""
    def __iter__(s): lon = LIVELLO[0] < 2000; return iter([z[:4] for z in list.__iter__(s) if len(z) == 4 or (z[4] == 'lontano') == lon])
_pezzi, _semplifica = Q.pezzi_comuni, Q.semplifica
def pezzi(m, H, D, cam):
    CAMPO[:] = [cam]; R = Pezzi(_pezzi(m, H, D, cam)); sp = V(-1, 1, 1)
    for P, osso, r, pu in ((ZANNA, 'zanna', .0102, .20), (FERINO, 'testa', .0080, .20)):
        for n, sez, tp, liv in ((14 if osso == 'zanna' else 9, 12 if osso == 'zanna' else 10, 2, 'vicino'), (5, 4, 1, 'lontano')):
            X, F = zanna(P, r * (1 if n > 5 else 1.25), n, sez, pu); d = osso == 'zanna'; R += [(X, F, osso + '_s' if d else osso, tp, liv), (X * sp, F[:, ::-1], osso + '_d' if d else osso, tp, liv)]
    for o, d, k in (('ditaA', G['ditaA'], 1.06), ('ditaP', G['ditaP'], 1.)):
        for s in (-1, 1):
            for a in (unghione(d[0] + s * .0158 * k, 0, d[2] + .0215, s, .0138 * k, .0330 * k, .0430 * k, .10), unghione(d[0] + s * .0200 * k, .0500, d[2] - .0290, s, .0075 * k, .0125 * k, .0250 * k, .25, .45)): R += [(a[0], a[1], o + '_s', 3), (a[0] * sp, a[1][:, ::-1], o + '_d', 3)]
            X, F = zoccolo_lontano(d, k); R += [(X, F, o + '_s', 1, 'lontano'), (X * sp, F[:, ::-1], o + '_d', 1, 'lontano')]
    R += [(*cresta_lontana(cam), 1, 'lontano'), (*coda_lontana(), 1, 'lontano')]; return R
def semplifica(P, F, n, lenti): LIVELLO[0] = n; return _semplifica(P, F, n, lenti + ([(np.array(G[c]), 2.0, .09) for c in ('coda2', 'coda4', 'codaF')] if n < 2000 else []))   # lontano: la coda sottile non deve sparire
_zone = Q.zone_uv
def zone_uv(m, P, T, W, sk, HD, parte):
    """Le zanne si stirano in due meta', davanti e dietro: in un pezzo solo si accartocciano e la punta prende il colore della radice."""
    lab = _zone(m, P, T, W, sk, HD, parte); n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); c = P[T].mean(1); z = (parte >= 2000) & (parte < 3000) | (parte >= 1000) & (parte < 2000) & (c[:, 1] < .60) & (c[:, 1] > .12); lab[z] += n[z, 2] > 0; return lab
Q.pezzi_comuni, Q.semplifica, Q.zone_uv = pezzi, semplifica, zone_uv

# ---------------------------------------------------------------- pelo: setole rade e dure, cresta a parte
PELO = dict(sottile=.0038, lungo=.046, largo=.225, rilievo=1.35, guardia=.26, ciocche=46., radice=-.008, attaccati=(1.8, .020), libera_orecchie=True)
def filo_schiena(cam, z, x=0.):
    """Punto della pelle sul filo della schiena."""
    z = np.atleast_1d(z).astype(float); y = np.linspace(1., .45, 551); R = np.empty((len(z), 3))
    for i, a in enumerate(z): q = np.stack([np.full(551, x if np.isscalar(x) else x[i]), y, np.full(551, a)], 1); d = cam(q); k = int(np.argmax(d < 0)); R[i] = q[k]
    return R
CR = ('cresta1', 'cresta2', 'cresta3', 'cresta4')
def quale_cresta(z): return np.digitize(-np.asarray(z), [-.33, -.125, .07])
def lunga(z): return np.interp(z, [-.32, -.15, .02, .20, .34, .50, .60], [.045, .080, .112, .128, .115, .080, .050])
def cresta_lontana(cam):
    """Una lama continua lungo la schiena, col filo irregolare: da lontano si legge come setole, non come denti di sega."""
    n = 14; z = np.linspace(.54, -.30, n); b = filo_schiena(cam, z) - V(0, .012, 0); al = np.array([.25, .78, .34, .84, .38, .90, .42, .86, .40, .82, .36, .74, .30, .15]); c = b + V(0, .62, -.60) * (lunga(z) * al)[:, None]; padri = ('collo1', 'torace', 'dorso', 'lombi'); k = quale_cresta(z)
    P = np.concatenate([b + V(.013, 0, 0), b - V(.013, 0, 0), c]); W = [padri[i] for i in k] * 2 + [CR[i] for i in k]; F = [q for i in range(n - 1) for q in ((i, 2 * n + i, i + 1), (i + 1, 2 * n + i, 2 * n + i + 1), (n + i, n + i + 1, 2 * n + i), (n + i + 1, 2 * n + i + 1, 2 * n + i))]
    F = np.array(F); nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); g = nn[:, 0] * np.where((F < n).any(1), 1, -1) < 0; F[g] = F[g][:, ::-1]; return P, F, W

def coda_lontana():
    """La coda del livello lontano: un tubo a tre lati col ciuffo in fondo, che la riduzione non puo' cancellare."""
    c = [V(*G[x]) for x in ('coda1', 'coda3', 'coda4', 'coda5', 'codaF')]; r = [.016, .015, .015, .021, .003]; b = ['coda2', 'coda3', 'coda4', 'coda5', 'coda5']; P, W, F = [], [], []
    for q, k, o in zip(c, r, b): P += [q + V(np.cos(w) * k, 0, np.sin(w) * k) for w in (np.pi / 2, np.pi * 7 / 6, np.pi * 11 / 6)]; W += [o] * 3
    for i in range(4):
        for j in range(3): x, y = i * 3 + j, i * 3 + (j + 1) % 3; F += [(x, y, y + 3), (x, y + 3, x + 3)]
    P, F = np.array(P), np.array(F); m_ = P.reshape(-1, 3, 3).mean(1)[F[:, 0] // 3]; nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); g = (nn * (P[F[:, 0]] - m_)).sum(1) < 0; F[g] = F[g][:, ::-1]; return P, F, W

def setole(lato=512, seme=11):
    """Tavola delle setole: diritte, grosse, poche per striscia, con la punta sfilacciata."""
    g = np.random.default_rng(seme); S = 4; n = lato * S; al = np.zeros((n, n), np.float32); lu = np.full((n, n), .92, np.float32); w = n // Q.COLONNE; Y = np.arange(n)
    for c in range(Q.COLONNE):
        fitta = c < Q.FITTE; quante = 22 if fitta else 9
        for x in g.permutation(np.linspace(-.40, .40, quante)) + g.normal(0, .012, quante):
            y0, y1 = n * g.uniform(0, .36), n * (1 - .42 * abs(x / .4) ** 1.4) * g.uniform(.58, .99); t = np.clip((Y - y0) / (y1 - y0), 0, 1); cx = w * (c + .5 + x * (1 - .34 * t) + g.normal(0, .035) * t ** 1.6); hw = g.uniform(1.15, 1.95) * S * np.clip(t / .30, .06, 1) * np.clip(1.02 - t ** 4, 0, 1); chi = g.uniform(.74, 1.06)
            for y in range(int(y0), int(y1)):
                a, b = int(max(round(cx[y] - hw[y]), w * c + 2 * S)), int(min(round(cx[y] + hw[y]) + 1, w * (c + 1) - 2 * S))
                if b > a: k = np.abs(np.arange(a, b) - cx[y]) / (hw[y] + .7); al[y, a:b] = 1; lu[y, a:b] = chi * (1 - .22 * k ** 2) * (.90 + .12 * t[y])
    k = lambda A: A.reshape(lato, S, lato, S).mean((1, 3)); a, l = k(al), k(lu * al) / np.maximum(k(al), .02); l = np.where(k(al) > .02, l, .92); a = a * gradino(.0, .05, np.arange(lato) / lato)[:, None]; return (np.clip(np.stack([l, l, l, a], -1), 0, 1) * 255 + .5).astype(np.uint8)
Q.tavola_ciuffi = setole
_ciuffi = Q.ciuffi
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def carte(r, d, lt, L, la, N, W0, W1, c0, c1, cc, piega=.10, fondo=.006, fin=.57):
    """Strisce di setole, prese dove la tavola e' gia' piena (se no partono staccate dalla pelle): radice r, verso d, larghezza lungo lt, normale di luce N, pesi e colori di radice e punta. Tre file di punti, quattro triangoli."""
    n = len(r); X, NN, U, C_, WW = [], [], [], [], []
    for j, f in enumerate((0, .48, 1.)):
        c = r - unita(N) * (fondo if f == 0 else 0) + d * (L * f)[:, None] + V(0, -piega, 0) * (L * f ** 2.4)[:, None]; e = la * (.42, .50, .30)[j]; col = np.clip(c0 * (1 - f ** 1.6) + c1 * f ** 1.6, 0, 1) * (.78, 1., 1.12)[j]
        for q in (-1, 1): X.append(c + lt * (e * q)[:, None]); NN.append(unita(N)); U.append(np.stack([(cc + .5 + .46 * q) / Q.COLONNE, np.full(n, .40 + fin * f)], 1)); C_.append(lin(np.clip(col, 0, 1))); WW.append(W0 * (1 - f) + W1 * f)
    i = np.arange(n); F = np.concatenate([np.concatenate([np.stack([a * 2 * n + i, a * 2 * n + i + n, b * 2 * n + i + n], 1), np.stack([a * 2 * n + i, b * 2 * n + i + n, b * 2 * n + i], 1)]) for a, b in ((0, 1), (1, 2))]); return dict(P=np.concatenate(X), N=np.concatenate(NN), uv=np.concatenate(U), C=np.concatenate(C_), W=np.concatenate(WW), F=F)
def gira(B, vuole):
    """Volta le facce dalla parte da cui si devono vedere."""
    Y, F = B['P'], B['F']; fn = np.cross(Y[F[:, 1]] - Y[F[:, 0]], Y[F[:, 2]] - Y[F[:, 0]]); k = (fn * vuole[F[:, 0] % len(vuole)]).sum(1) < 0; F[k] = F[k][:, ::-1]; return B
def cresta(g, nc, cam, sk, pesi, vicino):
    """Setole lunghe dalla nuca ai lombi, legate alle ossa che le rizzano: ognuna di lunghezza sua, cosi' il filo e' irregolare."""
    z = np.linspace(-.33, .60, nc) + g.normal(0, .006, nc); x = g.normal(0, 1, nc).clip(-1.9, 1.9) * .019; r = filo_schiena(cam, z, np.abs(x)); r[:, 0] = x; N = cam.normale(r, .008); onda = .74 + .52 * Q.RUM.nuvole(np.stack([z * 0, z * 0 + 3, z * 17], 1), 2); L = lunga(z) * onda * np.where(g.random(nc) < .22, g.uniform(1.05, 1.42, nc), np.where(g.random(nc) < .5, g.uniform(.72, 1.05, nc), g.uniform(.45, .75, nc))) * 1.10; corta = np.arange(nc) % 4 == 0; L = np.where(corta, .030 + np.minimum(L * .30, g.uniform(.010, .028, nc)), L)   # una setola su quattro e' corta e scura: chiude la base
    st = unita(V(0, 0, -1) + N * N[:, 2:3]); al = np.radians(g.uniform(20, 44, nc))[:, None]; d = unita(st * np.cos(al) + N * np.sin(al) + V(1, 0, 0) * (x * 5 + g.normal(0, .10, nc))[:, None]); piatte = g.random(nc) < .30; sg = np.where(g.random(nc) < .5, 1, -1); fuori = unita(np.cross(d, V(1, 0, 0)))
    lt = np.where(piatte[:, None], unita(V(1, 0, 0) - d * d[:, :1]), unita(fuori * sg[:, None] + V(1, 0, 0) * g.normal(0, .30, nc)[:, None])); la = np.full(nc, .0185 if vicino else .034) * g.uniform(.7, 1.3, nc) * np.where(corta, 1.5, 1.); W1 = np.zeros((nc, len(sk.ossa))); W1[np.arange(nc), [sk.ix[CR[k]] for k in quale_cresta(z)]] = 1
    cc = np.where(g.random(nc) < .45, Q.FITTE + g.integers(0, 2, nc), g.integers(0, Q.FITTE, nc)); chiara = g.uniform(0, 1, (nc, 1)) ** 1.6 * .75 * ~corta[:, None]; c0 = C['cresta'] * g.uniform(.75, 1.15, (nc, 1)); lato = np.where(np.abs(x) < .004, sg, np.sign(x)); return gira(carte(r, d, lt, L, la, N * .8 + V(1, 0, 0) * (lato * .5)[:, None], pesi(r), W1, c0, c0 + (C['punta'] * .85 - c0) * chiara, cc, fondo=.030, fin=.40), np.where(piatte[:, None], N, V(1, 0, 0) * lato[:, None]))
def orecchie(g, sk):
    """Frangia sul bordo delle orecchie e ciuffi che escono dalla conca."""
    R = []; lat = unita(V(.80, -.42, -.42)); fr = np.cross(OR_B - OR_A, lat); fr = unita(fr); fr = fr if fr[2] > 0 else -fr; asse_ = unita(OR_B - OR_A)
    for l in (1, -1):
        n = 118; con = np.arange(n) >= 38; t = np.where(con, g.uniform(-.02, .50, n), g.uniform(.10, .98, n)); e = np.where(g.random(n) < .60, 1, -1); w = np.interp(t, (0, .28, .68, 1.), (.037, .041, .027, .0035)) * .93; q = OR_A + (OR_B - OR_A) * t[:, None] + lat * (w * e * np.where(con, g.uniform(.05, .85, n), .97))[:, None] + fr * np.where(con, .0100, 0)[:, None]
        d = np.where(con[:, None], unita(asse_ - lat * (e * g.uniform(.0, .22, n))[:, None] + fr * g.uniform(.10, .26, n)[:, None]), unita(asse_ + lat * (e * g.uniform(.12, .42, n))[:, None] + fr * g.normal(-.06, .14, n)[:, None]))   # bordo: peli coricati verso la punta, mai a raggiera
        s = V(l, 1, 1); r = np.array([H_(x) for x in q]) * s; d = D_(d) * s; f_ = D_(fr[None])[0] * s; lt = unita(np.cross(d, f_)); W = np.zeros((n, len(sk.ossa))); W[:, sk.ix['orecchio_s' if l > 0 else 'orecchio_d']] = 1; L = np.where(con, g.uniform(.034, .078, n), g.uniform(.020, .038, n)); c0 = np.where(con[:, None], V(.215, .165, .138), C['dorso'] * .9); c1 = c0 + (C['punta'] * .8 - c0) * np.where(con, g.uniform(0, .34, n), g.uniform(0, .30, n))[:, None]
        cc = g.integers(0, Q.FITTE, n)
        for v, k in ((1, con | True), (-1, ~con)): u = int(k.sum()); R.append(gira(carte(r[k], d[k], lt[k], L[k], np.where(con, .0095, .0080)[k], np.tile(f_ * v * .6 + V(0, .5, 0), (u, 1)), W[k], W[k], c0[k], c1[k], cc[k], .05), np.tile(f_ * v, (u, 1))))   # dentro la conca basta il davanti
    return R
def coda(g, sk, pelle):
    """Ciuffo in fondo alla coda, di setole lunghe attorno alla punta."""
    n = 74; k3, k4, k5 = V(*G['coda4']), V(*G['coda5']), V(*G['codaF']); t = g.uniform(0, 1.92, n); w = g.uniform(0, 2 * np.pi, n); giu = t > 1; as_ = np.where(giu[:, None], unita(k5 - k4), unita(k4 - k3)); q = np.where(giu[:, None], k4 + (k5 - k4) * (t - 1)[:, None], k3 + (k4 - k3) * t[:, None]); u = V(1, 0, 0); v = unita(np.cross(as_, np.tile(u, (n, 1)))); f = u * np.cos(w)[:, None] + v * np.sin(w)[:, None]
    W = W1 = pelle(q); c0 = np.tile(mescola(C['dorso'][None], C['cresta'], np.array([.5])), (n, 1)) * g.uniform(.85, 1.25, (n, 1)); d = unita(as_ + f * g.uniform(.08, .30, n)[:, None]); L = np.interp(t, (0, .8, 1.4, 1.92), (.030, .052, .080, .092)) * g.uniform(.75, 1.2, n)
    return gira(carte(q + f * .0075, d, unita(np.cross(d, f)), L, np.full(n, .0135), f, W, W1, c0, c0 * 1.25, g.integers(0, Q.COLONNE, n), .0), f)
def ciuffi(m, P, T, Wv, tipo, sk, HD, cam, quanti, seme=5, Wf=None):
    """Il mantello comune, poi la cresta e le orecchie fatte a mano."""
    vicino = quanti > 2000; nc = 960 if vicino else 200; A = _ciuffi(m, P, T, Wv, tipo, sk, HD, cam, quanti - nc - (390 if vicino else 0), seme, Wf); Wf = Wv if Wf is None else Wf; import mathutils; albero = mathutils.kdtree.KDTree(len(P)); [albero.insert(v, i) for i, v in enumerate(P)]; albero.balance()
    v = A['uv'][:, 1]; tr = gradino(.34, .44, A['P'][:, 1]) * (1 - .85 * fango(A['P'])); caso = Q.RUM.nuvole(A['P'] * 75, 2); A['C'] = A['C'] * (1.70 - .70 * gradino(0, .45, v))[:, None]; A['C'] = A['C'] + (lin(C['punta']) - A['C']) * (gradino(.55, 1., v) * gradino(.46, .70, caso) * tr * .34 * gradino(.80, .66, A['P'][:, 1]) * gradino(.50, .36, A['P'][:, 2]))[:, None]   # radici del colore della pelle sotto (se no si vedono come schegge), punte paglierine a caso
    g = np.random.default_rng(31); parti = [A, cresta(g, nc, cam, sk, lambda r: Wf[[albero.find(x)[1] for x in r]], vicino)] + (orecchie(g, sk) + [coda(g, sk, lambda r: Wf[[albero.find(x)[1] for x in r]])] if vicino else []); o = 0; F = []
    for B in parti: F.append(B['F'] + o); o += len(B['P'])
    print(f'  cresta: {nc} setole'); return {**{k: np.concatenate([B[k] for B in parti]) for k in ('P', 'N', 'uv', 'C', 'W')}, 'F': np.concatenate(F)}
Q.ciuffi = ciuffi
_libera = Q.libera_orecchie
def libera(m, sk, pe, P, T, W, tipo):
    """Il controllo comune, ma non sulla cresta, che deve drizzarsi, e sul ciuffo della coda."""
    cr = pe['W'][:, [sk.ix[x] for x in CR]].sum(1) > 0; og = pe['W'][:, [sk.ix['orecchio_s'], sk.ix['orecchio_d']]].sum(1) > .9; og |= pe['W'][:, [sk.ix['coda4'], sk.ix['coda5']]].sum(1) > .9; F = pe['F']; gr = np.arange(len(cr))
    for _ in range(4): g = np.minimum.reduce([gr[F[:, i]] for i in range(3)]); [np.minimum.at(gr, F[:, i], g) for i in range(3)]
    tieni = np.isin(gr[F[:, 0]], np.unique(gr[cr | og])); parti = []
    for k in (tieni, ~tieni): vv, f = np.unique(F[k], return_inverse=True); parti.append({**{x: v[vv] for x, v in pe.items() if x != 'F'}, 'F': f.reshape(-1, 3)})
    parti[1] = _libera(m, sk, parti[1], P, T, W, tipo); return {**{x: np.concatenate([q[x] for q in parti]) for x in pe if x != 'F'}, 'F': np.concatenate([parti[0]['F'], parti[1]['F'] + len(parti[0]['P'])])}
Q.libera_orecchie = libera

_muso = Q.pesi_muso
def pesi_muso(m, P, W, sk, HD, corpo):
    """In piu': il grugno a disco si muove da solo, e tira un po' la pelle dietro."""
    W = _muso(m, P, W, sk, HD, corpo); h = locale(m, P, HD); k = gradino(.262, .300, h[:, 2]) * corpo * (W[:, sk.ix['mandibola']] < .5); W = W * (1 - k)[:, None]; W[:, sk.ix['grugno']] += k; return W
Q.pesi_muso = pesi_muso

def pesi_fianco(P, T, W, sk):
    """La coscia del cinghiale e' larga e attaccata al fianco: quanto segue il femore cresce piano dall'anca al ginocchio e cala sul davanti, che resta in parte col tronco. Cosi' quando la zampa avanza la pelle si raccoglie senza fare un lembo."""
    W = W.copy(); q = P * V(0, 1, 1) + np.abs(P) * V(1, 0, 0) - sk.p['femore_s']; tr = [sk.ix[x] for x in ('bacino', 'lombi', 'dorso')]; k = gradino(-.02, -.24, q[:, 1]) * (1 - .6 * gradino(-.02, .20, q[:, 2])) * gradino(.42, .26, q[:, 2]) * gradino(.02, .09, np.abs(P[:, 0]))
    for l, s in (('_s', 1), ('_d', -1)): f = sk.ix['femore' + l]; t = W[:, tr].sum(1); tot = t + W[:, f]; z = (P[:, 0] * s > 0) & (tot > 1e-4); parti = np.where(t[:, None] > 1e-3, W[:, tr] / np.maximum(t, 1e-3)[:, None], np.array([.6, .4, 0])); W[z, f] = (tot * k)[z]; W[np.ix_(z, tr)] = ((tot * (1 - k))[:, None] * parti)[z]
    E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); E = np.unique(np.sort(E, 1), axis=0); z = .6 * gradino(.42, .26, np.linalg.norm((q - V(0, -.06, .06)) * V(.5, 1, .9), axis=1))
    for _ in range(max(3, int(20 * (len(P) / 4600) ** .5))): S = np.zeros_like(W); c = np.zeros(len(P)); np.add.at(S, E[:, 0], W[E[:, 1]]); np.add.at(S, E[:, 1], W[E[:, 0]]); np.add.at(c, E[:, 0], 1); np.add.at(c, E[:, 1], 1); W = W * (1 - z[:, None]) + z[:, None] * S / np.maximum(c, 1)[:, None]
    o = np.argsort(-W, 1)[:, 4:]; np.put_along_axis(W, o, 0, 1); return W / W.sum(1, keepdims=True)
Q.pesi_fianco = pesi_fianco

RUM, RUM2 = Rumore(23), Rumore(41); GIRO = Rx(.62) @ Ry(.87) @ Rz(.49)
def fango(p):
    """Terra secca a chiazze sfumate: tanta su pancia, petto basso e zampe, qualche strisciata sulla spalla e sulla coscia. 0..1"""
    ax = np.abs(p[:, 0]); lt = 1 + .25 * np.sign(p[:, 0]); g = lambda y, z, ry, rz: np.exp(-(((p[:, 1] - y) / ry) ** 2 + ((p[:, 2] - z) / rz) ** 2)); z = .62 * g(.52, .25, .17, .19) * lt + .30 * g(.70, .14, .09, .10) * lt + .55 * g(.48, -.42, .15, .12) * (2 - lt) + .95 * gradino(.50, .35, p[:, 1]) * gradino(-.62, -.45, p[:, 2]) * gradino(.10, .24, p[:, 1]) + .75 * gradino(.26, .04, p[:, 1])
    q = p @ GIRO; q = q + .05 * (np.stack([RUM(q * 7), RUM(q * 7 + 9), RUM2(q * 7)], 1) - .5); w = .74 * RUM.nuvole(q * 5.5, 2) + .26 * RUM2.nuvole(q * 15, 2); return gradino(.30, .62, w + .36 * (np.clip(z, 0, 1.1) - .60)) * gradino(.05, .50, z)
def croste(p):
    """Dove la terra e' piu' spessa e tiene insieme il pelo: zone larghe e morbide."""
    q = p @ GIRO; return gradino(.42, .66, RUM.nuvole(q * 13, 2)) * gradino(.45, 1., fango(p))
def fessura(p):
    """Tra le due dita, davanti."""
    r = np.zeros(len(p))
    for d in (G['ditaA'], G['ditaP']): r = np.maximum(r, gradino(.0050, .0010, np.abs(np.abs(p[:, 0]) - d[0])) * gradino(d[2] - .002, d[2] + .012, p[:, 2]) * (p[:, 2] < d[2] + .09) * gradino(.085, .055, p[:, 1]))
    return r
def rughe(h):
    """Pieghe della pelle dietro il disco del naso e sulla canna."""
    z = gradino(.205, .245, h[:, 2]) * gradino(.303, .292, h[:, 2]); return z * np.sin((h[:, 2] + .18 * h[:, 1] + .010 * 2.2 * RUM.nuvole(h * 26, 3)) * 430)
def pori(h): return gradino(.60, .70, RUM2.nuvole(h * 520, 2))
def solchi(h):
    """Grinze a raggiera sull'orlo del disco."""
    a = np.arctan2(h[:, 1] + .0185, h[:, 0]); ra = np.hypot(h[:, 0], h[:, 1] + .0185); return gradino(.60, .80, RUM.nuvole(np.stack([np.cos(a) * 6, np.sin(a) * 6, ra * 14], 1), 2)) * gradino(.022, .034, ra)
def rilievo(p, h, te):
    f = fango(p) * (te < .5); ng = te * gradino(.302, .306, h[:, 2]); return .0006 * croste(p) * (te < .5) + te * .00014 * rughe(h) - .0016 * fessura(p) + ng * (.0011 * (RUM.nuvole(h * 190, 2) - .5) - .0004 * pori(h) - .0005 * solchi(h))

def folto(p, n, W, sk, HD):
    b, d2 = gruppi(W, sk); h = locale(QUESTO, p, HD); ax = np.abs(h[:, 0]); te = b('testa', 'mandibola'); ore = d2('orecchio'); collo = b('collo1', 'collo2'); tr = b('torace', 'dorso', 'lombi', 'bacino') + d2('scapola', 'omero', 'femore'); gambe = d2('avambraccio', 'tibia'); piedi = d2('mano', 'piede', 'ditaA', 'ditaP'); su = gradino(-.1, .7, n[:, 1]); o = np.linalg.norm((np.stack([ax, h[:, 1], h[:, 2]], 1) - TESTA['occhio']) * [1, 1.2, .8], axis=1)
    z = gradino(.090, -.060, h[:, 2]); dt = te * gradino(.115, .070, h[:, 2]) * gradino(.018, .028, o) * (1.5 - .4 * z) * gradino(.75, .35, ore); interno = gradino(.35, -.35, n[:, 0] * np.sign(p[:, 0])) * d2('femore', 'omero', 'tibia', 'avambraccio'); ing = np.exp(-((p[:, 0] / .07) ** 2 + ((p[:, 1] - .47) / .09) ** 2 + ((p[:, 2] + .46) / .10) ** 2))
    f = fango(p) * (te < .5); ct = b('coda4', 'coda5') + .35 * b('coda2', 'coda3'); piedi_su = d2('mano', 'piede') * gradino(.05, .10, p[:, 1]); den = (1.45 * collo + tr * (.98 + .10 * su) + gambe * .95 * gradino(.05, .11, p[:, 1]) + .85 * piedi_su) * (1 - .85 * interno) * (1 - .9 * np.clip(ing, 0, 1)) * gradino(.45, .15, te + ore * .6) + dt + 1.5 * ct; den = den * (1 - .12 * f) * (piedi - d2('mano', 'piede') < .35)
    og = Q.dentro_orecchio(p, n, h, W, sk); den = np.where(og > .25, 0, den)
    L = .064 * tr + .074 * collo + te * (.014 + .036 * z ** 1.3 + .022 * z * gradino(-.03, -.08, h[:, 1])) + (gambe + d2('mano', 'piede')) * (.017 + .031 * gradino(.24, .42, p[:, 1])) + .058 * ct + .012 * b('torace') * gradino(.2, .8, n[:, 2]); L = L * (1 - .30 * croste(p) * (te < .5)); return den, np.maximum(L, .013), .115 + .04 * collo + .05 * te * z + .06 * ct

C = {k: np.array(v) for k, v in dict(fianco=(.335, .268, .205), dorso=(.142, .116, .100), cresta=(.105, .084, .072), guancia=(.440, .385, .320), zampa=(.300, .240, .188), grigio=(.400, .375, .345), nero=(.078, .068, .064), punta=(.560, .465, .345), fango=(.600, .515, .405), fango2=(.480, .398, .302), pelle=(.215, .160, .148)).items()}
def colora(p, n, d, W, sk, HD, A, ao):
    """Setole bruno scure, schiena quasi nera, guancia grigia, muso e zampe scuri, fango secco sulle spalle."""
    b, d2 = gruppi(W, sk); h = locale(QUESTO, p, HD); ax = np.abs(h[:, 0]); hs = np.stack([ax, h[:, 1], h[:, 2]], 1); te = b('testa', 'mandibola'); ore = d2('orecchio'); N1 = Q.RUM.nuvole(p * 8, 3) - .5; N2 = Q.RUM2.nuvole(p * 32, 2) - .5; por = Q.RUM.nuvole(p * 420, 2); tin = lambda c: np.tile(c, (len(p), 1))
    y = p[:, 1] - np.interp(p[:, 2], [-.5, -.2, .2, .45, .6], [.62, .66, .74, .70, .70]) + N1 * .12; col = mescola(tin(C['fianco']), C['dorso'], gradino(-.06, .07, y)); col = mescola(col, C['dorso'] * 1.05, gradino(-.16, -.32, y) * .75); st = Q.RUM.nuvole(p * [70, 30, 26], 2); col = mescola(col, C['punta'], gradino(.52, .80, st) * .10 * gradino(-.30, -.05, y)); col = mescola(col, C['grigio'], gradino(.46, .74, Q.RUM2.nuvole(p * [48, 22, 17], 3)) * .44 * gradino(-.34, -.10, y))
    zam = np.clip(d2('avambraccio', 'mano', 'ditaA', 'tibia', 'piede', 'ditaP') * 1.2, 0, 1) * gradino(.46, .24, p[:, 1] + N1 * .10); zc = mescola(tin(C['zampa']), C['nero'] * 1.35, gradino(.40, .75, Q.RUM.nuvole(p * [16, 10, 16], 2)) * .30 + .25 * gradino(.12, .05, p[:, 1])); col = mescola(col, zc, zam * .80)
    # testa: fronte bruna, muso che si scurisce, guancia grigia che sfuma nel collo
    f = mescola(tin(C['fianco'] * .84), C['dorso'], gradino(.030, .075, h[:, 1] + .25 * h[:, 2] + N2 * .03) * .75); f = mescola(f, C['pelle'] * .72, gradino(.150, .250, h[:, 2] + N2 * .06)); gua = np.exp(-(((h[:, 1] + .040 + N2 * .02) / .030) ** 2 + ((h[:, 2] - .075) / .070) ** 2)); gua = np.maximum(gua, .80 * np.exp(-(((h[:, 1] + .010 + N2 * .02) / .034) ** 2 + ((h[:, 2] - .030) / .055) ** 2))); f = mescola(f, C['guancia'] * 1.08, gua * .82); lab_ = gradino(-.022, -.042, h[:, 1] + N2 * .01) * gradino(.10, .15, h[:, 2]) * gradino(.27, .24, h[:, 2]); f = mescola(f, C['guancia'] * .85, lab_ * .30)
    o = np.array(TESTA['occhio']); oh = hs - o; l2, su2, g_ = Q.assi_occhio(TESTA); r = np.sqrt(((oh @ l2) / 1.55) ** 2 + (oh @ su2) ** 2 + ((oh @ g_) * .5) ** 2) / TESTA['r_occhio']; f = mescola(f, C['guancia'] * 1.10, gradino(3.4, 1.5, r + N2 * 1.2) * .62); f = mescola(f, C['nero'] * 1.3, gradino(1.10, .98, r) * .54); lac = np.exp(-(((h[:, 1] - .020 + .45 * (h[:, 2] - .100)) / .005) ** 2)) * gradino(.092, .102, h[:, 2]) * gradino(.140, .115, h[:, 2]) * (ax > .02); f = mescola(f, C['nero'], lac * .10); col = mescola(col, f, np.clip(te * 1.15, 0, 1))
    dentro = ore * gradino(.15, .6, n @ unita(V(0, .1, 1))); col = mescola(col, mescola(tin(C['dorso'] * .95), np.array([.30, .225, .195]), dentro * .80), np.clip(ore * 1.1, 0, 1)); con = (.95 * (1 - .25 * te - .4 * ore))[:, None]; col = col * (1.06 + con * (A[:, None] - .60)) * (1 + N1[:, None] * .22) * (1 + N2[:, None] * .18); ruv = .80 + .12 * A; ril = np.ones(len(p))
    col = mescola(col, C['cresta'], gradino(.046, .016, np.abs(p[:, 0]) + N2 * .02) * gradino(.1, .6, n[:, 1]) * gradino(-.36, -.28, p[:, 2]) * (te < .5) * .85)   # pelle scura sotto la cresta
    fa = fango(p) * (te < .5); cf = mescola(tin(C['fango2']), C['fango'], gradino(.25, .75, Q.RUM2.nuvole(p * 9, 2))) * (.90 + .34 * (A[:, None] - .45)) * (.95 + .10 * por[:, None]); cf = cf * (.84 + .24 * croste(p))[:, None]; fa = fa * (.72 + .28 * gradino(.30, .80, A + .30 * croste(p))); col = mescola(col, cf, fa * .88); ruv = np.maximum(ruv, fa * .97); ril = ril * (1 - .20 * croste(p)); col = mescola(col, C['nero'] * .7, fessura(p) * .8)
    # segni sul muso, pieghe e disco umido
    ru = te * rughe(h); col = col * (1 - .05 * np.clip(-ru, 0, 1))[:, None]; mu = te * gradino(.19, .25, h[:, 2]); ril = ril * (1 - .55 * mu); ruv = ruv - .14 * mu; na = te * gradino(.2985, .3025, h[:, 2] + .0070 * (RUM.nuvole(h * 120, 2) - .5)) * (b('testa') > .5); nar = na * gradino(1.12, .75, np.sqrt(((ax - .0150) / .0082) ** 2 + ((h[:, 1] + .0200) / .0104) ** 2)); col = mescola(col, np.array([.350, .232, .212]) * (.72 + .6 * por[:, None]) * (1 - .18 * gradino(.030, .040, np.hypot(ax, h[:, 1] + .0185)))[:, None], na); col = mescola(col, np.array([.035, .025, .024]), nar); col = col * (1 - na * (.14 * pori(h) + .16 * solchi(h)))[:, None]; ruv = np.where(na > .5, .22 + .40 * gradino(.35, .65, RUM.nuvole(h * 85, 3)) + .15 * por + .3 * nar, ruv); ril = ril * (1 - .85 * na)
    # bocca: palato e letto della lingua rosa scuro, labbra nere
    q = in_bocca(h); sopra = b('testa') > b('mandibola'); dv = np.where(sopra, q[:, 0], q[:, 1]); in_ = te * gradino(.0026, .0006, dv) * (h[:, 2] > .095); vs = n @ HD[1](np.array([[0, 1, 0]]))[0]; gm = -((h[:, 1] - CER[1]) * np.cos(APE) + (h[:, 2] - CER[2]) * np.sin(APE)); bordo = np.where(sopra, gradino(-.25, -.65, vs) * gradino(-.044, -.050, h[:, 1]), gradino(.0060, .0020, gm + N2 * .003)) * gradino(.135, .175, h[:, 2]) * gradino(.301, .297, h[:, 2])
    ge = np.zeros(len(p)); kz = np.where((te > .5) & (h[:, 2] > .15) & (h[:, 2] < .26))[0]; tz, dz = lungo_zanna(p[kz]) if len(kz) else (ge[kz], ge[kz]); ge[kz] = gradino(.026, .017, dz) * gradino(.62, .40, tz); buio = np.zeros(len(p)); buio[kz] = gradino(.0165, .0125, dz) * gradino(.62, .40, tz); col = mescola(col, np.array([.270, .150, .132]) * (.75 + .4 * por[:, None]), ge * .80); col = mescola(col, np.array([.050, .030, .028]), buio * .8); ruv = np.where(ge > .5, .66, ruv); lab = te * (1 - in_) * (1 - ge) * np.maximum(gradino(.0070, .0035, dv) * gradino(.150, .185, h[:, 2]), bordo) * (1 - na); col = mescola(col, np.array([.42, .165, .150]) * (.70 + .45 * por[:, None]) * (1 - .55 * gradino(.165, .115, h[:, 2]))[:, None], in_); col = mescola(col, C['pelle'] * .50, np.clip(lab, 0, 1)); ruv = np.where(in_ > .5, .34, np.where(lab > .5, .62, ruv)); ril = ril * (1 - in_) * (1 - .6 * lab); return np.clip(col, 0, 1), np.clip(ruv, .05, 1), ril

LINEE = {}
def lungo_zanna(p):
    """Quanto si e' avanti lungo la zanna piu' vicina, 0 radice 1 punta."""
    if not LINEE: LINEE['c'] = [np.array([H_(x) for x in curva(P, 40)]) for P in (ZANNA, FERINO)]
    q = np.abs(p) * V(1, 0, 0) + p * V(0, 1, 1); best = np.full(len(p), 9.); t = np.zeros(len(p))
    for c in LINEE['c']: d = np.linalg.norm(q[:, None] - c[None], axis=2); m = d.min(1); k = m < best; best[k] = m[k]; t[k] = d.argmin(1)[k] / 39.
    return t, best
def colora_pezzo(k, p, n, c):
    por = Q.RUM.nuvole(p * 300, 2)[:, None]
    if k == 1:
        so = p[:, 1] > .74; lon = np.linalg.norm(p - c[:, :3], axis=1) > .035
        if lon.any():   # livello lontano: cresta, coda, zoccoli e zanne; gli occhi tengono il loro colore
            u = lon; q = p[u]; o_ = por[u]; s_ = so[u]; co = (q[:, 2] < -.45) & (q[:, 1] > .25) & (np.abs(q[:, 0]) < .05); zo = q[:, 1] < .12; col = np.where(s_[:, None], C['cresta'] * (.9 + .5 * o_), avorio(q)[0]); col = np.where(co[:, None], C['dorso'] * (.9 + .5 * o_), col); col = np.where(zo[:, None], colora_pezzo(3, q, n[u], c[u])[0], col); R, ru = np.empty((len(p), 3)), np.empty(len(p)); R[u] = col; ru[u] = np.where(s_ | co, .9, np.where(zo, .52, .4))
            if (~u).any(): R[~u], ru[~u] = colora_pezzo(1, p[~u], n[~u], c[~u])
            return R, ru
        v = unita(p - c[:, :3]); s = c[:, 3:]; a = np.arccos(np.clip((v * s).sum(1), -1, 1)); ir, bo = V(.64, .310, .085), V(.26, .105, .035); z = Q.RUM.nuvole(p * 900, 2)[:, None]; col = ir * (.75 + .5 * z) + (bo - ir) * gradino(.40, .66, a)[:, None]; col = np.where((a < .32)[:, None], .010, col); col = np.where((a > .70)[:, None], V(.030, .022, .018), col); col = np.where((a > .90)[:, None], V(.30, .20, .17), col); lu = unita(s + V(.16, .34, 0)); return col + (V(1., .97, .90) - col) * gradino(.20, .12, np.arccos(np.clip((v * lu).sum(1), -1, 1)))[:, None], np.full(len(p), .05)
    if k == 2: return avorio(p)
    if k == 3: v = np.sin(p[:, 1:2] * 900 + 4 * por) * .5 + .5; col = V(.128, .110, .098) * (.72 + .35 * por + .22 * v); col = mescola(col, C['fango2'] * .9, gradino(.030, .004, p[:, 1]) * gradino(.35, .65, por[:, 0]) * .6); return col, np.full(len(p), .52)
    if k == 5: return Q.palpebra_dipinta(p, c, C['guancia'] * .80, QUESTO)
    return Q.pezzo_comune(k, p, n, c)
def avorio(p):
    """Zanne: gialle e sporche alla radice, chiare a meta', punta consumata e graffiata."""
    t, d = lungo_zanna(p); por = Q.RUM.nuvole(p * 260, 2); gr = Q.RUM2.nuvole(p * [420, 60, 160], 2); col = mescola(np.tile(V(.800, .735, .585), (len(p), 1)), V(.400, .275, .150), gradino(.84, .42, t + (por - .5) * .14)); col = mescola(col, V(.880, .840, .730), gradino(.70, .95, t) * .7); den = d > .016; col = col * (0.90 + .12 * por - .10 * gradino(.55, .80, gr) * (1 - den))[:, None]; col = np.where(den[:, None], V(.90, .83, .66) * (.80 + .3 * por[:, None]), col); return col, np.full(len(p), .34)

# ---------------------------------------------------------------- piastre del Cinghiale Corazzato: accessorio acc_piastre, spento negli altri
CAMPO = []
def raggio(cam, o, d, lung=.45, n=260):
    """Ultimo punto dentro la pelle andando da o verso d."""
    t = np.linspace(0, lung, n); i = np.where(cam(o + d * t[:, None]) < 0)[0]; return o + d * t[i[-1] if len(i) else 0]
FASCE = [(.335, .165, 56, .030, 'torace'), (.205, .045, 62, .024, 'torace'), (.085, -.075, 64, .021, 'dorso'), (-.035, -.190, 64, .020, 'lombi'), (-.150, -.300, 64, .022, 'lombi'), (-.262, -.430, 62, .024, 'bacino')]
def piastre(sk, liv):
    """Lame di ferro sovrapposte ai due lati della schiena, aperte sul filo per lasciar uscire la cresta, e frontale sulla testa."""
    cam = CAMPO[0]; nu, nv = ((6, 2), (5, 2), (3, 1))[liv]; R = []
    def lama(X, osso, uv):   # X: griglia (nu+1, nv+1, 3) di punti esterni; il bordo gira in dentro e da' lo spessore
        a, b = X.shape[:2]; cen = X.mean((0, 1)); nn = unita(np.cross(X[-1, 0] - X[0, 0], X[0, -1] - X[0, 0])); nn = nn if nn @ (cen - V(0, .55, cen[2])) > 0 else -nn; P = list(X.reshape(-1, 3)); U = list(uv.reshape(-1, 2)); F = [z for i in range(a - 1) for j in range(b - 1) for q in [i * b + j] for z in ((q, q + 1, q + b + 1), (q, q + b + 1, q + b))]
        giro = [(i, 0) for i in range(a)] + [(a - 1, j) for j in range(1, b)] + [(i, b - 1) for i in range(a - 2, -1, -1)] + [(0, j) for j in range(b - 2, 0, -1)]; o = len(P); m = len(giro)
        for i, j in giro: P.append(X[i, j]); U.append(uv[i, j])
        for i, j in giro: P.append(X[i, j] + (cen - X[i, j]) * .035 - nn * .013); U.append(uv[i, j] * .96 + .02)
        P, F = np.array(P), np.array(F); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); F = F if (fn @ nn).sum() > 0 else F[:, ::-1]; B = np.array([z for k in range(m) for l in [(k + 1) % m] for z in ((o + k, o + l, o + m + l), (o + k, o + m + l, o + m + k))]); fn = np.cross(P[B[:, 1]] - P[B[:, 0]], P[B[:, 2]] - P[B[:, 0]]); g = (fn * (P[B].mean(1) - cen)).sum(1) < 0; B[g] = B[g][:, ::-1]
        F = np.concatenate([F, B]); W = np.zeros((len(P), len(sk.ossa))); W[:, sk.ix[osso]] = 1; R.append(dict(P=P, N=Q.normali(P, F), uv=np.array(U), W=W, F=F))
    for z0, z1, giu, fuori, osso in FASCE:
        X = np.empty((nu + 1, nv + 1, 3)); uv = np.empty((nu + 1, nv + 1, 2))
        for i, an in enumerate(np.radians(np.linspace(15, giu, nu + 1))):
            r0 = max(np.linalg.norm(raggio(cam, V(0, .60, z), V(np.sin(an), np.cos(an), 0)) - V(0, .60, z)) for z in np.linspace(z0, z1, 4))
            for j, v in enumerate(np.linspace(0, 1, nv + 1)):
                z = z0 + (z1 - z0) * v - .030 * np.sin(np.radians(giu) * i / nu) * (1 - v); d = V(np.sin(an), np.cos(an), 0); q = raggio(cam, V(0, .60, z), d); q = q + (V(0, .60, z) + d * r0 - q) * .45; X[i, j] = q + d * (fuori + .010 * v); uv[i, j] = (i / nu, v)
        for l in (1, -1): lama(X * V(l, 1, 1), osso, uv)
    X = np.empty((nu + 1, nv + 1, 3)); uv = np.empty((nu + 1, nv + 1, 2)); su = D_(np.array([[0, 1., 0]]))[0]   # frontale
    for i, z in enumerate(np.linspace(-.020, .225, nu + 1)):
        for j, x in enumerate(np.linspace(-1, 1, nv + 1)): la = np.interp(z, [-.02, .06, .15, .225], [.040, .034, .024, .013]); q = raggio(cam, H_((x * la, -.03, z)), su, .22); X[i, j] = q + su * (.015 + .006 * (1 - abs(x))); uv[i, j] = (i / nu, (x + 1) / 2)
    lama(X, 'testa', uv); o = np.cumsum([0] + [len(z['P']) for z in R]); return {**{k: np.concatenate([z[k] for z in R]) for k in ('P', 'N', 'uv', 'W')}, 'F': np.concatenate([z['F'] + o[i] for i, z in enumerate(R)])}
def ferro(lato=512):
    """Ferro battuto con bordo di bronzo ribattuto, borchie, colpi e ruggine. u lungo la lama, v di traverso."""
    v, u = np.meshgrid((np.arange(lato) + .5) / lato, (np.arange(lato) + .5) / lato, indexing='ij'); p = np.stack([u * 5, v * 2.2, u * 0], -1).reshape(-1, 3); f = lambda R_, k, o=3: R_.nuvole(p * k @ GIRO, o).reshape(lato, lato); bo = np.minimum(np.minimum(u * 2.2, (1 - u) * 2.2), np.minimum(v, 1 - v)); orlo = gradino(.115, .100, bo); du = ((u * 9) % 1 - .5) / 9 * 2.2; bor = np.minimum(np.hypot(du, v - .19), np.hypot(du, v - .81)); te = gradino(.040, .034, bor)
    colpi = f(RUM, 5, 2); gr = np.zeros((lato, lato)); g = np.random.default_rng(8)
    for _ in range(46): a, b, an, l = g.random(), g.random(), g.normal(.6, .5), g.uniform(.04, .22); x, y = (u - a) * 2.2, v - b; t = np.clip(x * np.cos(an) + y * np.sin(an), 0, l); gr = np.maximum(gr, gradino(.0045, .0012, np.hypot(x - t * np.cos(an), y - t * np.sin(an))) * np.sin(np.pi * np.clip(t / l, .05, .95)))
    alt = .010 * colpi + .016 * orlo + .040 * te * np.sqrt(np.clip(1 - (bor / .042) ** 2, 0, 1)) - .006 * gr + .002 * f(RUM2, 30, 2); ru = .7 * gradino(.60, .76, f(RUM2, 3.2, 4) + .18 * gradino(.16, .10, bo)) * (1 - .5 * te); m = lambda a, b, t: a + (np.array(b) - a) * t[..., None]; col = np.tile(V(.470, .475, .490), (lato, lato, 1)) * (.72 + .5 * f(RUM, 12, 3))[..., None]; col = m(col, V(.720, .560, .300), np.maximum(orlo, te) * .92); col = m(col, V(.78, .78, .78), gr * .7); col = m(col, V(.300, .165, .090), ru * .75); col = col * (1 - .45 * gradino(.060, .040, bor) * (1 - te) - .35 * gradino(.135, .115, bo) * (1 - orlo))[..., None]
    gy, gx = np.gradient(alt * lato); no = unita(np.stack([-gx * .9, -gy * .9, np.ones_like(gx)], -1)); q = lambda A: (np.clip(A, 0, 1) * 255 + .5).astype(np.uint8); return q(col), q(no * .5 + .5), q(np.stack([1 - .4 * gradino(.060, .040, bor) * (1 - te), .46 + .22 * f(RUM2, 9, 3) + .25 * ru - .15 * gr, .92 - .75 * ru], -1))
_scrivi = Q.scrivi_glb
def stessa_scatola(g, parti, sk):
    """Due triangoli di area nulla ai capi del corpo: le piastre occupano la stessa scatola del corpo, cosi' la compressione le arrotonda allo stesso modo e pelle e ossa valgono uguali per tutte e due."""
    P = np.concatenate([z[1]['P'] for z in parti]); W = np.concatenate([z[1]['W'] for z in parti]); a, b = P.min(0), P.max(0); q, w = [], []
    for i, osso in ((P[:, 2].argmin(), 'bacino'), (P[:, 2].argmax(), None), (P[:, 1].argmin(), None), (P[:, 1].argmax(), 'torace')): q.append(P[i] * (V(0, 1, 1) if osso else 1)); w.append(np.eye(len(sk.ossa))[sk.ix[osso]] if osso else W[i])
    o = len(g['P']); return dict(P=np.concatenate([g['P'], q]), N=np.concatenate([g['N'], np.tile(V(0, 1, 0), (4, 1))]), uv=np.concatenate([g['uv'], np.zeros((4, 2))]), W=np.concatenate([g['W'], w]), F=np.concatenate([g['F'], [(o, o, o + 1), (o + 2, o + 2, o + 3)]]))
def scrivi_glb(percorso, nome, sk, parti, texture, anim, extra):
    """Il file di sempre, poi le piastre passano su un nodo loro (acc_piastre) con le stesse ossa."""
    import json, struct
    liv = int(extra['livello']); t = len(texture); fe = ferro((512, 256, 128)[liv]); parti = parti + [('piastre', stessa_scatola(piastre(sk, liv), parti, sk), dict(name='piastre', doubleSided=True, normalTexture=dict(index=t + 1), occlusionTexture=dict(index=t + 2), pbrMetallicRoughness=dict(baseColorTexture=dict(index=t), metallicRoughnessTexture=dict(index=t + 2), metallicFactor=1)))]; _scrivi(percorso, nome, sk, parti, texture + list(zip(('piastre_colore', 'piastre_normal', 'piastre_orm'), fe)), anim, extra)
    b = open(percorso, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); resto = b[20 + n:]; j['meshes'].append(dict(name='piastre_forma', primitives=[j['meshes'][0]['primitives'].pop()])); j['nodes'][-1]['children'].append(len(j['nodes'])); j['nodes'].append(dict(name='acc_piastre', mesh=1, skin=0, extras=dict(accessorio=True))); js = json.dumps(j).encode(); js += b' ' * (-len(js) % 4); open(percorso, 'wb').write(struct.pack('<4sII', b'glTF', 2, 20 + len(js) + len(resto)) + struct.pack('<I4s', len(js), b'JSON') + js + resto); print('  piastre:', len(parti[-1][1]['F']), 'triangoli')
Q.scrivi_glb = scrivi_glb

# ---------------------------------------------------------------- movimenti
def animazioni_proprie(r, F0, k, chiavi):
    """Tutto rigido e pesante: la schiena non si piega, lavora il collo. Testa: gradi positivi = giu'."""
    s, c, pi2 = np.sin, np.cos, 2 * np.pi; A = ANDATURE; PIEDI = dict(As=(0, 0, .030 * k, 0, 0), Ad=(0, 0, -.040 * k, 0, 0), Ps=(0, 0, -.045 * k, 0, 0), Pd=(0, 0, .040 * k, 0, 0))
    F0 = {**F0, **PIEDI, 'pos': (0, -.014 * k, 0), 'collo1': (4, 0, 0), 'collo2': (3, 0, 0), 'testa': (-5, 0, 0), 'coda': (2, 0), 'cresta': 0., 'grugno': (0, 0, 0), 'bocca': .02}
    R3 = lambda x: np.array(x, float) * k; colpetto = lambda t, a, d: np.sin(np.pi * np.clip((t - a) / d, 0, 1)) ** 2
    def fermo(t):
        w = pi2 * t / 4; q = s(2 * w); f = colpetto(t, .5, .16) + colpetto(t, .72, .16) + colpetto(t, 2.9, .18); o = colpetto(t, 1.55, .22) + .8 * colpetto(t, 1.8, .2); m = colpetto(t, 2.2, .9)
        return {**F0, **dict(pos=R3((.007 * s(w), -.016 + .004 * q, 0)), dorso=(.7 * q, 0, 0), torace=(-1.1 * q, 0, .7 * s(w)), collo1=(4 + 1.6 * q, 4 * s(w - .5), 0), collo2=(3, 5 * s(w - .8), 0), testa=(-5 - 1.2 * q + 3 * m, 3 * s(w - 1.1), 2.5 * s(w)), grugno=(-13 * f, 3 * s(3 * w), 0), naso=.35 * f, orecchie=(-14 * o, 9 * o), coda=(2 + q + 5 * colpetto(t, 1.1, .7), 13 * s(2 * w + 1) * (.35 + m)), bocca=.02 + .03 * m, ciglio=.35, occhi=np.exp(-((t - 3.35) / .055) ** 2), sc_s=-1.2 * q, sc_d=-1.2 * q, su_s=.004 * q * k, su_d=.004 * q * k)}
    r['fermo'] = (4., fermo, True)
    def cammina(t):   # trotto corto: zampe in diagonale, quasi dritte, tutto il peso che batte sulle spalle
        T = A['Tp']; w = pi2 * t / T; q = M.andatura(t, T, A['passo'], .55, dict(Ps=0, Ad=.05, Pd=.5, As=.55), (.058 * k, .040 * k), .50, k, (.010 * k, -.030 * k), .034, (-6., -14.)); b = s(2 * w + .9)
        q.update(pos=R3((.007 * s(w), -.026 + .013 * b, 0)), rot=(.8 * s(2 * w + .2), 1.2 * c(w), 2.4 * s(w)), torace=(.8 * b, 0, -1.4 * s(w)), collo1=(7 - 3.2 * s(2 * w + .2), -1.5 * c(w), 0), collo2=(3, 0, 0), testa=(-8 + 2.8 * s(2 * w - .5), 0, -1.2 * s(w)), coda=(4 + 3 * b, 9 * s(w + 1)), orecchie=(5 * s(2 * w - .8), 3 * s(2 * w)), bocca=.04, ciglio=.4, cresta=.06 + .05 * s(2 * w)); return q
    r['cammina'] = (A['Tp'], cammina, True)
    def corre(t):   # galoppo rigido, groppa che sobbalza, testa bassa e tesa, coda dritta in su
        T = A['Tc']; w = pi2 * t / T; q = M.andatura(t, T, A['corsa'], .22, dict(Pd=0, Ps=.13, Ad=.46, As=.60), (.105 * k, .085 * k), .42, k, (.045 * k, -.060 * k), .014, (-26., -28.)); e = c(w - 2.2); f = s(w - .5)
        q.update(pos=R3((0, -.050 + .024 * c(2 * (w - 2.35)), 0)), rot=(-.5 + 6.5 * s(w - 2.3), 0, 1.6 * s(w)), lombi=(1 - 4.5 * e, 0, 0), dorso=(1 - 3 * e, 0, 0), torace=(2.5 * e, 0, 0), collo1=(4 - 5 * s(w - 2.5), 0, 0), collo2=(2 + 1.5 * f, 0, 0), testa=(-11 + 3 * s(w - 1.2), 0, 0), codab=27, coda=(4 + 5 * c(w - 1.4), 6 * s(w)), orecchie=(-30 + 5 * f, 6), bocca=.22 + .06 * f, labbro=4, naso=.2, ciglio=.9, occhi=.05, cresta=.62 + .12 * s(w - 1.8)); return q
    r['corre'] = (A['Tc'], corre, True)
    ira = dict(orecchie=(-34, 10), ciglio=1.2, naso=.8, labbro=10, occhi=.0)
    P = lambda z, y=0., a=0., b=0.: (0, y * k, z * k, a, b)
    # incornata: si raccoglie basso e di lato, un passo, strappo delle zanne in su e di traverso
    inc = [(0, F0), (.27, dict(pos=R3((-.015, -.070, -.095)), rot=(3, 0, 0), torace=(2, 5, 0), collo1=(20, 8, 0), collo2=(12, 8, 0), testa=(15, 6, 16), cresta=.9, bocca=.06, grugno=(-6, 0, 0), sc_s=8, sc_d=8, su_s=.022 * k, su_d=.022 * k, codab=18, coda=(8, -6), **{**ira, 'occhi': .12, 'labbro': 5})),
           (.41, dict(pos=R3((0, -.060, .120)), rot=(2, 0, 0), collo1=(22, 6, 0), collo2=(13, 6, 0), testa=(13, 4, 10), As=P(.30, 0, -8), Ps=P(-.045, 0, 24, 8), Pd=P(.04, 0, 20, 6), sc_s=-10, cresta=1., bocca=.07, codab=30)),
           (.50, dict(pos=R3((.015, -.046, .175)), rot=(-2, 0, 3), torace=(-2, -3, 3), collo1=(4, -5, 4), collo2=(-2, -5, 6), testa=(3, -4, -22), Ad=P(.10), bocca=.09, occhi=.16, grugno=(-8, 0, 0), su_s=0, su_d=0, Ps=P(-.045, 0, 36, 10), Pd=P(.04, 0, 32, 10), codab=40)),
           (.59, dict(pos=R3((.012, -.038, .180)), collo1=(0, -9, 5), collo2=(-6, -9, 7), testa=(-3, -6, -30), bocca=.11)), (.74, dict(pos=R3((0, -.035, .110)), rot=(0, 0, 0), torace=(0, 0, 0), collo1=(9, -2, 0), collo2=(5, -2, 0), testa=(-2, -2, -5), bocca=.06, occhi=.15, grugno=(0, 0, 0), Ps=PIEDI['Ps'], Pd=PIEDI['Pd'], Ad=P(-.04), cresta=.8, codab=15)),
           (.90, dict(pos=R3((0, -.022, .035)), collo1=(6, 0, 0), collo2=(4, 0, 0), testa=(-4, 0, 0), As=PIEDI['As'], sc_s=0, sc_d=0, orecchie=(-14, 4), labbro=3, naso=.2, ciglio=.6, cresta=.5, bocca=.05, codab=4)), (1.05, {**F0, 'cresta': 0.})]
    r['attacca1'] = (1.05, lambda t: chiavi(inc, t), False)
    # carica: gratta due volte la terra con la testa bassa, si rannicchia, parte, e solleva le zanne nell'impatto
    v = .50; basso = dict(collo1=(21, 0, 0), collo2=(13, 0, 0), testa=(13, 0, 0)); gr = lambda z, y, a, b: dict(Ad=(0, y * k, z * k, a, b))
    car = [(0, F0), (.15, dict(pos=R3((.022, -.045, -.030)), rot=(2, 0, -2), cresta=.75, bocca=.08, sc_d=-8, codab=20, coda=(10, 5), **basso, **ira, **gr(.10, .085, 42, 46))), (.22, dict(sc_d=-4, **gr(.13, .006, -4, 8))), (.32, dict(testa=(15, 3, 2), sc_d=10, grugno=(-12, 0, 0), **gr(-.17, .006, 40, 14))), (.40, dict(cresta=1., grugno=(0, 0, 0), sc_d=-8, testa=(13, -2, -2), **gr(.09, .090, 44, 46))),
           (.46, dict(**gr(.13, .006, -4, 8))), (.55, dict(pos=R3((.012, -.075, -.085)), rot=(3, 0, 0), sc_d=10, grugno=(-12, 0, 0), bocca=.16, codab=34, **gr(-.15, .006, 40, 14))), (.62, dict(pos=R3((0, -.080, -.110)), rot=(1, 0, 0), lombi=(5, 0, 0), su_s=.02 * k, su_d=.02 * k, Ad=P(-.04), Ps=P(-.045, 0, 14, 4), Pd=P(.04, 0, 12, 4))),
           (.72, dict(pos=R3((0, -.010, .200)), rot=(-7, 0, 0), lombi=(-3, 0, 0), collo1=(19, 0, 0), collo2=(12, 0, 0), testa=(14, 0, 0), As=P(.40, .13, 30, 40), Ad=P(.30, .11, 40, 44), Ps=P(-.045, 0, 50, 18), Pd=P(.04, 0, 50, 18), sc_s=-24, sc_d=-18, su_s=0, su_d=0, codab=60, coda=(14, 0))),
           (.80, dict(pos=R3((0, -.055, v - .04)), rot=(5, 0, 0), lombi=(4, 0, 0), collo1=(12, 0, 0), collo2=(8, 0, 0), testa=(7, 0, -6), As=P(v + .12, 0, -10), Ad=P(v + .02, 0, -6), Ps=P(.26, .09, 50, 60), Pd=P(.34, .08, 46, 56), sc_s=-6, sc_d=0, su_s=.02 * k, su_d=.02 * k)),
           (.86, dict(pos=R3((0, -.040, v + .05)), rot=(1, 0, 0), collo1=(6, 0, 0), collo2=(1, 0, 0), testa=(-1, 0, 7), bocca=.07, occhi=.16, grugno=(-8, 0, 0), Ps=P(v - .07, 0, 4), Pd=P(v + .02, 0, 4), lombi=(2, 0, 0), su_s=0, su_d=0)), (.95, dict(pos=R3((0, -.022, v + .05)), rot=(-3, 0, 0), collo1=(0, 3, 2), collo2=(-6, 3, 3), testa=(-9, 4, 13), bocca=.09)),
           (1.10, dict(pos=R3((0, -.050, v - .09)), rot=(1, 0, 0), lombi=(0, 0, 0), collo1=(9, 0, 0), collo2=(6, 0, 0), testa=(-2, 0, 0), bocca=.06, occhi=.15, grugno=(0, 0, 0), cresta=.85, codab=26, As=P(.28), Pd=P(.27), sc_s=0)), (1.25, dict(pos=R3((0, -.040, .150)), Ad=PIEDI['Ad'], Ps=PIEDI['Ps'], cresta=.65, orecchie=(-18, 4), labbro=3, naso=.3, ciglio=.7, codab=10)), (1.37, dict(pos=R3((0, -.024, .035)), collo1=(6, 0, 0), collo2=(4, 0, 0), testa=(-4, 0, 0), As=PIEDI['As'], Pd=PIEDI['Pd'], cresta=.35, orecchie=(-8, 0), bocca=.04, codab=3)), (1.45, {**F0, 'cresta': .2})]
    r['attacca2'] = (1.45, lambda t: chiavi(car, t), False)
    # sbuffo: annusa in alto, si gonfia con la cresta che si rizza, poi due soffi secchi e una zampata
    sb = [(0, F0), (.35, dict(collo1=(-3, 0, 0), collo2=(-3, 0, 0), testa=(-14, 0, 0), grugno=(-14, 0, 0), naso=.4, orecchie=(8, -4))), (.75, dict(pos=R3((0, .004, -.050)), rot=(-3, 0, 0), torace=(-3, 0, 0), collo1=(-7, 0, 0), collo2=(-4, 0, 0), testa=(-10, 0, 0), cresta=.8, grugno=(-6, 0, 0), orecchie=(-22, 8), ciglio=1., bocca=.10, codab=30, coda=(9, 0), Ad=P(-.02, .075, 34, 40))), (.95, dict(cresta=1., Ad=P(-.02, .10, 42, 46))),
          (1.05, dict(pos=R3((0, -.060, .035)), rot=(4, 0, 0), torace=(2, 0, 0), collo1=(19, 0, 0), collo2=(9, 0, 0), testa=(4, 0, 0), bocca=.28, naso=1., labbro=11, grugno=(12, 0, 0), occhi=.12, Ad=P(-.02), su_d=.022 * k)), (1.18, dict(testa=(0, 0, 0), collo1=(15, 0, 0), bocca=.15, grugno=(-8, 0, 0), su_d=.008 * k)), (1.34, dict(pos=R3((0, -.034, -.010)), collo1=(6, 0, 0), testa=(-8, 0, 0), bocca=.10, naso=.5)), (1.46, dict(pos=R3((0, -.055, .030)), collo1=(18, 5, 0), testa=(5, 5, 5), bocca=.30, naso=1., grugno=(12, 0, 0))), (1.60, dict(testa=(1, -5, -6), collo1=(14, -5, 0), bocca=.14, grugno=(-6, 0, 0))), (1.74, dict(testa=(0, 5, 6), collo1=(13, 4, 0), bocca=.10, orecchie=(-26, 14))), (1.90, dict(pos=R3((0, -.030, 0)), rot=(0, 0, 0), torace=(0, 0, 0), collo1=(8, -1, 0), collo2=(4, 0, 0), testa=(-3, 0, 0), bocca=.06, naso=.3, labbro=3, grugno=(0, 0, 0), occhi=0, cresta=.7, codab=12, su_d=0, Ad=PIEDI['Ad'])), (2.5, F0)]
    r['ululato'] = (2.5, lambda t: chiavi(sb, t), False)
    # grufola: il disco si pianta in terra, spinge avanti e rivolta le zolle; poi alza la testa e mastica
    gu = dict(pos=R3((0, -.045, .020)), rot=(5, 0, 0), dorso=(2, 0, 0), su_s=.030 * k, su_d=.030 * k, sc_s=4, sc_d=8); spinta = lambda t, y, u=0.: [(t, dict(collo1=(26, y, 0), collo2=(13, y, 0), testa=(8, y * .5, 0), grugno=(12, 0, 0), naso=0.)), (t + .22, dict(collo1=(23, y, 0), collo2=(12, y * .8, 0), testa=(4, y * .5, 3), grugno=(-6, 0, 0))), (t + .36, dict(collo1=(17, y * .8, 0), collo2=(9, y * .8, 0), testa=(-1, y * .5, -4), grugno=(-26, 0, 0), naso=.6))]
    mastica = [(3.70 + .16 * i, dict(bocca=.30 if i % 2 == 0 else .03, testa=(-6 + (2 if i % 2 else 0), 5 + (3 if i % 4 < 2 else -3), 3), orecchie=(3 * (i % 2), 3 * (i % 2)))) for i in range(7)]
    gr2 = [(0, F0), (.75, dict(**gu, orecchie=(6, -4), collo1=(20, 3, 0), collo2=(11, 3, 0), testa=(5, 2, 0), coda=(6, 8)))] + spinta(.95, 4) + spinta(1.52, -5) + spinta(2.10, 1) + [(2.70, dict(collo1=(25, -3, 0), collo2=(13, -3, 0), testa=(6, -3, 0), grugno=(0, 5, 0), coda=(5, -10))), (3.45, dict(pos=R3((0, -.020, 0)), rot=(0, 0, 0), dorso=(0, 0, 0), su_s=0, su_d=0, sc_s=0, sc_d=0, collo1=(1, 5, 0), collo2=(0, 6, 0), testa=(-8, 6, 3), grugno=(0, 0, 0), naso=0, orecchie=(8, -4), coda=(3, 6)))] + mastica + [(5.2, F0)]
    r['fermo2'] = (5.2, lambda t: chiavi(gr2, t), False)
    dolore = dict(labbro=6, naso=.6, ciglio=1.3, occhi=.80, orecchie=(-40, 14))
    col = [(0, F0), (.09, dict(pos=R3((-.105, -.125, -.075)), rot=(6, -7, 13), lombi=(0, 6, 0), torace=(3, -11, 5), collo1=(6, -20, 0), collo2=(2, -19, -5), testa=(-2, -17, -16), bocca=.12, cresta=.75, su_s=.062 * k, sc_s=16, su_d=-.012 * k, Ad=(.085 * k, 0, -.020 * k, 0, 0), codab=12, coda=(6, -26), **dolore)), (.21, dict(pos=R3((-.075, -.085, -.050)), rot=(4, -4, 7), torace=(2, -6, 3), lombi=(0, 3, 0), collo1=(8, -12, 0), collo2=(4, -11, -3), testa=(0, -9, -8), bocca=.08, occhi=.45, su_s=.034 * k, sc_s=8)), (.45, F0)]
    r['colpito'] = (.45, lambda t: chiavi(col, t), False)
    # morte: cedono i ginocchi davanti, il grugno ara la terra, poi il quintale crolla di lato: un rimbalzo piccolo e fermo
    fz = CADUTA * k
    mo = [(0, F0), (.14, dict(pos=R3((.02, -.05, -.05)), rot=(-3, 3, -5), torace=(1, -4, 3), collo1=(8, -8, 0), collo2=(5, -8, -3), testa=(0, -8, -10), bocca=.12, cresta=.5, **dolore)),
          (.42, dict(pos=R3((-.05, -.170, .04)), rot=(9, 0, 9), collo1=(8, 0, 3), collo2=(4, 0, 0), testa=(-4, 0, 5), bocca=.14, As=(0, .001, .30 * k, -58, 0), Ad=(0, .001, .32 * k, -60, 0), Ps=PIEDI['Ps'], Pd=PIEDI['Pd'], att=0., terra=0., occhi=.55, labbro=2, naso=.2, su_s=0)),
          (.74, dict(pos=(-fz, -.40 * k, 0), dentro_d=.02 * k, rot=(2, 0, 84), torace=(0, 0, 0), collo1=(5, -4, 0), collo2=(3, -5, 0), testa=(0, -6, 0), bocca=.12, labbro=0, naso=0, ciglio=.4, cresta=.35, att=1., terra=1., As=(.10 * k, .08 * k, .10 * k, 30, 30), Ad=(0, .02 * k, .14 * k, 14, 20), Ps=(.09 * k, .07 * k, .10 * k, 12, 20), Pd=(0, .02 * k, .03 * k, 8, 20), coda=(8, 10), orecchie=(-22, 0))),
          (.84, dict(rot=(2, -1, 93), collo1=(4, -8, 0), collo2=(3, -7, 0), testa=(-2, -8, 0), As=(.09 * k, .13 * k, .11 * k, 40, 36), Ps=(.08 * k, .11 * k, .10 * k, 20, 26), bocca=.15, occhi=.75)), (.96, dict(rot=(1, 0, 88), collo1=(5, -7, 0), collo2=(3, -7, 0), testa=(-3, -6, 0), bocca=.10)),
          (1.10, dict(rot=(1, -1, 90), collo1=(5, -6.6, 0), collo2=(3, -6.2, 0), testa=(-3, -5.9, 0), As=(0, .085 * k, .03 * k, 62, 62), Ps=(0, .05 * k, .07 * k, 24, 32), Ad=(0, .015 * k, .17 * k, 16, 44), cresta=.15, occhi=.92)), (1.6, dict(bocca=.05, ciglio=.1, occhi=1., cresta=0., orecchie=(-14, 0)))]
    r['morte'] = (1.6, lambda t: chiavi(mo, t), False)
    # caduto: ribaltato, scalcia, si gira sul petto e si rialza infuriato
    gi = [(0, F0), (.10, dict(pos=R3((-.05, -.07, -.04)), rot=(2, -4, 12), collo1=(8, -8, 0), testa=(0, -9, -10), bocca=.2, cresta=.5, **dolore)),
          (.36, dict(pos=(-fz * .85, -.36 * k, 0), dentro_d=.02 * k, rot=(2, 0, 80), lombi=(3, 0, 0), collo1=(5, -4.5, 0), collo2=(4, -5.5, 0), testa=(-2, -6, 0), bocca=.20, att=1., terra=1., As=(.10 * k, .10 * k, .09 * k, 30, 30), Ad=(0, .03 * k, .14 * k, 14, 20), Ps=(.09 * k, .09 * k, .10 * k, 12, 20), Pd=(0, .03 * k, .04 * k, 8, 20), coda=(8, 10))),
          (.47, dict(pos=(-fz, -.40 * k, 0), rot=(2, -1, 91), collo1=(4, -7.2, 0), collo2=(3, -6.2, 0), testa=(-2, -7, 0), bocca=.20, occhi=.75, As=(.03 * k, .12 * k, .13 * k, 46, 44), Ps=(.03 * k, .11 * k, .14 * k, 26, 32))), (.60, dict(rot=(2, -1, 90), testa=(-2, -6, 0), collo1=(4, -7, 0), collo2=(3, -7, 0), bocca=.14, As=(.02 * k, .09 * k, .06 * k, 40, 40), Ps=(.02 * k, .08 * k, .09 * k, 24, 32))),
          (.80, dict(rot=(2, 0, 86), collo1=(7, -4, -4), collo2=(5, -4, -4), testa=(-4, -5, -4), bocca=.12, labbro=4, naso=.5, ciglio=1.1, occhi=.35, As=(.07 * k, .10 * k, -.02 * k, 20, 20), Ad=(0, .05 * k, .08 * k, 30, 30), Ps=(.08 * k, .10 * k, .02 * k, 10, 20))), (.98, dict(rot=(1, 0, 66), collo1=(9, 7, -13), collo2=(5, 5, -13), testa=(-4, 2, -16), bocca=.10, occhi=.2, As=(.08 * k, .11 * k, .12 * k, 40, 40), Ad=(0, .05 * k, .16 * k, 20, 30), Ps=(.08 * k, .11 * k, .10 * k, 24, 30))),
          (1.24, dict(pos=R3((-.06, -.135, -.02)), dentro_d=0., rot=(3, 0, 9), lombi=(4, 0, 0), collo1=(8, 0, -5), collo2=(3, 0, 0), testa=(-8, 0, -5), bocca=.12, att=0., terra=0., As=P(.13, 0, -14), Ad=P(.03, 0, -10), Ps=P(-.02, 0, -10), Pd=P(.05, 0, -14), su_s=.03 * k, su_d=.03 * k, coda=(12, 4), cresta=.8)),
          (1.48, dict(pos=R3((0, -.08, .01)), rot=(-2, 0, 2), lombi=(3, 0, 0), collo1=(12, 0, 0), testa=(0, 0, 0), su_s=.01 * k, su_d=.01 * k, **PIEDI, orecchie=(-26, 6), naso=.5, ciglio=1., occhi=.1, codab=14, coda=(6, 0), cresta=1.)), (1.66, dict(pos=R3((0, -.030, 0)), rot=(0, 0, -3), torace=(0, 0, 4), testa=(-3, 0, 10), collo1=(6, 0, 0))), (1.77, dict(rot=(0, 0, 2), torace=(0, 0, -4), testa=(-4, 0, -9), cresta=.7)), (1.95, F0)]
    r['caduto'] = (1.95, lambda t: chiavi(gi, t), False)

if __name__ == '__main__':
    if '--posa' in sys.argv: _a = M.animazioni; M.animazioni = lambda m: {k: v for k, v in _a(m).items() if k == 'fermo'}
    Q.LIVELLI[:] = [('', 9000, 4500, 1024, 5), ('_l1', 2450, 470, 512, 5), ('_l2', 1100, 0, 512, 3)]; Q.crea(QUESTO)
