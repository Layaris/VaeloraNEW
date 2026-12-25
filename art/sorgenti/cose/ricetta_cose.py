"""Le cose da toccare (missioni, bancarella dei giocatori): pezzi piccoli con i loro colori già cotti in un quadro solo.
Si costruiscono con il kit del Borgo, così legno, pietra e corde sono gli stessi; poi colore, rilievo e ombre di contatto finiscono in un quadro per cosa.
Uso: python ricetta_cose.py <cartella dei png del mondo (da texture_mondo.py)> <cartella di lavoro> [nomi...]     poi: node finisci_cose.mjs <cartella di lavoro> [nomi...]"""
import os, sys
import numpy as np
Q = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [Q + '/../comune', Q + '/../edifici']
argomenti = sys.argv[1:]; sys.argv = sys.argv[:1]
import kit
from kit import Maglia, A3, unit
import ricetta_borgo as borgo

FATTE = ['tela', 'cuoio', 'ferro', 'ambra', 'carta', 'paglia', 'brace', 'fango', 'vetro']      # materie fatte di soli numeri, oltre agli strati del mondo
for n in FATTE: kit.S[n] = len(kit.S)
kit.S['piuma'] = len(kit.S)      # piume a scaglie: un quadro come quelli del mondo, disegnato qui sotto
MATERIE = list(kit.S)
def disegna_piume(cart):
    from PIL import Image
    N = 512; v, u = np.mgrid[0:N, 0:N] / N; c = np.zeros((N, N)); h = np.zeros((N, N)); R, K = 16, 12
    for j in range(R + 2, -3, -1):                                                      # file di piume, ognuna copre la radice di quella sotto
        q = u * K + .5 * (j % 2); i = np.floor(q); x = q - i - .5; y = (v * R - j) / 2.4; w = .54 * np.sqrt(np.clip(1 - np.clip(y * 2 - 1, 0, 1) ** 2.4, 0, 1)); m = (y > 0) & (y < 1) & (np.abs(x) < w); t = np.random.default_rng(5).random(997)[((i % K) * 37 + (j % R) * 101).astype(int) % 997]
        b = .5 + .5 * np.sin((y * 9 + np.abs(x) * 7) * 6.28 + t * 6); c = np.where(m, (.55 + .30 * t) * (.72 + .28 * b) * (.55 + .75 * y) + .35 * np.exp(-(x / .035) ** 2) * (y < .9) * .5, c); h = np.where(m, 1 - (x * 1.7) ** 2 + .8 * y, h)
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 2.2; dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * 2.2; n = np.stack([-dx, -dy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); s8 = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype('u1')
    Image.fromarray(s8(np.repeat(np.clip(c, .1, 1)[..., None], 3, 2))).save(f'{cart}/piuma_bc.png'); Image.fromarray(s8(np.dstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, .52 - .16 * c, 0 * c + 1])), 'RGBA').save(f'{cart}/piuma_n.png')
def hexa(s): return np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)]) ** 2.2

class Cosa(Maglia):
    """Maglia del kit con, in più, una tinta per vertice, il materiale in cui finisce e il pezzo che si muove da solo."""
    def __init__(s, seme=1): super().__init__(seme); s.C, s.M, s.N = [], [], []; s.col = np.ones(3); s.mat = 'cosa'; s.nodo = ''; s.unica = False
    def grezzo(s, P, uv, facce, strato, tinta=None, vento=0.):
        super().grezzo(P, uv, facce, strato, tinta, vento); n = len(s.P[-1]); s.C.append(np.broadcast_to(s.col, (n, 3)).copy()); s.M += [(s.mat, s.nodo)] * len(s.F[-1])
    def tingi(s, c=None): s.col = np.ones(3) if c is None else hexa(c) if isinstance(c, str) else np.asarray(c, float); return s
def corda(m, via, r=.012, tinta='#9a7a4c', lati=6):
    a = np.linspace(0, 2 * np.pi, lati + 1)[:-1]; d = np.abs(np.diff(np.asarray(via, float), axis=0)).sum(0); m.tingi(tinta); m.spazza(via, np.stack([r * np.cos(a), r * np.sin(a)], -1), 'tela', su=(0, 0, 1) if d[1] > 4 * (d[0] + d[2]) else (0, 1, 0)); m.tingi()
def anello(c, r, asse=(0, 1, 0), n=17, giro=1., da=0., scala=(1, 1), scende=0.):
    asse = unit(A3(*asse)); u = unit(np.cross(asse, A3(0, 0, 1) if abs(asse[2]) < .9 else A3(1, 0, 0))); v = np.cross(asse, u); t = da + np.linspace(0, 2 * np.pi * giro, n); return A3(*c) + np.outer(np.cos(t) * r * scala[0], u) + np.outer(np.sin(t) * r * scala[1], v) + np.outer(np.linspace(0, scende, n), asse)
def palla(m, c, r, strato, sc=(1, 1, 1), n=(9, 14), onda=0., seme=0, uvs=1., tinta=None):
    """Sfera un poco irregolare."""
    f = np.random.default_rng(seme).uniform(0, 6, 4); b, a = np.meshgrid(np.linspace(-np.pi / 2, np.pi / 2, n[0]), np.linspace(0, 2 * np.pi, n[1] + 1), indexing='ij')
    R = r * (1 + onda * (np.sin(2 * a + f[0]) * np.cos(b) + .7 * np.sin(3 * a + f[1] + b * 2) * np.cos(b) + .6 * np.sin(4 * b + f[2]))); m.rete(np.stack([c[0] + sc[0] * R * np.cos(b) * np.sin(a), c[1] + sc[1] * R * np.sin(b), c[2] + sc[2] * R * np.cos(b) * np.cos(a)], -1), np.stack([a * r * uvs, -b * r * uvs], -1), strato, tinta)
def ciuffo(m, c, verso, l, quanti, seme, tinta='#c9a558', apre=.45, w=.006):
    """Paglia che esce: fili piatti in tutte le direzioni attorno a un verso."""
    q = np.random.default_rng(seme); m.tingi(tinta)
    for _ in range(quanti):
        d = unit(A3(*verso) + q.normal(0, apre, 3)); p = A3(*c) + q.normal(0, .022, 3); L = l * q.uniform(.6, 1.15); x = unit(np.cross(d, q.normal(0, 1, 3))); e = p + d * L + A3(0, -.18 * L, 0); k = p + d * L * .5
        for s_ in (1, -1): m.rete(np.stack([np.stack([p - x * w, p + x * w]), np.stack([k - x * w, k + x * w]), np.stack([e - x * w * .3, e + x * w * .3])]), np.zeros((3, 2, 2)), 'paglia', q.uniform(.35, .65), gira=s_ < 0)
    m.tingi()
def lembo(m, P, spess=.004, strato='tela', **k):
    """Stoffa o carta sottile: due facce; con m.unica una sola, per i materiali che si vedono da tutte e due le parti (niente rovescio che spunta)."""
    P = np.asarray(P, float); dc = np.gradient(P, axis=1); dr = np.gradient(P, axis=0); n = np.cross(dc, dr); n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12; uv = P[..., [0, 1]]; m.rete(P, uv, strato, **k); m.unica or m.rete(P - n * spess, uv, strato, gira=True, **k)

# ------------------------------------------------------------------ le cose
def bancarella_stoffe():
    """Il banco dei giocatori: chi vende sta dietro (z negativa), la gente davanti. Tutta la stoffa colorata è nel materiale 'stoffe', quasi bianca: il colore lo mette il gioco."""
    m = Cosa(3); m.unica = True; X, ZF, ZD = 1.22, .52, -1.42; HF, HD = 2.22, 2.62; BIANCO = '#f2ece0'; CREMA = '#d9c8a4'
    for x in (-X, X):
        m.trave((x, 0, ZF), (x, HF, ZF), .085, .085, tinta=.5, smusso=.25); m.trave((x, 0, ZD), (x, HD, ZD), .085, .085, tinta=.46, smusso=.25); m.trave((x, HF - .03, ZF + .20), (x, HD - .03, ZD - .10), .055, .07, tinta=.48); m.trave((x, .30, ZF - .04), (x, .30, ZD + .04), .05, .07, tinta=.45); m.trave((x, 1.55, ZD + .03), (x, HD - .30, ZD + .42), .045, .05, tinta=.46)
        for z in (ZF, ZD): m.trave((x - .11, .03, z), (x + .11, .03, z), .15, .07, tinta=.42); corda(m, np.vstack([anello((x, (HF if z > 0 else HD) - .06 + .018 * k, z), .066, n=9) for k in range(3)]), .010)
    m.trave((-X - .12, HF, ZF), (X + .12, HF, ZF), .06, .07, tinta=.5); m.trave((-X - .12, HD, ZD), (X + .12, HD, ZD), .06, .07, tinta=.48)
    # tetto di stoffa: teli cuciti, uno colorato e uno chiaro, con la pancia tra i travetti
    nT = 8; za, zb = ZF + .38, ZD - .16; quota = lambda x, t: HF - .020 + (HD - HF + .10) * t + .055 - .085 * np.sin(np.pi * t) * (1 - (x / (X + .12)) ** 2) + .012 * np.sin(x * 9 + t * 5)
    for i in range(nT):
        x0, x1 = -X - .14 + (2 * X + .28) * i / nT, -X - .14 + (2 * X + .28) * (i + 1) / nT; xx, tt = np.meshgrid(np.linspace(x0, x1, 5), np.linspace(0, 1, 10)); g = np.stack([xx, quota(xx, tt) + .010 * np.sin((xx - x0) / (x1 - x0) * np.pi), za + (zb - za) * tt], -1)
        m.mat = 'stoffe' if i % 2 == 0 else 'cosa'; m.tingi(BIANCO if i % 2 == 0 else CREMA); lembo(m, g, .010, tinta=.5)
        for z, t0, vz in ((za, 0., 1), (zb, 1., -1)):                                 # smerli: ogni telo finisce in una linguetta tonda
            u = np.linspace(0, 1, 9); giu = (.10 + .15 * np.sqrt(np.clip(1 - (2 * u - 1) ** 2, 0, 1))) * (1 if vz > 0 else .75); r = np.linspace(0, 1, 4)[:, None]; x = x0 + (x1 - x0) * u; P = np.stack([np.broadcast_to(x, (4, 9)), quota(x, t0) - giu * r, z + vz * (.02 * np.sin(r * 2.4) + .014 * np.sin(u * 6.3 + i) * r)], -1); lembo(m, P if vz < 0 else P[::-1], .006, tinta=.5)
            m.mat, tieni = 'cosa', m.mat; m.tingi('#b98a3c'); corda(m, P[-1] + A3(0, 0, vz * .004), .007, '#c0923f', 5); m.mat = tieni; m.tingi(BIANCO if i % 2 == 0 else CREMA)
    for sx in (-1, 1):                                                                # fianchi corti del tetto
        t = np.linspace(0, 1, 13); x = np.full(13, sx * (X + .14)); giu = .12 + .07 * np.abs(np.sin(t * np.pi * 4)); r = np.linspace(0, 1, 3)[:, None]; P = np.stack([np.broadcast_to(x, (3, 13)) + sx * .015 * r, quota(x, t) - giu * r, np.broadcast_to(za + (zb - za) * t, (3, 13))], -1); m.mat = 'stoffe'; m.tingi(BIANCO); lembo(m, P if sx > 0 else P[:, ::-1], .006, tinta=.45)
    m.mat = 'cosa'; m.tingi()
    # banco: piano di assi, montanti, ripiano basso dietro
    H = .93; m.riquadro((-X, H, ZF - .02), (X, H, ZF - .02), (X, H, -.36), (-X, H, -.36), strato='assi', uv=(0, 0, .42, 1.2), seg=(1, 4), tinta=.55); m.riquadro((-X, H - .045, -.36), (X, H - .045, -.36), (X, H - .045, ZF - .02), (-X, H - .045, ZF - .02), strato='assi', tinta=.3)
    for z in (ZF - .01, -.36): m.trave((-X - .03, H - .02, z), (X + .03, H - .02, z), .045, .07, tinta=.5)
    for x in (-X + .06, X - .06): m.trave((x, 0, -.33), (x, H - .04, -.33), .07, .07, tinta=.45)
    m.riquadro((-X, .28, .42), (X, .28, .42), (X, .28, -.33), (-X, .28, -.33), strato='assi', uv=(0, 0, .4, 1.2), tinta=.42)
    # drappo davanti al banco: colorato, a pieghe, con la fascia chiara e il bordo d'oro
    u = np.linspace(-1, 1, 41); v = np.linspace(0, 1, 9)[:, None]; piega = .020 * np.sin(u * 21) + .012 * np.sin(u * 47 + 1); orlo = .74 + .018 * np.sin(u * 21 + .6)
    P = np.stack([np.broadcast_to(u * (X - .01), (9, 41)), H + .012 - orlo * v, ZF + .035 + piega * (.25 + v) + .03 * v], -1); m.mat = 'stoffe'; m.tingi(BIANCO); lembo(m, P[::-1], .008, tinta=.5)
    P2 = np.stack([u * (X + .0), H + .014 + 0 * u, ZF - .13 + .010 * np.sin(u * 13)], -1); lembo(m, np.stack([P[0] + A3(0, .004, 0), P2]), .006, tinta=.55); m.mat = 'cosa'
    for q, r in ((-1, .010), (5, .006)): corda(m, P[q] + A3(0, 0, .010), r, '#c0923f', 5)
    m.tingi(CREMA); lembo(m, np.stack([P[7] + A3(0, 0, .016), P[6] + A3(0, 0, .016)]), .002, tinta=.5); m.tingi()
    # sopra il banco: rotoli, cassetta, bilancina, giara, borsa
    def rotolo(x, y, z, r, l, giro, col, mat='cosa'):
        m.spingi(x, y, z, giro); a = np.linspace(0, 2 * np.pi, 13); us = np.array([-.5, -.46, -.2, .2, .46, .5]); R = lambda q: r * (1 + .04 * np.sin(a * 3 + q * 6)) * (.86 if abs(q) > .49 else 1); m.mat = mat; m.tingi(col); m.rete(np.stack([np.stack([np.full(13, q * l), r + R(q) * np.sin(a), R(q) * np.cos(a)], -1) for q in us]), np.zeros((6, 13, 2)), 'tela', .5, gira=True)
        for s_ in (-1, 1):
            t = np.linspace(0, 2 * np.pi * 2.6, 30); rr = r * .84 * (1 - t / t[-1] * .85); via = np.stack([np.full(30, s_ * l * .5), r + rr * np.sin(t), rr * np.cos(t)], -1); m.grezzo(np.vstack([[s_ * l * .495, r, 0], np.stack([np.full(12, s_ * l * .495), r + r * .86 * np.sin(a[:-1]), r * .86 * np.cos(a[:-1])], -1)]), np.zeros((13, 2)), [[0, 1 + i, 1 + (i + 1) % 12] if s_ > 0 else [0, 1 + (i + 1) % 12, 1 + i] for i in range(12)], 'tela', .32); m.spazza(via, [(.006, 0), (0, .006), (-.006, 0), (0, -.006)], 'tela', tinta=.6)
        m.mat = 'cosa'; corda(m, np.stack([np.full(13, .0), r + r * 1.04 * np.sin(a), r * 1.04 * np.cos(a)], -1), .006, '#c0923f', 5); m.togli()
    y = H + .004; rotolo(-.72, y, .22, .075, .52, 8, BIANCO, 'stoffe'); rotolo(-.76, y, .04, .072, .50, -5, CREMA); rotolo(-.73, y + .128, .13, .070, .50, 3, BIANCO, 'stoffe'); rotolo(-.70, y, -.15, .068, .46, 12, '#7c4a34')
    borgo.cassa(m, .84, y, -.02, .40, .25, .28, -12, tinta=.5); m.tingi('#d9a23c')
    for k in range(14): q = m.r.uniform(-1, 1, 2); m.spingi(.84 + q[0] * .12, y + .255 + .006 * (k % 3), -.02 + q[1] * .07, k * 40); m.tornio([(.021, 0), (.022, .003), (.019, .006)], 9, 'ferro', tinta=.7); m.togli()
    m.tingi()
    m.tingi('#b88a44'); m.tornio([(.075, 0), (.070, .012), (.020, .028), (.011, .06), (.011, .30), (.020, .31), (.0, .335)], 10, 'ferro', (.22, y, .10), tappo=False); br = [(.22 + .17 * k, y + .30 + .018 * k, .10) for k in (-1, -.4, 0, .4, 1)]; m.spazza(br, [(.008, 0), (0, .010), (-.008, 0), (0, -.010)], 'ferro', scala=[.6, 1, 1.3, 1, .6])
    for s_ in (-1, 1):
        c = A3(.22 + .17 * s_, y + .30 + .018 * s_, .10); m.tornio([(.0, -.004), (.045, .002), (.062, .018), (.058, .018), (.040, .007), (0, .003)], 11, 'ferro', c - A3(0, .20, 0), tappo=False)
        for k in range(3): a = k * 2.094 + .4; m.trave(c, c + A3(.058 * np.sin(a), -.183, .058 * np.cos(a)), .004, .004, strato='ferro', smusso=0, testa=False)
    m.tingi(); borgo.giara(m, .47, -.17, .26, .10, y=y, tinta=.6)
    m.tingi('#7a4d2c'); palla(m, (.10, y + .06, -.17), .085, 'cuoio', (1, .8, .9), (7, 11), .05, 3); m.tornio([(.030, 0), (.020, .02), (.040, .055)], 9, 'cuoio', (.10, y + .115, -.17), tappo=False); corda(m, anello((.10, y + .135, -.17), .023, n=9), .006, '#c0923f', 5)
    # sotto e di fianco: cesta con stoffe, cassa dietro
    m.tingi(); borgo.cesto(m, X - .30, .10, .34, .20, y=.29); m.mat = 'stoffe'; m.tingi(BIANCO); palla(m, (X - .30, .60, .10), .17, 'tela', (1, .45, 1), (7, 12), .10, 5); m.mat = 'cosa'; m.tingi(); borgo.cassa(m, -.45, .29, .05, .62, .36, .42, 5)
    # lanterna spenta appesa al travetto, davanti a destra
    c = A3(X - .02, HF - .30, ZF + .22); corda(m, [c + A3(0, .22, 0), c + A3(0, .11, 0)], .005, '#6b5636', 5); m.tingi('#3a332c'); m.tornio([(.055, 0), (.058, .012), (.045, .018)], 8, 'ferro', c - A3(0, .085, 0)); m.tornio([(.062, 0), (.035, .035), (.010, .05), (.012, .06)], 8, 'ferro', c + A3(0, .045, 0)); [m.trave(c + A3(.045 * np.sin(k * 1.571), -.075, .045 * np.cos(k * 1.571)), c + A3(.045 * np.sin(k * 1.571), .05, .045 * np.cos(k * 1.571)), .008, .008, strato='ferro', smusso=0, testa=False) for k in range(4)]; m.tingi('#ffc877'); m.tornio([(.034, 0), (.038, .05), (.030, .105)], 8, 'brace', c - A3(0, .068, 0)); m.tingi()
    return m, dict(lato=1024, ao=1.1)

