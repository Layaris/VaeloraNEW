"""Archi: cinque serie, ognuna con la sua sagoma. Disegnati in piedi, pancia a sinistra e corda a destra, poi girati lungo la diagonale.

  python3 art/sorgenti/icone/archi.py [1 10 20 32 52] [--prova] [--uscita cartella]

Le icone degli archi escono al doppio della risoluzione delle altre (256 px per casella) e senza freccia; nella sola icona i bracci
sono più spessi (GROSSO), così si riconoscono anche piccole. `arco(n)` senza `icona` è il modello con le misure vere.
Un braccio è un nastro: u attraversa il legno (positivo verso il bersaglio), t corre dall'impugnatura alla punta. Venature,
solchi e volute seguono quindi la curva del braccio, non lo schermo."""
import os, sys, time, json
if __name__ == '__main__': sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from materie import *
from base import maglia
import armi as A_

GROSSO = 1.25          # quanto si ingrossano i bracci nella sola icona
CASELLA = 256          # pixel per casella delle icone degli archi

# ------------------------------------------------------------------ materie vissute
def usato(mat, polvere='#1d130b', forza=.85, raggio=2.6, spigolo=None, scava=1.5):
    """sopra un materiale: sporco che si ferma negli angoli, macchie, spigoli consumati fino al metallo chiaro"""
    p = lin(polvere); sp = lin(spigolo) if spigolo else None
    def f(s):
        c, m, r, *e = mat(s); z = s.h; n = s.rumore(4.5, ott=3); basso = s.sfoca(z, raggio) - z
        d = np.clip(gr(.12, scava, basso) * (.85 + n * .5) + gr(.35, .9, s.rumore(11, ott=4)) * .28, 0, 1) * forza
        c = misto(c, p, d); m = m * (1 - d * .8); r = np.clip(r + d * .38, .12, .95)
        if sp is not None: k = gr(.16, .7, z - s.sfoca(z, .9)) * gr(-.45, .5, n); c = misto(c, sp, k * .85); r = r - k * .08
        return (c, m, r, *e)
    return f
TASSO = legno('#d09a62', '#7a4c28', '#2a170b', .46)
ALBURNO = legno('#e6c08a', '#b07f4c', '#4e321a', .5)
BRUNO = legno('#a06a40', '#4a2c1a', '#160c07', .42)
EBANO = legno('#7c5c44', '#2c1e17', '#0b0705', .34)
ORO_V = usato(metallo('#f4cd88', '#94642c', '#321a0a', .41, 1.6, .8, met=.72, patina='#2c170b', quanta=.1), spigolo='#ffe2a8', scava=1.1)   # oro antico: bruno e opaco, chiaro solo dove si consuma
BRONZO_V = usato(metallo('#dcae70', '#6a4522', '#211108', .46, 2.2, .75, met=.78, patina='#24130a', quanta=.16), spigolo='#ecc890', forza=.95, scava=1.)   # il bronzo brunito della sciabola di riferimento
OTTONE_V = usato(metallo('#ffdf9c', '#96682c', '#38200c', .34, 1.2, 1.1, met=.8, patina='#3f6a58', quanta=-.02), spigolo='#ffe9b4', polvere='#182019')
RAME_V = usato(metallo('#ffcfa4', '#8e4e2c', '#2c120a', .36, 1.2, 1., met=.85), spigolo='#ffd9b0')
ACCIAIO_V = usato(metallo('#ffffff', '#aaa6a0', '#5a544e', .36, 1.3, .8, .8, ang=60), polvere='#3a2c20', forza=.6, spigolo='#ffffff')
NERO_V = usato(metallo('#8c8078', '#28231f', '#0c0a09', .42, 2., .8, met=.7), polvere='#1a110a')
OSSO_V = usato(cuoio('#fff2d2', '#cdb68a', '#6a4e2c', .4, 1.), polvere='#4a3018', forza=.7)
VETRO_NERO = usato(metallo('#8a72cc', '#2a2042', '#0c0916', .27, .5, .7, met=.35), polvere='#0a0710', forza=.12, spigolo='#a48ce6')
FILO_VETRO = metallo('#d8c8ff', '#9a84d8', '#4a3a7c', .22, .3, 1., met=.2)
PELLE = usato(cuoio('#c08a5c', '#6a4226', '#2c180c', .42), forza=.45)
PELLE_VIOLA = usato(cuoio('#8a7a9c', '#463a56', '#1a1424', .4), forza=.45)
CORDA_ICONA = tinta('#ac8a5c', .75, var=.3)
CORDA = tinta('#6a5236', .8, var=.4)
VERDE_SCURO, ROSSO_CUOIO = usato(VERDE, forza=.6), usato(cuoio('#c8583c', '#6e1e16', '#200806', .44), polvere='#160806')

