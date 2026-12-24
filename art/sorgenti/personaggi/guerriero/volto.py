"""Volto del Guerriero: la testa di base si deforma finché occhi, naso, bocca, mandibola e mento cadono dove stanno nella tavola di Daniele (solo misure: la pittura è nostra, in pittura.py)."""
import functools, math
import numpy as np
from geo import *
SCALA, ALZA = V(.878, .84, .855), V(0, -.004, .004)           # nella tavola la figura è alta 7,6 teste: la testa di base è troppo grande e il collo corto
GLOBO = 1.18
ZO = 1.7449      # quota degli occhi
#            nostro (x, z)        tavola (x, z)
MIRE = [((.0342, 1.7449), (.0402, 1.7462)), ((.0214, 1.7446), (.0252, 1.7432)), ((.0457, 1.7449), (.0565, 1.7462)), ((.0332, 1.7485), (.0400, 1.7512)), ((.0332, 1.7413), (.0400, 1.7367)),
        ((0, 1.6946), (0, 1.6850)), ((.0138, 1.7017), (.0168, 1.6915)), ((0, 1.7030), (0, 1.6935)), ((0, 1.7300), (0, 1.7280)), ((.0100, 1.7200), (.0070, 1.7140)), ((0, 1.7449), (0, 1.7449)),
        ((0, 1.6678), (0, 1.6604)), ((.0229, 1.6670), (.0276, 1.6660)), ((0, 1.6735), (0, 1.6708)), ((.0120, 1.6728), (.0130, 1.6694)), ((0, 1.6550), (0, 1.6502)), ((0, 1.6176), (0, 1.6138)), ((.021, 1.6200), (.0174, 1.6160)), ((.0406, 1.6297), (.0256, 1.6272)), ((.056, 1.640), (.0334, 1.6410)), ((.0675, 1.667), (.0610, 1.6620)), ((.0723, 1.695), (.0702, 1.6880)), ((.0745, 1.745), (.0735, 1.7450)),
        ((.093, 1.753), (.100, 1.752)), ((.090, 1.700), (.094, 1.700)), ((.072, 1.785), (.072, 1.785)), ((.066, 1.82), (.066, 1.82)), ((0, 1.86), (0, 1.86)), ((0, 1.80), (0, 1.80)), ((.045, 1.80), (.045, 1.80)), ((.055, 1.600), (.057, 1.600)), ((0, 1.585), (0, 1.585)), ((.063, 1.565), (.063, 1.565)), ((.12, 1.60), (.12, 1.60)), ((.12, 1.80), (.12, 1.80))]
@functools.lru_cache(None)
def _tps():
    a = [m for m in MIRE] + [((-s[0], s[1]), (-d[0], d[1])) for s, d in MIRE if s[0] > 0]; S, D = np.array([x[0] for x in a]), np.array([x[1] for x in a]); n = len(S); U = lambda r2: np.where(r2 > 1e-12, r2 * np.log(np.maximum(r2, 1e-12)), 0); K = U(((S[:, None] - S[None]) ** 2).sum(-1)) + np.eye(n) * 1e-7; P = np.c_[np.ones(n), S]; L = np.block([[K, P], [P.T, np.zeros((3, 3))]]); w = np.linalg.solve(L, np.r_[D - S, np.zeros((3, 2))]); return S, w, U
def sposta(P):
    S, w, U = _tps(); Q = P[:, [0, 2]]; K = U(((Q[:, None] - S[None]) ** 2).sum(-1)); return np.c_[K, np.ones(len(Q)), Q] @ w
def modella(P):
    """P (n,3): quota e larghezza dalle mire, profondità dal profilo (naso e arcate più in fuori, mento appena più indietro)."""
    P = P.copy(); f = liscio(.035, -.045, P[:, 1]) * liscio(1.555, 1.60, P[:, 2]); d = sposta(P); P[:, 0] += d[:, 0] * f; P[:, 2] += d[:, 1] * f; x, z = np.abs(P[:, 0]), P[:, 2]; g = lambda cx, sx, cz, sz: np.exp(-((x - cx) / sx) ** 2 - ((z - cz) / sz) ** 2); fr = liscio(-.06, -.10, P[:, 1]); t = np.clip(((x - .060) * -.026 + (z - 1.703) * -.034) / (.026 ** 2 + .034 ** 2), 0, 1); piano = np.exp(-((x - .060 + .026 * t) ** 2 + (z - 1.703 + .034 * t) ** 2) / .0095 ** 2) * (1 - .45 * t)      # il piano che rientra dallo zigomo all'angolo della bocca
    P[:, 1] += fr * (-.0085 * g(0, .0105, 1.698, .015) - .0056 * g(0, .0062, 1.722, .026) - .0085 * g(.024, .030, 1.7600, .0080) - .0035 * g(0, .012, 1.752, .010) + (-.0050) * g(0, .024, 1.621, .013) - .0056 * g(.052, .013, 1.717, .010) + .0060 * piano - .0026 * g(0, .017, 1.6692, .0036) - .0016 * g(.0165, .0050, 1.6950, .0060))
    P[:, 0] -= np.sign(P[:, 0]) * fr * .0022 * piano; P[:, 0] *= 1 - .12 * fr * np.exp(-(x / .012) ** 2 - ((z - 1.699) / .010) ** 2)
    return P
def scala(P, w, ph): return P + (ph + (P - ph) * SCALA + ALZA - P) * np.asarray(w)[:, None]
def disfa(P, ph): return ph + (P - ph - ALZA) / SCALA
def occhio(v):
    """Globo più grande e un filo più indietro, così la palpebra lo copre come nella tavola."""
    c = (v.max(0) + v.min(0)) / 2; r = (v.max(0) - v.min(0)).max() / 2; d = sposta(c[None])[0]; n = V(c[0] + d[0], 0, c[2] + d[1]); R = r * GLOBO; n[1] = c[1] + (R - r) + .0012; return n + (v - c) * GLOBO, n, R
