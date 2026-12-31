"""I colori e il rilievo delle stoffe e dei volti, ritoccati sull'immagine già fatta. Uso: python tinte.py <corpo> <cartella con corpo.json, bc.png, n.png>  ->  bc_nuovo.png e n_nuovo.png (tinte.mjs li rimette nei file)
Il disegno resta quello: cambia solo quanta luce prende. Un nero che è tutto uguale da lontano è una macchia: le creste vanno verso il blu notte, le valli restano nere, e il rilievo segue le stesse pieghe."""
import json, math, sys, os
import numpy as np
from scipy.ndimage import gaussian_filter as sfuma
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mappa import Mappa
def liscio(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
bolla = lambda x, y, a, b: np.exp(-(x / a) ** 2 - (y / b) ** 2)
def media(a, m, s): return sfuma(a * m, s) / np.maximum(sfuma(m.astype(np.float32), s), 1e-3)
class Tela:
    def __init__(s, corpo, lav):
        s.corpo, s.lav = corpo, lav; s.m = Mappa(lav); s.bc = np.asarray(Image.open(f'{lav}/bc.png').convert('RGBA')).astype(np.float32) / 255; s.n = np.asarray(Image.open(f'{lav}/n.png').convert('RGB')).astype(np.float32) / 127.5 - 1; s.c = lin(s.bc[..., :3]); s.h = np.zeros(s.c.shape[:2], np.float32)
        P = np.nan_to_num(s.m.P); s.x, s.D, s.z = P[..., 0], P[..., 1], P[..., 2]; s.mm = np.full(s.x.shape, 1., np.float32); s.S = s.bc[..., :3] * 255
    def isola(s, prova): return np.isin(s.m.I, [i for i, p in enumerate(s.m.pezzi) if prova(p)])
    def rilievo(s, quanto=1.):
        """dal disegno delle pieghe (millimetri) alla pendenza nell'immagine; la misura di un punto dell'immagine sul corpo la dice la mappa"""
        I = s.m.I; P = s.m.P; du = np.linalg.norm(np.diff(P, axis=1, append=P[:, -1:]), axis=2); dv = np.linalg.norm(np.diff(P, axis=0, append=P[-1:]), axis=2); hu = np.diff(s.h, axis=1, append=s.h[:, -1:]); hv = np.diff(s.h, axis=0, append=s.h[-1:]); ok = (I >= 0) & (I == np.roll(I, -1, 0)) & (I == np.roll(I, -1, 1)) & np.isfinite(du) & np.isfinite(dv) & (du > .02) & (dv > .02)
        g = lambda a, d: sfuma(np.clip(np.where(ok, a / np.where(ok, d, 1), 0), -1.4, 1.4) * quanto, 1.2) * ok; n = s.n.copy(); nz = np.maximum(n[..., 2], .2); n = np.stack([n[..., 0] / nz - g(hu, du), n[..., 1] / nz + g(hv, dv), np.ones_like(nz)], -1); s.n = n / np.linalg.norm(n, axis=2, keepdims=True)
    def salva(s):
        a = np.concatenate([np.clip(srgb(np.clip(s.c, 0, 1)), 0, 1), s.bc[..., 3:]], 2); Image.fromarray((a * 255 + .5).astype(np.uint8)).save(f'{s.lav}/bc_nuovo.png'); Image.fromarray(((s.n + 1) * 127.5 + .5).clip(0, 255).astype(np.uint8)).save(f'{s.lav}/n_nuovo.png')
def pieghe(t, quale, h, luce, forza=1.):
    """una stoffa scura: il disegno di prima, le pieghe nuove (h, millimetri) e la luce larga (da 0 a 1) decidono dove si va verso il blu notte"""
    S = t.S; alto = S.max(2); viola = S[..., 2] - S[..., 0]; nera = quale * liscio(112, 84, alto) * liscio(24, 17, viola); L = t.c @ np.array([.2126, .7152, .0722]); m = nera > .3; largo = media(L, m, 26); segno = np.where(m, sfuma(L, 1.) / np.maximum(largo, 1e-4), 1.); vec = np.clip(segno, .35, 2.2)
    H = h / max(1e-3, np.percentile(np.abs(h[m]), 92)) if m.any() and np.abs(h[m]).max() > 0 else h * 0
    k = np.clip(.40 + .34 * H * forza + .38 * (luce - .5), 0, 1); VALLE, MEZZO, CRESTA = np.array([.0085, .0092, .0150]), np.array([.0230, .0255, .0370]), np.array([.0660, .0740, .1050])
    c = np.where(k[..., None] < .5, VALLE + (MEZZO - VALLE) * liscio(0, .5, k)[..., None], MEZZO + (CRESTA - MEZZO) * liscio(.5, 1., k)[..., None]) * (vec ** 1.15)[..., None]; t.c = t.c * (1 - nera[..., None]) + c * nera[..., None]; t.h += h * sfuma(liscio(.25, .7, nera), 2.); return nera
def orlo(t, quale, viola=1.45, luna=1.25):
    S = t.S; v = quale * liscio(18, 28, S[..., 2] - S[..., 0]); b = quale * liscio(120, 160, S.min(2)); t.c *= (1 + (viola - 1) * v + (luna - 1) * b)[..., None]
LUCE = np.array([.2126, .7152, .0722])
def capelli(t, contrasto=1., tinta=None, massa=.72, luce=1.04, forza=1.):
    """Il pezzo d'immagine delle ciocche è piccolo e sulla testa si allunga: ogni quadretto della compressione diventava una maglia. Lungo la ciocca si liscia; con l'argento si avvicinano anche le strisce, se no ogni ciocca pareva un pezzo a sé"""
    H = t.c.shape[0]; V = t.m.via; k = max(range(1, len(V)), key=lambda i: V[i][2] - V[i][0]); chiaro = None
    for i in (k, 0):      # le ciocche, poi la massa che ci sta sotto: stessa tinta, un poco più scura
        a, b, d, e = [int(round(v * H)) for v in V[i]]; q = t.c[b:e, a:d]; ok = t.bc[b:e, a:d, 3] > .5; q = np.stack([sfuma(q[..., j], (6, .6)) for j in range(3)], -1); L = q @ LUCE; m = float(L[ok].mean()); chiaro = chiaro or m * luce
        n = t.n[b:e, a:d]; n = np.stack([sfuma(n[..., 0], (9, .5)) * .8, sfuma(n[..., 1], (9, .5)) * .3, np.ones(n.shape[:2])], -1); t.n[b:e, a:d] = n / np.linalg.norm(n, axis=2, keepdims=True); r = np.clip(L / m, .2, 3)[..., None]
        t.c[b:e, a:d] = (chiaro if i == k else chiaro * massa) * r ** contrasto * np.array(tinta) if tinta else q * r ** (contrasto - 1) * forza
def tratto(a, z, ax, az, bx, bz, w):
    """una pennellata morbida da un punto a un altro"""
    s = np.clip(((a - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1); return np.exp(-((a - ax - (bx - ax) * s) ** 2 + (z - az - (bz - az) * s) ** 2) / w ** 2)
def volto(t, tono=(1.83, .83, .50), labbra=(.300, .098, .080), sotto=1., orbite=1., largo=23., su=6.2, giu=8.6, guance=0., solco=.10, incavo=.10, zb=None):
    """La pittura del volto, in misure vere. tono: i colori della pelle rispetto alla sua luce; labbra: colore; sotto, orbite, solco, incavo, guance: quanta ombra o quanto rosa; largo, su, giu: metà bocca, labbro di sopra e di sotto (millimetri); zb: la quota della fessura della bocca, misurata sulla rete"""
    donna = t.corpo.endswith('_f'); viso = t.isola(lambda p: p['n'] > 5000 and p['capo'] > .9 and p['min'][2] > 1600); ry, rx = np.where(viso.any(1))[0], np.where(viso.any(0))[0]; R = (slice(ry[0], ry[-1] + 1), slice(rx[0], rx[-1] + 1)); viso = viso[R]; testa = viso | t.isola(lambda p: p['opaco'] and p['capo'] > .2 and p['min'][2] > 1380 and p['n'] > 20)[R] & (t.S[R][..., 0] - t.S[R][..., 2] > 20); a, z, D, S = np.abs(t.x[R]), t.z[R], t.D[R], t.S[R]; C = t.c[R].astype(np.float32); davanti = viso & (D > 20); mescola = lambda C, col, w: C * (1 - w[..., None]) + col * w[..., None]
    # l'attaccatura dipinta era una pelliccia dal bordo duro: diventa una sfumatura
    rosa = S[..., 0] - S[..., 2]; zona = viso & ((z > 1768) | (D < 62) | (a > 56) & (z > 1712)); capo = zona & ~((rosa > 26) & (S[..., 0] > 100)); ft = testa.astype(np.float32); m = sfuma(capo.astype(np.float32), 10) / np.maximum(sfuma(ft, 10), .05); fondo = np.stack([media(C[..., j], viso & ~capo, 22) for j in range(3)], -1); scuro = np.median(C[capo], axis=0) * (2.2 if t.corpo.startswith('eclissario') else 1.); C = np.where(zona[..., None], mescola(np.where(capo[..., None], fondo, C), scuro, liscio(.30, .92, m)), C); C = np.where((zona & (m > .02) & (m < .98))[..., None], np.stack([media(C[..., j], viso, 3.5) for j in range(3)], -1), C); L = C @ LUCE
    # una pelle sola: il chiaro e scuro resta, le chiazze rosa e gialle no
    w = sfuma((testa & (m < .3) & (rosa > 20) & (S[..., 0] > 70)).astype(np.float32), 1.5) * testa; C = mescola(C, L[..., None] * np.array(tono), w)
    # ombre
    # il sopracciglio finiva in una riga sottile che scendeva fino alla tempia: si toglie, la coda muore poco dopo l'angolo dell'occhio
    zt = davanti & (z > 1742) & (z < 1792) & (a > 46) & (a < 88) & (m < .05); lt = media(L, zt | davanti & (z > 1735) & (z < 1800) & (a > 40), 9); riga = zt & (L < .95 * lt); riga = sfuma(riga.astype(np.float32), 1.6) > .12; puro = np.stack([media(C[..., j], davanti & ~riga & (m < .05) & (a > 47), 6) for j in range(3)], -1); C = mescola(C, puro, sfuma(riga.astype(np.float32), .8) * liscio(49, 54, a) * zt); L = C @ LUCE
    zb = zb or (1683.8 if donna else 1680.); naso = 1699. if donna else 1696.; mento = .34 * sotto * bolla(a, z - zb + giu + 7, 12.5, 3.4)
    o = .24 * orbite * bolla(a - 19, z - 1752, 9, 8) + .16 * orbite * bolla(a - 37, z - 1754, 22, 4.5) + .10 * orbite * bolla(a - 30, z - 1734, 17, 4) + .22 * bolla(a, z - naso + 1, 11, 3.2) + .10 * bolla(a - 12, z - 1722, 4, 14) + solco * tratto(a, z, 18, naso + 4, 31, zb + 4, 3.2) + incavo * tratto(a, z, 60, 1712, 40, 1682, 11) + .16 * bolla(a - largo - 1.5, z - zb, 3.2, 3)
    C = np.where(davanti[..., None], C * (1 - np.clip(o, 0, .7)[..., None] * np.array([.80, 1., 1.05])) * (1 + guance * (liscio(60, 85, D) * bolla(a - 47, z - 1704, 17, 13))[..., None] * np.array([.35, -.55, -.45])), C)
    # il sottomento e il collo sotto la mandibola stanno in ombra: di fronte il mento si stacca dal collo
    n = z - (np.interp(D, [-40, 0, 40, 125], [1712, 1694, 1672, 1644]) if donna else np.interp(D, [-40, 0, 40, 130], [1706, 1690, 1667, 1637])); om = .14 * liscio(1.5, -7, n) * liscio(1575, 1628, z) * liscio(-10, 35, D) * testa; C = C * (1 - sfuma(om.astype(np.float32), 2.)[..., None] * np.array([.80, 1., 1.02]))
    # labbra: la forma si disegna sulla rete, non su quello che c'era. Dentro la bocca resta buio
    b = davanti & (D > 95) & (np.abs(z - zb + 4) < 19) & (a < 34); iz, ix = np.clip(np.round(z - zb).astype(int) + 24, 0, 47), np.clip(np.round(a).astype(int), 0, 39); E = np.zeros((48, 40)); np.maximum.at(E, (iz[b], ix[b]), D[b]); E = np.maximum.reduce([E, np.roll(E, 1, 0), np.roll(E, -1, 0)]); dentro = b & (E[iz, ix] - D > 3.2) & (np.abs(z - zb) < 6) & (a < largo - 2); f = b & ~dentro
    d = z - zb - .9 * (a / largo) ** 2 + .8 * np.exp(-(a / 5.) ** 2); q = np.clip(1 - (a / largo) ** 2, 0, 1); hs = su * q ** .8 * (1 - .26 * np.exp(-(a / 3.2) ** 2)) + .01; hg = giu * q ** .55 + .01; cl = np.array(labbra); lp = L[davanti & (np.abs(z - 1700) < 12) & (a > 25) & (a < 45)]; base = float(np.median(lp))
    velo = sfuma((b & (d > -giu - 3) & (d < su + 3) & (a < largo + 9)).astype(np.float32), 3) * f; C = mescola(C, base * np.array(tono), velo); C = np.where(f[..., None], C * (1 - np.clip(mento, 0, .6)[..., None] * np.array([.85, 1., 1.05])), C)
    sop = liscio(-.3, .3, d) * liscio(hs + 1.1, hs - 1.3, d) * liscio(largo + .5, largo - 2, a) * f * .92; sot = liscio(.3, -.3, d) * liscio(hg + 1.3, hg - 1.5, -d) * liscio(largo + .5, largo - 2.5, a) * f * .92; ts, tg = np.clip(d / hs, 0, 1), np.clip(-d / hg, 0, 1)
    C = mescola(C, cl * (.80 + .08 * ts)[..., None], sop); C = mescola(C, cl * (.80 + .30 * np.sin(np.pi * np.clip(tg * .95 + .06, 0, 1)) * (1 + .22 * np.exp(-(a / 6.) ** 2)))[..., None], sot); C = np.where(b[..., None], C * (1 - .74 * np.exp(-(d / .85) ** 2) * liscio(largo + 1.5, largo - 2, a))[..., None], C); t.c[R] = np.where(dentro[..., None], cl * .16, C)
    # denti e gola: a bocca chiusa non si vedono mai, ma nelle reti semplificate le labbra lasciano una fessura e lì spuntava una riga chiara
    t.c[t.isola(lambda p: p['capo'] > .8 and p['min'][2] > 1635 and p['max'][2] < 1735 and p['max'][0] < 40 and p['min'][0] < -20 and p['n'] > 300)] = cl * .13
def collo(t, tono):
    """il davanti del collo dell'Eclissario sta in un altro angolo dell'immagine e volto() non ci arriva: era più grigio e senza ombra, di profilo una toppa chiara con lo stacco dritto"""
    q = t.isola(lambda p: p['opaco'] and .4 < p['capo'] < .8 and p['min'][2] > 1500 and 1660 < p['max'][2] < 1690 and p['n'] > 400); w = q * liscio(4, 14, t.S[..., 0] - t.S[..., 2]) * liscio(55, 90, t.S[..., 0])
    r = (q | t.isola(lambda p: p['opaco'] and p['capo'] > .5 and p['max'][2] > 1700 and p['n'] > 1500)) & (t.S[..., 0] > 60) & (t.z < 1665) & (t.z > 1540); L0 = t.c @ LUCE; f = r * liscio(1665, 1645, t.z) * liscio(.97, .90, L0 / np.maximum(media(L0, r, 13), 1e-4)); f = sfuma(f.astype(np.float32), 2.) * r; t.c = t.c * (1 - f[..., None]) + np.stack([media(t.c[..., j], r & (f < .1), 13) for j in range(3)], -1) * f[..., None]      # due segni scuri di traverso sul collo
    om = .47 * liscio(1.5, -7, t.z - np.interp(t.D, [-40, 0, 40, 130], [1706, 1690, 1667, 1637])) * liscio(1575, 1650, t.z) * liscio(-12, 22, t.D); L = (t.c @ LUCE * 1.04 * (1 - om))[..., None]; t.c = t.c * (1 - w[..., None]) + L * np.array(tono) * w[..., None]; print('collo', int((w > .5).sum()))
def bianco(t):
    """l'alone rosa sopra il bordo rosso delle maniche: la stoffa resta crema fino alla cucitura"""
    q = t.isola(lambda p: p['braccio'] > .2 and p['n'] > 900 and p['min'][2] < 1140 and p['max'][2] > 1400); S = t.S; rg = S[..., 0] / np.maximum(S[..., 1], 1); L = t.c @ LUCE; buona = q & (rg < 1.13); crema = np.median(t.c[buona] / L[buona][:, None], axis=0); rosso = q & (rg > 1.75); r = np.where(rosso.sum(1) > .5 * np.maximum(q.sum(1), 1))[0]; r = r[r > np.where(q.any(1))[0].mean()].min(); w = q * liscio(1.06, 1.16, rg) * (np.arange(q.shape[0])[:, None] < r - 1); print('orlo rosso della manica alla riga', r)
    t.c = t.c * (1 - w[..., None]) + np.maximum(t.c[..., 1:2] / crema[1], .80 * np.median(L[buona])) * crema * w[..., None]
def ciglia(t, resta=.42):
    """il sopracciglio finisce sottile: dalla metà in fuori si stringe attorno alla sua linea, fino a 'resta' della sua altezza"""
    viso = t.isola(lambda p: p['n'] > 5000 and p['capo'] > .9 and p['min'][2] > 1600); a = np.abs(t.x); z = t.z; q = viso & (t.D > 20) & (z > 1752) & (z < 1790) & (a > 8) & (a < 66); L = t.c @ LUCE; pelle = media(L, viso & (z > 1740) & (z < 1800) & (L > .12), 14); b = q & (L < .62 * pelle); puro = np.stack([media(t.c[..., j], q & (L > .85 * pelle), 9) for j in range(3)], -1); w = np.zeros(L.shape, np.float32)
    vicino = np.abs(z - 1763 - (a - 15) * .19) < 9; X, Z = [], []
    for x in range(18, 52):
        m = b & vicino & (np.abs(a - x) < .75)
        if m.sum() > 12: X.append(x); Z.append((np.median(z[m]), (np.percentile(z[m], 94) - np.percentile(z[m], 6)) / 2))
    Z = np.array(Z); linea = np.polyfit(X, Z[:, 0], 2); h = np.median(Z[:, 1]) * np.interp(a, [24, 54, 60], [1.05, resta, .0]); d = z - np.polyval(linea, a); w = liscio(h - .1, h + .9, np.abs(d)) * liscio(24, 32, a) * liscio(-7.5, -5.5, d) * liscio(9, 7, d); print('linea', np.round(linea, 4), 'mezza altezza', np.median(Z[:, 1]))
    w = sfuma(w.astype(np.float32), .8) * q; t.c = t.c * (1 - w[..., None]) + puro * w[..., None]; print('ciglia', int((w > .5).sum()))
def sopracciglia(t, punti, mezzo=3., colore=(.030, .021, .017), pende=.55, pieno=1.):
    """le sopracciglia di ogni volto, disegnate da capo pelo per pelo. punti: la linea di mezzo (mm dal naso, quota) sulla testa di partenza; mezzo: metà altezza dove sono più folte; pende: quanto sono coricati i peli"""
    viso = t.isola(lambda p: p['n'] > 5000 and p['capo'] > .9 and p['min'][2] > 1600); a, z = np.abs(t.x), t.z; zona = viso & (t.D > 10) & (z > 1740) & (z < 1806) & (a < 82); L = t.c @ LUCE; pelle = media(L, zona & (L > .10), 14); vecchia = 1763 + (a - 15) * .19 - .0012 * np.maximum(a - 30, 0) ** 2
    via = zona & (L < .80 * pelle) & (z > 1756.5 + .06 * np.maximum(a - 20, 0)) & (np.abs(z - vecchia) < 13); via |= (t.corpo == 'ninja') & zona & (L < .86 * pelle) & (a < 46) & (z < 1785) & (z > np.interp(a, [18, 21, 25, 29, 33, 39], [1743, 1747, 1751.5, 1753, 1754, 1755]));      # il Ninja le aveva più basse e più vicine al naso
    via = sfuma(via.astype(np.float32), 1.4) > .10; buona = zona & ~via & (L > .72 * pelle); puro = np.stack([media(t.c[..., j], buona, 11) for j in range(3)], -1); w = sfuma((via & zona).astype(np.float32), 1.2)[..., None] * zona[..., None]; w = np.clip(w * 1.5, 0, 1); t.c = t.c * (1 - w) + puro * w
    px, pz = np.array(punti, float).T; k = np.polyfit(px, pz, min(3, len(px) - 1)); lin_ = np.polyval(k, np.clip(a, px[0], px[-1])); lungo = np.clip((a - px[0]) / (px[-1] - px[0]), -.2, 1.2); m = mezzo * np.interp(lungo, [-.2, 0, .10, .32, .62, .86, 1., 1.2], [.55, .72, .92, 1., .86, .52, .20, .1]); d = z - lin_
    caso = np.random.default_rng(7).random(4096); filo = lambda f, s: np.interp((np.where(t.x > 0, a, a + 71.3) - d / np.tan(1.25 - pende * 1.35 * np.clip(lungo * 1.8, 0, 1)) ) * f % 4000, np.arange(4096), caso) * s; pelo = filo(2.4, .55) + filo(5.1, .45); e = np.abs(d) / m
    q = liscio(1.35, .62, e + (.5 - pelo) * 1.1) * liscio(-.07, .10, lungo + (pelo - .5) * .10) * liscio(1.06, .84, lungo + (pelo - .5) * .10) * np.interp(lungo, [0, .22, 1], [.66, 1, .9]) * pieno * zona; q = sfuma(q.astype(np.float32), .45) * zona; t.c = t.c * (1 - .94 * q[..., None]) + np.array(colore) * (.55 + .9 * pelo)[..., None] * .94 * q[..., None]; print('sopracciglia', int((q > .5).sum()))
RADICI = dict(eclissario=(.150, .130, .126), eclissario_f=(.300, .285, .290), sciamana=(.036, .023, .016), ninja=(.0165, .0155, .0165))
def radici(t):
    """la radice dipinta sulla pelle: lungo l'attaccatura peli corti che vanno indietro, radi nel primo centimetro e poi fitti. Sta sotto la peluria e i fili lunghi (chiome.py), così fra una scheda e l'altra non si vede mai cuoio nudo né un orlo netto"""
    uomo = not t.corpo.endswith('_f'); q = t.isola(lambda p: p['opaco'] and p['capo'] > .5 and p['max'][2] > 1700 and p['n'] > 1500); viso = q & (t.z > 1600); alto = q & (t.z > 1700); C = np.array([0., (t.D[alto].max() + t.D[alto].min()) / 2 - 12, t.z[alto].max() - 88]); X = np.stack([t.x, t.D - C[1], t.z - C[2]], -1); r_ = np.linalg.norm(X, axis=-1) + 1e-6; phi = np.arctan2(X[..., 0], X[..., 1]); th = np.arccos(np.clip(X[..., 2] / r_, -1, 1)); g = np.abs(np.degrees(phi)); AT = np.array(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'attaccature.json')))[t.corpo + '_base']); o = np.interp(g, np.arange(0, 181, 5), AT)
    if uomo: o = o * (1 + .050 * np.exp(-(g / 11.) ** 2) - .085 * np.exp(-((g - 31.) / 14.) ** 2) - .030 * liscio(78, 58, g))
    if uomo: o = o - .10 * np.exp(-((g - 112.) / 13.) ** 2)      # dietro l'orecchio le ciocche vanno già all'indietro: la radice dipinta restava scoperta, una macchia bruna
    s = (o - th) * r_; caso = np.random.default_rng(3).random(4096); arco = np.degrees(phi) * 1.62 + 400; righe = lambda f, w: np.interp((arco + w * s * np.sign(phi)) * f % 4000, np.arange(4096), caso); pelo = .55 * righe(1.3, .35) + .45 * righe(2.9, .20); onda = 2.2 * np.sin(np.degrees(phi) * .43) + 1.6 * np.sin(np.degrees(phi) * 1.07)
    k = liscio(-5., 11., s + onda + (pelo - .5) * 11.) * viso * (1 - liscio(79.5, 82.5, np.abs(t.x)) * liscio(1772, 1766, t.z) * liscio(5, 12, t.D)); vecchia = viso & (s > -16) & (s < 60); L = t.c @ LUCE; da = 30 if uomo else 14; buona = viso & (s < -da) & (s > -da - 31) & (L > .16); pelle = np.stack([media(t.c[..., j], buona, 26) for j in range(3)], -1); w = (liscio(-da - 1, 8 - da, s) * viso * (g < (134 if t.corpo == 'sciamana' else 100)))[..., None]; t.c = t.c * (1 - w) + pelle * w
    k = (np.where(g < 100, k, liscio(0, 5, s) * viso) * .96)[..., None]; col = np.array(RADICI.get(t.corpo) or RADICI[t.corpo.split('_')[0]]); t.c = t.c * (1 - k) + col * (.72 + .5 * pelo)[..., None] * k; print('radici', int((k > .5).sum()))
