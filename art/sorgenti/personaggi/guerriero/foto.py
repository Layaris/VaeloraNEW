"""Pittura presa dalla tavola di Daniele. Ogni pezzo sa in che punto della bozza cade ogni suo vertice (p.att['bozza_<vista>'] = x, y, peso):
qui si legge il colore, si mescolano le viste, si toglie la luce dipinta e si ricavano rilievo, ruvidità e metallo."""
import math, functools
import numpy as np
from PIL import Image
from disegni import bozza, sfoca, ridim, lum
from geo import liscio, norm

INGR = 3
@functools.lru_cache(None)
def figura(nome):
    """Maschera della figura: il fondo è un colore liscio, si stima dai bordi e si allaga da lì. Dove manca la figura si allungano i colori del bordo."""
    im = bozza(nome); h, w = im.shape[:2]; y, x = np.mgrid[0:h, 0:w]; x, y = x / w - .5, y / h - .5; B = np.stack([np.ones_like(x), x, y, x * x, y * y, x * y, y ** 3, y ** 4, x ** 3], -1); m = np.zeros((h, w), bool); m[:4] = m[:, :4] = m[:, -4:] = True
    if nome not in ('fronte', 'retro', 'profilo'): return np.ones((h, w), bool), im
    for giro in range(6):
        k = np.linalg.lstsq(B[m], im[m], rcond=None)[0]; d = np.abs(im - B @ k).max(-1); d = sfoca(d, .7); lim = .035 if giro < 5 else .045; buono = d < lim; f = np.zeros_like(m); f[:2] = f[:, :2] = f[:, -2:] = True; f &= buono
        while True:
            g = f.copy(); g[1:] |= f[:-1]; g[:-1] |= f[1:]; g[:, 1:] |= f[:, :-1]; g[:, :-1] |= f[:, 1:]; g &= buono
            if (g == f).all(): break
            f = g
        m = f
    # fra le gambe il fondo è chiuso e in ombra: si allaga da un seme finché il colore cambia piano
    q = sfoca(im, .8); g = np.maximum(np.abs(np.gradient(q, axis=0)).max(-1), np.abs(np.gradient(q, axis=1)).max(-1)); buono = (g < .016) & (im.max(-1) > .28) & (np.abs((im[..., 0] - im[..., 2]) - .20) < .10); f = m.copy()
    for sx, sy in {'fronte': ((295, 660), (290, 600), (250, 770), (330, 770)), 'retro': ((165, 640), (165, 560), (165, 755)), 'profilo': ((8, 770), (175, 770), (170, 700))}[nome]: f[sy, sx] = True
    for _ in range(400):
        g2 = f.copy(); g2[1:] |= f[:-1]; g2[:-1] |= f[1:]; g2[:, 1:] |= f[:, :-1]; g2[:, :-1] |= f[:, 1:]; g2 = f | (g2 & buono)
        if (g2 == f).all(): break
        f = g2
    fig = ~f
    for _ in range(2): e = fig.copy(); e[1:] &= fig[:-1]; e[:-1] &= fig[1:]; e[:, 1:] &= fig[:, :-1]; e[:, :-1] &= fig[:, 1:]; fig = e      # il filo di luce sul contorno resta fuori
    P, pieno = im.copy(), fig.copy()
    for _ in range(60):
        tot = np.zeros_like(P); n = np.zeros((h, w))
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            q = np.roll(pieno, (dy, dx), (0, 1)); tot += np.roll(P, (dy, dx), (0, 1)) * q[..., None]; n += q
        k = (n > 0) & ~pieno; P[k] = tot[k] / n[k][:, None]; pieno |= k
    return fig, P
@functools.lru_cache(None)
def grande(nome):
    """La bozza ingrandita tre volte (Lanczos) e appena affilata, col fondo coperto dai colori della figura."""
    b = figura(nome)[1]; h, w = b.shape[:2]; g = np.stack([ridim(b[..., i], h * INGR, w * INGR, Image.LANCZOS) for i in range(3)], -1)
    return np.clip(g + (g - sfoca(g, 2.2)) * .55, 0, 1).astype(np.float32)
def leggi(nome, X, Y):
    im = grande(nome); h, w = im.shape[:2]; X = np.clip(X * INGR + 1, 0, w - 1.01); Y = np.clip(Y * INGR + 1, 0, h - 1.01); a, b = X.astype(int), Y.astype(int); fx, fy = (X - a)[..., None], (Y - b)[..., None]
    return im[b, a] * (1 - fx) * (1 - fy) + im[b, a + 1] * fx * (1 - fy) + im[b + 1, a] * (1 - fx) * fy + im[b + 1, a + 1] * fx * fy
SOPRA = {'petto-e-bordi': ((288, 157), (85, 75), (1.50, 1.58), (226, 217)), 'fibbia': ((352, 287), (173, 77), (1.84, 1.80), (243, 217))}      # punto sul fronte, stesso punto sul dettaglio, ingrandimento, misura
_leggi = leggi
def leggi(nome, X, Y):
    """'fronte+' è il fronte con sopra i dettagli in grande (petto e fibbia) dove ci sono."""
    if nome != 'fronte+': return _leggi(nome, X, Y)
    C = _leggi('fronte', X, Y)
    for n, ((fx, fy), (dx, dy), (kx, ky), (w, h)) in SOPRA.items():
        x, y = dx + (X - fx) * kx, dy + (Y - fy) * ky; m = np.clip(np.minimum.reduce([x - 3, w - 4 - x, y - 3, h - 4 - y]) / 10, 0, 1); C = C + (_leggi(n, x, y) - C) * m[..., None]
    return C
