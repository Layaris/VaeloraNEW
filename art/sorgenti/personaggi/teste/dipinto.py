"""La pittura del volto segue la testa: chi nasce dalla testa del Guerriero o della Guerriera (NASCE in ricetta.py) ne prende anche i colori e il rilievo dipinti a mano, punto per punto, perché le teste sono la stessa rete. Poi carnagione, labbra e sopracciglia diventano le sue (TINTE).
Uso: python dipinto.py <cartella di lavoro di testa.py> <corpo> <cartella con bc.png e n.png suoi> <cartella con quelli da cui nasce>   -> bc_nuovo.png e n_nuovo.png (chiome/tinte.mjs li rimette nei file)
   python dipinto.py <cartella di lavoro> guerriera <cartella con il suo bc.png> <fili.png>   -> solo capelli e attaccatura"""
import json, os, sys
import bpy      # porta con sé mathutils
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as sfuma, distance_transform_edt, binary_fill_holes, grey_dilation
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, QUI); sys.dont_write_bytecode = True
liscio = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); W = np.array([.2126, .7152, .0722])
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
ric = {}; exec(open(QUI + '/ricetta.py').read(), ric)
def immagine(f): return np.asarray(Image.open(f).convert('RGB')).astype(np.float32) / 255
def rete(lav, corpo):
    p = json.load(open(f'{lav}/{corpo}_l0.json'))['pezzi'][-1]; v = np.array(p['v'], float).reshape(-1, 3); return np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1), np.array(p['uv'], float).reshape(-1, 2), np.array(p['f'], int).reshape(-1, 3), np.array(p['capo'], float)
class Pelle:
    """dai punti della rete divisa ai punti del modello e ritorno"""
    def __init__(s, lav, corpo):
        from mathutils.bvhtree import BVHTree
        B = np.load(f'{lav}/partenza_{corpo}.npz', allow_pickle=True); s.P = B['P']; F = B['F']; F = F[(s.P[F][:, :, 2] > 1.5).all(1) & (np.abs(s.P[F][:, :, 0]) < .16).all(1)]; s.T = np.r_[F[:, [0, 1, 2]], F[:, [0, 2, 3]]]; s.bv = BVHTree.FromPolygons(s.P.tolist(), s.T.tolist())
def bari(p, A):
    a, b, c = A; u, v, w = b - a, c - a, p - a; d00, d01, d11, d20, d21 = u @ u, u @ v, v @ v, w @ u, w @ v; d = d00 * d11 - d01 * d01 + 1e-18; y, z = (d11 * d20 - d01 * d21) / d, (d00 * d21 - d01 * d20) / d; return np.array([1 - y - z, y, z])