def cassa():
    """La cassa sbagliata: chiodata, legata con due corde, con un sigillo di cera che non è quello giusto."""
    m = Cosa(14); a, h, b = .92, .60, .64; borgo.cassa(m, 0, 0, 0, a, h, b, 0, tinta=.52); m.riquadro((-a / 2, .02, -b / 2), (a / 2, .02, -b / 2), (a / 2, .02, b / 2), (-a / 2, .02, b / 2), strato='assi', tinta=.3)
    for k in range(4): z = -b / 2 + .08 + k * (b - .16) / 3; m.trave((-a / 2 - .015, h + .022, z), (a / 2 + .015, h + .022, z), .148, .035, tinta=.50 + .05 * (k % 2), strato='legno', smusso=.2)
    for x in (-.30, .30): m.trave((x, h + .055, -b / 2 + .02), (x, h + .055, b / 2 - .02), .07, .03, tinta=.44)
    for x in (-.13, .16):
        g = [(x, h + .050, .0), (x, h + .050, b / 2 + .01), (x, h - .02, b / 2 + .035), (x + .004, h / 2, b / 2 + .038), (x, .03, b / 2 + .030), (x, .012, 0), (x, .03, -b / 2 - .03), (x, h / 2, -b / 2 - .038), (x, h - .02, -b / 2 - .035), (x, h + .050, -b / 2 - .01), (x, h + .050, 0)]; corda(m, g, .015)
    corda(m, [(-.13, h * .62, b / 2 + .045), (.0, h * .60, b / 2 + .055), (.16, h * .62, b / 2 + .045)], .013); palla(m.tingi('#9a7a4c'), (.015, h * .60, b / 2 + .060), .032, 'tela', (1.2, 1, .8), (6, 9), .08)
    corda(m, [(.02, h * .59, b / 2 + .07), (.05, h * .45, b / 2 + .055), (.035, h * .33, b / 2 + .052)], .010); corda(m, [(.00, h * .59, b / 2 + .07), (-.05, h * .47, b / 2 + .055), (-.075, h * .38, b / 2 + .052)], .010)
    m.tingi('#8e1f1a'); m.spingi(.30, h * .64, b / 2 + .012); t = np.linspace(0, 2 * np.pi, 19)[:-1]; r = .062 * (1 + .10 * np.sin(t * 5) + .05 * np.sin(t * 3 + 1)); q = [np.stack([r * k * np.cos(t), r * k * np.sin(t), np.full(18, z)], -1) for k, z in ((1, 0), (.96, .016), (.74, .026), (.64, .014))]; m.rete(np.stack([np.vstack([p, p[:1]]) for p in q]), np.zeros((4, 19, 2)), 'ambra', .5); m.grezzo(q[-1], np.zeros((18, 2)), [[0, i, i + 1] for i in range(1, 17)], 'ambra', .4); [m.spazza([(x0, y0, .017), ((x0 + x1) / 2, (y0 + y1) / 2 + .004, .018), (x1, y1, .017)], [(.004, 0), (0, .004), (-.004, 0)], 'ambra', su=(0, 0, 1), tinta=.62) for x0, y0, x1, y1 in ((-.022, -.018, .0, .024), (.0, .024, .022, -.018), (-.013, -.002, .013, -.002))]; m.togli()
    m.tingi('#e8d9b4'); m.spingi(.30, h * .47, b / 2 + .022); u, v = np.meshgrid(np.linspace(-.055, .055, 4), np.linspace(-.05, .05, 4)); lembo(m, np.stack([u, v, .006 + .5 * v ** 2 * 6 * .2], -1), .003, 'carta'); m.togli(); m.tingi('#4a4038')
    for x in (-a / 2 + .03, a / 2 - .03):
        for y in (.06, h - .06): palla(m, (x, y, b / 2 + .035), .013, 'ferro', (1, 1, .6), (4, 7))
    return m, dict(ao=.8)

def ceppo():
    """Ceppo di quercia bruciato: corteccia nera e screpolata, cima a schegge, braci in fondo alle crepe."""
    m = Cosa(5); q = m.r; n = 26; a = np.linspace(0, 2 * np.pi, n + 1); radici = [.4, 1.7, 2.9, 4.2, 5.4]; onda = 1 + .05 * np.sin(5 * a + 1) + .03 * np.sin(9 * a + 2); punte = .46 + .10 * np.sin(a + .6) + .055 * np.sin(7 * a) + .045 * np.sin(13 * a + 1); punte[-1] = punte[0]; R = []
    for t in np.linspace(0, 1, 9):
        r = .30 * onda * (1 - .10 * t); r = r + sum(.26 * (1 - t) ** 5 * np.exp(-(((a - k + np.pi) % (2 * np.pi) - np.pi) / .26) ** 2) for k in radici); R.append(np.stack([r * np.sin(a), punte * t, r * np.cos(a)], -1))
    P = np.array(R); g = lambda P, s: np.stack([np.broadcast_to(a * .30 * .5, P.shape[:2]), -P[..., 1] * .6 + s], -1); m.tingi('#8f8680'); m.rete(P, g(P, 0), 'corteccia', np.repeat(np.linspace(.30, .02, 9), n + 1))
    m.tingi('#6a5f58'); C = P[-1].mean(0) * A3(1, 0, 1); D = np.array([C + (P[-1] - C) * A3(k, 1, k) - A3(0, d, 0) for k, d in ((1, 0), (.86, .05), (.62, .13), (.34, .16), (.02, .17))]); m.rete(D, np.stack([D[..., 0] * .7, D[..., 2] * .7], -1), 'legno', np.repeat([.10, .22, .30, .16, .1], n + 1))
    m.mat = 'luce'; m.tingi('#ff6a1c')                                                  # braci: strisce sottili nelle crepe e in fondo al cavo
    for k in range(9): t0 = q.uniform(0, 6.28); r0 = q.uniform(.05, .17); c = C + A3(r0 * np.sin(t0), .325 + .02 * q.random(), r0 * np.cos(t0)); palla(m, c, q.uniform(.012, .024), 'brace', (1.5, .6, 1), (4, 7), .12, k)
    for k in range(6):
        t0 = radici[k % 5] + .62 + .1 * k; via = [(1.012 * A3(np.interp(t0 + .03 * np.sin(j * 2 + k), a, P[i, :, 0]), np.interp(t0, a, P[i, :, 1]), np.interp(t0 + .03 * np.sin(j * 2 + k), a, P[i, :, 2]))) for j, i in enumerate(range(2 + k % 2, 7))]; m.spazza(via, [(.007, 0), (0, .004), (-.007, 0), (0, -.004)], 'brace', su=unit(A3(np.sin(t0), 0, np.cos(t0))), scala=np.array([.1, 1, .7, 1, .1])[:len(via)])
    m.mat = 'cosa'; m.tingi('#7d746c')
    for x, z, g_, l in ((.58, .20, 25, .30), (-.50, .38, 110, .24), (.18, -.56, 160, .22)): m.spingi(x, .035, z, g_); m.trave((-l / 2, 0, 0), (l / 2, .015, 0), .07, .06, strato='corteccia', tinta=.1, smusso=.3, testa=False); m.grezzo([[l / 2, .015 + .028 * np.sin(k), .033 * np.cos(k)] for k in np.arange(6) * 1.047], np.zeros((6, 2)), [[0, i + 1, i] for i in range(1, 5)], 'legno', .1); m.togli()
    return m, dict(ao=.7)

