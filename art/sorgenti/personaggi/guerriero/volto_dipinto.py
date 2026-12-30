"""Pittura del volto del Guerriero sulla testa di fisionomia.py: ogni segno sta dove l'abbiamo misurato sulla tavola (millimetri sul volto finito: x di lato, D quanto sta in avanti, z quota). Si dipinge tutto a mano, nessun pixel della tavola entra qui."""
import functools, math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import fisionomia, pittura, scultura, volto
from trama import hx, mix, pelle, Foglio, sfoca
from geo import liscio, interp
_occhio, _scollo = pittura.d_occhio, pittura.d_scollo; PX = 5200; W_, H_, ALTO_ = .16, .16, 1.800
CIGLIO = [(6.8, 1750.0), (13.0, 1752.4), (20, 1755.0), (29, 1757.9), (38, 1761.4), (46, 1764.6), (52, 1766.0), (58, 1766.8)]; GROSSO = [.9, 2.4, 3.3, 3.4, 3.1, 2.3, 1.2, .1]      # asse e mezza grossezza
ORLO_SU = [(19.0, 1741.3), (22.5, 1743.4), (26, 1745.2), (30, 1746.7), (34, 1747.7), (39, 1748.6), (43.5, 1748.5), (47, 1747.6), (50.5, 1746.5), (54, 1745.4)]; ORLO_GIU = [(20, 1741.2), (25, 1741.0), (30, 1741.0), (34, 1741.1), (39, 1741.5), (44, 1742.2), (48.5, 1744.2)]
@functools.lru_cache(None)
def segni():
    P = lambda s, q: [(s * x / 1e3 + W_ / 2, ALTO_ - z / 1e3) for x, z in q]; cu = lambda q, n=60: scultura.curva2(np.array(q, float), n); foglio = lambda: Foglio(int(H_ * PX), int(W_ * PX), PX, 2); rs = np.random.RandomState(4); out = {}
    asse = cu(CIGLIO, 90); sp = np.interp(np.linspace(0, 1, 90), np.linspace(0, 1, len(GROSSO)), GROSSO); pieno, peli, ciglia, piega, giu, rughe, segno = [foglio() for _ in range(7)]; tg = np.gradient(asse, axis=0); no = np.stack([-tg[:, 1], tg[:, 0]], 1) / np.linalg.norm(tg, axis=1)[:, None]
    for s in (-1, 1):
        k = sp[:, None] * .80; pieno.area(P(s, np.vstack([asse + no * k, (asse - no * k)[::-1]])))
        for _ in range(420):      # peli: dritti all'inizio, poi corrono verso la tempia
            i = rs.randint(0, 88); t = i / 89; q = rs.uniform(-1, 1); b = asse[i] + no[i] * q * sp[i] * .85; a = math.atan2(tg[i, 1], tg[i, 0]) + np.interp(t, [0, .15, .45, 1], [1.0, .55, .22, .02]) * (1 if q < .4 else .4) + rs.normal(0, .12); L = rs.uniform(3.5, 6.5) * np.interp(t, [0, .3, 1], [.7, 1, .8]); peli.affusola(P(s, [b + np.array([math.cos(a - .15 * k_), math.sin(a - .15 * k_)]) * L * k_ for k_ in (0, .5, 1)]), .00050, .00008)
        q = cu(ORLO_SU, 60); ciglia.affusola(P(s, q[:44] + [0, .6]), .0018, .0032); ciglia.affusola(P(s, q[42:] + [0, .5]), .0032, .0008); piega.affusola(P(s, q[8:52] + [0, 4.2]), .0008, .0008); giu.affusola(P(s, cu(ORLO_GIU, 40)), .0009, .0013)
        rughe.affusola(P(s, cu([(4.6, 1748), (5.6, 1757), (4.6, 1766)], 14)), .0014, .0004); rughe.affusola(P(s, cu([(17, 1735.5), (28, 1731.6), (41, 1733.2)], 14)), .0010, .0003)
    segno.affusola(P(1, cu([(-51.8, 1739), (-52.2, 1731), (-51.4, 1724)], 14)), .0010, .0005)
    for n, f, m in (('pieno', pieno, 7), ('peli', peli, 1.5), ('ciglia', ciglia, 1.2), ('piega', piega, 4), ('giu', giu, 3), ('rughe', rughe, 6), ('segno', segno, 1.2)): out[n] = sfoca(f.mappa(), m) if m else f.mappa()
    return out
