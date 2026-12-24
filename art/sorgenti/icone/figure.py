"""Pezzi scolpiti e cuciti che tornano in più icone: il muso di belva, lamelle, squame, pieghe, pelliccia."""
from materie import *
from armi import fregio, rombo, cabochon, nappa, ghiera, tornito, presa, penna, _sp

STILE = 'belva'   # lupo (fascia 10), ariete (20), belva (32 e 52): lo sceglie fai.py
VOLTI = {
    'lupo': [(0, -.66), (.12, -.74), (.26, -.6), (.4, -.78), (.62, -1.2), (.74, -.6), (.8, -.2), (1.0, .02), (.78, .12), (.86, .36), (.62, .36), (.5, .66), (.3, .84), (0, 1.12)],
    'ariete': [(0, -.86), (.2, -.94), (.46, -.74), (.62, -.4), (.66, -.06), (.52, .16), (.46, .5), (.36, .84), (.2, 1.02), (0, 1.1)]}
def muso(cx, cy, r, mat, M, z=0, occhi='#ff7a20', forza=.8, corna=True, fauci=True, alt=.55, seme='muso'):
    """maschera di belva a fauci aperte, scolpita come rilievo: arcate, muso, guance, zanne, criniera a fiamme. Disegno nostro."""
    P = [(0, -.92), (.1, -.7), (.3, -1.02) if corna else (.24, -.8), (.42, -.66), (.82, -.86), (.72, -.44), (1.04, -.36), (.8, -.08), (1.02, .16), (.74, .3), (.86, .64), (.54, .62), (.44, .95), (.2, .86), (0, 1.08)]
    st = STILE; P = VOLTI.get(st, P); lu, ar = st == 'lupo', st == 'ariete'; larga_ = 1. if st == 'belva' else .82 if lu else .7
    P = np.array(P + [(-x, y) for x, y in P[-2:0:-1]]); p = max(.16, r / 130); F = Foglio(cx - r * 1.1, cy - r * 1.1, cx + r * 1.1, cy + r * 1.15, p, seme); F.sagoma([P * r + [cx, cy]]); U, V = (F.X - cx) / r, (F.Y - cy) / r; A = np.abs(U) / larga_; dist = F.ds / r
    def b(x, y, rx, ry, rot, a): c, s = math.cos(rot * g), math.sin(rot * g); p1, p2 = (A - x) * c + (V - y) * s, -(A - x) * s + (V - y) * c; q = (p1 / rx) ** 2 + (p2 / ry) ** 2; return a * np.sqrt(np.clip(1 - q, 0, 1))
    def mx(h, k, m=.05): d = np.clip(.5 + (h - k) / (2 * m), 0, 1); return k * (1 - d) + h * d + m * d * (1 - d)
    h = np.sqrt(np.clip(dist / .3, 0, 1)) * .32; an = np.arctan2(V, A); h = h + .07 * np.sin(an * 17 + np.hypot(U, V) * 5) * gr(.45, .75, np.hypot(U, V))   # criniera
    h = mx(h, b(0, -.05, .72, .82, 0, .55)); h = mx(h, b(.52, .2, .26, .34, 18, .68)); h = mx(h, b(.36, -.3, .42, .14, -27, .98), .03); h = mx(h, b(0, -.5, .16, .42, 0, .8)); h = mx(h, b(0, .12, .3, .26, 0, .98)); h = mx(h, b(.17, .22, .19, .15, 10, 1.02), .03); h = mx(h, b(0, -.02, .15, .12, 0, 1.16), .03)
    so = b(.33, -.1, .22, .1, -20, 1.); h = h * (1 - gr(0, .7, so) * .55); oc = b(.32, -.09, .13, .062, -20, 1.); h = np.maximum(h, (oc > 0) * (.34 + oc * .16)); h -= b(.075, .02, .045, .035, 20, .3)
    bocca = np.zeros_like(h)
    if fauci:
        bo = b(0, .52, .46, .2, 0, 1.); bocca = gr(.02, .35, bo); h = h * (1 - bocca) + .12 * bocca; h = mx(h, b(0, .82, .36, .13, 0, .74), .03); denti = np.zeros_like(h)
        for x, w, y0, y1 in ((.27, .075, .36, .7), (.13, .05, .34, .5), (.04, .04, .34, .46), (.2, .065, .8, .52), (.07, .05, .78, .64)):
            t = np.clip((V - y0) / (y1 - y0), 0, 1); lw = w * (1 - t) ** .75; d = np.clip(1 - ((A - x + .03 * t * (x > .1)) / (lw + 1e-4)) ** 2, 0, 1) * ((V - y0) / (y1 - y0) > 0) * (t < 1); h = np.maximum(h, (d > 0) * (.42 + .34 * np.sqrt(d) * (1 - .4 * t))); denti = np.maximum(denti, gr(0, .3, d))
    if lu: h = mx(h * .96, b(0, .2, .2, .5, 0, 1.12) * (1 - bocca), .04); ore = b(.7, -.72, .13, .36, 8, 1.); h = h * (1 - gr(0, .6, ore)) + gr(0, .6, ore) * .22
    if ar: h = mx(h, b(0, -.2, .26, .8, 0, .92) * (1 - bocca), .05); h -= b(.14, .14, .05, .12, 14, .3)
    F.h = h * r * alt
    if ar and not callable(M):   # corna che si arrotolano ai lati
        for v in (1, -1): tubo(liscia([(cx + v * x * r, cy + y * r, z + q * r) for x, y, q in ((.3, -.66, .3), (.72, -1.04, .32), (1.2, -.74, .3), (1.32, -.12, .3), (1.04, .3, .34), (.74, .12, .42), (.82, -.18, .5))], passi=10), (r * .2, r * .22, r * .17, r * .1, r * .03), mat, M, rilievo=lambda F, t: F.__setattr__('h', F.h + np.abs(np.sin(F.Y / r * 11)) ** .6 * r * .035), seme=f'corno{v}', passo=max(.25, r / 90))
    for q in ([(.1, -.02), (.24, .04), (.38, .2)], [(.14, .06), (.28, .12), (.42, .3)], [(.05, -.62), (.2, -.46), (.42, -.44)], [(.04, -.76), (.22, -.62), (.4, -.58)], [(.56, -.2), (.7, -.02), (.66, .2)], [(.5, .42), (.62, .3), (.7, .1)]): F.solco([liscia(np.array(q) * [v, 1] * r + [cx, cy]) for v in (1, -1)], r * .035, r * .05)
    F.strato(1, mat)
    if fauci: F.strato(bocca * (1 - denti), tinta('#1a0806', .7)); F.strato(denti * .8, OSSO)
    if occhi: F.strato(gr(.1, .5, oc), gemma(occhi, forza))
    F.fine(M if callable(M) else (lambda x, y, k: (x, -y, k + z)), trasf=None if callable(M) else M); return F