def resina():
    """Resina antica: una scheggia di tronco da cui cola una goccia grande d'ambra."""
    m = Cosa(8); q = m.r; a = np.linspace(-1.75, 1.75, 17); H = .62; cima = H + .10 * np.sin(a * 5) + .06 * np.sin(a * 11 + 1) - .16 * (a / 1.75) ** 2; R = []
    for t in np.linspace(0, 1, 9): r = .20 * (1 + .08 * np.sin(6 * a)) * (1 + .55 * (1 - t) ** 3); R.append(np.stack([r * np.sin(a), cima * t, r * np.cos(a) - .10], -1))
    P = np.array(R); m.rete(P, np.stack([np.broadcast_to(a * .1, P.shape[:2]), -P[..., 1] * .6], -1), 'corteccia', .5); I = P * A3(.72, 1, .5) + A3(0, 0, -.06); I[-1] += A3(0, -.03, 0); m.rete(I, np.stack([I[..., 1] * .5, I[..., 0] * .5], -1), 'legno', .55, gira=True); m.rete(np.stack([P[-1], I[-1]]), np.stack([P[-1][:, [0, 2]] * .5, I[-1][:, [0, 2]] * .5]), 'legno', .6)
    for s_ in (0, -1): m.rete(np.stack([P[:, s_], I[:, s_]], 1) if s_ == -1 else np.stack([I[:, s_], P[:, s_]], 1), np.stack([np.stack([P[:, s_, 1] * .5, 0 * P[:, s_, 1]], -1), np.stack([P[:, s_, 1] * .5, 0 * P[:, s_, 1] + .05], -1)], 1), 'legno', .55)
    m.mat = 'luce'; inizio = len(m.C)
    def cola(x0, y0, y1, r): t = np.linspace(0, 1, 12); s_ = r * (.35 + .28 * np.sin(t * 9) * (1 - t) + .75 * t ** 3); s_[-1] *= .25; via = np.stack([x0 + .012 * np.sin(t * 7), y0 + (y1 - y0) * t, .098 + .11 * (1 - (y0 + (y1 - y0) * t) / H) ** 3 - .10 * (np.abs(x0) / .2) ** 2 + .012 * t], -1); k = np.linspace(0, 2 * np.pi, 9)[:-1]; m.spazza(via, np.stack([np.cos(k), .75 * np.sin(k)], -1), 'ambra', su=(0, 0, 1), scala=s_)
    cola(.015, .50, .17, .040); cola(-.075, .44, .26, .024); cola(.095, .40, .23, .022); palla(m, (.015, .155, .150), .058, 'ambra', (.92, 1.18, .85), (11, 16), .02, 2); palla(m, (.02, .022, .235), .070, 'ambra', (1.25, .36, .95), (7, 14), .05, 4); palla(m, (.15, .015, .20), .030, 'ambra', (1.1, .5, 1), (6, 10), .04, 5)
    for i in range(inizio, len(m.C)): y = m.P[i][:, 1]; t = np.clip((y.max() - y) / (np.ptp(y) + 1e-6), 0, 1)[:, None] ** 1.3; m.C[i] = hexa('#8a2c08') * (1 - t) + hexa('#f7a92e') * t      # scura dove nasce, chiara dove si raccoglie
    m.mat = 'cosa'; m.tingi('#7c8a52')
    for k in range(10): t0 = q.uniform(-2, 2); palla(m, (.27 * np.sin(t0), .015, .27 * np.cos(t0) - .08), q.uniform(.035, .06), 'fango', (1.3, .5, 1), (5, 8), .12, k)
    return m, dict(ao=.4)

def orma(m, x, z, giro, k=1.):
    """Impronta di scarpone: suola, tacco e il bordo di fango che si alza attorno."""
    m.spingi(x, 0, z, giro, k); t = np.linspace(0, 2 * np.pi, 21); fuori = lambda s_, l, w, zz: np.stack([w * s_ * np.sin(t) * (1 + .18 * np.cos(t)), 0 * t, zz + l * s_ * np.cos(t)], -1)
    for l, w, zz in ((.095, .052, .045), (.042, .040, -.105)): m.tingi('#4b3a28'); m.rete(np.stack([fuori(s_, l, w, zz) + A3(0, y, 0) for s_, y in ((1.42, .002), (1.18, .020), (1.02, .016), (.92, .006), (.02, .005))]), np.zeros((5, 21, 2)), 'fango', np.repeat([.45, .62, .42, .16, .20], 21))
    m.togli(); m.tingi()
def traccia():
    """Le tracce del pastore: orme nel fango, il cappello di paglia e il cane di pezza."""
    m = Cosa(9); [orma(m, x, z, g, 1.35) for x, z, g in ((-.30, -.62, 8), (-.05, -.22, 14), (-.24, .22, 6), (.04, .62, 16))]
    # cappello di paglia caduto, un po' storto
    m.spingi(.40, .012, -.05, 25); c, s_ = np.cos(.16), np.sin(.16); m.pila[-1] = m.pila[-1] @ np.array([[1, 0, 0, 0], [0, c, -s_, .03], [0, s_, c, 0], [0, 0, 0, 1.]]); t = np.linspace(0, 2 * np.pi, 29); prof = [(.265, .012), (.25, .006), (.19, .004), (.125, .014), (.112, .040), (.108, .085), (.085, .120), (.04, .130), (.0, .126)]; onda = lambda r: .018 * np.sin(2 * t + 1) * (r / .26) ** 2 + .010 * np.sin(5 * t) * (r / .26) ** 3; m.tingi('#d2ac5e')
    G = np.stack([np.stack([r * np.sin(t), y + onda(r), r * np.cos(t)], -1) for r, y in prof]); uv = np.stack([np.stack([t / 6.283 * 3, np.full(29, k * .12)], -1) for k in range(len(prof))]); m.rete(G, uv, 'paglia', np.repeat([.42, .55, .5, .38, .5, .52, .55, .5, .45], 29)); m.rete(G - A3(0, .006, 0), uv, 'paglia', .3, gira=True); m.tingi('#8a2f24'); m.rete(np.stack([np.stack([r * np.sin(t), 0 * t + y, r * np.cos(t)], -1) for r, y in ((.120, .018), (.117, .040), (.113, .052))]), np.zeros((3, 29, 2)), 'tela', .5); m.togli()
    # cane di pezza seduto, cucito a mano, con un orecchio che cade
    m.spingi(-.52, 0, .20, 35); TE = '#b98d5c'; m.tingi(TE); palla(m, (0, .095, 0), .085, 'tela', (.92, 1.1, .95), (9, 13), .03, 1); palla(m, (0, .225, .035), .068, 'tela', (1, .95, 1), (9, 13), .02, 2); palla(m, (0, .205, .100), .036, 'tela', (1, .85, 1.1), (7, 10), .02, 3)
    for x in (-.052, .052): palla(m, (x, .030, .075), .032, 'tela', (.9, .85, 1.7), (7, 9), .03, 4); palla(m, (x * .95, .10, .070), .026, 'tela', (.85, 1.6, .85), (7, 9), .03, 6)
    m.tingi('#7a4d2c'); palla(m, (-.064, .232, .03), .030, 'tela', (.42, 1.45, .85), (7, 9), .04, 7); palla(m, (.054, .272, .03), .028, 'tela', (.5, 1.5, .85), (7, 9), .04, 8); palla(m, (0, .213, .138), .012, 'cuoio', n=(5, 8)); palla(m, (0, .10, -.10), .017, 'tela', (1, 1, 2.2), (6, 8)); m.tingi('#1c1714'); [palla(m, (x, .243, .095), .009, 'cuoio', n=(5, 8)) for x in (-.026, .028)]; m.tingi('#8a2f24'); corda(m, anello((0, .165, .012), .058, (0, 1, .15), 13, scala=(1, 1)), .010, '#8a2f24', 6); m.togli(); m.tingi(); return m, dict(ao=.35)

def bastone():
    """Il bastone del pastore: piantato a terra, storto, con il ricciolo in cima, una fascia rossa e il campanello."""
    m = Cosa(10); t = np.linspace(0, 1, 15); S = np.stack([.025 * np.sin(t * 5) + .05 * t, 1.38 * t - .02, .02 * np.sin(t * 8 + 1)], -1); k = np.linspace(-.2, 4.1, 15); G = S[-1] + np.stack([.105 - .105 * np.cos(k + .2) * (1 - .06 * k), .10 * np.sin(k + .2) * (1 - .05 * k) + .012 * k, 0 * k], -1); via = np.vstack([S, G[1:]]); a = np.linspace(0, 2 * np.pi, 10)[:-1]; n = len(via); m.tingi('#d8b48a'); m.spazza(via, np.stack([.021 * np.cos(a), .021 * np.sin(a)], -1), 'legno', su=(0, 0, 1), scala=np.r_[1.15 - .2 * np.linspace(0, 1, 15) + .06 * np.sin(np.arange(15) * 2.1), np.linspace(.95, .55, n - 15)], uvs=(.5, 1.5))
    m.tingi('#8a2f24'); [m.rete(np.stack([anello((*(via[9 + 0] + A3(.0, .05 * j + .03 * i, 0)),), .0285 + .002 * (i % 2), n=12) for i in range(3)])[::-1], np.zeros((3, 12, 2)), 'tela', .5) for j in range(3)]
    for s_, l in ((1, .30), (-1, .22)): u = np.linspace(0, 1, 8); P = np.stack([np.stack([.085 + s_ * (.02 + .09 * u) + d * .8 * (.3 + u), .88 - l * u, .035 + .02 * np.sin(u * 6 + s_) + 0 * u], -1) for d in (-.022, .0, .022)], 1); lembo(m, P[::-1], .003, tinta=.5)
    c = G[-1] - A3(0, .085, 0); corda(m, [G[-1], c + A3(0, .035, 0)], .004, '#9a7a4c', 5); m.tingi('#c8963e'); m.tornio([(.040, 0), (.043, .006), (.034, .022), (.028, .048), (.016, .062), (0, .066)], 13, 'ferro', c - A3(0, .035, 0), tappo=False); m.tornio([(.0, .004), (.036, .004)], 13, 'ferro', c - A3(0, .035, 0), tinta=.1, tappo=False); palla(m, c - A3(0, .036, 0), .010, 'ferro', n=(5, 7))
    m.tingi('#6d5a42'); t = np.linspace(0, 2 * np.pi, 17); m.rete(np.stack([np.stack([r * (1 + .12 * np.sin(3 * t)) * np.sin(t), 0 * t + y, r * (1 + .12 * np.sin(3 * t)) * np.cos(t)], -1) for r, y in ((.19, .0), (.13, .035), (.06, .062), (.02, .066))]), np.zeros((4, 17, 2)), 'fango', .5); m.tingi()
    for x, z, r in ((.13, .07, .05), (-.11, .09, .045), (.02, -.14, .055), (-.10, -.08, .035)): borgo.pietrone(m, x, .02, z, r, int(r * 1000), .5)
    return m, dict(ao=.4)

def biglietto():
    """Un biglietto dei predoni inchiodato con un pugnale su un ceppo basso."""
    m = Cosa(12); m.tornio([(.27, 0), (.235, .06), (.215, .20), (.22, .38)], 16, 'corteccia', tinta=.46, uvs=(1, .6), tappo=False); k = np.linspace(0, 2 * np.pi, 17)[:-1]; m.grezzo(np.stack([.22 * np.sin(k), 0 * k + .38, .22 * np.cos(k)], -1), np.stack([.625 + .115 * np.sin(k), .875 + .115 * np.cos(k)], -1), [[0, i, i + 1] for i in range(1, 15)], 'dettagli', .55)
    m.spingi(.0, .384, .015, -14); u, v = np.meshgrid(np.linspace(-1, 1, 9), np.linspace(-1, 1, 11)); str_ = 1 + .03 * np.sin(v * 9) + .02 * np.sin(v * 23); y = .004 + .035 * np.clip(np.abs(v) - .62, 0, 1) ** 1.3 * 3 + .020 * np.clip(u - .5, 0, 1) ** 1.5 * 2; P = np.stack([u * .105 * str_, y, -v * .15 * (1 + .02 * np.sin(u * 8))], -1); m.tingi('#efe0b8'); lembo(m, P, .003, 'carta', tinta=.5); m.tingi('#3a2a20')
    for r in range(7):                                                                 # righe scritte a mano: tratti sottili d'inchiostro
        z = -.085 + r * .024; x = -.078
        while x < (.07 if r < 6 else 0): l = m.r.uniform(.014, .036); q = np.linspace(x, x + l, 5); w = .0022; Z = z + .0028 * np.sin(q * 900 + r); m.rete(np.stack([np.stack([q, 0 * q + .0062, Z + w], -1), np.stack([q, 0 * q + .0062, Z - w], -1)]), np.zeros((2, 5, 2)), 'cuoio', .3); x += l + .009
    m.tingi('#8e1f1a'); palla(m, (.058, .006, .098), .017, 'ambra', (1, .3, 1), (5, 11), .06, 2); m.togli()
    d = unit(A3(.16, 1, -.22)); p = A3(-.012, .372, -.045); m.tingi('#c9ced6'); x = unit(np.cross(d, A3(0, 0, 1))); m.spazza([p, p + d * .055, p + d * .125], [(.019, 0), (0, .0045), (-.019, 0), (0, -.0045)], 'ferro', su=(0, 0, 1), scala=[.85, 1, 1], tinta=.7); m.tingi('#8a6a34'); m.trave(p + d * .128 - x * .055, p + d * .128 + x * .055, .016, .018, strato='ferro', smusso=.25, testa=True); a = np.linspace(0, 2 * np.pi, 9)[:-1]; m.tingi('#5a2f1c'); m.spazza([p + d * t for t in (.135, .16, .19, .22, .24)], np.stack([.0115 * np.cos(a), .0115 * np.sin(a)], -1), 'cuoio', scala=[.9, 1.1, .95, 1.1, .9]); m.tingi('#8a6a34'); palla(m, p + d * .252, .018, 'ferro', n=(7, 10)); m.tingi(); return m, dict(ao=.4)