def trapianta(lav, corpo, da, lato):
    """per ogni punto dell'immagine di corpo, sul viso: dove sta (metri) e dove si trova lo stesso pezzo di pelle nell'immagine di da"""
    from mathutils import Vector; from mathutils.bvhtree import BVHTree
    q, uv, f, capo = rete(lav, corpo); q2, uv2, f2, _ = rete(lav, da); A, B = Pelle(lav, corpo), Pelle(lav, da); f2 = f2[(q2[f2][:, :, 2] > 1.56).all(1) & (np.abs(q2[f2][:, :, 0]) < .12).all(1)]; bv2 = BVHTree.FromPolygons(q2.tolist(), f2.tolist()); Pos, Uv = np.full((lato, lato, 3), np.nan, np.float32), np.full((lato, lato, 2), np.nan, np.float32)
    buone = [t for t in f if q[t, 2].min() > 1.56 and q[t, 2].max() < 1.80 and q[t, 1].max() < -.015 and np.abs(q[t, 0]).max() < .1 and capo[t].min() > .3]; punti = {}
    def di(i):      # dove va a finire un vertice nell'immagine dell'altro
        if i not in punti:
            h = A.bv.find_nearest(Vector(q[i])); t = A.T[h[2]]; w = bari(np.array(h[0]), A.P[t]); p = w @ B.P[t]; k = bv2.find_nearest(Vector(p)); g = f2[k[2]]; punti[i] = (h[3], k[3], bari(np.array(k[0]), q2[g]) @ uv2[g])
        return punti[i]
    for t in buone:
        r = [di(i) for i in t]
        if max(x[0] for x in r) > .006 or max(x[1] for x in r) > .006: continue
        u2 = np.array([x[2] for x in r]); u = uv[t] * lato
        if np.ptp(u2, 0).max() > .05: continue      # a cavallo di due pezzi dell'immagine
        x0, y0 = np.floor(u.min(0) - 1.5).astype(int); x1, y1 = np.ceil(u.max(0) + 1.5).astype(int); X, Y = np.meshgrid(np.arange(max(x0, 0), min(x1, lato)) + .5, np.arange(max(y0, 0), min(y1, lato)) + .5); a, b, c = u; de = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(de) < 1e-6: continue
        l0 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / de; l1 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / de; w = np.stack([l0, l1, 1 - l0 - l1], -1); ok = w.min(-1) > -.02; yy, xx = Y[ok].astype(int), X[ok].astype(int); Pos[yy, xx] = w[ok] @ q[t]; Uv[yy, xx] = w[ok] @ u2
    from scipy.ndimage import label, binary_dilation      # solo il pezzo grande: in altri angoli dell'immagine stanno l'interno delle palpebre e della bocca
    k, _ = label(binary_dilation(~np.isnan(Uv[..., 0]), iterations=3)); via = k != np.argmax(np.bincount(k.ravel())[1:]) + 1; Pos[via] = np.nan; Uv[via] = np.nan; return Pos, Uv
def zona(lav, corpo, lato, occhi, da=1.42):
    """i pezzi d'immagine di testa, collo e mani: solo lì la pelle cambia tinta. I globi degli occhi no"""
    from PIL import ImageDraw
    q, uv, f, _ = rete(lav, corpo); M = Image.new('L', (lato, lato)); d = ImageDraw.Draw(M); Q = q[f]; si = (Q[:, :, 2] > da).all(1) & (np.abs(Q[:, :, 0]) < .16).all(1) | (np.abs(Q[:, :, 0]) > .50).all(1)
    for t in f[si]: d.polygon([tuple(x) for x in (uv[t] * lato)], fill=255, outline=255)
    if occhi: d.rectangle([x * lato for x in occhi], fill=0)
    return sfuma(grey_dilation(np.asarray(M), 21).astype(np.float32) / 255, 1.5)
def leggi(I, U):
    n = I.shape[0]; x, y = np.clip(U[..., 0] * n - .5, 0, n - 1.001), np.clip(U[..., 1] * n - .5, 0, n - 1.001); a, b = x.astype(int), y.astype(int); fx, fy = (x - a)[..., None], (y - b)[..., None]; return (I[b, a] * (1 - fx) + I[b, a + 1] * fx) * (1 - fy) + (I[b + 1, a] * (1 - fx) + I[b + 1, a + 1] * fx) * fy
def attaccatura(I, Z, carne, largo=(-34, 34), seme=3):
    """dove finiscono i capelli dipinti c'era un bordo a sega: diventa una fascia di un centimetro e mezzo in cui i peli si diradano sulla pelle"""
    from scipy.ndimage import label
    capelli = (carne < .5) & (Z > .5) & (I @ W < .30); k, n = label(capelli); q = np.bincount(k.ravel()); q[0] = 0; capelli = k == np.argmax(q); y, x = np.where(capelli); casa = np.zeros_like(capelli); casa[max(y.min() - 5, 0):y.max() + 120, max(x.min() - 60, 0):x.max() + 60] = True; pelle = (carne > .6) & (Z > .5) & casa
    a, ia = distance_transform_edt(~capelli, return_indices=True); b, ib = distance_transform_edt(~pelle, return_indices=True); d = b - a; r = np.random.default_rng(seme).normal(size=d.shape); peli = sfuma(r, (7, .8)); peli /= peli.std(); d = d + 7 * peli
    vicino = (a < 30) & (b < 40); lisciaC = lambda m, idx: (lambda n: np.stack([sfuma(n[..., k], 5) for k in range(3)], -1))(I[idx[0], idx[1]])
    m = liscio(largo[0], largo[1], d)[..., None]; fatto = np.where(pelle[..., None], I, lisciaC(pelle, ib)) * (1 - m) + lisciaC(capelli, ia) * m; su = sfuma((vicino & casa & (Z > .5)).astype(np.float32), 2)[..., None]; return I * (1 - su) + fatto * su
