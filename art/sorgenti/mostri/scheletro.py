"""Scheletro (Ossuto Errante, Arciere d'Osso, Guardiano d'Osso). Ricrea tutto da zero: python3 art/sorgenti/mostri/scheletro.py
Ogni osso e' un volume studiato (teste, creste, curvature) trasformato in una rete unica, alleggerito e ricotto in texture.
Opzioni: --prova (solo il livello vicino, non compresso), --livelli=0,1,2. Assi: +Z davanti, +Y alto, +X sinistra dello scheletro."""
import sys, os, time, json, struct, io, subprocess, tempfile, shutil; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from forma import *
import quadrupedi as Q
from movimento import quat, minima

SEME = 11; RUM, RUM2 = Rumore(SEME), Rumore(SEME + 12)
SP = V(-1, 1, 1)
# ---------------------------------------------------------------- giunture (lato sinistro)
G = dict(bacino=(0, .965, -.01), lombi=(0, 1.055, -.030), torace=(0, 1.17, -.045), collo=(0, 1.475, -.030), testa=(0, 1.590, .000), mandibola=(0, 1.655, .012),
         clavicola=(.022, 1.445, .045), omero=(.178, 1.425, -.020), avambraccio=(.262, 1.145, -.030), mano=(.322, .905, .000), dita=(.343, .812, .010), falangi=(.349, .772, .016),
         femore=(.092, .925, .000), tibia=(.104, .505, .016), piede=(.112, .088, -.012), punta=(.120, .028, .095),
         stoffaA1=(0, .985, .100), stoffaA2=(0, .78, .125), stoffaP1=(0, .985, -.105), stoffaP2=(0, .78, -.125), faldaA=(.10, 1.000, .095), faldaP=(.10, 1.000, -.095), mantello1=(0, 1.40, -.135), mantello2=(0, 1.19, -.165))
CATENA = [('bacino', None), ('lombi', 'bacino'), ('torace', 'lombi'), ('collo', 'torace'), ('testa', 'collo'), ('mandibola', 'testa'), ('mantello1', 'torace'), ('mantello2', 'mantello1'),
          ('stoffaA1', 'bacino'), ('stoffaA2', 'stoffaA1'), ('stoffaP1', 'bacino'), ('stoffaP2', 'stoffaP1'), ('faldaA', 'bacino'), ('faldaP', 'bacino'),
          ('clavicola', 'torace'), ('omero', 'clavicola'), ('avambraccio', 'omero'), ('mano', 'avambraccio'), ('dita', 'mano'), ('falangi', 'dita'),
          ('femore', 'bacino'), ('tibia', 'femore'), ('piede', 'tibia'), ('punta', 'piede')]
PARI = {'faldaA', 'faldaP', 'clavicola', 'omero', 'avambraccio', 'mano', 'dita', 'falangi', 'femore', 'tibia', 'piede', 'punta'}
OSSA = [(n + s, None if p is None else p + (s if p in PARI else ''), np.array(G[n], float) * (SP if s == '_d' else 1)) for n, p in CATENA for s in (('_s', '_d') if n in PARI else ('',))]
IX = {o[0]: i for i, o in enumerate(OSSA)}; RIP = {o[0]: o[2] for o in OSSA}; PADRE = {o[0]: o[1] for o in OSSA}
g_ = lambda k: np.array(G[k], float)
def tra(a, b, t, dx=0, dy=0, dz=0): p = g_(a) + (g_(b) - g_(a)) * t; return (p[0] + dx, p[1] + dy, p[2] + dz)

_im = unita(g_('dita') - g_('mano')); PALMO = g_('mano') + _im * .098 + V(-.021, 0, .004); ACC = dict(acc_spada=PALMO, acc_arco=PALMO, acc_scudo=np.array(tra('avambraccio', 'mano', .62, .052)))

# ---------------------------------------------------------------- pezzi scolpiti
class CampoPieno(Campo):
    """Come Campo ma senza specchio: serve ai pezzi rotti da un lato solo."""
    def __init__(s, D, xs, ys, zs, dx): super().__init__(D, xs + dx, ys, zs); s.dx = dx
    def __call__(s, p): return super().__call__(p + V(s.dx, 0, 0))
class Pezzo:
    """Un osso (o un pezzo rigido): volume, griglia fitta, rete, triangoli voluti per livello. rotto = Forma aggiunta senza specchio."""
    def __init__(s, nome, osso, F, passo, tri, tipo='osso', doppio=False, denso=1., rotto=None, taglio=(1, .15, .3), grasso=0.): s.taglio, s.grasso = taglio, grasso; s.nome, s.osso, s.F, s.passo, s.tri, s.tipo, s.doppio, s.denso, s.rotto = nome, osso, F, passo, tri, tipo, doppio, denso, rotto
    def scolpisci(s):
        s.campo = getattr(s, 'campo', None); b = [s.campo[:2]] if s.campo else [Forma._scatola(z[0], z[2], 0) for z in s.F.pezzi if z[4] > 0]; lo, hi = np.min([x[0] for x in b], 0), np.max([x[1] for x in b], 0); h = s.passo; m = 3 * h
        xs = np.arange(max(lo[0] - m, .004) if s.doppio else 0, hi[0] + m, h).astype(np.float32); ys, zs = [np.arange(lo[j] - m, hi[j] + m, h).astype(np.float32) for j in (1, 2)]
        if s.campo: xs = np.arange(lo[0] - m, hi[0] + m, h).astype(np.float32); D = s.campo[2](np.stack(np.meshgrid(xs, ys, zs, indexing='ij'), -1).astype(float)).astype(np.float32)
        else: D = s.F.griglia(xs, ys, zs, .03)
        if s.rotto and not s.campo:
            D = np.concatenate([D[:0:-1], D], 0); xs = np.concatenate([-xs[:0:-1], xs])
            for tipo, _, dati, k, op in s.rotto.pezzi: D = unisci(D, s.rotto._dist(np.stack(np.meshgrid(xs, ys, zs, indexing='ij'), -1), tipo, dati), k, op).astype(np.float32)
        if s.tipo in ('osso', 'cranio'):   # pori, solchi e scheggiature nel volume stesso
            v = np.abs(D) < .008; i = np.argwhere(v); P = np.stack([xs[i[:, 0]], ys[i[:, 1]], zs[i[:, 2]]], 1); D[v] += (RUM.nuvole(P * 55, 3) - .5) * .0026 + np.maximum(RUM2(P * 30) - .74, 0) * .008
        D = D - np.float32(s.grasso); dx = .05 - float(xs[0]) if s.rotto else 0.; s.cam = CampoPieno(D, xs, ys, zs, dx) if s.rotto else Campo(D, xs, ys, zs); P, q = rete(D, xs + dx, ys, zs)
        if s.nome in ('gabbia', 'elmo'):   # per il livello lontano: volume un po' gonfio, senza buchi
            i = slice(None, None, 4 if s.nome == 'gabbia' else 3); Pr, qr = rete(D[i, i, i] - (.012 if s.nome == 'gabbia' else .009), (xs + dx)[i], ys[i], zs[i])
            if s.doppio or s.rotto: qr = qr[(Pr[qr][:, :, 0] > 0).all(1)]; u, inv = np.unique(qr, return_inverse=True); Pr, qr = Pr[u] - V(dx, 0, 0), inv.reshape(-1, 4)
            s.rado = (Pr, np.concatenate([qr[:, :3], qr[:, [0, 2, 3]]]))
        if s.doppio or s.rotto: q = q[(P[q][:, :, 0] > 0).all(1)]; u, inv = np.unique(q, return_inverse=True); P, q = P[u] - V(dx, 0, 0), inv.reshape(-1, 4)
        s.P0, s.T0 = P, np.concatenate([q[:, :3], q[:, [0, 2, 3]]]); return s
    def vicino(s, x):
        """Distanza dal pezzo, 9 fuori dalla sua scatola: per l'occlusione tra pezzi."""
        X = x + V(s.cam.dx, 0, 0) if s.rotto else np.abs(x) * V(1, 0, 0) + x * V(0, 1, 1); lo, hi = [np.array([a[i] for a in s.cam.assi]) for i in (0, -1)]; v = ((X > lo) & (X < hi)).all(1); d = np.full(len(x), 9.); d[v] = s.cam(x[v]) if v.any() else 9.; return d

def cranio():
    F = Forma(); c = V(0, 1.695, .010); H = lambda x, y, z: tuple(c + V(x, y, z)); o = 'testa'
    F.uovo(o, H(0, .030, -.018), (.0715, .066, .092), .02); F.uovo(o, H(0, .042, .030), (.056, .046, .050), .03)              # calotta e fronte
    F.uovo(o, H(0, -.004, -.075), (.048, .036, .036), .03); F.fuso(o, H(0, -.012, -.04), H(0, -.020, .02), (.034, .020), (.030, .018), .03)   # nuca e base
    F.uovo(o, H(.087, .010, .006), (.021, .036, .034), .02, -1)                                                                # tempie incavate
    F.tubo([(o, H(.006, .008, .083), (.010, .009)), (o, H(.030, .018, .080), (.0095, .0085)), (o, H(.054, .010, .060), (.009, .009)), (o, H(.058, -.008, .052), (.006, .008))], .012)   # arcata
    F.fuso(o, H(0, -.020, .062), H(0, -.052, .066), (.030, .026), (.028, .022), .018)
    F.tubo([(o, H(0, -.052, .078), (.008, .010)), (o, H(.014, -.052, .074), (.008, .010)), (o, H(.026, -.052, .058), (.008, .010)), (o, H(.029, -.050, .034), (.008, .010))], .008); F.uovo(o, H(0, -.050, .045), (.026, .007, .032), .010)   # mascella, arcata dei denti e palato
    F.tubo([(o, H(.026, -.030, .068), (.012, .012)), (o, H(.046, -.026, .058), (.011, .010)), (o, H(.062, -.024, .034), (.0045, .0075)), (o, H(.070, -.020, .008), (.0038, .0062)), (o, H(.066, -.014, -.016), (.0055, .0075))], .012)  # zigomo ad arco
    F.fuso(o, H(.052, .004, .046), H(.050, -.004, .018), (.009, .018), (.012, .018), .010)   # parete dell'orbita
    F.fuso(o, H(0, .002, .086), H(0, -.016, .093), (.0085, .007), (.0055, .004), .010)                                          # osso del naso
    F.uovo(o, H(.032, -.005, .078), (.0205, .0170, .030), .008, -1, [unita(V(1, -.22, -.18)), unita(V(.22, 1, 0)), unita(V(.18, 0, 1))])   # orbite profonde
    F.uovo(o, H(.027, -.006, .054), (.013, .012, .020), .008, -1)
    F.fuso(o, H(.0042, -.017, .094), H(.0085, -.034, .088), (.0045, .016), (.0070, .018), .003, -1)                             # cavita' del naso, a goccia
    F.uovo(o, H(.044, -.050, .058), (.012, .012, .018), .012, -1)                                                              # sotto lo zigomo
    F.fuso(o, H(.058, -.022, -.020), H(.056, -.044, -.014), (.009, .010), (.005, .006), .01)                                    # mastoide
    for i, (x, z, w) in enumerate(((.0052, .0865, .0050), (.0150, .0830, .0045), (.0232, .0755, .0048), (.0290, .0650, .0050), (.0315, .0530, .0056), (.0318, .0405, .0058))):   # denti di sopra
        F.fuso(o, H(x, -.056, z - .001), H(x * .99, -.0715 + .0012 * (i % 3), z), (w * .78, w * .9), (w * .97, w * .72), .0022)
    B = Forma(); B.uovo(o, H(-.0232, -.068, .076), (.0050, .0135, .008), .002, -1); B.uovo(o, H(.0052, -.074, .088), (.0050, .0060, .007), .002, -1)   # denti mancanti
    B.fuso(o, H(.052, .062, .052), H(.030, .034, .092), (.010, .0035), (.006, .0025), .003, -1); B.uovo(o, H(.060, .050, .040), (.018, .014, .016), .004, -1)   # colpo d'ascia sulla fronte
    return Pezzo('cranio', o, F, .0018, (1280, 540, 250), 'cranio', denso=1.5, rotto=B, taglio='sei')

def mandibola():
    F = Forma(); c = V(0, 1.695, .010); H = lambda x, y, z: tuple(c + V(x, y - .004, z)); o = 'mandibola'
    F.tubo([(o, H(.060, -.026, .004), (.0055, .0070)), (o, H(.059, -.055, .000), (.0055, .0135)), (o, H(.054, -.086, .008), (.0065, .0130)), (o, H(.041, -.098, .040), (.0070, .0120)), (o, H(.022, -.104, .068), (.0075, .0120)), (o, H(0, -.106, .078), (.0080, .0130))], .012)
    F.fuso(o, H(.055, -.070, .016), H(.052, -.040, .026), (.0045, .011), (.003, .005), .010); F.uovo(o, H(0, -.112, .082), (.014, .009, .008), .012)
    for i, (x, z, w) in enumerate(((.0045, .0815, .0042), (.0130, .0790, .0043), (.0212, .0715, .0047), (.0275, .0610, .0050), (.0315, .0490, .0055), (.0345, .0365, .0057))):
        F.fuso(o, H(x, -.094, z - .003), H(x, -.0775 - .0012 * (i % 2), z), (w * .76, w * .9), (w * .95, w * .70), .0022)
    return Pezzo('mandibola', o, F, .0018, (460, 200, 90), 'osso', denso=1.4, taglio=(0, .5, 1))

COLONNA = [(.985, -.040), (1.02, -.030), (1.06, -.024), (1.10, -.026), (1.14, -.036), (1.18, -.050), (1.24, -.068), (1.30, -.075), (1.36, -.070), (1.42, -.054), (1.47, -.036), (1.52, -.024), (1.57, -.018), (1.65, -.012)]
zcol = lambda y: float(np.interp(y, [a for a, _ in COLONNA], [b for _, b in COLONNA]))
def vertebre(nome, osso, ys, r, spina, tri):
    F = Forma()
    for i, y in enumerate(ys):
        z = zcol(y); t = i / max(len(ys) - 1, 1); a, h = r[0] + (r[1] - r[0]) * t, r[2] + (r[3] - r[2]) * t; sp = spina[0] + (spina[1] - spina[0]) * t
        F.fuso(osso, (0, y - h * .55, z), (0, y + h * .55, z), (a, a * .82), (a, a * .82), .003); F.uovo(osso, (0, y, z), (a * .80, h * .8, a * .66), .012)
        F.uovo(osso, (a * 1.02, y, z + a * .2), (a * .20, h * .55, a * .6), .006, -1)
        F.fuso(osso, (0, y + .002, z - a * .7), (0, y - sp * .45, z - a * .7 - sp), (.0055, .010), (.0050, .0075), .008); F.fuso(osso, (a * .5, y + .003, z - a * .55), (a * .75 + sp * .72, y + .006, z - a * .9), (.0065, .0065), (.0050, .0058), .008)
    return Pezzo(nome, osso, F, .0024, tri, 'osso', denso=.9, taglio='sei')