def leggi(x, z):
    X, Y = np.clip((x / 1e3 + W_ / 2) * PX, 0, W_ * PX - 2.01), np.clip((ALTO_ - z / 1e3) * PX, 0, H_ * PX - 2.01); a, b = X.astype(int), Y.astype(int); fx, fy = X - a, Y - b
    return {n: k[b, a] * (1 - fx) * (1 - fy) + k[b, a + 1] * fx * (1 - fy) + k[b + 1, a] * (1 - fx) * fy + k[b + 1, a + 1] * fx * fy for n, k in segni().items()}
def bocca(p):
    """La piega vera tra le labbra, cercata sulla rete con raggi da davanti: (x, quota)."""
    t = BVHTree.FromPolygons(fisionomia.deforma(p.v, None, p.nome).tolist(), [list(q) for q in p.f]); X = np.arange(0, 26, 2.); o = []
    for x in X:
        zz = np.arange(1671, 1682, .25); d = [(lambda h: h.y if h else -9)(t.ray_cast(Vector((x / 1e3, -.4, z / 1e3)), Vector((0, 1, 0)))[0]) for z in zz]; o.append(zz[int(np.argmax(d))])
    return X, np.convolve(np.r_[o[0], o, o[-1]], [.25, .5, .25], 'valid')
def finale(P): Q = P.reshape(-1, 3); Q = Q + fisionomia.sposta(Q); Q = Q + fisionomia.solco(Q); return (Q + fisionomia.stringi(Q)).reshape(P.shape) * [1e3, -1e3, 1e3]
def conche(p, Q, ax):
    """Quanto è chiuso l'orecchio punto per punto (raggi corti dalla rete finita): solo lì, perché di lato la luce del gioco non ne trova i giri."""
    v = fisionomia.deforma(p.v, None, p.nome); t = BVHTree.FromPolygons(v.tolist(), [list(q) for q in p.f]); no = np.zeros_like(v)
    for q in p.f:
        n = np.cross(v[q[1]] - v[q[0]], v[q[2]] - v[q[0]]); n = n + (np.cross(v[q[2]] - v[q[0]], v[q[3]] - v[q[0]]) if len(q) > 3 else 0)
        for i in q: no[i] += n
    no /= np.linalg.norm(no, axis=1)[:, None] + 1e-12; S = v * [1e3, -1e3, 1e3]; E = np.flatnonzero((np.abs(S[:, 0]) > 63) & (S[:, 1] > 15) & (S[:, 1] < 72) & (S[:, 2] > 1700) & (S[:, 2] < 1778)); rs = np.random.RandomState(2); R = rs.normal(size=(64, 3)); R /= np.linalg.norm(R, axis=1)[:, None]; o = []
    for i in E:
        d = R + no[i] * 1.05; d /= np.linalg.norm(d, axis=1)[:, None]; o.append(np.mean([t.ray_cast(Vector(v[i] + no[i] * .0004), Vector(k), .022)[0] is not None for k in d]))
    o = np.array(o); m = (ax > 62) & (Q[..., 1] > 14) & (Q[..., 1] < 74) & (Q[..., 2] > 1698) & (Q[..., 2] < 1780); f = np.zeros(ax.shape); T = Q[m]; g = np.zeros(len(T))
    for a in range(0, len(T), 4000): q = np.linalg.norm(T[a:a + 4000, None] - S[E][None], axis=-1); w = 1 / (q + .4) ** 4; g[a:a + 4000] = (w @ o) / w.sum(1)
    f[m] = np.clip((g - .12) * 1.7, 0, 1); return f * liscio(63, 68, ax)