def collo(I, lav, corpo, viso, carne, vuole):
    """collo, nuca e sotto della mandibola: la pelle del viso, con un decimo del chiaroscuro di prima (l'ombra dipinta finiva di colpo dove cambia il pezzo d'immagine: la fa la luce) e l'ombra un poco fredda. Era dipinta più bruna, e a ogni pezzo d'immagine cambiava tinta: pareva un'altra pelle"""
    from PIL import ImageDraw
    n = I.shape[0]; q, uv, f, _ = rete(lav, corpo); Q = q[f]; m = Q.mean(1); fn = np.cross(Q[:, 1] - Q[:, 0], Q[:, 2] - Q[:, 0]); giu = fn[:, 2] / (np.linalg.norm(fn, axis=1) + 1e-12); x = np.abs(m[:, 0]); si = (Q[:, :, 2] > 1.42).all(1) & (np.abs(Q[:, :, 0]) < .16).all(1); sotto = np.where((giu < -.30) & (x > .012), 1.676, 1.668)
    g = np.where(si, np.maximum(liscio(1.690, 1.672, m[:, 2]) * liscio(-.070, -.045, m[:, 1]), liscio(-.15, -.45, giu) * liscio(sotto + .006, sotto - .004, m[:, 2])), 0); g = np.maximum(g, np.where(si, liscio(1.628, 1.618, m[:, 2]), 0)); M = Image.new('L', (n, n)); d = ImageDraw.Draw(M)
    for t, k in sorted(zip(f.tolist(), g.tolist()), key=lambda a: a[1]):
        if k > .01: d.polygon([tuple(u) for u in (uv[t] * n)], fill=int(k * 255), outline=int(k * 255))
    M = sfuma(grey_dilation(np.asarray(M), 5).astype(np.float32) / 255, 5) * sfuma((carne > .25).astype(np.float32), 2.) ; l = I @ W; p = (M > .5) & (carne > .5); r = np.clip(l / np.median(l[p]), .2, 1.8) ** .12; r = np.minimum(sfuma(r, 1.), 1.12); fredda = 1 + (1 - np.minimum(r, 1))[..., None] * np.array([-.10, .0, .12]); fatto = I * (1 - M[..., None]) + vuole * .97 * r[..., None] * fredda * M[..., None]
    pieno = Image.new('L', (n, n)); d = ImageDraw.Draw(pieno); [d.polygon([tuple(u) for u in t], fill=1, outline=1) for t in (uv[f] * n)]; pieno = np.asarray(pieno) > 0; largo, i = distance_transform_edt(~(pieno & (M > .5)), return_indices=True); k = (~pieno & (largo < 40) & (carne > .1))[..., None]      # attorno ai pezzi restava il bruno di prima: da lontano l'immagine lo mescola e la giuntura si vedeva
    return np.where(k, fatto[i[0], i[1]], fatto), M
def angoli(I, ok, P):
    """agli angoli della bocca il rosso finiva di colpo e accanto restava un puntino chiaro: lì il colore si sfuma, un poco più scuro"""
    from scipy.ndimage import label
    k, n = label(binary_fill_holes(ok) & ~ok); lb = [j for j in range(1, n + 1) if np.median(P[..., 2][k == j]) < 1.695]
    if not lb: return I
    y, x = np.where(k == max(lb, key=lambda j: (k == j).sum())); Y, X = np.mgrid[:I.shape[0], :I.shape[1]]
    for e, l in ((x.argmin(), -1), (x.argmax(), 1)): u, v = X - x[e] - 5 * l, Y - y[e]; m = np.exp(-(u / 15.) ** 2 - (v / 8.) ** 2)[..., None]; largo = np.stack([sfuma(I[..., c], 6) for c in range(3)], -1); I = I * (1 - m) + largo * (.86, .82, .80) * m
    return I
