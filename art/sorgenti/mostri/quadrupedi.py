"""Parti comuni dei quadrupedi: dalla forma al file .glb finito (rete, pesi, pelo, texture, animazioni)."""
import sys, os, time
import numpy as np
from forma import *

def giunture(m): return {k: np.array(v, float) for k, v in m.G.items()}

def telaio_testa(m):
    c, T = np.array(m.G['testa'], float), m.TESTA; R = Rx(T['incl']); k = T['scala']; c = c + V(0, .012, .02) * k
    return (lambda p: tuple(c + R @ (np.array(p, float) * k))), (lambda A: np.asarray(A, float) @ R.T)

def scolpisci(m, passo=1.):
    F = Forma(); H, D = telaio_testa(m); m.corpo(F, m.G); m.testa(F, H, D); rinforza_bocca(m, F, H)
    b = m.G['testa']; tz, ty = b[2] - .10, b[1] - .17; xm = getattr(m, 'LARGO', .21); f = getattr(m, 'GROSSO', 1.) * passo
    ymax = b[1] + getattr(m, 'ALTO', .24); zmin, zmax = m.G['coda5'][2] - .14, b[2] + getattr(m, 'MUSO', .33); pz = m.G['ditaA'][2]; pp = m.G['ditaP'][2]
    xs = asse([(0, .125, .0024 * f), (.125, xm, .006 * f)])
    ys = asse([(-.012, .075, .0026 * f), (.075, ty, .0065 * f), (ty, ymax, .0024 * f)])
    zs = asse([(zmin, pp - .04, .007 * f), (pp - .04, pp + .09, .0032 * f), (pp + .09, pz - .04, .008 * f), (pz - .04, pz + .10, .0032 * f), (pz + .10, tz, .005 * f), (tz, zmax, .0022 * f)])
    DD = F.griglia(xs, ys, zs); Ds = None
    if hasattr(m, 'solo_sinistra'):   # segni che il lato destro non ha (orecchio intaccato)
        G = Forma(); m.solo_sinistra(G, H, D); Ds = G.griglia(xs, ys, zs, base=DD)
    cam = Campo(DD, xs, ys, zs, Ds); cam.rete = rete(DD, xs, ys, zs, Ds); return F, cam

def rinforza_bocca(m, F, H):
    """TESTA['mandibola_spessa'] = quanto osso in piu' sotto la mandibola; TESTA['guancia_tesa'] = quanto avanza la pelle della guancia nell'angolo della bocca (misure della testa). Senza chiavi non fa niente."""
    T = m.TESTA; K = T['scala']; J = punto_mandibola(T); r = lambda *a: tuple(np.array(a) * K); w = T.get('largo_bocca', .034); z0, z1 = T['muso'] if 'muso' in T else (.062, .200); L = z1 - T.get('perno', .005)
    s = T.get('mandibola_spessa', 0.)
    if s: F.fuso('mandibola', H(J(w * .55, .16 * L, .014 + s)), H(J(w * .30, .84 * L, .0105 + s * .8)), r(w * .50, .0085 + s), r(w * .34, .0070 + s * .8), .012 * K)
    e = T.get('guancia_tesa', 0.)
    if e:   # una falda sottile tra il labbro di sopra e quello di sotto: a bocca aperta si tende, a bocca chiusa si ripiega dentro
        x = w * 1.16; by = T['bocca'][1]
        for q, sp in ((.0, .0062), (.55, .0050), (1., .0036)): a = (z0 - .012 + e * q) - T.get('perno', .005); F.tubo([('testa', H((x * (1 - .10 * q), by - .004, z0 - .012 + e * q)), r(sp, .0075)), ('mandibola', H(J(x * (.96 - .12 * q), a, .003)), r(sp, .0075))], .006 * K)