def pieghe(F, u, seme=1, n=9, amp=3., cresce=None, storte=.13):
    """pieghe di stoffa: creste morbide lungo le linee u costanti"""
    r = np.random.default_rng(seme); k = np.arange(-n * 2, n * 2 + 1); uu = u + (F.rumore(44, ott=2) * .7 + F.rumore(17, ott=2) * .3) * storte; f = lambda m, a: np.interp(uu * m, k, nd.gaussian_filter1d(r.uniform(-1, 1, len(k)), .35) * a)
    from scipy.interpolate import CubicSpline
    a, b = CubicSpline(k, r.uniform(-1, 1, len(k))), CubicSpline(k, r.uniform(-1, 1, len(k))); q = np.clip(uu * n / 2, -n * 2, n * 2); z = np.cos(np.clip(a(q), -1.2, 1.2) * 1.5) * .5 + .5; w = np.clip(b(np.clip(uu * n, -n * 2, n * 2)), -1, 1) * .28; h = (z + w - .5) * amp * 1.45; F.h += h * (cresce if cresce is not None else 1); return h
def lamelle(F, m, l, a, mat, filo=None, alt=2.2, sfasa=.5, xc=0, larghezza=None, punta=0.):
    """file di piastrine sovrapposte legate con cordoncino"""
    X = (F.X - xc) / (larghezza if larghezza is not None else 1); cv0 = F.Y / a - np.abs(X) * 0; r = np.floor(cv0); cv = cv0 - r; cu = (X / l + sfasa * (r % 2)) % 1; q = np.abs(cu - .5) * 2
    bordo = np.clip((1 - q) / .16, 0, 1) ** .5; giu = np.clip((1 - cv - punta * q**2) / .12, 0, 1) ** .5; h = (.25 + .75 * cv) * bordo * giu; F.h += m * h * alt; idl = (np.floor(X / l + sfasa * (r % 2)) * 7.3 + r * 3.1); ton = (np.sin(idl * 12.9898) * 43758.5453) % 1; F.strato(m, mat); F.strato(m * (1 - bordo * giu) * .9, tinta('#0c0806', .8)); F.strato(m * gr(.55, 1, ton) * .35, tinta('#0c0806', .6))
    if filo:
        f = np.zeros_like(cu)
        for c in (.36, .64): f = np.maximum(f, gr(.11, .07, np.abs(cu - c)) * gr(.16, .22, cv) * gr(.58, .52, cv))
        F.h += m * f * .8; F.strato(m * f, filo)
    return F