def guerriera(lav, L, fili, posto=(320, 8, 620, 316), nero=(37, 32, 31)):
    """la Guerriera tiene il suo viso: qui solo l'attaccatura sfumata e i fili dei capelli nuovi (chiome.py), neri e un filo caldi, in un pezzo libero della sua immagine"""
    I = np.asarray(Image.open(L + '/bc.png').convert('RGBA')).astype(np.float32) / 255; n = I.shape[0]; c = lin(I[..., :3]); Z = zona(lav, 'guerriera', n, None, 1.66); era = np.median(c[(Z > .9) & (c @ W > .12) & (c[..., 0] > c[..., 2] * 1.6)], 0); t = lambda k: k / np.maximum(k.sum(-1, keepdims=True), 1e-4)
    carne = liscio(.16, .08, np.linalg.norm(t(c) - era / era.sum(), axis=-1)) * liscio(.12, .3, c @ W / (era @ W)); I[..., :3] = srgb(attaccatura(c, Z, carne)); x0, y0, x1, y1 = posto; f = np.asarray(Image.open(fili).convert('RGBA').resize((x1 - x0, y1 - y0), Image.LANCZOS)).astype(np.float32) / 255; k = np.array(nero) / 255.
    I[:y1 + 12, x0 - 10:x1 + 10, :3] = k; q = f[..., :1] / np.median(f[..., 0][f[..., 3] > .5]); I[y0:y1, x0:x1, :3] = k * (1 + (np.clip(q, .4, 1.8) - 1) * .35); I[y0:y1, x0:x1, 3] = f[..., 3]; Image.fromarray((np.clip(I, 0, 1) * 255 + .5).astype(np.uint8)).save(L + '/bc_nuovo.png'); print('guerriera pelle', era.round(3))
