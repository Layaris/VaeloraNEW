"""La fucina del Fabbro, scena vera in Blender: python3 fucina.py [--prova] [uscita.webp]
Padiglione di legno aperto sulla valle: focolare di sassi a sinistra, incudine VUOTA al centro (il gioco ci appoggia il pezzo), attrezzi appesi, tinozza e mola a destra."""
import sys, os, types
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from oggetti import *
from oggetti import _roccia
from fuoco import fiamme
from mathutils import Vector
PROVA = '--prova' in sys.argv; K = 1.6 if PROVA else 1.3
PIETRA = sasso('#6e6054', '#4a4038', '#15100d', .88); PIETRA3 = sasso('#a89c90', '#625850', '#241e1a', .84); PIETRA2 = sasso('#a4968a', '#5a4e44', '#1c1612', .8)
GREZZO = metallo('#c8beb2', '#4a443e', '#1c1815', .6, 1.8, .8, met=.7)
FERRACCIO = metallo('#d8cec0', '#4c4640', '#1a1613', .42, 1.6, 1., patina='#5a3018', quanta=0.)

def legno_fine(chiaro, medio, scuro, ruv=.62, verso='y'):
    """legno stagionato: fibre sottili che ondeggiano, nodi, crepe lunghe e nere, spigoli lisciati dall'uso"""
    a, b, c = lin(chiaro), lin(medio), lin(scuro)
    def f(s):
        kx, ky = (1, 22) if verso == 'y' else (22, 1); u, v = (s.X, s.Y) if verso == 'y' else (s.Y, s.X); on = s.rumore(16, ott=3, sx=kx ** .3, sy=ky ** .3) * 5; fib = np.sin((u + on) * 2.1 + s.rumore(5, ott=2, sx=kx ** .5, sy=ky ** .5) * 4) * .5 + .5; fine_ = s.rumore(.9, ott=2, sx=kx, sy=ky); n = s.rumore(26, ott=3); cr = gr(.62, .8, s.rumore(3.4, ott=2, sx=kx, sy=ky))
        col = misto(np.broadcast_to(b, s.h.shape + (3,)), c, np.clip(.22 + fib * .34 + fine_ * .45 - n * .35, 0, .92)); col = misto(col, a, np.clip(gr(.12, .7, -fine_ + n * .4) * .3 + gr(.05, .5, s.cresta) * .7, 0, 1)); col = misto(col, c * .25, np.clip(cr * .9 + gr(.06, .5, s.incavo) * .85, 0, 1)); return col, 0., np.clip(ruv + fine_ * .12, .3, .95)
    return f
TRAVE = legno_fine('#b98c60', '#5e3e28', '#1c100a'); TRAVE_Y = TRAVE; TRAVE_X = legno_fine('#b98c60', '#5e3e28', '#1c100a', verso='x')
def intaglio(cx, cy, w, h, z, tipo=0, mat=None):
    """pannello intagliato: nuvole a spirale e filetto, scavati nello stesso legno"""
    F = Foglio(cx - w, cy - h, cx + w, cy + h, .32 * K, f'int{cx}{tipo}'); q = np.minimum(w - np.abs(F.X - cx), h - np.abs(F.Y - cy)); F.h = gr(0, 1.6, q) * 2.4 - gr(2.6, 3.6, q) * 1.7; k = h * .5; O = []
    if tipo == 0:
        for i, x in enumerate(np.arange(cx - w + h * 1.3, cx + w - h * 1.2, h * 1.75)): v = 1 if i % 2 else -1; O += [spirale(x, cy, k, 1.6, 90 * v, v), np.array([(x + k * .9, cy + v * k * .5), (x + h * .9, cy - v * k * .1), (x + h * 1.2, cy - v * k * .6)])]
    else:
        for i, y in enumerate(np.arange(cy - h + w * 1.2, cy + h - w, w * 1.7)): v = 1 if i % 2 else -1; O.append(spirale(cx, y, w * .5, 1.6, 90 * v, v))
    F.cordone([np.asarray(o) for o in O], 1.9, 1.9); F.strato(1, mat or (TRAVE_X if tipo == 0 else TRAVE)); F.fine(lambda x, y, h_: (x, -y, z + h_), retro=False)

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
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); v = (b - a) / L; F = foglio_tondo(w, 0, L, (.42 if w > 8 else .55) * K, seme + str(a[0])); F.h = F.rumore(1.6, ott=3, sx=1, sy=22) * .45 + F.rumore(30, ott=2) * 1.1 - gr(.55, .8, F.rumore(4, ott=2, sx=1, sy=26)) * 1.6; cs = np.abs(np.abs(np.sin(F.A)) - np.abs(np.cos(F.A))); F.h -= gr(.16, .0, cs) * (.9 + F.rumore(9, ott=3) * 1.6).clip(0) * min(w, 9) * .09; F.strato(1, mat or TRAVE); F.strato(gr(.2, .02, cs) * np.clip(.35 + F.rumore(8, ott=3) * .7, 0, .7), tinta('#c89c70', .5, var=.4))
    v2 = v * [1, -1, 1]; lato_ = unita(np.cross(v2, [0, 0, 1.])); su = np.cross(lato_, v2); c, s_ = np.sin(F.A), np.cos(F.A); n = (np.abs(c) ** 9 + np.abs(s_) ** 9) ** (-1 / 9); R1, R2 = w + F.h, (d or w) + F.h; O = a * [1, -1, 1]; P = O + v2 * F.Y[..., None] + lato_ * (c * n * R1)[..., None] + su * (s_ * n * R2)[..., None]; F.fine(lambda *_: (P[..., 0], P[..., 1], P[..., 2]), trasf=M)