def allarga(t):
    """il colore delle isole trabocca nel vuoto attorno: sulle cuciture il gioco leggeva il bianco di fuori, una riga di puntini chiari lungo guancia e orecchio"""
    from scipy.ndimage import distance_transform_edt as vicini, binary_dilation; from PIL import ImageDraw
    h, w = t.m.I.shape; im = Image.new('1', (w, h)); di = ImageDraw.Draw(im)
    for p in json.load(open(f'{t.lav}/corpo.json'))['pezzi']:      # frecce, faretra e foderi stanno nella stessa immagine ma non sono isole del corpo: il loro posto non si copre
        if p['nome'].startswith('guerriero'): continue
        uv = np.array(p['uv'], float).reshape(-1, 2) * [w, h]
        for f in np.array(p['f']).reshape(-1, 3): di.polygon([tuple(q) for q in uv[f]], fill=1, outline=1)
    altri = binary_dilation(np.asarray(im), iterations=5)
    for k, pr in ((0, lambda p: p['opaco']),):
        q = t.isola(pr); d, (iy, ix) = vicini(~q, return_indices=True); via = (t.m.I < 0) & (d < 24) & ~altri; t.c[via] = t.c[iy[via], ix[via]]; t.n[via] = t.n[iy[via], ix[via]]; print('allargate', int(via.sum()))