# ------------------------------------------------------------------ nastro
class Nastro:
    """la curva di mezzo ricampionata a passo costante, con la normale verso l'esterno"""
    def __init__(s, punti, passi=24, morbida=1.5):
        L = liscia(punti, passi=passi) if len(punti) < 40 else np.asarray(punti, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(L, axis=0).T))]; s.T = d[-1]; s.t = np.arange(0, s.T, .25); s.t[-1] = s.T
        P = np.stack([np.interp(s.t, d, L[:, j]) for j in (0, 1)], 1); P = np.stack([nd.gaussian_filter1d(P[:, j], morbida / .25, mode='nearest') for j in (0, 1)], 1); s.P = P
        D = unita(np.gradient(P, axis=0)); s.D = D; s.N = np.stack([D[:, 1], -D[:, 0]], 1)   # y in giù: salendo, l'esterno è a sinistra
    def a(s, t, u=0.):
        t = np.asarray(t, float); q = lambda M, j: np.interp(t, s.t, M[:, j]); return np.stack([q(s.P, 0) + q(s.N, 0) * u, q(s.P, 1) + q(s.N, 1) * u], -1)
    def mappa(s, z=0., piega=None):
        def f(u, t, h): p = s.a(t, u); return p[..., 0], -p[..., 1], h + z
        return f
def prof(*v):
    """profilo morbido (frazione, valore) -> funzione di 0..1"""
    x, y = np.array(v, float).T
    from scipy.interpolate import PchipInterpolator
    return PchipInterpolator(x, y)
def posa(F, f, M, v=1, retro=True, soglia=.5):
    C, A, E = F._dipingi(); P = np.stack(np.broadcast_arrays(*f(F.X, F.Y, F.h)), -1).astype(np.float32) * np.float32([1, v, 1]); d = F.sag > soglia; maglia(P, d, C, A, E, M, rovescio=v < 0)
    if retro: maglia(P * np.float32([1, 1, -1]), d, C, A, E, M, rovescio=v > 0)
def foglio_braccio(N, fuori, dentro, seme, passo=.17, consumo=.35, t0=0., collo=1.):
    """foglio lungo il nastro; fuori(q) e dentro(q) sono le mezze larghezze per q = t/T; il bordo è scheggiato e consumato"""
    q = np.linspace(0, 1, 500); c_ = 1 - (1 - min(1, collo)) * gr(18, 6, q * N.T); a, b = np.maximum(fuori(q) * c_, .02), np.maximum(dentro(q) * c_, .02); F = Foglio(-b.max() - 1.5, t0, a.max() + 1.5, N.T, passo, seme); P = np.r_[np.c_[a, t0 + q * (N.T - t0)], np.c_[-b, t0 + q * (N.T - t0)][::-1]]
    d = F.filo(P); 
    if consumo: d = np.maximum(d - (consumo * (.5 + .5 * F.rumore(7, ott=3)) + gr(.55, .9, F.rumore(3.)) * consumo * 2.4) * gr(3.2, .8, d), 0)
    F.sagoma((d > .04).astype(np.float32)); F.ds = d; F.q = (F.Y - t0) / (N.T - t0); F.a, F.b = (np.interp(F.q[:, 0], q, k)[:, None] for k in (a, b)); return F
def dosso(t): return np.maximum(np.sin(np.clip(t, 0, 1) * math.pi), 0) ** .8
def tondo(d, w): return np.sqrt(np.clip(1 - (1 - np.clip(d / w, 0, 1)) ** 2, 0, 1))

# ------------------------------------------------------------------ volute in rilievo vero
def tralcio(F, linee, alt=2., maschera=None):
    """cordoni a sezione tonda e spessore variabile: linee = [(punti, raggio inizio, raggio fine)]. Dove si incrociano passano uno sull'altro"""
    from scipy.spatial import cKDTree
    m = np.zeros_like(F.h); su = np.zeros_like(F.h)
    for i, (l, r0, r1) in enumerate(linee):
        l = np.asarray(l, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(l, axis=0).T))]; t = np.arange(0, d[-1] + .01, .1); P = np.stack([np.interp(t, d, l[:, j]) for j in (0, 1)], 1); s = t / max(d[-1], .1); R = r0 + (r1 - r0) * s; R = R * (1 + .06 * np.sin(t * 1.7 + i))
        rm = R.max() + .4; q = (np.abs(F.X - (P[:, 0].min() + P[:, 0].max()) / 2) < np.ptp(P[:, 0]) / 2 + rm) & (np.abs(F.Y - (P[:, 1].min() + P[:, 1].max()) / 2) < np.ptp(P[:, 1]) / 2 + rm)
        if not q.any(): continue
        dist, j = cKDTree(P).query(np.stack([F.X[q], F.Y[q]], 1)); k = dist / R[j]; z = np.sqrt(np.clip(1 - k * k, 0, 1)) * (.55 + .45 * R[j] / max(r0, r1)); z = z - .22 * np.exp(-(k / .22) ** 2) * (R[j] > .8) + .16 * np.sin(j * .1 / 5. + i * 2) * (k < 1)   # solco in mezzo e leggero saliscendi
        su[q] = np.maximum(su[q], z * alt); m[q] = np.maximum(m[q], gr(1.04, .86, k))
    if maschera is not None: m = m * maschera; su = su * maschera
    F.h += su - gr(2.2, 0, F.dist(1 - (m > .5).astype(np.float32))) * (m < .5) * .45; return m      # il fondo si abbassa accanto al cordone