def segna(p, nome, X, Y, W):
    """Aggancia al pezzo una vista: posizione sulla bozza (pixel del ritaglio) e peso per vertice."""
    n = len(p.v); p.att['bozza_' + nome] = np.stack([np.broadcast_to(a, (n,)) for a in (X, Y, W)], 1).astype(float); return p
def mescola_viste(r, forza=5.0):
    """Colore misto delle viste: vince la vista che guarda la superficie più di fronte."""
    tot, w = 0, 0
    for k, a in r.p.Amap.items():
        if not k.startswith('bozza_'): continue
        q = np.clip(a[..., 2], 0, None) ** forza + 1e-9; tot = tot + leggi(k[6:].split('#')[0], a[..., 0], a[..., 1]) * q[..., None]; w = w + q
    return tot / w[..., None], w
def medio(a, m, s):
    """Sfocatura che non mescola il fuori: a dentro la maschera m."""
    q = sfoca(m.astype(float), s) + 1e-4; return sfoca(a * (m if a.ndim == 2 else m[..., None]), s) / (q if a.ndim == 2 else q[..., None])
def stendi(r, C, largo=.045, quota=.75, tono=None):
    """Toglie la luce larga dipinta: divide per la luminosità sfocata e riporta al tono medio."""
    m = r.p.maschera; L = lum(C); B = medio(L, m, largo * r.ppm); T = np.median(L[m]) if tono is None else tono; return np.clip(C * ((T / np.maximum(B, .02)) ** quota)[..., None], 0, 1)
def dettaglio(r, C, a, b):
    """Banda di chiaro e scuro fra due larghezze (metri), in scala logaritmica: diventa rilievo."""
    m = r.p.maschera; L = np.log(lum(C) + .03); return medio(L, m, max(.6, a * r.ppm)) - medio(L, m, b * r.ppm)
PELLE = np.array([0xB4, 0x78, 0x54]) / 255      # tono medio della pelle senza luce, tarato in stanza di prova contro la tavola
def tono_pelle(C, k=.65):
    """Riporta la tinta media della pelle al tono voluto lasciando le differenze locali."""
    L = lum(C)[..., None]; t = C / (L + .02); m = PELLE / lum(PELLE); return np.clip(L * (t * (1 - k) + m * k) * (lum(PELLE) / .60), 0, 1)
def oro(C, soglia=.13):
    """Dove la bozza è metallo dorato o acciaio caldo: giallo-bruno e più chiaro del vicino."""
    L = lum(C); ruo = C[..., 0] - C[..., 2]; ver = C[..., 1] - .5 * (C[..., 0] + C[..., 2]); return np.clip((ruo - soglia) * 6, 0, 1) * np.clip((ver + .035) * 22, 0, 1) * np.clip((L - .24) * 6, 0, 1)

# ------------------------------------------------------------------ proiezione attorno a un arto
def tondo(ang, verso):
    """Per un arto rotondo visto da 'verso': posizione laterale 0..1 e quanto la superficie guarda la vista."""
    d = ang - verso; return .5 + .5 * np.sin(d), np.cos(d)
def riga(T, K):
    """K: righe (T, x0, y0, x1, y1) in pixel della bozza, il bordo a s=0 e quello a s=1. Ritorna la funzione (T, s) -> pixel."""
    K = np.array(K, float); a = [np.interp(T, K[:, 0], K[:, i]) for i in range(1, 5)]; return lambda s: (a[0] + (a[2] - a[0]) * s, a[1] + (a[3] - a[1]) * s)
@functools.lru_cache(None)
def _dentro(nome, K):
    m = figura(nome)[0]; h, w = m.shape; out = []
    for T, x0, y0, x1, y1 in K:
        mx, my = (x0 + x1) / 2, (y0 + y1) / 2; e = []
        for x, y in ((x0, y0), (x1, y1)):
            t = np.linspace(0, 1, 90); X, Y = mx + (x - mx) * t, my + (y - my) * t; f = m[np.clip(Y.round().astype(int), 0, h - 1), np.clip(X.round().astype(int), 0, w - 1)]; k = len(t) - 1 if f.all() else max(0, (~f).argmax() - 1)
            if k < 20: k = len(t) - 1
            e += [X[k], Y[k]]
        out.append((T, *e))
    return np.array(out)
def dentro(nome, K):
    """Accorcia le righe misurate a occhio finché cadono dentro la sagoma."""
    return _dentro(nome, tuple(tuple(float(x) for x in r) for r in K))
def larghezze(T, K, k): K = np.array(K, float); return np.interp(T, K[:, 0], np.hypot(K[:, 3] - K[:, 1], K[:, 4] - K[:, 2])) * k / 2