def eclissario(t): neri(t); occhi(t); volto(t, (1.64, .870, .575), (.225, .112, .090), 1.15, .80, 23., 5.4, 7.6, incavo=.18, solco=.12); collo(t, (1.64, .870, .575))
def neri(t):
    x, D, z = t.x, t.D, t.z; onda = lambda f, g=0.: np.sin(2 * math.pi * (f + g)); cresta = lambda a: 1 - 2 * np.abs(np.sin(math.pi * a)) ** .8      # valli strette e creste larghe, come la stoffa che pende
    # il mantello: pieghe che nascono alla spalla e si allargano fino all'orlo
    q = t.isola(lambda p: p['max'][2] > 1500 and p['min'][2] < 700); d = np.clip((1590 - z) / 940, 0, 1); f = (x - 60) / (74 + 66 * d) + .16 * np.sin(z / 170. + .8) + .09 * np.sin(z / 61. + x / 90.); h = (1.5 + 13 * d ** .8) * (.72 * onda(f) + .34 * onda(f * 1.73, .31) + .16 * onda(f * 3.1, .7)); pieghe(t, q, h * q, .56 + .20 * liscio(.25, 0, d) - .10 * liscio(.55, 1, d) + .12 * np.sin(x / 95. + z / 240.)); orlo(t, q)
    # le falde
    q = t.isola(lambda p: 1120 < p['max'][2] < 1200 and 400 < p['min'][2] < 830 and p['n'] < 600); a = np.arctan2(x, D + 20); d = np.clip((1140 - z) / 620, 0, 1); f = a * (3.6 - 1.1 * d) + .13 * np.sin(z / 120. + a * 2); h = (1.2 + 8 * d) * (.75 * onda(f, .1) + .32 * onda(f * 1.8, .4)); pieghe(t, q, h * q, .52 + .14 * np.sin(a * 3 + 1)); orlo(t, q, 1.3, 1.15)
    # la giacca: si stringe in vita e tira sotto le braccia
    q = t.isola(lambda p: p['max'][2] > 1580 and 1100 < p['min'][2] < 1140 and p['n'] > 900); a = np.arctan2(x, D); vita = liscio(1290, 1140, z); asc = liscio(60, 150, np.abs(x)) * liscio(1300, 1440, z) * liscio(1580, 1500, z); h = vita * 3.6 * cresta(a * 3.4 + .10 * np.sin(z / 30.)) + asc * 3.4 * onda((z * .8 + np.abs(x) * .9) / 58.) + 1.2 * onda((z + .5 * np.abs(x)) / 92. + .2 * np.sin(x / 50.)); luce = .44 + .26 * liscio(1420, 1570, z) + .20 * liscio(.25, .8, np.abs(np.sin(a * 1.0 + .4))) * liscio(1200, 1350, z) - .10 * vita; pieghe(t, q, h * q, luce); orlo(t, q, 1.25, 1.15)
    # le maniche: anelli al gomito e al polso, lisce sulla spalla
    q = t.isola(lambda p: p['max'][0] > 440 and p['min'][2] > 1140 and p['min'][2] < 1290 and p['n'] > 900 and p['braccio'] < .9 or p['max'][0] > 440 and p['n'] > 1000 and p['min'][2] > 1100 and p['max'][2] < 1340 and p['min'][1] < 60); l = np.abs(x); g = np.arctan2(z - 1330, D - 60); an = lambda c, w: np.exp(-((l - c) / w) ** 2); ra = l + 9 * np.sin(g * 2 + l / 40.); h = 3.4 * an(330, 62) * cresta(ra / 25.) + 2.6 * an(505, 48) * cresta(ra / 20.) + 1.8 * an(215, 45) * onda((l + (z - 1450) * .7) / 44.); pieghe(t, q, h * q, .50 + .22 * liscio(-20, 45, z - np.interp(l, [120, 300, 480, 600], [1500, 1400, 1290, 1200])))
    # calzoni e gambali di stoffa
    q = t.isola(lambda p: p['max'][2] > 480 and p['max'][2] < 1200 and p['min'][2] < 500 and p['n'] > 1500 and p['max'][0] > 190); gx = np.sign(x) * 105; g = np.arctan2(x - gx, D - 15); h = 3.0 * np.exp(-((z - 545) / 75) ** 2) * cresta((z + 14 * np.sin(g * 2)) / 34.) + 3.2 * liscio(620, 900, z) * onda(g * .9 + (z / 260.)) + 2.2 * np.exp(-((z - 180) / 70) ** 2) * cresta((z + 10 * np.sin(g * 2 + 1)) / 28.); pieghe(t, q, h * q, .46 + .12 * np.sin(g + .5))
    t.rilievo(1.); capelli(t, .62, (.970, .990, 1.07), .85, 1.45)