def gabbia():
    """Dieci paia di costole curve vere, cartilagini e sterno."""
    F = Forma(); o = 'torace'; CO = [(1.440, .062, .100, .025), (1.415, .092, .125, .045), (1.385, .114, .142, .062), (1.352, .128, .155, .076), (1.318, .136, .163, .086), (1.284, .140, .166, .092), (1.250, .140, .164, .096), (1.216, .134, .155, .094), (1.184, .121, .136, .070), (1.155, .102, .105, .045)]
    for i, (y, w, d, giu) in enumerate(CO):
        z0 = zcol(y) - .004; fine = np.radians([158, 160, 160, 158, 155, 150, 146, 138, 112, 88][i]); P = []; n = 8 if i < 8 else 6
        for j in range(n):
            a = np.radians(-14) + (fine - np.radians(-14)) * j / (n - 1); x = .012 + w * (max(np.sin(a), 0) ** .82 if a > 0 else 0) + (.012 if j == 0 else 0); z = z0 - .022 + d * .52 - d * .60 * np.cos(a) + .010 * (a < 0)
            yy = y + .012 * np.sin(np.clip(a, 0, 1)) - giu * gradino(.35, 2.6, a); s = 1. if 0 < j < n - 1 else .85; P.append((o, (max(x, .010), yy, z), (.0080 * s, .0043 * s)))
        F.tubo(P, .0035, 4, (0, 1, 0)); e = np.array(P[-1][1])
        if i < 8: sy = np.interp(i, [0, 7], [1.412, 1.262]); F.tubo([(o, tuple(e), (.0062, .0042)), (o, tuple(e * .5 + V(.010, sy - .006 * i * .5, .100 + i * .0015) * .5 + V(.006, -.004 * (i > 3), .004)), (.0056, .0040)), (o, (.010, sy, .085 + (1.412 - sy) * .20), (.0056, .0040))], .004, 4, (0, 1, 0))
    F.tubo([(o, (0, 1.438, .070), (.026, .0075)), (o, (0, 1.405, .083), (.018, .0070)), (o, (0, 1.33, .100), (.0165, .0062)), (o, (0, 1.262, .114), (.014, .0055)), (o, (0, 1.232, .116), (.005, .004))], .006, 5, (1, 0, 0))
    B = Forma()   # tre costole spezzate a destra, una a sinistra
    for c, q in (((-.118, 1.262, .078), (.030, .030, .040)), ((-.075, 1.235, .120), (.045, .030, .032)), ((-.115, 1.345, .062), (.020, .014, .030)), ((.090, 1.150, .035), (.05, .022, .05))): B.uovo(o, c, q, .003, -1)
    return Pezzo('gabbia', o, F, .0023, (1500, 700, 260), 'osso', denso=1., rotto=B, taglio=(0, 1, .25), grasso=.0014)

def bacino():
    F = Forma(); o = 'bacino'
    F.tubo([(o, (0, .985, -.052), (.034, .022)), (o, (0, .945, -.066), (.030, .017)), (o, (0, .900, -.070), (.015, .010)), (o, (0, .872, -.055), (.006, .006))], .01, 5, (1, 0, 0))
    F.tubo([(o, (.040, .985, -.075), (.012, .014)), (o, (.080, 1.040, -.050), (.0085, .014)), (o, (.122, 1.052, .000), (.0075, .012)), (o, (.128, 1.018, .050), (.0085, .010)), (o, (.114, .985, .058), (.007, .008))], .012, 5)   # cresta
    F.uovo(o, (.082, .998, -.012), (.0085, .055, .060), .022, 1, [unita(V(1, -.55, .25)), unita(V(.55, 1, 0)), unita(V(-.25, 0, 1))])   # ala
    F.uovo(o, (.082, .930, .002), (.030, .032, .032), .018); F.uovo(o, (.108, .926, .004), (.022, .024, .024), .004, -1)   # acetabolo
    F.tubo([(o, (.074, .932, .026), (.012, .011)), (o, (.040, .915, .060), (.0085, .0090)), (o, (.010, .903, .066), (.010, .016))], .012); F.tubo([(o, (.012, .895, .062), (.008, .009)), (o, (.038, .868, .030), (.0080, .0085)), (o, (.056, .853, -.018), (.014, .013)), (o, (.072, .905, -.030), (.012, .013))], .012)
    return Pezzo('bacino', o, F, .0023, (480, 220, 90), 'osso', taglio='sei', grasso=.001)

def braccio():
    R = []; F = Forma(); o = 'clavicola_s'
    F.tubo([(o, (.020, 1.440, .066), (.0095, .0095)), (o, (.060, 1.452, .076), (.0062, .0068)), (o, (.105, 1.458, .050), (.0060, .0070)), (o, (.150, 1.462, .008), (.0095, .0060))], .01)
    F.uovo(o, (.108, 1.350, -.112), (.034, .068, .0045), .006, 1, [unita(V(1, .12, .42)), unita(V(-.15, 1, .10)), unita(V(-.42, -.1, 1))])   # scapola
    F.tubo([(o, (.076, 1.400, -.128), (.006, .008)), (o, (.120, 1.425, -.118), (.0065, .010)), (o, (.165, 1.455, -.060), (.0085, .0075)), (o, (.170, 1.464, -.010), (.013, .0060))], .010)
    F.tubo([(o, (.078, 1.29, -.118), (.0055, .0055)), (o, (.128, 1.350, -.094), (.0065, .0065)), (o, (.150, 1.412, -.052), (.013, .015))], .010); F.tubo([(o, (.140, 1.425, -.05), (.008, .008)), (o, (.142, 1.432, .000), (.0065, .0065))], .008)
    R.append(Pezzo('spalla', o, F, .0023, (220, 110, 44), doppio=True, taglio=(.3, .2, 1), grasso=.0008)); F = Forma(); o = 'omero_s'; A, B = 'omero', 'avambraccio'
    F.uovo(o, tra(A, B, .0, -.004), (.0245, .0235, .0245), .01); F.uovo(o, tra(A, B, .04, .018, 0, .008), (.012, .018, .013), .012)
    F.tubo([(o, tra(A, B, .04), (.018, .018)), (o, tra(A, B, .16, .003), (.0135, .0140)), (o, tra(A, B, .38, .005, 0, .004), (.0115, .0125)), (o, tra(A, B, .66, .002, 0, .002), (.0105, .0105)), (o, tra(A, B, .88, 0, 0, 0), (.0170, .0095)), (o, tra(A, B, .98), (.0240, .0105))], .012)
    F.uovo(o, tra(A, B, .97, -.022), (.010, .012, .010), .01); F.uovo(o, tra(A, B, .97, .022), (.009, .011, .010), .01); F.uovo(o, tra(A, B, .945, 0, 0, -.015), (.009, .012, .008), .006, -1)
    R.append(Pezzo('omero', o, F, .0021, (190, 84, 34), doppio=True, grasso=.0018)); F = Forma(); o = 'avambraccio_s'; A, B = 'avambraccio', 'mano'
    F.tubo([(o, tra(A, B, .05, .013, 0, .010), (.0105, .0105)), (o, tra(A, B, .14, .013, 0, .010), (.0068, .0068)), (o, tra(A, B, .24, .013, 0, .013), (.0085, .0090)), (o, tra(A, B, .55, .022, 0, .014), (.0070, .0075)), (o, tra(A, B, .84, .014, 0, .006), (.0095, .0090)), (o, tra(A, B, .97, .008, 0, .002), (.0165, .0115))], .006)
    F.tubo([(o, tra(A, B, -.055, -.006, 0, -.018), (.0110, .0115)), (o, tra(A, B, .06, -.006, 0, -.016), (.0120, .0120)), (o, tra(A, B, .28, -.010, 0, -.012), (.0078, .0085)), (o, tra(A, B, .60, -.014, 0, -.006), (.0060, .0062)), (o, tra(A, B, .90, -.014, 0, -.004), (.0068, .0068)), (o, tra(A, B, .97, -.013, 0, -.004), (.0085, .0085))], .006)
    R.append(Pezzo('avambraccio', o, F, .0020, (220, 100, 42), doppio=True, grasso=.0016))
    # mano: il palmo guarda il corpo, le nocche avanti (+Z e' il lato del pollice)
    w, k = g_('mano'), g_('dita'); asse_ = unita(k - w); P = Forma(); D1 = Forma(); D2 = Forma(); n = unita(V(1, .22, 0)); lato = V(0, 0, 1.)
    for i, (dz, l, t) in enumerate(((.029, 1.02, 0), (.010, 1.07, .03), (-.009, 1.02, .06), (-.027, .88, .12))):
        a = w + asse_ * .022 + lato * dz * .62; b = w + asse_ * .094 * l + lato * dz + n * .004
        P.tubo([('mano_s', tuple(a), .0068), ('mano_s', tuple((a + b) / 2 + n * .003), .0046), ('mano_s', tuple(b), .0076)], .004, 4)
        c1 = b + asse_ * .040 * l - n * .012; c2 = c1 + asse_ * .018 * l - n * .024; c3 = c2 - asse_ * .008 * l - n * .021   # dita gia' piegate attorno all'impugnatura
        D1.tubo([('dita_s', tuple(b + asse_ * .009), .0066), ('dita_s', tuple((b + c1) / 2 + n * .003), .0046), ('dita_s', tuple(c1), .0062)], .003, 4)
        D2.tubo([('falangi_s', tuple(c1 + asse_ * .006 - n * .004), .0060), ('falangi_s', tuple((c1 + c2) / 2 + asse_ * .004), .0042), ('falangi_s', tuple(c2), .0055)], .003, 4); D2.tubo([('falangi_s', tuple(c2 - n * .003), .0050), ('falangi_s', tuple(c3), .0030)], .003, 4)
    for q in ((.006, .012, .010), (.006, -.010, .010), (.020, .018, .0095), (.021, 0, .010), (.020, -.016, .009)): P.uovo('mano_s', tuple(w + asse_ * q[0] + lato * q[1]), (.0085, .0100, q[2]), .005)
    a = w + asse_ * .020 + lato * .024 - n * .004; b = a + asse_ * .034 + lato * .018 - n * .012; c = b + asse_ * .030 + lato * .004 - n * .014; d = c + asse_ * .020 - lato * .006 - n * .012
    P.tubo([('mano_s', tuple(a), .0070), ('mano_s', tuple((a + b) / 2), .0050), ('mano_s', tuple(b), .0070)], .003, 4); P.tubo([('mano_s', tuple(b + asse_ * .008), .0062), ('mano_s', tuple(c), .0056)], .003, 4); P.tubo([('mano_s', tuple(c + asse_ * .006), .0052), ('mano_s', tuple(d), .0032)], .003, 4)
    R += [Pezzo('palmo', 'mano_s', P, .0018, (160, 78, 32), doppio=True, denso=.8, grasso=.0008), Pezzo('dita', 'dita_s', D1, .0017, (100, 44, 14), doppio=True, denso=.8, grasso=.0008), Pezzo('falangi', 'falangi_s', D2, .0017, (100, 44, 14), doppio=True, denso=.8, grasso=.0008)]; return R

def gamba():
    R = []; F = Forma(); o = 'femore_s'; A, B = 'femore', 'tibia'
    F.uovo(o, tra(A, B, 0, .006), (.0235, .0235, .0235), .006); F.fuso(o, tra(A, B, .005, .012), tra(A, B, .075, .044, 0, -.002), .0145, .0165, .012); F.uovo(o, tra(A, B, .045, .052, 0, -.008), (.0145, .022, .018), .014); F.uovo(o, tra(A, B, .125, .024, 0, -.016), (.010, .012, .010), .012)
    F.tubo([(o, tra(A, B, .07, .046), (.0185, .0170)), (o, tra(A, B, .20, .040, 0, .008), (.0145, .0150)), (o, tra(A, B, .48, .026, 0, .016), (.0130, .0145)), (o, tra(A, B, .76, .010, 0, .012), (.0140, .0145)), (o, tra(A, B, .91, .002, 0, .002), (.0250, .0170)), (o, tra(A, B, .965, 0, 0, 0), (.0300, .0180))], .014)
    for s in (-1, 1): F.uovo(o, tra(A, B, .965, s * .0185, 0, -.008), (.0155, .0195, .0230), .010)
    F.uovo(o, tra(A, B, .985, 0, 0, -.018), (.0065, .018, .016), .006, -1); F.uovo(o, tra(A, B, .960, 0, 0, .031), (.0165, .0185, .0095), .006)   # rotula
    R.append(Pezzo('femore', o, F, .0023, (240, 104, 44), doppio=True, grasso=.0020)); F = Forma(); o = 'tibia_s'; A, B = 'tibia', 'piede'
    F.tubo([(o, tra(A, B, .035, 0, 0, -.002), (.0330, .0225)), (o, tra(A, B, .085, 0, 0, .000), (.0240, .0200)), (o, tra(A, B, .19, -.002, 0, .006), (.0145, .0175)), (o, tra(A, B, .45, -.004, 0, .008), (.0115, .0150)), (o, tra(A, B, .74, -.004, 0, .004), (.0110, .0115)), (o, tra(A, B, .92, -.004), (.0180, .0150)), (o, tra(A, B, .975, -.004), (.0210, .0165))], .012); F.uovo(o, tra(A, B, .10, 0, 0, .021), (.010, .016, .008), .012); F.uovo(o, tra(A, B, 1.0, -.022), (.007, .016, .010), .010)
    F.tubo([(o, tra(A, B, .075, .030, 0, -.016), (.0105, .0105)), (o, tra(A, B, .16, .031, 0, -.014), (.0058, .0062)), (o, tra(A, B, .55, .026, 0, -.010), (.0056, .0066)), (o, tra(A, B, .86, .021, 0, -.006), (.0064, .0074)), (o, tra(A, B, 1.02, .022, 0, -.004), (.0075, .0125))], .005)
    R.append(Pezzo('tibia', o, F, .0023, (230, 108, 44), doppio=True, grasso=.0018)); F = Forma(); T = Forma(); o = 'piede_s'; x, y, z = G['piede']
    F.uovo(o, (x, y - .012, z + .004), (.0190, .0165, .0260), .008); F.tubo([(o, (x, .034, z - .048), (.0150, .0200)), (o, (x, .042, z - .020), (.0145, .0180)), (o, (x + .004, .052, z + .018), (.0160, .0130))], .010); F.uovo(o, (x - .010, .052, z + .038), (.0150, .0150, .0130), .006); F.uovo(o, (x + .012, .046, z + .036), (.0125, .0125, .0130), .006)
    for i, (dx, l) in enumerate(((-.026, 1.0), (-.011, 1.02), (.003, .98), (.016, .92), (.028, .84))):
        r = 1.35 if i == 0 else 1.; a = V(x + dx * .62, .048 - .003 * i, z + .052); b = V(x + dx * 1.2 + .004, .0135 * (1.05 if i == 0 else 1), z + .052 + .062 * l)
        F.tubo([(o, tuple(a), .0068 * r), (o, tuple((a + b) / 2 + V(0, .004, 0)), .0046 * r), (o, tuple(b), .0074 * r)], .003, 4); c = b + V(dx * .10, -.0015, .028 * l * (1.1 if i == 0 else 1)); d = c + V(dx * .02, -.0035, .019 * l)
        T.tubo([('punta_s', tuple(b + V(0, 0, .008)), .0060 * r), ('punta_s', tuple((b + c) / 2 + V(0, .003, .003)), .0042 * r), ('punta_s', tuple(c), .0056 * r)], .003, 4); T.tubo([('punta_s', tuple(c + V(0, 0, .005)), .0050 * r), ('punta_s', tuple(d), .0036 * r)], .003, 4)
    R += [Pezzo('piede', o, F, .0021, (180, 90, 40), doppio=True, denso=.8, taglio=(0, 1, 0), grasso=.0010), Pezzo('ditapiede', 'punta_s', T, .0019, (120, 54, 22), doppio=True, denso=.8, taglio=(0, 1, 0), grasso=.0006)]; return R