def indizio():
    """Un indizio del Tumulo: lanterna ancora tiepida su una pietra, un guanto e un lembo di veste nera."""
    m = Cosa(13); borgo.pietrone(m, 0, .09, 0, .26, 3, .5, .55); borgo.pietrone(m, .30, .03, .12, .09, 6, .45); borgo.pietrone(m, -.27, .03, .15, .07, 9, .5); c = A3(-.02, .215, .0); m.tingi('#5b5148'); m.tornio([(.085, 0), (.088, .015), (.075, .028), (.062, .034)], 8, 'ferro', c); m.tornio([(.092, 0), (.080, .020), (.045, .055), (.018, .070), (.020, .088), (0, .092)], 8, 'ferro', c + A3(0, .180, 0), tappo=False)
    for k in range(4): a = k * 1.571 + .785; o = A3(.070 * np.sin(a), 0, .070 * np.cos(a)); m.trave(c + o + A3(0, .025, 0), c + o + A3(0, .185, 0), .011, .011, strato='ferro', smusso=0, testa=False)
    for y in (.075, .135): m.spazza(anello(c + A3(0, y, 0), .070, n=17), [(.003, 0), (0, .003), (-.003, 0), (0, -.003)], 'ferro', tappi=False)
    m.spazza(c + np.stack([.052 * np.cos(np.linspace(0, np.pi, 11)), .262 + .055 * np.sin(np.linspace(0, np.pi, 11)), 0 * np.arange(11.)], -1), [(.005, 0), (0, .005), (-.005, 0), (0, -.005)], 'ferro', su=(0, 0, 1)); m.tingi('#d9cba4'); m.tornio([(.026, 0), (.024, .055), (.020, .062)], 9, 'carta', c + A3(0, .03, 0)); m.mat = 'luce'; m.tingi('#ff9a3c'); palla(m, c + A3(0, .108, 0), .013, 'brace', (1, 1.9, 1), (7, 8)); m.mat = 'cosa'
    m.tingi('#2a2430'); u, v = np.meshgrid(np.linspace(-1, 1, 11), np.linspace(-1, 1, 9)); h = .30 - .0 * u; P = np.stack([.17 + .13 * u, .0 + np.where(v > .1, .205 - .05 * np.abs(u) - .35 * np.clip(v - .1, 0, 1) * 0, .0) * 0 + .012 + .19 * np.clip(.5 - .75 * (u + .2) - .25 * v, 0, 1) ** .8 + .012 * np.sin(u * 7 + v * 3), .12 + .15 * -v + .02 * np.sin(u * 5)], -1); lembo(m, P, .005, tinta=.45)
    m.tingi('#6e4a30'); m.spingi(-.20, .012, .24, 40); palla(m, (0, .022, 0), .046, 'cuoio', (1, .45, 1.15), (7, 12), .03, 1); [palla(m, (x, .018, .055 + z), .0125, 'cuoio', (1, .85, 2.6), (6, 7), .02, k) for k, (x, z) in enumerate(((-.033, .012), (-.012, .024), (.010, .024), (.031, .010)))]; palla(m, (.050, .018, .0), .013, 'cuoio', (2.0, .85, 1.2), (6, 7)); m.tornio([(.040, 0), (.052, .06), (.055, .065), (.042, .06)], 11, 'cuoio', (0, 0, 0), tappo=False) if 0 else None; m.togli(); m.tingi(); return m, dict(ao=.45)

def manichino():
    """Manichino d'allenamento: palo, corpo di sacco legato con le corde, piastra di cuoio con il bersaglio, secchio in testa, scudo tondo."""
    m = Cosa(41); SACCO = '#b59a6c'
    for g in (0, 90): m.spingi(0, 0, 0, g); m.trave((-.42, .05, 0), (.42, .05, 0), .11, .10, tinta=.44, smusso=.2); m.togli()
    for g in range(4): m.spingi(0, 0, 0, 45 + g * 90 - 45); m.trave((.34, .08, 0), (.045, .46, 0), .055, .06, tinta=.48); m.togli()
    m.trave((0, 0, 0), (0, 1.50, 0), .105, .105, tinta=.5, smusso=.25); m.trave((-.62, 1.30, .0), (.62, 1.32, .0), .065, .075, tinta=.5, smusso=.3)
    m.tingi(SACCO); t = np.linspace(0, 2 * np.pi, 25); prof = [(.10, .74), (.17, .78), (.205, .88), (.190, 1.00), (.205, 1.10), (.245, 1.24), (.250, 1.36), (.195, 1.45), (.10, 1.50)]
    B = np.stack([np.stack([r * 1.12 * (1 + .025 * np.sin(5 * t + k) + .015 * np.sin(11 * t + 2 * k)) * np.sin(t), 0 * t + y + .006 * np.sin(4 * t + k), r * .82 * (1 + .025 * np.sin(5 * t + k) + .015 * np.sin(9 * t + k)) * np.cos(t)], -1) for k, (r, y) in enumerate(prof)]); m.rete(B, np.zeros((9, 25, 2)), 'tela', .5); palla(m, (0, 1.62, .01), .135, 'tela', (.95, 1.12, .98), (10, 18), .02, 3)
    for s_ in (-1, 1): a = np.linspace(0, 2 * np.pi, 11); xs = (.20, .27, .36, .46, .50); rr = (.085, .098, .085, .076, .055); P = np.stack([np.stack([np.full(11, s_ * x), 1.31 + r * np.sin(a), r * np.cos(a)], -1) for x, r in zip(xs, rr)]); m.tingi(SACCO); m.rete(P, np.zeros((5, 11, 2)), 'tela', .47, gira=s_ > 0); [corda(m, anello((s_ * x, 1.31, 0), r + .004, (1, 0, 0), 11), .010) for x, r in ((.31, .092), (.49, .062))]; ciuffo(m, (s_ * .51, 1.31, 0), (s_, -.1, 0), .15, 15, 5 + s_)
    ciuffo(m, (0, .75, 0), (0, -1, 0), .15, 26, 4, apre=.7); ciuffo(m, (0, 1.50, .03), (0, .1, 1), .10, 12, 6, apre=.9); ciuffo(m, (.20, 1.02, .08), (1, -.2, .6), .09, 9, 8)
    for y, r in ((1.02, .197), (.80, .186), (1.485, .125)): [corda(m, np.stack([1.12 * (r + .008) * np.sin(t), y + .018 * j + .006 * np.sin(t * 2), .84 * (r + .008) * np.cos(t)], -1), .0105) for j in range(2)]
    # piastra di cuoio imbottita con il bersaglio dipinto, consumato dai colpi
    c = np.linspace(0, 2 * np.pi, 27); disco = lambda r, z: np.stack([r * np.sin(c), 1.235 + r * 1.05 * np.cos(c), z + .205 - .55 * (r * np.sin(c)) ** 2 * 1.6 - .25 * (r * np.cos(c)) ** 2], -1)
    for r0, r1, col, z in ((.0, .032, '#a83428', .020), (.032, .066, '#e4d6b4', .019), (.066, .100, '#a83428', .017), (.100, .128, '#e4d6b4', .014), (.128, .150, '#6b4427', .008)): m.tingi(col); m.rete(np.stack([disco(r1, z), disco(r0, z + .001)]), np.zeros((2, 27, 2)), 'cuoio', .5, gira=True)
    m.tingi('#6b4427'); m.rete(np.stack([disco(.156, -.03), disco(.150, .008)]), np.zeros((2, 27, 2)), 'cuoio', .4, gira=True); m.tingi('#4a4038'); [palla(m, disco(.140, .012)[int(k * 3.25)], .008, 'ferro', n=(4, 7)) for k in range(8)]
    m.tingi('#3a2a20')                                                                  # tagli della lama sul cuoio
    for x0, y0, x1, y1 in ((-.10, 1.30, .02, 1.20), (.01, 1.31, .11, 1.22), (-.07, 1.17, .05, 1.14)): q = np.linspace(0, 1, 5); X, Y = x0 + (x1 - x0) * q, y0 + (y1 - y0) * q; m.spazza(np.stack([X, Y, .228 - .88 * X ** 2 - .25 * (Y - 1.235) ** 2], -1), [(.005, 0), (0, .002), (-.005, 0), (0, -.002)], 'cuoio', scala=[.1, 1, 1.2, 1, .1], su=(0, 0, 1), tinta=.2)
    # secchio di legno come elmo, un po' di traverso, con il manico
    m.tingi(); m.spingi(0, 1.625, .005, 12); an = .13; m.pila[-1] = m.pila[-1] @ np.array([[np.cos(an), -np.sin(an), 0, 0], [np.sin(an), np.cos(an), 0, 0], [0, 0, 1, 0], [0, 0, 0, 1.]]); m.tornio([(.172, 0), (.180, .02), (.158, .185), (.150, .20)], 16, 'assi', tinta=.5, uvs=(1, .5)); m.tornio([(.160, .06), (.165, 0)], 16, 'assi', tinta=.2, tappo=False); [m.tornio([(r, y - .014), (r + .006, y), (r - .001, y + .014)], 16, c=(0, 0, 0), cella=(1, 2), tinta=.5, tappo=False) for r, y in ((.180, .035), (.163, .155))]; m.tingi('#4a4038'); k = np.linspace(0, np.pi, 13); m.spazza(np.stack([.176 * np.cos(k), .09 - .02 * np.sin(k), .20 * np.sin(k)], -1), [(.006, 0), (0, .006), (-.006, 0), (0, -.006)], 'ferro', su=(0, 1, 0)); m.togli()
    # faccia dipinta sul sacco: due croci e una bocca storta
    m.tingi('#2c211a'); f = lambda x, y: A3(x, y, .012 + .132 * np.sqrt(max(0, 1 - (x / .13) ** 2 - ((y - 1.60) / .152) ** 2)) + .008)
    for x in (-.048, .050):
        for d in (-1, 1): m.spazza([f(x - .015, 1.592 - .015 * d), f(x, 1.592), f(x + .015, 1.592 + .015 * d)], [(.004, 0), (0, .002), (-.004, 0), (0, -.002)], 'cuoio', su=(0, 0, 1))
    m.spazza([f(x, 1.535 + .008 * np.sin(x * 70)) for x in np.linspace(-.045, .045, 7)], [(.0035, 0), (0, .002), (-.0035, 0), (0, -.002)], 'cuoio', su=(0, 0, 1))
    # scudo tondo sul braccio sinistro e un bastone corto sul destro
    m.spingi(.55, 1.22, .095, 8); m.tingi(); r = np.array([.25, .24, .14, 0]); z = np.array([-.012, .012, .030, .036]); m.rete(np.stack([np.stack([q * np.sin(c), q * np.cos(c), 0 * c + w], -1) for q, w in zip(r, z)]), np.stack([np.stack([q * np.sin(c) + .5, q * np.cos(c) + .5], -1) for q in r]), 'assi', .48, gira=True); m.grezzo(np.stack([.25 * np.sin(c[:-1]), .25 * np.cos(c[:-1]), 0 * c[:-1] - .012], -1), np.zeros((26, 2)), [[0, i, i + 1] for i in range(1, 25)], 'assi', .3); m.tingi('#6a625a'); m.spazza(np.stack([.247 * np.sin(c), .247 * np.cos(c), 0 * c + .004], -1), [(.014, -.012), (.014, .016), (-.012, .016), (-.012, -.012)], 'ferro', su=(0, 0, 1), tappi=False); palla(m, (0, 0, .034), .055, 'ferro', (1, 1, .55), (7, 14)); m.togli()
    m.tingi('#c8a071'); m.trave((-.55, 1.06, .07), (-.57, 1.86, .10), .040, .040, tinta=.5, smusso=.3); [corda(m, anello((-.555, 1.29 + .02 * j, .045), .062, (0, 1, 0), 11), .009) for j in range(3)]; m.tingi(); return m, dict(lato=1024, ao=.7)