def eclissario_f(t): neri(t); occhi(t); volto(t, (1.64, .870, .575), (.238, .080, .084), 1., 1.1, 21.5, 6.6, 8.4, incavo=.14, solco=.02)
def schede(lav, R, tinta):
    """le chiome a schede: i fili di fili.py (fili.png nella cartella) entrano piccoli, già tinti, nell'immagine del corpo. Da vicino il gioco usa l'immagine intera (opaco.ts); questa serve all'ombra, alla folla, da lontano e ai telefoni"""
    im = Image.open(f'{lav}/bc_nuovo.png').convert('RGBA'); f = np.asarray(Image.open(f'{lav}/fili.png'), float) / 255; w, h = R[2] - R[0], R[3] - R[1]; giu = lambda a: np.asarray(Image.fromarray(a.astype(np.float32)).resize((w, h), Image.BOX)); a = giu(f[..., 3]); c = giu(f[..., 0] * f[..., 3]) / np.maximum(a, .02); c = np.where(a > .02, c, giu(f[..., 0])); c = .25 * c.mean() + .75 * c
    im.paste(Image.fromarray((np.clip(np.dstack([c[..., None] * np.array(tinta), a * 255 * 1.15]), 0, 255) + .5).astype(np.uint8), 'RGBA'), R[:2]); im.save(f'{lav}/bc_nuovo.png')