if __name__ == '__main__':
    if sys.argv[2] == 'guerriera': guerriera(sys.argv[1], sys.argv[3], sys.argv[4]); sys.exit()
    lav, corpo, L, D = sys.argv[1:5]; da = ric['NASCE'][corpo]; donna = corpo.endswith('_f'); T = ric['TINTE'][corpo]; bc, n, bc2, n2 = immagine(L + '/bc.png'), immagine(L + '/n.png') * 2 - 1, lin(immagine(D + '/bc.png')), immagine(D + '/n.png') * 2 - 1; lato = bc.shape[0]; c = lin(bc); f = f'{L}/trapianto.npz'
    if not os.path.exists(f) or os.path.getmtime(f) < os.path.getmtime(f'{lav}/partenza_{da}.npz'): P, U = trapianta(lav, corpo, da, lato); np.savez(f, P=P, U=U)
    d = np.load(f); P, U = d['P'], d['U']; ok = ~np.isnan(U[..., 0]); i = distance_transform_edt(~ok, return_distances=False, return_indices=True); pieno = binary_fill_holes(ok); dentro = liscio(0, 16, distance_transform_edt(pieno)); P, U = P[i[0], i[1]], U[i[0], i[1]]; vicino = distance_transform_edt(~ok) < np.where((np.abs(P[..., 0]) > .010) & (P[..., 2] < 1.70), 12, 4); dentro = dentro * vicino; x, av, z = np.abs(P[..., 0]), -P[..., 1], P[..., 2]
    alto = (1.774, 1.788) if donna else (1.766, 1.777); w = np.maximum(dentro, vicino * (z < 1.765) * (x < .05) * (z > 1.65)) * liscio(alto[1], alto[0], z) * liscio(1.606, 1.628, z) * np.where(z > 1.70, liscio(.060, .076, av), liscio(.040, .062, av)) * (1 - liscio(.052, .060, x) * liscio(1.728, 1.742, z))
    nuovo = leggi(bc2, U); guancia = ok & (x > .022) & (x < .040) & (z > 1.690) & (z < 1.712) & (av > .10) & (c @ W > .06); era, src = np.median(c[guancia], 0), np.median(nuovo[guancia], 0); vuole = np.array(T['pelle']); print(corpo, 'pelle era', era.round(3), 'di', da, src.round(3), 'ora', vuole)
    # quanto un punto è pelle: vicino di tinta alla sua
    tinta = lambda k: k / np.maximum(k.sum(-1, keepdims=True), 1e-4); carne = liscio(.13, .06, np.linalg.norm(tinta(c) - era / era.sum(), axis=-1)) * liscio(.12, .3, c @ W / (era @ W)); segni = f'{lav}/segni_{corpo}.json'; occhi = json.load(open(segni))[12:16] if os.path.exists(segni) else None; Z = zona(lav, corpo, lato, occhi); fatto = c * (1 + (vuole / era - 1) * (sfuma(carne.astype(np.float32), 1.) * Z)[..., None])
    s = nuovo / src; l = np.maximum(s @ W, 1e-3)[..., None]; q = np.clip(s / l, .4, 2.2); piena = (w > 0).astype(np.float32); q = np.stack([sfuma(q[..., k] * piena, 9) for k in range(3)], -1) / np.maximum(sfuma(piena, 9), 1e-3)[..., None]; g = sfuma(l[..., 0] * piena, 22) / np.maximum(sfuma(piena, 22), 1e-3); fianco = liscio(.022, .038, x) * liscio(1.742, 1.728, z) * T.get('guancia', .6); l = l * (np.maximum(g, .05) ** -fianco)[..., None]; dip = vuole * (1 + (q - 1) * T.get('tinta', 1.)) * l ** T.get('forza', 1.)      # il chiaroscuro com'è, ma la conca della guancia più leggera (su una pelle chiara era una macchia); i colori larghi: le chiazze piccole erano della compressione
    lab = ok * liscio(1.25, 1.55, (nuovo[..., 0] / np.maximum(nuovo[..., 1], 1e-4)) / (src[0] / src[1])) * liscio(.030, .024, x) * liscio(1.655, 1.660, z) * liscio(1.695, 1.689, z) * (av > .10); lab = sfuma(lab.astype(np.float32), 1.2); lr = np.median((nuovo @ W)[lab > .8]) if (lab > .8).any() else 1; dip = dip * (1 - lab[..., None]) + np.array(T['labbra']) * (np.clip((nuovo @ W) / lr, .15, 1.25) ** T.get('labbro', 1.))[..., None] * lab[..., None]
    if 'peli' in T: k = liscio(.42, .25, (dip @ W) / (vuole @ W)) * liscio(1.742, 1.747, z) * liscio(.012, .018, x); dip = dip * (1 - .8 * k[..., None]) + np.array(T['peli']) * (dip @ W)[..., None] * .8 * k[..., None]
    fatto = fatto * (1 - w[..., None]) + dip * w[..., None]; fatto, gola = collo(fatto, lav, corpo, w, carne, vuole); fatto = attaccatura(fatto, zona(lav, corpo, lato, occhi, 1.66), carne); fatto = angoli(fatto, ok, P); Image.fromarray((np.clip(srgb(fatto), 0, 1) * 255 + .5).astype(np.uint8)).save(L + '/bc_nuovo.png')
    # il rilievo: la pendenza si gira quanto è girato il pezzo d'immagine
    Ux, Uy = np.gradient(U[..., 0], axis=1), np.gradient(U[..., 1], axis=1); Vx, Vy = np.gradient(U[..., 0], axis=0), np.gradient(U[..., 1], axis=0); a, b = sfuma(Ux + Vy, 3), sfuma(Uy - Vx, 3); r = np.hypot(a, b) + 1e-12; a, b = a / r, b / r; m = leggi(n2, U); nx = a * m[..., 0] - b * m[..., 1]; ny = b * m[..., 0] + a * m[..., 1]; m = np.stack([nx, ny, m[..., 2]], -1); k = w[..., None]; q = n * (1 - k) + m * k; q[..., :2] *= 1 - .7 * gola[..., None]; q /= np.linalg.norm(q, axis=-1, keepdims=True) + 1e-9
    Image.fromarray(((q * .5 + .5) * 255 + .5).astype(np.uint8)).save(L + '/n_nuovo.png'); print('giro medio', np.degrees(np.arctan2(np.median(b[ok]), np.median(a[ok]))).round(2), 'labbra', int((lab > .8).sum()), 'viso', int((w > .5).sum()))
