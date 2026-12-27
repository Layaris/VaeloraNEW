"""Fuoco e fumo veri per le magie: due simulazioni piane di un fluido (scoppio e pennacchio), messe in una tavola di 32 riquadri da 256 punti.
Rosso = calore, verde = fumo. I colori li mette lo shader (effetti/magia.ts). Niente immagini esterne: nasce tutto da questi conti.
  python fluido.py uscita.png"""
import sys
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from PIL import Image
N = 256; rng = np.random.default_rng(7); Y, X = np.mgrid[0:N, 0:N].astype(np.float32); kx = np.fft.fftfreq(N)[None, :]; ky = np.fft.fftfreq(N)[:, None]; k2 = kx * kx + ky * ky; k2[0, 0] = 1
def rumore(s, semi=0):
    a = np.zeros((N, N), np.float32); r = np.random.default_rng(semi)
    for i, g in enumerate((s, s / 2, s / 4)): b = gaussian_filter(r.standard_normal((N, N)), g, mode='wrap'); a += b / b.std() * .5 ** i
    return (a / a.std()).astype(np.float32)
def porta(f, u, v, dt): return map_coordinates(f, [Y - dt * v, X - dt * u], order=1, mode='constant')
def chiudi(u, v, div=0):      # toglie la parte che comprime; div = quanto spinge in fuori
    fu, fv = np.fft.fft2(u), np.fft.fft2(v); d = (kx * fu + ky * fv - np.fft.fft2(div) / (2j * np.pi)) / k2 if not np.isscalar(div) else (kx * fu + ky * fv) / k2
    return np.fft.ifft2(fu - kx * d).real.astype(np.float32), np.fft.ifft2(fv - ky * d).real.astype(np.float32)
def riccioli(u, v, e):
    w = np.gradient(v, axis=1) - np.gradient(u, axis=0); g = np.abs(w); gy, gx = np.gradient(gaussian_filter(g, 1.)); l = np.hypot(gx, gy) + 1e-4; return u + e * (gy / l) * w, v - e * (gx / l) * w
def scoppio():
    c = N / 2; r = np.hypot(X - c, Y - c); an = np.arctan2(Y - c, X - c); raggi = sum(np.cos(k * an + rng.uniform(0, 6.28)) * a for k, a in ((5, .5), (9, .6), (14, .5), (23, .4)))
    T = np.clip(1.5 - r / 24 + .45 * rumore(5, 1), 0, 1.4) * (r < 40); D = T.copy(); u = np.zeros((N, N), np.float32); v = u.copy(); out = []; n = rumore(9, 2); P = np.exp(-(r / 26) ** 2)
    f = P * (1 + .55 * raggi) * 13; u += f * (X - c) / (r + 6) * 1.5; v += f * (Y - c) / (r + 6) * 1.5; tenuti = [2, 5, 8, 12, 16, 21, 26, 32, 38, 45, 53, 62, 72, 84, 98, 114]
    for i in range(115):
        div = .46 * np.exp(-i / 8) * np.clip(T, 0, 1) * np.clip(1 + .9 * n, 0, 3); v -= .012 * T; u += .35 * np.exp(-i / 20) * rumore(9, 40 + i // 4) * (D > .05); v += .35 * np.exp(-i / 20) * rumore(9, 90 + i // 4) * (D > .05); u, v = riccioli(u, v, .62); u, v = chiudi(u, v, div); u, v = porta(u, u, v, 1) * .985, porta(v, u, v, 1) * .985
        T, D = porta(T, u, v, 1), porta(D, u, v, 1); T = np.clip(T - .0045 - .012 * T, 0, 2); D = np.clip(D * .992 - .0022 * (1 + n), 0, 2)
        if i in tenuti: out.append((T.copy(), D.copy()))
    return out
def pennacchio():
    T = np.zeros((N, N), np.float32); D = T.copy(); u = T.copy(); v = T.copy(); out = []; c = N / 2; base = N - 26
    for i in range(260):
        w = np.exp(-((X - c - 10 * np.sin(i * .11)) / 34) ** 2 - ((Y - base) / 9) ** 2) * (1 + .5 * np.sin(X * .22 + i * .5) + .35 * np.sin(X * .43 - i * .31)); T = np.maximum(T, np.clip(w, 0, 1.3)); D = np.maximum(D, np.clip(w, 0, 1.2)); v -= .135 * T; u += .02 * rumore(14, i // 6) * (T > .05)
        u, v = riccioli(u, v, .50); u, v = chiudi(u, v); u, v = porta(u, u, v, 1) * .988, porta(v, u, v, 1) * .988; T, D = porta(T, u, v, 1), porta(D, u, v, 1); T = np.clip(T - .0042 - .008 * T, 0, 2); D *= .985
        if i >= 70 and (i - 70) % 11 == 0: out.append((T.copy(), D.copy()))
    return out[:16]
A = scoppio() + pennacchio(); tav = np.zeros((4 * N, 8 * N, 3), np.uint8); m = np.clip((N / 2 - np.maximum(abs(X - N / 2), abs(Y - N / 2))) / 14, 0, 1)
for i, (T, D) in enumerate(A): y, x = (i // 8) * N, (i % 8) * N; tav[y:y + N, x:x + N, 0] = np.clip(T * m, 0, 1) * 255; tav[y:y + N, x:x + N, 1] = np.clip(D * m, 0, 1) * 255
Image.fromarray(tav).save(sys.argv[1])