def argilla(P, Fa, uscita, m, colori=None):
    """Scatti di controllo in creta con Cycles: fianco, davanti, tre quarti, muso."""
    import bpy; from mathutils import Vector
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
    B = lambda p: np.stack([np.asarray(p)[..., 0], -np.asarray(p)[..., 2], np.asarray(p)[..., 1]], -1)
    me = bpy.data.meshes.new('m'); me.from_pydata(B(P).tolist(), [], np.asarray(Fa).tolist()); me.shade_smooth(); o = bpy.data.objects.new('m', me); s.collection.objects.link(o)
    mt = bpy.data.materials.new('c'); mt.use_nodes = True; mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.45, .42, .4, 1); mt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .6; me.materials.append(mt)
    pl = bpy.data.meshes.new('t'); pl.from_pydata([(-5, -5, 0), (5, -5, 0), (5, 5, 0), (-5, 5, 0)], [], [(0, 1, 2, 3)]); po = bpy.data.objects.new('t', pl); s.collection.objects.link(po)
    for e, r in ((3.2, (.7, .3, .6)), (1.2, (1.0, -.3, -2.2))): l = bpy.data.lights.new('l', 'SUN'); l.energy = e; l.angle = .1; lo = bpy.data.objects.new('l', l); lo.rotation_euler = r; s.collection.objects.link(lo)
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .55, .62, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7
    s.render.engine = 'CYCLES'; s.cycles.samples = 10; s.cycles.use_denoising = False; s.cycles.max_bounces = 2; s.render.resolution_x, s.render.resolution_y = 760, 560; s.view_settings.view_transform = 'Standard'
    h = m.G['testa']; al = h[1]; c = V(0, al * .55, h[2] - .5); t = V(0, al - .01, h[2] + .08); k = al / .905
    viste = [(c + V(3.2, .15, .0) * k, c, 60), (V(.25, al * .8, h[2] + 2.6 * k), V(0, al * .55, 0), 60), (t + V(.62, .12, .5) * k, t, 60), (t + V(.05, .03, .85) * k, t, 60)]
    from PIL import Image; im = []
    for i, (p, a, f) in enumerate(viste):
        cd = bpy.data.cameras.new('c'); cd.lens = f; co = bpy.data.objects.new('c', cd); s.collection.objects.link(co); p, a = B(p), B(a); co.location = p; co.rotation_euler = Vector(a - p).to_track_quat('-Z', 'Y').to_euler(); s.camera = co
        s.render.filepath = uscita + f'_{i}.png'; bpy.ops.render.render(write_still=True); im.append(Image.open(s.render.filepath))
    T = Image.new('RGB', (1520, 1120)); [T.paste(x, ((i % 2) * 760, i // 2 * 560)) for i, x in enumerate(im)]; T.save(uscita + '.png')

class Testa:
    """Attrezzi per scolpire una testa nelle sue coordinate (x, su, avanti): stessa struttura per tutti, misure proprie."""
    def __init__(s, m, F, H, D): s.m, s.F, s.H, s.D, s.T = m, F, H, D, m.TESTA; s.K = m.TESTA['scala']; s.o = 'testa'
    def f(s, a, b, ra, rb, k=.02, op=1, o=None): q = lambda r: tuple(np.array((r, r) if np.isscalar(r) else r) * s.K); s.F.fuso(o or s.o, s.H(a), s.H(b), q(ra), q(rb), k, op)
    def u(s, c, r, k=.02, op=1, assi=None, o=None): s.F.uovo(o or s.o, s.H(c), tuple(np.array(r) * s.K), k, op, s.D(np.eye(3) if assi is None else assi))
    def J(s, x, a, g=0): return bocca_giu(s.T, x, a, g)
    def occhio(s, incavo=.012, taglio=.58, alto=.93):
        T = s.T; o = np.array(T['occhio']); r = T['r_occhio']; l, su, g = assi_occhio(T); s.u(tuple(o + g * r), (r * 1.2, r, r), incavo, -1); s.u(tuple(o), (r * 1.28,) * 3, .006); s.u(tuple(o + g * (r * 1.22)), (r * 1.04, r * taglio, r * alto), .0015, -1, np.stack([l, su, g]))
    def orecchio(s, A, B, larghi, spessi, conca=.9, lat=(.84, -.20, -.45), op_k=.014):
        A, B = np.array(A), np.array(B); lat = unita(V(*lat)); L = s.D(np.array([lat]))[0]; n = unita(np.cross(B - A, lat)); n = n if n[2] > 0 else -n; K = s.K; q = lambda t, z=0: s.H(tuple(A + (B - A) * t + n * z)); w, h = np.array(larghi) * K, np.array(spessi) * K
        s.F.tubo([('orecchio_s', q(t), (w[i], h[i])) for i, t in enumerate((-.12, .28, .68, 1.))], op_k, 5, L)
        z = lambda t: np.interp(t, (0, .28, .68, 1.), spessi) * .92; c = lambda t: (np.interp(t, (0, .28, .68, 1.), larghi) * .90 * K, np.interp(t, (0, .28, .68, 1.), spessi) * .88 * K)
        for a, b in zip(np.linspace(.14, conca, 29)[:-1], np.linspace(.14, conca, 29)[1:]): s.F.fuso('orecchio_s', q(a, z(a)), q(b, z(b)), c(a), c(b), .003, -1, L)

def bocca_giu(T, x, a, g=0):
    """Punto della mandibola: x di lato, a in avanti dalla cerniera, g sotto il filo della bocca. Scolpita aperta di 'apertura'."""
    A = T['apertura']; _, by, bz = T['bocca']; e = T.get('sotto', .012) + g; return (x, by - .002 - np.sin(A) * a - e * np.cos(A), bz - .005 + np.cos(A) * a - e * np.sin(A))

def assi_occhio(T):
    s = unita(np.array(T['sguardo'], float)); l = unita(np.cross([0, 1, 0], s)); l = l if l[0] > 0 else -l; su = np.cross(s, l); su = su if su[1] > 0 else -su; a = T.get('taglio', .32)
    return l * np.cos(a) + su * np.sin(a), su * np.cos(a) - l * np.sin(a), s

def locale(m, p, HD): o = np.array(HD[0]((0, 0, 0))); return (p - o) @ HD[1](np.eye(3)).T / m.TESTA['scala']
def mescola(a, b, t): return a + (b - a) * np.asarray(t)[:, None]
def dentro_orecchio(p, n, h, W, sk):
    """Ciuffi chiari che escono dalla conca dell'orecchio."""
    return (W[:, sk.ix['orecchio_s']] + W[:, sk.ix['orecchio_d']]) * gradino(.72, .92, n @ unita(V(0, .1, 1))) * gradino(.066, .052, h[:, 1])
def nuca(h, te): return te * gradino(.018, -.050, h[:, 2])   # la testa liscia sfuma nel pelo del collo
def gruppi(W, sk):
    b = lambda *a: sum(W[:, sk.ix[x]] for x in a); return b, (lambda *a: b(*[x + s for x in a for s in ('_s', '_d')]))

def finiture(m, col, ruv, ril, p, n, h, W, sk, HD, scuro):
    """Contorno degli occhi, naso umido, labbra, interno della bocca, cuscinetti: uguali per tutti, misure dalla scheda della testa."""
    T = m.TESTA; b, d2 = gruppi(W, sk); te = b('testa', 'mandibola'); ax = np.abs(h[:, 0]); N2 = RUM2.nuvole(p * 34, 2) - .5; por = RUM.nuvole(p * 420, 2); o = np.array(T['occhio']); ro = T['r_occhio']
    oh = np.stack([ax, h[:, 1], h[:, 2]], 1) - o; l2, su2, g = assi_occhio(T); r = np.sqrt(((oh @ l2) / 1.55) ** 2 + (oh @ su2) ** 2 + ((oh @ g) * .5) ** 2) / ro; col = mescola(col, scuro, te * gradino(.95, .72, r))
    z0, y0, y1 = T['naso_zona']; na = te * gradino(z0 - .0025, z0 + .0025, h[:, 2] + N2 * .003) * gradino(y0 - .002, y0 + .002, h[:, 1]) * gradino(y1 + .002, y1 - .002, h[:, 1]); nar = 0 * na
    if 'naso_uovo' in T: y_, z_, rx, ry, rz = T['naso_uovo']; na = te * gradino(1.14, 1., np.sqrt((h[:, 0] / rx) ** 2 + ((h[:, 1] - y_) / ry) ** 2 + ((h[:, 2] - z_) / rz) ** 2) + N2 * .05); q_ = T['narice']; nar = na * gradino(q_[3], q_[3] * .65, np.linalg.norm(np.stack([ax, h[:, 1], h[:, 2]], 1) - q_[:3], axis=1)); na = np.clip(na + te * gradino(.0016, .0006, ax) * gradino(z_ - rz * .5, z_ - rz * .2, h[:, 2]) * (h[:, 1] < y_ - ry * .7), 0, 1)
    if 'baffi' in T: y_, z_, pa = T['baffi']; ba = te * gradino(pa * .20, pa * .10, np.minimum.reduce([np.linalg.norm(np.stack([h[:, 1] - y_ + pa * .9 * i_ + .02 * (h[:, 2] - z_), h[:, 2] - z_ - pa * j_ - pa * .45 * (i_ % 2)], 1), axis=1) for i_ in range(3) for j_ in range(4)])) * (ax > pa * 1.4); col = mescola(col, scuro, ba * .6)   # radici dei baffi
    col = mescola(col, np.array(T.get('naso_colore', (.050, .046, .048))) * (.7 + .8 * por[:, None]) * (1 - .85 * nar[:, None]), na); ruv = np.where(na > .5, .40 + .2 * por + .4 * nar, ruv); ril = ril * (1 - na * .75)
    A = T['apertura']; _, by, bz = T['bocca']; z = np.maximum(h[:, 2] - bz + .005, 0); an = np.arctan2(by - .002 - h[:, 1], z + 1e-6); boc = te * gradino(-.006, .004, h[:, 2] - bz + .010) * gradino(T.get('largo_bocca', .034) + .001, T.get('largo_bocca', .034) - .004, ax) * (h[:, 1] < by + .004) * (h[:, 2] < T['bocca_fine'])
    vs = n @ HD[1](np.array([[0, 1, 0]]))[0]; dentro = boc * np.where(vs < 0, gradino(-.45, -.75, vs) * (an < A * .6), gradino(.35, .65, vs) * (an < A * 1.6) * (an > A * .4)); col = mescola(col, np.array([.36, .14, .14]) * (.6 + .5 * por[:, None]), dentro)
    lab = boc * (1 - dentro) * gradino(.012, .004, np.minimum(np.abs(an - .02) * z, np.abs(an - A) * z)) * (np.abs(vs) < .9); col = mescola(col, scuro * .8, lab * .75); ruv = np.where(dentro > .5, .35, ruv); ril = ril * (1 - dentro)
    cu = d2('ditaA', 'ditaP') * gradino(-.5, -.8, n[:, 1]) * (p[:, 1] < .025); col = mescola(col, np.array([.09, .08, .08]), cu); return np.clip(col, 0, 1), ruv, ril * (1 - cu)

# ---------------------------------------------------------------- bocca, naso, dita e cuscinetti veri (misure dalla scheda della testa: vuoti, muso, naso_uovo, narici; DITA = grossezza delle zampe davanti e dietro)
def punto_mandibola(T):
    """Punto della mandibola scolpita a bocca aperta: x di lato, a in avanti dalla cerniera, g sotto il filo della bocca."""
    c, s = np.cos(T['apertura']), np.sin(T['apertura']); y, z = T['bocca'][1], T.get('perno', .005); return lambda x, a, g=0.: (x, y - s * a - g * c, z + c * a - g * s)
def nel_vuoto(T, h):
    """Distanza dal vuoto della bocca: palato e letto della lingua."""
    if '_cavo' not in T: C = Forma(); [C.fuso('x', *v) for v in T['vuoti']]; T['_cavo'] = C.pezzi
    q = h * V(0, 1, 1) + np.abs(h) * V(1, 0, 0); return np.stack([Forma._dist(q, z[0], z[2]) for z in T['_cavo']], 1)
def fessure(m, p):
    """Solchi tra le dita."""
    r = np.zeros(len(p)); ax = np.abs(p[:, 0])
    for d, k in zip((m.G['ditaA'], m.G['ditaP']), m.DITA):
        t = np.clip((p[:, 2] - d[2]) / (.052 * k), 0, 1); dx = np.abs(ax - d[0]); g = np.minimum(dx, np.abs(dx - .0177 * k * (1 + .12 * t))); r = np.maximum(r, gradino(.0034 * k, .0008, g) * gradino(d[2] + .004, d[2] + .020 * k, p[:, 2]) * (p[:, 2] < d[2] + .09 * k) * gradino(.065 * k, .048 * k, p[:, 1]))
    return r
def zona_pieghe(T, h):
    """Dove la pelle del naso si arriccia, ai lati della canna."""
    z0, z1 = T['muso']; u = (h[:, 2] - z0) / (z1 - z0); y = h[:, 1] - T['bocca'][1]; return gradino(.19, .29, u) * gradino(.84, .71, u) * gradino(.012, .022, y) * gradino(.004, .012, np.abs(h[:, 0]))
def rilievo_comune(m, p, h, te): return -.0020 * fessure(m, p) + te * zona_pieghe(m.TESTA, h) * .00020 * np.sin((h[:, 2] + .55 * h[:, 1] + .10 * np.abs(h[:, 0])) * 680 + 1.5 * RUM.nuvole(h * 60, 2))

def finiture_vere(m, col, ruv, ril, p, n, h, W, sk, HD, nero, seme=4):
    """Baffi, naso umido con le narici, gengive, palato, labbra nere, solchi delle dita, cuscinetti."""
    T = m.TESTA; b, d2 = gruppi(W, sk); te = b('testa', 'mandibola'); ax = np.abs(h[:, 0]); hs = np.stack([ax, h[:, 1], h[:, 2]], 1); N2 = RUM2.nuvole(p * 34, 2) - .5; por = RUM.nuvole(p * 420, 2); z0, z1 = T['muso']; lu = z1 - z0; by = T['bocca'][1]; ks = lu / .138
    g = np.random.default_rng(seme); B = np.array([(by + (.026 - .0085 * i + g.normal(0, .0016)) * ks, z0 + lu * (.52 + .071 * j + g.normal(0, .018) + .03 * (i % 2)), g.uniform(.0006, .0011)) for i in range(4) for j in range(4)]); baf = np.zeros(len(p))
    for y_, z_, r_ in B: baf = np.maximum(baf, gradino(r_ * 1.5, r_ * .6, np.hypot(h[:, 1] - y_ + .05 * (h[:, 2] - z0 - .6 * lu), h[:, 2] - z_)))
    col = mescola(col, nero, baf * te * (ax > .009) * .6)
    y_, z_, rx, ry, rz = T['naso_uovo']; na = te * gradino(1.16, 1.0, np.sqrt((h[:, 0] / rx) ** 2 + ((h[:, 1] - y_) / ry) ** 2 + ((h[:, 2] - z_) / rz) ** 2) + N2 * .05); nar = na * np.maximum.reduce([gradino(q[3], q[3] * .62, np.linalg.norm((hs - q[:3]) * [1, 1.2, .8], axis=1)) for q in T['narici']])
    filo = te * gradino(.0015, .0006, ax) * gradino(z_ - rz * .85, z_ - rz * .5, h[:, 2]) * (h[:, 1] < y_ - ry * .65); na = np.clip(na + filo, 0, 1); col = mescola(col, np.array(T.get('naso_colore', (.050, .046, .048))) * (.7 + .8 * por[:, None]) * (1 - .85 * nar[:, None]), na); ruv = np.where(na > .5, .36 + .2 * por + .4 * nar, ruv); ril = ril * (1 - na * .75)
    q = nel_vuoto(T, h); A = T['apertura']; sopra = b('testa') > b('mandibola'); dv = np.where(sopra, q[:, 0], q[:, 1]) / ks; in_ = te * gradino(.0024, .0006, dv) * (h[:, 2] > z0 - .007 * ks); gm = -((h[:, 1] - by) * np.cos(A) + (h[:, 2] - T.get('perno', .005)) * np.sin(A)) / ks; vs = n @ HD[1](np.array([[0, 1, 0]]))[0]; sotto = gradino(by + .004 * ks, by - .002 * ks, h[:, 1]); dav = gradino(z0 + .012 * ks, z0 + .030 * ks, h[:, 2])   # l'angolo della bocca non e' dipinto: una tacca nera sembrerebbe un sorriso
    bordo = np.where(sopra, gradino(-.25, -.65, vs) * sotto, gradino(.0060, .0025, gm + N2 * .003)) * dav; rosa_l = te * (1 - in_) * sopra * gradino(-.60, -.82, vs) * sotto * dav; lab = te * (1 - in_) * (1 - rosa_l) * np.maximum(gradino(.0070, .0035, dv) * gradino(z0 + .022 * ks, z0 + .042 * ks, h[:, 2]), bordo); fondo = gradino(z0 + .053 * ks, z0 - .002, h[:, 2])[:, None]
    rosa = np.array([.47, .165, .155]) * (.70 + .45 * por[:, None]) * (1 + .22 * np.sin(h[:, 2:3] * 560 / ks) * (np.abs(h[:, :1]) < .013 * ks)) * (1 - .52 * fondo); col = mescola(col, rosa, in_); col = mescola(col, np.array(T.get('labbro_dentro', (.26, .105, .100))) * (.75 + .5 * por[:, None]), rosa_l * .95); ruv = np.where(rosa_l > .5, .34, ruv); col = mescola(col, nero * .75, np.clip(lab, 0, 1)); ruv = np.where(in_ > .5, .30, np.where(lab > .5, .50, ruv)); ril = ril * (1 - in_) * (1 - .6 * lab)
    col = mescola(col, nero, fessure(m, p) * .75); cu = np.zeros(len(p)); px = np.abs(p[:, 0])
    for d, u_, k in ((m.G['ditaA'], m.G['puntaA'], m.DITA[0]), (m.G['ditaP'], m.G['puntaP'], m.DITA[1])):
        for cx, cz, rx, rz in [(0, .010, .0185, .0135)] + [(dx * 1.12, (u_[2] - d[2]) * .66 * l / k, .0082, .0125) for dx, l in ((-.0262, .74), (-.0092, 1.), (.0092, 1.), (.0262, .74))]: cu = np.maximum(cu, gradino(1.15, .85, np.hypot((px - d[0] - cx * k) / (rx * k), (p[:, 2] - d[2] - cz * k) / (rz * k))))
    so = d2('ditaA', 'ditaP') * gradino(-.35, -.7, n[:, 1]) * (p[:, 1] < .025); cu = cu * so; col = mescola(col, np.array([.085, .070, .068]) * (.7 + .6 * por[:, None]), cu); ruv = ruv * (1 - .3 * cu); return np.clip(col, 0, 1), ruv, ril * (1 - cu)

def contorno_occhio(T, hs, lacrima=.8):
    """Riga scura attorno all'occhio: piena sotto, leggera sopra (di sopra c'e' la palpebra), e il canto verso il naso."""
    o = np.array(T['occhio']); r0 = T['r_occhio']; l, su, g = assi_occhio(T); oh = hs - o; r = np.sqrt(((oh @ l) / 1.5) ** 2 + (oh @ su) ** 2 + ((oh @ g) * .5) ** 2) / r0; c = o - l * r0 * 1.45 - su * r0 * .45; q = hs - c
    return np.clip(gradino(.90, .72, r) * (1 - .97 * gradino(-.35, .15, oh @ su / r0)) + lacrima * np.exp(-((q @ l) / (.55 * r0)) ** 2 - ((q @ su) / (.26 * r0)) ** 2 - ((q @ g) / (1.2 * r0)) ** 2), 0, 1)
def occhio_dipinto(p, c, chiaro, bordo, fessura=None):
    """Iride con venature, piu' chiara in basso, cornea scura al bordo e un punto di luce in alto. fessura = (mezza larghezza, mezza altezza) della pupilla verticale."""
    v = unita(p - c[:, :3]); s = c[:, 3:]; a = np.arccos(np.clip((v * s).sum(1), -1, 1)); ir, bo = map(np.array, (chiaro, bordo)); z = RUM.nuvole(p * 900, 2)[:, None]; col = ir * (.75 + .5 * z) + (bo - ir) * gradino(.40, .64, a)[:, None]; col = col * (.62 + .55 * gradino(.35, -.45, v[:, 1:2] - s[:, 1:2]))
    if fessura: l = unita(np.cross(V(0, 1, 0), s)); u = np.cross(s, l); pu = gradino(1.12, .88, np.hypot((v * l).sum(1) / fessura[0], (v * u).sum(1) / fessura[1]))
    else: pu = (a < .27) * 1.
    col = mescola(col, V(.010, .010, .010), pu); col = np.where((a > .64)[:, None], np.array([.030, .022, .018]), col); col = np.where((a > .84)[:, None], np.array([.36, .28, .24]), col); lu = unita(s + V(0, .34, .0) + V(.16, 0, 0)); b = np.arccos(np.clip((v * lu).sum(1), -1, 1)); return col + (np.array([1., .98, .92]) - col) * gradino(.17, .10, b)[:, None], np.full(len(p), .05)
def palpebra_dipinta(p, c, pelo, m=None):
    """Pelosa come la fronte, con la riga scura solo sul bordo. Con m (la scheda dell'animale) ha anche la piega delle ciglia e i lati in ombra: chiusa si legge come un occhio chiuso e non come un tappo."""
    v = unita(p - c[:, :3]); z = RUM.nuvole(p * [420, 130, 420], 3)[:, None]; nero = np.array([.040, .034, .032]); f = np.array(pelo) * (.62 + .95 * z) * (m.TESTA.get('palpebra_tono', 1.) if m else 1.)
    if m is None: return nero + (f - .036) * gradino(.10, .20, v[:, 1:2] - c[:, 4:5]), np.full(len(p), .88)
    D = telaio_testa(m)[1]; q = v * np.stack([np.sign(c[:, 0]), np.ones(len(p)), np.ones(len(p))], 1); l, su, g = [D(np.array([a]))[0] for a in assi_occhio(m.TESTA)]; a, b, d = q @ l, q @ su, q @ g; ps = np.arctan2(b, d); h = m.TESTA['palpebra']
    luce = (1 - .34 * gradino(.60, .95, np.abs(a))) * (.86 + .14 * gradino(.66, .82, ps)); ciglia = np.exp(-((ps - .62 - .24 * a * a) / .055) ** 2) * gradino(1.02, .84, np.abs(a)); f = f * luce[:, None]; f = f + (nero - f) * np.maximum(m.TESTA.get('palpebra_piega', .90) * ciglia, gradino(h + .13, h + .05, ps))[:, None]
    return f, np.full(len(p), .88)

def pezzo_comune(k, p, n, c, occhi=((.80, .52, .13), (.42, .20, .04)), unghia=(.10, .085, .075), dente=(.88, .83, .70)):
    """Colore di occhi, denti, unghie e lingua."""
    if k == 1:
        a = np.arccos(np.clip((unita(p - c[:, :3]) * c[:, 3:]).sum(1), -1, 1)); ir, bo = map(np.array, occhi); v = RUM.nuvole(p * 900, 2)[:, None]; col = ir * (.75 + .5 * v) + (bo - ir) * gradino(.40, .66, a)[:, None]; col = np.where((a < .27)[:, None], .012, col); col = np.where((a > .66)[:, None], np.array([.035, .025, .02]), col); return np.where((a > .84)[:, None], np.array([.42, .33, .28]), col), np.full(len(p), .06)
    v = RUM.nuvole(p * 280, 2)[:, None]; b, a, s, r = {2: (dente, .78, .35, .30), 3: (unghia, .7, .9, .38), 4: ((.62, .27, .27), .75, .5, .32), 5: ((.075, .065, .06), .8, .4, .6), 6: ((.50, .20, .19), .7, .55, .30)}[k]; return np.array(b) * (a + s * v), np.full(len(p), r)

# ---------------------------------------------------------------- pezzi piccoli: occhi, denti, lingua, unghie
def _cono(a, b, r, piega, n=6, giri=3, schiaccia=1.):
    """Dente o unghia: cono curvo appuntito."""
    a, b = np.array(a, float), np.array(b, float); d = unita(b - a); u = unita(np.cross(d, V(.3, .2, 1))); v = np.cross(d, u); P, F = [], []
    for i in range(giri):
        t = i / giri; c = a + (b - a) * t + np.array(piega) * np.sin(t * np.pi / 2) ** 2 * -1
        for j in range(n): w = 2 * np.pi * j / n; P.append(c + r * (1 - t) ** .7 * (u * np.cos(w) * schiaccia + v * np.sin(w)))
    P.append(b - np.array(piega))
    for i in range(giri - 1):
        for j in range(n): x, y = i * n + j, i * n + (j + 1) % n; F += [(x, y, y + n), (x, y + n, x + n)]
    F += [((giri - 1) * n + j, (giri - 1) * n + (j + 1) % n, giri * n) for j in range(n)]; return np.array(P), np.array(F)

def _sfera(c, r, asse_, n=12, m=6):
    s = unita(np.array(asse_, float)); u = unita(np.cross([0, 1, 0], s)); v = np.cross(s, u); P, F = [c + s * r * 1.06], []
    for i in range(1, m):
        a = np.pi * .62 * i / (m - 1)
        for j in range(n): b = 2 * np.pi * j / n; P.append(c + r * (np.cos(a) * s * (1.06 if a < .5 else 1) + np.sin(a) * (np.cos(b) * u + np.sin(b) * v)))
    F = [(0, 1 + j, 1 + (j + 1) % n) for j in range(n)]
    for i in range(m - 2):
        for j in range(n): x, y = 1 + i * n + j, 1 + i * n + (j + 1) % n; F += [(x, x + n, y + n), (x, y + n, y)]
    return np.array(P), np.array(F)

PIEGA = (-1., -.66, -.33, 0., .33, .66, 1.)   # sezione di una piega: da un bordo all'altro
def pezzi_comuni(m, H, D, cam):
    """[(punti, facce, osso, tipo)] tipo: 1 occhio, 2 dente, 3 unghia, 4 lingua. Lati sinistro e destro."""
    T = m.TESTA; R = []; sp = V(-1, 1, 1)
    def due(P, F, osso, tipo): x = osso[-1] == '*'; R.append((P, F, osso[:-1] + '_s' if x else osso, tipo)); R.append((P * sp, F[:, ::-1], osso[:-1] + '_d' if x else osso, tipo))
    c = np.array(H(T['occhio'])); s = D(np.array([unita(np.array(T['sguardo'], float))]))[0]; P, F = _sfera(c - s * .0012 * T['scala'], T['r_occhio'] * T['scala'], s); F = F[((P[F].mean(1) - P.mean(0)) @ s) > .10 * T['r_occhio'] * T['scala']]; vv_, F = np.unique(F, return_inverse=True); P, F = P[vv_], F.reshape(-1, 3); due(P, F, 'testa', 1)   # solo la calotta davanti
    for d in getattr(m, 'denti', lambda T: [])(T):
        P, F = _cono(H(d[1]), H(d[2]), d[3] * T['scala'], D(np.array([d[4]]))[0], 8 if d[3] > .008 else 5 if d[3] > .0038 else 4, 6 if d[3] > .008 else 3 if d[3] > .0038 else 2, d[5] if len(d) > 5 else 1.); due(P, F, d[0], 2)
    if 'lingua' in T:
        q = [np.array(H(x)) for x in T['lingua']]; w = T['largo_lingua']; n = len(q); P = []; su_ = D(np.array([[0, 1., 0]]))[0]   # carnosa: bordi tondi, solco in mezzo, punta arrotondata
        sez = ((-.80, .34), (-.42, .52), (0, .30), (.42, .52), (.80, .34), (1., -.05), (.62, -.42), (-.62, -.42), (-1., -.05)); ns = len(sez)
        for i, x in enumerate(q):
            av = unita(q[min(i + 1, n - 1)] - q[max(i - 1, 0)]); su = unita(su_ - av * (su_ @ av)); u = i / (n - 1); k = w * (.86 + .20 * np.sin(np.pi * min(u * 1.25, 1)) - .34 * max(u - .72, 0) / .28); h = w * (.66 - .18 * u); P += [x + V(1, 0, 0) * a_ * k + su * b_ * h for a_, b_ in sez]
        P.append(q[-1] + unita(q[-1] - q[-2]) * w * .50); F = [(i * ns + j, i * ns + (j + 1) % ns, (i + 1) * ns + (j + 1) % ns) for i in range(n - 1) for j in range(ns)] + [(i * ns + j, (i + 1) * ns + (j + 1) % ns, (i + 1) * ns + j) for i in range(n - 1) for j in range(ns)] + [((n - 1) * ns + j, (n - 1) * ns + (j + 1) % ns, n * ns) for j in range(ns)]
        P, F = np.array(P), np.array(F); n_ = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); cq = np.concatenate([np.repeat(np.array(q), ns, 0), q[-1:]]); F = F if (n_ * (P - cq)[F[:, 0]]).sum() > 0 else F[:, ::-1]; o_ = ['mandibola' if i < 1 else 'lingua1' if i < n // 2 else 'lingua2' for i in range(n)]; R.append((P, F, [x for x in o_ for _ in range(ns)] + ['lingua2'], 4))
    if 'palpebra' in T:   # palpebra di sopra: una scaglia che gira attorno all'occhio; a riposo taglia l'iride e indurisce lo sguardo
        l, su, g = assi_occhio(T); r0 = T['r_occhio'] * T['scala']; nu, nv = 9, 3; P = []; tilt = T.get('cipiglio', .22)
        lar, sot = T.get('palpebra_larga', 1.18), T.get('palpebra_sottile', 0.)   # palpebra_larga: 1 = tonda come l'occhio (niente alette agli angoli); palpebra_sottile: 0 = guscio spesso, 1 = aderente all'occhio
        file_ = ((T['palpebra'], 1.040), (T['palpebra'] + .10, 1.075), (.85, 1.085), (1.75, 1.06)) + (((T['palpebra_su'], .90),) if 'palpebra_su' in T else ())   # palpebra_su: fin dove arriva dietro l'arcata, cosi' chiusa non mostra il bordo di sopra
        if sot > .5: file_ = file_[:2] + ((.78, 1.085), (1.25, 1.085), (1.75, 1.06), (2.25, 1.04))   # aderente: file piu' fitte e lunghe dietro, cosi' l'occhio non la buca quando si chiude
        for j, (ps, rr) in enumerate(file_):
            rr = rr + (min(rr, (1.022, 1.036, 1.044, 1.044, 1.036, 1.0)[j]) - rr) * sot
            for i in range(nu): fi = (i / (nu - 1) * 2 - 1) * (1.42 + .10 * sot); ps_ = ps + (tilt * np.sin(fi) if j < 2 else 0); v = np.cos(fi) * (np.cos(ps_) * g + np.sin(ps_) * su) + np.sin(fi) * l * lar; P.append(v * r0 * rr * (1 - (T.get('palpebra_coda', 0.) * gradino(0., .8, fi) if j > 1 else 0)))   # palpebra_coda: verso la tempia sta piu' bassa e resta sotto la pelle; piu' larga che alta: chiusa copre anche gli angoli
        P = np.array(P)
        P = D(P) + c; F = np.array([z for j in range(len(P) // nu - 1) for i in range(nu - 1) for a in [j * nu + i] for z in ((a, a + 1, a + nu + 1), (a, a + nu + 1, a + nu))]); n_ = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); F = F if (n_ * (P[F].mean(1) - c)).sum() > 0 else F[:, ::-1]
        R.append((P, F, 'palpebra_s', 5)); R.append((P * sp, F[:, ::-1], 'palpebra_d', 5))
    for osso, q, r in getattr(m, 'gengive', lambda T: [])(T):   # cordone di gengiva da cui escono i denti
        q = np.array([H(x) for x in q]); P = []; n = len(q); lat = V(0, 1, 0)
        for i, x in enumerate(q): d = unita(q[min(i + 1, n - 1)] - q[max(i - 1, 0)]); u = unita(np.cross(d, lat)); v = np.cross(u, d); P += [x + r * T['scala'] * (u * np.cos(w) + v * np.sin(w)) for w in np.arange(5) * 2 * np.pi / 5]
        F = np.array([z for i in range(n - 1) for j in range(5) for a, b in [(i * 5 + j, i * 5 + (j + 1) % 5)] for z in ((a, b, b + 5), (a, b + 5, a + 5))]); P = np.array(P); c_ = np.repeat(q, 5, 0); n_ = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); F = F if (n_ * (P - c_)[F[:, 0]]).sum() > 0 else F[:, ::-1]; due(P, F, osso, 6)
    for za, ya, zb, yb, al, lb in T.get('pieghe', ()):   # pieghe del ringhio, dal naso verso l'occhio: larghe e tonde; a riposo stanno sotto la pelle, quando il naso si arriccia affiorano
        K = T['scala']; nn_, ns = 9, len(PIEGA); C_, NO = [], []
        for i in range(nn_):
            u = i / (nn_ - 1); y = ya + (yb - ya) * u + .0035 * np.sin(np.pi * u); z = za + (zb - za) * u; X = np.linspace(.060, .001, 119); q = np.array([H((x, y, z)) for x in X]); dn = np.where(cam(q) < 0)[0]; q = q[dn[0] if len(dn) else -1]; C_.append(q); NO.append(cam.normale(q[None], .006)[0])
        C_, NO = np.array(C_), np.array(NO); P = []
        for i in range(nn_):
            u = i / (nn_ - 1); lu_ = unita(C_[min(i + 1, nn_ - 1)] - C_[max(i - 1, 0)]); tr = unita(np.cross(NO[i], lu_)); f_ = np.sin(np.pi * np.clip(u, .02, .98)) ** .8; P += [C_[i] - NO[i] * (al * K * (2.4 - 1.4 * f_) + .0010) + tr * lb * K * s_ * (.45 + .55 * f_) + NO[i] * (al * K * f_ * np.cos(np.pi / 2 * s_) ** 1.5 - .0022 * abs(s_) ** 4) for s_ in PIEGA]
        P = np.array(P); F = np.array([z for i in range(nn_ - 1) for j in range(ns - 1) for a in [i * ns + j] for z in ((a, a + 1, a + ns + 1), (a, a + ns + 1, a + ns))]); n_ = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); F = F if (n_ * NO[F[:, 0] // ns]).sum() > 0 else F[:, ::-1]; due(P, F, 'piega*', 7)
    for g in getattr(m, 'unghie', lambda G: [])(m.G):
        P, F = _cono(g[1], g[2], g[3], g[4], 5, 3, .72); R.append((P, F, g[0] + '_s', 3)); R.append((P * sp, F[:, ::-1], g[0] + '_d', 3))
    return R

def unghie_zampe(G, r=1., lung=.020):
    R = []
    for o, d, p in (('ditaA', G['ditaA'], G['puntaA']), ('ditaP', G['ditaP'], G['puntaP'])):
        x, y, z = d; av = p[2] - z; k = r * (1.08 if o == 'ditaA' else 1.)
        for dx, l in ((-.0278, .70), (-.0098, 1.), (.0098, 1.), (.0278, .70)):
            dx *= k; a = (x + dx * 1.28, .0165 * k, z + av * .86 * l + .006 * k); R.append((o, a, (a[0] + dx * .1, a[1] + .0015 * k, a[2] + lung * k), .0050 * k, (0, .0125 * k, 0)))   # esce piatta e si piega verso terra
    return R

# ---------------------------------------------------------------- rete leggera, UV, pesi
def ingrandisci(P, c, k, r, inverso=False):
    """Lente attorno al punto c: la testa diventa k volte piu' grande, cosi' la riduzione le lascia piu' triangoli. La distanza ingrandita e' una somma di passi positivi: cresce sempre, quindi si torna indietro senza pieghe."""
    d0 = np.linspace(0, 4, 8000); d1 = np.concatenate([[0], np.cumsum(1 + (k - 1) * gradino(r, r * .3, d0[1:]))]) * d0[1]; v = P - c; d = np.linalg.norm(v, axis=1); e = np.interp(d, d1, d0) if inverso else np.interp(d, d0, d1); return c + v * (e / np.maximum(d, 1e-9))[:, None]

def semplifica(P, F, n, lenti):
    """Riduzione simmetrica con Blender (collasso degli spigoli)."""
    import bpy
    for l in lenti: P = ingrandisci(P, *l)
    bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('m'); me.from_pydata(P.tolist(), [], F.tolist()); o = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(o)
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = n / len(F); d.use_collapse_triangulate = True; x = n
    for _ in range(3):
        d.ratio *= n / x; bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); x = len(e.loop_triangles)
        if abs(x / n - 1) < .06: break
    Q = np.empty(len(e.vertices) * 3); e.vertices.foreach_get('co', Q); T = np.empty(len(e.loop_triangles) * 3, int); e.loop_triangles.foreach_get('vertices', T); Q = Q.reshape(-1, 3)
    for l in lenti[::-1]: Q = ingrandisci(Q, *l, inverso=True)
    return Q, T.reshape(-1, 3)

def raddrizza(P, T, cam, giri=14, fermi=None):
    """Le poche facce piegate dalla riduzione: i loro vertici si rilassano e tornano sulla superficie. fermi: vertici da non toccare (orecchie e dita del livello lontano, che si accorcerebbero)."""
    P = P.copy(); E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    for _ in range(giri):
        n = unita(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])); g = cam.normale(P[T].mean(1)); k = (n * g).sum(1) < .3
        if not k.any(): break
        S = np.zeros_like(P); c = np.zeros(len(P)); np.add.at(S, E[:, 0], P[E[:, 1]]); np.add.at(S, E[:, 1], P[E[:, 0]]); np.add.at(c, E[:, 0], 1); np.add.at(c, E[:, 1], 1)
        v = np.unique(T[k]); v = v if fermi is None else v[~fermi[v]]; q = P[v] * .4 + .6 * S[v] / c[v][:, None]; q -= np.clip(cam(q), -.01, .01)[:, None] * cam.normale(q); P[v] = q
    return P

def zone_uv(m, P, T, W, sk, HD, parte):
    """Divide la rete in pezze stirabili: tronco e testa a meta', zampe dentro/fuori, orecchie davanti/dietro, bocca a parte."""
    c = P[T].mean(1); n = unita(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])); w = W[T].mean(1); g = {'corpo': 0, 'testa': 1, 'mandibola': 2, 'orecchio': 3, 'davanti': 4, 'dietro': 5, 'coda': 6}
    fam = np.array([g['coda'] if o[0].startswith('coda') else g.get(o[0].split('_')[0], g['davanti'] if o[0].split('_')[0] in ('avambraccio', 'mano', 'ditaA') else g['dietro'] if o[0].split('_')[0] in ('tibia', 'piede', 'ditaP') else 7 if o[0].startswith('femore') else 8 if o[0].startswith('omero') else 0) for o in sk.ossa])
    G = np.stack([w[:, fam == k].sum(1) for k in range(9)], 1); f = G.argmax(1); dx = c[:, 0] > 0; ax = np.abs(c[:, 0]); lab = f * 10 + dx; z = f >= 7; lab[z] += 2 * ((n[:, 0] * np.where(dx, 1, -1))[z] > (-.15 if len(T) > 3000 else .15))   # coscia e braccio: pezze loro, dentro e fuori, se no si schiacciano
    for k, cat in ((4, ('avambraccio', 'mano', 'ditaA')), (5, ('tibia', 'piede', 'ditaP'))):
        q = [sk.p[x + '_s'] for x in cat][::-1]; xa = np.interp(c[:, 1], [z[1] for z in q], [z[0] for z in q]); z = f == k; lab[z] += 2 * (ax[z] > xa[z])
        s = z & (c[:, 1] < .035) & (n[:, 1] < -.6); lab[s] = 80 + dx[s] + 2 * (k == 5)
    H, D = HD; A = np.array(H((0, 0, 0))); h = (c - A) @ D(np.eye(3)).T / m.TESTA['scala']; ape = m.TESTA['apertura']; by, bz = m.TESTA['bocca'][1:]; su = D(np.array([[0, 1, 0]]))[0]; an = np.arctan2(by - h[:, 1], np.maximum(h[:, 2] - bz, 1e-4)); den = (h[:, 2] > bz + .004) & (np.abs(h[:, 0]) < m.TESTA.get('largo_bocca', .034))
    lab[den & (f == 1) & (n @ su < -.55) & (an > -.3) & (h[:, 2] < m.TESTA.get('naso_z', .22) - .02)] = 90; lab[den & (f == 2) & (n @ su > .45)] = 91
    r = f == 3; nf = D(np.array([[0, 0, 1.]]))[0]; lab[r] = 30 + dx[r] + 2 * ((n[r] @ nf) > .1)
    lab = lab + 0; lab[parte > 0] = 1000 + parte[parte > 0] * 10; t4 = parte >= 4000; lab[t4] += (n[t4, 1] > 0); E = {}
    for i, t in enumerate(T):
        for x, y in ((0, 1), (1, 2), (2, 0)): E.setdefault((min(t[x], t[y]), max(t[x], t[y])), []).append(i)
    ad = np.array([v[:2] for v in E.values() if len(v) > 1]); ad = ad[(parte[ad[:, 0]] == 0)]
    vic = [[] for _ in T]; [(vic[a].append(b), vic[b].append(a)) for a, b in ad]
    for giro in range(40):   # bordi puliti e niente briciole
        L = lab.copy()
        for i in range(len(T)):
            if vic[i]:
                v = [L[j] for j in vic[i]]; k = max(set(v), key=v.count)
                if v.count(k) >= 2 and v.count(L[i]) < 2 and giro < 8: lab[i] = k
        if giro < 8: continue
        com = np.full(len(T), -1); nc = 0; pic = []
        for i in range(len(T)):
            if com[i] < 0 and vic[i]:
                st = [i]; com[i] = nc; z = []
                while st:
                    x = st.pop(); z.append(x)
                    for y in vic[x]:
                        if com[y] < 0 and lab[y] == lab[x]: com[y] = nc; st.append(y)
                nc += 1
                if len(z) < (26 if len(T) > 2600 else 9): pic.append(z)
        cambi = 0
        for z in pic:
            v = [lab[j] for i in z for j in vic[i] if lab[j] != lab[i]]
            if v: lab[z] = max(set(v), key=v.count); cambi += 1
        if not cambi: break
    return lab

def svolgi(P, F, lab, margine=.004):
    """UV con Blender lungo le cuciture tra le pezze. Restituisce uv per angolo (origine in alto a sinistra, come nei glb)."""
    import bpy, bmesh
    bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('m'); me.from_pydata(P.tolist(), [], F.tolist()); me.uv_layers.new(); bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    for e in bm.edges: f = e.link_faces; e.seam = len(f) == 2 and bool(lab[f[0].index] != lab[f[1].index])
    ul = bm.loops.layers.uv.active   # partenza piana e piccola: resta cosi' solo dove lo stiramento non riesce
    Fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); asse_ = {z: int(np.abs(Fn[lab == z]).sum(0).argmax()) for z in np.unique(lab)}
    for f in bm.faces:
        x = asse_[lab[f.index]]
        for l in f.loops: c = [l.vert.co[j] for j in range(3) if j != x]; l[ul].uv = (c[0] * .3, c[1] * .3)
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=margine); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=margine, rotate=True, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    u = np.empty(len(F) * 6); me.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 3, 2); u[..., 1] = 1 - u[..., 1]; return u