def sassi(F, lato=17, alt=7, seme=3, giunto=1.5):
    """sassi irregolari a secco: ogni punto della griglia appartiene al sasso più vicino, con malta scura tra l'uno e l'altro"""
    from scipy.spatial import cKDTree
    r = np.random.default_rng(seme); nx, ny = int((F.x1 - F.x0) / lato / 1.35) + 3, int((F.y1 - F.y0) / lato) + 3; P = np.array([(F.x0 + (i - .5 + .5 * (k % 2) + r.uniform(-.3, .3)) * lato * 1.35, F.y0 + (k - .5 + r.uniform(-.28, .28)) * lato) for k in range(ny) for i in range(nx)])
    X = np.stack([F.X + F.rumore(9, ott=3) * 1.6, F.Y + F.rumore(9, ott=3) * 1.6], -1).reshape(-1, 2); d, ix = cKDTree(P).query(X, 2); q = ((d[:, 1] - d[:, 0]) / 2).reshape(F.h.shape); ix = ix[:, 0].reshape(F.h.shape); to = r.uniform(0, 1, len(P))[ix]; F.h += np.sqrt(np.clip(1 - (1 - np.clip((q - giunto / 2) / (lato * .3), 0, 1)) ** 2, 0, 1)) * alt * (.6 + .6 * to) + F.rumore(6, ott=4) * 1.3 + F.rumore(1.6) * .35; return to
def di_sassi(prof, x, z, esp, seme, lato=17, mat=None, sopra_=True):
    def ril(F): t = sassi(F, lato, 7, len(seme) + 3); F.strato(1, mat or PIETRA2); F.strato(gr(.45, 1, t) * .5, tinta('#17110d', .9)); F.strato(gr(.4, 0, t) * .3, tinta('#9a7c5c', .9)); F.strato(gr(.3, .8, F.rumore(16, ott=3)) * gr(60, 130, F.Y) * .35, tinta('#3c4a22', .95))
    colonna(prof, mat or PIETRA2, x, z, esp, .6, seme=seme, rilievo=ril, sopra_=sopra_)
def squadrate(prof, x, z, esp, seme, riga=17, larga=(22, 46), fumo=None, sopra_=True):
    """pietre tagliate a mano, ogni corso e ogni blocco diverso, fughe sottili e fuliggine dove passa il fumo"""
    def ril(F):
        t = mura(F, riga, larga, 3.4, .9, len(seme) + 5); F.strato(1, PIETRA3); F.strato(gr(.5, 1, t) * .5, tinta('#2c2622', .9)); F.strato(gr(.4, 0, t) * .4, tinta('#8d7c68', .9)); F.strato(gr(.35, .8, F.rumore(20, ott=4)) * .35, tinta('#4a4034', .95))
        if fumo: F.strato(np.clip(fumo(F) * (.85 + F.rumore(14, ott=4) * .5), 0, .95), tinta('#0a0706', .95))
    colonna(prof, PIETRA3, x, z, esp, .5, seme=seme, rilievo=ril, sopra_=sopra_)
def vista(z):
    """dallo schermo (pixel 1380 x 615) al piano a profondità z: per comporre la valle come un quadro"""
    d = 9.6 - z / 100; return (lambda X: (np.asarray(X, float) - 690) / 690 * 36 * d), (lambda Y: -(95 - 11.146 * d) + (np.asarray(Y, float) - 307.5) / 307.5 * 16.04 * d)