def elmo():
    """Elmo a spicchi con cresta e tesa, spaccato sul lato: si vede il cranio sotto."""
    F = Forma(); o = 'testa'; c = V(0, 1.722, -.004)
    F.uovo(o, tuple(c), (.0865, .092, .1090), .004); F.tubo([(o, tuple(c + V(0, .004, .100)), (.007, .007)), (o, tuple(c + V(0, .070, .072)), (.006, .008)), (o, tuple(c + V(0, .096, .000)), (.006, .009)), (o, tuple(c + V(0, .062, -.084)), (.006, .007))], .005, 6)
    for a in (32, 64, 96, 130): F.tubo([(o, tuple(c + V(np.sin(np.radians(a)) * .087 * np.cos(e), .092 * np.sin(e), np.cos(np.radians(a)) * .110 * np.cos(e))), .0030) for e in np.radians([4, 30, 56, 80])], .004, 4)
    F.tubo([(o, tuple(c + V(np.sin(a) * .0905, .004 - .010 * np.cos(a), np.cos(a) * .114)), (.0065, .0085)) for a in np.linspace(0, np.pi, 9)], .004, 4)
    F.uovo(o, tuple(c + V(0, .094, -.002)), (.016, .010, .016), .006)
    F.uovo(o, tuple(c + V(0, -.004, 0)), (.0800, .086, .1025), .002, -1); F.uovo(o, tuple(c + V(0, -.110, 0)), (.20, .093, .20), .002, -1)
    B = Forma(); B.uovo(o, tuple(c + V(-.105, .020, .030)), (.060, .058, .046), .002, -1); B.uovo(o, tuple(c + V(-.075, .058, .062)), (.034, .030, .040), .002, -1); B.uovo(o, tuple(c + V(-.095, .040, -.020)), (.030, .022, .034), .002, -1)
    return Pezzo('elmo', o, F, .0021, (820, 300, 100), 'metallo', rotto=B, taglio='sei')

FOGLIA = [(-.010, -.004), (-.013, .014), (-.030, .016), (-.047, .034), (-.050, .058), (-.037, .046), (-.025, .044), (-.027, .066), (-.020, .092), (-.011, .101), (-.006, .092), (.002, .098), (.009, .083), (.019, .079), (.026, .062), (.025, .044), (.036, .044), (.040, .050), (.046, .036), (.030, .016), (.013, .014), (.010, -.004)]
def cresta():
    """Piastra frontale a fiamma di loto con il petalo centrale spezzato e uno laterale mozzato: contorno netto, spigolo al centro."""
    c = V(0, 1.724, .112); A = np.array(FOGLIA); B = np.roll(A, -1, 0)
    def campo(P):
        x, y = P[..., 0], P[..., 1] - c[1]; z = P[..., 2] - c[2] + 2.6 * x * x + .10 * np.maximum(y - .02, 0) - .05 * y; d = np.full(x.shape, 9.); den = np.zeros(x.shape, bool)
        for (ax, ay), (bx, by) in zip(A, B):
            t = np.clip(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1); d = np.minimum(d, np.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay))); den ^= ((ay > y) != (by > y)) & (x < (bx - ax) * (y - ay) / (by - ay + 1e-12) + ax)
        d = np.where(den, -d, d); sp = .0026 + .30 * np.clip(-d, 0, .011) + .0022 * gradino(.0035, .0015, np.abs(-d - .0045)); k = np.abs(z) - np.where(z > 0, sp, .0026); return np.maximum(d, k)
    p = Pezzo('cresta', 'testa', Forma(), .0013, (260, 90, 30), 'metallo', denso=1.1, taglio=(0, 0, 1)); p.campo = (c + V(-.054, -.008, -.024), c + V(.054, .106, .020), campo); p.rotto = Forma(); return p

def corda():
    """Corda ritorta alla vita, con un nodo davanti."""
    F = Forma(); n = 44
    for f in (0, np.pi):
        P = []
        for i in range(n + 1):
            a = np.pi * i / n; t = a * 13 + f; e = V(np.sin(a), 0, np.cos(a) * .82); P.append(('bacino', tuple(V(0, 1.012 - .012 * np.cos(a), -.004) + e * (.137 + .0075 * np.cos(t)) + V(0, .0085 * np.sin(t), 0)), .0092))
        F.tubo(P, .002, 2)
    return Pezzo('corda', 'bacino', F, .0024, (420, 0, 0), 'corda', denso=.7, taglio=(0, 1, 0))

def nodo():
    F = Forma(); o = 'bacino'; F.uovo(o, (0, .996, .156), (.026, .017, .014), .006); F.tubo([(o, (.000, 1.000, .158), (.010, .008)), (o, (.020, 1.010, .158), (.010, .007)), (o, (.029, .998, .156), (.009, .007)), (o, (.018, .988, .158), (.009, .007))], .004, 5)
    F.tubo([(o, (.008, .990, .160), (.0085, .0065)), (o, (.020, .940, .164), (.0080, .0060)), (o, (.026, .885, .163), (.0075, .0060)), (o, (.027, .868, .163), (.0120, .0105)), (o, (.029, .835, .163), (.0105, .0085)), (o, (.030, .822, .163), (.0040, .0040))], .004, 6)
    return Pezzo('nodo', o, F, .0020, (210, 70, 0), 'corda', denso=.7, taglio=(0, 0, 1))

def cinghie():
    """Cinghie di cuoio che tengono le piastre: torace, spalla, avambraccio e gamba."""
    R = []; an = lambda o, a, b, t, r, q, dx=0, dz=0: [(o, tuple(np.array(tra(a, b, t, dx, .004 * np.sin(u * 2), dz)) + V(np.cos(u) * r[0], 0, np.sin(u) * r[1])), q) for u in np.linspace(0, 2 * np.pi, 13)]
    F = Forma(); o = 'torace'
    for y, k in ((1.312, 0), (1.228, .004)): F.tubo([(o, (np.sin(u) * (.1475 - k), y + .006 * np.cos(u), .008 + np.cos(u) * (.122 if np.cos(u) > 0 else .108)), (.0095, .0054)) for u in np.linspace(0, np.pi, 13)], .003, 3, (0, 1, 0))
    F.tubo([(o, tuple(p), (.0095, .0056)) for p in ((.120, 1.30, .070), (.121, 1.38, .064), (.112, 1.440, .046), (.110, 1.474, -.005), (.114, 1.452, -.085), (.122, 1.36, -.120), (.118, 1.31, -.092))], .003, 4, (1, 0, 0))   # spallacci di cuoio
    R.append(Pezzo('cinghia', o, F, .0023, (260, 0, 0), 'corda', denso=.6, taglio=(0, 1, .2)))
    for nome, o, L, tri in (('leg_spalla', 'omero_s', [('omero', 'avambraccio', .20, (.0175, .0180), .003, 0), ('omero', 'avambraccio', .245, (.0170, .0175), .003, .001)], (120, 0, 0)), ('leg_braccio', 'avambraccio_s', [('avambraccio', 'mano', .22, (.0225, .0255), .002, .000), ('avambraccio', 'mano', .76, (.0245, .0165), .001, .001)], (120, 0, 0)), ('leg_gamba', 'tibia_s', [('tibia', 'piede', .21, (.0275, .0230), .011, -.001), ('tibia', 'piede', .54, (.0240, .0195), .010, .000)], (120, 0, 0))):
        F = Forma(); [F.tubo(an(o, a, b, t, r, (.0075, .0050), dx, dz), .002, 2, (0, 1, 0)) for a, b, t, r, dx, dz in L]; R.append(Pezzo(nome, o, F, .0022, tri, 'corda', doppio=True, denso=.6, taglio=(0, 1, 0)))
    F = Forma(); o = 'omero_s'   # lacci che appendono lo spallaccio alla clavicola
    for z in (-.036, -.010, .018): F.tubo([(o, (.140, 1.462, z * .6 - .012), .0042), (o, (.172, 1.474, z * .8 - .010), .0042), (o, (.200, 1.464, z - .010), .0042), (o, (.216, 1.436, z * 1.1 - .010), .0046), (o, (.219, 1.424, z * 1.1 - .010), .0062)], .002, 4)
    p = Pezzo('lacci', o, F, .0019, (150, 0, 0), 'corda', doppio=True, denso=.6, taglio=(0, 1, 0)); p.solo = True; R.append(p); return R

def accessori():
    """Armi: spada nella destra, arco nella sinistra, scudo sull'avambraccio sinistro. Modellate a sinistra e poi portate al posto giusto."""
    R = []; imp = unita(g_('dita') - g_('mano')); pal = (g_('mano') + imp * .098 + V(-.021, 0, .004)); F = Forma(); x, y, z = pal; o = 'mano_s'
    F.fuso(o, (x, y, z - .085), (x, y, z + .062), (.0125, .0150), (.0120, .0145), .004)
    for i in range(8): a = z - .078 + i * .0175; F.tubo([(o, (x + .0135 * np.cos(t), y + .0160 * np.sin(t), a + .010 * t / 6.28), .0026) for t in np.linspace(0, 6.28, 7)], .003, 2)
    F.uovo(o, (x, y, z - .097), (.017, .020, .014), .006); F.tubo([(o, (x, y - .052, z + .075), (.010, .008)), (o, (x, y - .025, z + .068), (.013, .008)), (o, (x, y + .025, z + .068), (.013, .008)), (o, (x, y + .052, z + .075), (.010, .008))], .006, 5)
    F.tubo([(o, (x, y, z + .06), (.0065, .0225)), (o, (x, y, z + .25), (.0058, .0235)), (o, (x, y + .004, z + .45), (.0052, .0270)), (o, (x, y + .012, z + .62), (.0046, .0330)), (o, (x, y + .030, z + .72), (.0038, .0230)), (o, (x, y + .052, z + .80), (.0015, .0040))], .002, 6, (1, 0, 0))
    F.fuso(o, (x + .0075, y + .003, z + .09), (x + .0065, y + .006, z + .55), (.0028, .0045), (.0024, .0045), .002, -1, (1, 0, 0))
    for dz, r in ((.21, .009), (.335, .013), (.36, .007), (.50, .010), (.60, .008)): F.uovo(o, (x, y - .0285 - .004 * (dz > .4) - .004 * (dz > .55), z + dz), (.02, r * .8, r), .002, -1)   # tacche sul filo
    R.append(Pezzo('acc_spada', 'mano_d', F, .0020, (520, 230, 90), 'arma', doppio=True, taglio=(1, 0, 0))); F = Forma()
    B = [(.0, .0), (.13, .022), (.30, .030), (.46, -.018), (.58, -.095), (.64, -.105), (.685, -.080)]   # curva doppia: altezza, avanti
    for s in (1, -1): F.tubo([(o, (x, y - a, z + s * h), r) for (h, a), r in zip(B, ((.0135, .0170), (.0150, .0105), (.0165, .0080), (.0140, .0075), (.0095, .0078), (.0075, .0090), (.0055, .0060)))], .006, 6, (1, 0, 0))
    for h in (-.06, -.03, 0, .03, .06): F.uovo(o, (x, y, z + h), (.0165, .0195, .013), .003)
    for s in (1, -1): F.uovo(o, (x, y - .030, z + s * .30), (.0185, .0115, .012), .004); F.uovo(o, (x, y + .055, z + s * .52), (.0135, .0115, .010), .004)
    R.append(Pezzo('acc_arco', 'mano_s', F, .0022, (600, 260, 100), 'legno', doppio=True, taglio=(1, 0, 0))); F = Forma(); o = 'avambraccio_s'; c = tra('avambraccio', 'mano', .62, .052); x, y, z = c
    F.uovo(o, (x - .015, y, z), (.045, .300, .248), .004); F.uovo(o, (x - .020, y, z), (.034, .310, .258), .002, -1)
    F.tubo([(o, (x - .004, y + .285 * np.cos(t), z + .234 * np.sin(t)), (.0085, .0125)) for t in np.linspace(0, 2 * np.pi, 21)], .005, 3); F.uovo(o, (x + .026, y, z), (.026, .050, .050), .008); F.uovo(o, (x + .052, y, z), (.013, .016, .016), .006)
    for t in np.radians([45, 135, 225, 315]): F.tubo([(o, (x + .034 - .030 * q * q, y + .285 * q * np.cos(t), z + .234 * q * np.sin(t)), (.0060, .0140)) for q in (.12, .45, .75, 1.)], .004, 4)
    for t in np.radians(np.arange(0, 360, 30)): F.uovo(o, (x - .006, y + .285 * np.cos(t), z + .234 * np.sin(t)), (.0075, .0075, .0075), .002)
    F.uovo(o, (x, y + .265, z + .190), (.08, .085, .060), .004, -1); F.uovo(o, (x, y - .285, z - .100), (.08, .050, .030), .004, -1); F.fuso(o, (x + .03, y + .10, z - .15), (x + .03, y - .06, z - .02), (.02, .004), (.02, .002), .003, -1, (1, 0, 0))   # rotture e taglio
    F.tubo([(o, (x - .020, y + .07, z), .006), (o, (x - .072, y + .05, z), .006), (o, (x - .072, y - .05, z), .006), (o, (x - .020, y - .07, z), .006)], .004, 4)
    R.append(Pezzo('acc_scudo', 'avambraccio_s', F, .0030, (900, 300, 120), 'scudo', doppio=True, taglio=(1, 0, 0))); return R

# ---------------------------------------------------------------- lamelle e stoffe (superfici con spessore)
# riquadri della texture (u0, v0, u1, v1): lamelle in basso, stoffe a destra
FASCIA = .815; NLAM = 8
def lamella(P, C, T, S, N, w, h, cella, osso, liv, spess=.0032):
    """Piastrina bombata: C centro, T larghezza, S giu', N fuori."""
    o = sum(len(x) for x in P['P']); m = .0025; u0, u1 = (cella + .06) / NLAM, (cella + .94) / NLAM; v0, v1 = FASCIA + .012, .990; q, uv, f = [], [], []
    X = (-1, 1)
    for b in (0, 1):
        for a in X: q.append(C + T * a * w * .5 + S * (b - .5) * h + N * (.004 if a == 0 else 0)); uv.append((u0 + (u1 - u0) * (a + 1) / 2, v0 + (v1 - v0) * b))
    k = len(X); f = [(i, i + k, i + k + 1) for i in range(k - 1)] + [(i, i + k + 1, i + 1) for i in range(k - 1)]
    if not liv:   # bordo spesso ai lati e sotto
        n = len(q); g = [0, k, 2 * k - 1, k - 1]
        for i in g: q.append(q[i] - N * spess); uv.append(uv[i] if i < k else (uv[i][0], uv[i][1] - .010))
        for a, b in ((0, 1), (1, 2), (2, 3)): f += [(g[a], n + a, n + b), (g[a], n + b, g[b])]
    P['P'].append(np.array(q)); P['uv'].append(np.array(uv)); W = np.zeros((len(q), len(OSSA)));
    for n_, p in (osso if isinstance(osso, list) else [(osso, 1.)]): W[:, IX[n_]] = p
    P['W'].append(W); f = np.array(f); Y = np.array(q); fn = np.cross(Y[f[:, 1]] - Y[f[:, 0]], Y[f[:, 2]] - Y[f[:, 0]]); r = fn[:2 * (k - 1)] @ N < 0
    if r.any(): f = f[:, ::-1]
    P['F'].append(f + o)