def carro():
    """Il carro per Cedrombra: due ruote alte, sponde, stanghe, telo mezzo tirato su casse, sacchi e botte. Le ruote sono pezzi a parte (ruota_l, ruota_r) e girano attorno al loro mozzo."""
    m = Cosa(19); Y = .74; L0, L1_ = -1.25, 1.05; W = .60                                 # va verso +Z
    m.riquadro((-W, Y, L1_), (W, Y, L1_), (W, Y, L0), (-W, Y, L0), strato='assi', uv=(0, 0, .6, 1.15), seg=(4, 1), tinta=.5); m.riquadro((-W, Y - .05, L0), (W, Y - .05, L0), (W, Y - .05, L1_), (-W, Y - .05, L1_), strato='assi', tinta=.28)
    for x in (-W, W): m.trave((x * .92, Y - .06, L0 - .06), (x * .92, Y - .05, 1.15), .085, .10, tinta=.48); m.trave((x * .92, Y - .05, 1.10), (x * .62, Y + .16, 2.45), .07, .075, tinta=.5); corda(m, np.vstack([anello((x * .66, Y + .13, 2.28 + .022 * k), .052, (0, 0, 1), 9) for k in range(3)]), .011); [m.trave((x, Y - .02, z), (x * 1.03, Y + .47, z), .055, .06, tinta=.46, smusso=.2) for z in (L0 + .05, -.48, .28, L1_ - .05)]; [m.trave((x * 1.0 + np.sign(x) * .035, Y + y, L0 - .02), (x + np.sign(x) * .035, Y + y, L1_ + .02), .028, .125, tinta=.5 + .05 * i, strato='legno', smusso=.12) for i, y in enumerate((.09, .24, .39))]
    for z in (L0, L1_): [m.trave((-W - .02, Y + y, z), (W + .02, Y + y, z), .03, .125, tinta=.5 - .04 * i, smusso=.12) for i, y in enumerate((.09, .24, .39) if z < 0 else (.09, .24))]
    for z in (-.95, .75): m.trave((-W, Y - .13, z), (W, Y - .13, z), .08, .09, tinta=.42)
    m.trave((-W - .16, .56, -.10), (W + .16, .56, -.10), .075, .085, tinta=.4, smusso=.3); [m.trave((x, .56, -.10), (x, Y - .08, -.10), .09, .16, tinta=.42) for x in (-W + .1, W - .1)]; m.trave((0, Y - .10, 1.02), (.0, .30, 1.16), .06, .06, tinta=.45) if 0 else None
    # ruote: cerchio di legno a spicchi, otto raggi, mozzo, cerchione di ferro
    for s_, nome in ((1, 'ruota_l'), (-1, 'ruota_r')):
        m.nodo = nome; c = A3(s_ * (W + .15), .56, -.10); m.tingi(); m.spazza(anello(c, .485, (1, 0, 0), 25), [(.042, -.055), (.042, .040), (-.042, .040), (-.042, -.055)], 'legno', su=(1, 0, 0), tappi=False, tinta=.46); m.tingi('#5a5048'); m.spazza(anello(c, .536, (1, 0, 0), 25), [(.047, -.010), (.047, .012), (-.047, .012), (-.047, -.010)], 'ferro', su=(1, 0, 0), tappi=False); m.tingi()
        for k in range(8): a = k * np.pi / 4 + .2; e = A3(0, np.sin(a), np.cos(a)); m.trave(c + e * .07, c + e * .455, .046, .046, su=(1, 0, 0), tinta=.5, testa=False, smusso=.25)
        a = np.linspace(0, 2 * np.pi, 13); m.rete(np.stack([np.stack([np.full(13, c[0] + s_ * x), c[1] + r * np.sin(a), c[2] + r * np.cos(a)], -1) for x, r in ((-.10, .085), (-.05, .10), (.05, .10), (.09, .075), (.125, .060), (.128, .0))]), np.stack([np.stack([np.full(13, x), a * .1], -1) for x in (0, .05, .15, .2, .24, .3)]), 'legno', .42, gira=s_ < 0); m.tingi('#5a5048'); [m.spazza(anello(c + A3(s_ * x, 0, 0), r, (1, 0, 0), 13), [(.010, 0), (0, .006), (-.010, 0), (0, -.006)], 'ferro', su=(1, 0, 0), tappi=False) for x, r in ((-.055, .102), (.055, .102))]
    m.nodo = ''; m.tingi()
    # carico
    borgo.cassa(m, -.24, Y, -.86, .62, .46, .56, 4); borgo.cassa(m, .30, Y, -.88, .44, .36, .50, -7, tinta=.6); borgo.botte(m, .28, -.12, .72, .25, y=Y); m.tingi('#cdb48a')
    for x, z, k, g in ((-.27, -.20, 1., 0), (-.24, .28, .95, 60), (.26, .48, .92, 140)): m.spingi(x, Y, z, g, k); t = np.linspace(0, 2 * np.pi, 15); m.rete(np.stack([np.stack([r * (1 + .06 * np.sin(3 * t + j)) * np.sin(t), 0 * t + y, r * (1 + .05 * np.sin(4 * t + j)) * np.cos(t)], -1) for j, (r, y) in enumerate(((.17, 0), (.245, .08), (.255, .24), (.215, .40), (.10, .50), (.045, .53), (.085, .59), (.07, .60), (.0, .55)))]), np.zeros((9, 15, 2)), 'tela', .5); corda(m, anello((0, .53, 0), .052, n=11), .012); m.togli(); m.tingi('#cdb48a')
    # telo verde oliva tirato sulla parte dietro, legato alle sponde
    m.tingi('#6d7350'); u = np.linspace(-1, 1, 17); v = np.linspace(0, 1, 11); U, V = np.meshgrid(u, v); z = L0 - .08 + 1.12 * V; y = Y + .50 + .13 * (1 - U ** 4) * (.55 + .45 * np.cos((V - .32) * 3.6)) + .018 * np.sin(U * 9 + V * 6) - .16 * np.clip(np.abs(U) - .82, 0, 1) / .18 + .012 * np.sin(V * 21) * np.abs(U); x = U * (W + .09) + .02 * np.sin(V * 13) * (np.abs(U) > .8); lembo(m, np.stack([x, y, z], -1)[::-1], .010, tinta=.5)
    ry = np.interp(u, u, y[-1]); a = np.linspace(0, 2 * np.pi, 9); m.rete(np.stack([np.stack([u * (W + .09), ry + .045 + .05 * np.sin(k) * (1 + .1 * np.sin(u * 7)), 0 * u + z[-1, 0] + .02 + .05 * np.cos(k)], -1) for k in a]), np.zeros((9, 17, 2)), 'tela', .45); [corda(m, [(s_ * (W + .10), y[j, 0 if s_ < 0 else -1] + .01, z[j, 0]), (s_ * (W + .085), Y + .30, z[j, 0] + .04), (s_ * (W + .075), Y + .16, z[j, 0] + .06)], .009) for s_ in (-1, 1) for j in (1, 5, 9)]
    c = A3(W + .03, Y + .20, L1_ + .07); m.tingi('#3a332c'); m.trave(c + A3(0, .16, -.06), c + A3(0, .16, .04), .014, .014, strato='ferro', smusso=0); m.tornio([(.055, 0), (.058, .012), (.045, .018)], 8, 'ferro', c - A3(0, .075, -.02)); m.tornio([(.062, 0), (.035, .035), (.010, .05), (.012, .075)], 8, 'ferro', c + A3(0, .055, .02)); [m.trave(c + A3(.045 * np.sin(k * 1.571), -.065, .02 + .045 * np.cos(k * 1.571)), c + A3(.045 * np.sin(k * 1.571), .06, .02 + .045 * np.cos(k * 1.571)), .008, .008, strato='ferro', smusso=0, testa=False) for k in range(4)]; m.mat = 'luce'; m.tingi('#ffb765'); m.tornio([(.030, 0), (.036, .05), (.028, .105)], 8, 'brace', c + A3(0, -.058, .02)); m.mat = 'cosa'; m.tingi()
    return m, dict(lato=1024, ao=.9)

def foglia(m, base, punta, su, larga, curva=0., n=6, tinta=.5, uvk=1.):
    """Una penna lunga: due facce, larga in mezzo, un po' arcuata."""
    b, p = A3(*base), A3(*punta); d = p - b; L = np.linalg.norm(d); d /= L; x = unit(np.cross(d, A3(*su))); y = np.cross(x, d); t = np.linspace(0, 1, n); w = larga * np.sin(np.pi * np.clip(t * .86 + .12, 0, 1)) ** .7; P = np.stack([b + d * L * t_ + y * curva * 4 * t_ * (1 - t_) + np.outer((-1, 0, 1), x) * w_ + np.outer((0, .25, 0), y) * w_ for t_, w_ in zip(t, w)]); uv = np.stack(np.broadcast_arrays(np.array([0, .5, 1.]) * larga * 6 * uvk, t[:, None] * L * 2.2 * uvk), -1); m.rete(P, uv, 'piuma', tinta); m.rete(P - y * .002, uv, 'piuma', tinta - .1, gira=True)
def gallina_nera():
    """La gallina nera: penne che danno sul verde e sul viola, cresta e bargigli rossi. Un corpo solo, con le ossa mosse dal gioco (gallina.ts)."""
    m = Cosa(77); a = np.linspace(0, 2 * np.pi, 15); t = np.linspace(0, 1, 15)
    ch = np.array([(-.150, .262, .012, .010), (-.140, .250, .045, .040), (-.105, .222, .078, .070), (-.05, .200, .098, .092), (.01, .196, .100, .098), (.065, .208, .090, .094), (.108, .238, .070, .076), (.130, .280, .050, .055), (.138, .318, .037, .040), (.142, .348, .030, .031), (.148, .372, .029, .030), (.158, .392, .028, .027), (.170, .404, .022, .020), (.180, .408, .012, .010), (.184, .409, .001, .001)]); q = np.linspace(0, len(ch) - 1, 21); Z, Y, W, H = (np.interp(q, np.arange(len(ch)), ch[:, k]) for k in range(4)); via = np.stack([0 * Z, Y, Z], -1); D = np.gradient(via, axis=0); D /= np.linalg.norm(D, axis=1)[:, None]; U = np.stack([0 * Z, D[:, 2], -D[:, 1]], -1)
    P = via[:, None] + np.sin(a)[None, :, None] * W[:, None, None] * A3(1, 0, 0) + np.cos(a)[None, :, None] * H[:, None, None] * U[:, None]; k = np.clip((q - 6) / 5, 0, 1)[:, None] * np.ones(15); col = hexa('#2a2c36') * (1 - k[..., None]) + hexa('#1f4a44') * k[..., None]; col = col + (hexa('#4a2f5c') - col) * (.45 * np.clip(np.cos(a), 0, 1)[None, :, None] * (1 - k[..., None])); col[-4:] = hexa('#7a2a22'); m.col = col.reshape(-1, 3); m.nodo = 'pelle'; lu = np.r_[0, np.cumsum(np.linalg.norm(np.diff(via, axis=0), axis=1))]; m.rete(P, np.stack(np.broadcast_arrays(a / 6.283 * 1.25, -lu[:, None] * 1.9), -1), 'piuma', .55); m.tingi()
    m.nodo = 'testa'; m.tingi('#c98f3a'); [m.spazza([(0, y, .176), (0, y - .001, .194), (0, y - .009 * k_, .212)], [(.0085, -.004), (.006, .006), (-.006, .006), (-.0085, -.004)], 'cuoio', scala=[1, .7, .08]) for y, k_ in ((.4085, .6), (.4015, .2))]
    m.tingi('#b3211a'); u = np.linspace(0, 1, 13); z = .188 - .072 * u; y0 = .424 - .034 * np.abs(u - .42) ** 1.5 - .008 * u; y1 = y0 + .010 + .026 * np.abs(np.sin(u * np.pi * 4.5)) * (1 - .35 * u) * np.clip(u * 9, 0, 1); [m.rete(np.stack([np.stack([0 * u + x, y0 - .006, z], -1), np.stack([0 * u + x * .7, y1, z - .006], -1)])[::1 if x > 0 else -1], np.zeros((2, 13, 2)), 'cuoio', .5) for x in (.0045, -.0045)]; m.rete(np.stack([np.stack([0 * u + x, y1, z - .006], -1) for x in (.0032, -.0032)]), np.zeros((2, 13, 2)), 'cuoio', .6)
    for s_ in (-1, 1): m.tingi('#b3211a'); palla(m, (s_ * .009, .383, .184), .011, 'cuoio', (.45, 1.45, .9), (6, 8)); palla(m, (s_ * .024, .398, .160), .010, 'cuoio', (.4, 1, 1.1), (5, 8)); m.tingi('#d98a24'); palla(m, (s_ * .0235, .409, .167), .0062, 'ambra', (.6, 1, 1), (5, 8)); m.tingi('#0c0a0a'); palla(m, (s_ * .0262, .409, .168), .0036, 'ambra', (.5, 1, 1), (5, 7))
    m.nodo = 'coda'; m.tingi('#24453f')
    for i, g in enumerate((-.62, -.36, -.14, .10, .32, .58, -.25, .22, .0)): L = (.17, .19, .205, .21, .19, .17, .13, .13, .15)[i]; m.tingi('#24453f' if i % 2 else '#3b2c4c'); foglia(m, (g * .045, .245 + .01 * (i > 5), -.115), (g * .135, .245 + L * .92, -.115 - L * (.62 if i < 6 else .40)), (0, .5, -1), .026, .022, tinta=.5)
    for s_, l in ((1, 'l'), (-1, 'r')):
        m.nodo = 'ala_' + l; g, h = np.meshgrid(np.linspace(0, 1, 9), np.linspace(-1, 1, 7)); z = .085 - .215 * g; w = .062 * np.sin(np.pi * np.clip(g * .80 + .16, 0, 1)) ** .6; y = .212 + .030 * g + h * w; x = s_ * (.092 + .014 * np.sin(np.pi * g) * (1 - .8 * h ** 2) - .030 * g ** 2 - .014 * np.clip(h, 0, 1) - .012 * np.clip(-h, 0, 1)); Pw = np.stack([x, y, z], -1); m.tingi('#262a35'); m.rete(Pw, np.stack([h * .12 + .5, g * .55], -1), 'piuma', .5, gira=s_ < 0); m.rete(Pw - A3(s_ * .006, 0, 0), np.stack([h * .12 + .5, g * .55], -1), 'piuma', .35, gira=s_ > 0)
        for i in range(4): m.tingi('#1f3f3c' if i % 2 else '#3b2c4c'); foglia(m, (s_ * .098, .225 - .017 * i, -.035), (s_ * .070, .250 - .026 * i, -.165 + .008 * i), (s_, .1, 0), .017, .006, n=5)
        m.nodo = 'zampa_' + l; x = s_ * .045; m.tingi('#262a35'); palla(m, (x, .150, .0), .040, 'piuma', (.85, 1.35, 1.0), (7, 9), .03, 3, 4.); m.tingi('#6a5a3c'); m.nodo = 'stinco_' + l; m.spazza([(x, .108, -.004), (x, .055, .004), (x, .014, .006)], [(.0075, 0), (.0038, .0065), (-.0038, .0065), (-.0075, 0), (-.0038, -.0065), (.0038, -.0065)], 'cuoio', su=(0, 0, 1), scala=[.95, .85, 1.05])
        for g, L in ((-.5, .058), (0, .068), (.5, .058), (3.14, .032)): d = A3(np.sin(g), 0, np.cos(g)); o = A3(x, .010, .006); m.spazza([o, o + d * L * .55 + A3(0, .003, 0), o + d * L - A3(0, .006, 0)], [(.0055, -.003), (0, .006), (-.0055, -.003)], 'cuoio', scala=[1, .9, .25])
    m.nodo = ''; m.tingi(); G = {'corpo': (None, (0, .19, .0)), 'collo': ('corpo', (0, .262, .118)), 'testa': ('collo', (0, .372, .148)), 'coda': ('corpo', (0, .245, -.115)), 'ala_l': ('corpo', (.088, .235, .070)), 'ala_r': ('corpo', (-.088, .235, .070)), 'zampa_l': ('corpo', (.045, .175, .0)), 'zampa_r': ('corpo', (-.045, .175, .0)), 'stinco_l': ('zampa_l', (.045, .108, -.004)), 'stinco_r': ('zampa_r', (-.045, .108, -.004))}
    def pelle(P): k = np.clip((P[:, 1] + 1.2 * P[:, 2] - .345) / .115, 0, 1); k = k * k * (3 - 2 * k); t = np.clip((P[:, 1] - .345) / .035, 0, 1) * (P[:, 2] > .08); return {'corpo': 1 - k, 'collo': k * (1 - t), 'testa': k * t}
    return m, dict(ao=.12, ossa=G, pelle=pelle, suolo=False)

