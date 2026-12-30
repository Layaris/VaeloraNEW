"""Dall'immagine al corpo: per ogni punto dell'immagine dice dove sta sul corpo a riposo (millimetri: x di lato, D avanti, z quota), verso dove guarda e a quale pezzo appartiene. Serve a tinte.py per ritoccare i colori dove servono, in misure vere."""
import json
import numpy as np
class Mappa:
    def __init__(s, lav, lato=2048):
        d = json.load(open(f'{lav}/corpo.json')); s.lato = lato; s.P = np.full((lato, lato, 3), np.nan, np.float32); s.N = np.zeros((lato, lato, 3), np.float32); s.I = np.full((lato, lato), -1, np.int32); s.TU = np.zeros((lato, lato, 3), np.float32); s.pezzi = []; s.via = d['via']
        for p in d['pezzi']:
            if not p['nome'].startswith('guerriero'): continue
            v = np.array(p['v']).reshape(-1, 3)[:, [0, 2, 1]] * 1e3; u = np.array(p['uv']).reshape(-1, 2) * lato; f = np.array(p['f']).reshape(-1, 3); T = np.array(p['capo']); B = np.array(p['braccio'])
            # isole: vertici con lo stesso posto nell'immagine sono lo stesso punto
            k = np.unique(np.round(u * 4).astype(np.int64) @ np.array([1 << 20, 1]), return_inverse=True)[1].ravel(); g = np.arange(k.max() + 1); fk = k[f]
            while True:
                m = g[fk].min(1); q = g.copy(); [np.minimum.at(q, fk[:, i], m) for i in range(3)]; q = q[q]
                if (q == g).all(): break
                g = q
            isola = g[fk[:, 0]]; base = len(s.pezzi); nomi, isola = np.unique(isola, return_inverse=True); isola = isola.ravel()
            for i in range(len(nomi)): q = np.unique(f[isola == i]); s.pezzi.append(dict(min=v[q].min(0).round(), max=v[q].max(0).round(), u=np.r_[u[q].min(0), u[q].max(0)].round(), capo=T[q].mean(), braccio=B[q].mean(), opaco=p['opaco'], n=int((isola == i).sum())))
            nn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); nn = -nn / np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); vn = np.zeros_like(v); [np.add.at(vn, f[:, i], nn) for i in range(3)]; vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-9)
            for t in range(len(f)):
                a, b, c = u[f[t]]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c) - 1.5).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c) + 1.5).astype(int); x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, lato), min(y1, lato); de = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
                if abs(de) < 1e-6 or x1 <= x0 or y1 <= y0: continue
                X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); l0 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / de; l1 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / de; l2 = 1 - l0 - l1; e = 1.6 / max(np.sqrt(abs(de)), 1.6); m = np.minimum(np.minimum(l0, l1), l2); ok = m > -min(e, .5); W = np.stack([l0, l1, l2], -1)[ok]; yy, xx = Y[ok].astype(int), X[ok].astype(int); pieno = m[ok] > -1e-4; lib = pieno | (s.I[yy, xx] < 0); yy, xx, W = yy[lib], xx[lib], W[lib]
                s.P[yy, xx] = W @ v[f[t]]; s.N[yy, xx] = W @ vn[f[t]]; s.I[yy, xx] = base + isola[t]