def volute(t0, t1, passo, amp, asse=lambda t: 0., r=1., foglie=True, doppio=False):
    """tralcio che ondeggia e in ogni ansa si avvolge in un ricciolo, con foglie a goccia. amp(t) e asse(t) in unità"""
    t = np.linspace(t0, t1, 400); w = lambda x: np.asarray(amp(x), float); gambo = np.stack([asse(t) + np.sin((t - t0) / passo * math.pi) * w(t) * .8, t], 1); R = [(gambo, r * 1.05, r * .6)]; k = 0
    if doppio: R.append((np.stack([asse(t) - np.sin((t - t0) / passo * math.pi) * w(t) * .95, t], 1), r * .8, r * .5))   # secondo filo: intreccio come sul piatto della sciabola
    while t0 + (k + 1) * passo <= t1 + .1:
        c, s = t0 + (k + .56) * passo, 1 if k % 2 == 0 else -1; a = float(w(c)); f = min(1, a / 5.); x = float(asse(c)) - s * a * .22
        sp = spirale(x, c, min(a * .66, passo * .5), 1.35, -90, -s, .1); R += [(sp, r * .95 * f, r * .55 * f), (np.array([sp[-1], sp[-1] + .05]), r * 1.05 * f, r * 1.05 * f)]
        if foglie:
            for h, (dx, dy) in enumerate(((s * .42, .36), (s * .1, .62))): p = np.array([float(asse(c)) + s * a * .72, c - passo * .12 + h * passo * .24]); e = p + [dx * a * .75, dy * passo * .42]; R.append((liscia([p, (p + e) / 2 + [s * a * .12, 0], e], passi=6), r * .95 * f, r * .12))
        k += 1
    return R
def graffi_fondi(F, n, prof_=.35, lungo=14, ang=80):
    """tagli veri nel metallo o nel legno, visibili anche di traverso alla luce"""
    L = [];
    for _ in range(n): x, y = F.caso.uniform(F.x0, F.x1), F.caso.uniform(F.y0, F.y1); a = F.caso.normal(ang, 28) * g; l = F.caso.uniform(.2, 1) ** 1.5 * lungo; L.append([(x, y), (x + math.cos(a) * l * .5 + .3, y + math.sin(a) * l * .5), (x + math.cos(a) * l, y + math.sin(a) * l)])
    F.h -= F.sfoca(F.linee(L, .28), .1) * prof_
def venature(F, alt=.9, fitte=1.):
    """fibre in rilievo che seguono il braccio, con crepe lunghe"""
    v = F.rumore(1.5 / fitte, ott=3, sx=1, sy=22); c = np.abs(F.rumore(4.2, ott=2, sx=1, sy=12)); F.h += v * alt * .5 - gr(.075, .0, c) * gr(-.1, .5, F.rumore(16, ott=2)) * alt * 1.5; return c
def scheggiato(F, cella, forza):
    """pietra spezzata: tante facce piane, ognuna inclinata a modo suo, con lo scalino vivo fra una e l'altra"""
    from scipy.spatial import cKDTree
    n = max(4, int((F.x1 - F.x0) * (F.y1 - F.y0) / cella ** 2)); C = np.c_[F.caso.uniform(F.x0, F.x1, n), F.caso.uniform(F.y0, F.y1, n)]; j = cKDTree(C).query(np.stack([F.X + F.rumore(cella, ott=2) * cella * .25, F.Y], -1))[1]; G = F.caso.normal(0, forza, (n, 2))
    F.h += F.sfoca((F.X - C[j, 0]) * G[j, 0] + (F.Y - C[j, 1]) * G[j, 1], .12) * gr(.2, 2.2, F.ds)
def nodo(F, u, t, r, alt=1.6):
    """nodo del legno: anelli attorno a un occhio scuro"""
    d = np.hypot((F.X - u), (F.Y - t) / 1.6) + F.rumore(4, ott=2) * .5; F.h += np.exp(-(d / r) ** 2) * alt + np.sin(d * 3.4) * .28 * gr(r * 1.7, r * .5, d) - gr(r * .42, r * .1, d) * alt * 1.1
def legatura(F, t, larga, mat, fili=1.15, alt=1.5, storta=.0):
    """giri di corda o seta stretti sul braccio, ognuno col suo filo, con un capo che scavalca gli altri"""
    y = F.Y - t - F.X * storta + F.rumore(7) * .18; k = gr(larga / 2 + .2, larga / 2 - .25, np.abs(y)); f = np.sqrt(np.clip(1 - (((y / fili) % 1) * 2 - 1) ** 2, 0, 1)); capo = gr(.8, .5, np.abs(F.X * .55 - y - .6)) * k
    F.h = F.h * (1 - k * .25) + k * (alt * (.45 + .55 * f) + .12 * np.sin(F.X * 5 + y * 3)) + capo * .55; F.strato(k, mat); return k
def fascetta(F, t, larga, mat, alt=1.4):
    """anello di metallo stretto sul braccio, con due labbri"""
    y = np.abs(F.Y - t); k = gr(larga / 2 + .15, larga / 2 - .15, y); lab = np.exp(-((y - larga / 2 + .8) / .5) ** 2); F.h = F.h * (1 - k * .15) + k * alt * .6 + lab * k * alt * .7; F.strato(k, mat); return k