# ------------------------------------------------------------------ mestieri: vene, erbe, pentola del falò
def roccia_viva(m, c, r, seme, sc=(1, 1, 1), n=(12, 18), tagli=16, **k):
    """Masso spaccato: una palla a cui si tagliano le facce, così gli spigoli sono veri e non tondi. Torna la funzione che, data una direzione, dice dov'è la superficie."""
    q = np.random.default_rng(seme); piani = [(unit(q.normal(0, 1, 3) * A3(1, .8, 1)), q.uniform(.56, .80)) for _ in range(tagli)]; gobbe = q.uniform(0, 6, 3)
    def dove(D):
        D = np.asarray(D, float); D = D / np.linalg.norm(D, axis=-1, keepdims=True); P = D * (1 + .05 * np.sin(D[..., :1] * 7 + gobbe[0]) * np.sin(D[..., 1:2] * 6 + gobbe[1]))
        for v, d in piani: P = P - np.maximum(P @ v - d, 0)[..., None] * v
        return P * r * np.array(sc) + A3(*c)
    b, a = np.meshgrid(np.linspace(-np.pi / 2, np.pi / 2, n[0]), np.linspace(0, 2 * np.pi, n[1] + 1), indexing='ij'); P = dove(np.stack([np.cos(b) * np.sin(a), np.sin(b), np.cos(b) * np.cos(a)], -1)); m.rete(P, np.stack([a * r * .55, -b * r * .7], -1), k.pop('strato', 'roccia'), **k); return dove
def cristallo(m, c, verso, l, r, lati=6, punta=.35, strato='ferro', giro=0.):
    """Prisma a punta, facce piatte."""
    v = unit(A3(*verso)); u = unit(np.cross(v, A3(.3, .2, 1))); w = np.cross(v, u); c = A3(*c)
    for i in range(lati):
        a0, a1 = [giro + j * 2 * np.pi / lati for j in (i, i + 1)]; e = [u * np.cos(t) * r + w * np.sin(t) * r for t in (a0, a1)]; q = [c + e[0], c + e[1], c + e[1] * .92 + v * l * (1 - punta), c + e[0] * .92 + v * l * (1 - punta), c + v * l]
        m.grezzo(q[:4], np.zeros((4, 2)), [[0, 1, 2, 3]], strato, .5 + .22 * np.cos(a0 * 2)); m.grezzo([q[3], q[2], q[4]], np.zeros((3, 2)), [[0, 1, 2]], strato, .62 + .22 * np.cos(a0 * 2))
def vena(tinte, forma, seme):
    """Roccia spaccata in due: nella spaccatura, lungo le crepe e ai piedi si vede il minerale, grande abbastanza da leggersi da lontano."""
    m = Cosa(seme); q = m.r; m.tingi('#a9a6a4'); A = roccia_viva(m, (-.40, .30, -.05), .60, seme, (.95, 1.22, .98), tinta=.46); B = roccia_viva(m, (.44, .20, -.02), .50, seme + 1, (.98, 1.12, 1.08), tinta=.42); roccia_viva(m, (.02, .12, -.34), .42, seme + 2, (1.3, 1.25, .8), (9, 14), tinta=.30)
    m.tingi('#8a8784'); [roccia_viva(m, (x, .03, z), r, seme + 5 + k, (1.2, .8, 1), (6, 9), 8, tinta=.38) for k, (x, z, r) in enumerate(((-.86, .32, .14), (.86, .42, .12), (.30, .64, .11), (-.38, .62, .09)))]
    m.mat = 'luce'; k_ = 0
    def pezzo(p, fuori, g):                                                           # un grumo di minerale che spunta da p verso 'fuori'
        nonlocal k_; k_ += 1; m.tingi(tinte[k_ * 3 % len(tinte)]); p = A3(*p)
        if forma == 'pepite': palla(m, p, g * .62, 'ferro', (1.1, .9, .95), (6, 9), .20, k_, tinta=.36 + .24 * q.random())
        elif forma == 'cubi': v = unit(A3(*fuori) + q.normal(0, .35, 3)); cristallo(m, p - v * g * .6, v, g * 2.0, g * .60, 4, .14, 'ferro', k_)
        else: [cristallo(m, p - A3(*fuori) * .05, unit(A3(*fuori) + q.normal(0, .38, 3) + A3(0, .25, 0)), g * q.uniform(2.4, 4.2), g * .40, 6, .32, 'ferro', k_ + j) for j in range(2)]
    # la bocca della spaccatura
    for k in range(13): t = k / 12; pezzo((-.02 + .09 * np.sin(k * 2.4) * (1.2 - t), .02 + .62 * t, .34 - .30 * t + .04 * np.cos(k * 1.7)), (np.sin(k * 2.4) * .4, .35 + .5 * t, .9 - .4 * t), q.uniform(.10, .15) * (1.15 - .35 * t))
    # le vene che attraversano i massi: nastri incassati, con qualche grumo sopra
    for dove, da, a_, cresta in ((A, (.95, -.1, .75), (-.75, .55, .75), .5), (A, (.8, .75, .45), (-.35, .15, 1), -.4), (B, (-.95, .1, .7), (.85, .35, .75), -.5), (B, (-.7, .7, .5), (.4, -.1, 1), .5)):
        t = np.linspace(0, 1, 9)[:, None]; D = A3(*da) * (1 - t) + A3(*a_) * t + A3(0, 1, 0) * (cresta * .30 * np.sin(np.pi * t) + .10 * np.sin(t * 17)); L = dove(D); m.tingi(tinte[0]); m.spazza(L - .026 * D / np.linalg.norm(D, axis=1, keepdims=True), [(.5, -.2), (.16, .42), (-.2, .36), (-.5, -.2)], 'ferro', su=unit(D[4]), scala=.075 * np.array([1.2, .9, 1.25, .8, 1.1, .7, .8, .45, .1]), tinta=.42)
        for i in (2, 5): pezzo(L[i], unit(D[i]), q.uniform(.055, .08))
    for x, y, z in ((.06, .03, .62), (-.15, .02, .68), (.44, .02, .60)): pezzo((x, y, z), (0, 1, .3), .07)
    return m, dict(ao=.7)
def vena_rame(): return vena(('#a04a22', '#b8623a', '#86391a', '#ad5228', '#3a8a74'), 'pepite', 31)
def vena_argento(): return vena(('#aeb9c6', '#c3ccd6', '#8f9cad', '#d5dbe2'), 'cubi', 32)
def vena_ferro_nero(): return vena(('#211f29', '#2d2a37', '#19171e', '#3a2632', '#7a1f1c'), 'lame', 37)

def foglia(m, p, giro, l, w, su=.6, cade=.9, c0='#2f5a28', c1='#6f9a45', righe=5, forma=.55, conca=.18, denti=0., torce=0.):
    """Foglia sola, a tre file, con la piega in mezzo: parte da p verso 'giro' (gradi), sale di 'su' e poi ricade."""
    t = np.linspace(0, 1, righe); g = np.radians(giro); d = A3(np.sin(g), 0, np.cos(g)); lato = A3(d[2], 0, -d[0]); ang = su - cade * t; pas = np.stack([np.cos(ang), np.sin(ang)], -1) * l / (righe - 1); pas[0] = 0; qv = np.cumsum(pas, 0); C = A3(*p) + qv[:, :1] * d + qv[:, 1:] * A3(0, 1, 0); W = w * np.sin(np.pi * np.clip(t, .0, 1) ** forma) + .12 * w * (1 - t); W = W * (1 + denti * np.where(np.arange(righe) % 2, 1, -1)); W[-1] = w * .02
    alto = conca * W[:, None] * A3(0, 1, 0); P = np.stack([C - lato * W[:, None] * .5 + alto, C, C + lato * W[:, None] * .5 + alto + torce * alto], 1); m.rete(P, np.zeros((righe, 3, 2)), 'carta', np.repeat(.42 + .2 * t, 3).reshape(righe, 3) + np.array([.07, -.10, .07])); m.C[-1] = np.repeat(hexa(c0) + (hexa(c1) - hexa(c0)) * t[:, None], 3, 0)
def stelo(m, via, r, col, lati=4): a = np.linspace(0, 2 * np.pi, lati + 1)[:-1]; m.tingi(col); m.spazza(via, np.stack([r * np.cos(a), r * np.sin(a)], -1), 'carta', su=(0, 0, 1), scala=np.linspace(1.2, .6, len(via)), tappi=False)
def erba():
    m = Cosa(41); m.mat = 'luce'; m.spingi(scala=1.28); return m, m.r
def erba_salvia_del_borgo():
    """Salvia: foglie ovali grigio verdi a coppie, spighe viola azzurre che escono dall'erba."""
    m, q = erba()
    for k in range(5):
        a = k * 90 + 8; R = .05 if k == 0 else .15; g = np.radians(a); b = A3(R * np.sin(g), 0, R * np.cos(g)); h = q.uniform(.56, .72) if k % 2 == 0 else q.uniform(.42, .54); piega = A3(np.sin(g), 0, np.cos(g)) * .16 * (k > 0); via = [b + piega * t ** 1.6 + A3(0, h * t, 0) for t in np.linspace(0, 1, 4)]; stelo(m, via, .007, '#6b7f58')
        for j in range(3): t = .10 + .17 * j; c = b + piega * t ** 1.6 + A3(0, h * t, 0); [foglia(m, c, a + 90 * j + s_ * 90, .19 - .035 * j, .080 - .012 * j, .75, .9, '#54704f', '#a9bf9a', 4, .7) for s_ in (-1, 1)]
        for j in range(5):
            t = .54 + .108 * j; c = b + piega * t ** 1.6 + A3(0, h * t, 0); m.tingi('#7a5fd6' if j < 3 else '#a99af0'); r = .038 * (1 - .13 * j); palla(m, c, r, 'carta', (1.15, .72, 1.15), (3, 6), .25, j + k, tinta=.62)
    return m, dict(lato=256, ao=.25, piega=80)
def erba_menta_di_fiume():
    """Menta: cespo fitto e basso, verde freddo, foglie seghettate a croce e pompon rosa chiaro in cima."""
    m, q = erba()
    for k in range(8):
        a = (k - 3) * 72 + q.uniform(-9, 9); R = .06 if k < 3 else .20; a = k * 120 if k < 3 else a; g = np.radians(a); b = A3(R * np.sin(g), 0, R * np.cos(g)); h = q.uniform(.44, .56) if k < 3 else q.uniform(.28, .42); fuori = A3(np.sin(g), 0, np.cos(g)) * .07; stelo(m, [b, b + fuori * .4 + A3(0, h * .5, 0), b + fuori + A3(0, h, 0)], .007, '#5d4a63')
        for j in range(3): t = .28 + .34 * j; c = b + fuori * t + A3(0, h * t, 0); [foglia(m, c, a + 90 * j + s_ * 90, .165 - .028 * j, .098 - .016 * j, .45, .8, '#185a3e', '#4fb07c', 4, .6, .22, .16) for s_ in (-1, 1)]
        if k < 6: m.tingi('#f3c3dc'); palla(m, b + fuori * 1.05 + A3(0, h + .022, 0), .030, 'carta', (1, 1.25, 1), (5, 7), .22, k, tinta=.7)
    return m, dict(lato=256, ao=.25, piega=80)
def erba_radice_di_giada():
    """La radice è il tesoro: grossa, verde giada, gonfia fuori dalla terra; sopra una corona di foglie larghe e un grappolo di bacche."""
    m, q = erba(); m.tingi('#2f9c6a'); palla(m, (0, .10, 0), .125, 'ambra', (1, 1.05, 1), (8, 12), .10, 3, tinta=.6)
    for k in range(5):
        a = k * 1.257 + .3; d = A3(np.sin(a), 0, np.cos(a)); m.tingi('#2a8a5e'); t = np.linspace(0, 2 * np.pi, 7)[:-1]; m.spazza([d * .07 + A3(0, .12, 0), d * .17 + A3(0, .105, 0), d * .25 + A3(0, .035, 0), d * .30 + A3(.03, -.03, 0)], np.stack([.038 * np.cos(t), .038 * np.sin(t)], -1), 'ambra', scala=[1.2, 1, .7, .35], tappi=False, tinta=.55)
    m.tingi('#7a5f42'); palla(m, (0, .215, 0), .055, 'carta', (1, .55, 1), (5, 8), .12, 5, tinta=.4)
    for k in range(8): foglia(m, (0, .22, 0), k * 45 + q.uniform(-8, 8), q.uniform(.34, .42) if k % 2 else .27, .150 if k % 2 else .11, 1.05 if k % 2 else 1.35, 1.5 if k % 2 else .9, '#18452f', '#4f9a5c', 6, .8, .16)
    stelo(m, [(0, .22, 0), (.01, .42, .01), (.03, .62, .02)], .008, '#6fae7c')
    for k in range(9): t = k / 8; m.tingi('#9ff5c8'); palla(m, (.03 + .034 * np.sin(k * 2.4) * (1 - .5 * t), .53 + .13 * t, .02 + .034 * np.cos(k * 2.4) * (1 - .5 * t)), .019, 'ambra', n=(4, 6), tinta=.75)
    return m, dict(lato=256, ao=.25, piega=80)
def erba_fior_di_brace():
    """Gigli di fuoco: petali arancio che si arricciano, cuore giallo acceso, foglie quasi nere."""
    m, q = erba()
    for k in range(9): foglia(m, (.03 * np.sin(k), 0, .03 * np.cos(k)), k * 40, q.uniform(.26, .38), .052, 1.05, 1.5, '#20231c', '#5a4a34', 5, .5)
    for x, z, h, a, r in ((.0, .02, .66, 20, 1.), (.13, -.06, .52, 100, .85), (-.12, -.04, .56, 250, .9), (.02, .14, .40, 10, .7)):
        g = np.radians(a); d = A3(np.sin(g), 0, np.cos(g)); c = A3(x, h, z); stelo(m, [(x * .3, 0, z * .3), (x * .8, h * .55, z * .8), c], .008, '#4b3b2c')
        for j in range(6): foglia(m, c, a + 60 * j, .155 * r, .066 * r, 1.25 if j % 2 else 1.0, 2.0 if j % 2 else 2.3, '#f08a18', '#c81f06', 5, .75, .20)
        m.tingi('#ffe27a'); palla(m, c + A3(0, .035 * r, 0), .024 * r, 'brace', (1, 1.4, 1), (5, 7), .1, 1, tinta=.9); [stelo(m, [c, c + A3(.03 * np.sin(j * 1.57 + g), .11 * r, .03 * np.cos(j * 1.57 + g))], .003, '#ffb347', 3) for j in range(4)]
    return m, dict(lato=256, ao=.25, piega=80)
