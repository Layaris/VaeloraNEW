"""L'immagine dei fili: una sola per tutte le chiome a schede, disegnata qui un filo alla volta (30/12/2026). Uso: python fili.py <cartella>   -> fili.png, poi tinte.mjs fili <cartella>
Dall'alto la radice, in basso la punta. Canali: R quanto è chiaro il filo, G chi è (un numero a caso per filo: sposta i riflessi), B quanto sta in alto nella scheda (0 = sotto, al buio), A dove c'è il filo.
Le colonne (COLONNE) sono le schede che chiome.py può usare: fitte per gli strati (la prima è già al buio), fondo per la calotta, medie per i ciuffi, rade per i capelli che volano, corte per l'attaccatura. Nelle rade ogni filo nasce a un'altezza sua: sull'attaccatura una riga di radici era un bordo a sega."""
import sys
import numpy as np
from PIL import Image
LATO = 1024
# nome: (da, a) in frazioni della larghezza, quanti fili, ciuffi in cui si raccolgono, quanto si stringono in punta, da dove cominciano a finire
COLONNE = dict(fitta0=(0, 152, 330, 5, .55, .50), fitta1=(152, 304, 310, 4, .62, .45), fitta2=(304, 456, 300, 5, .56, .50), fondo=(456, 504, 150, 3, .0, .72), media0=(504, 616, 150, 3, .72, .55), media1=(616, 728, 140, 2, .80, .50), media2=(728, 840, 130, 4, .66, .58), rada0=(840, 896, 17, 3, .3, .45), rada1=(896, 952, 12, 2, .3, .40), corta=(952, 1024, 52, 9, .5, .25))
POSTO = {k: (v[0] / LATO, v[1] / LATO) for k, v in COLONNE.items()}
def disegna(seme=5):
    M = 2; H = LATO * M; r = np.random.RandomState(seme); A = np.zeros((H, H), np.float32); C = np.zeros((H, H, 3), np.float32); Z = np.full((H, H), -1., np.float32); t = (np.arange(H) + .5) / H; X = np.arange(H) + .5
    def onda(n, forza): return sum(forza / (k + 1) * np.sin(t * (k + 1) * r.uniform(1.2, 2.6) + r.uniform(0, 6.3)) for k in range(n))
    for nome, (x0, x1, quanti, ciuffi, stringe, fine) in COLONNE.items():
        x0, x1 = x0 * M + 3 * M, x1 * M - 3 * M; L = x1 - x0; centri = (np.arange(ciuffi) + .5 + r.uniform(-.22, .22, ciuffi)) / ciuffi; tono = r.uniform(-.06, .06, ciuffi); lung = r.uniform(.74, 1., ciuffi); lung[r.randint(ciuffi)] = 1.; onde = [onda(3, .012) for _ in range(ciuffi)]; ordine = np.sort(r.uniform(0, 1, quanti)); corta, rada = nome == 'corta', nome.startswith('rada')
        for z in ordine:
            s = r.uniform(); s = r.uniform(.06, .94) if nome != 'fondo' and min(s, 1 - s) < .09 and r.uniform() < .62 else s; k = int(np.argmin(np.abs(centri - s))); strada = s + (centri[k] - s) * stringe * np.clip((t - .18) / .82, 0, 1) ** 1.5 + onde[k] * np.clip(t * 4, 0, 1) + onda(2, .012 if not rada else .05) * np.clip(t * 3, 0, 1)
            strada += r.normal(0, .035 if not rada else .14) * np.clip((t - .55) / .45, 0, 1) ** 2; dove = x0 + L * np.clip(strada, .0, 1.); q = r.uniform() ** 1.4; nasce = 0. if nome == 'fondo' else r.uniform(0, .34) ** 1.3 if corta else r.uniform(0, .36 if rada else .10 if corta else .05 if nome[0] == 'm' else .03); muore = min(lung[k], (1 - (1 - fine) * q)) * r.uniform(.97, 1.) if not corta else r.uniform(.40, .99)
            grosso = (r.uniform(1.5, 3.0) if not rada else r.uniform(1.5, 2.2)) * (1.12 - .35 * z); w = grosso * np.clip((muore - t) / (.16 if not corta else .45), 0, 1) ** .55 * np.clip((t - nasce) / .02 + .35, 0, 1) * (t < muore) * (t >= nasce)
            chi = r.uniform(); base = .60 + tono[k] + r.normal(0, .10) + .20 * (z - .5) + .06 * np.sin(t * r.uniform(5, 16) + r.uniform(0, 6)); chiaro = np.clip(base * dict(fitta0=.86, fondo=.74).get(nome, 1.) * (.66 + .34 * np.clip(t / (.07 if not corta else .55), 0, 1)), .05, 1)
            i0 = np.floor(dove - 4).astype(int)
            for d in range(9):
                i = np.clip(i0 + d, 0, H - 1); e = np.abs(X[i] - dove); a = np.clip(w - e + .5, 0, 1) * np.clip(w * 2.5, 0, 1); ok = a > .02; y = np.nonzero(ok)[0]; j = i[ok]; a = a[ok]; tondo = np.clip(1 - (e[ok] / np.maximum(w[ok], .5)) ** 2 * .42, .3, 1)
                k_ = (a / (a + A[y, j] * (1 - a)))[:, None]      # sul vuoto il filo porta tutto il suo colore: mescolato col nero lasciava orli neri
                C[y, j] = C[y, j] * (1 - k_) + np.stack([chiaro[ok] * tondo, np.full(len(y), chi), np.full(len(y), z)], 1) * k_; A[y, j] = np.maximum(A[y, j], a)
    # sotto i fili più alti è buio: quanto fitto c'è sopra (la profondità sfumata) meno quanto si è alti
    from scipy.ndimage import gaussian_filter
    zs = gaussian_filter(C[..., 2] * A, (10, 5)) / np.maximum(gaussian_filter(A, (10, 5)), .05); C[..., 2] = np.clip(.62 + 1.5 * (C[..., 2] - zs) + .25 * (C[..., 2] - .5), 0, 1)
    # lungo il filo cambia poco: metà righe, metà peso
    P = np.dstack([C, A]); q = P.reshape(LATO // 2, M * 2, LATO, M, 4); a = q[..., 3:]; g = (q[..., :3] * a).sum((1, 3)) / np.maximum(a.sum((1, 3)), 1e-4); a = a.mean((1, 3))[..., 0]
    # dove il filo non c'è si allunga il colore di chi sta vicino, se no l'orlo prende il nero
    g[a < .02] = 0; piu = (a >= .02).astype(np.float32)
    for s in (1, 2, 4, 8, 16):
        b = np.stack([gaussian_filter(g[..., i] * piu, (s, s)) for i in range(3)], -1); w = gaussian_filter(piu, (s, s)); m = (piu < .5) & (w > .02); g[m] = b[m] / w[m][:, None]; piu[m] = 1
    g[piu < .5] = (.5, .5, .4); return np.dstack([g, a])
if __name__ == '__main__': Image.fromarray((disegna() * 255 + .5).astype(np.uint8), 'RGBA').save(f'{sys.argv[1]}/fili.png')