def piastra(sag, mat, M, alt, bis, seme, linee=None, matl=None, z=0., v=1, bordo=0, matb=None, passo=.17, retro=True, cresta=False, prima=None):
    """fregio pieno in rilievo: smusso, orlo, volute, bordi consumati"""
    P = np.concatenate(_sp(sag)); F = Foglio(P[:, 0].min() - 1, P[:, 1].min() - 1, P[:, 0].max() + 1, P[:, 1].max() + 1, passo, seme); d = F.filo(sag); d = np.maximum(d - (.22 * (1 + F.rumore(4, ott=2)) + gr(.6, .9, F.rumore(2.6)) * .5) * gr(2.4, .6, d), 0); F.sagoma((d > .04).astype(np.float32)); F.ds = d
    F.h = (np.clip(d / bis, 0, 1) if cresta else tondo(d, bis)) * alt + F.rumore(3, ott=3) * .16; F.strato(1, mat)
    if bordo: F.h += dosso(d / bordo) * bordo * .55 - gr(1.6, 0, np.abs(d - bordo * 1.25)) * .5; F.strato(gr(1.05, .9, d / bordo), matb or mat)
    if prima: prima(F)
    if linee: m = tralcio(F, linee, alt=1.7, maschera=gr(.3, 1.2, d)); F.strato(m, matl or mat)
    graffi_fondi(F, int(F.sag.sum() * passo**2 / 45), .22, 7)
    posa(F, lambda x, y, h: (x, -y, h + z), M, v, retro); return F
def _sp(q):
    from base import _spezzate
    return _spezzate(q)
def curva(d): return np.concatenate(tracciato(d, .6))

# ------------------------------------------------------------------ impugnature e corda
def presa(xg, y0, y1, r, M, mat, filo, seme, stile='spira', ell=.86):
    """cuoio a spire sovrapposte (spira) oppure cuoio scuro con cordone incrociato a rombi (rombi), come la sciabola"""
    F = foglio_tondo(r, y0, y1, .16, seme); a = F.A / math.pi; Y = F.Y - y0; n = F.rumore(5, ott=3)
    r = r * 1.08; p = 5.6 if stile == 'spira' else 4.2; w = ((Y / p + a / 2 + n * .03) % 1); F.h = (w ** .7) * 1.15 - gr(.1, 0, w) * .9 + n * .15; F.strato(1, mat)
    F.h += np.sin(F.X * 9) * .1 * gr(.12, .2, w) * gr(.3, .2, w) * 3      # cuciture
    if stile == 'rombi':
        q = 9.4; k = [gr(.27, .245, np.abs(((Y / q + s * a) % 1) - .5)) for s in (1, -1)]; al = [np.sqrt(np.clip(1 - ((np.abs(((Y / q + s * a) % 1) - .5)) / .27) ** 6, 0, 1)) for s in (1, -1)]; F.h = np.maximum(F.h, np.maximum(al[0] * min(1, r / 5) * (1.15 + .3 * np.sin(Y / q * 2 * math.pi)), al[1] * min(1, r / 5) * (1.15 - .3 * np.sin(Y / q * 2 * math.pi)))); F.strato(np.maximum(*k), filo)
    F.fine(tornio(F, [(y0, r * .94), ((y0 + y1) / 2, r * 1.08), (y1, r * .94)], ell, cx=xg), trasf=M)
def ghiera(xg, y, larga, r, M, mat, seme, perle=0, ell=.9):
    F = foglio_tondo(r, y - larga / 2, y + larga / 2, .14, seme); t = np.abs(F.Y - y) / (larga / 2); F.h = np.exp(-((t - .72) / .2) ** 2) * 1.2 - gr(.8, 1, t) * .7 + F.rumore(2, ott=2) * .1
    if perle: F.h += np.sqrt(np.clip(1 - (((F.A / math.pi * perle) % 1 - .5) * 2.3) ** 2 - (t / .42) ** 2, 0, 1)) * .9
    F.strato(1, mat); F.fine(tornio(F, [(y - larga / 2, r), (y + larga / 2, r)], ell, cx=xg), trasf=M)
def corda(p, M, k=1., r=.6):
    """corda sottile ritorta, più grossa solo dove la prende la mano"""
    def ril(F, t): F.h += np.sin(F.Y * 3.2 + F.A) * .09
    x, y = p; m = CORDA_ICONA if k > 1 else CORDA; r = 1. if k > 1 else r   # nell'icona si deve vedere anche a 32 pixel
    tubo([(x, y, 0), (x, -y, 0)], r, m, M, passo=.2, rilievo=ril); tubo([(x, 7, 0), (x, -7, 0)], r + .35, tinta('#3a2214', .7), M, passo=.2, rilievo=lambda F, t: F.__setattr__('h', F.h + np.sin(F.Y * 6) * .1))
    for v in (1, -1): tubo([(x, v * (y - 1), 0), (x, v * (y - 9), 0)], [r + .5, r + .3], tinta('#4a3220', .75), M, passo=.2, rilievo=lambda F, t: F.__setattr__('h', F.h + np.sin(F.Y * 5) * .14))