def ombra(D, z):
    """Sotto il filo della mandibola: uguale per volto e collo, così la pelle non cambia tinta dove si cuciono."""
    s = np.interp(D, *zip(*fisionomia.BORDO)) - z; return liscio(-1, 9, s) * np.exp(-(np.maximum(s - 12, 0) / 30) ** 2) * liscio(34, 60, D)
def d_scollo(r):
    vera, pittura.sotto_mandibola = pittura.sotto_mandibola, lambda x, y, z: (0 * z, 0 * z); d = _scollo(r); pittura.sotto_mandibola = vera; t = next(p for p in r.pezzi if p.nome == 'testa'); fisionomia.prepara(t.v, t.f); Q = finale(r.P); o = .52 * ombra(Q[..., 1], Q[..., 2])[..., None]; d['c'] = d['c'] * (1 - o * np.array([.84, 1, 1.05])) * (1 - .07 * liscio(1540, 1640, Q[..., 2]))[..., None]; return d
def d_volto(r):
    c = r.ctx; d = pelle(r, vene=0.0); d['h'] = d['h'] * .45 + (r.n(.0011, 2) - .5) * .00008; p0 = r.p; fisionomia.prepara(p0.v, p0.f); Q = finale(r.P); x, D, z = Q[..., 0], Q[..., 1], Q[..., 2]; zv = z; z = z - fisionomia.su_(z, D); ax = np.abs(x); av = liscio(62, 95, D)
    G = lambda cx, sx, cz, sz: np.exp(-((ax - cx) / sx) ** 2 - ((z - cz) / sz) ** 2); T = lambda col, f: d.__setitem__('c', d['c'] * mix(np.ones(3), np.array(col), np.clip(f, 0, 1))); O = lambda q, f: T((1 - .84 * q, 1 - q, 1 - 1.05 * q), f); S = lambda q, f: T((1 + q,) * 3, f)
    seg = lambda x0, z0, x1, z1, w0, w1: (lambda t: np.exp(-(np.hypot(ax - x0 - (x1 - x0) * t, z - z0 - (z1 - z0) * t) / (w0 + (w1 - w0) * t)) ** 2))(np.clip(((ax - x0) * (x1 - x0) + (z - z0) * (z1 - z0)) / ((x1 - x0) ** 2 + (z1 - z0) ** 2), 0, 1))
    d['c'] = d['c'] * .93
    # arcata: sotto il ciglio l'occhio sta in ombra, più buio verso il naso
    O(.50, av * G(34, 19, 1753.2, 4.4)); O(.72, av * G(14.5, 6.5, 1748, 7)); O(.22, av * G(33, 17, 1737.0, 3.4)); O(.30, av * G(53, 6, 1748.5, 6))
    # naso: dorso in luce stretta, fianchi in ombra, ali e narici
    S(.30, av * (G(0, 2.2, 1722, 24) + .7 * G(0, 5, 1701.5, 5))); O(.24, av * G(9.5, 3.6, 1722, 19)); O(.18, av * G(0, 9, 1747, 5)); O(.40, av * np.exp(-((ax - 19 + .25 * (z - 1700)) / 2.0) ** 2 - ((z - 1698.5) / 6.5) ** 2)); O(.82, av * np.exp(-((ax - 8.6) / 4.4) ** 2 - ((z - 1693.6) / 2.3) ** 2)); O(.35, av * G(0, 13, 1690.5, 3))
    # guance: zigomo in luce, sotto rientra morbida; mandibola e mento
    S(.15, av * seg(33, 1726, 52, 1729, 7, 7)); O(.22, liscio(50, 78, D) * seg(60, 1706, 35, 1682, 9, 6.5)); O(.16, liscio(50, 66, ax) * liscio(1660, 1690, z) * liscio(1775, 1745, z)); O(.09, av * .8 * seg(20, 1692, 29, 1676, 3.5, 3.5)); S(.12, av * G(0, 13, 1646.5, 7)); O(.12, av * G(0, 2.4, 1646, 6))
    S(.07, av * seg(36, 1708, 45, 1690, 8, 8)); O(.52, ombra(D, zv)); O(.60, liscio(60, 66, ax) * np.exp(-((np.hypot((D - 44) / 20, (zv - 1737) / 34) - 1.12) / .13) ** 2) * liscio(48, 30, D)); O(.90, np.clip(conche(p0, Q, ax) * 1.9, 0, 1))      # sotto la mandibola; i giri dell'orecchio
    # labbra: piega misurata sulla rete, arco di sopra con la punta doppia
    X, Z = bocca(p0); Z = Z - fisionomia.SU; zc = interp(ax, X, Z); hu = interp(ax, [0, 2.4, 5.4, 12, 19, 24.5, 26], [4.9, 5.5, 6.5, 5.0, 2.4, .5, 0]); hl = interp(ax, [0, 6, 12, 18, 22, 25], [10.6, 10.2, 8.2, 4.6, 1.8, 0]); su = z > zc; dz = np.abs(z - zc); lim = np.where(su, hu, hl)
    O(.55, av * G(0, 15, zc.min() - 13.5, 3.4)); S(.10, av * np.exp(-((z - zc - hu - 1.0) / 1.0) ** 2) * liscio(22, 12, ax)); O(.22, av * G(0, 2.4, 1683.5, 3.6)); O(.35, av * G(27.5, 3.2, 1672.5, 3))
    lab = sfoca(np.clip((lim - dz) / 1.5, 0, 1) * av * liscio(26.5, 24, ax), .0007 * r.ppm); vo = np.clip(1 - ((dz - hl * .48) / np.maximum(hl * .56, .1)) ** 2, 0, 1) * ~su * (hl > 1.2) * av
    T((.60, .40, .37), lab * su); T((.80, .57, .54), lab * ~su); d['c'] = d['c'] * (1 + .16 * av * ~su * np.exp(-((dz - 4.6) / 2.0) ** 2 - (ax / 10) ** 2))[..., None]; d['c'] = mix(d['c'], hx('#2A120C'), av * np.exp(-((z - zc) / 1.05) ** 2) * liscio(28, 22, ax) * .88); d['h'] = d['h'] + vo * .0012 * hl / 10.6 + lab * su * .0004; d['r'] = d['r'] - .10 * lab
    # segni a mano: ciglia, piega, rughe del cipiglio, cicatrice, sopracciglia
    s = leggi(x, z); d['h'] = d['h'] - av * (s['piega'] * .0007 + s['rughe'] * .0011 + s['segno'] * .0010) + av * (s['pieno'] * .0004 + s['peli'] * .0004); d['c'] = mix(d['c'], hx('#4A2417'), av * np.clip(s['piega'] * .28 + s['rughe'] * .72 + s['giu'] * .8, 0, .85)); d['c'] = mix(d['c'], hx('#4E2419'), av * s['segno'] * .85); d['c'] = mix(d['c'], hx('#22140D'), av * np.clip(s['pieno'] * .74 + s['peli'] * .42, 0, .93) * (.18 + .82 * liscio(7.0, 12.0, ax))); d['c'] = mix(d['c'], hx('#0D0705'), av * np.clip(s['ciglia'] * 1.2, 0, .95)); d['r'] = d['r'] + .22 * av * s['pieno']
    V = volto.disfa(r.P, c.testa0); vx, vz = volto.allarga(V[..., 0], V[..., 1], V[..., 2]); cu = c.capelli_campo(vx, V[..., 1], vz) * np.where(D < 20, liscio(1654, 1672, zv), 1) * (1 - liscio(24, 28, D) * liscio(63, 58, D) * liscio(1772, 1764, zv) * liscio(58, 62, ax));      # niente capelli dipinti sull'orecchio
    fi = .30 + 1.1 * r.n(.0016, 2); d['c'] = mix(d['c'], hx('#2A1B14'), np.clip(.62 * fi * liscio(66, 74, D) * liscio(116, 102, D) * liscio(1728, 1768, zv) * liscio(54, 60, ax), 0, .8))      # basetta: sotto le ciocche i peli corti sfumano nella pelle
    d['c'] = mix(d['c'], hx('#100C0A'), cu); d['r'] = d['r'] + .30 * cu; return d
