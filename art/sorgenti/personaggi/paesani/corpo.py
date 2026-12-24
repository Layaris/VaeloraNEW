"""Corpi dei cinque paesani: base anatomica CC0 (MPFB2), età, corporatura e volto propri per ognuno."""
import os, sys, gzip, json
import numpy as np
from geo import *
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.abspath(os.path.join(QUI, '../../../../strumenti/blender')))
import base_umana as bu
def due(k, w): return {f'{k.replace("*", s)}': w for s in 'lr'}

MASCHERA = {}
def scolpisci(v, f, uv, oc, dati, arco=1., angoli=0., indietro=.0015, mento=0., labbra=0., solco=.55, mascella=1., filtro=1., zigomo=0.):
    """Ritocchi che i comandi della base non danno: linea della bocca curva, labbra dietro la linea naso-mento, mento, sottogola."""
    if not MASCHERA: from PIL import Image; MASCHERA['l'] = np.asarray(Image.open(dati + '/textures/mpfb_lips.jpg').convert('L')) / 255.
    im = MASCHERA['l']; H, W = im.shape; la = np.zeros(len(v))
    for q, u in zip(f, uv):
        for i, (a, b) in zip(q, u): la[i] = max(la[i], im[min(H - 1, int((1 - b) * H)), min(W - 1, int(a * W))])
    v = v.copy(); g = lambda t, s: np.exp(-(t / s) ** 2); X = lambda: np.abs(v[:, 0]); L = np.where(la > .5)[0]; me = L[np.abs(v[L, 0]) < .0015]; lz = v[me]; fr = lz[:, 1].min(); cu = me[np.argmax(v[me, 1])]; zm = v[cu, 2]; lar = X()[L].max(); medio = np.abs(v[:, 0]) < .0015; testa = v[:, 2] > oc[2] - .16
    na = v[medio & (v[:, 2] < oc[2] - .012) & (v[:, 2] > zm + .008)]; na = na[na[:, 1].argmin()]; giu = lz[:, 2].min(); fm = v[medio & (v[:, 2] < giu - .008) & (v[:, 2] > giu - .034)]; me_ = fm[fm[:, 1].argmin()]; davanti = testa * np.clip((oc[1] + .030 - v[:, 1]) / .02, 0, 1)
    # mento: un accenno in avanti
    v[:, 1] -= mento * g(X(), .017) * g(v[:, 2] - me_[2], .013) * davanti; my = me_[1] - mento
    # labbra: mai oltre la linea che va dalla punta del naso al mento
    linea = na[1] + (my - na[1]) * (na[2] - zm) / (na[2] - me_[2]); d = max(0., linea + indietro - fr); v[:, 1] += d * g(X(), .030) * np.where(v[:, 2] > zm, g(v[:, 2] - zm, .017), g(v[:, 2] - zm, .015)) * davanti
    # il taglio della bocca: meno fondo
    f_ = np.interp(X()[L], [0, lar], [0, 1]); pr = np.interp(f_, [0, .3, .6, .85, 1], [np.percentile(v[L[(f_ >= a) & (f_ < b)], 1], 8) for a, b in ((0, .15), (.2, .4), (.5, .7), (.75, .92), (.9, 1.01))]); so = v[L, 1] - pr - .0022; v[L, 1] -= solco * np.maximum(so, 0) * (f_ < .93)
    # linea curva: goccia al centro, onda ai lati, arco del labbro di sopra
    u = X() / lar; c = arco * (-.0011 * g(u, .20) + .0010 * g(u - .46, .22) - .0004 * g(u - .85, .14)) + angoli * np.clip(u, 0, 1.25) ** 2.5 * g(np.maximum(u - 1, 0), .3); v[:, 2] += c * g(v[:, 2] - zm, .0075) * davanti; su = la * (v[:, 2] > zm + .004) * davanti; v[:, 2] += arco * su * (-.0007 * g(u, .10) + .0008 * g(u - .24, .13))
    if labbra: v[:, 1] -= labbra * la * g(u, .75) * davanti
    # solco sotto il naso
    v[:, 1] += filtro * .0011 * g(X(), .0032) * g(v[:, 2] - (na[2] + zm) / 2 + .001, .0065) * davanti; v[:, 1] -= filtro * .0005 * g(X() - .0062, .0025) * g(v[:, 2] - (na[2] + zm) / 2 + .001, .0065) * davanti
    # zigomo leggero
    if zigomo: q = zigomo * g(X() - .050, .015) * g(v[:, 2] - (oc[2] - .026), .011) * np.clip((oc[1] + .06 - v[:, 1]) / .03, 0, 1) * testa; v[:, 1] -= q * .75; v[:, 0] += np.sign(v[:, 0]) * q * .5; q = zigomo * .6 * g(X() - .046, .014) * g(v[:, 2] - (zm + .004), .014) * np.clip((oc[1] + .06 - v[:, 1]) / .03, 0, 1) * testa; v[:, 1] += q
    # sotto la mascella la pelle rientra: lo stacco fa ombra
    if mascella: bordo = np.interp(v[:, 1], [me_[1], oc[1] + .030, oc[1] + .085], [me_[2] - .016, me_[2] + .000, me_[2] + .034]); e = bordo - v[:, 2]; q = mascella * .0050 * np.clip(e / .010, 0, 1) * g(np.maximum(e - .012, 0), .030) * np.clip((oc[1] + .095 - v[:, 1]) / .03, 0, 1) * testa; ex = v[:, 0] / np.maximum(X(), .001) * np.clip(X() / .03, 0, 1); v[:, 0] -= ex * q; v[:, 1] += q * np.clip(1.2 - X() / .05, .2, 1); v[:, 2] += q * .4
    return v, zm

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
        o_ = [C[sorted({v for i, x in enumerate(groups) if x == f'helper-{k}-eye' for v in faces[i]})].mean(0) for k in 'lr']; s.v, s.bocca = scolpisci(s.v, s.f, s.uv, o_[0], dati, **sch.get('scolpito', {}))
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
