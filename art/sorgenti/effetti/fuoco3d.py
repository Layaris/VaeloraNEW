"""Fuoco e fumo veri per le abilità: due simulazioni in tre dimensioni (scoppio e fiamma che sale), illuminate dal sole e guardate di fronte.
Una tavola di 8 x 4 riquadri: i primi 16 lo scoppio, gli altri 16 la fiamma, che ricomincia senza salto. Rosso = calore visto attraverso il fumo, verde = quanto copre, blu = quanta luce del sole riceve il fumo.
I colori li mette lo shader (effetti/magia.ts). Niente immagini esterne: nasce tutto da questi conti.
  python fuoco3d.py uscita.png [lato della griglia] [lato del riquadro] [scoppio|fiamma|tutto]"""
import sys, time
import numpy as np
from scipy import fft
from scipy.ndimage import map_coordinates, gaussian_filter, affine_transform, zoom
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
N = int(sys.argv[2]) if len(sys.argv) > 2 else 96; LATO = int(sys.argv[3]) if len(sys.argv) > 3 else 192; CHE = sys.argv[4] if len(sys.argv) > 4 else 'tutto'; F = np.float32; K = N / 96
Z, Y, X = np.meshgrid(*[np.arange(N, dtype=F)] * 3, indexing='ij'); c = N / 2; k1 = fft.fftfreq(N).astype(F); kr = fft.rfftfreq(N).astype(F); kz, ky, kx = k1[:, None, None], k1[None, :, None], kr[None, None, :]; k2 = kx * kx + ky * ky + kz * kz; k2[0, 0, 0] = 1
gruppo = ThreadPoolExecutor(4); insieme = lambda f, L: list(gruppo.map(f, L))
def rumore(s, semi):
    r = np.random.default_rng(semi); a = 0
    for i in range(3): b = gaussian_filter(r.standard_normal((N,) * 3, dtype=F), max(.6, s * K / 2 ** i), mode='wrap'); a = a + b / b.std() * .55 ** i
    return (a / a.std()).astype(F)
def turbine(s, semi):          # un campo che gira su se stesso senza comprimere
    a, b, d = [rumore(s, semi + j) for j in range(3)]; g = lambda f, x: np.gradient(f, axis=x); w, v, u = g(b, 2) - g(a, 1), g(a, 0) - g(d, 2), g(d, 1) - g(b, 0); k = np.sqrt((u * u + v * v + w * w).mean()); return [u / k, v / k, w / k]
def porta(q, V, dt=1., netto=False):
    P = [Z - dt * V[2], Y - dt * V[1], X - dt * V[0]]; f = map_coordinates(q, P, order=1, mode='constant')
    if not netto: return f
    b = map_coordinates(f, [Z + dt * V[2], Y + dt * V[1], X + dt * V[0]], order=1, mode='constant'); g = f + .5 * (q - b); i = [np.clip(p, 0, N - 1).astype(np.int32) for p in P]; j = [np.minimum(a + 1, N - 1) for a in i]; A = [q[i[0], i[1], i[2]], q[j[0], j[1], j[2]], q[j[0], i[1], i[2]], q[i[0], j[1], i[2]], q[i[0], i[1], j[2]]]; return np.clip(g, np.minimum.reduce(A + [f]), np.maximum.reduce(A + [f]))
def chiudi(V, div=None):
    H = [fft.rfftn(v, workers=4) for v in V]; d = kx * H[0] + ky * H[1] + kz * H[2]
    if div is not None: d = d - fft.rfftn(div, workers=4) / (2j * np.pi)
    d = d / k2; return [fft.irfftn(h - k * d, s=(N,) * 3, workers=4).astype(F) for h, k in zip(H, (kx, ky, kz))]
