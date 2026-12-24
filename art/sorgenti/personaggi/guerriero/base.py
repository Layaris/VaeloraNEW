"""Porta un movimento registrato su un altro scheletro umanoide (file di estrai.mjs) nei canali delle nostre mosse: bacino, petto, testa,
impugnatura, lama, gomiti, piedi. Così si può tagliare, accelerare a tratti, correggere posa per posa e i piedi restano dove appoggiano."""
import json, math
import numpy as np
from scheletro import V, norm, rz, rx, perp, eul, sfuma, liscio
C = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)          # Blender -> glTF
def mat(q): x, y, z, w = q; return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
def angoli(R): return np.degrees([math.atan2(-R[1, 2], R[2, 2]), math.asin(np.clip(R[0, 2], -1, 1)), math.atan2(-R[0, 1], R[0, 0])])          # inverso di eul
def continui(A): return np.degrees(np.unwrap(np.radians(A), axis=0))
_f = {}
def carica(f):
    if f not in _f: _f[f] = json.load(open(f))
    return _f[f]
class Base:
    """Un movimento portato sul nostro scheletro. I canali sono campionati a s.fps nel tempo originale."""
    def __init__(s, file, clip, sk, davanti=0.):
        J = carica(file); s.fps = J['fps']; r = {k: (C.T @ np.array(v['t']), C.T @ mat(v['q']) @ C) for k, v in J['riposo'].items()}; c = J['clip'][clip]; s.n = c['n']; s.durata = c['durata']; G = rz(math.radians(davanti))
        P = {k: np.array([G @ C.T @ np.array(x[:3]) for x in v]) for k, v in c['ossa'].items()}; D = {k: np.array([G @ C.T @ mat(x[3:]) @ C @ r[k][1].T for x in v]) for k, v in c['ossa'].items()}; H = sk.H
        L = lambda a, b, c: np.linalg.norm(a - b) + np.linalg.norm(b - c); s.scala = k = (sk.gamba + H('foot_l')[2]) / (L(r['thigh_l'][0], r['calf_l'][0], r['foot_l'][0]) + r['foot_l'][0][2]); kb = L(H('upperarm_l'), H('lowerarm_l'), H('hand_l')) / L(r['upperarm_l'][0], r['lowerarm_l'][0], r['hand_l'][0])
        s.bac = (P['pelvis'] - r['pelvis'][0]) * k; s.bacr = continui(np.array([angoli(x) for x in D['pelvis']])); s.pet = continui(np.array([angoli(x) for x in D['spine_03']])); s.tes = continui(np.array([angoli(x) for x in D['head']])); s.R = D['spine_03']
        for a in ('bacr', 'pet', 'tes'): v = getattr(s, a); v[:, 2] -= 360 * round(v[0, 2] / 360)
        O0 = (r['upperarm_l'][0] + r['upperarm_r'][0]) / 2; s.can = {}
        for k_, seg in (('l', 1), ('r', -1)):
            dm = r['middle_01_' + k_][0] - r['hand_' + k_][0]; lat = norm(perp(r['index_01_' + k_][0] - r['pinky_01_' + k_][0], norm(dm))); palmo = np.cross(dm, lat) * seg; pr = dm * .92 - norm(palmo) * .02 * np.sign(norm(palmo)[2])
            g, e, o = [], [], []
            for i in range(s.n):
                Rt = D['spine_03'][i]; Os = P['spine_03'][i] + Rt @ (O0 - r['spine_03'][0]); sp = P['upperarm_' + k_][i]; x = P['hand_' + k_][i] + D['hand_' + k_][i] @ pr; v = Rt.T @ (x - Os); a = Rt.T @ (P['lowerarm_' + k_][i] - sp); b = Rt.T @ (P['hand_' + k_][i] - sp); q = perp(a, norm(b))
                g.append(v * kb + V(seg * (abs(H('upperarm_l')[0]) - r['upperarm_l'][0][0] * kb), 0, 0)); e.append(q if np.linalg.norm(q) > .035 else np.zeros(3)); o.append(Rt.T @ D['hand_' + k_][i] @ lat)
            e = np.array(e); ok = np.linalg.norm(e, axis=1) > 0; idx = np.arange(s.n); e = np.stack([np.interp(idx, idx[ok], e[ok, j]) if ok.any() else np.full(s.n, V(seg * .5, .8, -.3)[j]) for j in range(3)], 1); e /= np.linalg.norm(e, axis=1, keepdims=True)
            s.can['m' + ('l' if k_ == 'l' else 'd')] = np.array(g); s.can['go' + k_] = sfuma(e, 1.5)
            if k_ == 'r': s.can['lama'] = np.array(o)
            # piedi: punto a terra sotto la pianta, tallone, giro
            f0, b0 = r['foot_' + k_][0], r['ball_' + k_][0]; g0 = math.atan2(b0[0] - f0[0], -(b0[1] - f0[1])); A = np.zeros((s.n, 5))
            for i in range(s.n):
                F = D['foot_' + k_][i]; h0 = norm((b0 - f0) * V(1, 1, 0)); d = F @ h0; la = F @ np.cross(h0, V(0, 0, 1)); la = norm(la * V(1, 1, 0)); av = np.cross(V(0, 0, 1), la); gir = math.atan2(av[0], -av[1]); pal = math.degrees(math.atan2(-d[2], d @ av));          # il giro si legge dall'asse di lato: regge anche con la punta in giù
                b = P['foot_' + k_][i] + F @ (b0 - f0)
                A[i] = (b[0], b[1], b[2] - b0[2], pal, math.degrees(gir))
            A[:, 4] = continui(A[:, 4:5])[:, 0]; A[:, 4] -= 360 * round(A[0, 4] / 360); A[:, :3] *= k; A[:, 0] += seg * (.114 - .09 * k)
            A[:, 2] = np.where(A[:, 3] < 0, A[:, 2] - .23 * np.sin(np.radians(-A[:, 3])), A[:, 2]); s.can['p' + k_] = A
    def senza_strada(s, a, b, parte):
        """Toglie lo scivolamento originale tra gli istanti a e b, misurato su un piede: lo rimetterà il gioco."""
        y = s.can[parte][:, 1]; i, j = int(a * s.fps), int(b * s.fps); d = np.zeros(s.n); d[i:j] = y[i:j] - y[i]; d[j:] = y[j] - y[i]; s.bac[:, 1] -= d
        for k in 'lr': s.can['p' + k][:, 1] -= d
        return s
    def riga(s, t, *k):
        i = np.clip(np.atleast_1d(t) * s.fps, 0, s.n - 1)
        def q(v): a = np.floor(i).astype(int); b = np.minimum(a + 1, s.n - 1); w = (i - a)[:, None]; return v[a] * (1 - w) + v[b] * w
        return [q(getattr(s, x) if hasattr(s, x) else s.can[x]) for x in k]

class Unita:
    """Più movimenti di fila come uno solo: l'inizio di ognuno si appoggia dove era finito quello prima."""
    def __init__(s, *basi):
        s.fps = basi[0].fps; s.pezzi = basi; s.n = sum(b.n for b in basi) - len(basi) + 1; s.durata = (s.n - 1) / s.fps; s.scala = basi[0].scala; s.can = {}
        for k in ('bac', 'bacr', 'pet', 'tes'):
            v = getattr(basi[0], k)
            for b in basi[1:]:
                w = getattr(b, k); d = v[-1] - w[0]; w = w + (np.round(d / 360) * 360 if k != 'bac' else d); v = np.vstack([v[:-1], w])
            setattr(s, k, v)
        for k in basi[0].can: 
            v = basi[0].can[k]
            for j, b in enumerate(basi[1:]):
                w = b.can[k].copy()
                if k in ('pl', 'pr'): w[:, 1] += v[-1, 1] - w[0, 1]; w[:, 4] += 360 * round((v[-1, 4] - w[0, 4]) / 360)
                v = np.vstack([v[:-1], w])
            s.can[k] = v
    riga = Base.riga