def pannello(P, g, liv, osso, centro, R, raggi, ang, y0, passo, righe, n, w, h, piega=.10, manca=(), svaso=0.):
    """Righe sovrapposte di lamelle attorno a un asse; manca = {(riga, colonna)} cadute."""
    fusi = 2 if liv == 2 else 1; R = np.asarray(R, float)
    for i in range(righe):
        for j in range(0, n, fusi):
            if (i, j) in manca: continue
            a = np.radians(ang[0] + (ang[1] - ang[0]) * (j + .5 * fusi) / n); r = 1 + svaso * i; N = V(np.sin(a), 0, np.cos(a)); T = V(np.cos(a), 0, -np.sin(a)); S = unita(V(0, -1, 0) + N * piega); Nn = unita(N + V(0, piega, 0)); st = g.normal(0, .035) + (g.choice([0, .35, -.3]) if g.random() < .06 and h < .06 else 0)
            T, S = T * np.cos(st) + S * np.sin(st), S * np.cos(st) - T * np.sin(st); C = V(raggi[0] * r * N[0], y0 - i * passo, raggi[1] * r * N[2]) + Nn * (.0022 * (righe - i) + .0012 * (j % 2))
            lamella(P, np.array(centro) + R @ C, R @ T, R @ S, R @ Nn, w * fusi, h, int(g.integers(NLAM)), osso, liv)

def armatura(liv):
    g = np.random.default_rng(SEME); P = dict(P=[], uv=[], W=[], F=[]); I = np.eye(3); w = .034
    # corazza rotta: copre il fianco sinistro e il ventre delle costole, a destra resta uno scampolo
    pannello(P, g, liv, 'torace', (0, 0, .012), I, (.151, .113), (-30, 118), 1.345, .037, 5, 10, .0400, .050, .05, {(0, 0), (0, 1), (0, 2), (1, 0), (1, 1), (0, 9), (2, 0), (4, 6)})
    pannello(P, g, liv, 'torace', (0, 0, .012), I, (.150, .118), (-112, -58), 1.271, .037, 3, 4, .0380, .050, .05, {(0, 0), (0, 3), (1, 0), (2, 3)})
    # spallaccio sinistro, inclinato come il braccio
    Rs = Rz(.24); c = g_('omero') + V(-.010, .030, 0); pannello(P, g, liv, 'omero_s', c, Rs, (.041, .050), (12, 168), .006, .035, 5, 6, .027, .050, .16, {(0, 0), (0, 5), (1, 0), (4, 0), (3, 0), (4, 4), (4, 5)}, .075)
    # falde alla vita, quattro pannelli mossi con le cosce
    for lato, a, m in (('s', (30, 78), {(3, 2)}), ('d', (-78, -30), {(2, 0), (3, 0), (3, 1), (1, 0)}), ('s', (104, 146), {(3, 0)}), ('d', (-146, -104), {(3, 2), (2, 2)})):
        pannello(P, g, liv, ('faldaA_' if abs(a[0]) < 90 else 'faldaP_') + lato, (0, 0, -.004), I, (.166, .132) if abs(a[0]) < 90 else (.154, .128), a, .975, .040, 4, 3, .040, .054, .12, m, .025)
    # schiniere sinistro e bracciale destro: stecche lunghe
    a, b = g_('tibia'), g_('piede'); pannello(P, g, liv, 'tibia_s', (a + b) / 2 + V(.010, .055, -.002), I, (.0340, .0350), (-64, 64), .0, .10, 2, 5, .0195, .118, -.02, {(1, 0)}, -.10)
    a, b = g_('avambraccio') * SP, g_('mano') * SP; R = minima(V(0, -1, 0), b - a); pannello(P, g, liv, 'avambraccio_d', (a + b) / 2 + V(0, .02, 0), R, (.0310, .0300), (-170, 10), .035, .072, 2, 6, .0185, .084, -.02, {(1, 5), (1, 0)}, -.05)
    return finisci(P)

def finisci(P):
    o = {k: np.concatenate(P[k]) for k in P}; o['N'] = Q.normali(o['P'], o['F']); return o

def stoffe(liv):
    """Stracci: davanti, dietro e mezzo mantello. I bordi sfrangiati stanno nella trasparenza della texture."""
    P = dict(P=[], uv=[], W=[], F=[]); g = np.random.default_rng(SEME + 1); nx, ny = ((5, 9), (4, 6), (3, 4))[liv]
    def telo(largo, y0, y1, zf, ossa, ui, onda, storto=0.):
        o = sum(len(x) for x in P['P']); q, uv, W = [], [], np.zeros((nx * ny, len(OSSA)))
        for i in range(ny):
            t = i / (ny - 1); y = y0 + (y1 - y0) * t
            for j in range(nx):
                s = j / (nx - 1) * 2 - 1; x = s * (largo[0] + (largo[1] - largo[0]) * t) + storto * t; q.append((x, y, zf(x, y, t) + onda * np.sin(s * 4.2 + t * 2.) * (.3 + t))); uv.append((ui[0] + (ui[2] - ui[0]) * (s + 1) / 2, ui[1] + (ui[3] - ui[1]) * t))
                a = gradino(.30, .75, t); W[i * nx + j, IX[ossa[0]]] = 1 - a; W[i * nx + j, IX[ossa[1]]] = a
        F = [(i * nx + j, (i + 1) * nx + j, (i + 1) * nx + j + 1) for i in range(ny - 1) for j in range(nx - 1)] + [(i * nx + j, (i + 1) * nx + j + 1, i * nx + j + 1) for i in range(ny - 1) for j in range(nx - 1)]
        P['P'].append(np.array(q)); P['uv'].append(np.array(uv)); P['W'].append(W); P['F'].append(np.array(F) + o)
    telo((.066, .094), 1.016, .46, lambda x, y, t: .134 + .014 * t - 2.2 * x * x, ('stoffaA1', 'stoffaA2'), (.820, .005, .905, .400), .010)
    telo((.076, .110), 1.036, .42, lambda x, y, t: -.140 - .010 * t + 2.0 * x * x, ('stoffaP1', 'stoffaP2'), (.910, .005, .995, .400), -.012)
    telo((.135, .170), 1.452, .90, lambda x, y, t: np.interp(y, [.9, 1.2, 1.36, 1.44, 1.46], [-.205, -.185, -.160, -.105, -.085]) + 1.6 * x * x, ('mantello1', 'mantello2'), (.820, .410, .995, .808), .010, -.02)
    return finisci(P)

# ---------------------------------------------------------------- colori
def mix(a, b, t): return a + (np.asarray(b) - a) * np.asarray(t)[:, None]
def crepe(p, largo=.0007, passo=(24, 7, 24)):
    """Crepe sottili di larghezza costante, lungo l'osso, interrotte da una maschera cosi' non chiudono mai un anello."""
    v = V(*passo); f = lambda x: RUM.nuvole(x * v + (RUM(x * 60)[:, None] - .5) * .25, 2); n = f(p); e = .0006; g = np.sqrt(sum((f(p + V(*(e * (i == j) for i in range(3)))) - n) ** 2 for j in range(3))) / e
    m = gradino(.50, .60, RUM2(p * V(21, 15, 21) + 3)) * gradino(.45, .56, RUM(p * V(9, 12, 9) + 17)); return gradino(largo, largo * .3, np.abs(n - .5) / (g + 1.)) * m
def colora(tipo, p, n, cav, sporge, ao):
    """Colore, ruvidita', metallo e altezza del dettaglio fine (per le normali)."""
    N1, N2 = RUM.nuvole(p * 13, 3), RUM2.nuvole(p * 70, 3); u = np.ones(len(p)); um = u * 0
    if tipo in ('osso', 'cranio'):
        c = mix(np.tile(V(.735, .650, .490), (len(p), 1)), V(.850, .790, .650), gradino(.42, .68, N1)); c = mix(c, V(.560, .440, .275), gradino(.50, .30, N1 + .3 * (N2 - .5)) * .75); c = mix(c, V(.86, .79, .64), sporge * .45)
        lungo = RUM.nuvole(p * V(160, 26, 160), 2); c = c * (.80 + .36 * lungo[:, None]); cr = crepe(p, .0006, (26, 20, 26)) if tipo == 'cranio' else crepe(p); por = gradino(.70, .84, RUM2(p * 420)); c = mix(c, V(.20, .135, .080), np.clip(cr * .85 + por * .30 * gradino(.42, .62, N1), 0, 1))
        terra = np.clip(cav * 1.1 + gradino(.75, .35, ao) * .75 + gradino(.30, .02, p[:, 1]) * .45 + gradino(.56, .70, N1) * .15, 0, 1); c = mix(c, V(.235, .165, .100) * (1 + 0), terra * .74); mu = gradino(.60, .72, RUM.nuvole(p * 8 + 4, 2)) * gradino(.2, .8, n[:, 1]); c = mix(c, V(.30, .33, .17), mu * .45)
        if tipo == 'cranio': o = np.stack([np.abs(p[:, 0]) - .030, p[:, 1] - 1.690, p[:, 2] - .062], 1); c = mix(c, V(.08, .26, .22), gradino(.021, .010, np.linalg.norm(o, axis=1)) * .6)   # riflesso del fuoco nelle orbite
        return c, .62 + .28 * terra, um, lungo * .25 + N2 * .35 - cr * 1.3 - por * .6
    if tipo in ('metallo', 'arma'):
        rug = gradino(.53, .70, RUM.nuvole(p * 24, 3)); c = np.tile(V(.400, .395, .400), (len(p), 1)) * (.8 + .5 * N2[:, None]); c = mix(c, V(.62, .60, .58), sporge * .75); met = .85 - .75 * rug; ruv = .42 + .38 * rug; c = mix(c, V(.265, .150, .090), rug * .75); c = mix(c, V(.10, .075, .055), np.clip(cav * 1.1, 0, 1) * .8); h = N2 * .5 - rug * .5 + RUM(p * 300) * .4 * rug
        if tipo == 'metallo':   # filetti dorati consumati su cresta, tesa e corna
            y = p[:, 1] - 1.722; o = np.clip(gradino(.014, .010, np.abs(y - .004)) + (np.abs(p[:, 0]) < .009) * (y > .012) * gradino(.15, .4, sporge + .25) + (p[:, 2] > .100) * (np.abs(p[:, 0]) < .052) * (y > .006), 0, 1) * gradino(.80, .55, RUM.nuvole(p * 30 + 8, 2)); c = mix(c, mix(np.tile(V(.70, .52, .25), (len(p), 1)) * (.70 + .6 * N2[:, None]), V(.26, .20, .13), gradino(.50, .68, RUM.nuvole(p * 45 + 3, 3))), o * .92); met = met * (1 - o) + .35 * o; ruv = np.maximum(ruv, .5 * o)
        else:
            z = p[:, 2] - ACC['acc_spada'][2]; im = gradino(.060, .054, z) * gradino(-.088, -.082, z); c = mix(c, V(.235, .060, .045) * (.7 + .6 * N2[:, None]), im); met = met * (1 - im); ruv = np.maximum(ruv, im * .85); gu = gradino(.056, .06, z) * gradino(.092, .086, z) + gradino(-.082, -.088, z); c = mix(c, V(.52, .36, .15) * (.7 + .5 * N1[:, None]), gu * .8)
        return c, ruv, np.clip(met, 0, 1), h
    if tipo == 'corda': c = V(.42, .135, .090) * (.62 + .75 * N2[:, None]); c = mix(c, V(.52, .42, .28), gradino(.55, .75, N1) * .5); f = np.sin((p[:, 0] * .7 + p[:, 1] * 1.6 + p[:, 2] * .7) * 1500) * .5 + .5; return mix(c * (.75 + .4 * f[:, None]), V(.16, .08, .05), np.clip(cav, 0, 1) * .55), u * .92, um, f * .8
    ven = RUM.nuvole(p * V(220, 9, 220), 3) if tipo == 'legno' else RUM.nuvole(p * V(120, 7, 90), 3)
    if tipo == 'legno':
        c = mix(np.tile(V(.250, .130, .070), (len(p), 1)), V(.42, .27, .15), gradino(.35, .7, ven)); c = mix(c, V(.60, .47, .33), sporge * .45); q = (p - ACC['acc_arco'])[:, [0, 2, 1]] * V(1, 1, -1); h = np.abs(q[:, 1]); fa = np.clip(gradino(.085, .080, h) + gradino(.016, .012, np.abs(h - .30)) + gradino(.013, .010, np.abs(h - .52)), 0, 1) * (q[:, 2] > -.10); c = mix(c, V(.36, .07, .05) * (.7 + .7 * N2[:, None]), fa); co = (q[:, 2] < -.092) * (h < .63); c = np.where(co[:, None], V(.62, .56, .44), c); return c * (.8 + .4 * N1[:, None]), u * .72, um, ven * .8
    q = p - ACC['acc_scudo']; r = np.hypot(q[:, 1] / .285, q[:, 2] / .234); an = np.arctan2(q[:, 2] / .234, q[:, 1] / .285); asse_ = np.abs(((q[:, 2] / .058) % 1) - .5); c = mix(np.tile(V(.225, .140, .085), (len(p), 1)), V(.40, .27, .17), gradino(.35, .7, ven)); la = gradino(.42, .58, RUM.nuvole(p * 11 + 2, 3)); c = mix(c, V(.42, .070, .050) * (.7 + .6 * N2[:, None]), la * (n[:, 0] > .2) * .9); c = mix(c, V(.05, .03, .02), gradino(.46, .495, asse_) * .85)
    cer = gradino(.025, .018, np.abs(r - .60)) * (n[:, 0] > .2) * gradino(.7, .5, N1); c = mix(c, V(.60, .45, .22), cer * .7); cr = np.abs(((an - np.pi / 4) / (np.pi / 2) + .5) % 1 - .5) * r * .42 < .0165; fe = np.clip((r > .945) * 1. + (r < .23) + cr * (n[:, 0] > .1) * 1., 0, 1); ru = gradino(.45, .62, RUM.nuvole(p * 24, 3)); f_ = mix(V(.28, .275, .28) * (.8 + .5 * N2[:, None]), V(.33, .165, .08), ru * .8); c = mix(c, f_, fe); c = mix(c, V(.60, .58, .55), fe * sporge * .6); c = mix(c, V(.09, .06, .04), np.clip(cav, 0, 1) * .75)
    return c, .80 - .3 * fe * (1 - ru), fe * (.8 - .7 * ru), ven * .7 * (1 - fe) - gradino(.44, .5, asse_) * (1 - fe) * 1.5 + N2 * .4

