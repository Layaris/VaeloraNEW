"""La fucina del Fabbro, scena vera in Blender: python3 fucina.py [--prova] [uscita.webp]
Padiglione di legno aperto sulla valle: focolare di sassi a sinistra, incudine VUOTA al centro (il gioco ci appoggia il pezzo), attrezzi appesi, tinozza e mola a destra."""
import sys, os, types
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from oggetti import *
from oggetti import _roccia
from fuoco import fiamme
from mathutils import Vector
PROVA = '--prova' in sys.argv; K = 1.6 if PROVA else 1.
PIETRA = sasso('#6e6054', '#4a4038', '#15100d', .88); PIETRA2 = sasso('#a4968a', '#5a4e44', '#1c1612', .8); TRAVE = legno('#a87a4e', '#4a2e1c', '#180d07', .6); TRAVE_Y = legno('#a87a4e', '#4a2e1c', '#180d07', .6)
GREZZO = metallo('#c8beb2', '#4a443e', '#1c1815', .6, 1.8, .8, met=.7)
FERRACCIO = metallo('#d8cec0', '#4c4640', '#1a1613', .42, 1.6, 1., patina='#5a3018', quanta=0.)

def mura(F, riga=34, larga=(46, 92), alt=7, giunto=2.2, seme=1):
    """corsi di pietra irregolari, ogni blocco con la sua altezza, tono e scheggiatura"""
    r = np.random.default_rng(seme); X = F.X + F.rumore(20, ott=3) * 3; Y = F.Y + F.rumore(24, ott=3) * 3.4; h = np.zeros_like(F.h); t = np.zeros_like(F.h); y = F.y0 - 10
    while y < F.y1 + 10:
        a = riga * r.uniform(.8, 1.25); x = F.x0 - r.uniform(10, 60)
        while x < F.x1 + 20:
            w = r.uniform(*larga); d = np.minimum(np.minimum(X - x, x + w - X), np.minimum(Y - y, y + a - Y)) - giunto / 2; q = np.clip(d / 5, 0, 1); h = np.maximum(h, np.sqrt(np.clip(1 - (1 - q) ** 2, 0, 1)) * alt * r.uniform(.6, 1.15) * (d > 0)); t = np.where(d > 0, r.uniform(0, 1), t); x += w
        y += a
    F.h += h + F.rumore(11, ott=5) * 2.4 + F.rumore(2.4, ott=2) * .5; return t
def parete(x0, y0, x1, y1, mappa, passo=.7, mat=None, seme='m', **k):
    F = Foglio(x0, y0, x1, y1, passo * K, seme); t = mura(F, **k); F.strato(1, mat or PIETRA); F.strato(gr(.5, 1, t) * .45, tinta('#0e0a08', .9)); F.strato(gr(.45, 0, t) * .25, tinta('#8a6a50', .9)); return F.fine(mappa)
def colonna(prof, mat, x=0, z=0, esp=8, passo=.5, rilievo=None, trasf=None, seme='col', sopra_=True):
    """volume verticale a pianta quadra smussata (o tonda, esp=2): prof = [(y, mezza x, mezza z)]"""
    P = np.array(prof, float); R = P[:, 1].max(); F = foglio_tondo(R, P[0, 0], P[-1, 0], passo * K, seme); F.strato(1, mat); rilievo and rilievo(F); c, s_ = np.sin(F.A), np.cos(F.A); n = (np.abs(c) ** esp + np.abs(s_) ** esp) ** (-1 / esp); wx, wz = np.interp(F.Y, P[:, 0], P[:, 1]) + F.h, np.interp(F.Y, P[:, 0], P[:, 2]) + F.h; F.fine(lambda *_: (x + c * n * wx, -F.Y, z + s_ * n * wz), trasf=trasf)
    if sopra_:   # faccia di sopra
        _, X, Z = P[0]; G = Foglio(-X, -Z, X, Z, passo * K, seme + 's'); G.sagoma(((np.abs(G.X / X) ** esp + np.abs(G.Y / Z) ** esp) < 1).astype(np.float32)); G.h = G.rumore(12, ott=3) * .3; G.strato(1, mat); G.fine(lambda a, b, h: (x + a, -P[0, 0] + h, z + b), trasf=trasf)
