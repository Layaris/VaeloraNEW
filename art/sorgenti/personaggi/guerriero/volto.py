"""Volto del Guerriero: la testa di base si deforma finché occhi, naso, bocca, mandibola e mento cadono dove stanno nel ritaglio di Daniele;
poi il ritaglio si proietta di fronte (e il profilo di lato), con i capelli dipinti tolti dalla fronte."""
import functools, math
import numpy as np
from geo import *
import foto, disegni
SCALA, ALZA = .83, V(0, -.004, .013)           # nella tavola la figura è alta 7,6 teste: la testa di base è troppo grande e il collo corto
KV, KP, ZO = 3307 / 5, 2867 / 9, 1.7449      # pixel per metro sul volto e sul profilo; quota degli occhi
#            nostro (x, z)        tavola (x, z)
MIRE = [((.0342, 1.7449), (.0390, 1.7449)), ((.0214, 1.7446), (.0221, 1.7405)), ((.0457, 1.7449), (.0535, 1.7462)), ((.0332, 1.7485), (.0385, 1.7506)), ((.0332, 1.7413), (.0385, 1.7396)),
        ((0, 1.6946), (0, 1.6850)), ((.0138, 1.7017), (.0178, 1.6905)), ((0, 1.7030), (0, 1.6935)), ((0, 1.7300), (0, 1.7280)), ((.0100, 1.7200), (.0095, 1.7130)), ((0, 1.7449), (0, 1.7449)),
        ((0, 1.6678), (0, 1.6620)), ((.0229, 1.6670), (.0268, 1.6620)), ((0, 1.6735), (0, 1.6696)), ((0, 1.6550), (0, 1.6500)), ((0, 1.6176), (0, 1.6176)), ((.021, 1.6200), (.0150, 1.6190)), ((.0406, 1.6297), (.0300, 1.6290)), ((.056, 1.640), (.0440, 1.6420)), ((.0675, 1.667), (.0590, 1.6640)), ((.0723, 1.695), (.0680, 1.6900)), ((.0745, 1.745), (.0735, 1.7450)),
        ((.093, 1.753), (.093, 1.757)), ((.090, 1.700), (.088, 1.703)), ((.072, 1.785), (.072, 1.785)), ((.066, 1.82), (.066, 1.82)), ((0, 1.86), (0, 1.86)), ((0, 1.80), (0, 1.80)), ((.045, 1.80), (.045, 1.80)), ((.055, 1.600), (.057, 1.600)), ((0, 1.585), (0, 1.585)), ((.063, 1.565), (.063, 1.565)), ((.12, 1.60), (.12, 1.60)), ((.12, 1.80), (.12, 1.80))]
@functools.lru_cache(None)
def _tps():
    a = [m for m in MIRE] + [((-s[0], s[1]), (-d[0], d[1])) for s, d in MIRE if s[0] > 0]; S, D = np.array([x[0] for x in a]), np.array([x[1] for x in a]); n = len(S); U = lambda r2: np.where(r2 > 1e-12, r2 * np.log(np.maximum(r2, 1e-12)), 0); K = U(((S[:, None] - S[None]) ** 2).sum(-1)) + np.eye(n) * 1e-7; P = np.c_[np.ones(n), S]; L = np.block([[K, P], [P.T, np.zeros((3, 3))]]); w = np.linalg.solve(L, np.r_[D - S, np.zeros((3, 2))]); return S, w, U
def sposta(P):
    S, w, U = _tps(); Q = P[:, [0, 2]]; K = U(((Q[:, None] - S[None]) ** 2).sum(-1)); return np.c_[K, np.ones(len(Q)), Q] @ w