def dipingi_lamelle(L):
    """Fascia bassa: otto piastrine laccate, consumate, con fori e lacci rossi."""
    v0 = int(FASCIA * L); H = L - v0; X, Y = np.meshgrid((np.arange(L) + .5) / L * NLAM, (np.arange(H) + .5) / H); cel = np.floor(X).astype(int); x = X - cel; p = np.stack([X * .5, Y * .45, cel * 3.7], -1).reshape(-1, 3)
    r = lambda f, o=3, R=RUM: R.nuvole(p * f, o).reshape(H, L); N1, N2, N3 = r(5), r(34, 3, RUM2), r(12, 3); bx = np.minimum(x - .06, .94 - x); by = np.minimum(Y - .06, .985 - Y); bordo = np.minimum(bx, by * 1.3)
    k = lambda a, b, t: a + (np.asarray(b) - a) * t[..., None]; c = np.ones((H, L, 3)) * V(.255, .165, .125); c = c * (.72 + .56 * N2[..., None]); rug = gradino(.56, .74, N3 + .08 * (cel % 3 == 1)); c = k(c, V(.310, .165, .090), rug * .7); us = gradino(.10, .02, bordo + (N2 - .5) * .10); c = k(c, V(.56, .47, .37), us * .75); met = .12 + .45 * us - .3 * rug; ruv = .60 + .28 * rug - .1 * us; h = gradino(0, .10, bordo) * 1.2 + N2 * .22 - rug * .25
    fil = gradino(.022, .010, np.abs(bordo - .125)) * gradino(.62, .45, N1); c = k(c, V(.72, .53, .24), fil * .8)
    # lacci: due coppie di cordoncini che scendono verso la riga sotto; qualche coppia e' sbiadita o strappata
    for q_, lx in enumerate((.285, .365, .635, .715)):
        ca = np.sin(cel * 5.3 + (q_ // 2) * 2.1) * .5 + .5; rot = (cel * 3 + q_ // 2) % 5 == 0; a = .44 + .05 * ca; b = np.where(rot, .60 + .12 * ca, 1.02); dx = np.abs(x - lx - .008 * np.sin(Y * 9 + cel + q_)); z = gradino(.037, .027, dx) * (Y > a) * (Y < b); tr = .5 + .5 * np.sin(Y * 105 + (x - lx) * 75)
        la = V(.560, .150, .095) + (V(.520, .370, .235) - V(.560, .150, .095)) * (gradino(.45, .75, N1) * .55 + .30 * (ca > .8))[..., None]; c = c * (1 - .45 * gradino(.062, .034, dx) * (Y > a) * (Y < b))[..., None]; c = c + (la * (.72 + .28 * tr)[..., None] * (.85 + .3 * N2[..., None]) - c) * z[..., None]; h = h * (1 - z) + z * (1.5 + .5 * tr); met = met * (1 - z); ruv = ruv * (1 - z) + .9 * z; fo = gradino(.050, .032, np.hypot(x - lx, (Y - a) * .7)); c = k(c, V(.03, .02, .015), fo); h = h - fo * 1.2
    fango = gradino(.45, .75, N1) * .35; c = k(c, V(.34, .25, .155), fango); c = c * (.74 + .26 * gradino(.0, .30, Y))[..., None]; gx = np.gradient(h, axis=1) * L / 512 * 1.6; gy = np.gradient(h, axis=0) * L / 512 * 1.6; n = unita(np.stack([-gx, gy * -1, np.ones_like(gx)], -1)); return v0, np.clip(c, 0, 1), n, np.stack([np.clip(.65 + .35 * gradino(0, .3, Y), 0, 1), np.clip(ruv, .2, 1), np.clip(met, 0, 1)], -1)

def dipingi_stoffe(L):
    """Teli logori: trama, macchie, bordo ricamato consumato, buchi e frange (trasparenza)."""
    c = np.zeros((L, L, 3)); al = np.zeros((L, L)); nr = np.zeros((L, L, 3)); nr[..., 2] = 1; dove = np.zeros((L, L), bool)
    for i, (u0, v0, u1, v1, base) in enumerate(((.820, .005, .905, .400, V(.355, .115, .085)), (.910, .005, .995, .400, V(.355, .115, .085)), (.820, .410, .995, .808, V(.250, .315, .415)))):
        a, b, x0, x1 = int(v0 * L) - 1, int(v1 * L) + 1, int(u0 * L) - 1, int(u1 * L) + 1; a = max(a, 0); X, Y = np.meshgrid(np.linspace(0, 1, x1 - x0), np.linspace(0, 1, b - a)); k_ = (u1 - u0) / (v1 - v0) ; p = np.stack([X * k_ * 2.4, Y * 2.4, 0 * X + i * 5.1], -1).reshape(-1, 3); r = lambda f, o=3, R=RUM: R.nuvole(p * f, o).reshape(X.shape); N1, N2 = r(3.), r(30., 3, RUM2); tr = r(np.array([60, 6, 1]), 2) * .5 + r(np.array([6, 60, 1]), 2) * .5
        q = np.ones(X.shape + (3,)) * base * (.55 + .9 * N1[..., None]) * (.7 + .6 * tr[..., None]); m = lambda a_, b_, t: a_ + (np.asarray(b_) - a_) * t[..., None]; q = m(q, V(.36, .29, .20), gradino(.50, .72, N1 + .2 * (N2 - .5)) * .55)
        bd = np.minimum(X, 1 - X); q = m(q, V(.55, .40, .18) * .85, gradino(.018, .008, np.abs(bd - .085)) * gradino(.62, .45, N2)); on = np.abs(bd - .16 - .035 * np.sin(Y * 60)); q = m(q, V(.52, .38, .18) * .8, gradino(.016, .008, on) * gradino(.60, .42, N1)); q = m(q, V(.17, .12, .075), gradino(.55, 1., Y + (N1 - .5) * .4) * .75)
        fr = RUM.nuvole(np.stack([X.ravel() * 14 * k_ * 4.5, 0 * X.ravel(), 0 * X.ravel() + i], 1), 2).reshape(X.shape); fr2 = RUM2(np.stack([X.ravel() * 40 * k_ * 4, Y.ravel() * 2, 0 * X.ravel() + i], 1)).reshape(X.shape); fondo = 1.02 - .42 * fr * (1 if i < 2 else 1.25) - .10 * fr2; A = Y < fondo; A &= ~((RUM2.nuvole(p * 5.2 + 2, 2).reshape(X.shape) > .70 - .10 * Y) & (Y > .38)); A &= bd > .05 * RUM(np.stack([0 * Y.ravel() + (X.ravel() > .5), Y.ravel() * 22, 0 * X.ravel() + i], 1)).reshape(X.shape)
        tieni = A & (Y < .15)   # via i brandelli staccati
        for _ in range(900):
            z = tieni.copy(); z[1:] |= tieni[:-1]; z[:-1] |= tieni[1:]; z[:, 1:] |= tieni[:, :-1]; z[:, :-1] |= tieni[:, 1:]; z &= A
            if (z == tieni).all(): break
            tieni = z
        A = tieni; orlo = np.clip((fondo - Y) / .04, 0, 1); q = q * (.6 + .4 * orlo)[..., None]; h = tr * 1.4 + N2 * .4; gx, gy = np.gradient(h, axis=1) * .8, np.gradient(h, axis=0) * .8; c[a:b, x0:x1] = q; al[a:b, x0:x1] = A; nr[a:b, x0:x1] = unita(np.stack([-gx, -gy, np.ones_like(gx)], -1)); dove[a:b, x0:x1] = True
    return dove, np.clip(c, 0, 1), al, nr

# ---------------------------------------------------------------- cottura
def cuoci_pezzi(pezzi, uvs, L, tutti, area):
    col, nor, orm, m = np.zeros((L, L, 3)), np.zeros((L, L, 3)), np.zeros((L, L, 3)), np.zeros((L, L), bool)
    for z, uv in zip(pezzi, uvs):
        P, T, cam = z.P, z.T, z.cam; tri, bar = Q.riempi(uv, L); k = (tri >= 0) & ~m; m |= k; t = tri[k]; b = bar[k][..., None]; I = T[t]; N = z.N; p, n0 = (P[I] * b).sum(1), unita((N[I] * b).sum(1)); e1, e2 = P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]; u = uv[t]; d1, d2 = u[:, 1] - u[:, 0], u[:, 2] - u[:, 0]; det = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; det = np.where(np.abs(det) < 1e-12, 1e-12, det)[:, None]
        Ta = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det; Bi = -(e2 * d1[:, :1] - e1 * d2[:, :1]) / det; Ta = unita(Ta - n0 * (Ta * n0).sum(1, keepdims=True)); Bi = unita(Bi - n0 * (Bi * n0).sum(1, keepdims=True)); q = p.copy()
        for _ in range(3): q -= np.clip(cam(q), -.004, .004)[:, None] * cam.normale(q, .0015)
        n = cam.normale(q, .0016); bad = (n * n0).sum(1) < .1; n[bad] = n0[bad]; q[bad] = p[bad]; ao = np.zeros(len(p))
        for h, w in ((.005, .25), (.012, .27), (.026, .26), (.050, .22)):
            x = q + n * h; d = cam(x)
            for o in tutti:
                if o is z or o.tipo in ('arma', 'legno', 'scudo') or z.tipo in ('arma', 'legno', 'scudo'): continue
                d = np.minimum(d, o.vicino(x))
            ao += w * np.clip(1 - np.maximum(d, 0) / h, 0, 1)
        ao = np.clip(1 - ao * .95, .14, 1); cv = cam(q + n * .0045) / .0045; cav = np.clip((1 - cv) * 1.6 - .15, 0, 1); spo = np.clip((.90 + cam(q - n * .0026) / .0026) * 3.2, 0, 1); c, ru, me, h = colora(z.tipo, q, n, cav, spo, ao); H = lambda x: colora(z.tipo, x, n, cav, spo, ao)[3]; e = .0011; n = unita(n - .00042 * (Ta * ((H(q + Ta * e) - h) / e)[:, None] + Bi * ((H(q + Bi * e) - h) / e)[:, None]) * 1.)
        # stesso riferimento che il gioco ricava dalle coordinate (gradienti di u e v nel piano della normale): niente sfaccettature
        gra = lambda j: (np.cross(e2, n0) * d1[:, j:j + 1] + np.cross(n0, e1) * d2[:, j:j + 1]) / np.maximum((n0 * np.cross(e1, e2)).sum(1), 1e-14)[:, None]
        GT, GB = gra(0), -gra(1); sc = np.sqrt(np.maximum((GT ** 2).sum(1), (GB ** 2).sum(1)))[:, None] + 1e-12; GT, GB = GT / sc, GB / sc; tt, bb, tb, mt, mb = (GT * GT).sum(1), (GB * GB).sum(1), (GT * GB).sum(1), (n * GT).sum(1), (n * GB).sum(1); dt = np.maximum(tt * bb - tb * tb, .02)
        ts = np.stack([(mt * bb - mb * tb) / dt, (mb * tt - mt * tb) / dt, np.maximum((n * n0).sum(1), .15)], 1); col[k], nor[k], orm[k] = c * (.64 + .36 * ao[:, None]), unita(ts) * .5 + .5, np.stack([ao, ru, me], 1)
    return col, nor, orm, m

def aderisci(P, cam, fuori=.0007):
    """Riporta i vertici sulla superficie vera, un filo in fuori per compensare il volume perso con la riduzione."""
    for _ in range(3): P = P - np.clip(cam(P) - fuori, -.0025, .0025)[:, None] * cam.normale(P, .002)
    return P
def accorpa(T, lab, minimo):
    """Pezze collegate; quelle con meno di `minimo` triangoli passano alla vicina."""
    lab = lab.copy()
    E = {}; vic = [[] for _ in T]
    for i, t in enumerate(T):
        for x, y in ((0, 1), (1, 2), (2, 0)): E.setdefault((min(t[x], t[y]), max(t[x], t[y])), []).append(i)
    for v in E.values():
        for x in v: vic[x] += [y for y in v if y != x]
    for giro in range(24):
        com = np.full(len(T), -1); pic = []; nc = 0
        for i in range(len(T)):
            if com[i] < 0:
                st = [i]; com[i] = nc; c = []
                while st:
                    x = st.pop(); c.append(x)
                    for y in vic[x]:
                        if com[y] < 0 and lab[y] == lab[x]: com[y] = nc; st.append(y)
                nc += 1
                if len(c) < minimo: pic.append(c)
        cambi = 0
        for c in pic:
            v = [lab[j] for i in c for j in vic[i] if lab[j] != lab[i]]
            if v: lab[c] = max(set(v), key=v.count); cambi += 1
        if not cambi: break
    return com
def bucce(z):
    """Divide ogni pezzo in poche pezze stirabili: gli ossi lunghi in due mezze bucce, i pezzi tondi in sei lati; le briciole passano alla pezza vicina."""
    P, T = z.P, z.T; fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); ar = np.linalg.norm(fn, axis=1, keepdims=True)
    for _ in range(3 if z.taglio == 'sei' else 2):
        vn = np.zeros_like(P)
        for j in range(3): np.add.at(vn, T[:, j], fn)
        fn = unita(vn[T].sum(1)) * ar
    n = unita(fn)
    if z.taglio == 'sei': k = np.abs(n).argmax(1); lab = k * 2 + (np.take_along_axis(n, k[:, None], 1)[:, 0] > 0)
    else: lab = (n @ unita(V(*z.taglio)) > 0).astype(int)
    if z.nome == 'gabbia': c = P[T].mean(1); st = (np.abs(c[:, 0]) < .024) & (c[:, 2] > .045); lab[st] = 2 + (n[st, 2] > 0)   # lo sterno sta per conto suo
    if z.nome == 'cranio':   # orbite e cavita' del naso a parte: sono profonde e stirerebbero tutta la faccia
        c = P[T].mean(1) - V(0, 1.695, .010); q = c * V(0, 1, 1) + np.abs(c) * V(1, 0, 0); lab[(np.linalg.norm((q - V(.031, -.005, .058)) / V(.0215, .0185, .021), axis=1) < 1)] = 10; lab[(np.linalg.norm((q - V(.006, -.026, .082)) / V(.0105, .020, .010), axis=1) < 1)] = 11
    return accorpa(T, lab, 14 if z.taglio == 'sei' else 7)
def stendi(P, T, lab, margine):
    """UV con lo stiramento minimo lungo le cuciture tra le pezze, poi pezze alla stessa scala e impacchettate senza sovrapposizioni."""
    import bpy, bmesh
    bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('m'); me.from_pydata(P.tolist(), [], T.tolist()); me.uv_layers.new(); bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    for e in bm.edges: f = e.link_faces; e.seam = len(f) != 2 or bool(lab[f[0].index] != lab[f[1].index])
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True); U = bpy.ops.uv
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); U.unwrap(method='MINIMUM_STRETCH', iterations=30, margin=margine); U.select_all(action='SELECT'); U.average_islands_scale(); U.pack_islands(margin_method='ADD', margin=margine, rotate=True, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    u = np.empty(len(T) * 6); me.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 3, 2); u[..., 1] = 1 - u[..., 1]; return u
def stiramento(P, T, u):
    """Densita' relativa di ogni triangolo (1 = giusta) e triangoli rovesciati."""
    a3 = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); d = u[:, 1:] - u[:, :1]; a2 = d[:, 0, 0] * d[:, 1, 1] - d[:, 0, 1] * d[:, 1, 0]; return np.abs(a2) / (a3 + 1e-12) * a3.sum() / np.abs(a2).sum(), a2