def pesa(F, sk, P, T, sigma=.022, giri=5):
    nomi = [o[0] for o in sk.ossa]; q = P * V(0, 1, 1) + np.abs(P) * V(1, 0, 0); d = F.per_osso(q, nomi); W = np.zeros_like(d)
    dm = d.min(1, keepdims=True); testa = np.minimum(d[:, [sk.ix['testa'], sk.ix['mandibola'], sk.ix['orecchio_s']]].min(1), 1) - dm[:, 0] < .004; larghi = [sk.ix[x] for x in ('bacino', 'lombi', 'dorso', 'torace', 'scapola_s', 'omero_s', 'femore_s')]; attacco = d[:, larghi].min(1) - dm[:, 0] < .002; s = np.where(testa, .006, np.where(attacco, sigma * 1.9, sigma))[:, None]   # anca e spalla: passaggio largo, la pelle scivola invece di fare un gradino
    W = np.exp(-np.clip((d - dm) / s, 0, 40)); W[d > 8] = 0
    E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); E = np.unique(np.sort(E, 1), axis=0)
    for _ in range(giri):
        S = np.zeros_like(W); c = np.zeros(len(P)); np.add.at(S, E[:, 0], W[E[:, 1]]); np.add.at(S, E[:, 1], W[E[:, 0]]); np.add.at(c, E[:, 0], 1); np.add.at(c, E[:, 1], 1); k = np.where(testa, .15, .5)[:, None]; W = W * (1 - k) + k * S / np.maximum(c, 1)[:, None]
    ds = P[:, 0] < 0   # gli indici _s e _d sono adiacenti
    for n, i in sk.ix.items():
        if n.endswith('_s'): j = sk.ix[n[:-2] + '_d']; W[ds, j] = W[ds, i]; W[ds, i] = 0
    o = np.argsort(-W, 1)[:, 4:]; np.put_along_axis(W, o, 0, 1); return W / W.sum(1, keepdims=True)