def _presa(k): return k ** .55 if k > 1 else .47      # nel modello l'impugnatura sta in una mano vera; nell'icona si legge
# ------------------------------------------------------------------ le cinque serie. k = ingrossamento dei bracci
def _ramo(s, M, k):
    """1: ramo di tasso quasi grezzo. Un solo arco pieno, nodi e monconi tagliati"""
    N = Nastro([(-36, -9), (-36, -26), (-30, -50), (-17, -76), (5, -102), (10, -108)]); w = prof((0, 6.4), (.3, 5.8), (.7, 4.4), (.93, 2.9), (1, 2.4))
    for v in (1, -1):
        F = foglio_braccio(N, lambda q: w(q) * k * (1 + .07 * np.sin(q * 17 + v)), lambda q: w(q) * k * (1 + .08 * np.sin(q * 13 + 2 * v)), f'ramo{v}', collo=_presa(k) * 1.2); F.h = tondo(F.ds, F.a) * F.a * .82; F.strato(1, TASSO)
        venature(F, 1.25); al = gr(.25, .6, F.X / F.a + F.rumore(9, ott=3, sy=3) * .35); F.h -= gr(.18, 0, np.abs(al - .5)) * .3; F.strato(al, ALBURNO)
        for u, t, r in ((1.5, 25 + 6 * v, 2.3), (-1.2, 58 - 5 * v, 1.9), (1., 80 + 4 * v, 1.4)): nodo(F, u, t, r * k ** .5)
        cort = gr(.35, .7, F.rumore(12, ott=4, sy=2)) * gr(-.2, .3, F.X / F.a); F.h += cort * (.55 + F.rumore(1.6, ott=2) * .5); F.strato(cort * .9, usato(cuoio('#8a6646', '#3c281a', '#140c07', .7), forza=.5))   # resti di corteccia
        graffi_fondi(F, 26, .4, 9)
        for t in (14, 46, 74): legatura(F, t + 3 * v, 6.5 if t < 70 else 4.5, s_corda, storta=.12 * v)
        F.strato(gr(.93, .95, F.q), OSSO_V); F.h += gr(.915, .93, F.q) * gr(.96, .94, F.q) * .8
        posa(F, N.mappa(), M, v)
        for t, a, l in (((36, 28, 10), (69, 34, 7)) if v > 0 else ((52, 30, 9),)):   # monconi di rametto
            p = N.a(t, w(t / N.T) * k * .5); d = N.a(t + 1) - N.a(t); nn = N.a(t, 1) - N.a(t); e = p + nn * l * math.cos(a * g) + d * l * math.sin(a * g); tubo(np.array([(*p, 0), (*((p + e) / 2 + d * .5), 0), (*e, 0)]) * [1, v, 1], [2.9 * k, 2.1 * k, 1.8 * k, 1.75 * k], TASSO, M, passo=.2, rilievo=lambda F, t: venature(F, .7)); tubo(np.array([(*(e - .1 * (e - p) / l), 0), (*(e + .25 * (e - p) / l), 0)]) * [1, v, 1], [1.8 * k, .1], ALBURNO, M, passo=.2)
    presa(-36, -17, 17, 6.6 * _presa(k), M, usato(CUOIO), None, 'p1')
    for y in (-17, 17): F = foglio_tondo(7.2 * _presa(k), y - 2.6, y + 2.6, .16, f'gc{y}'); F.h = np.abs(np.sin((F.Y - y) * 2.4 + F.A * .5)) * .9; F.strato(1, s_corda); F.fine(tornio(F, [(y - 3, 7.2 * _presa(k)), (y + 3, 7.2 * k ** .6)], .88, cx=-36), trasf=M)
    corda((7.5, 103), M, k)
s_corda = usato(cuoio('#c09a68', '#6a4a2c', '#24150b', .6), forza=.7)
def _palco(s, M, k):
    """10: arco corto da cacciatore. Doppia curva stretta, punte di palco d'osso a tre rebbi"""
    N = Nastro([(-20, -9), (-31, -20), (-38, -36), (-32, -56), (-12, -72), (3, -84)]); O = Nastro([(-1, -80), (9, -90), (14, -102), (10, -117), (-3, -129)]); w = prof((0, 5.4), (.3, 7), (.7, 6.4), (1, 4.8))
    for v in (1, -1):
        F = foglio_braccio(N, lambda q: w(q) * k, lambda q: w(q) * k, f'palco{v}', collo=_presa(k) * 1.2); F.h = tondo(F.ds, F.a * .9) * 6; F.strato(1, BRUNO); venature(F, 1.1)
        o = gr(.08, .2, F.X / F.a) * gr(.12, .16, F.q) * gr(.99, .95, F.q); F.h += o * (.9 + .75 * np.abs(np.sin(F.Y * .62 + F.X * .12))) - gr(.12, 0, np.abs(F.X / F.a - .12)) * .8 * (o > .02); F.strato(o, OSSO_V)   # corno a scaglie sul dorso
        graffi_fondi(F, 24, .35, 8)
        for t in (19, 45): legatura(F, t, 8, ROSSO_CUOIO, 1.35, storta=.15 * v); [fascetta(F, t + a, 1.9, RAME_V, 1.7) for a in (-5, 5)]
        posa(F, N.mappa(), M, v)
        w2 = prof((0, 5.4), (.35, 5.4), (.7, 4), (1, .5)); F = foglio_braccio(O, lambda q: w2(q) * k, lambda q: w2(q) * k, f'osso{v}', consumo=.25); F.h = tondo(F.ds, F.a) * F.a * .95; F.strato(1, OSSO_V); F.h += F.rumore(1.7, ott=2, sy=14) * .5; graffi_fondi(F, 16, .35, 6); legatura(F, 3.5, 8, ROSSO_CUOIO, 1.35); fascetta(F, 9, 2.2, RAME_V, 1.9); posa(F, O.mappa(), M, v)
        for q, l, a, lato in ((.3, 24, 8, 1), (.5, 20, 42, -1)):   # rebbi, uno per parte
            t = q * O.T; p, d, nn = O.a(t), O.a(t + 1) - O.a(t), (O.a(t, 1) - O.a(t)) * lato; e = p + nn * l * math.cos(a * g) + d * l * math.sin(a * g); m = (p + e) / 2 - d * 2.2; tubo(np.c_[liscia([p, m, e], passi=10), np.zeros(21)] * [1, v, 1], [3.6 * k, 3. * k, 2. * k, .3], OSSO_V, M, passo=.2, rilievo=lambda F, t: F.__setattr__('h', F.h + F.rumore(1.5, ott=2, sy=10) * .35))
    presa(-20.5, -15, 15, 6 * _presa(k), M, PELLE, ROSSO_CUOIO, 'p10', 'rombi')
    for y in (-15.5, 15.5): ghiera(-20.5, y, 4.4, 6.7 * _presa(k), M, RAME_V, f'g10{y}', perle=5)
    for a, c, l in ((74, AVORIO, 30), (98, ROSSO, 25)): A_.penna(3, 86, l, a, c, M, z=5 + (a > 80), w=4.4)
    tubo([(-1, 78, 6.5), (3, 87, 6)], 1.1, ROSSO_CUOIO, M, passo=.2); corda((12, 101), M, k)