def d_occhio(r):
    """L'occhio di pittura.py, più scuro: iride quasi nera con un filo di bruno, bianco spento dalla palpebra."""
    d = _occhio(r); cc, rr = r.ctx.occhio_l if r.p.nome.endswith('l') else r.ctx.occhio_r; q = np.hypot(r.P[..., 0] - cc[0], r.P[..., 2] - cc[2] - .0011) * 1e3; i = liscio(6.4, 5.6, q); g = (d['c'] @ np.array([.2126, .7152, .0722]))[..., None]; d['c'] = d['c'] * (1 - i[..., None] * .62); d['c'] = d['c'] + (g - d['c']) * (.25 * (1 - i))[..., None]; d['c'] = d['c'] * (1 + (1 - i)[..., None] * np.array([-.30, -.36, -.40])); lu = np.clip(1.7 - np.hypot(r.P[..., 0] - cc[0] + .0016, r.P[..., 2] - cc[2] - .0002) * 1e3 / .62, 0, 1); d['c'] = mix(d['c'], np.ones(3) * .96, lu); return d
PUNTE = [[(-.42, .94, .30), (.02, 1.0, .34), (.48, .84, .26)], [(-.55, .82, .24), (-.12, 1.0, .32), (.30, .92, .26), (.66, .74, .18)], [(-.60, .88, .26), (-.16, .96, .26), (.22, 1.0, .28), (.62, .78, .22)], [(-.46, .86, .28), (.10, 1.0, .40), (.58, .90, .22)], [(-.64, .76, .20), (-.28, .95, .28), (.14, 1.0, .30), (.52, .86, .26)], [(0, 1.0, .62), (-.52, .88, .24), (.50, .80, .22)]]
def d_capelli(r):
    """Sei ciocche in piedi: piene alla radice, poi si dividono in tre o quattro ciocchette a punta di lunghezza diversa. Fili sottili quasi neri, luce fredda e spenta a metà."""
    import capelli
    n = capelli.TIPI; cw = r.w / n; A = np.zeros((r.h, r.w)); K = np.zeros((r.h, r.w)); v = (r.V / r.H)[:, :1]
    for k in range(n):
        x0, x1 = int(round(k * cw)), int(round((k + 1) * cw)); w = x1 - x0; u = ((np.arange(w) + .5) / w * 2 - 1)[None]; f = pittura.ciocche_fili(u, v, 60 + k * 5, w, r.h); a_ = np.zeros((r.h, w)); pr = np.full((r.h, w), -1.)
        for o, fine, la in PUNTE[k]:
            c_ = o * liscio(.05, .60, v) + .10 * o * liscio(.7, 1, v); m_ = la + (1.02 - la) * liscio(.52, .12, v); q = m_ * np.clip(1 - (np.clip(v - .28, 0, 9) / (fine - .28)) ** 1.5, 0, 1); e = q - np.abs(u - c_); a_ = np.maximum(a_, liscio(-.05, .05, e - .012)); pr = np.maximum(pr, e / np.maximum(q, .05))
        A[:, x0:x1] = a_; K[:, x0:x1] = f * (.30 + .70 * liscio(0, .60, pr))      # il bordo di ogni ciocchetta è più scuro: da lontano restano ciocche, non una foglia
    lu = np.exp(-((r.V / r.H - .40 - .16 * (K - .5)) / .13) ** 2); t = np.clip(K * 1.18 - .20 + .20 * lu * K * 1.4, 0, 1) * np.interp(r.V / r.H, [0, .12, 1], [.30, .9, 1.]) + .10 * K * liscio(.55, 1.0, r.V / r.H); g = np.array([.2126, .7152, .0722]); c = pittura.colore_capelli(t); c = c + ((c @ g)[..., None] - c) * .30
    return dict(c=c, h=K * .0024, r=.86 - .12 * K, m=0 * K + .22, a=A)