def pesi_fianco(P, T, W, sk, morbido=0.):
    """Passaggio disteso tra fianco e coscia: solo per il movimento, texture e pelo usano i pesi netti."""
    W = W.copy(); E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); E = np.unique(np.sort(E, 1), axis=0)
    # piega della pelle tra fianco e ginocchio: il davanti della coscia segue in parte il tronco, se no il ginocchio alzato fa un gradino
    a, g = sk.p['femore_s'], sk.p['tibia_s']; u = (P[:, 1] - g[1]) / (a[1] - g[1]); av = (P[:, 2] - (g[2] + (a[2] - g[2]) * np.clip(u, 0, 1))) / (a[1] - g[1])
    for l in ('_s', '_d'): x = W[:, sk.ix['femore' + l]] * .92 * np.clip((u + .12) / 1.0, 0, 1) * gradino(-.35, .30, av); W[:, sk.ix['femore' + l]] -= x; W[:, sk.ix['bacino']] += x * .55; W[:, sk.ix['lombi']] += x * .45
    z = gradino(-.35, -.05, u) * gradino(1.35, 1.0, u) * gradino(-.75, -.35, av) * (W[:, [sk.ix[x + l] for x in ('femore', 'tibia') for l in ('_s', '_d')] + [sk.ix['bacino'], sk.ix['lombi']]].sum(1) > .5)
    if morbido:   # m.FIANCO_MORBIDO: anche il ventre davanti alla coscia la segue un poco e il passaggio e' piu' lungo, cosi' il ginocchio che avanza non lascia un gradino
        zv = morbido * gradino(1.15, .25, av) * gradino(-.05, .35, av) * gradino(-.25, .10, u) * gradino(1.0, .55, u)
        for l, s_ in (('_s', 1), ('_d', -1)): t = W[:, [sk.ix['lombi'], sk.ix['bacino'], sk.ix['dorso']]]; k = zv * gradino(.0, .05, P[:, 0] * s_); W[:, sk.ix['femore' + l]] += t.sum(1) * k; W[:, [sk.ix['lombi'], sk.ix['bacino'], sk.ix['dorso']]] = t * (1 - k[:, None])
        z = np.maximum(z, gradino(1.35, .9, av) * gradino(-.75, -.35, av) * gradino(-.45, -.15, u) * gradino(1.35, 1.0, u) * (W[:, [sk.ix[x + l] for x in ('femore', 'tibia') for l in ('_s', '_d')] + [sk.ix['bacino'], sk.ix['lombi'], sk.ix['dorso']]].sum(1) > .5))
    for _ in range((8 + int(24 * morbido * 2)) if len(P) > 3000 else 3): S = np.zeros_like(W); c = np.zeros(len(P)); np.add.at(S, E[:, 0], W[E[:, 1]]); np.add.at(S, E[:, 1], W[E[:, 0]]); np.add.at(c, E[:, 0], 1); np.add.at(c, E[:, 1], 1); W = W * (1 - .6 * z[:, None]) + .6 * z[:, None] * S / np.maximum(c, 1)[:, None]   # passaggio disteso tra fianco e coscia: niente lembo
    o = np.argsort(-W, 1)[:, 4:]; np.put_along_axis(W, o, 0, 1); return W / W.sum(1, keepdims=True)