SCHEDE = dict(eclissario=((1580, 8, 2018, 544), (230, 231, 237)), eclissario_f=((1512, 8, 1950, 544), (230, 231, 237)), sciamana=((116, 100, 644, 484), (100, 63, 42)), sciamana_f=((104, 780, 624, 1160), (108, 67, 42)), ninja=((124, 8, 564, 496), (72, 67, 69)), ninja_f=((120, 8, 556, 496), (80, 76, 77)))
def sciamana(t): bianco(t); occhi(t); capelli(t); volto(t, (1.73, .848, .500), (.232, .082, .072), 1., .9, 23.5, 5.6, 8.0, guance=.08, incavo=.05, solco=.08)
def sciamana_f(t): bianco(t); occhi(t); capelli(t); volto(t, (1.73, .848, .505), (.272, .094, .078), .8, .60, 21., 6.8, 9.0, guance=.16, incavo=.02, solco=0, zb=1686.7)
def ninja(t): capelli(t); occhi(t); volto(t, (1.76, .840, .480), orbite=1.3)
def occhi(t, grigio=0.):
    """Il bianco dell'occhio era una striscia dritta fra due bande brune: ora è tondo, in ombra sotto la palpebra e verso gli angoli. grigio: quanto si spegne il colore dell'iride"""
    for k, p in enumerate(t.m.pezzi):
        if not (p['opaco'] and p['n'] == 416 and p['capo'] > .9 and p['min'][2] > 1725 and p['max'][2] < 1772): continue
        q = t.m.I == k; a = np.abs(t.x); ca, cz = p['max'][0] - 16., (p['min'][2] + p['max'][2]) / 2; r = np.hypot(a - ca, t.z - cz); w = (liscio(6.1, 7., r) * q)[..., None]; om = (1 - .58 * liscio(1.5, 7.5, t.z - cz)) * (1 - .50 * liscio(7, 15.5, np.abs(a - ca)))
        L = (t.c @ LUCE)[..., None]; g = (q * liscio(6.6, 6., r) * grigio)[..., None]; t.c = t.c * (1 - g) + L * np.array([1.02, 1.0, .92]) * g; t.c = t.c * (1 - w) + om[..., None] * np.array([.335, .300, .268]) * w; print('occhi', int(q.sum()))
def ninja_f(t): capelli(t, 1.45, forza=1.45); occhi(t, .55); volto(t, (1.76, .840, .480), orbite=1.1)      # la coda nera era una macchia: più luce, e più stacco fra un filo e l'altro
if __name__ == '__main__':
    corpo, lav = sys.argv[1:3]; t = Tela(corpo, lav); globals()[corpo](t); sopracciglia(t, [(14, 1766), (28, 1769), (43, 1771), (58, 1767)], pieno=0); radici(t); allarga(t); t.salva(); corpo in SCHEDE and schede(lav, *SCHEDE[corpo]); print(corpo, 'tinte fatte')