def trave(a, b, w, d=None, mat=None, seme='tr', M=None):
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); v = (b - a) / L; F = foglio_tondo(w, 0, L, .7 * K, seme + str(a[0])); F.h = F.rumore(3, ott=3, sx=1, sy=16) * 1.1 + F.rumore(26, ott=2) * 1.2 - gr(.75, .95, F.rumore(2.4, sx=1, sy=30)) * 1.8; F.strato(1, mat or TRAVE)
    v2 = v * [1, -1, 1]; lato_ = unita(np.cross(v2, [0, 0, 1.])); su = np.cross(lato_, v2); c, s_ = np.sin(F.A), np.cos(F.A); n = (np.abs(c) ** 9 + np.abs(s_) ** 9) ** (-1 / 9); R1, R2 = w + F.h, (d or w) + F.h; O = a * [1, -1, 1]; P = O + v2 * F.Y[..., None] + lato_ * (c * n * R1)[..., None] + su * (s_ * n * R2)[..., None]; F.fine(lambda *_: (P[..., 0], P[..., 1], P[..., 2]), trasf=M)

def sassi(F, lato=17, alt=7, seme=3, giunto=1.5):
    """sassi irregolari a secco: ogni punto della griglia appartiene al sasso più vicino, con malta scura tra l'uno e l'altro"""
    from scipy.spatial import cKDTree
    r = np.random.default_rng(seme); nx, ny = int((F.x1 - F.x0) / lato / 1.35) + 3, int((F.y1 - F.y0) / lato) + 3; P = np.array([(F.x0 + (i - .5 + .5 * (k % 2) + r.uniform(-.3, .3)) * lato * 1.35, F.y0 + (k - .5 + r.uniform(-.28, .28)) * lato) for k in range(ny) for i in range(nx)])
    X = np.stack([F.X + F.rumore(9, ott=3) * 1.6, F.Y + F.rumore(9, ott=3) * 1.6], -1).reshape(-1, 2); d, ix = cKDTree(P).query(X, 2); q = ((d[:, 1] - d[:, 0]) / 2).reshape(F.h.shape); ix = ix[:, 0].reshape(F.h.shape); to = r.uniform(0, 1, len(P))[ix]; F.h += np.sqrt(np.clip(1 - (1 - np.clip((q - giunto / 2) / (lato * .3), 0, 1)) ** 2, 0, 1)) * alt * (.6 + .6 * to) + F.rumore(6, ott=4) * 1.3 + F.rumore(1.6) * .35; return to
def di_sassi(prof, x, z, esp, seme, lato=17, mat=None, sopra_=True):
    def ril(F): t = sassi(F, lato, 7, len(seme) + 3); F.strato(1, mat or PIETRA2); F.strato(gr(.45, 1, t) * .5, tinta('#17110d', .9)); F.strato(gr(.4, 0, t) * .3, tinta('#9a7c5c', .9)); F.strato(gr(.3, .8, F.rumore(16, ott=3)) * gr(60, 130, F.Y) * .35, tinta('#3c4a22', .95))
    colonna(prof, mat or PIETRA2, x, z, esp, .6, seme=seme, rilievo=ril, sopra_=sopra_)
def dipinto(z, x0, y0, x1, y1, f, seme, passo=2.):
    """fondale lontano: si dipinge con la luce, non riceve ombre. f(F) -> (colore, sagoma)"""
    F = Foglio(x0, y0, x1, y1, passo, seme); c, m_ = f(F); F.sagoma(m_.astype(np.float32)); F.strato(1, lambda s: (c * 0, 0., 1., c)); F.fine(lambda x, y, h: (x, -y, z), retro=False)