def pesi_muso(m, P, W, sk, HD, corpo):
    """Le ossa del muso: labbro di sopra (scopre denti e gengive), pelle della canna (si arriccia), sopracciglio (si abbassa). Prendono peso alla testa solo dove serve; misure in rapporto a TESTA['muso'] = dove il labbro comincia e finisce."""
    T = m.TESTA; W = W.copy(); h = locale(m, P, HD); ax = np.abs(h[:, 0]); z0, z1 = T.get('muso', (.062, .200)); lu = z1 - z0; u = (h[:, 2] - z0) / lu; by = T['bocca'][1]; o = np.array(T['occhio']); r0 = T['r_occhio']; l, su, g = assi_occhio(T); te = W[:, sk.ix['testa']].copy() * corpo
    lb = .95 * gradino(by + .028, by + .004, h[:, 1]) * gradino(.0, .30, u) * gradino(1.06, .78, u) * gradino(.004, .014, ax) * (.52 + .48 * np.exp(-((u - T.get('canino', .75)) / .20) ** 2)); na = (1 - lb) * .85 * gradino(by + .012, by + .034, h[:, 1]) * gradino(.05, .40, u) * gradino(1.08, .70, u)
    q = np.stack([ax, h[:, 1], h[:, 2]], 1) - o; ci = .95 * gradino(2.6, .9, np.sqrt(((q @ l) / 1.5) ** 2 + ((q @ su - 1.45 * r0) / .80) ** 2 + ((q @ g) / 2.2) ** 2) / r0) * gradino(.35 * r0, 1.0 * r0, q @ su); na = na * (1 - ci)
    for nome, w in (('labbro', lb), ('ciglio', ci)):
        for s_, k in (('_s', h[:, 0] > 0), ('_d', h[:, 0] <= 0)): W[k, sk.ix[nome + s_]] += (w * te)[k]
    W[:, sk.ix['naso']] += na * te; W[:, sk.ix['testa']] -= np.clip(lb + na + ci, 0, 1) * te; o_ = np.argsort(-W, 1)[:, 4:]; np.put_along_axis(W, o_, 0, 1); return np.maximum(W, 0) / np.maximum(W, 0).sum(1, keepdims=True)

def pesi_guancia(m, P, W, sk, HD, corpo):
    """La guancia attorno all'angolo della bocca segue la mandibola in proporzione all'angolo: la pelle si tende, non si apre come una cerniera (TESTA['guancia_tesa'])."""
    T = m.TESTA; W = W.copy(); h = locale(m, P, HD); z0 = T['muso'][0] if 'muso' in T else .062; e = T['guancia_tesa']; w = T.get('largo_bocca', .034); A = T['apertura']; d = h[:, 2] - T.get('perno', .005) + .012; an = np.arctan2(T['bocca'][1] - h[:, 1], np.maximum(d, 1e-4)) / A
    v = gradino(w * .72, w * .98, np.abs(h[:, 0])) * gradino(z0 + e + .020, z0 + e * .6, h[:, 2]) * gradino(-.012, .018, h[:, 2]) * gradino(-1.1, -.5, an) * gradino(2.6, 1.9, an) * corpo; j, t = sk.ix['mandibola'], sk.ix['testa']; tot = W[:, j] + W[:, t]; q = gradino(-.55, 1.45, an); nuovo = W[:, j] * (1 - v) + tot * q * v; W[:, t] = tot - nuovo; W[:, j] = nuovo; return W
def assottiglia_orecchie(m, P, T, W, sk, giri=2):
    """TESTA['orecchio_fine'] = spessore massimo (m) del padiglione: le due facce si avvicinano finche' ci stanno; il bordo resta dov'e' ma diventa un filo."""
    from mathutils.bvhtree import BVHTree
    t = m.TESTA['orecchio_fine']; k = W[:, [sk.ix['orecchio_s'], sk.ix['orecchio_d']]].sum(1); k = gradino(.45, .85, k); ie = np.where(k > 0)[0]; P = P.copy()
    for _ in range(giri):
        N = normali(P, T); b = BVHTree.FromPolygons(P.tolist(), T.tolist()); Q = P.copy()
        for i in ie:
            h = b.ray_cast(P[i] - N[i] * 2e-4, -N[i], .040 * m.TESTA['scala'])
            if h[0] is not None and np.dot(h[1], N[i]) < -.45 and h[3] > t: Q[i] = P[i] - N[i] * (h[3] - t) * .5 * k[i]
        P = Q
    return P

def pesi_nuca(P, W, sk, raggi):
    """La pelle attorno e subito dietro le orecchie segue la testa e non il collo (TESTA['nuca_ferma'] = raggio pieno, raggio nullo): quando la testa si alza la nuca non viene spinta dentro l'orecchio."""
    W = W.copy(); d = np.minimum(*[np.linalg.norm((P - sk.p['orecchio_' + l]) * V(1, .8, 1), axis=1) for l in 'sd']); k = gradino(raggi[1], raggi[0], d)
    for c in ('collo1', 'collo2'): W[:, sk.ix['testa']] += W[:, sk.ix[c]] * k; W[:, sk.ix[c]] *= 1 - k
    return W

def pieghe_sulla_pelle(P, T, W, ip, sk, quota):
    """Le pieghe del ringhio seguono la pelle che hanno sotto, punto per punto, e solo per 'quota' l'osso piega che le fa affiorare: colore e segni restano allineati e non si vede la giunta. ip: vertici delle pieghe; T: facce della pelle."""
    from mathutils.bvhtree import BVHTree; W = W.copy(); al = BVHTree.FromPolygons(P.tolist(), T.tolist())
    for i in ip:
        q, _, f, _ = al.find_nearest(P[i]); a, b, c = P[T[f]]; M = np.stack([b - a, c - a], 1); u, v = np.linalg.lstsq(M, np.array(q) - a, rcond=None)[0]; w = np.clip([1 - u - v, u, v], 0, 1); w = (W[T[f]] * (w / w.sum())[:, None]).sum(0); j = np.argsort(-w)[:3]; n = np.zeros_like(w); n[j] = w[j] / w[j].sum() * (1 - quota)
        n[sk.ix['piega_s' if P[i, 0] > 0 else 'piega_d']] += quota; W[i] = n
    return W

def normali(P, T):
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P)
    for j in range(3): np.add.at(N, T[:, j], n)
    return unita(N)

# ---------------------------------------------------------------- dalla rete alla texture
def riempi(uv, lato):
    """Per ogni punto della texture: triangolo e coordinate baricentriche."""
    tri = np.full((lato, lato), -1, np.int32); bar = np.zeros((lato, lato, 3), np.float32); U = uv * lato - .5
    for t, (a, b, c) in enumerate(U):
        lo = np.maximum(np.floor(np.minimum(np.minimum(a, b), c)).astype(int), 0); hi = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1, lato)
        if (hi <= lo).any(): continue
        X, Y = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1])); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        w1 = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; w2 = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; w0 = 1 - w1 - w2
        k = np.minimum(np.minimum(w0, w1), w2) > -.35 / max(1, np.sqrt(abs(d)) / 6); k &= (tri[Y, X] < 0) | (np.minimum(np.minimum(w0, w1), w2) >= 0)
        tri[Y[k], X[k]] = t; bar[Y[k], X[k]] = np.stack([w0[k], w1[k], w2[k]], 1)
    return tri, bar

def allarga(I, m, giri=10):
    """Allunga i colori oltre il bordo delle isole, contro le cuciture."""
    I = I.copy(); m = m.copy()
    for _ in range(giri):
        for ax, s in ((0, 1), (0, -1), (1, 1), (1, -1)):
            J, k = np.roll(I, s, ax), np.roll(m, s, ax); n = k & ~m; I[n] = J[n]; m |= n
    return I

RUM = Rumore(7); RUM2 = Rumore(19)
def pelo_steso(p, d, fre, lung, passi=9):
    """Peli stesi: rumore trascinato lungo la direzione d. fre = peli al metro (per punto), lung = metri."""
    r = 0; w = 0
    for i in range(passi):
        t = (i / (passi - 1) - .5); k = 1 - abs(t) * 1.2; r = r + k * RUM((p + d * (t * lung)) * fre); w += k
    return np.clip((r / w - .5) * 2.6 + .5, 0, 1)

def direzione_pelo(m, p, n, W, sk, HD):
    """Verso del pelo in ogni punto: all'indietro sul dorso, in giu' sui fianchi e sulle zampe, dal naso alla nuca sul muso, a ventaglio su orecchie e coda."""
    b = lambda *a: sum(W[:, sk.ix[x]] for x in a)[:, None]; lt = np.sign(p[:, :1]) * V(1, 0, 0); fianco = 1 - np.abs(n[:, 1:2])
    d = V(0, 0, -1) + V(0, -.75, 0) * fianco * (n[:, 1:2] < .6)
    gz = b(*[x + s for x in ('avambraccio', 'mano', 'ditaA', 'tibia', 'piede', 'ditaP') for s in ('_s', '_d')]); gm = b('omero_s', 'omero_d', 'femore_s', 'femore_d')
    d = d * (1 - gz) + (V(0, -1, -.12)) * gz; d = d + V(0, -.7, .1) * gm
    cl = b('collo1', 'collo2'); d = d * (1 - cl) + cl * (V(0, -.55, -.85) + V(0, -.5, .2) * (n[:, 2:3] > .3) + lt * .15)
    naso = np.array(HD[0]((0, .01, m.TESTA.get('naso_z', .22)))); te = b('testa', 'mandibola'); d = d * (1 - te) + te * unita(unita(p - naso) * V(1, 1, 1) - V(.72, 0, 0) * unita(p - naso) * gradino(m.TESTA.get('naso_z', .22) * .80, m.TESTA.get('naso_z', .22) * .45, ((p - np.array(HD[0]((0, 0, 0)))) @ HD[1](np.array([[0, 0, 1.]]))[0] / m.TESTA['scala']))[:, None] + V(0, -.12, 0))
    od = unita(np.array(HD[0]((.066, .122, -.04))) - np.array(HD[0]((.046, .034, -.034)))); oe = b('orecchio_s', 'orecchio_d'); d = d * (1 - oe) + oe * (np.where(p[:, :1] > 0, 1, -1) * V(od[0], 0, 0) + V(0, od[1], od[2]))
    for i in range(1, 6): a = sk.p[f'coda{i}']; c = sk.p[f'coda{i+1}'] if i < 5 else np.array(m.G['codaF'], float); d = d + W[:, [sk.ix[f'coda{i}']]] * (unita(c - a) * 2.2 + V(0, 0, .6))
    d = d - n * (d * n).sum(1, keepdims=True); return unita(d)