def svolgi_pezzi(pezzi, fascia, margine):
    """Un solo svolgimento per tutti i pezzi; il cranio riceve piu' spazio. Le pezze venute male si dividono e si riprova."""
    P = np.concatenate([z.P * z.denso + V(i * 3, 0, 0) for i, z in enumerate(pezzi)]); o = np.cumsum([0] + [len(z.P) for z in pezzi]); T = np.concatenate([z.T + a for z, a in zip(pezzi, o)]); lab = np.concatenate([bucce(z) + i * 10000 for i, z in enumerate(pezzi)]); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); ar = np.linalg.norm(fn, axis=1)
    for giro in range(4):
        u = stendi(P, T, lab, margine); q, a2 = stiramento(P, T, u); segno = np.sign(a2[ar > 0].sum()); male = 0; nuovo = lab.copy()
        for l in np.unique(lab):
            i = np.where(lab == l)[0]; w = ar[i] / ar[i].sum(); storto = w[(q[i] < .30) | (q[i] > 3.2)].sum() + 2 * w[np.sign(a2[i]) != segno].sum()
            if storto > .12 and len(i) > 6 and giro < 3: male += 1; vn = np.zeros_like(P); [np.add.at(vn, T[i][:, j], fn[i]) for j in range(3)]; m = unita(vn[T[i]].sum(1)) if giro == 0 else fn[i] / (ar[i][:, None] + 1e-15); k = np.abs(m).argmax(1); nuovo[i] = accorpa(T[i], k * 2 + (np.take_along_axis(m, k[:, None], 1)[:, 0] > 0), (6 + 3 * (len(i) > 60), 3, 1)[giro]) + 1000000 * (giro + 1) + l * 100
        if '--prova' in sys.argv or os.environ.get('GUARDA'): print(f'    pezze {len(np.unique(lab))}, da rifare {male}, area fuori scala {ar[(q < .30) | (q > 3.2)].sum() / ar.sum():.1%}, rovesciata {ar[np.sign(a2) != segno].sum() / ar.sum():.1%}')
        if not male: break
        lab = nuovo
    u = u * fascia; c = np.cumsum([0] + [len(z.T) for z in pezzi]); return [u[a:b] for a, b in zip(c, c[1:])]

def geometria(z, uv, specchio=False):
    """Vertici divisi lungo le cuciture; specchio = copia per l'altro lato."""
    ch = np.concatenate([z.T.reshape(-1, 1), np.round(uv.reshape(-1, 2) * 1e5)], 1); _, i, inv = np.unique(ch, axis=0, return_index=True, return_inverse=True); vi = z.T.reshape(-1)[i]; P, N, F = z.P[vi], z.N[vi], inv.reshape(-1, 3); osso = z.osso
    if specchio: P, N, F = P * SP, N * SP, F[:, ::-1]; osso = osso[:-2] + '_d'
    W = np.zeros((len(P), len(OSSA))); W[:, IX[osso]] = 1; return dict(P=P, N=N, uv=uv.reshape(-1, 2)[i], W=W, F=F)

def unisci_geo(L):
    o = np.cumsum([0] + [len(g['P']) for g in L]); return {**{k: np.concatenate([g[k] for g in L]) for k in ('P', 'N', 'uv', 'W')}, 'F': np.concatenate([g['F'] + a for g, a in zip(L, o)])}

def bagliore(liv):
    """Fuoco fatuo in fondo alle orbite: due dischetti concavi con il bordo che svanisce (trasparenza nei vertici)."""
    R = []; n = (14, 8, 6)[liv]
    for s in (1, -1):
        d = unita(V(s * .16, -.02, 1)); u = unita(np.cross([0, 1, 0], d)); v = np.cross(d, u); c = V(s * .0300, 1.6895, .0560); P, C, F = [c], [.95], [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
        for k, (r, z, al) in enumerate(((.0042, .0008, .70), (.0090, .0035, .22), (.0150, .0090, 0.))):
            for i in range(n): a = 2 * np.pi * i / n; P.append(c + (u * np.cos(a) + v * np.sin(a) * .85) * r + d * z); C.append(al)
            if k: o = 1 + (k - 1) * n; F += [(o + i, o + n + i, o + n + (i + 1) % n) for i in range(n)] + [(o + i, o + n + (i + 1) % n, o + (i + 1) % n) for i in range(n)]
        P = np.array(P); W = np.zeros((len(P), len(OSSA))); W[:, IX['testa']] = 1; R.append(dict(P=P, N=np.tile(d, (len(P), 1)), uv=np.zeros((len(P), 2)), W=W, F=np.array(F), A=np.array(C)))
    return {**unisci_geo(R), 'A': np.concatenate([g['A'] for g in R])}

# ---------------------------------------------------------------- posa: braccia e gambe con cinematica inversa
def terna(d, b): d = unita(np.asarray(d, float)); b = np.asarray(b, float); b = unita(b - d * (b @ d)); return np.stack([d, b, np.cross(d, b)], 1)
def piega(A, T, l1, l2, polo):
    v = T - A; D = np.linalg.norm(v); d = np.clip(D, abs(l1 - l2) * 1.05, (l1 + l2) * .998); u = v / D; a = (l1 * l1 - l2 * l2 + d * d) / (2 * d); p = np.asarray(polo, float); p = unita(p - u * (p @ u)); return A + u * a + p * np.sqrt(max(l1 * l1 - a * a, 0)), A + u * d, D - (l1 + l2)
E = lambda a: (lambda r: Rz(r[2]) @ Ry(r[1]) @ Rx(r[0]))(np.radians(np.asarray(a, float)))
SFORO = [0.]
def posa(q):
    """q: pos e rot del bacino, gradi di schiena e testa; M = polso (nel telaio del torace a riposo), L = verso della lama, K = verso del gomito, D = apertura dita, P = piede (x, y, z, tallone, giro)."""
    z = (0, 0, 0); W, P = {}, {}; x = RIP
    def osso(n, R):
        p = PADRE[n]; W[n] = R if p is None else W[p] @ R; P[n] = x[n] + np.array(q.get('pos', z), float) if p is None else P[p] + W[p] @ (x[n] - x[p])
    osso('bacino', E(q.get('rot', z)))
    for n in ('lombi', 'torace', 'collo', 'testa'): osso(n, E(q.get(n, z)))
    osso('mandibola', E((q.get('bocca', 3.), q.get('storta', 0.), 0))); ve = q.get('vento', (0, 0))
    for n, v in (('mantello1', (ve[0] * .6 - 8, 0, ve[1])), ('mantello2', (ve[0], 0, ve[1]))): osso(n, E(v))
    for l, s in (('s', 1), ('d', -1)):
        o = lambda n: n + '_' + l; osso(o('clavicola'), E(q.get('C' + l, z))); a, b, c = [o(n) for n in ('omero', 'avambraccio', 'mano')]; osso(a, np.eye(3)); To = W['torace']; T = P['torace'] + To @ (np.array(q['M' + l], float) - x['torace'])
        l1, l2 = np.linalg.norm(x[b] - x[a]), np.linalg.norm(x[c] - x[b]); g, T, sf = piega(P[a], T, l1, l2, To @ np.array(q.get('K' + l, (s * .5, -.25, -1)), float)); SFORO[0] = max(SFORO[0], sf); W[a] = minima(To @ unita(x[b] - x[a]), g - P[a]) @ To; P[b] = g; av = T - g; L = To @ np.array(q.get('L' + l, (0, 0, 1)), float)
        W[b] = terna(av, L) @ terna(x[c] - x[b], (0, 0, 1)).T; P[c] = T; lama = unita(L); f0 = x[o('dita')] - x[c]; fd = unita(av) - lama * (unita(av) @ lama) * .85; W[c] = terna(lama, fd) @ terna((0, 0, 1), f0).T
        cu = q.get('D' + l, 0.); osso(o('dita'), Rz(np.radians(cu * s))); osso(o('falangi'), Rz(np.radians(cu * 1.3 * s)))
        a, b, c = [o(n) for n in ('femore', 'tibia', 'piede')]; osso(a, np.eye(3)); f = np.array(q.get('P' + l, (0,) * 5), float); R = Ry(np.radians(f[4] + s * 8)) @ Rx(np.radians(f[3])); perno = V(x[c][0], 0, .095 if f[3] > 0 else -.05); T = perno + np.array(f[:3]) + R @ (x[c] - perno)
        l1, l2 = np.linalg.norm(x[b] - x[a]), np.linalg.norm(x[c] - x[b]); av = Ry(np.radians(f[4] + s * 14)) @ V(0, 0, 1); g, T2, sf = piega(P[a], T, l1, l2, av); SFORO[0] = max(SFORO[0], sf); W[a] = terna(g - P[a], av) @ terna(x[b] - x[a], (0, 0, 1)).T; P[b] = g; W[b] = terna(T2 - g, av) @ terna(x[c] - x[b], (0, 0, 1)).T; P[c] = T2; W[c] = R; osso(o('punta'), Rx(np.radians(-max(f[3], 0) * .85)))
        co = W['bacino'].T @ W[a]; an = np.degrees(np.arctan2(-co[2, 1] * -1, co[1, 1])); osso(o('faldaA'), E((np.clip(an * .80 - 3, -75, 4), 0, s * 4))); osso(o('faldaP'), E((np.clip(an * .75 + 3, -4, 60), 0, s * 4))); q['_' + l] = an
    av = min(q['_s'], q['_d'], 0); di = max(q['_s'], q['_d'], 0); inc = -q.get('rot', z)[0]
    for n, v in (('stoffaA1', av * .62 + inc * .5 - ve[0] * .2), ('stoffaA2', -av * .35 - ve[0] * .4), ('stoffaP1', di * .55 + ve[0] * .7 + inc * .4), ('stoffaP2', ve[0] * .8 - di * .2)): osso(n, E((v, 0, ve[1] * .6)))
    return P, W

def chiavi(tappe, t):
    from movimento import chiavi as k; return k(tappe, t)

GUARDIA = dict(pos=(0, -.040, 0), rot=(4, -8, 0), lombi=(5, -3, 1), torace=(9, -4, 2), collo=(6, 5, 0), testa=(-16, 10, 5), Ms=(.315, .935, .085), Ls=(.10, .12, 1), Md=(-.330, .960, .080), Ld=(-.12, -.42, 1), Ps=(.03, 0, .13, 0, 4), Pd=(-.03, 0, -.12, 0, -10), Ds=-14., Dd=0., bocca=4., vento=(2., 0.), Cs=(0, 0, 0), Cd=(0, 0, 0), Ks=(.5, -.25, -1), Kd=(-.5, -.25, -1), storta=0.)
scatto = lambda t, f=1.: np.sign(np.sin(f * t)) * np.abs(np.sin(f * t)) ** .5   # movimento spezzato
def andatura(t, T, v, duty, alza, tallone, larg=.0, sk=(1., 1.)):
    S = v * duty * T; q = {}
    for k, f0, s in (('Ps', 0., 1), ('Pd', .5, -1)):
        f = (t / T - f0) % 1.; z_ = 1. if s > 0 else sk[0]
        if f < duty: u = f / duty; q[k] = (s * larg, 0., S * (.5 - u), -14 * (1 - gradino(0, .16, u)) + tallone * gradino(.55, 1.05, u), 0.)   # in appoggio arretra alla velocita' del corpo
        else:
            u = (f - duty) / (1 - duty); m = -S / duty * (1 - duty) * .55; h = u; zz = (2*h**3 - 3*h*h + 1) * -S / 2 + (h**3 - 2*h*h + h) * m + (3*h*h - 2*h**3) * S / 2 + (h**3 - h*h) * m; q[k] = (s * (larg + .02 * np.sin(np.pi * u)), alza * z_ * np.sin(np.pi * u ** .85) ** 1.2, zz, tallone * (1 - gradino(0, .75, u)) + 16 * np.sin(np.pi * u) - 14 * gradino(.55, 1, u), 0.)
    return q
VP, TP, VC, TC = .95, 1.12, 3.4, .62
def fermo(t):
    w = 2 * np.pi * t / 4; s = np.sin; tic = gradino(2.0, 2.08, t) * (1 - gradino(2.3, 2.42, t)); tic2 = gradino(2.12, 2.18, t) * (1 - gradino(2.22, 2.28, t)); G_ = GUARDIA; r = s(2 * w)
    return {**G_, 'pos': (.010 * s(w), -.045 + .005 * r, 0), 'lombi': (5 + .8 * r, -3, 1 + 1.2 * s(w)), 'torace': (9 + 1.5 * r, -4 + 2 * s(w), 2), 'testa': (-16 - 1.2 * r + 5 * tic, 10 + 14 * tic - 6 * s(w), 5 + 13 * tic - 9 * tic2), 'bocca': 4 + 2 * r + 9 * tic2 + 6 * tic, 'Md': (-.330, .960 + .006 * r, .080 + .010 * s(w)), 'Ms': (.315, .935 + .006 * r, .085), 'Ds': -14 + 9 * r, 'vento': (3 + 3 * s(w + .7), 2 * s(w))}
def cammina(t):
    w = 2 * np.pi * t / TP; s, c = np.sin, np.cos; q = andatura(t, TP, VP, .60, .085, 34, .005, (.55, 1.)); j = np.sin(4 * w) * .5
    return {**GUARDIA, **q, 'pos': (.022 * s(w - .2), -.062 + .018 * c(2 * w - .5) - .008 * s(w), 0), 'rot': (6, 7 * c(w), 3.0 * s(w)), 'lombi': (6, -5 * c(w), -3 * s(w)), 'torace': (10 + 2 * s(2 * w + .6), -8 * c(w), 3 - 3 * s(w)), 'collo': (6, 3 * c(w), 0), 'testa': (-18 + 3 * s(2 * w + 1.3), 4 * c(w), 5 + 4 * s(w + .8) + j), 'bocca': 5 + 4 * s(2 * w + 1.5),
            'Ms': (.300, .945, .060 - .16 * c(w)), 'Md': (-.325, .965 + .010 * s(2 * w), .080 + .10 * c(w)), 'Ls': (.1, .15, 1), 'Ld': (-.12, -.36 + .06 * s(2 * w), 1), 'vento': (12 + 5 * s(2 * w), 4 * s(w)), 'Ds': -14.}
def corre(t):
    w = 2 * np.pi * t / TC; s, c = np.sin, np.cos; q = andatura(t, TC, VC, .36, .24, 46, -.015, (.85, 1.))
    return {**GUARDIA, **q, 'pos': (.012 * s(w), -.085 - .026 * c(2 * w - .7 * 2 + .9), 0), 'rot': (13, 11 * c(w - .5), 3 * s(w)), 'lombi': (8, -8 * c(w - .5), -2 * s(w)), 'torace': (12 + 3 * s(2 * w), -13 * c(w - .5), 0), 'collo': (3, 6 * c(w - .5), 0), 'testa': (-32 + 3 * s(2 * w + 1), 6 * c(w - .5), 4 * s(w)), 'bocca': 14 + 7 * s(2 * w + 1.5),
            'Ms': (.300, 1.06 - .05 * c(w), .13 - .24 * c(w - .3)), 'Md': (-.335, 1.04, .02 + .17 * c(w - .3)), 'Ls': (-.05, .75, 1), 'Ld': (-.25, .10, 1), 'vento': (38 + 9 * s(2 * w), 6 * s(w)), 'Ds': 0., 'Ks': (.55, -.1, -1), 'Kd': (-.7, 0, -1)}
F0 = {k: v for k, v in fermo(0.).items()}
FENDENTE = [(0, F0), (.32, dict(pos=(-.03, -.07, -.05), rot=(-2, -22, 0), lombi=(-3, -14, 0), torace=(-4, -20, -6), collo=(2, 22, 0), testa=(-6, 26, 4), Md=(-.27, 1.60, -.10), Ld=(.25, .55, -.80), Kd=(-1, .3, -.2), Ms=(.24, 1.16, .32), Ls=(-.3, .7, .6), bocca=16., Ps=(.03, 0, .13, 0, 4), vento=(-6, 0), Cd=(0, 0, -14))),
            (.40, dict(Md=(-.28, 1.62, -.06), Ps=(.03, .07, .20, 4, 4))), (.47, dict(pos=(0, -.075, .06), Md=(-.18, 1.66, .30), Ld=(-.05, .95, .40), torace=(4, 2, 0), lombi=(4, 0, 0), rot=(4, -6, 0), Ps=(.03, .03, .30, -8, 4), testa=(-10, 4, 0), collo=(4, 4, 0))),
            (.53, dict(pos=(.01, -.105, .13), rot=(9, 10, 0), lombi=(10, 10, 0), torace=(14, 18, 4), Md=(.00, 1.30, .46), Ld=(.30, -.10, .95), Ps=(.03, 0, .36, 0, 4), Pd=(-.03, 0, -.12, 22, -10), testa=(-24, -12, 0), collo=(-2, -10, 0), bocca=26., vento=(16, 0), Ms=(.34, 1.05, -.12), Cd=(0, 12, 0))),
            (.60, dict(Md=(.20, 1.02, .36), Ld=(.75, -.60, .35), torace=(18, 24, 6), pos=(.01, -.125, .14))), (.74, dict(Md=(.23, .97, .30), Ld=(.85, -.55, .15), bocca=10., vento=(6, 0))), (.92, dict(pos=(0, -.07, .07), rot=(5, 0, 0), lombi=(6, 2, 0), torace=(11, 4, 2), Md=(-.10, 1.02, .32), Ld=(.35, -.35, .9), Ps=(.03, .05, .24, 8, 4), Pd=(-.03, 0, -.12, 6, -10), testa=(-16, 4, 3), collo=(4, 0, 0), Ms=(.31, .95, .05), Cd=(0, 0, 0))), (1.12, F0)]
TIRO = [(0, F0), (.28, dict(pos=(0, -.05, -.02), rot=(0, -38, 0), lombi=(1, -14, 0), torace=(0, -16, 0), collo=(0, 26, 0), testa=(-4, 38, 0), Ms=(.52, 1.28, .26), Ls=(.10, 1, .0), Md=(.34, 1.27, .24), Ld=(.3, 1, .1), Kd=(-1, -.2, -.2), Ks=(.2, -1, -.1), Ps=(.02, 0, .17, 0, 0), Pd=(-.03, 0, -.14, 0, -45), Dd=-10., bocca=5.)),
        (.45, dict(Ms=(.64, 1.44, .22), Md=(.42, 1.42, .19), Cs=(0, 0, 4))), (.80, dict(Md=(.055, 1.485, .150), Kd=(-1, .15, -.5), torace=(-3, -20, 0), Cd=(0, -14, 0), testa=(-3, 41, -5), bocca=2.)), (.98, dict(Md=(.045, 1.487, .150))), (1.02, dict(Md=(-.10, 1.50, .06), Dd=-42., Ms=(.66, 1.42, .23), Ls=(.10, .96, .25), bocca=14., vento=(-5, 0), torace=(-5, -24, 0))), (1.14, dict(Md=(-.16, 1.47, .02), Ls=(.1, .9, .42))), (1.55, F0)]
SCUDATA = [(0, F0), (.26, dict(pos=(.01, -.09, -.07), rot=(4, 16, 0), lombi=(6, 10, 0), torace=(10, 14, 0), collo=(2, -14, 0), testa=(-18, -20, 0), Ms=(.06, 1.24, .27), Ls=(.15, 1, .1), Ks=(1, -.4, .1), Md=(-.34, 1.0, -.05), bocca=8., Ps=(.03, .03, .13, 6, 4))), (.36, dict(Ps=(.03, .05, .26, -6, 4))), (.44, dict(pos=(.02, -.085, .17), rot=(8, -16, 0), lombi=(8, -10, 0), torace=(10, -16, 0), collo=(0, 14, 0), testa=(-22, 20, 0), Ms=(.10, 1.33, .42), Ls=(.10, 1, -.50), bocca=24., Ps=(.03, 0, .38, 0, 4), Pd=(-.03, 0, -.12, 26, -10), vento=(18, 0))), (.56, dict(pos=(.02, -.09, .18), Ms=(.10, 1.32, .41))), (.76, dict(pos=(0, -.06, .08), rot=(5, -8, 0), torace=(9, -5, 0), lombi=(6, -4, 0), Ms=(.22, 1.10, .28), Ls=(.1, .8, .6), Ps=(.03, .05, .24, 8, 4), Pd=(-.03, 0, -.12, 4, -10), bocca=6.)), (.95, F0)]
PARATA = [(0, F0), (.18, dict(pos=(0, -.12, -.03), rot=(6, -14, 0), lombi=(8, -6, 0), torace=(10, -8, 0), collo=(4, 10, 0), testa=(-20, 16, 0), Ms=(.06, 1.33, .33), Ls=(.12, 1, -.42), Ks=(1, -.4, .1), Md=(-.36, .98, -.02))), (.80, dict(pos=(0, -.125, -.03))), (1.0, F0)]
COLPO = [(0, F0), (.08, dict(pos=(.02, -.07, -.08), rot=(-6, 10, 3), lombi=(-8, 8, 0), torace=(-10, 14, -6), collo=(-10, 10, 0), testa=(-24, 18, 16), bocca=30., storta=7., Ms=(.40, 1.05, .12), Md=(-.42, 1.02, .02), Ps=(.03, 0, .13, -10, 4), vento=(-14, 6))), (.20, dict(pos=(.01, -.08, -.06), torace=(14, 4, 4), lombi=(8, 2, 0), collo=(12, -4, 0), testa=(4, -8, -10), bocca=12., storta=-3.)), (.45, F0)]
ANIM = {'fermo': (4., fermo), 'cammina': (TP, cammina), 'corre': (TC, corre), 'attacca1': (1.12, lambda t: chiavi(FENDENTE, t)), 'attacca2': (1.55, lambda t: chiavi(TIRO, t)), 'attacca3': (.95, lambda t: chiavi(SCUDATA, t)), 'parata': (1., lambda t: chiavi(PARATA, t)), 'colpito': (.45, lambda t: chiavi(COLPO, t))}
CICLI = {'fermo', 'cammina', 'corre'}

# --- crollo: ogni osso cade per conto suo e resta un mucchio
CENTRO = {n: RIP[n] for n in IX}
for l in ('_s', '_d'):
    for a, b in (('omero', 'avambraccio'), ('avambraccio', 'mano'), ('mano', 'falangi'), ('femore', 'tibia'), ('tibia', 'piede')): CENTRO[a + l] = (RIP[a + l] + RIP[b + l]) / 2
    CENTRO['piede' + l] = RIP['piede' + l] * V(1, 0, 1) + V(0, .03, .04); CENTRO['clavicola' + l] = V(np.sign(RIP['omero' + l][0]) * .12, 1.40, -.06)
CENTRO['testa'] = V(0, 1.70, .010); CENTRO['torace'] = V(0, 1.30, .01); CENTRO['bacino'] = V(0, .95, 0)
def sdraiato(n, figlio, giro, rollio=0.): d = unita(RIP[figlio] - RIP[n]); return Ry(np.radians(giro)) @ Rx(np.radians(rollio)) @ minima(d, V(1, 0, 0))
def piatto(n, figlio, giro):
    """Braccio o mano di piatto a terra: cosi' spada, arco e scudo restano appoggiati e non entrano nel terreno."""
    R = Rz(np.pi / 2 * (1 if n.endswith('_s') else -1)); v = unita(R @ unita(RIP[figlio] - RIP[n])); return Ry(np.radians(giro)) @ minima(v, unita(v * V(1, 0, 1))) @ R
def mucchio():
    """Riposo finale: {osso: (centro nel mondo, rotazione, partenza)}."""
    M = dict(bacino=((.02, .105, -.10), E((-14, 12, 4)), .16), lombi=((-.03, .060, -.02), E((70, 20, 0)), .17), torace=((-.05, .150, .17), E((78, -22, 8)), .13), collo=((.10, .040, .30), E((82, 50, 0)), .16), testa=((.24, .098, .47), E((-6, 34, 62)), .20))
    for l, s in (('_s', 1), ('_d', -1)):
        k = 0 if s > 0 else 1; M['clavicola' + l] = (((.20, .075, .10), (-.26, .070, .26))[k], E(((70, 30, 20), (84, -50, -10))[k]), .17); M['omero' + l] = (((.40, .035, .20), (-.40, .035, .08))[k], sdraiato('omero' + l, 'avambraccio' + l, (35, 200)[k], 30), .15); M['avambraccio' + l] = (((.50, .040, .00), (-.52, .042, .30))[k], piatto('avambraccio' + l, 'mano' + l, (35, -20)[k]), .19)
        M['mano' + l] = (((.62, .034, -.20), (-.46, .034, .52))[k], piatto('mano' + l, 'falangi' + l, (60, -48)[k]), .22); M['femore' + l] = (((.24, .050, -.22), (-.27, .050, -.16))[k], sdraiato('femore' + l, 'tibia' + l, (20, 150)[k]), .10); M['tibia' + l] = (((.20, .045, -.42), (-.20, .045, -.38))[k], sdraiato('tibia' + l, 'piede' + l, (165, 15)[k], 20), .06); M['piede' + l] = (((.14, .035, .02), (-.17, .035, -.02))[k], E(((0, 26, 0), (0, -34, 0))[k]), .02)
    return {n: (np.array(a, float), R, t) for n, (a, R, t) in M.items()}
MU = mucchio(); LIBERI = list(MU)
def slerp(A, B, u):
    R = A.T @ B; c = np.clip((np.trace(R) - 1) / 2, -1, 1); a = np.arccos(c)
    if a < 1e-4: return A
    if a > 3.12: from movimento import _lerp; return _lerp(A, B, u)
    k = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]) / (2 * np.sin(a)); K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]); return A @ (np.eye(3) + np.sin(a * u) * K + (1 - np.cos(a * u)) * K @ K)