def _ariete(s, M, k):
    """20: bronzo e giada. Le punte si arrotolano in due corna d'ariete, al centro uno scudetto tondo"""
    c, R = np.array([-6., -101.]), 19.; sp = spirale(*c, R, 1.42, 90, -1, .2); N = Nastro([(-15, -9), (-27, -17), (-38, -34), (-36, -56), (-22, -76), (*sp[0],)]); S = Nastro(np.vstack([N.a(np.linspace(N.T - 9, N.T - .5, 12)), sp[1:]]), morbida=.8); w = prof((0, 5.6), (.35, 8.4), (.7, 7), (1, 5.6))
    for v in (1, -1):
        F = foglio_braccio(N, lambda q: w(q) * k, lambda q: w(q) * k, f'ariete{v}', collo=_presa(k) * 1.2); F.h = tondo(F.ds, F.a * .8) * 5.5; F.strato(1, EBANO); venature(F, .8)
        b = 1.9 * k ** .5; F.h += dosso(F.ds / b) * 1.3 - gr(1., 0, np.abs(F.ds - b * 1.3)) * .7; F.strato(gr(1.05, .9, F.ds / b), OTTONE_V)
        m = tralcio(F, volute(15, N.T - 15, 14.5, lambda t: np.interp(t / N.T, np.linspace(0, 1, 50), w(np.linspace(0, 1, 50))) * k - 2.6 * k ** .5, r=1.05), 2.1); F.strato(m, OTTONE_V); graffi_fondi(F, 24, .3, 8)
        for t in (12, N.T - 9): legatura(F, t, 5.4, VERDE_SCURO, 1.2, 1.7); [fascetta(F, t + a, 1.7, OTTONE_V, 2.) for a in (-3.6, 3.6)]
        posa(F, N.mappa(), M, v)
        w2 = prof((0, 6), (.25, 6.4), (.6, 4.6), (1, 1.6)); F = foglio_braccio(S, lambda q: w2(q) * k ** .7, lambda q: w2(q) * k ** .7, f'corno{v}', consumo=.25); F.h = tondo(F.ds, F.a) * F.a * 1.05
        an = (F.Y + np.abs(F.X) * .35 + F.rumore(8, ott=2) * .5) / 3.1 % 1; F.h += (dosso(an) ** .75 * .95 - gr(.12, 0, an) * .5) * gr(0, 1.5, F.ds); F.strato(1, usato(metallo('#ffe2a4', '#94703a', '#33220f', .36, .9, 1.2, met=.72, patina='#41705c', quanta=.04), polvere='#15201a', spigolo='#ffe9b8', raggio=1.2, scava=.9)); graffi_fondi(F, 14, .3, 5); posa(F, S.mappa(), M, v)
        anello(c[0], c[1] * v, 4.9, 1.5, OTTONE_V, M, passo=.17)
        A_.rombo(c[0], c[1] * v, 4.4, s.gem, M, z=.5, forza=.8, a=1.) ; A_.rombo(c[0], c[1] * v, 4.4, s.gem, [matrice((0, 180, 0), (2 * c[0], 0, 0)), *M], z=.5, forza=.8, a=1.)
    xg = -15; presa(xg, -15, 15, 6 * _presa(k), M, PELLE, VERDE_SCURO, 'p20', 'rombi')
    for y in (-16, 16): ghiera(xg, y, 4.8, 6.9 * _presa(k), M, OTTONE_V, f'g20{y}', perle=6)
    a = np.linspace(0, 2 * math.pi, 121)[:-1]; sc = np.c_[xg - 13 + np.cos(a) * 11.5 * (1 + .09 * np.abs(np.cos(a * 4))), np.sin(a) * 11.5 * (1 + .09 * np.abs(np.cos(a * 4)))]; li = [(spirale(xg - 13 + math.cos(q) * 7.4, math.sin(q) * 7.4, 2.5, 1.2, q / g + 180, 1), .75, .5) for q in np.arange(8) * math.pi / 4]
    piastra([sc], OTTONE_V, M, 6.6, 4.5, 'sc20', li, bordo=1.8); A_.cabochon(xg - 13, 0, 4.6, s.gem, M, z=6.6, forza=1., ell=1.); A_.cabochon(xg - 13, 0, 4.6, s.gem, [matrice((0, 180, 0), (2 * (xg - 13), 0, 0)), *M], z=6.6, forza=1., ell=1.); corda((5.5, 86), M, k)