def erba_muschio_lunare():
    """Muschio su un sasso: cuscini verde argento e steli sottili con una goccia di luce azzurra."""
    m, q = erba(); m.tingi('#7b7f86'); roccia_viva(m, (0, .09, 0), .25, 8, (1.15, .95, 1), (8, 12), 8, tinta=.32); C = []
    for k in range(11): a = k * 2.4; R = .055 * np.sqrt(k) * 1.15; y = .10 + .19 * np.sqrt(max(0, 1 - (R / .27) ** 2)); m.tingi(('#4a7a6c', '#64917a', '#3d6664')[k % 3]); r = q.uniform(.065, .10); palla(m, (R * np.sin(a), y, R * np.cos(a)), r, 'tela', (1.1, .62, 1.1), (5, 7), .10, k, tinta=.5); C.append((R * np.sin(a), y + r * .5, R * np.cos(a)))
    for k in range(13): x, y, z = C[k % 11]; x += q.uniform(-.03, .03); z += q.uniform(-.03, .03); h = q.uniform(.14, .30); via = [(x, y, z), (x * 1.15, y + h * .7, z * 1.15), (x * 1.35 + .02, y + h, z * 1.35)]; stelo(m, via, .004, '#a8d8d8', 3); m.tingi('#c9f4ff'); palla(m, via[-1], q.uniform(.015, .023), 'ambra', (1, 1.3, 1), (4, 5), tinta=.95)
    return m, dict(lato=256, ao=.25, piega=80)
def ramo(m, a, b, r0, r1, col, tinta=.5, lati=8, n=6, storto=.02, seme=0, cima=True):
    """Un ramo tondo con la corteccia per il lungo, appena storto e nodoso; 'cima' chiude i capi con il legno a vista."""
    q = np.random.default_rng(seme); a, b = A3(*a), A3(*b); L = np.linalg.norm(b - a); d = (b - a) / L; u = unit(np.cross(d, A3(0, 1, 0) if abs(d[1]) < .9 else A3(1, 0, 0))); v = np.cross(d, u); an = np.linspace(0, 2 * np.pi, lati + 1); f = q.uniform(0, 6, 4); P = []
    for t in np.linspace(0, 1, n): c = a + d * L * t + (u * np.sin(t * 7 + f[0]) + v * np.sin(t * 5 + f[1])) * storto * np.sin(np.pi * t); r = (r0 + (r1 - r0) * t) * (1 + .07 * np.sin(t * 13 + f[2])) * (1 + .07 * np.sin(2 * an + f[3]) + .04 * np.sin(3 * an + t * 5)); P.append(c + np.outer(np.cos(an) * r, u) + np.outer(np.sin(an) * r, v))
    P = np.array(P); m.tingi(col); m.rete(P, np.stack(np.meshgrid(an * r0, np.linspace(0, L, n)), -1), 'corteccia', tinta)
    if cima:
        for i, e in ((0, -1), (-1, 1)): c = P[i].mean(0); m.grezzo(np.vstack([c, P[i]]), np.vstack([[0, 0], np.stack([np.cos(an) * r0, np.sin(an) * r0], -1)]), [[0, 2 + k, 1 + k] if e < 0 else [0, 1 + k, 2 + k] for k in range(lati)], 'legno', tinta)
    return P
def falo():
    """La pentola di chi cucina: sta sopra il fuoco che c'è già nella valle. Treppiede legato in cima, catena, paiolo di ferro col manico e il mestolo."""
    m = Cosa(71); cima = A3(0, 1.62, 0)
    for k in range(3): a = k * 2.094 + .5; d = A3(np.sin(a), 0, np.cos(a)); ramo(m, d * 1.06 - A3(0, .05, 0), cima - d * .16 + A3(0, .10 + .03 * k, 0), .036, .024, '#a8906f', .5, 6, 6, .022, k + 3)
    for k in range(10):                                                               # il cerchio di sassi, scuriti dal lato del fuoco
        a = k * .628 + .10 * np.sin(k * 5); r = .60 + .03 * np.sin(k * 3); g = m.r.uniform(.105, .150); m.tingi(('#b3a896', '#9c9284', '#c0b5a2')[k % 3]); palla(m, (r * np.sin(a), g * .52, r * np.cos(a)), g, 'pietra' if 'pietra' in MATERIE else 'fango', (1.18, .78, .95), (5, 7), .19, 40 + k, tinta=.42)
    m.tingi('#2a2522'); palla(m, (0, -.012, 0), .40, 'fango', (1, .10, 1), (4, 11), .10, 9, tinta=.18)      # il letto di cenere
    for k in range(5):                                                                 # i ceppi: corteccia bruciata e screpolata, la punta nel cuore del fuoco rossa di brace
        a = k * 1.257 + .35; d = A3(np.sin(a), 0, np.cos(a)); g = A3(np.cos(a), 0, -np.sin(a)) * .05 * (-1) ** k; p0, p1 = d * .50 + g + A3(0, .045, 0), d * .02 - g + A3(0, .23 + .02 * (k % 2), 0); ramo(m, p0, p1, .052 - .004 * (k % 3), .040, '#6d625b', .16, 7, 4, .012, 20 + k)
        m.mat = 'luce'; m.tingi('#ff6a1c')
        for j in range(2): t = .60 + .22 * j; c = p0 + (p1 - p0) * t; w = a + 1.57 + (j - 1) * .5; l = A3(np.sin(w), 0, np.cos(w)) * .5 + A3(0, .8, 0); palla(m, c + unit(l) * .036, .020 + .004 * j, 'brace', (1.1, .55, 1.1), (4, 6), .2, k * 7 + j)
        m.mat = 'cosa'
    for k in range(3): corda(m, anello(cima - A3(0, .05 * k - .02, 0), .070 + .012 * k, n=11), .014)
    for k in range(6): corda(m, anello(cima - A3(0, .13 + .075 * k, 0), .030, (1, 0, 0) if k % 2 else (0, 0, 1), 9, scala=(1, 1.3)), .007, '#4a4643', 4)
    m.tingi('#4b4744'); y = .72; m.tornio([(0, y), (.13, y + .012), (.215, y + .075), (.235, y + .16), (.205, y + .245), (.225, y + .27), (.205, y + .272), (.185, y + .245), (.19, y + .215)], 18, 'ferro', tinta=.42, tappo=False); m.tingi('#b8702c'); m.tornio([(.192, y + .212), (.10, y + .220), (0, y + .216)], 14, 'fango', tinta=.55, tappo=False)
    for k in range(7): a = k * 2.4; m.tingi(('#d98a3a', '#8fae4a', '#e8d3a0')[k % 3]); palla(m, (.11 * np.sin(a) * (k / 7) ** .5 * 1.3, y + .222, .11 * np.cos(a) * (k / 7) ** .5 * 1.3), .026, 'fango', (1.2, .6, 1), (4, 7), .2, k, tinta=.6)
    t = np.linspace(-1.35, 1.35, 11); corda(m, np.stack([.222 * np.sin(t) / np.sin(1.35), y + .20 + .27 * (np.cos(t) - np.cos(1.35)) / (1 - np.cos(1.35)), 0 * t], -1), .009, '#4a4643', 5); m.tingi('#c9a878'); m.trave((.06, y + .20, .05), (.21, y + .55, .15), .022, .022, strato='legno', smusso=.3, tinta=.6)
    m.mat = 'luce'; m.tingi('#ff7a26'); m.tornio([(0, y - .004), (.128, y + .008), (.205, y + .062)], 14, 'ferro', tinta=.5, tappo=False); m.mat = 'cosa'; m.tingi()     # il fondo del paiolo prende la luce del fuoco
    for g_, (w, l) in enumerate(((1.545, 1.30), (3.64, 1.12))):                        # due tronchi per sedersi in gruppo: corteccia sotto, seduta spianata con l'accetta
        c = A3(np.sin(w), 0, np.cos(w)) * 1.78; u = A3(np.cos(w), 0, -np.sin(w)); f_ = A3(np.sin(w), 0, np.cos(w)); r = .200 - .015 * g_; an = np.linspace(-.92, np.pi + .92, 15); tt = np.linspace(-.5, .5, 9); q = m.r
        gonfia = 1 + .05 * np.sin(tt * 9 + g_) + .03 * np.sin(tt * 23); P = np.array([[c + u * t * l + f_ * (np.cos(a_) * r * k * (1 + .04 * np.sin(3 * a_ + t * 4))) + A3(0, r * .46 - np.sin(a_) * r * k * (1 + .03 * np.sin(5 * a_)), 0) for a_ in an] for t, k in zip(tt, gonfia)])
        m.tingi('#94785c'); m.rete(P, np.stack(np.meshgrid(an * r, tt * l), -1)[..., ::1], 'corteccia', .5); m.tingi('#c2ad8a'); top = np.stack([P[:, 0], P[:, 0] * .5 + P[:, -1] * .5 + A3(0, .004, 0), P[:, -1]], 1); m.rete(top, np.stack(np.meshgrid(np.array([0, .16, .32]), tt * l), -1), 'legno', .55, gira=True)
        for e, i in ((-1, 0), (1, -1)): ce = P[i].mean(0) + u * e * .012; m.grezzo(np.vstack([ce, P[i]]), np.vstack([[0, 0], np.stack([np.cos(an) * r, np.sin(an) * r], -1)]), [[0, 1 + k, 2 + k] if e > 0 else [0, 2 + k, 1 + k] for k in range(14)] + ([[0, 15, 1]] if e > 0 else [[0, 1, 15]]), 'legno', .62)
        for e in (-1, 1): p = c + u * e * l * .34 + f_ * r * .92; m.tingi('#8d8478'); palla(m, p + A3(0, .035, 0), .075, 'ferro', (1.2, .7, 1), (5, 8), .16, g_ * 2 + e + 1, tinta=.5)    # sassi che lo tengono fermo
    m.tingi(); return m, dict(ao=.5, lato=1024)