FLOSCI = {'stoffaA1': (-78, 0, 6), 'stoffaA2': (-10, 0, 0), 'stoffaP1': (92, 0, -5), 'stoffaP2': (12, 0, 0), 'mantello1': (-6, 0, 0), 'mantello2': (-24, 0, 0), 'faldaA_s': (-62, 0, 16), 'faldaA_d': (-66, 0, -16), 'faldaP_s': (64, 0, 14), 'faldaP_d': (60, 0, -14), 'mandibola': (22, 6, 0)}
def monta(cW, cP, fl, P0, W0):
    """Da ossa libere (rotazione e centro) a posizioni e rotazioni di tutte; fl = quanto le stoffe sono afflosciate."""
    P, W = {}, {}
    for n, p in [(o[0], o[1]) for o in OSSA]:
        if n in cW: W[n] = cW[n]; P[n] = cP[n] - W[n] @ (CENTRO[n] - RIP[n])
        else: R = W0[p].T @ W0[n]; R = slerp(R, E(FLOSCI[n]), fl) if n in FLOSCI else R; W[n] = W[p] @ R; P[n] = P[p] + W[p] @ (RIP[n] - RIP[p])
    return P, W
def morte(t):
    tr = chiavi([(0, F0), (.16, dict(pos=(0, -.10, -.03), torace=(-6, 6, -4), testa=(-22, 12, 14), bocca=28., Ms=(.36, 1.05, .1), Md=(-.38, 1.06, .1)))], t); P0, W0 = posa(tr); cW, cP = {}, {}
    for n, (cf, Rf, t0) in MU.items():
        c0 = P0[n] + W0[n] @ (CENTRO[n] - RIP[n]); ta = max(t - t0, 0); h = max(c0[1] - cf[1], .02); tf = np.sqrt(h / 5.6) + .02; u = np.clip(ta / (tf * 1.15), 0, 1); u = u * u * (3 - 2 * u); y = max(c0[1] - 5.6 * max(ta - .02, 0) ** 2, cf[1]); dopo = ta - tf
        if dopo > 0: y = cf[1] + .075 * min(h, 1) * abs(np.sin(np.pi * dopo / .17)) * max(0, 1 - dopo / .36) ** 1.5
        c = c0 + (cf - c0) * u; c[1] = y; cP[n] = c; cW[n] = slerp(W0[n], Rf, u) @ Ry(.12 * np.sin(dopo * 26) * max(0, 1 - dopo / .3) if dopo > 0 else 0.)
    return monta(cW, cP, gradino(.2, .75, t), P0, W0)
PARTE = dict(piede=.30, tibia=.42, femore=.55, bacino=.68, lombi=.82, torace=.92, clavicola=1.05, collo=1.22, omero=1.15, avambraccio=1.28, mano=1.40, testa=1.50)
def rialza(t):
    q = chiavi([(0, dict(F0, pos=(0, -.10, -.02), torace=(20, -4, 2), testa=(10, 6, 10))), (2.05, dict(pos=(0, -.08, -.02))), (2.25, dict(torace=(-6, 0, -3), testa=(-34, 4, -8), bocca=30., Ms=(.40, 1.02, .14), Md=(-.42, 1.02, .12))), (2.45, dict(testa=(-30, 14, 10), bocca=24.)), (2.8, F0)], t); P0, W0 = posa(q); cW, cP = {}, {}
    for n, (cf, Rf, _) in MU.items():
        t0 = PARTE[n.split('_')[0]] + (.05 if n.endswith('_d') else 0); u = np.clip((t - t0) / .50, 0, 1); u = u * u * (3 - 2 * u); c1 = P0[n] + W0[n] @ (CENTRO[n] - RIP[n]); tre = gradino(.05, .25, t) * (u < .01) * .006; k = hash_(n); c = cf + (c1 - cf) * u + V(np.sin(t * 61 + k), abs(np.sin(t * 53 + k * 2)), np.sin(t * 47 + k * 3)) * tre + V(np.sin(k * 5), .4, np.cos(k * 5)) * .10 * np.sin(np.pi * u); cP[n] = c; cW[n] = slerp(Rf, W0[n], min(u * 1.0, 1.))
    return monta(cW, cP, 1 - gradino(.7, 1.5, t), P0, W0)
hash_ = lambda n: sum(map(ord, n)) % 17
def cuoci_anim(fps=30):
    R = {}
    for n, (d, f) in {**{k: (d, (lambda f: lambda t: posa(f(t)))(f)) for k, (d, f) in ANIM.items()}, 'morte': (1.5, morte), 'rialza': (2.8, rialza)}.items():
        SFORO[0] = -9; N = round(d * fps); t = np.linspace(0, d, N + 1); lib = n in ('morte', 'rialza'); PP, QQ, basso = [], [], 9.
        for x in t:
            P, W = f(0. if n in CICLI and x == d else x); basso = min(basso, min(v[1] for v in P.values())); PP.append([P[o] if p is None else W[p].T @ (P[o] - P[p]) for o, p, _ in OSSA]); QQ.append([quat(W[o] if p is None else W[p].T @ W[o]) for o, p, _ in OSSA])
        PP, QQ = np.array(PP, np.float32), np.array(QQ)
        for i in range(1, len(QQ)): QQ[i][(QQ[i] * QQ[i - 1]).sum(1) < 0] *= -1
        R[n] = (t.astype(np.float32), PP if lib else PP[:, :1], QQ.astype(np.float32)); print(f'  {n}: {d:.2f} s, arto piu teso di {max(SFORO[0], 0) * 1000:.0f} mm, giuntura piu bassa {basso:.3f}')
    return R

def tiro_arco():
    """Corda che si tende e freccia: spostamento della corda (nel telaio della mano sinistra) e quanto e' tesa a ogni fotogramma di attacca2."""
    base = PALMO + V(0, .110, 0); presa = PALMO * SP
    def mano(t): P, W = posa(ANIM['attacca2'][1](t)); m = P['mano_d'] + W['mano_d'] @ (presa - RIP['mano_d']); return W['mano_s'].T @ (m - P['mano_s']) + RIP['mano_s']
    D = mano(.90) - base; t = np.linspace(0, ANIM['attacca2'][0], round(ANIM['attacca2'][0] * 30) + 1); w = np.array([np.clip((mano(x) - base) @ D / (D @ D), 0, 1) * (.45 <= x < .99) if x < .99 else .10 * np.sin((x - .99) * 90) * np.exp(-(x - .99) * 14) for x in t]); return base, D, t.astype(np.float32), w.astype(np.float32), ((t > .30) & (t < .99)).astype(np.float32)