def _lama(s, M, k):
    """32: due sciabole unite per l'elsa. Filo d'acciaio, cuore nero con volute d'oro, guardia a croce, cuoio nero e rosso"""
    N = Nastro([(-13, -14), (-25, -28), (-31, -48), (-26, -70), (-12, -90), (8, -108), (22, -119)]); q0 = .70
    fu = prof((0, 7), (.12, 10), (.45, 13.5), (q0 - .012, 13), (q0, 18.5), (.82, 13.5), (.93, 7), (1, .05)); de = prof((0, 6), (.2, 7.6), (.5, 8.8), (.75, 8.4), (.9, 6), (1, .05))
    for v in (1, -1):
        F = foglio_braccio(N, lambda q: fu(q) * k, lambda q: de(q) * k, f'lama{v}', passo=.15, consumo=.22); d = F.ds; F.h = np.clip(d / (4.6 * k), 0, 1) * 4.2 + np.clip(d / .8, 0, 1) * .3; F.strato(1, ACCIAIO_V); graffi_fondi(F, 90, .3, 9, 20); F.h += F.rumore(5, ott=3) * .22
        q = np.linspace(.035, .87, 300); a_, b_ = np.minimum(fu(q), np.interp(q, [0, .6, .87], [14, 13, 8])) * k - 4.9 * k, de(q) * k - 3. * k; a_ *= gr(.89, .76, q); b_ *= gr(.885, .8, q); cu = np.r_[np.c_[a_, q * N.T], np.c_[-b_, q * N.T][::-1]]; dc = F.filo(cu); c = F.pieno(cu)   # cuore nero
        F.h = F.h - gr(0, .9, dc) * 1.5; F.strato(c, NERO_V); F.h += dosso(dc / 1.35) * 1.5; F.strato(gr(1.45, 1.2, dc) * c, BRONZO_V)
        am = lambda t: np.interp(np.asarray(t) / N.T, q, (a_ + b_) / 2) - 1.9; ax = lambda t: np.interp(np.asarray(t) / N.T, q, (a_ - b_) / 2)
        m = tralcio(F, volute(6, N.T * .84, 13.4, lambda t: np.maximum(am(t), .5), ax, 1.3, doppio=True), 2.8, gr(1., 1.5, dc)); F.strato(m, BRONZO_V); posa(F, N.mappa(), M, v)
        # guardia: ali d'oro con volute, una verso il bersaglio e una verso la corda
        ala = curva('M-22 -13 C-29 -10 -37 -8 -46 -12 C-43 -16 -41 -18 -41 -23 C-36 -19 -31 -20 -27 -24 C-24 -27 -20 -29 -16 -34 C-12 -29 -7 -27 -1 -28 C-2 -23 0 -19 6 -17 C0 -13 -4 -10 -5 -7 C-10 -11 -17 -12 -22 -13 Z')
        li = [(spirale(-36, -14.6, 3.6, 1.3, 20, -1), 1., .5), (spirale(-4.4, -20, 3.5, 1.3, 150, 1), 1., .5), (liscia([(-32.5, -14), (-26, -16.5), (-22, -20)], passi=8), 1., .5), (liscia([(-4, -23.5), (-8, -26), (-13, -27.5)], passi=8), 1., .4), (liscia([(-19, -28), (-22, -25), (-24, -22)], passi=8), 1., .4)]
        piastra([ala], BRONZO_V, M, 6.8, 4.2, f'ala{v}', li, v=v, bordo=1.3); r_ = lambda T: A_.rombo(-16, -21 * v, 4.7, s.gem, T, z=6.4, forza=.9, a=1.5); r_(M); r_([matrice((0, 180, 0), (-32, 0, 0)), *M])
    presa(-13, -13, 13, 5.9 * _presa(k), M, PELLE, ROSSO_CUOIO, 'p32', 'rombi')
    for y in (-12.5, 12.5): ghiera(-13, y, 4.2, 6.8 * _presa(k), M, BRONZO_V, f'g32{y}', perle=6)
    A_.nappa(-39.5, 14, 27, ROSSO, M, z=3, nodo=BRONZO_V, w=3.6, seme='n32'); corda((6.5, 100), M, k)
def _scheggia(p, e, w, M, v, seme, z=0., mat=None):
    """scheggia d'ossidiana: facce piane e spigolo centrale"""
    p, e = np.array(p, float), np.array(e, float); d = unita(e - p); n = np.array([d[1], -d[0]]); l = np.linalg.norm(e - p); P = [p - n * w * .45, p + d * l * .3 - n * w * .55, e, p + d * l * .42 + n * w * .5, p + n * w * .45]
    def filo(F): F.strato(gr(.95, .35, F.ds) * .8, FILO_VETRO); scheggiato(F, 6.5, .2)
    piastra([np.array(P)], mat or VETRO_NERO, M, w * .42, w * .5, seme, z=z, v=v, cresta=True, prima=filo)
