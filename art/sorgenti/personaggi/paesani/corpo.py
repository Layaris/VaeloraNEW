"""Corpi dei cinque paesani: base anatomica CC0 (MPFB2), età, corporatura e volto propri per ognuno."""
import os, sys, gzip, json
import numpy as np
from geo import *
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.abspath(os.path.join(QUI, '../../../../strumenti/blender')))
import base_umana as bu
def due(k, w): return {f'{k.replace("*", s)}': w for s in 'lr'}

class Corpo:
    """v, f, uv per angolo, ossa (testa, coda, padre), pesi {osso: array}. Metri, z in alto, fronte -Y, sinistra +X."""
    def __init__(s, dati, sch):
        T = dati + '/targets'; M = T + '/macrodetails'; verts, faces, groups, uvs, fuv = bu.leggi_obj(dati + '/3dobjs/base.obj'); co = [list(v) for v in verts]
        ses = 'male' if sch['sesso'] == 'm' else 'female'; vec = sch.get('vecchio', 0.); mus, pes, alt, pro = sch.get('muscoli', .5), sch.get('peso', .5), sch.get('alto', .5), sch.get('proporzioni', .8)
        for eta, we in (('young', 1 - vec), ('old', vec)):
            if we <= 0: continue
            for raz, w in sch.get('origine', dict(asian=.7, caucasian=.3)).items(): bu.applica(co, f'{M}/{raz}-{ses}-{eta}.target.gz', w * we)
            for m, wm in zip(('minmuscle', 'averagemuscle', 'maxmuscle'), bu.pesi3(mus)):
                for p, wp in zip(('minweight', 'averageweight', 'maxweight'), bu.pesi3(pes)):
                    k = wm * wp * we
                    if k < 1e-4: continue
                    bu.applica(co, f'{M}/universal-{ses}-{eta}-{m}-{p}.target.gz', k)
                    for h, wh in (('minheight', max(0, 1 - 2 * alt)), ('maxheight', max(0, 2 * alt - 1))): bu.applica(co, f'{M}/height/{ses}-{eta}-{m}-{p}-{h}.target.gz', k * wh)
                    for q, wq in (('uncommonproportions', max(0, 1 - 2 * pro)), ('idealproportions', max(0, 2 * pro - 1))): bu.applica(co, f'{M}/proportions/{ses}-{eta}-{m}-{p}-{q}.target.gz', k * wq)
        for k, w in sch.get('forme', {}).items(): bu.applica(co, f'{T}/{k}.target.gz', w)
        C = np.array(co); C = np.stack([C[:, 0], -C[:, 2], C[:, 1]], 1) * .1; g = np.array(groups, object); corpo = [i for i, q in enumerate(groups) if q == 'body']; us = np.array(sorted({v for i in corpo for v in faces[i]})); m = {v: k for k, v in enumerate(us)}
        C[:, 2] -= C[us, 2].min(); 
        # testa un filo più piccola, poi l'altezza voluta
        R = dati + '/rigs/standard'; rig = json.load(open(R + '/rig.game_engine.json')); rig = rig.get('bones', rig); W = json.load(open(R + '/weights.game_engine.json'))['weights']; cubi = {}
        for i, q in enumerate(groups):
            if q.startswith('joint-'): cubi.setdefault(q, set()).update(faces[i])
        def punto(C, d):
            t = d['strategy']
            if t == 'CUBE': return C[list(cubi[d['cube_name']])].mean(0)
            if t == 'VERTEX': return C[d['vertex_index']]
            if t == 'MEAN': return C[d['vertex_indices']].mean(0)
            v = d['vertex_indices']; return np.array([C[v[0], 0], C[v[1], 1], C[v[2], 2]])
        wt = np.zeros(len(C)); [wt.__setitem__(v, k) for v, k in W['head']]
        for i, q in enumerate(groups):
            if 'eye' in q or 'teeth' in q or 'tongue' in q or q.startswith(('joint-head', 'joint-mouth', 'joint-l-eye', 'joint-r-eye')): wt[faces[i]] = 1
        ph = punto(C, rig['head']['head']); C = C + (C - ph) * (sch.get('testa', .97) - 1) * wt[:, None]; C *= sch['altezza'] / C[us, 2].max()
        s.v = C[us]; s.f = [tuple(m[v] for v in faces[i]) for i in corpo]; s.uv = [tuple(uvs[t] for t in fuv[i]) for i in corpo]; s.sch = sch
        s.ossa = {n: (b.get('parent') or None, punto(C, b['head']), punto(C, b['tail'])) for n, b in rig.items()}
        s.w = {n: np.zeros(len(us)) for n in rig}
        for n, l in W.items():
            if n in s.w:
                for v, k in l:
                    if v in m: s.w[n][m[v]] = k
        t = np.maximum(sum(s.w.values()), 1e-9); s.w = {n: x / t for n, x in s.w.items()}
        s.parti = {}
        for q in ('helper-l-eye', 'helper-r-eye', 'helper-l-eyelashes-1', 'helper-l-eyelashes-2', 'helper-r-eyelashes-1', 'helper-r-eyelashes-2'):
            fs = [faces[i] for i, x in enumerate(groups) if x == q]; u = sorted({v for f in fs for v in f}); k = {v: j for j, v in enumerate(u)}; s.parti[q] = (C[u].copy(), [tuple(k[v] for v in f) for f in fs])
        s.albero()
    def albero(s): s.t = bvh(s.v, s.f)
    def in_posa(s, sol, p):
        """Mette il corpo nella posa p: da qui in poi questa è la posa di riposo del modello."""
        D, P = sol.risolvi(p); s.D0, s.P0 = D, P; v = np.zeros_like(s.v)
        for n, w in s.w.items():
            i = w > 0
            if i.any(): v[i] += w[i, None] * (P[n] + (s.v[i] - s.ossa[n][1]) @ D[n].T)
        s.v0 = s.v; s.v = v; mu = lambda n, q: P[n] + (q - s.ossa[n][1]) @ D[n].T
        s.parti = {k: (mu('head', a), f) for k, (a, f) in s.parti.items()}; s.ossa0 = s.ossa; s.ossa = {n: (q, P[n], mu(n, t)) for n, (q, h, t) in s.ossa.items()}; s.albero(); return s
    def centro(s, z):
        """Asse del busto alla quota z."""
        if not hasattr(s, 'ax'):
            b = sum(s.w[k] for k in s.w if k.startswith(('pelvis', 'spine', 'neck', 'thigh'))); z_ = np.arange(.5, 1.7, .02); s.ax = (z_, np.array([[(lambda q: (q.max() + q.min()) / 2 if len(q) else np.nan)(s.v[(np.abs(s.v[:, 2] - k) < .025) & (b > .8), i]) for i in (0, 1)] for k in z_]))
            for i in (0, 1): a = s.ax[1][:, i]; ok = ~np.isnan(a); a[:] = np.convolve(np.pad(np.interp(z_, z_[ok], a[ok]), 2, mode='edge'), np.ones(5) / 5, 'valid')
        return np.array([np.interp(z, s.ax[0], s.ax[1][:, 0]), np.interp(z, s.ax[0], s.ax[1][:, 1])])
    def pesi(s, P, giri=0):
        """Pesi del corpo nel punto più vicino."""
        nomi = list(s.w); M = np.stack([s.w[k] for k in nomi], 1); R = np.zeros((len(P), len(nomi)))
        for i, p in enumerate(P):
            h = s.t.find_nearest(Vector(p)); q = list(s.f[h[2]]); d = np.linalg.norm(s.v[q] - np.array(h[0]), axis=1); k = 1 / (d + 1e-4) ** 2; R[i] = (M[q] * k[:, None]).sum(0) / k.sum()
        R /= np.maximum(R.sum(1, keepdims=True), 1e-9); return {k: R[:, j] for j, k in enumerate(nomi) if R[:, j].max() > 1e-3}