def cuoci_texture(m, F, cam, sk, HD, P, T, uv, Wv, tipo, centri, lato):
    """Colore, rilievo e (occlusione, ruvidita', metallo) dal volume fitto alla rete leggera."""
    tri, bar = riempi(uv, lato); msk = tri >= 0; t = tri[msk]; b = bar[msk][..., None]; I = T[t]; N = normali(P, T); mix = lambda A: (A[I] * b).sum(1)
    p, n0, W, tp = mix(P), unita(mix(N)), mix(Wv), tipo[t]; pg = tp == 7; W[pg] = 0; W[pg, sk.ix['testa']] = 1; e1, e2 = P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]; u = uv[t]; d1, d2 = u[:, 1] - u[:, 0], u[:, 2] - u[:, 0]; det = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; det = np.where(np.abs(det) < 1e-12, 1e-12, det)[:, None]
    Ta = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det; Bi = -(e2 * d1[:, :1] - e1 * d2[:, :1]) / det; Ta = unita(Ta - n0 * (Ta * n0).sum(1, keepdims=True)); Bi = unita(Bi - n0 * (Bi * n0).sum(1, keepdims=True))
    corpo = tp == 0; q = p.copy()
    for _ in range(2): q[corpo] -= (cam(q[corpo]) * 1.)[:, None] * n0[corpo]
    n = n0.copy(); tt = W[corpo][:, [sk.ix['testa'], sk.ix['mandibola']]].sum(1)[:, None]; qc = q[corpo]; morb = unita(sum(cam.normale(qc + V(*o) * .0024, .0042) for o in ((1, 1, 1), (-1, -1, 1), (-1, 1, -1), (1, -1, -1)))); g = unita(cam.normale(qc, .0022) * tt + morb * (1 - tt));   # fuori dal muso la luce e' piu' morbida: niente scalini dei cubetti sulle orecchie sottili
    ok = (g * n0[corpo]).sum(1) > .25; g[~ok] = n0[corpo][~ok]; n[corpo] = g
    ao = np.ones(len(p)); acc = 0.
    for h, w in ((.006, .30), (.014, .28), (.03, .24), (.06, .18)): acc = acc + w * np.clip(1 - np.maximum(cam(q + n * h), 0) / h, 0, 1)
    ao = np.clip(1 - acc * .95, .18, 1); ao[pg] = .85
    if 'palpebra_su' in m.TESTA: hs = locale(m, p, HD) * V(1, 1, 1); hs[:, 0] = np.abs(hs[:, 0]); ao = np.maximum(ao, .80 * gradino(3.0, 2.1, np.linalg.norm(hs - m.TESTA['occhio'], axis=1) / m.TESTA['r_occhio']))   # l'orbita non fa un anello nero attorno alla palpebra
    d = direzione_pelo(m, q, n, W, sk, HD); te = W[:, [sk.ix['testa'], sk.ix['mandibola'], sk.ix['orecchio_s'], sk.ix['orecchio_d']]].sum(1)
    texel = np.sqrt(np.linalg.norm(np.cross(e1, e2), axis=1) / np.abs(det[:, 0])) / lato   # metri per punto della texture: il pelo dipinto non puo' essere piu' sottile, sfocherebbe
    fre = (1 / np.maximum(m.PELO['sottile'] * (1 - .62 * te), 1.0 * texel))[:, None]; L = (m.PELO['lungo'] * (1 - .72 * te))[:, None]
    dv = direzione_pelo(m, P, N, Wv, sk, HD); E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); gi = np.linalg.norm(dv[E[:, 0]] - dv[E[:, 1]], axis=1) / np.maximum(np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1), .004); cv = np.zeros(len(P)); cn = np.zeros(len(P))
    for j in (0, 1): np.add.at(cv, E[:, j], gi); np.add.at(cn, E[:, j], 1)
    L = np.maximum(np.minimum(L, .42 / np.maximum(mix((cv / np.maximum(cn, 1))[:, None]), 1.)), np.minimum(L, 1.5 / fre))   # il verso gira in fretta: peli dipinti piu' corti, niente disegni a impronta digitale
    ot = np.log2(fre / 100.); k0 = np.floor(ot); sf = gradino(.15, .85, ot - k0); f0 = 100. * 2. ** k0   # finezza a gradini doppi, sfumati: se cambiasse di continuo la trama si arriccerebbe a impronta digitale
    def uno(x, f): return .76 * pelo_steso(x, d, f, L, 17) + .24 * pelo_steso(x, d, f * .40, L * 1.4, 9)
    def alto(x): a, b = uno(x, f0), uno(x, f0 * 2); w = sf[:, 0]; return np.clip(.5 + ((a - .5) * (1 - w) + (b - .5) * w) / np.sqrt((1 - w) ** 2 + w ** 2), 0, 1)
    A = alto(q); fo = np.clip(m.folto(q, n0, W, sk, HD)[0], 0, 1) * (1 - te) * corpo
    def massa(x): return pelo_steso(x + d * .02, d, np.full((len(x), 1), m.PELO.get('ciocche', 52.)), np.full((len(x), 1), .075), 9)
    C_ = massa(q); A = np.clip(A + (C_ - .5) * .34 * fo, 0, 1.15)
    if lato < 600: A = .60 + (A - .60) * .68   # da lontano le strisce non ci sono: pelo dipinto piu' quieto, cosi' il cambio di livello non si nota
    cute = m.colora(q, n, d, W, sk, HD, A, ao); col, ruv, ril = cute   # ril: quanto pelo si vede in ogni punto
    e = .0016; ga = (alto(q + Ta * e) - A) / e; gb = (alto(q + Bi * e) - A) / e; s = (.0011 * m.PELO.get('rilievo', 1.) * ril * (1 - .55 * te))[:, None]; n = unita(n - s * (Ta * ga[:, None] + Bi * gb[:, None])); e = .004; s = (.0030 * fo * m.PELO.get('rilievo', 1.))[:, None]; n = unita(n - s * (Ta * ((massa(q + Ta * e) - C_) / e)[:, None] + Bi * ((massa(q + Bi * e) - C_) / e)[:, None]))
    if hasattr(m, 'rilievo'): hh = lambda x: locale(m, x, HD); f_ = lambda x: m.rilievo(x, hh(x), te); e = .0010; r0 = f_(q); n = unita(n - Ta * ((f_(q + Ta * e) - r0) / e)[:, None] - Bi * ((f_(q + Bi * e) - r0) / e)[:, None])
    if lato > 600: col = col * (1 - .12 * np.clip(m.folto(q, n0, W, sk, HD)[0], 0, 1) * corpo)[:, None]   # sottopelo: sotto le strisce e' piu' scuro
    else: col = col * (1 - .23 * np.clip(m.folto(q, n0, W, sk, HD)[0], 0, 1) * corpo)[:, None]
    for k in (1, 2, 3, 4, 5, 6):
        z = tp == k
        if z.any(): col[z], ruv[z] = m.colora_pezzo(k, p[z], n0[z], centri[t][z]); n[z] = n0[z]; ao[z] = np.maximum(ao[z], .6) if k != 4 else ao[z]
    ts = np.stack([(n * Ta).sum(1), (n * Bi).sum(1), (n * n0).sum(1)], 1); ts[:, 2] = np.maximum(ts[:, 2], .15); ts = unita(ts)
    def img(v, f): X = np.empty((lato, lato, 3)); X[:] = f; X[msk] = v; return (np.clip(allarga(X, msk), 0, 1) * 255 + .5).astype(np.uint8)
    print(f'  texture {lato}: coperta {msk.mean():.0%}')
    return img(col * (.62 + .38 * ao[:, None]), col.mean(0)), img(ts * .5 + .5, (.5, .5, 1)), img(np.stack([ao, ruv, ao * 0], 1), (1, .85, 0))

COLONNE = 6; FITTE = 4   # colonne della tavola dei peli: quattro di pelo medio, due di peli lunghi radi
def tavola_ciuffi(lato=512, seme=3, sfumo=.20):
    """Texture dei peli, radice in alto. Ogni striscia contiene una trentina di peli sottili separati: partono sparsi, si raccolgono in punte di lunghezza diversa e si assottigliano fino a sparire; tra un pelo e l'altro si vede quello che c'e' sotto. Quasi bianca: il colore arriva dai vertici."""
    g = np.random.default_rng(seme); S = 4; n = lato * S; al = np.zeros((n, n), np.float32); lu = np.full((n, n), .92, np.float32); w = n // COLONNE; Y = np.arange(n)
    def pelo(c, x0, x1, y0, y1, h, chi, arco):
        t = np.clip((Y - y0) / max(y1 - y0, 1), 0, 1); cx = w * (c + .5) + x0 + (x1 - x0) * t ** 1.5 + arco * np.sin(np.pi * t); hw = h * np.clip(t / .20, .12, 1) * np.clip(1.02 - t ** 3.4, 0, 1)
        for y in range(int(max(y0, 0)), int(min(y1, n))):
            a, b = int(max(round(cx[y] - hw[y]), w * c + 2 * S)), int(min(round(cx[y] + hw[y]) + 1, w * (c + 1) - 2 * S))
            if b > a: k = np.abs(np.arange(a, b) - cx[y]) / (hw[y] + .7); al[y, a:b] = 1; lu[y, a:b] = chi * (1 - .16 * k ** 2) * (.92 + .10 * t[y])
    for c in range(COLONNE):
        fitta = c < FITTE; np_, nl = (34, 9) if fitta else (13, 5); cen = np.linspace(-.40, .40, nl) + g.normal(0, .02, nl); fine = (1 - .30 * np.abs(cen / .4) ** 1.6) * g.uniform(.72, .99, nl); tono = g.uniform(.93, 1.03, nl)
        for x in g.permutation(np.linspace(-.41, .41, np_)) + g.normal(0, .012, np_):
            i = int(np.abs(cen - x + g.normal(0, .03)).argmin()); pelo(c, x * w, (cen[i] + (x - cen[i]) * .42 + g.normal(0, .012)) * w, n * g.uniform(.0, min(.20, sfumo)), n * fine[i] * g.uniform(.80, 1.), g.uniform(.85, 1.45) * S, tono[i] * g.uniform(.80, 1.08), g.normal(0, .018) * w)
    k = lambda A: A.reshape(lato, S, lato, S).mean((1, 3)); a, l = k(al), k(lu * al) / np.maximum(k(al), .02); l = np.where(k(al) > .02, l, .92); a = a * gradino(.0, sfumo, np.arange(lato) / lato)[:, None]; return (np.clip(np.stack([l, l, l, a], -1), 0, 1) * 255 + .5).astype(np.uint8)