def dipinto(z, x0, y0, x1, y1, f, seme, passo=2.):
    """fondale lontano: si dipinge con la luce, non riceve ombre. f(F) -> (colore, sagoma)"""
    F = Foglio(x0, y0, x1, y1, passo, seme); c, m_ = f(F); F.sagoma(m_.astype(np.float32)); F.strato(1, lambda s: (c * 0, 0., 1., c)); F.fine(lambda x, y, h: (x, -y, z), retro=False)
def quadro_(z, f, seme, y0=30, y1=430, passo=1.):
    """un velo della valle dipinto in coordinate di schermo. f(F) -> (colore, maschera)"""
    vx, vy = vista(z); F = Foglio(-20, y0, 1400, y1, passo * K, seme); c, m_ = f(F); F.sagoma(m_.astype(np.float32)); F.strato(1, lambda s: (c * 0, 0., 1., c)); F.fine(lambda x, y, h: (vx(x), -vy(y), z + 0 * x), retro=False)
def foglie(P, lungo, verdi, seme, luce_=(-.5, -.75, .3)):
    """foglie vere, una per una: rombi piegati, sparsi attorno ai rametti"""
    r = np.random.default_rng(seme); n = len(P); d = unita(r.normal(0, 1, (n, 3)) + [0, .35, 0]); s_ = unita(np.cross(d, r.normal(0, 1, (n, 3)))); L = (lungo * r.uniform(.6, 1.3, n))[:, None]; V = np.stack([P, P + d * L * .5 + s_ * L * .26, P + d * L, P + d * L * .5 - s_ * L * .26], 1); c = P.mean(0); q = np.clip(.45 + ((P - c) @ np.array(luce_)) / (np.abs(P - c).max() + 1e-6) * .7 + r.normal(0, .2, n), 0, 1)[:, None]; a, b_, e = (lin(x) for x in verdi); C = np.where(q < .5, a + (b_ - a) * q * 2, b_ + (e - b_) * (q * 2 - 1)); V = V.reshape(-1, 3) * [1, -1, 1]; C = np.repeat(C, 4, 0); aggiungi(V, np.arange(n * 4).reshape(n, 4), C, np.array([0, .7, .2]), C * .10)
def albero(X, Y, z, alto, seme, verdi=('#0c160c', '#26391c', '#6d7c3c'), piega=.0, folto=26):
    """tronco che si divide in rami storti; le foglie stanno solo sui rametti, così il cielo passa in mezzo"""
    r = np.random.default_rng(seme); vx, vy = vista(z); O = np.array([float(vx(X)), float(vy(Y)), z]); punte = []
    def ramo(p, d, l, w, k):
        q = [p]; dd = d.copy()
        for _ in range(4): dd = unita(dd + r.normal(0, .2, 3) + [0, -.05, 0]); q.append(q[-1] + dd * l / 4)
        tubo(np.array(q), (w, w * .62), CORTECCIA, passo=max(.8, w * .4) * K, seme=f'r{k}')
        if k <= 1: punte.extend([q[-1], q[-2], q[-3]] if k == 0 else [q[-1]])
        if k == 0: return
        for i in range(3 if k > 1 else 4): a = r.uniform(0, 2 * math.pi); v = np.array([math.cos(a) * 1.05, r.uniform(-.75, .15), math.sin(a) * .7]); ramo(q[int(r.integers(2, 5))], unita(dd * .55 + v), l * r.uniform(.55, .76), w * .55, k - 1)
    ramo(O, unita(np.array([piega, -1., 0])), alto * .5, alto * .042, 3); punte = np.array(punte); n = folto if not PROVA else folto // 2; P = np.repeat(punte, n, 0) + r.normal(0, 1, (len(punte) * n, 3)) * alto * np.array([.055, .032, .05]); foglie(P, alto * (.034 if not PROVA else .046), verdi, seme)