def paese(r):
    """la valle fuori: cielo del tardo pomeriggio, monti velati, rupi, bosco"""
    def cielo(F): t = np.clip((F.Y + 700) / 800, 0, 1)[..., None]; n = np.clip(F.rumore(170, ott=5, sx=2.2, sy=.7) * 1.4 + .1, 0, 1)[..., None]; return ((lin('#5f86b4') * (1 - t) + lin('#f2cf9c') * t) * (1 - n * .5) + lin('#ffe8c8') * n * .5) * .95, np.ones(F.h.shape)
    dipinto(-2600, -1500, -760, 1500, 260, cielo, 'cielo', 5.)
    for k, (z, base, alto, c1, c2, sc) in enumerate(((-2300, 0, 270, '#93a6b8', '#e0c8a4', 260), (-1900, 30, 180, '#647e88', '#c4b494', 190), (-1500, 70, 110, '#47614e', '#94996c', 130))):
        def monte(F, k=k):
            rr = np.random.default_rng(k + 31); cr = sum(np.interp(F.x, np.linspace(F.x0, F.x1, m_), rr.uniform(0, 1, m_)) * w for m_, w in ((9, .5), (21, .27), (55, .14), (140, .07), (380, .03))); cr = np.clip((nd.gaussian_filter1d(cr, 1.5) - .25) * 1.9, 0, 1); ru_ = F.rumore(sc * .3, ott=5, sx=1.6, sy=.5); q = (F.Y - (base - alto * cr[None, :])) + F.rumore(34, ott=5)[F.H // 2][None, :] * 26; t = np.clip(q / (alto * 1.05), 0, 1)[..., None]; roc = np.clip(ru_ * 1.3 + .35, 0, 1)[..., None]; return ((lin(c1) * (.5 + .8 * roc)) * (1 - t) + lin(c2) * t) * .72, q > 0
        dipinto(z, -1300, -420, 1300, 240, monte, f'monte{k}', 3.)
    def prato(F): n = F.rumore(24, ott=5, sx=2.4, sy=.8)[..., None]; t = np.clip((F.Y + 20) / 150, 0, 1)[..., None]; return (lin('#8a9250') * (1 - t) + lin('#4c5a2a') * t) * (1 + n * .7) * .5, F.Y > -12 + F.rumore(60, ott=3) * 14
    dipinto(-900, -760, -60, 760, 260, prato, 'prato', 2.)
    verdi = (('#a8ac50', '#4a6428', '#101c0a'), ('#b89c48', '#5e5a22', '#18160a'), ('#84a45c', '#305a30', '#0a1a0e'))
    for k, (x, y, z, R) in enumerate(((-128, -40, -520, 72), (-60, 14, -640, 52), (24, 22, -700, 46), (92, 2, -600, 58), (168, -46, -480, 78), (290, -20, -470, 74), (-20, 44, -520, 34), (128, 46, -440, 34), (-330, -40, -520, 80))):
        tubo(liscia([(x, 150, z), (x + R * .08, 80, z), (x - R * .06, y + R * .3, z), (x + R * .1, y - R * .3, z)]), (R * .11, R * .085, R * .06, R * .03), LEGNO, passo=1.6)
        for q in range(9): a = r.uniform(0, 2 * math.pi); d = r.uniform(.2, .74); cx, cy, cz, rr = x + math.cos(a) * R * d, y + math.sin(a) * R * .62 * d, z + r.uniform(-.3, .5) * R, R * r.uniform(.34, .52); m_ = 260 if PROVA else 420; D = unita(r.normal(0, 1, (m_, 3)) * [1, .8, 1]); pelo(np.array([cx, cy, cz]) + D * rr * [1.15, .8, 1] * r.uniform(.6, 1., (m_, 1)), D * [1, .7, 1] + [0, .12, .2], R * .17, verdi[(k + (q > 6)) % 3], None, spes=R * .042, seme=k * 20 + q, cad=.5)
def tetto():
    """travi, travetti a vista e la gronda di coppi con le teste incise"""
    for x in (-158, 214): trave((x, -230, -140), (x, 126, -140), 13, 13, TRAVE_Y, 'palo'); fregio(f'M{x-13} -120 L{x+13} -120 L{x+13} -84 Q{x+16} -102 {x+48} -106 L{x+58} -124 L{x-58} -124 L{x-48} -106 Q{x-16} -102 {x-13} -84 Z', [spirale(x + v * 32, -115, 5, 1.4, 0, v) for v in (1, -1)], TRAVE, None, z=-126, alt=8, bis=4, w=2, retro=False, passo=.5 * K); colonna([(108, 19, 19), (112, 21, 21), (124, 22, 22)], PIETRA2, x, -140, 9, .7, seme=f'plinto{x}')
    trave((-430, -136, -138), (430, -136, -138), 14, 13, seme='arch'); trave((-430, -164, -124), (430, -164, -124), 9, 12, TRAVE_Y, seme='arch2')
    for k, x in enumerate(np.arange(-390, 400, 62)): trave((x, -150, -232), (x * .93, -176, 60), 6.5, 6.5, TRAVE_Y, f'tv{k}')
    F = Foglio(-440, 0, 440, 330, 1.6 * K, 'assito'); q = (F.Y / 23) % 1; F.h = -np.exp(-(np.minimum(q, 1 - q) / .05) ** 2) * 2 + F.rumore(4, sx=16, sy=1, ott=3); F.strato(1, legno('#7a5636', '#33200f', '#0e0704', .7, 'x')); F.fine(lambda x, y, h: (x, 158 + y * .085 - h, -236 + y))
    TEG = sasso('#8a929c', '#3e444c', '#14161a', .55)
    for k, x in enumerate(np.arange(-412, 420, 23)):   # la gronda, bassa e lontana: file di coppi
        M = [matrice((12, 0, 0)), matrice(sposta=(x, 117 + 8 * (abs(x) / 420) ** 3, -246))]; F = foglio_tondo(9.4, 0, 30, .7 * K, f'coppo{k % 5}'); F.h = F.rumore(6, ott=3) * .5 + (F.Y % 15 < 1.6) * 1.; F.strato(1, TEG); F.fine(lambda *_: (np.sin(F.A) * (9 + F.h), np.cos(F.A) * (9 + F.h), -F.Y), trasf=M)
        G = Foglio(-10, -10, 10, 10, .35 * K, f'testa{k % 4}'); d = np.hypot(G.X, G.Y); G.sagoma(gr(9.8, 9.5, d)); G.h = np.exp(-((d - 8.2) / 1.1) ** 2) * 1.4; G.cordone([spirale(0, 0, 5.6, 1.4, 90, 1)], 1.6, 1.2); G.strato(1, TEG); G.fine(lambda a, b, h: (a, -b, h + .5), trasf=M)
        fregio(f'M{x+3} -113 Q{x+11.5} -99 {x+20} -113 Z', None, TEG, None, z=-246, alt=3, bis=2, retro=False, passo=.5 * K)

def scena():
    r = np.random.default_rng(8); paese(r); tetto(); PAV = 122
    F = Foglio(-430, -215, 430, 260, 1. * K, 'pav'); t = sassi(F, 58, 3.6, 5, 2.4); F.strato(1, PIETRA2); F.strato(gr(.4, 1, t) * .5, tinta('#120d0a', .8)); F.strato(gr(.25, .8, F.rumore(18, ott=3)) * gr(-60, -190, F.Y) * .5, tinta('#46501e', .95)); F.fine(lambda x, y, h: (x, -PAV - 3 + h, y))
    # muretto basso di sassi e staccionata: dietro si vede la valle
    for x0, x1, k in ((-430, -168, 0), (-144, 203, 1), (226, 430, 2)): F = Foglio(x0, 62, x1, PAV + 2, .8 * K, f'mur{k}'); t = sassi(F, 19, 8, 11 + k); F.strato(1, PIETRA2); F.strato(gr(.45, 1, t) * .5, tinta('#17110d', .9)); F.strato(gr(.3, .9, F.rumore(14, ott=3)) * .45, tinta('#46501e', .95)); F.fine(lambda x, y, h: (x, -y, -168 + h)); G = Foglio(x0, -206, x1, -158, 1. * K, f'cap{k}'); G.h = G.rumore(12, ott=4) * 2.4; G.strato(1, PIETRA2); G.strato(gr(.1, .7, G.rumore(14, ott=3)) * .5, tinta('#4a5622', .95)); G.fine(lambda x, y, h: (x, -61 + h, y))
    for x in np.arange(-130, 200, 41): trave((x, 18 + r.uniform(-4, 4), -186), (x + r.uniform(-2, 2), 70, -186), 3.6, 3.6, TRAVE_Y, f'st{x}')
    for y in (30, 48): trave((-150, y + 2, -181), (206, y - 1, -181), 2.8, 2.4, seme=f'sb{y}')
    # --- focolare di sassi, con il camino dietro
    fx = -246; di_sassi([(-260, 40, 30), (-150, 44, 32), (-40, 56, 36), (20, 72, 40), (70, 84, 44)], fx - 22, -128, 5, 'camino', 21); di_sassi([(56, 92, 62), (62, 96, 66), (PAV + 4, 98, 68)], fx, -40, 6, 'focolare', 21)
    colonna([(48, 84, 54), (57, 88, 58)], FERRACCIO, fx, -40, 8, .6, seme='telaio', rilievo=lambda F: F.borchie([(a, 52.5) for a in np.arange(-260, 261, 26.)], 3, mat=FERRO))
    G = Foglio(-80, -50, 80, 50, 1.2 * K, 'letto'); G.h = 14 * np.sqrt(np.clip(1 - (G.X / 84) ** 2 - (G.Y / 56) ** 2, 0, 1)) + G.rumore(7, ott=3) * 4; G.strato(1, rovente(sasso('#5a4038', '#241612', '#0a0504'), '#ff4408', 5., lambda s: gr(-.1, .7, s.rumore(9, ott=3) + .2))); G.fine(lambda x, y, h: (fx + x, -48 + h, -40 + y))
    for k in range(78 if not PROVA else 40):
        a, q = r.uniform(0, 7), r.uniform(0, 1) ** .6; x, z = math.cos(a) * q * 72, math.sin(a) * q * 44; _roccia(r.uniform(6, 11), matrice((r.uniform(0, 90), r.uniform(0, 360), 0), (fx + x, -44 + 17 * (1 - q * q) + r.uniform(0, 3), -40 + z)), sasso('#7a6a60', '#2a1f1b', '#0c0706'), r.uniform(.14, .3), int(r.integers(1, 999)), (1, .8, 1), '#ff4a0c', 3.4 * r.uniform(.5, 1.6) * (1.2 - q * .6))
    fiamme(fx, 34, -40)
    # --- ceppo intero e incudine
    cx, cz = 0, 60; colonna([(92, 54, 44), (95, 56, 46), (112, 57, 47), (PAV + 1, 60, 50)], legno('#b08254', '#54351f', '#1c0f08', .7), cx, cz, 2, .5, seme='ceppo', rilievo=lambda F: F.__setattr__('h', F.rumore(5, ott=3, sx=.8, sy=9) * 2.2 - gr(.6, .9, F.rumore(3, sx=1, sy=22)) * 2.6)); colonna([(101, 58, 48), (108, 58.4, 48.4)], FERRACCIO, cx, cz, 2, .5, seme='cer', rilievo=lambda F: (F.__setattr__('h', F.h + 1.4), F.borchie([(a, 104.5) for a in np.arange(-176, 177, 22.)], 2.4, mat=FERRO)), sopra_=False)
    inc = metallo('#efe6da', '#5a544e', '#201c19', .34, 1.6, 1.1); colonna([(72, 34, 22), (76, 42, 28), (84, 50, 34), (93, 52, 36)], inc, cx, cz, 5, .4, seme='base'); colonna([(52, 46, 24), (60, 28, 19), (68, 26, 18), (76, 36, 24)], inc, cx, cz, 5, .4, seme='vita'); colonna([(30, 66, 25), (31.2, 67, 26), (46, 66, 25.5), (54, 52, 23)], inc, cx + 8, cz, 9, .35, seme='tavola', rilievo=lambda F: F.__setattr__('h', F.rumore(9, ott=3) * .5))
    tubo(liscia([(-54, 43, cz), (-76, 42, cz), (-100, 38, cz), (-122, 32, cz)], passi=14), (15, 13.5, 9, 1.4), inc, passo=.4 * K, ell=1.2); T = Foglio(-56, -24, 72, 24, .35 * K, 'specchio'); T.sagoma(gr(24.4, 24, np.abs(T.Y))); T.h = T.rumore(10, ott=3) * .25 - _graffi_(T) * .3; T.strato(1, metallo('#fff6ea', '#a49c92', '#4e4842', .2, 3., .6)); T.fine(lambda x, y, h: (x, -29.6 + h, cz + y))
    # --- rastrelliera: martello, tenaglie e una lama ricurva da finire, senza guardia
    trave((226, -86, -112), (430, -86, -112), 5, 5, seme='ras')
    def chiodo(x): tubo([(x, -86, -106), (x, -84, -92), (x, -88, -88)], 1.7, FERRACCIO, passo=.5)
    M = [matrice((0, 0, 3), (246, 76, -92))]; chiodo(246); tubo([(0, -4, 0), (0, 74, 0)], (3.4, 3, 4), TRAVE_Y, M, ell=.8); colonna([(68, 13, 10), (70, 14, 11), (90, 14, 11), (92, 13, 10)], inc, 0, 0, 7, .4, trasf=M, seme='mz'); fregio('M-13 71 L-27 75 L-29 80 L-27 86 L-13 89 Z', None, inc, M, alt=8, bis=5); fregio('M13 71 L24 72 L25 80 L24 88 L13 89 Z', None, inc, M, alt=9, bis=3); chiodo(284)
    for v in (1, -1): tubo(liscia([(284 + v * 7, -80, -90), (284 + v * 5, -40, -90), (284 - v * 1, -12, -90 + v * 2), (284 - v * 11, 10, -90), (284 - v * 3, 30, -90)], passi=14), (2.4, 2.8, 4, 3.4, 2), FERRACCIO, passo=.5 * K)
    cabochon(284, -10, 4.4, '#8a8078', None, z=-86, forza=0, ell=1); chiodo(330); M = [matrice((0, 0, -4), (330, 76, -90))]; lama_ = metallo('#fff6ea', '#8e8880', '#3a3531', .3, 1.8, 1.)
    tubo([(0, -4, 0), (0, 20, 0)], 2.6, FERRACCIO, M); fregio('M-5 18 L6 18 C10 44 10 66 2 88 C-2 100 -10 110 -22 116 C-16 100 -16 94 -14 86 L-9 80 C-5 60 -6 38 -5 18 Z', ['M1 24 C4 48 4 64 -3 86'], lama_, M, alt=3, bis=5, w=1.6, passo=.4 * K)
    # tinozza d'acqua con doghe
    bx, bz, sp_ = 264, 10, -30; pr = [(62 + sp_, 48), (68 + sp_, 49), (110 + sp_, 50), (156 + sp_, 45)]; F = foglio_tondo(50, 62 + sp_, 156 + sp_, .5 * K, 'tino'); q = (F.X / 17.4) % 1; F.h = -np.exp(-(np.minimum(q, 1 - q) / .045) ** 2) * 2.4 + F.rumore(3, ott=3, sx=1, sy=14) * 1.; F.strato(1, legno('#b48858', '#5e3c24', '#1e110a', .55))
    for y in (76 + sp_, 140 + sp_): k = gr(5.4, 4.9, np.abs(F.Y - y)); F.h = F.h * (1 - k) + k * 2.6; F.strato(k, legno('#c89c60', '#7a5430', '#2c1a0c', .6, 'x')); F.h += k * np.abs(np.sin(F.X * .5 + F.Y * .6)) * 1.
    F.fine(tornio(F, pr, 1, bx, bz)); tornito([(62 + sp_, 48), (62.5 + sp_, 43), (90 + sp_, 43)], TRAVE_Y, None, bx, z=bz); W = Foglio(-44, -44, 44, 44, 1., 'acqua'); d = np.hypot(W.X, W.Y); W.sagoma(gr(43.5, 43, d)); W.h = W.rumore(16, ott=3) * 1.; W.strato(1, tinta('#0a1418', .06)); W.fine(lambda x, y, h: (bx + x, -72 - sp_ + h, bz + y)); tubo([(bx - 10, 100 + sp_, bz + 6), (bx + 22, 14 + sp_, bz - 8)], (2.6, 2.4), FERRACCIO); tubo([(bx + 22, 16 + sp_, bz - 8), (bx + 30, -10 + sp_, bz - 12)], (4.4, 3.6), TRAVE_Y)
    # mola ad acqua
    mola = [matrice((0, -28, 0), (164, -37, -72))]; t = np.radians(np.arange(0, 360, 4))
    for z, l in ((-9, -1), (0, 1)): fregio([np.stack([np.cos(t) * 41, np.sin(t) * 41], -1)], None, sasso('#a89a88', '#6e6252', '#2a231c', .8), [matrice((0, 0 if l > 0 else 180, 0), (0, 0, z)), *mola], alt=5, bis=4, retro=False, passo=.35 * K)
    tornito([(-26, .1), (-25.5, 5), (-19, 6), (-18, 3.4), (18, 3.4), (19, 6), (25.5, 5), (26, .1)], FERRACCIO, [matrice((90, 0, 0), (0, 0, -4)), *mola], 0)
    for z in (-21, 13):
        for v in (1, -1): trave((v * 3, -4, z), (v * 30, 86, z), 4, 4, TRAVE_Y, f'mo{z}', M=mola)
        trave((-24, 56, z), (24, 56, z), 3.4, 3, TRAVE_Y, f'mt{z}', M=mola)
    tubo([(0, 0, 16), (0, 0, 24), (13, 12, 25), (14, 13, 36)], (2.2, 2.2, 2.2, 2.6), FERRACCIO, mola)
    # davanti: lingotti e cesto di carbone
    for x, z, a in ((112, 96, 12), (136, 86, -8), (124, 91, 4)): fregio('M-22 -7 L22 -7 L26 7 L-26 7 Z', None, FERRACCIO, [matrice((-62, a, 0), (x, -PAV + 8 + (x == 124) * 13, z))], alt=10, bis=5)
    c = [(92, 22), (96, 30), (114, 27), (PAV + 1, 25)]; tornio_f(c, SABBIA, None, x=-122, z=78, rilievo=lambda F: F.__setattr__('h', (np.sin(F.X * .55) * np.sin(F.Y * .8 + (np.floor(F.X * .55 / math.pi) % 2) * math.pi) * .5 + .5) * 3.4), seme='cesto')
    for k in range(16): _roccia(r.uniform(5, 8), matrice((r.uniform(0, 90), r.uniform(0, 90), 0), (-122 + r.normal(0, 10), -90 + r.uniform(-2, 6), 78 + r.normal(0, 9))), sasso('#6a605a', '#1e1a18', '#080606'), None, int(r.integers(1, 999)))
def _graffi_(F):
    from base import _graffi
    return _graffi(F, 2, 16)
def monta():
    from base import _ogg
    s = bpy.context.scene; mondo(.16)
    def punto(p, c, e, r_): l = bpy.data.lights.new('p', 'POINT'); l.energy = e; l.color = lin(c); l.shadow_soft_size = r_; o = bpy.data.objects.new('p', l); o.location = p; s.collection.objects.link(o)
    punto((-2.46, .1, -.1), '#ff7a28', 230, .4); punto((-2.3, -.3, .7), '#ff6a1c', 150, .3)
    luce((-1.2, 1.3, 3.4), (0, -.4, .3), '#ffd2a0', 170, 1.4); luce((2.2, 1.3, -2.6), (.3, -.7, .4), '#ffd8a4', 300, 1.6); luce((.6, 1.5, -5.), (.6, .2, -6.), '#ffd8a0', 210, 3.); luce((3.4, 1.2, 2.6), (2.2, -.4, -.6), '#ffc890', 120, 1.4); luce((-1.5, 1.2, -2.6), (-.2, -.8, 0), '#a4c4f0', 120, 1.2)
    c = bpy.data.cameras.new('c'); c.lens = 50; c.sensor_width = 36; o = bpy.data.objects.new('c', c); o.location = (0, .95, 9.6); o.rotation_euler = (-math.atan2(1.07, 9.6), 0, 0); s.collection.objects.link(o); s.camera = o; c.dof.use_dof = True; c.dof.focus_distance = 9.05; c.dof.aperture_fstop = .55
def finisci(v, us, W=1380, H=615):
    x = np.maximum(v[..., :3], 0) * 1.05; k = v.shape[1] / W; rg = np.random.default_rng(4)
    # velo di fumo caldo vicino al fuoco e alone delle fiamme
    b = sum(nd.gaussian_filter(np.clip(x - .9, 0, 6), (q * k, q * k, 0)) * w for q, w in ((4, .35), (18, .30), (60, .30))); x = x + b; yy, xx = np.mgrid[0:v.shape[0], 0:v.shape[1]] / k
    for cx, cy, r_, c, f in ((240, 330, 420, '#ff8a3c', .05), (760, 190, 330, '#ffdca4', .05)): x = x + (np.exp(-(((xx - cx) ** 2 + (yy - cy) ** 2) / r_ ** 2) * 1.6) * f)[..., None] * lin(c)
    # scintille in volo
    im = Image.new('L', (v.shape[1] * 2, v.shape[0] * 2)); d = ImageDraw.Draw(im)
    for _ in range(95): a = 90 + rg.uniform(0, 1) ** 1.7 * 760; y = rg.uniform(40, 470); q = rg.uniform(.5, 1.5) * k * 2; t = rg.uniform(-.9, .9); l = rg.uniform(1, 6) * k * 2; X, Y = a * k * 2, y * k * 2; d.line([(X, Y), (X + math.sin(t) * l, Y - math.cos(t) * l)], fill=int(rg.uniform(90, 255)), width=max(1, int(q * 1.6)))
    sc = np.asarray(im.resize((v.shape[1], v.shape[0]), Image.BOX), np.float32)[..., None] / 255; x = x + sc * lin('#ff9a30') * 2.6 + nd.gaussian_filter(sc, (3 * k, 3 * k, 0)) * lin('#ff6a14') * 2.2
    x = x * (1 - .55 * np.clip(((xx / W - .5) ** 2 * 2.4 + (yy / H - .46) ** 2 * 1.9), 0, 1))[..., None]
    c = np.clip((x * (2.51 * x * .8 + .03)) / (x * (2.43 * x * .8 + .59) + .14), 0, 1) ** (1 / 2.2); c = c * .55 + _penn(c, max(1, int(round(1.6 * k)))) * .45; Y = c.mean(-1); c = np.clip(c + ((Y - nd.gaussian_filter(Y, 1. * k)) * .55 + (Y - nd.gaussian_filter(Y, 14 * k)) * .18)[..., None], 0, 1)
    Image.fromarray((c * 255).astype(np.uint8)).resize((W, H), Image.LANCZOS).save(us, **({} if us.endswith('.png') else dict(quality=84, method=6)))
def _penn(c, r):
    from base import _pennello
    return _pennello(c, None, r)
if __name__ == '__main__':
    us = next((a for a in sys.argv[1:] if a.endswith(('.webp', '.png'))), os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../apps/client/public/icone/fucina.webp')))
    pulisci(); s = bpy.context.scene; s.render.film_transparent = False; s.cycles.max_bounces = 4; s.cycles.adaptive_threshold = .03; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'; scena(); monta(); k = .6 if PROVA else 1.2; s.render.resolution_x, s.render.resolution_y = int(1380 * k), int(615 * k); s.render.resolution_percentage = 100; s.cycles.samples = 28 if PROVA else 56
    import tempfile
    f = os.path.join(tempfile.gettempdir(), f'fucina-{os.getpid()}.exr'); q = s.render.image_settings; q.file_format = 'OPEN_EXR'; q.color_mode = 'RGBA'; q.color_depth = '32'; s.render.filepath = f; bpy.ops.render.render(write_still=True); i = bpy.data.images.load(f); i.colorspace_settings.name = 'Non-Color'; w, h = i.size; v = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(v); os.remove(f); v = v.reshape(h, w, 4)[::-1].copy(); np.save(us.rsplit('.', 1)[0] + '.npy', v) if PROVA else None; finisci(v, us); print('fatto', us, os.path.getsize(us))