def pelo(P, d, lungo, mat, M, spes=.9, seme=1, cad=.5, passo=.4):
    """ciuffi di pelliccia: lame sottili piegate. P = basi (n,3) con y in giù, d = direzioni (n,3)"""
    r = np.random.default_rng(seme); a, b, c = [lin(x) for x in mat]; n = len(P); L = lungo * r.uniform(.55, 1.15, n); d = unita(d + r.normal(0, .22, d.shape)); t = np.linspace(0, 1, 6); V, Q, C = [], [], []
    lato = unita(np.cross(d, np.array([0, 0, 1.]) + r.normal(0, .3, (n, 3)))); su = unita(np.cross(lato, d)); base = np.zeros((n, 6, 4, 3)); col = np.zeros((n, 6, 4, 3)); tono = r.uniform(0, 1, n)
    for i, q in enumerate(t):
        c0 = P + d * (L * q)[:, None] + np.array([0, 1., 0]) * (cad * L * q * q)[:, None]; w = spes * (1 - q) ** .7 * (1 + .3 * tono)
        for j, (x, y) in enumerate(((-1, 0), (0, .8), (1, 0), (0, -.8))): base[:, i, j] = c0 + lato * (x * w)[:, None] + su * (y * w)[:, None]; k = np.clip(q * .9 + tono * .35 - .1, 0, 1)[:, None]; col[:, i, j] = np.where(k < .5, c + (b - c) * k * 2, b + (a - b) * (k * 2 - 1))
    ix = np.arange(n * 24).reshape(n, 6, 4); F4 = [np.stack([ix[:, i, j], ix[:, i, (j + 1) % 4], ix[:, i + 1, (j + 1) % 4], ix[:, i + 1, j]], -1).reshape(-1, 4) for i in range(5) for j in range(4)]; B = base.reshape(-1, 3) * [1, -1, 1]
    aggiungi(B, np.concatenate(F4), col.reshape(-1, 3), np.array([0, .62, .3]), np.zeros((len(B), 3)), M)
PELO_BRUNO, PELO_BIANCO, PELO_GRIGIO = ('#c49a6c', '#5e4028', '#1c110a'), ('#ffffff', '#c4ccd6', '#5a6270'), ('#c8beb0', '#6e655c', '#24201d')