CORTECCIA = legno('#6a5844', '#2e241c', '#0c0806', .8)
def casa(X, Y, z, larga, seme, muro=70):
    """un tetto del Borgo: falda di coppi incurvata, colmo con le punte rialzate, parete di legno e intonaco. X, Y = centro della gronda sullo schermo"""
    vx, vy = vista(z); cx, cy = float(vx(X)), float(vy(Y)); W = larga; H = larga * .42; TG = sasso('#8c98a6', '#434e5a', '#11151a', .6)
    F = Foglio(-1, 0, 1, 1, .006 * K, f'casa{seme}'); u, v = F.X, F.Y; col = np.abs(np.sin(u * 13 * math.pi)); F.h = (col ** .6 * 2.6 + ((v * 9) % 1) * 1.1) * W / 130
    F._dipingi_ = None; c = lin('#59646f') * (.45 + .75 * col[..., None]) * (.75 + .35 * ((v * 9) % 1)[..., None]) * (1 + F.rumore(.2, ott=3)[..., None] * .5) ; F.strato(1, lambda s: (c, 0., .6))
    half = lambda v_: W * (.62 + .5 * v_ ** 1.3); F.fine(lambda x, y, h: (cx + x * half(y), -(cy - H * (1 - y) ** 1.35 - H * .3 * np.abs(x) ** 4 * y), z + y * H * 1.1 + h))
    P = [(cx + a * W * .7, cy - H - abs(a) ** 4 * H * .24, z) for a in np.linspace(-1, 1, 21)]; tubo(P, W * .035, TG, passo=1.4 * K)
    for v_ in (1, -1): tubo([(cx + v_ * W * (.62 + .5 * q ** 1.3), cy - H * (1 - q) ** 1.35 - H * .3 * q - 2, z + q * H * 1.1 + 2) for q in np.linspace(0, 1, 12)] + [(cx + v_ * W * 1.19, cy - H * .42, z + H * 1.14)], (W * .025, W * .028, W * .012), TG, passo=1.2 * K)
    tubo([(cx + a * W * 1.1, cy - H * .3 * abs(a) ** 4 + 2, z + H * 1.1) for a in np.linspace(-1, 1, 21)], W * .02, TRAVE, passo=1.2 * K)
    G = Foglio(cx - W * .8, cy - 4, cx + W * .8, cy + muro, 1.2 * K, f'par{seme}'); G.h = G.rumore(10, ott=3) * .5; G.strato(1, tinta('#a8957a', .9)); G.strato(gr(20, 0, G.Y - cy) * .7, tinta('#17110c', .9)); G.fine(lambda x, y, h: (x, -y, z + H * .55 + h), retro=False)
    for a in np.linspace(-.8, .8, 6): trave((cx + a * W, cy, z + H * .62), (cx + a * W, cy + muro, z + H * .62), W * .028, W * .028, TRAVE, f'pc{seme}{a}')
    trave((cx - W * .82, cy + muro * .42, z + H * .64), (cx + W * .82, cy + muro * .42, z + H * .64), W * .022, W * .02, TRAVE, f'tc{seme}')
def bandiera(X, Y0, Y1, z, w, l):
    """stendardo rosso del Borgo: palo, traversa, stoffa a coda di rondine con la nostra spirale nel cerchio"""
    vx, vy = vista(z); cx = float(vx(X)); a, b = float(vy(Y0)), float(vy(Y1)); tubo([(cx, a, z), (cx, b, z)], (w * .13, w * .17), TRAVE, passo=1.); tubo([(cx - w * .5, a + w * .35, z + 4), (cx + w * 2.05, a + w * .3, z + 4)], w * .1, TRAVE, passo=1.); tubo([(cx, a + 1, z), (cx, a - w * .4, z)], (w * .16, .4), OTTONE_VECCHIO, passo=.7)
    x0, y0 = cx + w * .3, a + w * .42; m_ = x0 + w * .75; F = Foglio(x0, y0, x0 + w * 1.5, y0 + l, .55 * K, 'band'); F.sagoma([np.array([(x0, y0), (x0 + w * 1.5, y0), (x0 + w * 1.5, y0 + l), (m_, y0 + l * .86), (x0, y0 + l)])]); pieghe(F, (F.X - m_) / w, 5, 6, w * .16, gr(y0, y0 + l * .5, F.Y)); F.strato(1, stoffa('#e2503a', '#a81e18', '#3c0808', .7)); b_ = gr(w * .1, w * .07, F.ds); F.strato(b_, tinta('#d8a040', .5)); cc = (m_, y0 + l * .36); e = np.maximum(F.linee([spirale(cc[0], cc[1], w * .34, 1.7, 0, 1)], w * .1), gr(w * .05, w * .03, np.abs(np.hypot(F.X - cc[0], F.Y - cc[1]) - w * .5))); F.strato(e, tinta('#eab850', .5)); F.fine(lambda x, y, h: (x, -y, z + 6 + h + np.sin((y - y0) / l * 5) * w * .12), retro=False)
