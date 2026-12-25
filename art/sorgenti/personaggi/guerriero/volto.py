"""Volto del Guerriero: la testa di base si deforma finché occhi, naso, bocca, mandibola e mento cadono dove stanno nella tavola di Daniele (solo misure: la pittura è nostra, in pittura.py)."""
import functools, math
import numpy as np
from geo import *
SCALA, ALZA = V(.878, .84, .855), V(0, -.004, .004)           # nella tavola la figura è alta 7,6 teste: la testa di base è troppo grande e il collo corto
GLOBO = 1.18
ZO = 1.7449      # quota degli occhi
#            nostro (x, z)        tavola (x, z)
MIRE = [((.0342, 1.7449), (.0402, 1.7462)), ((.0214, 1.7446), (.0247, 1.7430)), ((.0457, 1.7449), (.0576, 1.7463)), ((.0332, 1.7485), (.0400, 1.7496)), ((.0332, 1.7413), (.0400, 1.7400)),
        ((0, 1.6946), (0, 1.6865)), ((.0138, 1.7017), (.0172, 1.6930)), ((0, 1.7030), (0, 1.6950)), ((0, 1.7300), (0, 1.7280)), ((.0100, 1.7200), (.0070, 1.7140)), ((0, 1.7449), (0, 1.7449)),
        ((0, 1.6678), (0, 1.6574)), ((.0229, 1.6670), (.0276, 1.6630)), ((0, 1.6735), (0, 1.6678)), ((.0120, 1.6728), (.0130, 1.6664)), ((0, 1.6550), (0, 1.6472)), ((0, 1.6176), (0, 1.6146)), ((.021, 1.6200), (.0212, 1.6166)), ((.0406, 1.6297), (.0305, 1.6266)), ((.056, 1.640), (.0392, 1.6392)), ((.0675, 1.667), (.0645, 1.6590)), ((.0723, 1.695), (.0710, 1.6880)), ((.0745, 1.745), (.0735, 1.7450)),
        ((.093, 1.753), (.100, 1.752)), ((.090, 1.700), (.094, 1.700)), ((.072, 1.785), (.072, 1.785)), ((.066, 1.82), (.066, 1.82)), ((0, 1.86), (0, 1.86)), ((0, 1.80), (0, 1.80)), ((.045, 1.80), (.045, 1.80)), ((.055, 1.600), (.057, 1.600)), ((0, 1.585), (0, 1.585)), ((.063, 1.565), (.063, 1.565)), ((.12, 1.60), (.12, 1.60)), ((.12, 1.80), (.12, 1.80))]
@functools.lru_cache(None)
def _tps():
    a = [m for m in MIRE] + [((-s[0], s[1]), (-d[0], d[1])) for s, d in MIRE if s[0] > 0]; S, D = np.array([x[0] for x in a]), np.array([x[1] for x in a]); n = len(S); U = lambda r2: np.where(r2 > 1e-12, r2 * np.log(np.maximum(r2, 1e-12)), 0); K = U(((S[:, None] - S[None]) ** 2).sum(-1)) + np.eye(n) * 1e-7; P = np.c_[np.ones(n), S]; L = np.block([[K, P], [P.T, np.zeros((3, 3))]]); w = np.linalg.solve(L, np.r_[D - S, np.zeros((3, 2))]); return S, w, U
def sposta(P):
    S, w, U = _tps(); Q = P[:, [0, 2]]; K = U(((Q[:, None] - S[None]) ** 2).sum(-1)); return np.c_[K, np.ones(len(Q)), Q] @ w