def ciuffi(m, P, T, Wv, tipo, sk, HD, cam, quanti, seme=5, Wf=None):
    """Carte di pelo orientate, in due strati sopra il sottopelo dipinto: ciocche medie e, sopra, peli di guardia piu' lunghi con la punta chiara. Seguono il verso del pelo e si sollevano verso la punta; normali del corpo, cosi' la luce resta morbida."""
    g = np.random.default_rng(seme); k = tipo == 0; T = T[k]; a = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); N = normali(P, T); Wf = Wv if Wf is None else Wf
    M = quanti * 16; t = g.choice(len(T), M, p=a / a.sum()); r = g.random((M, 2)); r = np.where(r.sum(1, keepdims=True) > 1, 1 - r, r); b = np.stack([1 - r.sum(1), r[:, 0], r[:, 1]], 1)[..., None]; I = T[t]
    p, n, W = (P[I] * b).sum(1), unita((N[I] * b).sum(1)), (Wv[I] * b).sum(1); d = direzione_pelo(m, p, n, W, sk, HD); den, lun, alza = m.folto(p, n, W, sk, HD); ok = np.where((g.random(M) < den / 1.2) & (den > .05))[0]
    sc = []; pp = p[ok]; rm = (.0045 + .092 * lun[ok]) / np.sqrt(np.clip(den[ok], .35, 1.6)); cella = {}   # distanza minima tra radici, con caselle da 2 cm per fare in fretta
    for i in range(len(ok)):
        c = tuple((pp[i] // .02).astype(int)); v = [j for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1) for j in cella.get((c[0] + x, c[1] + y, c[2] + z), ())]
        if not v or (((pp[v] - pp[i]) ** 2).sum(1) > np.minimum(rm[i], .02) ** 2).all(): sc.append(i); cella.setdefault(c, []).append(i)
    tot = len(sc); sc = sc if tot <= quanti else [sc[i] for i in np.sort(g.permutation(tot)[:quanti])]; print(f'  ciuffi: {len(sc)} su {tot} possibili')
    import mathutils; albero = mathutils.kdtree.KDTree(len(P)); [albero.insert(x, i) for i, x in enumerate(P)]; albero.balance(); s = ok[sc]; nn = len(s); gu = g.random(nn) < m.PELO.get('guardia', .22); p, n, d, W, al = p[s], n[s], d[s], W[s], alza[s]; L = lun[s] * g.uniform(.72, 1.28, nn) * np.where(gu, 1.22, .96)
    lt = np.cross(n, d); giro = .40 * (RUM.nuvole(p * 14, 2) - .5) * 2 + g.normal(0, .07, nn); d = unita(d + lt * giro[:, None]); lt = unita(np.cross(n, d)); gir = g.choice([0, 0, .75, -.75], nn); ro = (g.normal(0, .09, nn) + gir)[:, None]; lt = unita(lt * np.cos(ro) + n * np.sin(ro))   # ciocche vicine piegano insieme, ognuna un po' a modo suo; meta' sono girate di tre quarti, cosi' il filo della schiena ha pelo anche visto di lato
    vicino = lambda q, W_=Wv: W_[[albero.find(x)[1] for x in q]]; tinta = lambda f: sum(m.colora(p + d * (L * (f + e))[:, None], n, d, vicino(p + d * (L * (f + e))[:, None]), sk, HD, np.full(nn, .60), np.ones(nn))[0] for e in (-.15, 0., .15)) / 3; mano = g.uniform(.96, 1.03, (nn, 1)) * (1 + .26 * (pelo_steso(p + d * .02, d, np.full((nn, 1), m.PELO.get('ciocche', 52.)), np.full((nn, 1), .075), 9) - .5))[:, None]   # ogni vertice prende il colore del corpo sotto di lui: il ciuffo si fonde
    W0, W1 = vicino(p, Wf), vicino(p + d * L[:, None], Wf); W1 = np.where((W0[:, [sk.ix['orecchio_s'], sk.ix['orecchio_d']]].sum(1) > .3)[:, None], W0, W1) if m.PELO.get('orecchie_unite') else W1; X, NN, U, C, WW, F = [], [], [], [], [], []; cc = np.where(gu, FITTE + g.integers(0, COLONNE - FITTE, nn), g.integers(0, FITTE, nn)); la = L * m.PELO.get('largo', .32) * np.where(gu, .62, 1.); lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); sp = np.where(g.random(nn) < .5, 1, -1)
    for j, f in enumerate((0, .45, 1.)):
        c = p + d * (L * f)[:, None] * (1 - .12 * f); nn_ = n   # la carta si appoggia al volume vero: segue le curve, non ci affonda e non taglia la pelle
        for _ in range(2): nn_ = unita(cam.normale(c, .005) + n * .15); c = c - (np.clip(cam(c), -.06, .010) * (f > 0))[:, None] * nn_
        c = c + nn_ * ((m.PELO.get('radice', -.004) if f == 0 else .0022) + (al + .012) * L * f ** 1.35)[:, None]; e = la * (.44 + .12 * (f == .45) - .06 * f) * np.where(gir != 0, (.16, .62, 1.)[j], 1.); tono = np.where(gu, (.84, 1.02, 1.24)[j], (.80, .98, 1.10)[j])[:, None]; col = tinta(f) * mano * tono
        morbida = unita(sum(cam.normale(c + V(*o_) * .012, .016) for o_ in ((1, 1, 1), (-1, -1, 1), (-1, 1, -1), (1, -1, -1))) + nn_ * .6)   # luce del corpo sotto, larga: scorre continua da una striscia all'altra
        for z in (-1, 1): X.append(c + lt * (e * z)[:, None]); NN.append(morbida); U.append(np.stack([(cc + .5 + .47 * z * sp) / COLONNE, np.full(nn, .01 + .98 * f)], 1)); C.append(lin(np.clip(col, 0, 1))); WW.append(W0 * (1 - .5 * f) + .5 * f * W1)
    i = np.arange(nn); cor = L < m.PELO.get('corti', .092)
    for a, b, k_ in ((0, 1, ~cor), (1, 2, ~cor), (0, 2, cor)): u, v = a * 2 * nn + i[k_], b * 2 * nn + i[k_]; F += [np.stack([u, u + nn, v + nn], 1), np.stack([u, v + nn, v], 1)]
    F = np.concatenate(F); Y = np.concatenate(X); fn = np.cross(Y[F[:, 1]] - Y[F[:, 0]], Y[F[:, 2]] - Y[F[:, 0]]); g_ = (fn * np.concatenate(NN)[F[:, 0]]).sum(1) < 0; F[g_] = F[g_][:, ::-1]
    vv, F = np.unique(F, return_inverse=True); return {**{k_: np.concatenate(z)[vv] for k_, z in dict(P=X, N=NN, uv=U, C=C, W=WW).items()}, 'F': F.reshape(-1, 3)}

def libera_orecchie(m, sk, pe, P, T, W, tipo, passi=12):
    """Toglie i ciuffi che in una qualunque posa di una qualunque animazione passano da parte a parte un orecchio (PELO['libera_orecchie']) o si staccano dalla pelle (PELO['attaccati'] = (stiramento massimo, metri di distacco massimo))."""
    import movimento as M; ie = [sk.ix['orecchio_s'], sk.ix['orecchio_d']]; te = T[(tipo == 0) & (W[T][:, :, ie].sum(2).min(1) > .6)] if m.PELO.get('libera_orecchie') else T[:0]; F = pe['F']; X0 = pe['P']; u = np.unique(T[tipo != 2]); sk.suole(P[u], W[u])
    gr = np.arange(len(X0));   # ogni ciuffo e' un'isola di vertici
    for _ in range(4): g = np.minimum.reduce([gr[F[:, i]] for i in range(3)]); [np.minimum.at(gr, F[:, i], g) for i in range(3)]
    lati = lambda q: np.unique(np.sort(np.concatenate([q[:, [i, (i + 1) % 3]] for i in range(3)]), 1), axis=0); Et = lati(F); L0 = np.linalg.norm(X0[Et[:, 0]] - X0[Et[:, 1]], axis=1); att = m.PELO.get('attaccati'); male = np.zeros(len(X0), bool)
    if len(te): c = P[te].reshape(-1, 3); E = lati(F[((X0[F] > c.min(0) - .12) & (X0[F] < c.max(0) + .12)).all(2).any(1)]); buca = np.zeros(len(E), bool)
    if att: import mathutils; b_ = np.unique(T[tipo == 0]); kd = mathutils.kdtree.KDTree(len(b_)); [kd.insert(P[x], i) for i, x in enumerate(b_)]; kd.balance(); vic = np.array([[b_[y[1]] for y in kd.find_n(x, 6)] for x in X0]); sotto0 = np.linalg.norm(X0[:, None] - P[vic], axis=2).min(1)
    if att and len(att) > 2:   # terzo e quarto numero: di quanto puo' drizzarsi (seno) e quanto puo' piegarsi a meta' (coseno minimo)
        f_ = (pe['uv'][:, 1] - .01) / .98; usati = np.unique(F); isole, gi = np.unique(gr[usati], return_inverse=True); media = lambda X, k: np.stack([np.bincount(gi[k], X[usati[k], i], len(isole)) for i in range(3)], 1) / np.maximum(np.bincount(gi[k], minlength=len(isole)), 1)[:, None]
        kr, km, kp = f_[usati] < .2, (f_[usati] > .2) & (f_[usati] < .8), f_[usati] > .8; ha_m = np.bincount(gi[km], minlength=len(isole)) > 0; rad = np.zeros(len(isole), int); rad[gi[kr]] = vic[usati[kr], 0]; Tc = T[tipo == 0]
        def assetto(X, Y): r, c_, p_ = media(X, kr), media(X, km), media(X, kp); N = normali(Y, Tc)[rad]; piega = (unita(c_ - r) * unita(p_ - c_)).sum(1); return (unita(p_ - r) * N).sum(1), np.where(ha_m, piega, 1.)
        su0 = assetto(X0, P)[0]; r0_, p0_ = media(X0, kr), media(X0, kp); male[isole[(np.abs(p0_[:, 0] - r0_[:, 0]) > np.maximum(.034, .62 * np.linalg.norm(p0_ - r0_, axis=1))) & (np.abs(r0_[:, 0]) < .045) & (normali(P, Tc)[rad][:, 1] < 0)]] = True   # sotto il corpo un ciuffo messo di traverso si vede da ogni lato come un pezzo staccato
    for d, f, cic in M.animazioni(m).values():
        for x in np.linspace(0, d, max(6, int(d * passi))):
            sk.posa(dict(f(0. if cic and x == d else x))); Y = sk.pelle(P, W); X = sk.pelle(X0, pe['W'])
            if att: lu = np.linalg.norm(X[Et[:, 0]] - X[Et[:, 1]], axis=1); st = Et[(lu > L0 * att[0]) & (lu > L0 + .006)]; male[st.ravel()] = True; male |= np.linalg.norm(X[:, None] - Y[vic], axis=2).min(1) > sotto0 + att[1]
            if att and len(att) > 2: su, pi_ = assetto(X, Y); storti = isole[((su > su0 + att[2]) & (su > .55)) | (su > .88) | (pi_ < att[3])]; male[storti] = True
            if not len(te): continue
            A, B = X[E[:, 0]], X[E[:, 1]]
            for lato in (1, -1):
                t = Y[te[P[te][:, :, 0].mean(1) * lato > 0]]
                if not len(t): continue
                z = np.where((np.minimum(A, B) < t.max((0, 1))).all(1) & (np.maximum(A, B) > t.min((0, 1))).all(1))[0]
                if not len(z): continue
                D = B[z] - A[z]; e1, e2 = t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]; h = np.cross(D[:, None], e2[None]); a = (e1[None] * h).sum(2); a = np.where(np.abs(a) < 1e-14, 1e-14, a); s = A[z][:, None] - t[:, 0][None]; q = np.cross(s, e1[None]); u_, v_, w_ = (s * h).sum(2) / a, (D[:, None] * q).sum(2) / a, (e2[None] * q).sum(2) / a
                buca[z] |= ((u_ >= 0) & (v_ >= 0) & (u_ + v_ <= 1) & (w_ >= 0) & (w_ <= 1)).any(1)
    b1 = np.unique(gr[E[buca, 0]]) if len(te) else np.zeros(0, int); b2 = np.unique(gr[male]); via = np.isin(gr[F[:, 0]], np.concatenate([b1, b2])); print(f'  ciuffi tolti: {len(b1)} bucavano le orecchie, {len(b2)} si staccavano dalla pelle'); vv, F = np.unique(F[~via], return_inverse=True)
    return {**{k: v[vv] for k, v in pe.items() if k != 'F'}, 'F': F.reshape(-1, 3)}

# ---------------------------------------------------------------- scrittura del .glb
def scrivi_glb(percorso, nome, sk, parti, texture, anim, extra):
    """parti: [(nome materiale, dict P N uv W F [C], materiale)]. Le ossa a riposo non hanno rotazione."""
    import json, struct, io; from PIL import Image
    buf = bytearray(); viste, acc = [], []
    def vista(b, tgt=None):
        while len(buf) % 4: buf.append(0)
        v = dict(buffer=0, byteOffset=len(buf), byteLength=len(b)); buf.extend(b); viste.append({**v, **({'target': tgt} if tgt else {})}); return len(viste) - 1
    def A(a, tipo, ct, tgt=None, mm=False, norm=False):
        v = vista(a.tobytes(), tgt); r = dict(bufferView=v, componentType=ct, count=len(a), type=tipo)
        if mm: r['min'], r['max'] = np.atleast_1d(a.min(0)).tolist(), np.atleast_1d(a.max(0)).tolist()
        if norm: r['normalized'] = True
        acc.append(r); return len(acc) - 1
    f32 = lambda a: np.ascontiguousarray(a, np.float32); prim = []; mats = []
    for i, (_, g, mat) in enumerate(parti):
        J = np.argsort(-g['W'], 1)[:, :4]; w = np.take_along_axis(g['W'], J, 1); w = w / w.sum(1, keepdims=True); J = np.where(w > 0, J, 0)
        at = dict(POSITION=A(f32(g['P']), 'VEC3', 5126, 34962, True), NORMAL=A(f32(g['N']), 'VEC3', 5126, 34962), TEXCOORD_0=A(f32(g['uv']), 'VEC2', 5126, 34962), JOINTS_0=A(np.ascontiguousarray(J, np.uint8), 'VEC4', 5121, 34962), WEIGHTS_0=A(f32(w), 'VEC4', 5126, 34962))
        if 'C' in g: at['COLOR_0'] = A(f32(g['C']), 'VEC3', 5126, 34962)
        prim.append(dict(attributes=at, indices=A(np.ascontiguousarray(g['F'].ravel(), np.uint32), 'SCALAR', 5125, 34963), material=i)); mats.append(mat)
    ims, txs = [], []
    for n, im in texture: b = io.BytesIO(); Image.fromarray(im).save(b, 'PNG'); ims.append(dict(name=n, mimeType='image/png', bufferView=vista(b.getvalue()))); txs.append(dict(source=len(ims) - 1, sampler=0))
    no = len(sk.ossa); nodi = [dict(name=n, translation=(x - (sk.p[p] if p else 0)).tolist()) for n, p, x in sk.ossa]
    for i, (n, p, _) in enumerate(sk.ossa):
        if p: nodi[sk.ix[p]].setdefault('children', []).append(i)
    inv = np.tile(np.eye(4), (no, 1, 1))
    for i, o in enumerate(sk.ossa): inv[i, 3, :3] = -o[2]
    nodi += [dict(name=nome + '_corpo', mesh=0, skin=0), dict(name=nome, children=[0, no], extras=extra)]; an = []
    for n, (t, p, q, z) in (anim or {}).items():
        ti = A(f32(t), 'SCALAR', 5126, None, True); s = [dict(input=ti, output=A(f32(p), 'VEC3', 5126), interpolation='LINEAR')]; ch = [dict(sampler=0, target=dict(node=0, path='translation'))]
        for i in range(no): s.append(dict(input=ti, output=A(f32(q[:, i]), 'VEC4', 5126), interpolation='LINEAR')); ch.append(dict(sampler=i + 1, target=dict(node=i, path='rotation')))
        for i in range(no):   # scapole, labbra, naso e sopracciglia non solo girano: scorrono
            if np.ptp(z[:, i], axis=0).max() > .0004: s.append(dict(input=ti, output=A(f32(z[:, i] + nodi[i]['translation']), 'VEC3', 5126), interpolation='LINEAR')); ch.append(dict(sampler=len(s) - 1, target=dict(node=i, path='translation')))
        an.append(dict(name=n, samplers=s, channels=ch))
    j = dict(asset=dict(version='2.0', generator='Vaelora art/sorgenti/mostri'), scene=0, scenes=[dict(nodes=[no + 1])], nodes=nodi, meshes=[dict(name=nome, primitives=prim)], materials=mats, skins=[dict(joints=list(range(no)), skeleton=0, inverseBindMatrices=A(f32(inv.reshape(no, 16)), 'MAT4', 5126))],
             samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], textures=txs, images=ims, accessors=acc, bufferViews=viste, buffers=[dict(byteLength=len(buf))])
    if an: j['animations'] = an
    while len(buf) % 4: buf.append(0)
    j['buffers'][0]['byteLength'] = len(buf); js = json.dumps(j).encode(); js += b' ' * (-len(js) % 4)
    open(percorso, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(buf)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(buf), b'BIN\0') + buf)