def paese(r):
    """la valle del Borgo: cielo velato, pinnacoli di roccia nella foschia azzurra, tetti, lo stendardo, pochi alberi radi"""
    def cielo(F): t = np.clip((F.Y - 40) / 260, 0, 1)[..., None]; n = np.clip(F.rumore(150, ott=5, sx=2.4, sy=.6) * 1.5 + .15, 0, 1)[..., None]; return ((lin('#6f9cc8') * (1 - t) + lin('#dfe3e0') * t) * (1 - n * .6) + lin('#fff0d8') * n * .6) * .95, np.ones(F.h.shape)
    quadro_(-2400, cielo, 'cielo', passo=3.)
    # ogni pinnacolo: (centro x, cima y, mezza larghezza alla base) in pixel
    veli = ((-2100, '#8fabc6', '#b9cad8', '#d8e2ea', [(395, 170, 46), (470, 128, 40), (548, 150, 34), (640, 112, 44), (720, 158, 40), (800, 122, 36), (880, 146, 42), (965, 118, 40), (1090, 140, 50), (1190, 120, 44), (1290, 134, 50), (30, 120, 60)], .55),
            (-1800, '#52748f', '#a2b2b4', '#bccddb', [(445, 158, 40), (510, 196, 34), (600, 134, 42), (668, 190, 36), (770, 170, 34), (838, 128, 46), (905, 196, 38), (1000, 160, 40), (1130, 150, 44), (1240, 168, 42), (1345, 140, 48), (60, 160, 50)], .75),
            (-1500, '#2f4c58', '#94998a', '#93adbd', [(455, 232, 54), (570, 214, 40), (728, 206, 48), (930, 220, 52), (1010, 240, 46), (1150, 216, 50), (1300, 226, 60), (20, 220, 60)], .95))
    for k, (z, buio, lume, nebbia, cime, forza) in enumerate(veli):
        def velo(F, buio=buio, lume=lume, nebbia=nebbia, cime=cime, forza=forza, k=k):
            C = np.zeros(F.h.shape + (3,), np.float32); A = np.zeros(F.h.shape, bool); w1 = F.rumore(26, ott=5) * 9; st = F.rumore(5, ott=4, sx=1, sy=7); bl = F.rumore(9, ott=4); rr = np.random.default_rng(k + 4)
            for (x, y, w) in sorted(cime, key=lambda q: q[1]):
                t = (F.Y - y) / (330 - y); gra = np.clip(t, 0, 1); a1, a2, a3 = rr.uniform(.1, .5), rr.uniform(.1, .5), rr.uniform(-.5, .5); sx_ = .16 + .3 * gr(0, .1, gra) + .26 * gr(a1, a1 + .07, gra) + .4 * gra; dx_ = .16 + .24 * gr(0, .16, gra) + .3 * gr(a2, a2 + .06, gra) + .42 * gra; xx = F.X - x - a3 * w * .5 * (1 - gra) - w1 * .55 - F.rumore(4, ott=3) * 2.4; meta = np.where(xx < 0, sx_, dx_) * w * np.sqrt(np.clip((F.Y - y + F.rumore(7, ott=3)[F.H // 2][None, :] * 7) / 9, 0, 1)); lar = meta; m_ = (np.abs(xx) < lar) & (t > 0); u = np.clip(xx / np.maximum(lar, 1), -1, 1); l = np.clip(.42 - u * .62 + st * 1.1, 0, 1)[..., None]; c = lin(buio) * (1 - l) + lin(lume) * l
                ve = gr(.05, .4, bl + gr(26, 0, F.Y - y) * .75 + gr(.4, .9, -u * 0 + np.abs(st)) * .25)[..., None] * forza; c = c * (1 - ve) + (lin(buio) * .55 + lin('#3c5a34') * .5) * ve * (.6 + l * .6); f_ = np.clip(gr(.18, .95, t + bl * .1), 0, 1)[..., None] * .93; c = c * (1 - f_) + lin(nebbia) * f_; C[m_] = c[m_]; A |= m_
            b = F.Y > 296 + bl * 16; C[b & ~A] = lin(nebbia); A |= b; return C * .86, A
        quadro_(z, velo, f'velo{k}', y1=460, passo=1. if k else 1.4)
    # bosco basso e scuro che sale dalla nebbia, dietro ai tetti
    def bosco(F): e = 262 + F.rumore(60, ott=5)[F.H // 2][None, :] * 30 + F.rumore(9, ott=4) * 11; n = F.rumore(6, ott=4); t = np.clip((F.Y - e) / 90, 0, 1)[..., None]; l = np.clip(.4 + n * .9, 0, 1)[..., None]; return (lin('#16261e') * (1 - l) + lin('#5c7448') * l) * (1 - t * .45) * .75, F.Y > e
    quadro_(-1150, bosco, 'bosco', y0=200, y1=460)
    casa(800, 256, -800, 108, 1); casa(560, 280, -900, 84, 2); casa(1275, 262, -820, 104, 3)
    bandiera(948, 104, 380, -430, 21, 118)
    def terra(F): n = F.rumore(12, ott=5, sx=2, sy=.7)[..., None]; return lin('#5a5138') * (1 + n * .9) * .42, F.Y > 326 + F.rumore(40, ott=3) * 5
    quadro_(-560, terra, 'terra', y0=290, y1=470)
    albero(478, 372, -560, 168, 5, piega=.12); albero(1150, 376, -600, 150, 9, piega=-.1); albero(30, 370, -560, 170, 13)
def tetto():
    """travi, travetti a vista e la gronda di coppi con le teste incise"""
    for x in (-158, 214): trave((x, -230, -140), (x, 126, -140), 13, 13, TRAVE_Y, 'palo'); fregio(f'M{x-13} -120 L{x+13} -120 L{x+13} -84 Q{x+16} -102 {x+48} -106 L{x+58} -124 L{x-58} -124 L{x-48} -106 Q{x-16} -102 {x-13} -84 Z', [spirale(x + v * 32, -115, 5, 1.4, 0, v) for v in (1, -1)], TRAVE, None, z=-126, alt=8, bis=4, w=2, retro=False, passo=.5 * K); colonna([(108, 19, 19), (112, 21, 21), (124, 22, 22)], PIETRA2, x, -140, 9, .7, seme=f'plinto{x}')
    trave((-430, -136, -138), (430, -136, -138), 14, 13, seme='arch'); trave((-430, -164, -124), (430, -164, -124), 9, 12, TRAVE_Y, seme='arch2')
    for k, x in enumerate(np.arange(-390, 400, 62)): trave((x, -150, -232), (x * .93, -176, 60), 6.5, 6.5, TRAVE_Y, f'tv{k}')
    for x, w in ((-28, 92), (322, 74), (-330, 60)): intaglio(x + (0 if x < 0 or x > 300 else 0), -136, w, 9.5, -123.4)
    for x in (-158, 214):
        intaglio(x, -28, 8.6, 40, -126.4, 1); [colonna([(y, 14.6, 14.6), (y + 5, 14.6, 14.6)], FERRACCIO, x, -140, 9, .5, seme=f'cer{x}{y}', sopra_=False, rilievo=lambda F: F.borchie([(q, F.y.mean()) for q in (-8, 0, 8)], 1.5, mat=FERRO)) for y in (-76, 18)]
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
    for x0, x1, k in ((-430, -168, 0), (-144, 203, 1), (226, 430, 2)): F = Foglio(x0, 62, x1, PAV + 2, .8 * K, f'mur{k}'); t = mura(F, 16, (22, 50), 4, 1., 11 + k); F.strato(1, PIETRA3); F.strato(gr(.45, 1, t) * .5, tinta('#2a231e', .9)); F.strato(gr(.3, .9, F.rumore(14, ott=3)) * .45, tinta('#46501e', .95)); F.fine(lambda x, y, h: (x, -y, -168 + h)); G = Foglio(x0, -206, x1, -158, 1. * K, f'cap{k}'); G.h = G.rumore(12, ott=4) * 2.4; G.strato(1, PIETRA2); G.strato(gr(.1, .7, G.rumore(14, ott=3)) * .5, tinta('#4a5622', .95)); G.fine(lambda x, y, h: (x, -61 + h, y))
    for x in np.arange(-130, 200, 41): trave((x, 18 + r.uniform(-4, 4), -186), (x + r.uniform(-2, 2), 70, -186), 3.6, 3.6, TRAVE_Y, f'st{x}')
    for y in (30, 48): trave((-150, y + 2, -181), (206, y - 1, -181), 2.8, 2.4, seme=f'sb{y}')
    # --- focolare di sassi, con il camino dietro
    fx = -246; squadrate([(-260, 42, 30), (-128, 44, 32), (-122, 50, 37), (-112, 50, 37), (-106, 46, 33), (-60, 54, 36), (0, 78, 42), (70, 84, 44)], fx - 10, -118, 9, 'camino', 17, (24, 48), lambda F: gr(82, 26, np.abs(F.X) + F.rumore(22, ott=3) * 22) * (.8 + .2 * gr(-215, -60, F.Y))); squadrate([(56, 94, 62), (64, 97, 66), (70, 93, 63), (112, 93, 63), (116, 98, 68), (PAV + 4, 98, 68)], fx, -40, 9, 'focolare', 19, (26, 52), lambda F: gr(86, 60, F.Y) * .5)
    colonna([(48, 84, 54), (57, 88, 58)], FERRACCIO, fx, -40, 8, .6, seme='telaio', rilievo=lambda F: F.borchie([(a, 52.5) for a in np.arange(-260, 261, 26.)], 3, mat=FERRO))
    G = Foglio(-80, -50, 80, 50, 1.2 * K, 'letto'); G.h = 14 * np.sqrt(np.clip(1 - (G.X / 84) ** 2 - (G.Y / 56) ** 2, 0, 1)) + G.rumore(7, ott=3) * 4; G.strato(1, rovente(sasso('#5a4038', '#241612', '#0a0504'), '#ff4408', 5., lambda s: gr(-.1, .7, s.rumore(9, ott=3) + .2))); G.fine(lambda x, y, h: (fx + x, -48 + h, -40 + y))
    for k in range(78 if not PROVA else 40):
        a, q = r.uniform(0, 7), r.uniform(0, 1) ** .6; x, z = math.cos(a) * q * 72, math.sin(a) * q * 44; _roccia(r.uniform(6, 11), matrice((r.uniform(0, 90), r.uniform(0, 360), 0), (fx + x, -44 + 17 * (1 - q * q) + r.uniform(0, 3), -40 + z)), sasso('#7a6a60', '#2a1f1b', '#0c0706'), r.uniform(.14, .3), int(r.integers(1, 999)), (1, .8, 1), '#ff4a0c', 3.4 * r.uniform(.5, 1.6) * (1.2 - q * .6))
    fiamme(fx, 34, -40)
    # --- ceppo intero e incudine
    cx, cz = 0, 60; CEP = legno('#8e6a48', '#523622', '#1e110a', .75)
    def tronco(F): F.h = F.rumore(6, ott=4, sx=1, sy=5) * 1.5 + F.rumore(44, ott=2) * 1.5 - gr(.62, .8, F.rumore(14, ott=2, sx=1, sy=5)) * 3; F.strato(gr(106, 124, F.Y) * .45, tinta('#140c07', .9))
    def anelli(x, y): return np.hypot(x / 62, y / 51)
    colonna([(91, 59, 48), (92.5, 61.5, 50.5), (106, 62, 51), (PAV + 1, 66, 55)], CEP, cx, cz, 2, .4, seme='ceppo', rilievo=tronco, sopra_=False); G = Foglio(-66, -54, 66, 54, .4 * K, 'taglio'); d = anelli(G.X, G.Y) + G.rumore(30, ott=3) * .03; G.sagoma((anelli(G.X, G.Y) < .965).astype(np.float32)); G.h = np.sin(d * 95) * .22 - G.linee([np.array([(0, 0), (30, 34), (44, 46)]), np.array([(0, 0), (-50, 24)]), np.array([(0, 0), (-20, 52)])], 1.1) * 1.4; G.strato(1, tinta('#a87c50', .7, var=.35)); G.strato(gr(.2, -.8, np.sin(d * 95)) * .5, tinta('#4a2c18', .8)); G.fine(lambda x, y, h: (cx + x, -91 + h, cz + y))
    for y in (95, 112): colonna([(y, 61.8 + (y > 100) * 1.6, 50.8 + (y > 100) * 1.6), (y + 5, 62.4 + (y > 100) * 2, 51.4 + (y > 100) * 2)], metallo('#8c8c8e', '#2c2c2e', '#0f0f10', .55, 1., .7, met=.5), cx, cz, 2, .4, seme=f'cer{y}', rilievo=lambda F: (F.__setattr__('h', np.sqrt(np.clip(np.minimum(F.Y - F.y0, F.y1 - F.Y) / 1.2, 0, 1)) * 1.8), F.borchie([(a, F.y.mean()) for a in (-150, -75, -28, 28, 75, 150)], 2.4, mat=metallo('#8a8076', '#39322c', '#14100d', .6, .5, .8, met=.4))), sopra_=False)
    inc = metallo('#efe6da', '#5a544e', '#201c19', .34, 1.6, 1.1); colonna([(72, 34, 22), (76, 42, 28), (84, 50, 34), (93, 52, 36)], inc, cx, cz, 5, .4, seme='base'); colonna([(52, 46, 24), (60, 28, 19), (68, 26, 18), (76, 36, 24)], inc, cx, cz, 5, .4, seme='vita'); colonna([(30, 66, 25), (31.2, 67, 26), (46, 66, 25.5), (54, 52, 23)], inc, cx + 8, cz, 9, .35, seme='tavola', rilievo=lambda F: F.__setattr__('h', F.rumore(9, ott=3) * .5))
    tubo(liscia([(-54, 43, cz), (-76, 42, cz), (-100, 38, cz), (-122, 32, cz)], passi=14), (15, 13.5, 9, 1.4), inc, passo=.4 * K, ell=1.2); T = Foglio(-56, -24, 72, 24, .35 * K, 'specchio'); T.sagoma(gr(24.4, 24, np.abs(T.Y))); T.h = T.rumore(10, ott=3) * .25 - _graffi_(T) * .3; T.strato(1, metallo('#fff6ea', '#a49c92', '#4e4842', .2, 3., .6)); T.fine(lambda x, y, h: (x, -29.6 + h, cz + y))
    # --- rastrelliera: martello, tenaglie e una lama ricurva da finire, senza guardia
    trave((226, -86, -112), (430, -86, -112), 5, 5, seme='ras')
    def chiodo(x): tubo([(x, -86, -106), (x, -84, -92), (x, -88, -88)], 1.7, FERRACCIO, passo=.5)
    M = [matrice((0, 0, 3), (246, 76, -92))]; chiodo(246); tubo([(0, -4, 0), (0, 74, 0)], (3.4, 3, 4), TRAVE_Y, M, ell=.8); colonna([(68, 13, 10), (70, 14, 11), (90, 14, 11), (92, 13, 10)], inc, 0, 0, 7, .4, trasf=M, seme='mz'); fregio('M-13 71 L-27 75 L-29 80 L-27 86 L-13 89 Z', None, inc, M, alt=8, bis=5); fregio('M13 71 L24 72 L25 80 L24 88 L13 89 Z', None, inc, M, alt=9, bis=3); chiodo(284)
    for v in (1, -1): tubo(liscia([(284 + v * 7, -80, -90), (284 + v * 5, -40, -90), (284 - v * 1, -12, -90 + v * 2), (284 - v * 11, 10, -90), (284 - v * 3, 30, -90)], passi=14), (2.4, 2.8, 4, 3.4, 2), FERRACCIO, passo=.5 * K)
    cabochon(284, -10, 4.4, '#8a8078', None, z=-86, forza=0, ell=1); chiodo(330); M = [matrice((0, 0, -4), (330, 76, -90))]; lama_ = metallo('#e8ded0', '#7a746c', '#322d2a', .5, 1.8, 1.)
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
    for x, z, a in ((112, 96, 12), (136, 86, -8), (124, 91, 4)): fregio('M-22 -7 L22 -7 L26 7 L-26 7 Z', None, metallo('#b4b2b0', '#4c4a4a', '#1a1919', .5, 1., .7, met=.6), [matrice((-62, a, 0), (x, -PAV + 8 + (x == 124) * 13, z))], alt=10, bis=5)
    c = [(92, 22), (96, 30), (114, 27), (PAV + 1, 25)]; tornio_f(c, SABBIA, None, x=-122, z=78, rilievo=lambda F: F.__setattr__('h', (np.sin(F.X * .55) * np.sin(F.Y * .8 + (np.floor(F.X * .55 / math.pi) % 2) * math.pi) * .5 + .5) * 3.4), seme='cesto')
    for k in range(16): _roccia(r.uniform(5, 8), matrice((r.uniform(0, 90), r.uniform(0, 90), 0), (-122 + r.normal(0, 10), -90 + r.uniform(-2, 6), 78 + r.normal(0, 9))), sasso('#6a605a', '#1e1a18', '#080606'), None, int(r.integers(1, 999)))
def _graffi_(F):
    from base import _graffi
    return _graffi(F, 2, 16)
def monta():
    from base import _ogg
    s = bpy.context.scene; mondo(.16)
    def punto(p, c, e, r_): l = bpy.data.lights.new('p', 'POINT'); l.energy = e; l.color = lin(c); l.shadow_soft_size = r_; o = bpy.data.objects.new('p', l); o.location = p; s.collection.objects.link(o)
    punto((-2.46, .0, .25), '#ff8a3c', 85, .4); punto((-2.3, -.3, .8), '#ff6a1c', 150, .3)
    luce((-1.2, 1.3, 3.4), (0, -.4, .3), '#ffd2a0', 170, 1.4); luce((2.2, 1.3, -2.6), (.3, -.7, .4), '#ffd8a4', 300, 1.6); luce((.6, 1.5, -5.), (.6, .2, -6.), '#ffd8a0', 210, 3.); luce((3.4, 1.2, 2.6), (2.2, -.4, -.6), '#ffc890', 120, 1.4); luce((-1.5, 1.2, -2.6), (-.2, -.8, 0), '#a4c4f0', 120, 1.2)
    c = bpy.data.cameras.new('c'); c.lens = 50; c.sensor_width = 36; o = bpy.data.objects.new('c', c); o.location = (0, .95, 9.6); o.rotation_euler = (-math.atan2(1.07, 9.6), 0, 0); s.collection.objects.link(o); s.camera = o; c.dof.use_dof = True; c.dof.focus_distance = 9.05; c.dof.aperture_fstop = .8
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