def modella(P):
    """P (n,3): quota e larghezza dalle mire, profondità dal profilo (naso e arcate più in fuori, mento appena più indietro)."""
    P = P.copy(); f = liscio(.035, -.045, P[:, 1]) * liscio(1.555, 1.60, P[:, 2]); d = sposta(P); P[:, 0] += d[:, 0] * f; P[:, 2] += d[:, 1] * f; x, z = np.abs(P[:, 0]), P[:, 2]; g = lambda cx, sx, cz, sz: np.exp(-((x - cx) / sx) ** 2 - ((z - cz) / sz) ** 2); fr = liscio(-.06, -.10, P[:, 1]); t = np.clip(((x - .060) * -.026 + (z - 1.703) * -.034) / (.026 ** 2 + .034 ** 2), 0, 1); piano = np.exp(-((x - .060 + .026 * t) ** 2 + (z - 1.703 + .034 * t) ** 2) / .0095 ** 2) * (1 - .45 * t)      # il piano che rientra dallo zigomo all'angolo della bocca
    P[:, 1] += fr * (-.0058 * g(0, .0105, 1.6990, .014) - .0082 * g(0, .0052, 1.725, .026) - .0085 * g(.024, .030, 1.7585, .0080) - .0058 * g(0, .012, 1.750, .013) + .0012 * g(0, .030, 1.618, .016) - .0066 * g(.053, .016, 1.716, .0130) + .0024 * piano - .0012 * g(0, .017, 1.6662, .0036) - .0030 * g(0, .0130, 1.6578, .0032) - .0034 * g(.0050, .0105, 1.6694, .0026) + .0008 * g(0, .024, 1.6638, .0012) + .0018 * g(.0275, .0042, 1.6645, .0045) - .0016 * g(.0165, .0050, 1.6965, .0060) + .0014 * g(0, .016, 1.6500, .0036))
    P[:, 0] *= 1 - .12 * fr * np.exp(-(x / .012) ** 2 - ((z - 1.699) / .010) ** 2)
    x, z = np.abs(P[:, 0]), P[:, 2]; P[:, 2] += fr * .0004 * np.exp(-((x - .027) / .0085) ** 2 - ((z - 1.6642) / .0085) ** 2)      # angoli appena in su: di più, sotto il sole, sembrava che sorridesse
    P[:, 2] += fr * .0011 * np.exp(-(P[:, 0] / .012) ** 2 - ((P[:, 2] - 1.6630) / .0060) ** 2)      # la linea della bocca è quasi dritta, come nella tavola
    P[:, 1] -= .30 * np.maximum(P[:, 1] - .016, 0) * liscio(1.640, 1.700, P[:, 2])      # nuca meno profonda: i capelli la seguono
    return stringi(P)
# parte bassa del viso, misurata nel gioco contro la tavola: bocca e mento salgono, la mandibola va dritta dallo spigolo al mento
GIU = [0, 1.585, 1.6067, 1.6586, 1.6867, 1.7158, 1.7449], [0, 1.585, 1.6149, 1.6620, 1.6896, 1.7168, 1.7449]
LATO = [1.600, 1.6067, 1.6140, 1.6237, 1.6334, 1.6431, 1.6528, 1.6673, 1.6819, 1.6964]
STRETTA, LARGA = [0, .0004, .0008, .0070, .0106, .0100, .0080, .0036, .0012, 0], [.0145, .0150, .0270, .0430, .0553, .0610, .0667, .0705, .0720, .0733]
def _entra(x, z): return np.interp(z, LATO, STRETTA) * liscio(.48, 1.0, np.abs(x) / np.interp(z, LATO, LARGA))
def stringi(P):
    x, y, z = P[:, 0].copy(), P[:, 1], P[:, 2].copy(); f = liscio(.02, -.03, y) * (z < 1.7449); P[:, 0] = x - np.sign(x) * _entra(x, z) * f; P[:, 2] = z + (np.interp(z, *GIU) - z) * f; return P
def allarga(x, y, z):
    """Il contrario di stringi: la pittura resta nelle misure di prima e segue la carne."""
    f = liscio(.02, -.03, y) * (z < 1.7449); z0 = z + (np.interp(z, GIU[1], GIU[0]) - z) * f; x0 = x
    for _ in range(16): x0 = x + np.sign(x) * _entra(x0, z0) * f
    return x0, z0
def scala(P, w, ph): return P + (ph + (P - ph) * SCALA + ALZA - P) * np.asarray(w)[:, None]
def disfa(P, ph): return ph + (P - ph - ALZA) / SCALA
def occhio(v):
    """Globo più grande e un filo più indietro, così la palpebra lo copre come nella tavola."""
    c = (v.max(0) + v.min(0)) / 2; r = (v.max(0) - v.min(0)).max() / 2; d = sposta(c[None])[0]; n = V(c[0] + d[0], 0, c[2] + d[1]); R = r * GLOBO; n[1] = c[1] + (R - r) + .0012; return n + (v - c) * GLOBO, n, R