def modella(P):
    """P (n,3): quota e larghezza dalle mire, profondità dal profilo (naso e arcate più in fuori, mento appena più indietro)."""
    P = P.copy(); f = liscio(.035, -.045, P[:, 1]) * liscio(1.555, 1.60, P[:, 2]); d = sposta(P); P[:, 0] += d[:, 0] * f; P[:, 2] += d[:, 1] * f; x, z = np.abs(P[:, 0]), P[:, 2]; g = lambda cx, sx, cz, sz: np.exp(-((x - cx) / sx) ** 2 - ((z - cz) / sz) ** 2); fr = liscio(-.06, -.10, P[:, 1])
    P[:, 1] += fr * (-.0075 * g(0, .013, 1.698, .016) - .0045 * g(0, .010, 1.722, .018) - .0070 * g(.028, .030, 1.7615, .0085) - .0035 * g(0, .012, 1.752, .010) + .0030 * g(0, .022, 1.622, .014) - .0025 * g(.052, .013, 1.716, .013) + .0040 * g(.046, .014, 1.680, .016))
    return P
def scala(P, w, ph): return P + (ph + (P - ph) * SCALA + ALZA - P) * np.asarray(w)[:, None]
def disfa(P, ph): return ph + (P - ph - ALZA) / SCALA
def occhio(v):
    """Globo più grande e un filo più indietro, così la palpebra lo copre come nella tavola."""
    c = (v.max(0) + v.min(0)) / 2; r = (v.max(0) - v.min(0)).max() / 2; d = sposta(c[None])[0]; n = V(c[0] + d[0], 0, c[2] + d[1]); R = r * 1.16; n[1] = c[1] + (R - r) + .0012; return n + (v - c) * 1.16, n, R
# ------------------------------------------------------------------ pittura
def _riempi(im, tieni, fonte):
    """Fuori da 'tieni' il colore nasce solo dalla pelle chiara ('fonte'), sfumando da vicino a lontano."""
    W = fonte.astype(float); P = im * W[..., None]; num = den = 0
    for k, s in enumerate((1.5, 3, 6, 12, 24, 48)): g = 6.0 ** -k; num = num + disegni.sfoca(P, s) * g; den = den + disegni.sfoca(W, s) * g
    A = num / np.maximum(den, 1e-6)[..., None]; m = np.clip(disegni.sfoca(tieni.astype(float), 1.0) * 1.6 - .5, 0, 1)[..., None]; return A * (1 - m) + im * m
@functools.lru_cache(None)
def senza_capelli(nome):
    """Fronte, tempie e basette senza le ciocche dipinte: solo pelle, sopracciglia e occhi."""
    im = disegni.bozza(nome); h, w = im.shape[:2]; y, x = np.mgrid[0:h, 0:w]; L = disegni.lum(im); pel = (L > .36) & (im[..., 0] - im[..., 2] > .13)
    e = pel.copy()
    for _ in range(2): e[1:] &= pel[:-1]; e[:-1] &= pel[1:]; e[:, 1:] &= pel[:, :-1]; e[:, :-1] &= pel[:, 1:]; pel = e.copy()
    if nome == 'volto':
        X, Y = x * 5, y * 5; cima = np.interp(X, [300, 330, 360, 430, 515, 545, 597, 680, 740, 768], [484, 466, 452, 470, 512, 534, 512, 464, 450, 462]); tieni = (Y > cima) & (540 - X < np.interp(Y, [470, 560, 742, 818, 880, 930, 965], [235, 262, 245, 212, 162, 104, 55])) & (X - 540 < np.interp(Y, [470, 560, 640, 742, 818, 880, 930, 965], [212, 210, 204, 186, 150, 110, 72, 40])); tieni &= ~((X < 335) & (Y < 640) & (L < .33))
    else:
        X, Y = (x - 40) * 9, (y - 15) * 9; tieni = (X > np.interp(Y, [620, 700, 960], [520, 440, 420])) & (Y > 640) & (Y < np.interp(X, [420, 560, 650], [800, 900, 930])) & (X < np.interp(Y, [560, 640, 745, 770, 830, 950], [680, 690, 700, 700, 690, 640])); tieni |= (X > 318) & (X < 410) & (Y > 508) & (Y < 678)
    fonte = pel & (L > .42) & ((np.abs(X - 540) < 200) & (Y < 940) if nome == 'volto' else (X > 440) & (X < 720) & (Y > 600) & (Y < 900)); return _riempi(im, tieni, fonte)