def corda_arco(base):
    """Corda sottile: tre anelli, quello di mezzo si sposta con la forma 'tesa'."""
    P, F = [], []; R = .0022
    for z in (-.655, 0, .655):
        c = base + V(0, -.012 if z else 0, z)
        for i in range(3): a = 2 * np.pi * i / 3; P.append(c + V(np.cos(a), np.sin(a), 0) * R)
    for k in (0, 3): F += [q for i in range(3) for q in ((k + i, k + (i + 1) % 3, k + 3 + i), (k + (i + 1) % 3, k + 3 + (i + 1) % 3, k + 3 + i))]
    P, F = np.array(P), np.array(F); return dict(P=P, N=Q.normali(P, F), uv=np.full((len(P), 2), .5), F=F)
def freccia(D, base):
    """Freccia con cocca nell'origine, orientata come a corda tesa: asta, punta e tre penne."""
    d = unita(PALMO + V(-.012, 0, .006) - (base + D)); u = unita(np.cross(d, V(0, 0, 1))); v = np.cross(d, u); P, F = [], []
    def tubo_(a, b, ra, rb, n=5):
        o = len(P)
        for l, r_ in ((a, ra), (b, rb)): P.extend(d * l + (u * np.cos(q) + v * np.sin(q)) * r_ for q in np.arange(n) * 2 * np.pi / n)
        F.extend(x for i in range(n) for x in ((o + i, o + (i + 1) % n, o + n + i), (o + (i + 1) % n, o + n + (i + 1) % n, o + n + i)))
    tubo_(0, .74, .0036, .0034); n0 = len(F); tubo_(.735, .755, .0038, .0105, 4); tubo_(.755, .815, .0105, .0003, 4); n1 = len(F)
    for a in np.arange(3) * 2 * np.pi / 3:
        e = u * np.cos(a) + v * np.sin(a); o = len(P); P.extend((d * .02 + e * .003, d * .035 + e * .020, d * .115 + e * .016, d * .150 + e * .003)); F.extend(((o, o + 1, o + 2), (o, o + 2, o + 3), (o, o + 2, o + 1), (o, o + 3, o + 2)))
    F = np.array(F); P = np.array(P); k = np.repeat([0, 1, 2], [n0, n1 - n0, len(F) - n1]); p = P[F].reshape(-1, 3); f = np.arange(len(p)).reshape(-1, 3); return dict(P=p, N=Q.normali(p, f), uv=np.zeros((len(p), 2)), F=f, C=np.repeat(np.array([V(.17, .085, .035), V(.20, .20, .21), V(.40, .035, .02)])[k], 3, 0))

# ---------------------------------------------------------------- file .glb (corpo con ossa + accessori come nodi separati)
def scrivi(percorso, parti, accessori_, texture, anim, extra):
    from PIL import Image
    buf = bytearray(); viste, acc = [], []; f32 = lambda a: np.ascontiguousarray(a, np.float32)
    def vista(b, tgt=None):
        while len(buf) % 4: buf.append(0)
        viste.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(b), **({'target': tgt} if tgt else {}))); buf.extend(b); return len(viste) - 1
    def A(a, tipo, ct, tgt=None, mm=False):
        r = dict(bufferView=vista(a.tobytes(), tgt), componentType=ct, count=len(a), type=tipo)
        if mm: r['min'], r['max'] = np.atleast_1d(a.min(0)).tolist(), np.atleast_1d(a.max(0)).tolist()
        acc.append(r); return len(acc) - 1
    def prim(g, mat, ossa=True):
        at = dict(POSITION=A(f32(g['P']), 'VEC3', 5126, 34962, True), NORMAL=A(f32(g['N']), 'VEC3', 5126, 34962), TEXCOORD_0=A(f32(g['uv']), 'VEC2', 5126, 34962))
        if ossa: J = np.argsort(-g['W'], 1)[:, :4]; w = np.take_along_axis(g['W'], J, 1); w = w / w.sum(1, keepdims=True); at.update(JOINTS_0=A(np.ascontiguousarray(np.where(w > 0, J, 0), np.uint8), 'VEC4', 5121, 34962), WEIGHTS_0=A(f32(w), 'VEC4', 5126, 34962))
        if 'A' in g: at['COLOR_0'] = A(f32(np.concatenate([np.ones((len(g['A']), 3)), g['A'][:, None]], 1)), 'VEC4', 5126, 34962)
        if 'C' in g: at['COLOR_0'] = A(f32(g['C']), 'VEC3', 5126, 34962)
        return dict(attributes=at, indices=A(np.ascontiguousarray(g['F'].ravel(), np.uint32), 'SCALAR', 5125, 34963), material=mat)
    tx = lambda i: dict(index=i); pbr = lambda b, me=0: dict(baseColorTexture=tx(b), metallicRoughnessTexture=tx(b + 2), metallicFactor=me, roughnessFactor=1)
    mats = [dict(name='corpo', normalTexture=tx(1), occlusionTexture=tx(2), pbrMetallicRoughness=pbr(0)), dict(name='stoffa', alphaMode='MASK', alphaCutoff=.5, doubleSided=True, normalTexture=tx(1), occlusionTexture=tx(2), pbrMetallicRoughness=pbr(0)),
            dict(name='bagliore', alphaMode='BLEND', doubleSided=True, emissiveFactor=[.10, .85, .66], pbrMetallicRoughness=dict(baseColorFactor=[.02, .06, .05, 1], metallicFactor=0, roughnessFactor=.6)), dict(name='metallo', normalTexture=tx(1), occlusionTexture=tx(2), pbrMetallicRoughness=pbr(0, .75)), dict(name='accessori', normalTexture=tx(4), occlusionTexture=tx(5), pbrMetallicRoughness=pbr(3, .6)), dict(name='corda_freccia', pbrMetallicRoughness=dict(baseColorFactor=[1, 1, 1, 1], metallicFactor=0, roughnessFactor=.75))]
    no = len(OSSA); nodi = [dict(name=n, translation=(x - (RIP[p] if p else 0)).tolist()) for n, p, x in OSSA]; mesh = [dict(name='scheletro', primitives=[prim(g, i) for i, g in enumerate(parti)])]
    for i, (n, p, _) in enumerate(OSSA):
        if p: nodi[IX[p]].setdefault('children', []).append(i)
    nodi += [dict(name='scheletro_corpo', mesh=0, skin=0), dict(name='scheletro', children=[0, no], extras=extra)]
    for nome, osso, g in accessori_: g = {**g, 'P': g['P'] - RIP[osso]}; mesh.append(dict(name=nome[4:] + '_forma', primitives=[prim(g, 4, False)])); nodi[IX[osso]].setdefault('children', []).append(len(nodi)); nodi.append(dict(name=nome, mesh=len(mesh) - 1, extras=dict(accessorio=True)))
    base, D, tt, tesa, vista_f = tiro_arco(); padre = next(i for i, n in enumerate(nodi) if n['name'] == 'acc_arco'); co, fr = corda_arco(base), freccia(D, base)   # corda (forma 'tesa') e freccia, figli dell'arco
    co['C'] = np.tile(V(.58, .50, .36), (len(co['P']), 1)); pc = prim({**co, 'P': co['P'] - RIP['mano_s']}, 5, False); sp = np.zeros_like(co['P']); sp[3:6] = D; pc['targets'] = [dict(POSITION=A(f32(sp), 'VEC3', 5126, 34962, True))]
    mesh += [dict(name='arco_corda', primitives=[pc], weights=[0.], extras=dict(targetNames=['tesa'])), dict(name='arco_freccia', primitives=[prim(fr, 5, False)])]; nc = len(nodi); nodi[padre]['children'] = [nc, nc + 1]
    nodi += [dict(name='arco_corda', mesh=len(mesh) - 2), dict(name='arco_freccia', mesh=len(mesh) - 1, translation=(base - RIP['mano_s']).tolist(), scale=[.001] * 3)]
    ims, txs = [], []
    for n, im in texture: b = io.BytesIO(); Image.fromarray(im).save(b, 'PNG'); ims.append(dict(name=n, mimeType='image/png', bufferView=vista(b.getvalue()))); txs.append(dict(source=len(ims) - 1, sampler=0))
    inv = np.tile(np.eye(4), (no, 1, 1)); inv[:, 3, :3] = [-o[2] for o in OSSA]; an = []
    for n, (t, p, q) in (anim or {}).items():
        ti = A(f32(t), 'SCALAR', 5126, None, True); s, ch = [], []
        for i in range(p.shape[1]): ch.append(dict(sampler=len(s), target=dict(node=i, path='translation'))); s.append(dict(input=ti, output=A(f32(p[:, i]), 'VEC3', 5126), interpolation='LINEAR'))
        for i in range(no): ch.append(dict(sampler=len(s), target=dict(node=i, path='rotation'))); s.append(dict(input=ti, output=A(f32(q[:, i]), 'VEC4', 5126), interpolation='LINEAR'))
        if n == 'attacca2':
            ti = A(tt, 'SCALAR', 5126, None, True); k = np.maximum(vista_f, .001)[:, None] * np.ones(3)
            for nodo_, via, dati, tp in ((nc, 'weights', tesa, 'SCALAR'), (nc + 1, 'translation', base - RIP['mano_s'] + D * np.maximum(tesa, 0)[:, None], 'VEC3'), (nc + 1, 'scale', k, 'VEC3')): ch.append(dict(sampler=len(s), target=dict(node=nodo_, path=via))); s.append(dict(input=ti, output=A(f32(dati), tp, 5126), interpolation='LINEAR'))
        an.append(dict(name=n, samplers=s, channels=ch))
    j = dict(asset=dict(version='2.0', generator='Vaelora art/sorgenti/mostri/scheletro.py'), scene=0, scenes=[dict(nodes=[no + 1])], nodes=nodi, meshes=mesh, materials=mats, skins=[dict(joints=list(range(no)), skeleton=0, inverseBindMatrices=A(f32(inv.reshape(no, 16)), 'MAT4', 5126))], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)], textures=txs, images=ims, accessors=acc, bufferViews=viste)
    if an: j['animations'] = an
    while len(buf) % 4: buf.append(0)
    j['buffers'] = [dict(byteLength=len(buf))]; js = json.dumps(j).encode(); js += b' ' * (-len(js) % 4); open(percorso, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(buf)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(buf), b'BIN\0') + buf)

TEX = [(1024, 1024), (512, 256), (256, 256)]
def crea():
    t0 = time.time(); prova = '--prova' in sys.argv; liv = next(([int(x) for x in a[10:].split(',')] for a in sys.argv if a.startswith('--livelli=')), [0] if prova else [0, 1, 2]); byte = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)
    corpo = [cranio(), mandibola(), vertebre('collo', 'collo', np.linspace(1.485, 1.625, 6), (.0170, .0165, .0090, .0085), (.026, .018), (270, 120, 40)), vertebre('dorsali', 'torace', np.linspace(1.165, 1.455, 11), (.0215, .0165, .0110, .0095), (.036, .034), (450, 200, 80)), vertebre('lombari', 'lombi', np.linspace(1.015, 1.132, 4), (.0260, .0225, .0130, .0115), (.034, .034), (230, 100, 40)), gabbia(), bacino(), elmo(), cresta(), corda(), nodo()] + cinghie() + braccio() + gamba(); armi = accessori(); tutti = corpo
    for z in corpo + armi: z.scolpisci()
    print(f'volumi: {sum(len(z.T0) for z in corpo + armi)} triangoli fitti, {time.time()-t0:.0f} s'); anim = cuoci_anim(); grezzi = tempfile.mkdtemp()
    for l in liv:
        L, La = TEX[l]; suf = '' if l == 0 else f'_l{l}'
        corpo = [z for z in tutti if z.tri[l]]
        for z in corpo + armi:
            rado = getattr(z, 'rado', None) if l == 2 else None; z.P, z.T = Q.semplifica(*(rado or (z.P0, z.T0)), z.tri[l], [])
            z.P = aderisci(z.P, z.cam); z.N = Q.normali(z.P, z.T)
        uv = svolgi_pezzi(corpo, FASCIA - .004, (.0018, .003, .004)[l]); col, nor, orm, m = cuoci_pezzi(corpo, uv, L, corpo, l); col, nor, orm = [Q.allarga(a, m, 8) for a in (col, nor, orm)]
        v0, c, n, o = dipingi_lamelle(L); col[v0:], nor[v0:], orm[v0:] = c, n * .5 + .5, o; dv, c, al, n = dipingi_stoffe(L); dv[v0:] = False; col[dv], nor[dv], orm[dv] = c[dv], n[dv] * .5 + .5, V(.9, .94, 0)
        ua = svolgi_pezzi(armi, 1., (.002, .004, .006)[l]); ca, na, oa, ma = cuoci_pezzi(armi, ua, La, armi, l); ca, na, oa = [Q.allarga(a, ma, 8) for a in (ca, na, oa)]
        G_ = [geometria(z, u) for z, u in zip(corpo, uv)] + [geometria(z, u, True) for z, u in zip(corpo, uv) if z.doppio and not getattr(z, 'solo', False)]; ar, st = armatura(l), stoffe(l); ferro = [g for g, z in zip(G_, corpo) if z.tipo == 'metallo']; parti = [unisci_geo([g for g, z in zip(G_, corpo) if z.tipo != 'metallo'] + G_[len(corpo):]), st, bagliore(l), unisci_geo(ferro + [ar])]; acc = []
        for z, u in zip(armi, ua): destra = z.osso.endswith('_d'); z2 = z.osso; z.osso = z2[:-2] + '_s'; acc.append((z.nome, z2, geometria(z, u, destra))); z.osso = z2
        tx = [('corpo_colore', np.dstack([byte(col), byte(al)])), ('corpo_normal', byte(nor)), ('corpo_orm', byte(orm)), ('acc_colore', byte(ca)), ('acc_normal', byte(na)), ('acc_orm', byte(oa))]
        if os.environ.get('GUARDA'): from PIL import Image; [Image.fromarray(im).save(f'{os.environ["GUARDA"]}/{n_}{suf}.png') for n_, im in tx]
        nt = [len(g['F']) for g in parti]; na_ = {a[0]: len(a[2]['F']) for a in acc}; extra = dict(livello=str(l), triangoli=sum(nt), triangoliAccessori=na_, velocitaPasso=VP, velocitaCorsa=VC, colpo=dict(attacca1=.50, attacca2=1.0, attacca3=.44), accessori=[a[0] for a in acc])
        gz = f'{grezzi}/scheletro{suf}.glb'; scrivi(gz, parti, acc, tx, anim if l == 0 else None, extra); fine = f'{Q.USCITA}/scheletro{suf}.glb'
        if prova: shutil.copy(gz, fine)
        else: subprocess.run(['node', Q.RADICE + '/art/sorgenti/mostri/comprimi.mjs', gz, fine], check=True, cwd=Q.RADICE, stdout=subprocess.DEVNULL)
        print(f'  livello {l}: ossa {nt[0]}, metallo {nt[3]}, stoffa {nt[1]}, bagliore {nt[2]} = {sum(nt)}; accessori {na_}; {os.path.getsize(fine)/1e6:.2f} MB; {time.time()-t0:.0f} s')

if __name__ == '__main__': crea()