def cova():
    """Il nido accanto all'Allevatrice: un cesto intrecciato su un ceppo basso, paglia, e un uovo per ognuna delle quattro rarità dei famigli."""
    m = Cosa(83); q = m.r
    m.tingi('#8d7355'); m.tornio([(0, .0), (.40, .0), (.33, .10), (.30, .30), (.315, .40)], 16, 'corteccia', tinta=.42, tappo=False); m.tingi('#c2a77e'); m.tornio([(.315, .40), (.16, .412), (0, .408)], 16, 'legno', tinta=.55, tappo=False)
    for k in range(4): a = k * 1.6 + .5; m.tingi('#8d7355'); m.trave((.27 * np.sin(a), .10, .27 * np.cos(a)), (.52 * np.sin(a), -.03, .52 * np.cos(a)), .13, .12, strato='corteccia', smusso=.4, tinta=.4)      # le radici del ceppo
    y0, H = .40, .23; raggio = lambda t: .27 + .15 * np.sin(t * 1.35)
    m.tingi('#4a3622'); m.tornio([(raggio(t) - .022, y0 + H * t) for t in np.linspace(0, 1, 6)], 24, 'tela', tinta=.3, tappo=False)      # il buio dietro all'intreccio
    n = 22
    for j in range(8):                                                                  # giri di vimini che passano davanti e dietro alle stecche
        t = (j + .5) / 8; a = np.linspace(0, 2 * np.pi, n * 2 + 1); r = raggio(t) + .013 * np.cos(a * n / 2 * 2 + np.pi * j) ; corda(m, np.stack([r * np.sin(a), 0 * a + y0 + H * t, r * np.cos(a)], -1), .0165, ('#a8804a', '#94703f', '#b98f56')[j % 3], 5)
    for k in range(n // 2 * 2): a = k * 2 * np.pi / n; corda(m, np.array([[raggio(t) * np.sin(a), y0 + H * t, raggio(t) * np.cos(a)] for t in np.linspace(0, 1, 4)]), .011, '#7d5d33', 4)
    for g in range(3): a = np.linspace(0, 2 * np.pi, 49); r = raggio(1) + .016 * np.cos(a * 9 + g * 2.094); corda(m, np.stack([r * np.sin(a), y0 + H + .012 + .016 * np.sin(a * 9 + g * 2.094), r * np.cos(a)], -1), .019, ('#b98f56', '#a8804a', '#94703f')[g], 5)      # l'orlo a treccia
    m.tingi('#a98a4c'); palla(m, (0, y0 + H - .065, 0), .36, 'paglia', (1, .16, 1), (6, 20), .05, 3, tinta=.4)
    for k in range(34): a = k * 2.399; r = .33 * ((k + .5) / 34) ** .5; ciuffo(m, (r * np.sin(a), y0 + H - .025, r * np.cos(a)), (np.sin(a + 1.2), .35 + .5 * (r > .27), np.cos(a + 1.2)), .17, 7, k, ('#d2b065', '#bf9a50', '#e0c27c')[k % 3], .5, .005)
    for (x, z, g, col, mac, gi) in ((-.135, .10, .112, '#ece4d2', '#9a7a55', .20), (.145, .115, .120, '#8f5fd0', '#e6d0ff', -.25), (.115, -.135, .126, '#e0527a', '#ffd9b0', .15), (-.12, -.135, .138, '#e88a2c', '#fff0b8', -.12)):
        c = A3(x, y0 + H + g * .72, z); su = unit(A3(gi, 1, .35 * gi + .10 * np.sign(z))); L = unit(np.cross(su, A3(0, 0, 1))); F = np.cross(L, su); b, a = np.meshgrid(np.linspace(-np.pi / 2, np.pi / 2, 13), np.linspace(0, 2 * np.pi, 21), indexing='ij')
        def pelle(b, a, alza=0.): h = np.sin(b); r = (g + alza) * np.cos(b) * (1 - .17 * h); return c + (r * np.sin(a))[..., None] * L + ((g * 1.32 + alza) * h)[..., None] * su + (r * np.cos(a))[..., None] * F
        m.tingi(col); m.rete(pelle(b, a), np.stack([a, b], -1) * g, 'ambra' if col != '#ece4d2' else 'carta', .62)
        for k in range(22):                                                             # macchie: più fitte in basso, piccole in alto
            h = q.uniform(-.7, 1.25); w = q.uniform(0, 6.28); e = q.uniform(.05, .15) * (1.25 - .5 * h); t_ = np.linspace(0, 2 * np.pi, 8)[:-1]; e_ = e * (1 + .3 * np.sin(t_ * 2 + k)); P = np.vstack([pelle(np.array([h]), np.array([w]), .0022), pelle(h + e_ * np.sin(t_), w + e_ * np.cos(t_) / max(np.cos(h), .3), .0016)])
            m.tingi(mac); m.grezzo(P, np.zeros((8, 2)), [[0, 1 + i, 1 + (i + 1) % 7] for i in range(7)], 'carta', .6)
        for k in range(9): w = k * .698; d = np.sin(w) * L + np.cos(w) * F; ciuffo(m, c - su * g * .62 + d * g * .95, d + A3(0, .5, 0), .10, 5, k + int(g * 1e4), '#d2b065', .4, .0045)      # sta affondato nella paglia
    for k in range(6): a = k * 1.05 + .3; ciuffo(m, (.47 * np.sin(a), .02, .47 * np.cos(a)), (np.sin(a), .1, np.cos(a)), .16, 5, 90 + k, '#c9a558', .6, .005)
    m.tingi(); return m, dict(ao=.4, lato=512)

COSE = dict(cova=cova, gallina_nera=gallina_nera, bancarella_stoffe=bancarella_stoffe, cassa=cassa, ceppo=ceppo, resina=resina, traccia=traccia, bastone=bastone, biglietto=biglietto, indizio=indizio, manichino=manichino, carro=carro, vena_rame=vena_rame, vena_argento=vena_argento, vena_ferro_nero=vena_ferro_nero, erba_salvia_del_borgo=erba_salvia_del_borgo, erba_menta_di_fiume=erba_menta_di_fiume, erba_radice_di_giada=erba_radice_di_giada, erba_fior_di_brace=erba_fior_di_brace, erba_muschio_lunare=erba_muschio_lunare, falo=falo)

# ------------------------------------------------------------------ cottura
def cuoci(nome, tex, lav, prova=False):
    import bpy
    kit.pulisci(); sc = bpy.context.scene; m, opz = COSE[nome](); lato = opz.get('lato', 512); ob = kit.in_blender(m, nome, ao=False, piega=opz.get('piega', 38)); me = ob.data; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
    C = np.vstack(m.C); c = me.color_attributes.new('tinge', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.c_[C, np.ones(len(C))].astype('f4').ravel()); Fi = np.vstack(m.F); strato = np.rint(np.vstack(m.Q)[Fi[:, 0], 2]).astype(int)
    # posto nel quadro: ogni faccia una volta sola, in proporzione alla sua grandezza
    uv = me.uv_layers.new(name='quadro'); me.uv_layers.active = uv; bpy.context.view_layer.objects.active = ob; ob.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.0, area_weight=.0, correct_aspect=False, scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin_method='FRACTION', margin=2.5 / lato, rotate=True, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    im = {k: bpy.data.images.new(k, lato, lato, float_buffer=False) for k in ('bc', 'n', 'orm', 'ao')}; [setattr(im[k].colorspace_settings, 'name', 'Non-Color') for k in ('n', 'orm', 'ao')]
    mats = []; uso = {}
    for q in sorted(set(strato)):
        mt = bpy.data.materials.new(MATERIE[q]); mt.use_nodes = True; T = mt.node_tree; N, K = T.nodes, T.links; N.clear(); out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); bs = N.new('ShaderNodeBsdfPrincipled'); ti = N.new('ShaderNodeVertexColor'); ti.layer_name = 'tinge'; da = N.new('ShaderNodeVertexColor'); da.layer_name = '_dati'; sep = N.new('ShaderNodeSeparateColor'); K.new(da.outputs['Color'], sep.inputs[0])
        def mat(op, a, b=None, c_=None):
            x = N.new('ShaderNodeMath'); x.operation = op
            for i, v in enumerate((a, b, c_)):
                if v is not None: x.inputs[i].default_value = v if isinstance(v, (int, float)) else 0; not isinstance(v, (int, float)) and K.new(v, x.inputs[i])
            return x.outputs[0]
        def per(a, b): x = N.new('ShaderNodeVectorMath'); x.operation = 'MULTIPLY'; K.new(a, x.inputs[0]); K.new(b, x.inputs[1]) if not isinstance(b, tuple) else setattr(x.inputs[1], 'default_value', b); return x.outputs[0]
        nome_m = MATERIE[q]; tono = mat('MULTIPLY_ADD', sep.outputs[1], 1.1, .45); met = 0.
        if nome_m in FATTE:
            co = N.new('ShaderNodeTexCoord').outputs['Object']; ru = lambda s_, d=6, sq=(1, 1, 1): (lambda t, mp: (K.new(co, mp.inputs[0]), setattr(mp.inputs['Scale'], 'default_value', sq), K.new(mp.outputs[0], t.inputs['Vector']), setattr(t.inputs['Scale'], 'default_value', s_), setattr(t.inputs['Detail'], 'default_value', d), t.outputs[0])[-1])(N.new('ShaderNodeTexNoise'), N.new('ShaderNodeMapping'))
            A, B, rug, met, alto = dict(tela=(.55, .45, .92, 0, .0035), cuoio=(.7, .4, .62, 0, .003), ferro=(.75, .5, .42, 1., .002), ambra=(.3, .3, .16, 0, .0), carta=(.5, .25, .9, 0, .001), paglia=(.9, .5, .85, 0, .003), brace=(.5, .4, .8, 0, .0), fango=(1., .7, .85, 0, .008), vetro=(.1, .1, .1, 0, 0))[nome_m]
            g1, g2 = ru(9), ru(70 if nome_m != 'paglia' else 40, 3, (1, 9, 1) if nome_m == 'paglia' else (1, 1, 1)); macchia = mat('ADD', mat('MULTIPLY', mat('SUBTRACT', g1, .5), A), mat('MULTIPLY', mat('SUBTRACT', g2, .5), B)); tono = mat('MULTIPLY', tono, mat('MAXIMUM', mat('ADD', macchia, 1.), .2)); col = ti.outputs['Color']; h = mat('ADD', mat('MULTIPLY', g2, .7), mat('MULTIPLY', g1, 1.6)); bu = N.new('ShaderNodeBump'); bu.inputs['Distance'].default_value = alto; K.new(h, bu.inputs['Height']); alto and K.new(bu.outputs[0], bs.inputs['Normal']); rv = mat('ADD', mat('MULTIPLY', mat('SUBTRACT', g1, .5), .25), rug)
        else:
            u0 = N.new('ShaderNodeUVMap'); u0.uv_map = 'UVMap'; I = [N.new('ShaderNodeTexImage') for _ in 'bn']; [K.new(u0.outputs[0], i.inputs[0]) for i in I]; I[0].image = bpy.data.images.load(f'{lav if nome_m == "piuma" else tex}/{nome_m}_bc.png', check_existing=True); I[1].image = bpy.data.images.load(f'{lav if nome_m == "piuma" else tex}/{nome_m}_n.png', check_existing=True); I[1].image.colorspace_settings.name = 'Non-Color'; I[1].image.alpha_mode = 'CHANNEL_PACKED'; col = per(I[0].outputs[0], ti.outputs['Color']); s2 = N.new('ShaderNodeSeparateColor'); K.new(I[1].outputs[0], s2.inputs[0]); rv = s2.outputs[2]
            cm = N.new('ShaderNodeCombineColor'); K.new(s2.outputs[0], cm.inputs[0]); K.new(s2.outputs[1], cm.inputs[1]); cm.inputs[2].default_value = 1; nm = N.new('ShaderNodeNormalMap'); nm.uv_map = 'UVMap'; nm.inputs['Strength'].default_value = .9; K.new(cm.outputs[0], nm.inputs['Color']); K.new(nm.outputs[0], bs.inputs['Normal'])
        cb = N.new('ShaderNodeCombineXYZ'); [K.new(tono, cb.inputs[i]) for i in range(3)]; bc = per(col, cb.outputs[0]); orm = N.new('ShaderNodeCombineXYZ'); orm.inputs[0].default_value = 1; K.new(rv, orm.inputs[1]); orm.inputs[2].default_value = met; tg = N.new('ShaderNodeTexImage'); N.active = tg; uso[q] = (K, em, bs, out, bc, orm.outputs[0], tg); mats.append(mt); me.materials.append(mt)
    idx = {q: i for i, q in enumerate(sorted(set(strato)))}; me.polygons.foreach_set('material_index', np.array([idx[q] for q in strato], 'i4'))
    def passo(k, tipo, campioni, **altro):
        for K, em, bs, out, bc, orm, tg in uso.values(): tg.image = im[k]; em_ = tipo == 'EMIT'; K.new({'bc': bc, 'orm': orm}.get(k, bc), em.inputs[0]); K.new((em if em_ else bs).outputs[0], out.inputs[0])
        sc.cycles.samples = campioni; bpy.ops.object.bake(type=tipo, margin=6, use_clear=True, **altro)
    passo('bc', 'EMIT', 4); passo('orm', 'EMIT', 4); passo('n', 'NORMAL', 4); gm = bpy.data.meshes.new('suolo'); gm.from_pydata([(-9, -9, -.004), (9, -9, -.004), (9, 9, -.004), (-9, 9, -.004)], [], [(0, 1, 2, 3)]); g = bpy.data.objects.new('suolo', gm); sc.collection.objects.link(g); sc.world = bpy.data.worlds.new('m'); sc.world.light_settings.distance = opz.get('ao', .6); passo('ao', 'AO', 48)
    px = {k: np.array(i.pixels[:], 'f4').reshape(lato, lato, 4) for k, i in im.items()}; ao = np.clip(.10 + .90 * px['ao'][..., 0], 0, 1); px['orm'][..., 0] = ao; px['bc'][..., :3] *= (.55 + .45 * ao)[..., None]
    from PIL import Image
    s8 = lambda a: (np.clip(a[::-1], 0, 1) * 255 + .5).astype('u1'); Image.fromarray(s8(px['bc'][..., :3])).save(f'{lav}/{nome}_bc.png'); [Image.fromarray(s8(px[k][..., :3])).save(f'{lav}/{nome}_{k}.png') for k in ('n', 'orm')]
    # per il gioco: pochi materiali con il loro nome, un nodo per ogni pezzo che si muove
    me.uv_layers.remove(me.uv_layers['UVMap']); me.materials.clear(); gruppi = sorted(set(m.M)); ossa = opz.get('ossa')
    if ossa:                                                                            # chi si muove: un corpo solo, le ossa le gira il gioco
        P = np.vstack(m.P); peso = {k: np.zeros(len(P)) for k in ossa}; di = np.empty(len(P), object); [di.__setitem__(Fi[k][Fi[k] >= 0], b) for k, (_, b) in enumerate(m.M)]
        for k in ossa: peso[k][di == k] = 1
        w = opz['pelle'](P)
        for k in w: peso[k][di == 'pelle'] = w[k][di == 'pelle']
        ar = bpy.data.objects.new('ossa', bpy.data.armatures.new('ossa')); sc.collection.objects.link(ar); bpy.context.view_layer.objects.active = ar; bpy.ops.object.mode_set(mode='EDIT'); E = ar.data.edit_bones
        for k, (su, (x, y, z)) in ossa.items(): b = E.new(k); b.head = (x, -z, y); b.tail = (x, -z, y + .05); b.parent = E[su] if su else None
        bpy.ops.object.mode_set(mode='OBJECT'); ob.parent = ar; ob.modifiers.new('a', 'ARMATURE').object = ar
        for k, v in peso.items(): g_ = ob.vertex_groups.new(name=k); [g_.add([int(i)], float(v[i]), 'REPLACE') for i in np.where(v > 1e-3)[0]]
        gruppi = sorted({(a, '') for a, _ in gruppi})
    nomi_m = sorted({a for a, _ in gruppi}); [me.materials.append(bpy.data.materials.new(n)) for n in nomi_m]; me.polygons.foreach_set('material_index', np.array([nomi_m.index(a) for a, _ in m.M], 'i4')); nodi = sorted({b for _, b in gruppi}); [me.color_attributes.remove(a) for a in list(me.color_attributes)]; fatti = [ob, ar] if ossa else [ob]
    if len(nodi) > 1:
        import bmesh
        for n in nodi[1:]: o = ob.copy(); o.data = me.copy(); o.name = n; sc.collection.objects.link(o); fatti.append(o)
        for o, n in zip(list(fatti), nodi):
            b = bmesh.new(); b.from_mesh(o.data); b.faces.ensure_lookup_table(); bmesh.ops.delete(b, geom=[b.faces[k] for k, (_, q) in enumerate(m.M) if q != n], context='FACES'); b.to_mesh(o.data); b.free()
            if n: v = np.empty(len(o.data.vertices) * 3, 'f4'); o.data.vertices.foreach_get('co', v); v = v.reshape(-1, 3); c0 = (v.max(0) + v.min(0)) / 2; o.data.vertices.foreach_set('co', (v - c0).ravel()); o.location = c0      # il pezzo ruota attorno al proprio centro
    for o in sc.objects: o.select_set(o in fatti)
    bpy.ops.export_scene.gltf(filepath=f'{lav}/{nome}.glb', export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_materials='EXPORT', export_tangents=False); print(nome, 'cotta', flush=True)

if __name__ == '__main__':
    tex, lav = os.path.abspath(argomenti[0]), os.path.abspath(argomenti[1]); os.makedirs(lav, exist_ok=True); disegna_piume(lav)
    for n in argomenti[2:] or COSE: cuoci(n, tex, lav)