QUI = os.path.dirname(os.path.abspath(__file__)); RADICE = os.path.abspath(QUI + '/../../..'); USCITA = RADICE + '/apps/client/public/modelli/mostri'
LIVELLI = [('', 9400, 5650, 1024, 5), ('_l1', 2700, 560, 512, 5), ('_l2', 1240, 0, 512, 3)]   # suffisso, triangoli del corpo, ciuffi, texture, giri di pesi

def anima(m, sk, P, T, W, tipo):
    import movimento as M; u = np.unique(T[tipo != 2]); sk.suole(P[u], W[u]); return M.cuoci(m, sk, corpo=(P[u], W[u]))

def crea(m, livelli=None, comprimi=True, grezzi=None):
    if '--prova' in sys.argv: livelli, comprimi = LIVELLI[:1], False   # giro veloce: solo il livello vicino, non compresso
    import movimento as M, subprocess, tempfile
    t0 = time.time(); HD = telaio_testa(m); F, cam = scolpisci(m); P0, Q0 = cam.rete; sk = M.Scheletro(m, HD[0], HD[1]); grezzi = grezzi or tempfile.mkdtemp(); print(m.NOME, 'rete fitta', len(Q0) * 2, f'{time.time()-t0:.0f}s')
    T0 = np.concatenate([Q0[:, :3], Q0[:, [0, 2, 3]]]); bh = np.array(HD[0]((0, 0, .06))); pc = pezzi_comuni(m, *HD, cam); cif = tavola_ciuffi(512, **{x: y for x, y in getattr(m, 'PELO', {}).items() if x == 'sfumo'})
    for suf, nc, nf, lato, giri in (livelli or LIVELLI):
        zam = [np.array([x * s_, .03, z + .02]) for x, _, z in (m.G['ditaA'], m.G['ditaP']) for s_ in (1, -1)]; P, T = semplifica(P0, T0, nc, [(bh, getattr(m, 'LENTE', 1.9), .75 * m.TESTA['scala'] / 1.12)] + [(z, 1.55, .10) for z in zam if nc > 2000] + [(np.array([x * s_, y, z]), 2.3, .12) for x, y, z in (m.G['mano'], m.G['piede']) for s_ in (1, -1) if nc > 2000]); W = pesa(F, sk, P, T, giri=2); sottili = W[:, [sk.ix[z + l] for z in ('orecchio', 'ditaA', 'ditaP') for l in ('_s', '_d')]].sum(1) > .5; P = raddrizza(P, T, cam, fermi=sottili if nc < 2000 else None)
        W = pesa(F, sk, P, T, giri=giri); P = assottiglia_orecchie(m, P, T, W, sk) if 'orecchio_fine' in m.TESTA else P; tipo = np.zeros(len(T), int); parte = tipo.copy(); cen = np.zeros((len(T), 6)); sf = np.ones(len(P)); PP, TT, WW, SC = [P], [T], [W], [P.copy()]; o = nb = len(P)
        d = np.linalg.norm(P - bh, axis=1); k = 1 + 1.15 * gradino(.34, .14, d); SC[0] = bh + (P - bh) * k[:, None]
        for z in zam: d = np.linalg.norm(P - z, axis=1); SC[0] = np.where((d < .13)[:, None], z + (P - z) * (1 + .7 * gradino(.12, .06, d))[:, None], SC[0])
        for q, f, osso, tp in pc:
            if nc < 2000 and tp > 1: continue
            if nc < 4000 and (tp in (4, 6, 7) or tp == 2 and np.ptp(q, 0).max() < .021): continue   # da lontano: solo zanne e ferini
            w = np.zeros((len(q), W.shape[1])); w[np.arange(len(q)), [sk.ix[x] for x in osso] if isinstance(osso, list) else sk.ix[osso]] = 1; c = q.mean(0); PP.append(q); TT.append(f + o); WW.append(w); SC.append(c + (q - c) * {1: 5.0, 2: 2.0, 3: 1.3, 4: 1.6, 5: 1.8, 6: 1.2, 7: 1.8}[tp] + V(0, 5 + len(SC), 0)); o += len(q); tipo = np.concatenate([tipo, np.full(len(f), tp)]); parte = np.concatenate([parte, np.full(len(f), tp * 1000 + len(SC))])
            info = np.zeros(6); info[:3] = c if tp not in (1, 5) else np.array(HD[0](m.TESTA['occhio'])) * V(np.sign(c[0]), 1, 1); s = HD[1](np.array([unita(np.array(m.TESTA['sguardo'], float))]))[0]; info[3:] = s * V(np.sign(c[0]), 1, 1); cen = np.concatenate([cen, np.tile(info, (len(f), 1))])
        P, T, W, S = map(np.concatenate, (PP, TT, WW, SC)); uv = svolgi(S, T, zone_uv(m, P, T, W, sk, HD, parte), .004 if lato > 600 else .008); ca, no_, orm = cuoci_texture(m, F, cam, sk, HD, P, T, uv, W, tipo, cen, lato)
        if nc < 4000 and hasattr(m, 'CHIARO_LONTANO'): ca = np.clip(ca * m.CHIARO_LONTANO + .5, 0, 255).astype(np.uint8)   # da lontano mancano le punte chiare del pelo: si compensa, cosi' il cambio di livello non si vede
        N = normali(P, T); pg = np.unique(T[tipo == 7]).reshape(-1, len(PIEGA)); N[pg] = unita(N[pg] + (cam.normale(P[pg.ravel()], .006).reshape(*pg.shape, 3) - N[pg]) * (.35 + .65 * np.abs(np.array(PIEGA))[None, :, None]))   # ai bordi la piega ha la luce della pelle: nessun taglio netto
        ch = np.concatenate([T.reshape(-1, 1), np.round(uv.reshape(-1, 2) * 1e5)], 1); _, i, inv = np.unique(ch, axis=0, return_index=True, return_inverse=True); vi = T.reshape(-1)[i]
        Wf = W.copy(); Wf[:nb] = pesi_fianco(P[:nb], T[tipo == 0], W[:nb], sk, *([m.FIANCO_MORBIDO] if hasattr(m, 'FIANCO_MORBIDO') else [])); Wf = pesi_muso(m, P, Wf, sk, HD, np.arange(len(P)) < nb); Wf = pesi_nuca(P, Wf, sk, m.TESTA['nuca_ferma']) if 'nuca_ferma' in m.TESTA else Wf; Wf = pesi_guancia(m, P, Wf, sk, HD, np.arange(len(P)) < nb) if m.TESTA.get('guancia_tesa') else Wf; Wf = pieghe_sulla_pelle(P, T[tipo == 0], Wf, np.unique(T[tipo == 7]), sk, m.TESTA['piega_segue']) if 'piega_segue' in m.TESTA and (tipo == 7).any() else Wf; geo = dict(P=P[vi], N=N[vi], uv=uv.reshape(-1, 2)[i], W=Wf[vi], F=inv.reshape(-1, 3)); mat = lambda nome: dict(name=nome, normalTexture=dict(index=1), occlusionTexture=dict(index=2), pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicRoughnessTexture=dict(index=2), metallicFactor=0))
        def solo(k): vv, ff = np.unique(geo['F'][k], return_inverse=True); return {**{c: v[vv] for c, v in geo.items() if c != 'F'}, 'F': ff.reshape(-1, 3)}
        parti = [('corpo', solo((tipo == 0) | (tipo == 7)), mat('corpo')), ('occhi', solo((tipo > 0) & (tipo != 7)), mat('occhi'))] if nc > 2000 else [('corpo', geo, mat('corpo'))]   # occhi, denti e unghie a parte: la tinta della variante non li tocca (GR3)
        if os.environ.get('GUARDA') and suf == '': rete_ = dict(P=P, T=T, W=Wf, W0=W, tipo=tipo)
        if os.environ.get('GUARDA'): from PIL import Image; Image.fromarray(ca).save(os.environ['GUARDA'] + f'/tex{suf}.png'); Image.fromarray(no_).save(os.environ['GUARDA'] + f'/nor{suf}.png')
        tx = [('corpo_colore', ca), ('corpo_normal', no_), ('corpo_orm', orm)]
        if nf:
            pe = ciuffi(m, P, T, W, tipo, sk, HD, cam, nf, Wf=Wf); pe = libera_orecchie(m, sk, pe, P, T, Wf, tipo) if m.PELO.get('libera_orecchie') or m.PELO.get('attaccati') else pe; tx.append(('pelo_colore', cif)); parti.append(('pelo', pe, dict(name='pelo', alphaMode='MASK', alphaCutoff=.30, pbrMetallicRoughness=dict(baseColorTexture=dict(index=3), metallicFactor=0, roughnessFactor=.82))))
        an = anima(m, sk, P, T, Wf, tipo) if suf == '' else None; A = getattr(m, 'ANDATURE', {}); ntri = [len(x[1]['F']) for x in parti]
        extra = dict(**({'appoggi': sk.appoggi} if an else {}), livello=suf[2:] or '0', triangoli=sum(ntri), velocitaPasso=A.get('passo', 1.25), velocitaCorsa=A.get('corsa', 6.2), colpo=getattr(m, 'COLPI', dict(attacca1=.48, attacca2=.78)))
        SF = getattr(m, 'SCALA_FINALE', 1.)
        if SF != 1: # modellato alla misura del lupo, scritto a misura vera
            for x in parti: x[1]['P'] = x[1]['P'] * SF
            sks = type('S', (), dict(ossa=[(a, b_, c_ * SF) for a, b_, c_ in sk.ossa], ix=sk.ix, p={a: c_ * SF for a, c_ in sk.p.items()})); an = {k_: (t_, p_ * SF, q_, z_ * SF) for k_, (t_, p_, q_, z_) in an.items()} if an else an; extra['velocitaPasso'] *= SF; extra['velocitaCorsa'] *= SF
        else: sks = sk
        if os.environ.get('GUARDA') and suf == '': import pickle; pickle.dump(dict(rete_, parti=parti, tx=tx, extra=extra), open(os.environ['GUARDA'] + '/tutto.pkl', 'wb'))
        gz = f'{grezzi}/{m.NOME}{suf}.glb'; scrivi_glb(gz, m.NOME, sks, parti, tx, an, extra); print(f'  livello{suf or " vicino"}: triangoli {ntri} = {sum(ntri)}, grezzo {os.path.getsize(gz)/1e6:.2f} MB, {time.time()-t0:.0f}s')
        if comprimi: subprocess.run(['node', QUI + '/comprimi.mjs', gz, f'{USCITA}/{m.NOME}{suf}.glb'], check=True, cwd=RADICE, stdout=subprocess.DEVNULL); print(f'    compresso {os.path.getsize(f"{USCITA}/{m.NOME}{suf}.glb")/1e6:.2f} MB')
        else: import shutil; shutil.copy(gz, f'{USCITA}/{m.NOME}{suf}.glb')