def _ossidiana(s, M, k):
    """52: ala di ossidiana. Schegge lunghe a ventaglio, punta biforcuta, crepe accese, cristallo stretto da artigli d'oro"""
    N = Nastro([(-12, -10), (-22, -20), (-30, -38), (-27, -58), (-12, -76), (5, -90), (13, -102)]); w = prof((0, 5.4), (.3, 7.4), (.7, 6.6), (.9, 5.4), (1, 4)); a = lin(s.gem)
    def crepa(F):
        t = np.linspace(4, N.T - 1, 26); r = np.random.default_rng(5); L = [np.c_[r.uniform(-1, 1, 26) * 2.4 * k, t]]; L += [np.array([L[0][i], L[0][i] + [z * 3.6 * k, 4.5]]) for i, z in ((4, 1), (8, -1), (12, 1), (16, -1), (20, 1))]; c = F.linee(L, .75); return F.sfoca(c, .15), F.sfoca(c, 1.)
    for v in (1, -1):
        for t, l, an, ww in ((12, 30, 26, 12), (30, 40, 40, 14), (49, 38, 50, 13), (67, 28, 60, 10)):
            p, d, nn = N.a(t), N.a(t + 1) - N.a(t), N.a(t, 1) - N.a(t); e = p + nn * l * math.cos(an * g) + d * l * math.sin(an * g); _scheggia(p, e, ww * k ** .8, M, v, f's{t}{v}')
        _scheggia(N.a(N.T - 8), (24, -130), 10 * k ** .8, M, v, f'pa{v}'); _scheggia(N.a(N.T - 9), (-10, -120), 9.5 * k ** .8, M, v, f'pb{v}')
        F = foglio_braccio(N, lambda q: w(q) * k, lambda q: w(q) * k, f'oss{v}', consumo=.3, collo=_presa(k) * 1.2); F.h = np.clip(F.ds / F.a, 0, 1) * 6.8; scheggiato(F, 6.5, .27); F.strato(1, VETRO_NERO); F.strato(gr(.9, .3, F.ds) * .7, FILO_VETRO); graffi_fondi(F, 24, .3, 7); c, al = crepa(F); F.h -= c * 1.2
        F.strato(np.clip(al, 0, .5), lambda S: (np.broadcast_to(a * .25, S.h.shape + (3,)), 0., .5, np.broadcast_to(a * .9, S.h.shape + (3,)))); F.strato(gr(.35, .7, c), lambda S: (np.broadcast_to(a, S.h.shape + (3,)), 0., .4, np.broadcast_to(a * 3.2 + .25, S.h.shape + (3,))))
        for t in (22, 56): fascetta(F, t, 4.6, ORO_V, 2.6)
        posa(F, N.mappa(), M, v)
        for t, z in ((22, 1), (56, 1)):   # artigli d'oro sul dorso
            p, d, nn = N.a(t), N.a(t + 1) - N.a(t), N.a(t, 1) - N.a(t); q = float(w(t / N.T)) * k; piastra([np.array([p + nn * (q - 3) - d * 3.4, p + nn * (q + 4) - d * 2.4, p + nn * (q + 11) + d * 6, p + nn * (q + 3) + d * 3, p + nn * (q - 3) + d * 3.4])], ORO_V, M, 4.4, 3, f'ar{t}{v}', v=v)
        art = curva('M-8 -10 C-16 -20 -30 -22 -44 -15 C-50 -11 -53 -6 -54 0 C-48 -6 -42 -8 -36 -8 C-28 -8 -22 -5 -17 -3 Z'); piastra([art], ORO_V, M, 5.4, 3.6, f'art{v}', [(liscia([(-14, -9), (-24, -14.5), (-36, -14), (-46, -8.5)], passi=10), 1.1, .5), (spirale(-19, -9, 2.6, 1.2, -90, -1), .9, .5)], v=v, bordo=1.1)
    presa(-11.5, -13, 13, 5.8 * _presa(k), M, PELLE_VIOLA, usato(stoffa('#a48ee0', '#4c3a86', '#180e2c', .55), forza=.4), 'p52', 'rombi')
    for y in (-13, 13): ghiera(-11.5, y, 4.6, 6.8 * _presa(k), M, ORO_V, f'g52{y}', perle=6)
    V = [(-29 + x, y, z) for x, y, z in ((-14, 0, 0), (11, 0, 0), (-3, 6.6, 0), (-3, -6.6, 0), (-3, 0, 6.4), (-3, 0, -6.4), (4, 3.6, 3.4), (4, -3.6, 3.4), (4, 3.6, -3.4), (4, -3.6, -3.4))]; sfaccetta(V, s.gem, .06, luce=s.gem, forza=1.1, trasf=M, var=.5); corda((9.5, 97), M, k)
SERIE = {1: _ramo, 10: _palco, 20: _ariete, 32: _lama, 52: _ossidiana}

def arco(n, icona=True, M=None):
    SERIE[n](FASCE[n], M or [matrice((0, 0, -43))], GROSSO if icona else 1.); return 2, 2
def icona(n, prova=False):
    pulisci(); l, h = arco(n); luci(); px = CASELLA * (1 if prova else 2); return ritocca(rendi(l, h, px, 32 if prova else 96, margine=.035), l, h, casella=CASELLA, pennello=.16, contrasto=.42)
if __name__ == '__main__':
    a = sys.argv[1:]; prova = '--prova' in a; casa = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../apps/client/public/icone/oggetti')); us = a[a.index('--uscita') + 1] if '--uscita' in a else casa; os.makedirs(us, exist_ok=True)
    for n in [int(x) for x in a if x.isdigit()] or list(SERIE):
        t = time.time(); im = icona(n, prova); im.save(os.path.join(us, f'arco-{n}' + ('.png' if prova else '.webp')), **({} if prova else dict(quality=84, method=6, alpha_quality=90))); print(n, im.size, round(time.time() - t, 1), 's', flush=True)