@functools.lru_cache(None)
def viso(nome):
    """Zona della pelle del volto (dove i capelli dipinti non devono arrivare), con le sopracciglia dentro."""
    im = disegni.bozza(nome); h, w = im.shape[:2]; y, x = np.mgrid[0:h, 0:w]; X, Y = x * 5, y * 5
    if nome == 'volto': cima = np.interp(X, [250, 300, 330, 360, 430, 515, 545, 597, 680, 740, 768, 800, 835], [540, 500, 476, 466, 474, 520, 536, 514, 470, 452, 456, 480, 520]); return (Y > cima) & (X > 268) & (X < 835)
    X, Y = (x - 40) * 9, (y - 15) * 9; return (X > np.interp(Y, [540, 600, 680, 960], [690, 640, 560, 430])) & (Y > 540)
@functools.lru_cache(None)
def chioma(nome):
    """(colori, maschera) dei soli capelli dipinti, ingranditi tre volte: fuori dalla massa i colori si allungano dai capelli vicini."""
    im = disegni.bozza(nome); h, w = im.shape[:2]; L = disegni.lum(im); ro = im[..., 0] - im[..., 2]; m = (L < .40) & (ro < .06 + .34 * L); m &= ~viso(nome) if nome != 'retro' else True
    if nome != 'volto': m &= foto.figura(nome)[0]
    pieno = disegni.sfoca(m.astype(float), .6) > .55; lim = {'volto': 160, 'profilo': 118, 'retro': 97}[nome]; pieno[lim:] = False
    C = _riempi(im, pieno, pieno); k = 3; C = np.stack([disegni.ridim(C[..., i], h * k, w * k) for i in range(3)], -1); return np.clip(C + (C - disegni.sfoca(C, 2.5)) * .6, 0, 1), np.clip(disegni.ridim(disegni.sfoca(m.astype(float), .5), h * k, w * k), 0, 1)
def leggi_chioma(nome, X, Y):
    C, m = chioma(nome); h, w = m.shape; im = np.dstack([C, m]); X = np.clip(X * 3 + 1, 0, w - 1.01); Y = np.clip(Y * 3 + 1, 0, h - 1.01); a, b = X.astype(int), Y.astype(int); fx, fy = (X - a)[..., None], (Y - b)[..., None]; q = im[b, a] * (1 - fx) * (1 - fy) + im[b, a + 1] * fx * (1 - fy) + im[b + 1, a] * (1 - fx) * fy + im[b + 1, a + 1] * fx * fy; return q[..., :3], q[..., 3]
@functools.lru_cache(None)
def grande(nome): b = senza_capelli(nome); h, w = b.shape[:2]; return np.clip(np.stack([disegni.ridim(b[..., i], h * 3, w * 3) for i in range(3)], -1), 0, 1)
def leggi(nome, X, Y):
    im = grande(nome); h, w = im.shape[:2]; X = np.clip(X * 3 + 1, 0, w - 1.01); Y = np.clip(Y * 3 + 1, 0, h - 1.01); a, b = X.astype(int), Y.astype(int); fx, fy = (X - a)[..., None], (Y - b)[..., None]; return im[b, a] * (1 - fx) * (1 - fy) + im[b, a + 1] * fx * (1 - fy) + im[b + 1, a] * (1 - fx) * fy + im[b + 1, a + 1] * fx * fy
def proietta(P, N, yo):
    """Colore dal ritaglio del volto e dal profilo. yo: quanto è avanti l'occhio (y)."""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; Y = (544 / 5) + (ZO - z) * KV; F = leggi('volto', 108 + x * KV, Y); S = leggi('profilo', 40 + 680 / 9 - (y - yo) * KP, 15 + 585 / 9 + (ZO - z) * KP); w = np.clip(-N[..., 1] * 1.6 - .25, 0, 1) * liscio(.070, .058, np.abs(x)); return F, S, w