def riccioli(V, e):
    u, v, w = V; g = lambda f, x: np.gradient(f, axis=x); ox, oy, oz = insieme(lambda f: f(), [lambda: g(w, 1) - g(v, 0), lambda: g(u, 0) - g(w, 2), lambda: g(v, 2) - g(u, 1)]); m = np.sqrt(ox * ox + oy * oy + oz * oz); nz, ny, nx = np.gradient(m); l = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-4; nx, ny, nz = nx / l, ny / l, nz / l
    return [u + e * (ny * oz - nz * oy), v + e * (nz * ox - nx * oz), w + e * (nx * oy - ny * ox)]
# ------------------------------------------------ luce
L = np.array([.62, -.52, .58]); L = (L / np.linalg.norm(L))[::-1]          # verso il sole, in (z, y, x): da destra, dall'alto, un poco davanti
a1 = L; a2 = np.cross(L, [0, 1, 0]); a2 /= np.linalg.norm(a2); a3 = np.cross(a1, a2); RL = np.array([a1, a2, a3]); ce = np.full(3, (N - 1) / 2)
def ombra(S):                  # quanto sole arriva in ogni punto: si gira il volume col sole in alto, si somma, si rigira
    R = affine_transform(S, RL.T, ce - RL.T @ ce, order=1); T = np.cumsum(R[::-1], 0)[::-1] - R * .5; return np.exp(-affine_transform(T, RL, ce - RL @ ce, order=1))
def guarda(T, D, denso=.16, brace=.30, vela=.05):
    """dal volume al quadro: davanti è y = 0"""
    S = np.clip(D, 0, None) * denso / K; q = np.clip(T, 0, None); E = np.clip(q - .10, 0, None) ** 1.25 * brace / K; st = S + E * vela; Tr = np.exp(-(np.cumsum(st, 1) - st * .5)); luce = ombra(S); cielo = np.exp(-(np.cumsum(S[::-1], 0)[::-1]) * .6)
    vicino = gaussian_filter(np.clip(q - .3, 0, None), 5 * K) * .55; f = S * Tr; al = 1 - np.exp(-st.sum(1)); lum = ((luce * .80 + cielo * .26) * f).sum(1) / np.maximum(f.sum(1), 1e-3); cal = (E * Tr).sum(1) + (vicino * f).sum(1) * 1.1
    return [z[::-1] for z in (cal, al, lum)]
def scoppio():
    r = np.sqrt((X - c) ** 2 + (Y - c) ** 2 + (Z - c * .86) ** 2); n1, n2 = rumore(7, 1), rumore(3.4, 5); R = 8.6 * K * (1 + .20 * n1); T = np.clip((R - r) / (3 * K) + .5, 0, 1) * (1.35 + .3 * n2); D = T * .30
    g = 1 + .75 * n1 * .6 + .35 * n2; V = [g * 4.6 * K * np.exp(-(r / (13 * K)) ** 2) * (q - o) / (r + 3 * K) for q, o in ((X, c), (Y, c), (Z, c * .86))]; V[2] += 1.0 * K * np.exp(-(r / (12 * K)) ** 2); tur = turbine(5, 20), turbine(2.6, 40); tieni = [1, 3, 6, 9, 12, 16, 20, 25, 30, 36, 43, 51, 60, 70, 81, 92]; out = []
    for i in range(93):
        s = np.exp(-i / 11); pieno = (D > .03) | (T > .05); div = (.34 * s * np.clip(T, 0, 1.2) * np.clip(1 + .7 * np.roll(n2, i, 0), .1, 3)).astype(F); V[2] = V[2] + .055 * K * np.clip(T, 0, 1.3) - .004 * K * D
        for j, a in ((0, .34 * s + .035), (1, .26 * s + .03)): d = np.roll(tur[j], (3 * i, 2 * i), (1, 2)) if i % 2 else tur[j]; V = [v + a * K * t * pieno for v, t in zip(V, tur[j])]
        V = chiudi(riccioli(V, .34), div); T, D, *V = insieme(lambda q: porta(q[0], V, 1, q[1]), [(T, True), (D, True)] + [(v, False) for v in V]); brucia = np.clip(T, 0, .9) * .055; T = np.clip(T - .012 - .030 * T, 0, 2); D = np.clip(D + brucia * 1.5, 0, 1.7) * (.992 if i < 45 else .978); V = [v * .975 for v in V]
        if i in tieni: out.append(guarda(T, D, denso=.20)); print('scoppio', i, round(time.time() - t0), flush=True)
    return out
def fiamma():
    r = np.hypot(X - c, Y - c); T = np.zeros((N,) * 3, F); D = T.copy(); V = [T.copy() for _ in range(3)]; tur = turbine(4, 60), turbine(2.2, 80); out = []; base = 7 * K; passi = 40 + 24 * 4
    for i in range(passi):
        a = np.arctan2(Y - c, X - c); bordo = 15 * K * (1 + .16 * np.sin(3 * a + i * .13) + .12 * np.sin(5 * a - i * .21) + .08 * np.sin(9 * a + i * .3)); w = np.clip((bordo - r) / (4 * K) + .5, 0, 1) * np.exp(-((Z - base) / (2.6 * K)) ** 2) * (.75 + .5 * np.sin(X / K * .55 + i * .23) * np.sin(Y / K * .5 - i * .19)); T = np.maximum(T, w * 1.35); V[2] = V[2] + .175 * K * np.clip(T, 0, 1.3)
        pieno = (T > .04); k = np.roll(np.arange(1), 0); V = [v + (.10 * np.roll(t, -int(i * 1.6), 0) + .08 * np.roll(q, -int(i * 2.1), 0)) * K * pieno for v, t, q in zip(V, *tur)]
        V = chiudi(riccioli(V, .30)); T, D, *V = insieme(lambda q: porta(q[0], V, 1, q[1]), [(T, True), (D, True)] + [(v, False) for v in V]); D = np.clip(D + np.clip(T, 0, .8) * .010, 0, 1) * .96; T = np.clip(T - .0125 - .016 * T, 0, 2); V = [v * .985 for v in V]
        if i >= 40 and (i - 40) % 4 == 0: out.append(guarda(T, D, denso=.10, brace=.15)); print('fiamma', i, round(time.time() - t0), flush=True)
    # 24 quadri: gli ultimi 8 si sciolgono nei primi 8, così il giro non salta
    return [[(1 - (j / 8)) * out[16 + j][q] + (j / 8) * out[j][q] if j < 8 else out[j][q] for q in range(3)] for j in range(16)]
t0 = time.time(); A = (scoppio() if CHE != 'fiamma' else [[np.zeros((N, N))] * 3] * 16) + (fiamma() if CHE != 'scoppio' else [[np.zeros((N, N))] * 3] * 16); tav = np.zeros((4 * LATO, 8 * LATO, 3), np.uint8); q = np.abs((np.arange(LATO) + .5) / LATO * 2 - 1); m = np.clip((1 - np.maximum(q[:, None], q[None, :])) / .10, 0, 1); m = m * m * (3 - 2 * m)
for i, (cal, al, lum) in enumerate(A):
    y, x = (i // 8) * LATO, (i % 8) * LATO; g = lambda f: np.clip(zoom(f, LATO / N, order=3 if LATO > N else 1), 0, None)[:LATO, :LATO]; sm = gaussian_filter(lum * al, 3) / np.maximum(gaussian_filter(al, 3), 1e-3); lum = np.where(al > .02, lum, sm)      # fuori dal fumo la luce continua: niente orli neri
    for j, f in enumerate((1 - np.exp(-g(cal) * 1.0), g(al), g(lum))): tav[y:y + LATO, x:x + LATO, j] = np.clip(f * (m if j < 2 else 1), 0, 1) * 255
np.save(sys.argv[1] + '.npy', np.array([[np.asarray(z, F) for z in a] for a in A])); Image.fromarray(tav).save(sys.argv[1])
