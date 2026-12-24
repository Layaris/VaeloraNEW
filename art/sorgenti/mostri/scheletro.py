"""Scheletro (Ossuto Errante, Arciere d'Osso, Guardiano d'Osso). Ricrea tutto da zero: python3 art/sorgenti/mostri/scheletro.py
Ogni osso e' un volume studiato (teste, creste, curvature) trasformato in una rete unica, alleggerito e ricotto in texture.
Opzioni: --prova (solo il livello vicino, non compresso), --livelli=0,1,2. Assi: +Z davanti, +Y alto, +X sinistra dello scheletro."""
import sys, os, time, json, struct, io, subprocess, tempfile, shutil; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
if __name__ == '__main__' and 'SCHELETRO_FISSO' not in os.environ and shutil.which('setarch') and shutil.which('taskset') and not subprocess.run(['setarch', '-R', 'true'], capture_output=True).returncode:
    # Blender dispone le pezze di texture secondo indirizzi di memoria e processori: fissandoli, ogni costruzione esce identica al byte
    os.execvpe('setarch', ['setarch', '-R', 'taskset', '-c', str(min(os.sched_getaffinity(0))), sys.executable, *sys.argv], {**os.environ, 'SCHELETRO_FISSO': '1', 'PYTHONHASHSEED': '0'})
import numpy as np
from forma import *
import quadrupedi as Q
from movimento import quat, minima

SEME = 11; RUM, RUM2 = Rumore(SEME), Rumore(SEME + 12)
SP = V(-1, 1, 1); TE = V(0, 1.646, .016)   # TE: centro del cranio
# ---------------------------------------------------------------- giunture (lato sinistro)
G = dict(bacino=(0, .965, -.01), lombi=(0, 1.055, -.030), torace=(0, 1.17, -.045), collo=(0, 1.475, -.030), testa=(0, 1.541, -.002), mandibola=(0, 1.626, .010),
         clavicola=(.022, 1.445, .045), omero=(.178, 1.425, -.020), spallaccio=(.178, 1.425, -.020), avambraccio=(.262, 1.145, -.030), mano=(.322, .905, .000), dita=(.343, .812, .010), falangi=(.349, .772, .016),
         femore=(.092, .925, .000), tibia=(.104, .505, .016), piede=(.112, .088, -.012), punta=(.120, .028, .095),
         stoffaA1=(0, 1.010, .137), stoffaA2=(0, .875, .142), stoffaA3=(0, .740, .146), stoffaA4=(0, .605, .149), stoffaP1=(0, 1.015, -.138), stoffaP2=(0, .865, -.143), stoffaP3=(0, .715, -.148), stoffaP4=(0, .565, -.152), lembo=(-.112, 1.392, .096), faldaA=(.10, 1.000, .095), faldaP=(.10, 1.000, -.095), mantello0=(-.022, 1.445, .045), mantello1=(-.096, 1.400, -.138), mantello2=(-.060, 1.265, -.149), mantello3=(-.036, 1.125, -.143), mantello4=(-.020, .990, -.152))
CATENA = [('bacino', None), ('lombi', 'bacino'), ('torace', 'lombi'), ('collo', 'torace'), ('testa', 'collo'), ('mandibola', 'testa'), ('mantello0', 'torace'), ('mantello1', 'torace'), ('mantello2', 'mantello1'), ('mantello3', 'mantello2'), ('mantello4', 'mantello3'), ('lembo', 'mantello0'),
          ('stoffaA1', 'bacino'), ('stoffaA2', 'stoffaA1'), ('stoffaA3', 'stoffaA2'), ('stoffaA4', 'stoffaA3'), ('stoffaP1', 'bacino'), ('stoffaP2', 'stoffaP1'), ('stoffaP3', 'stoffaP2'), ('stoffaP4', 'stoffaP3'), ('faldaA', 'bacino'), ('faldaP', 'bacino'),
          ('clavicola', 'torace'), ('spallaccio', 'clavicola'), ('omero', 'clavicola'), ('avambraccio', 'omero'), ('mano', 'avambraccio'), ('dita', 'mano'), ('falangi', 'dita'),
          ('femore', 'bacino'), ('tibia', 'femore'), ('piede', 'tibia'), ('punta', 'piede')]
PARI = {'faldaA', 'faldaP', 'clavicola', 'spallaccio', 'omero', 'avambraccio', 'mano', 'dita', 'falangi', 'femore', 'tibia', 'piede', 'punta'}
OSSA = [(n + s, None if p is None else p + (s if p in PARI else ''), np.array(G[n], float) * (SP if s == '_d' else 1)) for n, p in CATENA for s in (('_s', '_d') if n in PARI else ('',))]
IX = {o[0]: i for i, o in enumerate(OSSA)}; RIP = {o[0]: o[2] for o in OSSA}; PADRE = {o[0]: o[1] for o in OSSA}
g_ = lambda k: np.array(G[k], float)
def tra(a, b, t, dx=0, dy=0, dz=0): p = g_(a) + (g_(b) - g_(a)) * t; return (p[0] + dx, p[1] + dy, p[2] + dz)

_im = unita(g_('dita') - g_('mano')); PALMO = g_('mano') + _im * .098 + V(-.021, 0, .004); PRESA = Rx(np.radians(26)); PUGNO = -23.; ACC = dict(acc_spada=PALMO, acc_ancora=PALMO, acc_arco=PALMO, acc_scudo=np.array(tra('avambraccio', 'mano', .62, .052)))

# ---------------------------------------------------------------- pezzi scolpiti
class CampoPieno(Campo):
    """Come Campo ma senza specchio: serve ai pezzi rotti da un lato solo."""
    def __init__(s, D, xs, ys, zs, dx): super().__init__(D, xs + dx, ys, zs); s.dx = dx
    def __call__(s, p): return super().__call__(p + V(s.dx, 0, 0))
class Pezzo:
    """Un osso (o un pezzo rigido): volume, griglia fitta, rete, triangoli voluti per livello. rotto = Forma aggiunta senza specchio."""
    def __init__(s, nome, osso, F, passo, tri, tipo='osso', doppio=False, denso=1., rotto=None, taglio=(1, .15, .3), grasso=0.): s.taglio, s.grasso = taglio, grasso; s.nome, s.osso, s.F, s.passo, s.tri, s.tipo, s.doppio, s.denso, s.rotto = nome, osso, F, passo, tri, tipo, doppio, denso, rotto
    def scolpisci(s):
        s.campo = getattr(s, 'campo', None); b = [s.campo[:2]] if s.campo else [Forma._scatola(z[0], z[2], 0) for z in s.F.pezzi + (s.rotto.pezzi if s.rotto else []) if z[4] > 0]; lo, hi = np.min([x[0] for x in b], 0), np.max([x[1] for x in b], 0); h = s.passo; m = 3 * h
        xs = np.arange(max(lo[0] - m, .004) if s.doppio else 0, hi[0] + m, h).astype(np.float32); ys, zs = [np.arange(lo[j] - m, hi[j] + m, h).astype(np.float32) for j in (1, 2)]
        if s.campo: xs = np.arange(lo[0] - m, hi[0] + m, h).astype(np.float32); D = s.campo[2](np.stack(np.meshgrid(xs, ys, zs, indexing='ij'), -1).astype(float)).astype(np.float32)
        else: D = s.F.griglia(xs, ys, zs, .03)
        if s.rotto and not s.campo:
            D = np.concatenate([D[:0:-1], D], 0); xs = np.concatenate([-xs[:0:-1], xs])
            for tipo, _, dati, k, op in s.rotto.pezzi: D = unisci(D, s.rotto._dist(np.stack(np.meshgrid(xs, ys, zs, indexing='ij'), -1), tipo, dati), k, op).astype(np.float32)
        for v, giu, ra in getattr(s, 'botte', []):   # ammaccature: la lamiera si sposta in dentro senza assottigliarsi
            v = unita(v); c0 = s.centro + v * V(.0885, .0995, .1115); X = np.stack(np.meshgrid(xs, ys, zs, indexing='ij'), -1); m_ = (np.abs(X - c0) < ra * 1.05).all(-1); X = X[m_].astype(float); w = X - c0; w = w - (w @ v)[:, None] * v; h_ = giu * gradino(ra, ra * .22, np.linalg.norm(w * V(1, 1.15, .9), axis=1) * (1 + .25 * (RUM(X * 40) - .5))); X = np.abs(X + v * h_[:, None]) * V(1, 0, 0) + (X + v * h_[:, None]) * V(0, 1, 1); d = np.full(len(X), 9.)
            for tipo, _, dati, k, op in s.F.pezzi: d = unisci(d, s.F._dist(X, tipo, dati), k, op)
            D[m_] = d
        if hasattr(s, 'taglia'): D = np.maximum(D, -s.taglia(np.stack(np.meshgrid(xs, ys, zs, indexing='ij'), -1).astype(float))).astype(np.float32)   # taglio netto
        if s.tipo in ('osso', 'cranio'):   # pori, solchi e scheggiature nel volume stesso
            v = np.abs(D) < .008; i = np.argwhere(v); P = np.stack([xs[i[:, 0]], ys[i[:, 1]], zs[i[:, 2]]], 1); D[v] += (RUM.nuvole(P * 55, 3) - .5) * .0026 + np.maximum(RUM2(P * 30) - .74, 0) * .008
        D = D - np.float32(s.grasso); dx = .05 - float(xs[0]) if s.rotto else 0.; s.cam = CampoPieno(D, xs, ys, zs, dx) if s.rotto else Campo(D, xs, ys, zs); P, q = rete(D, xs + dx, ys, zs)
        if s.nome in ('gabbia', 'elmo', 'elmo_alto'):   # per il livello lontano: volume un po' gonfio, senza buchi
            i = slice(None, None, 4 if s.nome == 'gabbia' else 3); Pr, qr = rete(D[i, i, i] - (.012 if s.nome == 'gabbia' else .009), (xs + dx)[i], ys[i], zs[i])
            if s.doppio or s.rotto: qr = qr[(Pr[qr][:, :, 0] > 0).all(1)]; u, inv = np.unique(qr, return_inverse=True); Pr, qr = Pr[u] - V(dx, 0, 0), inv.reshape(-1, 4)
            s.rado = (Pr, np.concatenate([qr[:, :3], qr[:, [0, 2, 3]]]))
        if s.doppio or s.rotto: q = q[(P[q][:, :, 0] > 0).all(1)]; u, inv = np.unique(q, return_inverse=True); P, q = P[u] - V(dx, 0, 0), inv.reshape(-1, 4)
        s.P0, s.T0 = getattr(s, 'mano', None) or (P, np.concatenate([q[:, :3], q[:, [0, 2, 3]]])); return s
    def oltre(s, x):
        X = x + V(s.cam.dx, 0, 0) if s.rotto else np.abs(x) * V(1, 0, 0) + x * V(0, 1, 1); lo, hi = [np.array([a[i] for a in s.cam.assi]) for i in (0, -1)]; lo = lo if s.rotto or s.doppio else np.where([1, 0, 0], -9, lo); return np.linalg.norm(np.maximum(np.maximum(lo - X, X - hi), 0), axis=1)
    def vicino(s, x):
        """Distanza dal pezzo, 9 fuori dalla sua scatola: per l'occlusione tra pezzi."""
        X = x + V(s.cam.dx, 0, 0) if s.rotto else np.abs(x) * V(1, 0, 0) + x * V(0, 1, 1); lo, hi = [np.array([a[i] for a in s.cam.assi]) for i in (0, -1)]; v = ((X > lo) & (X < hi)).all(1); d = np.full(len(x), 9.); d[v] = s.cam(x[v]) if v.any() else 9.; return d

def cranio():
    F = Forma(); c = TE; H = lambda x, y, z: tuple(c + V(x, y, z)); o = 'testa'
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
    F = Forma(); c = TE; H = lambda x, y, z: tuple(c + V(x, y + .0050, z)); o = 'mandibola'
    F.uovo(o, H(.0610, -.0225, -.004), (.0072, .0062, .0062), .006); F.tubo([(o, H(.0605, -.026, -.003), (.0050, .0062)), (o, H(.059, -.055, .000), (.0055, .0135)), (o, H(.054, -.086, .008), (.0065, .0130)), (o, H(.041, -.098, .040), (.0070, .0120)), (o, H(.022, -.104, .068), (.0075, .0120)), (o, H(0, -.106, .078), (.0080, .0130))], .012)
    F.fuso(o, H(.055, -.070, .016), H(.052, -.040, .026), (.0045, .011), (.003, .005), .010); F.uovo(o, H(0, -.112, .082), (.014, .009, .008), .012)
    for i, (x, z, w) in enumerate(((.0045, .0815, .0042), (.0130, .0790, .0043), (.0212, .0715, .0047), (.0275, .0610, .0050), (.0315, .0490, .0055), (.0345, .0365, .0057))):
        F.fuso(o, H(x, -.094, z - .003), H(x, -.0775 - .0012 * (i % 2), z), (w * .76, w * .9), (w * .95, w * .70), .0022)
    B = Forma(); B.uovo(o, H(.0130, -.082, .080), (.0052, .0105, .009), .002, -1); B.uovo(o, H(-.0275, -.077, .062), (.0060, .0050, .008), .002, -1)   # un dente perso e uno scheggiato
    return Pezzo('mandibola', o, F, .0018, (480, 200, 90), 'osso', denso=1.4, rotto=B, taglio=(0, .5, 1))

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
    F.uovo(o, (.084, .996, -.010), (.0095, .060, .066), .022, 1, [unita(V(1, -.55, .25)), unita(V(.55, 1, 0)), unita(V(-.25, 0, 1))])   # ala
    for a, b, ra, rb in (((.070, .945, -.030), (.066, 1.018, -.062), (.0100, .024), (.0075, .022)), ((.082, .945, -.006), (.104, 1.044, -.026), (.0095, .028), (.0070, .032)), ((.090, .945, .016), (.120, 1.036, .024), (.0095, .026), (.0070, .030)), ((.094, .945, .030), (.117, .996, .050), (.0095, .018), (.0070, .018))): F.fuso(o, a, b, ra, rb, .014, 1, (1, -.45, .2))   # lamina piena tra cresta e anca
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
    a = w + asse_ * .020 + lato * .024 - n * .004; b = a + asse_ * .034 + lato * .018 - n * .012; c = b + asse_ * .029 + lato * .002 - n * .017; d = c + asse_ * .020 - lato * .010 - n * .013
    P.tubo([('mano_s', tuple(a), .0070), ('mano_s', tuple((a + b) / 2), .0050), ('mano_s', tuple(b), .0070)], .003, 4); P.tubo([('mano_s', tuple(b + asse_ * .008), .0062), ('mano_s', tuple(c), .0056)], .003, 4); P.tubo([('mano_s', tuple(c + asse_ * .006), .0052), ('mano_s', tuple(d), .0032)], .003, 4)
    R += [Pezzo('palmo', 'mano_s', P, .0018, (160, 78, 32), doppio=True, denso=.8, grasso=.0008), Pezzo('dita', 'dita_s', D1, .0017, (100, 44, 14), doppio=True, denso=.8, grasso=.0008), Pezzo('falangi', 'falangi_s', D2, .0017, (100, 44, 14), doppio=True, denso=.8, grasso=.0008)]; return R

def gamba():
    R = []; F = Forma(); o = 'femore_s'; A, B = 'femore', 'tibia'
    F.uovo(o, tra(A, B, 0, .006), (.0235, .0235, .0235), .006); F.fuso(o, tra(A, B, .005, .012), tra(A, B, .075, .044, 0, -.002), .0145, .0165, .012); F.uovo(o, tra(A, B, .045, .052, 0, -.008), (.0145, .022, .018), .014); F.uovo(o, tra(A, B, .125, .024, 0, -.016), (.010, .012, .010), .012)
    F.tubo([(o, tra(A, B, .07, .046), (.0185, .0170)), (o, tra(A, B, .20, .040, 0, .008), (.0145, .0150)), (o, tra(A, B, .48, .026, 0, .016), (.0130, .0145)), (o, tra(A, B, .76, .010, 0, .012), (.0140, .0145)), (o, tra(A, B, .91, .002, 0, .002), (.0250, .0170)), (o, tra(A, B, .965, 0, 0, 0), (.0300, .0180))], .014)
    for s in (-1, 1): F.uovo(o, tra(A, B, .965, s * .0185, 0, -.008), (.0155, .0195, .0230), .010)
    F.uovo(o, tra(A, B, .985, 0, 0, -.018), (.0065, .018, .016), .006, -1); F.fuso(o, tra(A, B, .938, 0, 0, .0215), tra(A, B, .985, 0, 0, .0225), (.0165, .0085), (.0065, .0055), .004); F.uovo(o, tra(A, B, .932, 0, 0, .0235), (.0150, .0100, .0075), .008)   # rotula a goccia, punta in basso, sul femore
    R.append(Pezzo('femore', o, F, .0023, (240, 104, 44), doppio=True, grasso=.0020)); F = Forma(); o = 'tibia_s'; A, B = 'tibia', 'piede'
    F.tubo([(o, tra(A, B, .035, 0, 0, -.002), (.0330, .0225)), (o, tra(A, B, .085, 0, 0, .000), (.0240, .0200)), (o, tra(A, B, .19, -.002, 0, .006), (.0145, .0175)), (o, tra(A, B, .45, -.004, 0, .008), (.0115, .0150)), (o, tra(A, B, .74, -.004, 0, .004), (.0110, .0115)), (o, tra(A, B, .92, -.004), (.0180, .0150)), (o, tra(A, B, .975, -.004), (.0210, .0165))], .012); F.uovo(o, tra(A, B, .10, 0, 0, .021), (.010, .016, .008), .012); F.uovo(o, tra(A, B, 1.0, -.022), (.007, .016, .010), .010)
    F.tubo([(o, tra(A, B, .075, .030, 0, -.016), (.0105, .0105)), (o, tra(A, B, .16, .031, 0, -.014), (.0058, .0062)), (o, tra(A, B, .55, .026, 0, -.010), (.0056, .0066)), (o, tra(A, B, .86, .021, 0, -.006), (.0064, .0074)), (o, tra(A, B, 1.02, .022, 0, -.004), (.0075, .0125))], .005)
    R.append(Pezzo('tibia', o, F, .0023, (230, 108, 44), doppio=True, grasso=.0018)); F = Forma(); T = Forma(); o = 'piede_s'; x, y, z = G['piede']
    F.uovo(o, (x, y - .012, z + .004), (.0190, .0165, .0260), .008); F.tubo([(o, (x, .0215, z - .050), (.0150, .0200)), (o, (x, .038, z - .020), (.0145, .0180)), (o, (x + .004, .052, z + .018), (.0160, .0130))], .010); F.uovo(o, (x - .010, .052, z + .038), (.0150, .0150, .0130), .006); F.uovo(o, (x + .012, .046, z + .036), (.0125, .0125, .0130), .006)
    for i, (dx, l) in enumerate(((-.026, 1.0), (-.011, 1.02), (.003, .98), (.016, .92), (.028, .84))):
        r = 1.35 if i == 0 else 1.; a = V(x + dx * .62, .048 - .003 * i, z + .052); b = V(x + dx * 1.2 + .004, .0100 if i == 0 else .0080, z + .052 + .062 * l)
        F.tubo([(o, tuple(a), .0068 * r), (o, tuple((a + b) / 2 + V(0, .004, 0)), .0046 * r), (o, tuple(b), .0074 * r)], .003, 4); c = b + V(dx * .10, -.0008, .028 * l * (1.1 if i == 0 else 1)); d = c + V(dx * .02, -.0018, .019 * l)
        T.tubo([('punta_s', tuple(b + V(0, 0, .008)), .0060 * r), ('punta_s', tuple((b + c) / 2 + V(0, .003, .003)), .0042 * r), ('punta_s', tuple(c), .0056 * r)], .003, 4); T.tubo([('punta_s', tuple(c + V(0, 0, .005)), .0050 * r), ('punta_s', tuple(d), .0036 * r)], .003, 4)
    R += [Pezzo('piede', o, F, .0021, (180, 90, 40), doppio=True, denso=.8, taglio=(0, 1, 0), grasso=.0010), Pezzo('ditapiede', 'punta_s', T, .0019, (120, 54, 22), doppio=True, denso=.8, taglio=(0, 1, 0), grasso=.0006)]; return R

def taglia_poligono(c, n, su, Q, fondo=.0):
    """Taglio a contorno spezzato: poligono nel piano perpendicolare a n, passante da parte a parte dal lato di n."""
    n = unita(V(*n)); u = unita(np.cross(V(*su), n)); v = np.cross(n, u); A = np.array(Q, float); B = np.roll(A, -1, 0)
    def d(P):
        q = P - c; x, y, z = q @ u, q @ v, q @ n; D = np.full(x.shape, 9.); den = np.zeros(x.shape, bool)
        for (ax, ay), (bx, by) in zip(A, B): t = np.clip(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1); D = np.minimum(D, np.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay))); den ^= ((ay > y) != (by > y)) & (x < (bx - ax) * (y - ay) / (by - ay + 1e-12) + ax)
        return np.maximum(np.where(den, -D, D), fondo - z)
    return d
def elmo():
    """Elmo di ferro a spicchi calato sulla fronte: bordo sottile, chiodi, puntale; a destra un colpo l'ha aperto e si vede il cranio."""
    F = Forma(); o = 'testa'; c = TE + V(0, .0150, -.0085)
    F.uovo(o, tuple(c), (.0885, .0995, .1115), .004)
    for a in (0, 36, 72, 108, 144, 180): F.tubo([(o, tuple(c + V(np.sin(np.radians(a)) * .0892 * np.cos(e), .1000 * np.sin(e), np.cos(np.radians(a)) * .1125 * np.cos(e))), .0021 if a else .0034) for e in np.radians([6, 30, 56, 82])], .0022, 5)
    F.tubo([(o, tuple(c + V(np.sin(a) * .0900, .004 - .004 * np.cos(a), np.cos(a) * .1132)), (.0036, .0052)) for a in np.linspace(0, np.pi, 13)], .002, 4, (1, 0, 1e-3))
    F.tubo([(o, tuple(c + V(np.sin(a) * .0905, .001 - .010 * np.cos(a) ** 2, np.cos(a) * .1142 + .007 * np.cos(a) ** 3)), (.0085 * np.cos(a) ** .5 + .002, .0017)) for a in np.linspace(0, np.radians(80), 8)], .002, 4, (0, .25, 1))   # visiera corta
    for a in np.radians(np.arange(9, 180, 18)): F.uovo(o, tuple(c + V(np.sin(a) * .0920, .0055 - .004 * np.cos(a), np.cos(a) * .1157)), (.0032, .0032, .0032), .001)
    F.fuso(o, tuple(c + V(0, .0955, 0)), tuple(c + V(0, .1075, -.001)), .0120, .0070, .004); F.uovo(o, tuple(c + V(0, .1135, -.002)), (.0085, .0100, .0085), .003); F.fuso(o, tuple(c + V(0, .1175, -.002)), tuple(c + V(.002, .1395, -.006)), .0050, .0024, .003)   # puntale a bocciolo
    F.uovo(o, tuple(c + V(0, -.002, 0)), (.0848, .0953, .1074), .002, -1); F.uovo(o, tuple(c + V(0, -.106, 0)), (.20, .1030, .20), .002, -1)
    p = Pezzo('elmo', o, F, .0019, (1300, 330, 110), 'metallo', denso=1.7, rotto=Forma(), taglio='sei'); p.botte, p.centro = AMMACCATURE, c
    p.taglia = taglia_poligono(tuple(c), (-.66, .50, .56), (0, 1, 0), [(-.030, -.034), (-.014, -.026), (-.004, -.052), (.004, -.024), (.020, -.030), (.030, -.012), (.052, -.008), (.030, .002), (.034, .018), (.016, .020), (.012, .046), (.002, .024), (-.012, .032), (-.018, .014), (-.040, .012), (-.026, -.004), (-.036, -.018)], .02); return p

FOGLIA = [(-.013, .000), (-.017, .013), (-.031, .015), (-.045, .027), (-.053, .047), (-.050, .070), (-.040, .053), (-.028, .044), (-.020, .046), (-.023, .064), (-.014, .086), (-.009, .096), (-.003, .087), (.003, .092), (.011, .078), (.020, .066), (.021, .046), (.029, .043), (.036, .046), (.038, .037), (.046, .035), (.041, .023), (.030, .015), (.017, .013), (.013, .000)]
def cresta():
    """Fregio di loto a fiamma: lamina di bronzo a contorno netto, bisellata; il petalo centrale ha la punta rotta e quello destro e' mozzato."""
    c = TE + V(0, .018, .1083); A = np.array(FOGLIA) * 1.06; n = len(A); B = np.roll(A, -1, 0); cur = lambda x, y: -3.2 * x * x + .12 * y - 1.1 * np.maximum(y - .045, 0) ** 2
    def dentro(x, y):
        d = np.full(np.shape(x), 9.); den = np.zeros(np.shape(x), bool)
        for (ax, ay), (bx, by) in zip(A, B): t = np.clip(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1); d = np.minimum(d, np.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay))); den ^= ((ay > y) != (by > y)) & (x < (bx - ax) * (y - ay) / (by - ay + 1e-12) + ax)
        return np.where(den, d, -d)
    alt = lambda d: .0016 + .62 * np.clip(d, 0, .0052) - .0010 * gradino(.0012, .0004, np.abs(d - .0064))
    def campo(P): x, y = P[..., 0], P[..., 1] - c[1]; z = P[..., 2] - c[2] - cur(x, y); d = dentro(x, y); return np.maximum(-d, np.abs(z) - np.where(z > 0, alt(d), .0016))
    T = unita(np.roll(A, -1, 0) - np.roll(A, 1, 0)); nn = np.stack([-T[:, 1], T[:, 0]], 1); nn *= np.sign(dentro(*(A + nn * .001).T))[:, None]; I = A.copy()
    for k in np.linspace(.0052, .0008, 12)[::-1]: q = A + nn * k; ok = dentro(*q.T) > .62 * k; I[ok] = q[ok]
    zf, zi = np.full(n, .0016), alt(np.maximum(dentro(*I.T), 0)); P = np.concatenate([np.c_[A, cur(*A.T) - .0016], np.c_[A, cur(*A.T) + zf], np.c_[I, cur(*I.T) + zi]]) + V(c[0], c[1], c[2]); or_ = triangola(A); oi = triangola(I); G_ = [(a, b, c_) for a, b, c_ in or_] + [(a + 2 * n, b + 2 * n, c_ + 2 * n) for a, b, c_ in oi]
    for i in range(n): j = (i + 1) % n; G_ += [(i, j, n + i), (j, n + j, n + i), (n + i, n + j, 2 * n + i), (n + j, 2 * n + j, 2 * n + i)]
    G_ = np.array(G_); cen = P.mean(0); fn = np.cross(P[G_[:, 1]] - P[G_[:, 0]], P[G_[:, 2]] - P[G_[:, 0]]); verso = np.zeros_like(fn); m = P[G_].mean(1); verso[:len(or_), 2] = -1; verso[len(or_):len(or_) + len(oi), 2] = 1; k = len(or_) + len(oi); i0 = np.repeat(np.arange(n), 4); verso[k:] = np.c_[-nn[i0], np.tile([0, 0, 1, 1], n)]; r = (fn * verso).sum(1) < 0; G_[r] = G_[r][:, ::-1]
    p = Pezzo('cresta', 'testa', Forma(), .0012, (len(G_), 90, 34), 'bronzo', denso=1.7, taglio=(0, 0, 1)); p.campo = (c + V(-.062, -.004, -.034), c + V(.056, .108, .022), campo); p.rotto = Forma(); p.mano = (P, G_); return p
def triangola(A):
    """Triangoli di un poligono semplice (taglio delle orecchie)."""
    idx = list(range(len(A))); cr = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); area = sum(A[i][0] * A[(i + 1) % len(A)][1] - A[(i + 1) % len(A)][0] * A[i][1] for i in range(len(A))); R = []
    if area < 0: idx.reverse()
    while len(idx) > 3:
        best = None
        for k in range(len(idx)):
            i, j, l = idx[k - 1], idx[k], idx[(k + 1) % len(idx)]; a, b, c = A[i], A[j], A[l]
            if cr(a, b, c) <= 1e-12 or any(cr(a, b, A[m]) >= 0 and cr(b, c, A[m]) >= 0 and cr(c, a, A[m]) >= 0 for m in idx if m not in (i, j, l)): continue
            q = cr(a, b, c) / (np.sum((a - b) ** 2) + np.sum((b - c) ** 2) + np.sum((c - a) ** 2))
            if best is None or q > best[0]: best = (q, k, (i, j, l))
        if best is None: break
        R.append(best[2]); idx.pop(best[1])
    return R + [tuple(idx[:3])]

def guscio_elmo(z, l):
    """Calotta leggera per i livelli lontani: raggi dal centro che cercano la superficie vera, con lo squarcio lasciato aperto; piu' puntale, nasale e guanciale."""
    alto = z.nome == 'elmo_alto'; c = TE + V(0, .012, -.014); n = (0, 20, 12)[l]; quote = ((.004, .016, .040, .070, .090) if l == 1 else (.004, .034, .076)) if not alto else ((.002, .030, .062, .100, .145, .185) if l == 1 else (.002, .055, .115, .170)); P, F = [], []
    for y in quote:
        for i in range(n):
            a = 2 * np.pi * (i + .5) / n; d = V(np.sin(a), 0, np.cos(a)); o = c + V(0, y, -.10 * (max(y - .06, 0) / .145) ** 1.5 * .34 if alto else 0); t = np.linspace(.17, .002, 340); x = o + d * t[:, None]; v = np.nonzero(z.cam(x) < 0)[0]; ok = len(v) and t[v[0]] > .55 * (np.interp(y, [0, .08, .17], [.088, .062, .015]) if alto else .088 * np.sqrt(max(1 - (y / .102) ** 2, .02))); P.append(np.r_[x[v[0]], t[v[0]]] if ok else np.r_[o, -1.])
        k = P[-n:]; el = [1 / np.hypot(np.sin(2 * np.pi * (i + .5) / n) / .0885, np.cos(2 * np.pi * (i + .5) / n) / .112) for i in range(n)]; me = np.median([q[3] / e for q, e in zip(k, el) if q[3] > 0])
        for i in range(n):   # dove manca il ferro il vertice resta sulla forma dell'elmo: si tolgono solo le facce dentro lo squarcio
            if k[i][3] < 0: a = 2 * np.pi * (i + .5) / n; P[len(P) - n + i] = np.r_[k[i][:3] + V(np.sin(a), 0, np.cos(a)) * me * el[i], -1.]
    P = np.array(P)[:, :3]; m = len(quote); ap = len(P); P = np.vstack([P, c + (V(0, .205, -.034) if alto else V(0, .102, 0))])
    for j in range(m):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n; F += [(a, b, b + n), (a, b + n, a + n)] if j < m - 1 else [(a, b, ap)]
    if l == 1: F = [t for t in F if z.cam(P[list(t)].mean(0, keepdims=True))[0] < .0075]
    P = list(P)
    def cono(b, r, p): k = len(P); P.extend([b + V(np.cos(q), 0, np.sin(q)) * r for q in (0, 1.57, 3.14, 4.71)] + [p]); F.extend([(k + (i + 1) % 4, k + i, k + 4) for i in range(4)])
    def lastra(q): k = len(P); P.extend(list(q) + [x * 1. for x in q]); F.extend([(k, k + 1, k + 2), (k, k + 2, k + 3), (k + 6, k + 5, k + 4), (k + 7, k + 6, k + 4)])
    if alto: lastra([c + V(-.0085, .020, .116), c + V(-.0045, -.045, .120), c + V(.0045, -.045, .120), c + V(.0085, .020, .116)]); lastra([c + V(.086, .010, .055), c + V(.086, .010, .002), c + V(.081, -.070, .018), c + V(.078, -.076, .050)])
    else: cono(c + V(0, .0975, -.001), .0085, c + V(.002, .1395, -.006))
    P = np.array(P); F = np.array(F); u, inv = np.unique(F, return_inverse=True); return P[u], inv.reshape(-1, 3)
def guscio_scudo(z, l):
    """Scudo per i livelli lontani: contorno vero (con le rotture) e due facce bombate."""
    o = ACC['acc_scudo']; n = (0, 22, 14)[l]; c = z.cam; an = np.arange(n) * 2 * np.pi / n + .1; P, F = [], []; R = np.linspace(.31, .05, 260); giri = (1., .55) if l == 1 else (1.,); xs = np.linspace(.085, -.085, 170)
    def lungo(y, zz, verso):
        x = np.stack([o[0] + xs[::verso], np.full(170, y), np.full(170, zz)], 1); v = np.nonzero(c(x) < 0)[0]; return x[v[0], 0] if len(v) else None
    bordo = []
    for a in an:
        for q in R:
            y, zz = o[1] + q * np.cos(a), o[2] + q * .82 * np.sin(a); x = lungo(y, zz, 1)
            if x is not None: break
        bordo.append(q)
    for verso in (1, -1):
        k0 = len(P)
        for g in giri:
            for a, q in zip(an, bordo): y, zz = o[1] + q * g * .985 * np.cos(a), o[2] + q * g * .985 * .82 * np.sin(a); x = lungo(y, zz, verso); P.append(V(o[0] if x is None else x, y, zz))
        k = len(P); x = lungo(o[1], o[2], verso); P.append(V(x if x is not None else o[0], o[1], o[2]))
        for i in range(n):
            j = (i + 1) % n
            for g in range(len(giri) - 1): F += [(k0 + g * n + i, k0 + g * n + j, k0 + (g + 1) * n + j), (k0 + g * n + i, k0 + (g + 1) * n + j, k0 + (g + 1) * n + i)]
            g = len(giri) - 1; F.append((k0 + g * n + i, k0 + g * n + j, k))
        if verso > 0: m = k + 1
    for i in range(n): j = (i + 1) % n; F += [(i, j, m + j), (i, m + j, m + i)]
    P, F = np.array(P), np.array(F); q = P[F]; nn = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); m_ = q.mean(1); v = np.where((np.abs(nn[:, :1]) > np.linalg.norm(nn, axis=1)[:, None] * .5), np.sign(m_[:, :1] - o[0] - .004) * V(1, 0, 0), m_ - o); F2 = np.arange(len(F)); half = len(F) - 2 * n
    v[:half // 2] = V(1, 0, 0); v[half // 2:half] = V(-1, 0, 0); r_ = (nn * v).sum(1) < 0; F[r_] = F[r_][:, ::-1]; return P, F
GUSCI = {'elmo': guscio_elmo, 'elmo_alto': guscio_elmo, 'acc_scudo': guscio_scudo}
def elmo_alto():
    """Elmo della cripta: alto e appuntito, a fasce, con nasale e guanciali; la punta e' piegata e un guanciale manca."""
    F = Forma(); o = 'testa'; c = TE + V(0, .012, -.014); su = lambda k: [(o, tuple(c + V(.0, y, z)), (rx - k, rz - k)) for y, z, rx, rz in ((.000, .0015, .0895, .1140), (.040, .000, .0840, .1050), (.080, -.004, .0660, .0800), (.125, -.010, .0400, .0470), (.170, -.019, .0170, .0200), (.205, -.034, .0050, .0060))]
    F.tubo(su(0), .003, 7)
    for y, rx, rz, z in ((.006, .0905, .1150, .0015), (.060, .0765, .0940, -.002), (.108, .0520, .0615, -.0075)): F.tubo([(o, tuple(c + V(np.sin(a) * rx, y, z + np.cos(a) * rz)), (.0030, .0058)) for a in np.linspace(0, np.pi, 13)], .002, 4, (1, 0, 1e-3))
    F.tubo([(o, tuple(c + V(0, y, z)), (.0050, .0030)) for y, z in ((.150, .022), (.108, .056), (.060, .094), (.010, .117))], .003, 5); F.fuso(o, tuple(c + V(0, .010, .117)), tuple(c + V(0, -.045, .121)), (.0085, .0026), (.0048, .0022), .003)   # costa e nasale
    F.tubo(su(.0062)[:5], .002, 7); t = F.pezzi.pop(); F.pezzi.append((t[0], t[1], t[2], .002, -1)); F.uovo(o, tuple(c + V(0, -.106, 0)), (.20, .1030, .20), .002, -1)
    F.fuso(o, tuple(c + V(0, .010, .117)), tuple(c + V(0, -.045, .121)), (.0085, .0026), (.0048, .0022), .003); B = Forma(); q = [unita(V(1, .10, -.22)), unita(V(-.10, 1, 0)), unita(V(.22, 0, 1))]; B.uovo(o, tuple(c + V(.0865, -.034, .030)), (.0026, .050, .030), .003, 1, q); B.uovo(o, tuple(c + V(.082, -.078, .068)), (.010, .030, .020), .002, -1)
    p = Pezzo('elmo_alto', o, F, .0021, (760, 300, 100), 'metallo', denso=1.4, rotto=B, taglio='sei'); p.taglia = taglia_poligono(tuple(c + V(0, .055, 0)), (-.80, .20, -.35), (0, 1, 0), [(-.022, -.070), (-.012, -.030), (-.020, -.008), (-.004, .004), (-.008, .034), (.004, .010), (.014, -.006), (.010, -.034), (.020, -.070)], .01); return p

def corda():
    """Corda ritorta alla vita, con un nodo davanti."""
    F = Forma(); n = 44
    for f in (0, np.pi):
        P = []
        for i in range(n + 1):
            a = np.pi * i / n; t = a * 13 + f; e = V(np.sin(a), 0, np.cos(a) * .82); P.append(('bacino', tuple(V(0, 1.012 - .012 * np.cos(a), -.004) + e * (.137 + .0075 * np.cos(t)) + V(0, .0085 * np.sin(t), 0)), .0092))
        F.tubo(P, .002, 2)
    return Pezzo('corda', 'bacino', F, .0024, (420, 130, 40), 'corda', denso=.7, taglio=(0, 1, 0))

def nodo():
    F = Forma(); o = 'bacino'; F.uovo(o, (0, .996, .156), (.026, .017, .014), .006); F.tubo([(o, (.000, 1.000, .158), (.010, .008)), (o, (.020, 1.010, .158), (.010, .007)), (o, (.029, .998, .156), (.009, .007)), (o, (.018, .988, .158), (.009, .007))], .004, 5)
    F.tubo([(o, (.008, .990, .160), (.0085, .0065)), (o, (.020, .940, .164), (.0080, .0060)), (o, (.026, .885, .163), (.0075, .0060)), (o, (.027, .868, .163), (.0120, .0105)), (o, (.029, .835, .163), (.0105, .0085)), (o, (.030, .822, .163), (.0040, .0040))], .004, 6)
    return Pezzo('nodo', o, F, .0020, (200, 70, 24), 'corda', denso=.7, taglio=(0, 0, 1))

def accessori():
    """Armi: spada nella destra, arco nella sinistra, scudo sull'avambraccio sinistro. Modellate a sinistra e poi portate al posto giusto."""
    R = []; imp = unita(g_('dita') - g_('mano')); pal = (g_('mano') + imp * .098 + V(-.021, 0, .004)); F = Forma(); x, y, z = pal; o = 'mano_s'
    F.fuso(o, (x, y, z - .085), (x, y, z + .062), (.0125, .0145), (.0120, .0145), .004)
    for i in range(8): a = z - .078 + i * .0175; F.tubo([(o, (x + .0135 * np.cos(t), y + .0160 * np.sin(t), a + .010 * t / 6.28), .0026) for t in np.linspace(0, 6.28, 7)], .003, 2)
    F.uovo(o, (x, y, z - .097), (.017, .020, .014), .006); F.tubo([(o, (x, y - .052, z + .075), (.010, .008)), (o, (x, y - .025, z + .068), (.013, .008)), (o, (x, y + .025, z + .068), (.013, .008)), (o, (x, y + .052, z + .075), (.010, .008))], .006, 5)
    F.tubo([(o, (x, y, z + .06), (.0065, .0225)), (o, (x, y, z + .25), (.0058, .0235)), (o, (x, y + .004, z + .45), (.0052, .0270)), (o, (x, y + .012, z + .62), (.0046, .0330)), (o, (x, y + .030, z + .72), (.0038, .0230)), (o, (x, y + .052, z + .80), (.0015, .0040))], .002, 6, (1, 0, 0))
    F.fuso(o, (x + .0075, y + .003, z + .09), (x + .0065, y + .006, z + .55), (.0028, .0045), (.0024, .0045), .002, -1, (1, 0, 0))
    for dz, r in ((.19, .010), (.305, .018), (.345, .009), (.47, .013), (.565, .021), (.625, .010), (.70, .012)): F.uovo(o, (x, y - .0285 - .004 * (dz > .4) - .004 * (dz > .55), z + dz), (.02, r * .85, r * .8), .0015, -1)   # tacche sul filo
    F.fuso(o, (x - .02, y - .012, z + .800), (x + .02, y + .010, z + .775), (.0125, .0125), (.0125, .0125), .001, -1)   # punta spezzata
    R.append(Pezzo('acc_spada', 'mano_d', F, .0020, (640, 230, 90), 'arma', doppio=True, denso=1.5, taglio=(1, 0, 0))); F = Forma()
    # ancora spezzata: fusto corroso con l'anello in fondo, una marra intera dalla parte del taglio, l'altra mozza
    F.tubo([(o, (x + a, y + b, z + c_), (r_, r_ * 1.12)) for a, b, c_, r_ in ((0, 0, -.115, .0125), (0, 0, .080, .0125), (.001, .002, .22, .0150), (-.001, 0, .38, .0158), (.001, -.002, .52, .0180), (0, -.004, .590, .0225))], .006, 6)
    for i in range(10): a = z - .086 + i * .0175; F.tubo([(o, (x + .0145 * np.cos(t) * .95, y + .0150 * np.sin(t), a + .012 * t / 6.28), .0034) for t in np.linspace(0, 6.28, 8)], .003, 2)
    F.tubo([(o, (x, y - .030 * np.sin(t), z - .146 - .030 * np.cos(t)), .0056) for t in np.linspace(0, 2 * np.pi, 13)], .003, 4); F.uovo(o, (x, y, z - .118), (.017, .018, .014), .005)
    F.tubo([(o, (x, y + b, z + c_), (r_, r_ * 1.25)) for b, c_, r_ in ((.030, .588, .0190), (-.010, .604, .0215), (-.070, .592, .0175), (-.125, .552, .0145), (-.165, .490, .0110), (-.186, .428, .0068), (-.190, .395, .0022))], .010, 6)
    F.fuso(o, (x, y - .128, z + .545), (x, y - .176, z + .452), (.0300, .0062), (.0080, .0050), .005, 1, (1, 0, 0)); F.tubo([(o, (x, y + b, z + c_), (r_, r_ * 1.2)) for b, c_, r_ in ((.020, .592, .0190), (.060, .574, .0170), (.088, .548, .0150))], .008, 5); F.uovo(o, (x + .006, y + .098, z + .533), (.020, .014, .013), .002, -1); F.uovo(o, (x - .012, y + .086, z + .560), (.012, .012, .014), .002, -1)
    for a, b, c_, r_ in ((.012, .010, .18, .010), (-.013, -.006, .27, .012), (.010, -.010, .33, .009), (.013, .006, .45, .013), (-.012, .008, .50, .010), (.010, -.050, .600, .012), (-.010, -.100, .575, .010), (.004, .030, .605, .013)): F.uovo(o, (x + a, y + b, z + c_), (r_, r_ * .8, r_ * 1.2), .006)   # croste
    for a, b, c_, r_ in ((.016, .004, .225, .009), (-.017, .010, .40, .010), (.004, -.020, .47, .009), (.018, -.085, .59, .008)): F.uovo(o, (x + a, y + b, z + c_), (r_, r_, r_ * 1.3), .003, -1)   # morsi della ruggine
    R.append(Pezzo('acc_ancora', 'mano_d', F, .0024, (760, 280, 100), 'ancora', doppio=True, taglio=(1, 0, 0))); F = Forma()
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

# ---------------------------------------------------------------- armatura: cuoio e piastre appoggiati sull'involucro vero delle ossa
class Involucro:
    """Guaina tesa attorno alle ossa: per ogni quota lungo l'asse, il contorno convesso dei punti; r(angolo, quota) dal centro."""
    def __init__(s, punti, A, B, davanti=(0, 0, 1), passo=.012, finestra=.020, bordo=.03):
        s.A = np.array(A, float); d = np.array(B, float) - s.A; s.L = np.linalg.norm(d); s.w = d / s.L; s.X = np.array(davanti, float); s.X = unita(s.X - s.w * (s.X @ s.w)); s.Y = np.cross(s.X, s.w) * (1 if np.cross(s.X, s.w)[0] >= 0 else -1)
        q = punti - s.A; h, x, y = q @ s.w, q @ s.X, q @ s.Y; s.u = np.arange(-bordo, s.L + bordo + passo, passo); s.a = np.linspace(-np.pi, np.pi, 145); R = np.zeros((len(s.u), len(s.a)))
        for i, u in enumerate(s.u):
            k = np.abs(h - u) < finestra; p = np.stack([x[k], y[k]], 1)
            if len(p) > 3: G = contorno(p); R[i] = [raggio(G, np.array([np.cos(a), np.sin(a)])) for a in s.a]
        pieni = R.max(1) > 0; R = np.stack([np.interp(s.u, s.u[pieni], R[pieni, j]) for j in range(len(s.a))], 1); k = np.array([1, 2, 3, 2, 1]) / 9.; E_ = np.pad(R, ((2, 2), (0, 0)), 'edge'); s.R = sum(E_[i:len(R) + i] * k[i] for i in range(5))
    def r(s, a, u):
        a = (np.asarray(a, float) + np.pi) % (2 * np.pi) / (2 * np.pi) * (len(s.a) - 1); u = np.clip((np.asarray(u, float) - s.u[0]) / (s.u[1] - s.u[0]), 0, len(s.u) - 1.001); i, j = int(u), min(int(a), len(s.a) - 2); f, g = u - i, a - j
        return (s.R[i, j] * (1 - g) + s.R[i, j + 1] * g) * (1 - f) + (s.R[i + 1, j] * (1 - g) + s.R[i + 1, j + 1] * g) * f
    def fuori(s, a): return s.X * np.cos(a) + s.Y * np.sin(a)
    def punto(s, a, u, stacco=0.): return s.A + s.w * u + s.fuori(a) * (s.r(a, u) + stacco)
    def spingi(s, p, stacco):
        q = p - s.A; u = q @ s.w; x, y = q @ s.X, q @ s.Y; a = np.arctan2(y, x); d = s.r(a, u) + stacco
        return p if u < -.02 or u > s.L + .02 or np.hypot(x, y) > d else s.punto(a, u, stacco)
def contorno(p):
    p = p[np.lexsort((p[:, 1], p[:, 0]))]; c = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    def meta(q):
        r = []
        for x in q:
            while len(r) > 1 and c(r[-2], r[-1], x) <= 0: r.pop()
            r.append(x)
        return r[:-1]
    return np.array(meta(p) + meta(p[::-1]))
def raggio(G, d):
    A, B = G, np.roll(G, -1, 0); e = B - A; n = np.stack([e[:, 1], -e[:, 0]], 1); den = n @ d; k = den > 1e-9; return max(((n * A).sum(1)[k] / den[k]).min(), 0.) if k.any() else 0.

FASCIA = .70; COLSTO = .705; CEL = dict(radice=10, lino=11, cuoio=12, cuoio2=13, cinghia=14, laccio=15)   # atlante dell'armatura: 16 caselle in basso (0-9 piastre)
def casella(c, x, y): return np.stack([(c % 8 + .05 + .90 * np.asarray(x, float)) / 8, FASCIA + (1 - FASCIA) * (c // 8 + .035 + .93 * np.asarray(y, float)) / 2], -1)
class Maglia:
    """Rete costruita a mano: punti, normali, coordinate, ossa e colore di ogni vertice."""
    def __init__(s): s.p, s.n, s.t, s.w, s.c, s.f, s.k = [], [], [], [], [], [], 0
    def metti(s, P, N, uv, W, F, C=1.):
        P = np.asarray(P, float); m = len(P); N = np.asarray(N, float); N = np.tile(N, (m, 1)) if N.ndim == 1 else N; C = np.asarray(C, float); C = np.full((m, 3), C) if C.ndim == 0 else np.tile(C, (m, 1)) if C.ndim == 1 else C
        if not isinstance(W, np.ndarray): w = np.zeros((m, len(OSSA))); [w.__setitem__((slice(None), IX[o]), v) for o, v in ({W: 1.} if isinstance(W, str) else W).items()]; W = w
        s.p.append(P); s.n.append(N); s.t.append(np.asarray(uv, float)); s.w.append(W); s.c.append(C); s.f.append(np.asarray(F) + s.k); s.k += m
    def fine(s):
        P, N, F = np.concatenate(s.p), unita(np.concatenate(s.n)), np.concatenate(s.f); g = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); r = (g * N[F].sum(1)).sum(1) < 0; F[r] = F[r][:, ::-1]; F = F[np.linalg.norm(g, axis=1) > 1e-10]
        return dict(P=P, N=N, uv=np.concatenate(s.t), W=np.concatenate(s.w), C=np.concatenate(s.c), F=F)
pesi_ = lambda W, s, t: W(s, t) if callable(W) else W

def piastra(M, g, C, T, S, N, w, h, W, liv, sp=.0034, retro=True):
    """Una lamella: davanti laccata, bordo spesso, retro di cuoio; angoli mangiati a caso."""
    c = int(g.integers(10)); m = lambda k: g.random() * k; rotto = g.random(); q = [(-1 + m(.10), -1 + m(.06)), (1 - m(.10), -1 + m(.06)), (1 - m(.16), .80 - m(.14)), (m(.3) - .15, 1 - m(.08)), (-1 + m(.16), .80 - m(.14))]
    if rotto < .13: q[2] = (.45 - m(.3), .75 - m(.2)); q[1] = (1, -1)
    elif rotto < .24: q[4] = (-.40 + m(.3), .70 - m(.25))
    elif rotto < .29: q[3] = (.1, .30 - m(.3))
    if liv: q = [(-1, -1), (1, -1), (1, .95), (-1, .95)]
    q = np.array(q); P = C + q[:, :1] * T * w / 2 + q[:, 1:] * S * h / 2; n = len(q); tinta = (.80 + .34 * g.random()) * np.array([1, .97 + .06 * g.random(), .95 + .08 * g.random()]); ombra = np.where(q[:, 1:] < -.5, .62, 1.); F = [(0, i, i + 1) for i in range(1, n - 1)]
    M.metti(P, unita(N + .30 * (q[:, :1] * T + q[:, 1:] * S)), casella(c, q[:, 0] / 2 + .5, q[:, 1] / 2 + .5), W, F, tinta * ombra); R = P - N * sp
    if retro: M.metti(R, -N, casella(CEL['cuoio'], q[:, 0] / 2 + .5, q[:, 1] / 2 + .5), W, F, .75)
    if not liv:
        cen = q.mean(0)
        for i in range(1, n):
            j = (i + 1) % n; o = (q[i] + q[j]) / 2 - cen; o = unita(T * o[0] + S * o[1]); a = np.array([P[i], P[j], R[i], R[j]]); M.metti(a, unita(o + N * .3), casella(c, [.02, .02, .05, .05], [.4, .6, .4, .6]), W, [(0, 1, 2), (1, 3, 2)], .8 * tinta)

def lamine(M, g, liv, f, centro, W, nr, nc, w, h, salta=(), cuoio=True, buchi=(), storte=.045, tr=(0., 1.)):
    """Pannello di lamelle sulla superficie f(s, t): sotto un cuoio continuo con il suo spessore, sopra le piastre a righe che si coprono."""
    e = .012
    def telaio(s, t):
        p = f(s, t); a, b = f(s + e, t) - f(s - e, t), f(s, t + e) - f(s, t - e); N = unita(np.cross(a, b)); N = N if N @ (p - centro(p) if callable(centro) else p - np.asarray(centro)) > 0 else -N; T = unita(a); return p, T, unita(b - T * (b @ T)), N
    if cuoio:
        nu, nv = max(2, nc // (2, 3, 4)[liv]), max(1, nr // (1, 2, 3)[liv]); sp = .0028
        for i in range(nv):
            for j in range(nu):
                if any(int((i + .5) * nr / nv) == a and int((j + .5) * nc / nu) == b for a, b in buchi): continue
                k = [(j / nu, i / nv), ((j + 1) / nu, i / nv), ((j + 1) / nu, (i + 1) / nv), (j / nu, (i + 1) / nv)]; q = [telaio(s, tr[0] + (tr[1] - tr[0]) * t * .985) for s, t in k]; P = np.array([x[0] for x in q]); N = np.array([x[3] for x in q]); w_ = np.concatenate([_riga(pesi_(W, *a)) for a in k]); uv = casella(CEL['cuoio'] + (i + j) % 2, [0, 1, 1, 0], [0, 0, 1, 1]); F = [(0, 1, 2), (0, 2, 3)]
                M.metti(P, N, uv, w_, F, .72); M.metti(P - N * sp, -N, uv, w_, F, .62)
                if not liv:
                    for a, b, bordo in ((0, 1, i == 0), (1, 2, j == nu - 1), (2, 3, i == nv - 1), (3, 0, j == 0)):
                        if bordo: o = unita((P[a] + P[b]) / 2 - P.mean(0)); M.metti([P[a], P[b], P[a] - N[a] * sp, P[b] - N[b] * sp], o, uv[[a, b, a, b]], w_[[a, b, a, b]], [(0, 1, 2), (1, 3, 2)], .8)
    fu = 2 if liv == 2 else 1
    for i in range(nr):
        for j in range(0, nc - fu + 1, fu):
            z = g.normal(0, storte); sc = g.random(); u = g.random(3)
            if (i, j) in salta or (fu == 2 and (i, j + 1) in salta): continue
            s, t = (j + .5 * fu) / nc, tr[0] + (tr[1] - tr[0]) * (i + .5) / nr; p, T, S, N = telaio(s, t); ti = .085; S, N = unita(S + N * ti), unita(N - S * ti)
            if sc < .06: z += (.42 if u[0] < .5 else -.36); p = p + S * .008
            T, S = T * np.cos(z) + S * np.sin(z), S * np.cos(z) - T * np.sin(z); piastra(M, g, p + N * (.0052 + .0011 * (j % 2) + (.003 if sc < .06 else 0)), T, S, N, w * fu, h * (.96 + .08 * u[1]), pesi_(W, s, t), liv, retro=not cuoio or i == nr - 1 or sc < .06 or (i, j) in buchi or (i + 1, j) in salta)   # dove dietro c'e' il cuoio continuo il retro sarebbe nascosto
def _riga(W):
    if isinstance(W, np.ndarray): return W.reshape(1, -1)
    w = np.zeros((1, len(OSSA)))
    for o, v in ({W: 1.} if isinstance(W, str) else W).items(): w[0, IX[o]] = v
    return w

def liscia(P, n, chiuso=False):
    """Curva morbida per i punti dati, n tratti."""
    P = np.asarray(P, float); m = len(P); R = []
    for x in np.linspace(0, m if chiuso else m - 1, n + 1):
        i = min(int(x), (m if chiuso else m - 1) - 1); t = x - i; q = (lambda k: P[k % m]) if chiuso else (lambda k: P[min(max(k, 0), m - 1)]); a, b, c, d = q(i - 1), q(i), q(i + 1), q(i + 2); R.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(R)
def nastro(M, punti, fuori, largo, W, cella, liv, sp=.0028, C=1., passo_v=.10, punta=False):
    """Cinghia piatta con spessore: segue i punti, `fuori` e' il verso della faccia bella."""
    P = np.asarray(punti, float); n = len(P); O = np.asarray(fuori, float); O = np.tile(O, (n, 1)) if O.ndim == 1 else O; T = unita(np.gradient(P, axis=0)); O = unita(O - T * (O * T).sum(1, keepdims=True)); B = np.cross(T, O); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); l = np.full(n, largo / 2) * (np.interp(np.arange(n), [0, n - 2, n - 1], [1, 1, .35]) if punta else 1); v = np.abs((L / passo_v) % 2 - 1); l = l[:, None]
    w = np.concatenate([_riga(pesi_(W, 0, x / L[-1])) for x in L]); K = np.stack([np.arange(n - 1), np.arange(1, n)], 1); F = np.concatenate([[(a, b, a + n), (b, b + n, a + n)] for a, b in K]); C = np.asarray(C, float) * np.ones(3); w2 = np.concatenate([w, w])
    uv = lambda a, b: np.concatenate([casella(cella, np.full(n, a), v), casella(cella, np.full(n, b), v)])
    M.metti(np.concatenate([P + O * sp / 2 - B * l, P + O * sp / 2 + B * l]), np.concatenate([O - B * .3, O + B * .3]), uv(.02, .98), w2, F, C); M.metti(np.concatenate([P - O * sp / 2 - B * l, P - O * sp / 2 + B * l]), np.concatenate([-O, -O]), uv(.02, .98), w2, F, C * .7)
    if not liv:
        for s in (-1, 1): M.metti(np.concatenate([P + O * sp / 2 + s * B * l, P - O * sp / 2 + s * B * l]), np.concatenate([s * B, s * B]), uv(.02, .06), w2, F, C * .8)
def cordino(M, punti, r, W, cella, lati=5, C=1., passo_v=.06):
    """Laccio o radice: tubetto lungo i punti, raggio costante o per punto."""
    P = np.asarray(punti, float); n = len(P); r = np.broadcast_to(np.asarray(r, float), (n,)); T = unita(np.gradient(P, axis=0)); a = V(0, 1, 0) if abs(T[0, 1]) < .8 else V(1, 0, 0); U = [unita(np.cross(T[0], a))]
    for t in T[1:]: U.append(unita(U[-1] - t * (U[-1] @ t)))
    U = np.array(U); Z = np.cross(T, U); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); v = np.abs((L / passo_v) % 2 - 1); w = np.concatenate([_riga(pesi_(W, 0, x / L[-1])) for x in L]); q, N, uv = [], [], []
    for i in range(lati + 1): x = 2 * np.pi * i / lati; d = U * np.cos(x) + Z * np.sin(x); q.append(P + d * r[:, None]); N.append(d); uv.append(casella(cella, np.full(n, i / lati), v))
    F = [f for i in range(lati) for k in range(n - 1) for f in ((i * n + k, i * n + k + 1, (i + 1) * n + k), (i * n + k + 1, (i + 1) * n + k + 1, (i + 1) * n + k))]; M.metti(np.concatenate(q), np.concatenate(N), np.concatenate(uv), np.tile(w, (lati + 1, 1)), F, C)

INV = {}
def involucri(ossi):
    """Guaine di torace, avambraccio, tibia e omero, dai volumi gia' scolpiti."""
    p = {z.nome: (np.concatenate([z.P0, z.P0 * SP]) if not z.doppio else z.P0) for z in ossi}; sp = p['spalla']; sp = sp[(sp[:, 1] < 1.41) & (sp[:, 2] < -.04)]; to = np.concatenate([p['gabbia'], p['dorsali'], sp, sp * SP]); INV['torace'] = Involucro(to, (0, 1.45, -.020), (0, 1.15, -.020), passo=.010, finestra=.017)
    lungo = lambda n, a, b: Involucro(p[n], g_(a), g_(b), bordo=0., finestra=.012); INV['tibia'] = lungo('tibia', 'tibia', 'piede'); INV['avambraccio'] = lungo('avambraccio', 'avambraccio', 'mano'); INV['omero'] = lungo('omero', 'omero', 'avambraccio')
    te = np.concatenate([p['cranio'], p['mandibola']]); INV['testa'] = Involucro(te, (0, TE[1] + .10, TE[2] - .010), (0, TE[1] - .115, TE[2] - .010), passo=.010, finestra=.014)

U0 = 1.45
torso = lambda a, y, st: INV['torace'].punto(np.radians(a), U0 - y, st)
torso_f = lambda a: INV['torace'].fuori(np.radians(a))
def corazza(liv, lato):
    """Mezza corazza sinistra (con le cinghie che la tengono) oppure il resto, destra e schiena."""
    M = Maglia(); g = np.random.default_rng(SEME + (lato == 'd')); c = lambda p: V(0, p[1], -.02)
    if lato == 's':
        nc = 13; f = lambda s, t: torso(-30 + 152 * s, 1.368 - .042 * gradino(.55, .95, s) * (1 - t) - .200 * t, .0058)
        lamine(M, g, liv, f, c, 'torace', 5, nc, .0325, .056, salta={(0, 0), (0, 1), (0, 2), (1, 0), (1, 1), (2, 0), (3, 6), (4, 10), (1, 9), (4, 3), (4, 4)}, buchi={(0, 0), (0, 1), (1, 0), (4, 10)})
        n = (22, 12, 7)[liv]   # due cinghie tese che passano sotto l'ascella e dietro la schiena
        for y0, y1 in ((1.318, 1.330), (1.226, 1.222)): A = np.linspace(114, 338, n + 1); nastro(M, [torso(a, np.interp(a, [114, 338], [y0, y1]) + .003 * np.sin(a * .05), .0042) for a in A], [torso_f(a) for a in A], .020, 'torace', CEL['cinghia'], liv)
        bretella(M, liv, 1)
    else:
        nc = 18; f = lambda s, t: torso(122 + 208 * s, 1.326 + .042 * gradino(.0, .25, s) - .042 * gradino(.70, .80, s) * (1 - gradino(.85, 1., s)) * (1 - t) - (.156 + .042 * gradino(.0, .25, s)) * t, .0062)
        lamine(M, g, liv, f, c, 'torace', 5, nc, .0345, .054, salta={(0, 17), (4, 2), (4, 3), (3, 11), (4, 12), (0, 8), (2, 15), (4, 16), (4, 17)}, buchi={(4, 17), (4, 2)}); bretella(M, liv, -1)
    return M.fine()
def bretella(M, liv, s):
    """Spallaccio di cuoio: sale dal petto, scavalca la clavicola e scende dietro la scapola."""
    P = [torso(24 * s, 1.335, .0075), torso(30 * s, 1.385, .006), (.090 * s, 1.440, .083), (.098 * s, 1.4685, .050), (.104 * s, 1.476, .004), (.110 * s, 1.458, -.082), (.112 * s, 1.425, -.136), torso(140 * s, 1.345, .010)]; Q = liscia(P, (16, 9, 5)[liv]); nastro(M, Q, unita(Q - V(.100 * s, 1.36, -.02)), .026, 'torace', CEL['cinghia'], liv, .0032)

def spalla(liv, s):
    """Spallaccio posato su clavicola e acromion: le righe alte stanno con la spalla, le basse seguono il braccio."""
    M = Maglia(); g = np.random.default_rng(SEME + 5 + s); l = '_s' if s > 0 else '_d'; K = np.array([(0, .120, 1.4840), (.22, .158, 1.4840), (.46, .1965, 1.4690), (.70, .2170, 1.4270), (1.0, .2330, 1.3480)])
    def f(u, t): q = u * 2 - 1; x, y = np.interp(t, K[:, 0], K[:, 1]), np.interp(t, K[:, 0], K[:, 2]); return V((x - (.024 * t + .004) * q * q) * s, y - (.010 + .004 * t) * q * q, -.018 + q * (.056 + .012 * t))
    def W(u, t): k = .92 * gradino(.25, .85, t); return {'clavicola' + l: 1 - k, 'spallaccio' + l: k}
    lamine(M, g, liv, f, (.13 * s, 1.36, -.018), W, 5, 5, .0290, .046, salta={(4, 0), (4, 1), (3, 0), (0, 4)} if s > 0 else {(4, 4), (2, 2), (4, 3)}, buchi={(4, 0)} if s > 0 else {(4, 4)})
    for z in (-.044, .010): cordino(M, liscia([V(.142 * s, 1.4905, z), V(.128 * s, 1.4925, z), V(.112 * s, 1.487, z * .9), V(.101 * s, 1.480, z * .8)], (5, 3, 2)[liv]), .0036, 'clavicola' + l, CEL['laccio'], (5, 4, 3)[liv])
    q = liscia([f(.94, .60), V(.196 * s, 1.392, .026), V(.180 * s, 1.388, .000), V(.182 * s, 1.392, -.040), f(.06, .60)], (9, 6, 3)[liv]); nastro(M, q, unita(q - V(.200 * s, 1.39, -.018)), .015, 'spallaccio' + l, CEL['cinghia'], liv); return M.fine()

def falde(liv):
    """Quattro falde di cuoio e piastre, ognuna legata alla corda della vita con tre cappi."""
    M = Maglia(); g = np.random.default_rng(SEME + 9)
    for l, a0, a1, m in (('s', 27, 79, {(3, 3), (2, 3)}), ('d', -79, -27, {(3, 0), (3, 1), (1, 0), (2, 0)}), ('s', 101, 150, {(3, 0)}), ('d', -150, -101, {(3, 3), (2, 3), (3, 2)})):
        osso = ('faldaA_' if abs(a0 + a1) / 2 < 90 else 'faldaP_') + l; rx, rz = (.161, .131) if 'A' in osso else (.156, .127); f = lambda s, t, a0=a0, a1=a1, rx=rx, rz=rz: (lambda a: V((rx + .020 * t) * np.sin(a), .992 - .168 * t, -.004 + (rz + .020 * t) * np.cos(a)))(np.radians(a0 + (a1 - a0) * s))
        lamine(M, g, liv, f, lambda p: V(0, p[1], -.004), osso, 4, 4, .0375, .054, m, buchi=[x for x in m if x[0] == 3])
        for s in (.14, .5, .86):
            p = f(s, .02); o = unita(p * V(1, 0, 1)); Q = liscia([p + o * .008 + V(0, -.012, 0), p + o * .007 + V(0, .012, 0), V(o[0] * .150, 1.0285, o[2] * .150 * .86), V(o[0] * .132, 1.030, o[2] * .132 * .86), V(o[0] * .126, 1.010, o[2] * .126 * .86), p - o * .004], (6, 4, 3)[liv]); cordino(M, Q, .0034, osso, CEL['laccio'], (3, 3, 3)[liv])
    return M.fine()

def guardie(liv):
    """Schiniere sinistro e bracciale destro: stecche di ferro su cuoio, strette dalle cinghie attorno all'osso."""
    M = Maglia(); g = np.random.default_rng(SEME + 13)
    for chiave, osso, sp, u0, u1, a0, a1, righe, col, manca in (('tibia', 'tibia_s', 1, .075, .325, -95, 95, 3, 5, {(2, 0)}), ('avambraccio', 'avambraccio_d', -1, .045, .185, -100, 100, 2, 5, {(1, 4)})):
        I = INV[chiave]; S = V(sp, 1, 1); f = lambda s, t: I.punto(np.radians(a0 + (a1 - a0) * s), u0 + (u1 - u0) * t, .0052) * S; c = lambda p: (I.A + I.w * ((p * S - I.A) @ I.w)) * S
        lamine(M, g, liv, f, c, osso, righe, col, .0215 if sp > 0 else .0205, (u1 - u0) / righe * 1.22, manca, storte=.02)
        for t in (.10, .52, .90) if sp > 0 else (.14, .86):
            A = np.radians(np.linspace(70, 290, (7, 5, 4)[liv])); u = u0 + (u1 - u0) * t; nastro(M, np.array([I.punto(a, u, .0040) for a in A]) * S, np.array([I.fuori(a) for a in A]) * S, .012, osso, CEL['cinghia'], liv)
            A = np.radians(np.linspace(-78, 78, (6, 4, 3)[liv])); nastro(M, np.array([I.punto(a, u, .0135) for a in A]) * S, np.array([I.fuori(a) for a in A]) * S, .012, osso, CEL['cinghia'], liv)
    return M.fine()

def gronda(liv, g=None, M=None, dy=0.):
    """Paranuca di tre righe di lamelle appeso all'elmo, e sottogola che gira sotto la mandibola."""
    M = M or Maglia(); g = np.random.default_rng(SEME + 21); c = TE + V(0, 0, -.014)
    f = lambda s, t: (lambda a: V((.0850 + .030 * t) * np.sin(a), c[1] + .020 + dy - .082 * t, c[2] + (.108 + .024 * t) * np.cos(a)))(np.radians(74 + 212 * s)); lamine(M, g, liv, f, lambda p: V(0, p[1] + .02, c[2]), 'testa', 3, 11, .0335, .036, salta={(2, 10), (2, 9), (1, 10), (2, 3)}, buchi={(2, 10)})
    if liv < 2:
        y = TE[1]
        for s in (1, -1):
            Q = liscia([V(.0835 * s, y + .010, TE[2] - .004), V(.0790 * s, y - .040, TE[2] + .004), V(.0660 * s, y - .088, TE[2] + .012), V(.0440 * s, y - .116, TE[2] + .040), V(.0180 * s, y - .124, TE[2] + .058), V(-.004 * s, y - .124, TE[2] + .060)], (12, 6)[liv]); W = lambda _, t: (lambda k: {'testa': 1 - k, 'mandibola': k})(gradino(.25, .75, t)); cordino(M, Q, .0040, W, CEL['laccio'], (4, 3)[liv])
        if not liv: cordino(M, liscia([V(0, y - .124, TE[2] + .060), V(.008, y - .134, TE[2] + .064), V(.014, y - .160, TE[2] + .063), V(.010, y - .182, TE[2] + .062)], 6), [.0056, .0046, .0036, .0034, .0032, .0044, .0050], 'mandibola', CEL['laccio'])
    return M.fine()

def radici(liv):
    """Tumuli: radici che si sono infilate tra le costole, attorno al bacino e su una gamba."""
    M = Maglia(); g = np.random.default_rng(SEME + 31); n = (18, 10, 6)[liv]; la = (5, 4, 3)[liv]
    for a0, da, y0, y1, r in ((-150, 260, 1.150, 1.425, .0105), (170, -230, 1.140, 1.400, .0090), (20, 150, 1.165, 1.360, .0070), (-60, -110, 1.200, 1.440, .0062), (100, 190, 1.250, 1.330, .0052)):
        t = np.linspace(0, 1, n + 1); k = g.random(3) * 6; P = [torso(a0 + da * x + 9 * np.sin(x * 9 + k[0]), y0 + (y1 - y0) * x + .016 * np.sin(x * 11 + k[1]), .003 + r * .5 + .003 * np.sin(x * 14 + k[2])) for x in t]; cordino(M, P, r * (1.05 - .80 * t) * (1 + .18 * np.sin(t * 23 + k[0])), 'torace', CEL['radice'], la)
        if not liv:
            for q in (.35, .6, .8): i = int(q * n); d = unita(P[i] - V(0, P[i][1], -.02)); e = [P[i], P[i] + d * .012 + V(g.normal(0, .02), .024, 0), P[i] + d * .020 + V(g.normal(0, .03), .052, 0)]; cordino(M, liscia(e, 4), np.linspace(r * .40, .0012, 5), 'torace', CEL['radice'], 3)
    for osso, I, sp, h, r in (('tibia_d', 'tibia', -1, (.40, .06), .0080), ('omero_s', 'omero', 1, (.02, .26), .0062), ('avambraccio_s', 'avambraccio', 1, (.01, .22), .0050)):
        t = np.linspace(0, 1, n + 1); I = INV[I]; P = np.array([I.punto(np.radians(40 + 520 * x), h[0] + (h[1] - h[0]) * x, .002 + r * .5) for x in t]) * V(sp, 1, 1); cordino(M, P, r * (1.05 - .7 * t), osso, CEL['radice'], la)
    for s in (1, -1): t = np.linspace(0, 1, n + 1); P = [V(s * (.150 - .030 * np.sin(x * 5)) * np.sin(.5 + x * 2.6), 1.010 - .080 * x + .018 * np.sin(x * 9), .125 * np.cos(.5 + x * 2.6)) for x in t]; cordino(M, P, .0085 * (1.05 - .75 * t), 'bacino', CEL['radice'], la)
    return M.fine()

def sudario(liv):
    """Cripta: bende funebri girate attorno a torace, braccio e coscia, con i capi che pendono."""
    M = Maglia(); g = np.random.default_rng(SEME + 41); n = (30, 16, 9)[liv]
    for a0, da, y0, y1 in ((-20, 400, 1.180, 1.290), (60, -430, 1.205, 1.360), (150, 380, 1.262, 1.405)):
        t = np.linspace(0, 1, n + 1); st = .005 + .0035 * (g.random() + 1) + .002 * np.sin(t * 17); nastro(M, [torso(a0 + da * x, y0 + (y1 - y0) * x + .010 * np.sin(x * 12 + a0), q) for x, q in zip(t, st)], [torso_f(a0 + da * x) for x in t], .046, 'torace', CEL['lino'], liv, .0022, .92 + .1 * g.random())
    for osso, I, sp, h, gi in (('omero_d', 'omero', -1, (.05, .27), 3.2), ('avambraccio_s', 'avambraccio', 1, (.02, .23), 3.6), ('tibia_s', 'tibia', 1, (.10, .36), 3.4)):
        t = np.linspace(0, 1, n + 1); I = INV[I]; S = V(sp, 1, 1); nastro(M, np.array([I.punto(x * gi * 2 * np.pi, h[0] + (h[1] - h[0]) * x, .0032 + .0015 * np.sin(x * 19)) for x in t]) * S, np.array([I.fuori(x * gi * 2 * np.pi) for x in t]) * S, .040, osso, CEL['lino'], liv, .0020, .95)
    for osso, p, L in (('avambraccio_s', tra('avambraccio', 'mano', .30, .022, 0, -.012), .20), ('omero_d', tra('omero', 'avambraccio', .30) * SP + V(-.016, 0, -.010), .16)): p = np.array(p); nastro(M, liscia([p, p + V(0, -L * .3, -.014), p + V(.004, -L * .7, -.020), p + V(-.002, -L, -.012)], (7, 4, 2)[liv]), V(0, 0, -1), .030, osso, CEL['lino'], liv, .0018, .85, punta=True)
    return M.fine()

def faretra(liv):
    """Faretra di cuoio di traverso sulla schiena, con frecce spezzate e la sua cinghia."""
    M = Maglia(); g = np.random.default_rng(SEME + 51); a, b = V(.060, 1.105, -.180), V(-.115, 1.455, -.185); t = np.array([0, .04, .5, .93, 1.]); P = a + (b - a) * t[:, None]; cordino(M, P, [.020, .034, .038, .043, .047], 'torace', CEL['cuoio'], (9, 6, 5)[liv], .95, .12); w = unita(b - a); u = unita(np.cross(w, V(0, 0, 1))); v = np.cross(w, u)
    for x in (.08, .55, .95): c = a + (b - a) * x; r = np.interp(x, t, [.020, .034, .038, .043, .047]) + .0022; A = np.linspace(0, 2 * np.pi, (10, 7, 6)[liv]); nastro(M, [c + (u * np.cos(q) + v * np.sin(q)) * r for q in A], [u * np.cos(q) + v * np.sin(q) for q in A], .016, 'torace', CEL['cinghia'], liv)
    for i in range((7, 4, 3)[liv]):
        q = i * 2.4; r = .024 * np.sqrt((i + .5) / 7); e = b + (u * np.cos(q) + v * np.sin(q)) * r; L = .09 + .06 * g.random() - (.06 if i in (2, 5) else 0); d = unita(w + (u * np.cos(q) + v * np.sin(q)) * .10); cordino(M, [e - d * .05, e + d * L], .0036, 'torace', CEL['radice'], 3 if liv else 4)
        if i in (2, 5): continue
        for k in range(3 if not liv else 2): o = u * np.cos(q + k * 2.1) + v * np.sin(q + k * 2.1); z = np.cross(d, o); Q = [e + d * (L - .060), e + d * (L - .052) + o * .015, e + d * (L - .006) + o * .013, e + d * L]; [M.metti(Q, z * s, casella(CEL['laccio'], [0, 1, 1, 0], [0, 0, 1, 1]), 'torace', [(0, 1, 2), (0, 2, 3)], .8) for s in (1, -1)]
    nastro(M, liscia([a + V(0, .02, .030), torso(120, 1.17, .010), torso(70, 1.20, .010), torso(20, 1.29, .010), V(-.075, 1.425, .098), V(-.100, 1.474, .040), V(-.112, 1.470, -.070), b + V(.0, -.03, .035)], (18, 10, 6)[liv]), unita(liscia([V(.3, 0, -1), torso_f(120), torso_f(70), torso_f(20), V(-.1, .5, 1), V(-.1, 1, .2), V(-.1, 1, -.5), V(-.2, .3, -1)], (18, 10, 6)[liv])), .024, 'torace', CEL['cinghia'], liv); return M.fine()

# ---- stoffe: superfici con pieghe vere, tre ossa per telo; frange e buchi nella trasparenza
def telo(M, f, nx, ny, ui, W, C=1., spess=0.):
    s, t = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, .955, ny)); P = np.array([[f(a, b) for a, b in zip(x, y)] for x, y in zip(s, t)]); N = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)); i = np.arange(nx * ny).reshape(ny, nx); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
    w = np.concatenate([_riga(W(x, y)) for x, y in zip(s.ravel(), t.ravel())]); cur = np.gradient(np.gradient(P, axis=1), axis=1); con = (cur * unita(N)).sum(-1); con = np.clip(1 - np.maximum(con, 0) * 28, .62, 1).reshape(-1, 1) * np.ones(3)   # le pieghe rientranti sono piu' scure
    M.metti(P.reshape(-1, 3), unita(N).reshape(-1, 3), np.stack([ui[0] + (ui[2] - ui[0]) * s.ravel(), ui[1] + (ui[3] - ui[1]) * t.ravel()], 1), w, np.concatenate([np.stack([a, d, c], 1), np.stack([a, c, b], 1)]), C * con)
    if spess: M.metti((P - unita(N) * spess).reshape(-1, 3), -unita(N).reshape(-1, 3), np.stack([ui[0] + (ui[2] - ui[0]) * s.ravel(), ui[1] + (ui[3] - ui[1]) * t.ravel()], 1), w, np.concatenate([np.stack([a, c, d], 1), np.stack([a, b, c], 1)]), C * con * .62)   # rovescio staccato: da vicino si vede lo spessore
def tre_ossa(nomi, y):
    """Pesi morbidi lungo la catena di ossa di un telo, in base alla quota."""
    h = [RIP[n][1] for n in nomi]; k = [gradino(h[i] + .02, h[i] - .11, y) for i in range(1, len(nomi))]; w = [1 - k[0]] + [k[i] - k[i + 1] for i in range(len(k) - 1)] + [k[-1]]; return {n: float(max(x, 0)) for n, x in zip(nomi, w)}
UIA, UIP, UIM = (COLSTO + .005, .005, .850, .316), (.855, .005, .997, .316), (COLSTO + .005, .350, .997, .666)   # distacco largo: da lontano le mezze tinte non sconfinano
def cinta(liv):
    """Da lontano la corda ritorta diventa un cordone semplice."""
    M = Maglia(); A = np.linspace(0, 2 * np.pi, (0, 17, 11)[liv]); cordino(M, [V(np.sin(a) * .138, 1.012 - .012 * np.cos(a), -.004 + np.cos(a) * .114) for a in A], .0155, 'bacino', CEL['cinghia'], (0, 4, 3)[liv]); cordino(M, [V(.004, 1.0, .150), V(.024, .930, .166), V(.029, .835, .164)], .011, 'bacino', CEL['cinghia'], 3); return M.fine()
def teli_cintura(liv):
    M = Maglia(); nx, ny = ((11, 13), (6, 7), (4, 5))[liv]; sp = (.0042, 0, 0)[liv]
    def fa(s, t): x = s * 2 - 1; L = .052 + .050 * t ** .7; pi = .5 * np.sin(x * 7.2 + .8) + .35 * np.sin(x * 12.5 + 2 + t); return V(x * L + .012 * t + .010 * np.sin(t * 3), 1.022 - .570 * t + .010 * x * t, .143 + .008 * t - 5.2 * (x * L) ** 2 * (1 - .35 * t) + .010 * t * np.sin(t * 6.5 + x * 1.6) + (.006 + .032 * t) * pi)
    def fp(s, t): x = 1 - s * 2; L = .060 + .062 * t ** .7; pi = .5 * np.sin(x * 6.1 + 2.) + .4 * np.sin(x * 11.5 + .5 - t); return V(x * L - .010 * t, 1.030 - .620 * t, -.146 - .010 * t + 4.4 * (x * L) ** 2 * (1 - .30 * t) - .011 * t * np.sin(t * 6.0 + 1 - x * 1.4) + (.006 + .034 * t) * pi)
    telo(M, fa, nx, ny, UIA, lambda s, t: tre_ossa(('stoffaA1', 'stoffaA2', 'stoffaA3', 'stoffaA4'), fa(s, t)[1]), 1., sp); telo(M, fp, nx, ny, UIP, lambda s, t: tre_ossa(('stoffaP1', 'stoffaP2', 'stoffaP3', 'stoffaP4'), fp(s, t)[1]), 1., sp); return M.fine()
MANTO = np.array([(0, -.116, 1.262, .108, .047), (.10, -.113, 1.372, .102, .046), (.19, -.108, 1.452, .080, .044), (.27, -.107, 1.4900, .022, .048), (.35, -.108, 1.4900, -.064, .064), (.45, -.096, 1.432, -.134, .090), (.58, -.068, 1.300, -.150, .118), (.72, -.040, 1.160, -.143, .142), (.86, -.022, 1.010, -.150, .158), (1., -.012, .860, -.160, .166)])
def sezione_telo(G, y):
    """Contorno (x, z) del telo raccolto sulla clavicola, tagliato alla quota y."""
    A = G['P'][G['F']]; A = A[(A[:, :, 2] > .035).all(1)]; R = []
    for i, j in ((0, 1), (1, 2), (2, 0)): a, b = A[:, i], A[:, j]; k = (a[:, 1] - y) * (b[:, 1] - y) < 0; t = ((y - a[k, 1]) / (b[k, 1] - a[k, 1]))[:, None]; R.append((a[k] + (b[k] - a[k]) * t)[:, [0, 2]])
    return np.concatenate(R)
def sul_telo(G, x, y, r):
    """Il punto appoggiato davanti al telo vero, a x e y dati, e i pesi della stoffa in quel punto."""
    A = G['P'][G['F']]; a, b, c = A[:, 0], A[:, 1], A[:, 2]; z = []
    for dx, dy in ((0, 0), (r, 0), (-r, 0), (0, r), (0, -r)):   # il tubetto intero, non solo il suo asse
        q = np.array([x + dx, y + dy]); d = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1]); d = np.where(np.abs(d) < 1e-12, 1e-12, d); u = ((q[0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (q[1] - a[:, 1])) / d; v = ((b[:, 0] - a[:, 0]) * (q[1] - a[:, 1]) - (q[0] - a[:, 0]) * (b[:, 1] - a[:, 1])) / d; k = (u >= 0) & (v >= 0) & (u + v <= 1); z += [(a[k, 2] + u[k] * (b[k, 2] - a[k, 2]) + v[k] * (c[k, 2] - a[k, 2])).max()] if k.any() else []
    p = V(x, y, max(z) + r * .85); return p, G['W'][np.argmin(((G['P'] - p) ** 2).sum(1))]
def mantello(liv):
    """Mezzo mantello gettato sulla spalla destra: raccolto sulla clavicola, si apre a pieghe sulla schiena."""
    M = Maglia(); nx, ny = ((14, 17), (7, 9), (4, 6))[liv]; I = lambda t, k: np.interp(t, MANTO[:, 0], MANTO[:, k])
    def f(s, t):
        x = s * 2 - 1; c = V(I(t, 1), I(t, 2), I(t, 3)); d = V(I(t + .02, 1), I(t + .02, 2), I(t + .02, 3)) - V(I(t - .02, 1), I(t - .02, 2), I(t - .02, 3)); d = unita(d); n = unita(np.cross(V(1, 0, 0), d)); n = n if (n @ (c - V(-.05, 1.30, -.02))) > 0 else -n; w = I(t, 4); am = np.interp(t, [0, .25, .5, 1], [.010, .005, .013, .025])
        p = c + V(1, 0, 0) * x * w + V(0, -.16 * x * gradino(.35, 1, t) * w, 0) + n * am * (.55 * np.sin(x * 6.4 + 1.1 + t * 1.3) + .40 * np.sin(x * 12.2 + .4 - t * 2.))
        if t < .19:   # il lembo davanti sta appoggiato alle costole
            T_ = INV['torace']; q_ = p - T_.A; u_ = q_ @ T_.w; a_ = np.arctan2(q_ @ T_.Y, q_ @ T_.X); k = gradino(.19, .10, t); st_ = .0145 + am * .60 * (1 + np.sin(x * 9.4 + 1.1 + t * 3))
            for _ in range(5): a_ = a_ + np.clip((p - T_.punto(a_, u_, st_)) @ T_.Y / .13, -.2, .2)   # scende diritto: si adagia senza spostarsi di lato
            p = p * (1 - k) + T_.punto(a_, u_, st_) * k
        return INV['torace'].spingi(p, .020 + am * .3 * np.sin(x * 6.4)) if t > .36 else p
    def W(s, t):
        if t < .36: k = gradino(.125, .010, t); return {'mantello0': 1. - k, 'lembo': k}
        return tre_ossa(('mantello1', 'mantello2', 'mantello3', 'mantello4'), f(s, t)[1])
    telo(M, f, nx, ny, UIM, W, 1., (.0042, 0, 0)[liv]); return M.fine()
def fermaglio(liv):
    """Laccio stretto attorno al mantello raccolto, sopra la clavicola: segue la sezione vera della stoffa. I capi pendono appoggiati al telo. Con lui gli orli di lato, arrotolati: di taglio il telo ha un bordo pieno."""
    M = Maglia(); G = mantello(liv); n = (16, 9, 6)[liv]; r = .0044; A = np.linspace(0, 2 * np.pi, n + 1)[:-1]
    for k, y in enumerate((1.437, 1.4465)):
        Z = sezione_telo(G, y); o = (Z.max(0) + Z.min(0)) / 2; D = np.stack([np.cos(A), np.sin(A)], 1); h = ((Z - o) @ D.T).max(0) + r * .8; D2 = np.roll(D, -1, 0); h2 = np.roll(h, -1); de = D[:, 0] * D2[:, 1] - D[:, 1] * D2[:, 0]   # involucro convesso: incrocio delle tangenti vicine
        X = o + np.stack([(h * D2[:, 1] - h2 * D[:, 1]) / de, (h2 * D[:, 0] - h * D2[:, 0]) / de], 1); X = np.concatenate([X, X[:1]]); P = np.stack([X[:, 0], np.full(n + 1, y) + .003 * np.sin(np.arctan2(X[:, 1] - o[1], X[:, 0] - o[0]) * 2 + k), X[:, 1]], 1); w = [G['W'][np.argmin(((G['P'] - p) ** 2).sum(1))] for p in P]; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); cordino(M, P, r, lambda _, v: w[int(np.argmin(np.abs(L / L[-1] - v)))], CEL['laccio'], (4, 4, 3)[liv])
    if not liv:
        for d in (-.006, .008):
            yy = np.linspace(1.444, 1.352, 9); u = np.linspace(0, 1, 9); rr = np.interp(u, [0, .15, .4, .8, .9, 1], [.0052, .0040, .0034, .0034, .0044, .0050]); R = [sul_telo(G, -.112 + d * (1 + 2.2 * a) + .002 * np.sin(a * 5), y, q) for a, y, q in zip(u, yy, rr)]; P = np.array([p for p, _ in R]); P[:2, 2] += (.0075, .003); P[1:-1, 2] = np.maximum(P[1:-1, 2], (P[:-2, 2] + P[2:, 2]) / 2); cordino(M, P, rr, lambda _, v: R[int(round(v * 8))][1], CEL['laccio'], 4)
    if liv < 2:
        nx, ny = ((14, 17), (7, 9))[liv]; g = G['P'][:nx * ny].reshape(ny, nx, 3); w = G['W'][:nx * ny].reshape(ny, nx, -1); a = 1
        for c, b in ((0, ny - 1), (nx - 1, ny - 2 + liv)): cordino(M, g[a:b + 1, c], np.interp(np.arange(b + 1 - a), [0, 1, b - a - 2, b - a], [.0024, .0036, .0034, .0020]), (lambda W: lambda _, v: W[int(round(v * (len(W) - 1)))])(w[a:b + 1, c]), CEL['lino'], (4, 3)[liv], V(.62, .47, .34))
    return M.fine()
CAPPA = np.array([(0, .103, .004, .005, -.012), (.12, .098, .044, .055, -.014), (.26, .062, .086, .108, -.012), (.40, .004, .098, .122, -.014), (.54, -.060, .096, .112, -.026), (.66, -.118, .092, .092, -.036), (.78, -.162, .122, .108, -.036), (.89, -.190, .176, .138, -.030), (1., -.262, .214, .160, -.026)])
def cappuccio(liv):
    """Cappuccio logoro degli arcieri: avvolge il cranio e scende in una mantellina sulle spalle."""
    M = Maglia(); nx, ny = ((19, 13), (11, 8), (7, 6))[liv]; I = lambda t, k: np.interp(t, CAPPA[:, 0], CAPPA[:, k])
    def f(s, t):
        ap = np.interp(t, [0, .2, .3, .45, .62, .75, 1], [2, 30, 52, 50, 30, 14, 10]); a = np.radians(ap + (360 - 2 * ap) * s); k = np.interp(t, [0, .4, .7, 1], [0, .004, .010, .022]); pi = k * (.6 * np.sin(a * 5 + t * 3) + .5 * np.sin(a * 9 + 1.7)); av = .020 * np.exp(-((min(s, 1 - s)) / .09) ** 2) * np.exp(-((t - .30) / .16) ** 2); rx, rz = I(t, 2) + pi, I(t, 3) + pi
        return V(rx * np.sin(a), TE[1] + I(t, 1) + (.010 * np.sin(a * 3 + 1)) * gradino(.7, 1, t), TE[2] + I(t, 4) + rz * np.cos(a) + av)
    def W(s, t): k = gradino(.50, .66, t); q = gradino(.70, .84, t); return {'testa': (1 - k), 'collo': k * (1 - q), 'torace': k * q}
    telo(M, f, nx, ny, (UIM[0], UIM[1] + .10 * (UIM[3] - UIM[1]), UIM[2], UIM[3]), W, 1., (.0038, 0, 0)[liv]); return M.fine()

# ---------------------------------------------------------------- colori
def mix(a, b, t): return a + (np.asarray(b) - a) * np.asarray(t)[:, None]
def crepe(p, largo=.0007, passo=(24, 7, 24)):
    """Crepe sottili di larghezza costante, lungo l'osso, interrotte da una maschera cosi' non chiudono mai un anello."""
    v = V(*passo); f = lambda x: RUM.nuvole(x * v + (RUM(x * 60)[:, None] - .5) * .25, 2); n = f(p); e = .0006; g = np.sqrt(sum((f(p + V(*(e * (i == j) for i in range(3)))) - n) ** 2 for j in range(3))) / e
    m = gradino(.50, .60, RUM2(p * V(21, 15, 21) + 3)) * gradino(.45, .56, RUM(p * V(9, 12, 9) + 17)); return gradino(largo, largo * .3, np.abs(n - .5) / (g + 1.)) * m
VENE = [[(0, .012), (-.004, .044), (-.010, .084)], [(.004, .012), (.013, .040), (.012, .066)], [(-.010, .013), (-.034, .030), (-.049, .058)], [(.011, .014), (.030, .028), (.040, .033)], [(-.006, .030), (-.020, .036)], [(.004, .032), (.018, .038)]]
def vene(x, y):
    """Nervature incise nei petali del fregio (1 = fondo del solco)."""
    d = np.full(np.shape(x), 9.)
    for L in VENE:
        L = np.array(L) * 1.06
        for (ax, ay), (bx, by) in zip(L, L[1:]): t = np.clip(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1); d = np.minimum(d, np.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)))
    return gradino(.0017, .0007, d)
AMMACCATURE = [(V(.62, .42, .48), .0048, .030), (V(-.60, .50, -.62), .0066, .040), (V(.45, .55, -.70), .0050, .028)]   # verso, profondita', raggio
def colora(tipo, p, n, cav, sporge, ao):
    """Colore, ruvidita', metallo e altezza del dettaglio fine (per le normali)."""
    N1, N2 = RUM.nuvole(p * 13, 3), RUM2.nuvole(p * 70, 3); u = np.ones(len(p)); um = u * 0
    if tipo in ('osso', 'cranio'):
        c = mix(np.tile(V(.735, .650, .490), (len(p), 1)), V(.850, .790, .650), gradino(.42, .68, N1)); c = mix(c, V(.560, .440, .275), gradino(.50, .30, N1 + .3 * (N2 - .5)) * .75); c = mix(c, V(.86, .79, .64), sporge * .45)
        lungo = RUM.nuvole(p * V(160, 26, 160), 2); c = c * (.80 + .36 * lungo[:, None]); cr = np.maximum(crepe(p, .0008, (26, 20, 26)) if tipo == 'cranio' else crepe(p, .0010), .8 * crepe(p + 5, .0006, (40, 30, 40))); por = gradino(.70, .84, RUM2(p * 420)); c = mix(c, V(.20, .135, .080), np.clip(cr * .85 + por * .30 * gradino(.42, .62, N1), 0, 1))
        terra = np.clip(cav * 1.1 + gradino(.75, .35, ao) * .75 + gradino(.60, .02, p[:, 1]) * .55 * (.4 + 1.1 * N1) + gradino(.52, .68, RUM2.nuvole(p * 9 + 2, 3)) * .42, 0, 1); c = mix(c, V(.235, .165, .100) * (1 + 0), terra * .74); mu = gradino(.60, .72, RUM.nuvole(p * 8 + 4, 2)) * gradino(.2, .8, n[:, 1]); c = mix(c, V(.30, .33, .17), mu * .45)
        if tipo == 'cranio':   # orbite, naso e interno della bocca: buio vero
            q = np.stack([np.abs(p[:, 0]), p[:, 1] - TE[1], p[:, 2] - TE[2]], 1); bu = gradino(1.12, .78, np.linalg.norm((q - V(.0305, -.005, .054)) / V(.0215, .0185, .030), axis=1)); bu = np.maximum(bu, gradino(1.1, .7, np.linalg.norm((q - V(.0055, -.026, .080)) / V(.0100, .0190, .0125), axis=1))); bu = np.maximum(bu, gradino(.0265, .0235, q[:, 0]) * gradino(-.040, -.046, q[:, 1]) * gradino(-.080, -.070, q[:, 1]) * gradino(.066, .058, q[:, 2]) * gradino(-.04, -.02, q[:, 2])); c = mix(c, V(.020, .015, .012), bu); terra = np.maximum(terra, bu)
        return c, .62 + .28 * terra, um, lungo * .25 + N2 * .35 - cr * 1.3 - por * .32
    if tipo in ('metallo', 'bronzo', 'arma', 'ancora'):   # ferro scuro con la ruggine che sfuma, bronzo ossidato
        g_ = RUM.nuvole(p * 17, 4) * .72 + RUM2.nuvole(p * 75, 3) * .28 + cav * .22 - sporge * .10; e_ = p - TE - V(0, .0150, -.0085); solco = um if tipo != 'metallo' else np.clip(gradino(.0155, .003, np.abs((np.degrees(np.arctan2(e_[:, 0], e_[:, 2])) + 18) % 36 - 18) / 57.3 * np.hypot(e_[:, 0], e_[:, 2])) + gradino(.034, .010, e_[:, 1]) * (e_[:, 1] > 0), 0, 1); g_ = g_ + (.13 * solco + .035 if tipo == 'metallo' else .20 if tipo == 'ancora' else -.055 if tipo == 'arma' else 0); rug = np.clip((g_ - .43) / .26, 0, 1); lu = V(.225, .208, .186) if tipo == 'metallo' else V(.315, .310, .312); c = np.tile(lu, (len(p), 1)) * (.72 + .56 * N2[:, None]); c = mix(c, lu * 1.9, sporge * .60 * (1 - .6 * rug)); c = mix(c, V(.290, .160, .092) * (.75 + .5 * N1[:, None]), rug ** .8 * .88); c = mix(c, V(.115, .066, .045), gradino(.62, 1., rug) * .75); met = (.62 if tipo == 'metallo' else .85) * (1 - rug) ** 1.5; ruv = (.60 if tipo == 'metallo' else .42) + (.32 if tipo == 'metallo' else .44) * rug + .14 * (N2 - .5) + .10 * (N1 - .5); h = N2 * .4 - rug * .5 + RUM(p * 260) * .6 * rug
        if tipo in ('metallo', 'bronzo'):
            q = p - TE; br = np.ones(len(p)) if tipo == 'bronzo' else np.clip(gradino(.0085, .0065, np.abs(q[:, 1] - .016)) + gradino(.0052, .0038, np.abs(q[:, 0])) * (q[:, 1] > .030) + gradino(.103, .108, q[:, 1]), 0, 1); ox = RUM.nuvole(p * 21 + 8, 4); cb = np.tile(V(.345, .245, .140), (len(p), 1)) * (.62 + .76 * N2[:, None]); cb = mix(cb, V(.185, .140, .090), gradino(.46, .70, ox) * .80); cb = mix(cb, V(.60, .455, .26), sporge * .70 * gradino(.62, .42, ox)); cb = mix(cb, V(.215, .330, .265), np.clip(gradino(.50, .72, RUM2.nuvole(p * 27 + 3, 3)) * .75 + cav * .55, 0, 1) * .80)
            c = mix(c, cb, br); met = met * (1 - br) + br * .55 * (1 - gradino(.48, .7, ox) * .5); ruv = ruv * (1 - br) + br * (.46 + .26 * gradino(.45, .68, ox)); c = mix(c, V(.060, .045, .034), np.clip(cav * 1.1, 0, 1) * .75)
            if tipo == 'bronzo': inc = vene(q[:, 0], q[:, 1] - .018); lume = gradino(.0030, .0016, np.abs(vene(q[:, 0] + .0011, q[:, 1] - .0191) - .5) * .004) * (1 - inc)
            else: y_ = (q[:, 1] - .016) / .0078; an = np.arctan2(q[:, 0], q[:, 2]) * 15.; fa = (np.abs(y_) < 1.05) * gradino(-.2, .5, br); onda = np.abs(y_ - .42 * np.sin(an * 2)); inc = np.maximum(gradino(.26, .10, onda), gradino(.16, .06, np.abs(np.abs(y_) - .80))) * fa; lume = gradino(.42, .30, onda) * (1 - inc) * fa
            c = mix(c, V(.055, .060, .042), inc * .85); c = mix(c, V(.62, .47, .27), lume * .40 * gradino(.72, .45, ox)); h = h - inc * 1.7; ruv = np.clip(ruv + inc * .2, 0, 1); met = met * (1 - inc * .7)
        elif tipo == 'ancora':   # ferro mangiato dal mare: scaglie, croste di sale, presa di corda
            z = p[:, 2] - ACC['acc_ancora'][2]; sa = gradino(.56, .70, RUM2.nuvole(p * 23 + 7, 4) + .10 * cav + .06 * n[:, 1]); sca = gradino(.030, .008, np.abs(RUM.nuvole(p * 60 + 5, 2) - .5)); c = c * (1 - .45 * sca)[:, None]; c = mix(c, V(.06, .042, .032), np.clip(cav * 1.1, 0, 1) * .7); c = mix(c, V(.68, .67, .62) * (.72 + .5 * N2[:, None]), sa * .85); h = h - sca * 1.2 + sa * (.8 + 1.6 * RUM(p * 300)); met = met * (1 - sa) * .7; ruv = np.clip(ruv + .12 + sa * .2, 0, 1)
            im = gradino(.092, .086, np.abs(z + .005)); f = np.sin(z * 900 + np.arctan2(p[:, 1] - ACC['acc_ancora'][1], p[:, 0] - ACC['acc_ancora'][0]) * 2) * .5 + .5; c = mix(c, V(.37, .29, .19) * (.45 + .75 * f[:, None]) * (.7 + .6 * N2[:, None]), im); h = h * (1 - im) + im * f * 1.4; met = met * (1 - im); ruv = np.maximum(ruv, im * .95)
        else:
            c = mix(c, V(.10, .075, .055), np.clip(cav * 1.1, 0, 1) * .7); z = p[:, 2] - ACC['acc_spada'][2]; im = gradino(.060, .054, z) * gradino(-.088, -.082, z); c = mix(c, V(.150, .070, .050) * (.7 + .6 * N2[:, None]), im); met = met * (1 - im); ruv = np.maximum(ruv, im * .85); dy = p[:, 1] - ACC['acc_spada'][1] - np.interp(z, (.06, .25, .45, .62, .72, .80), (0, 0, .004, .012, .030, .052)); dal = dy + np.interp(z, (.06, .25, .45, .62, .72, .80), (.0225, .0235, .0270, .0330, .0230, .0040)); la = (z > .092) * 1.; vivo = gradino(.80, .55, g_ + .10 * (N2 - .5)); tempra = gradino(.0125 + .0022 * np.sin(z * 190), .0095, dal) * la; c = mix(c, V(.42, .415, .405) * (.8 + .4 * N2[:, None]), tempra * .55 * vivo); filo = gradino(.0082, .0056, dal) * la * (.62 + .38 * vivo); c = mix(c, V(.72, .71, .68), filo * .92); ruv = ruv * (1 - filo) + .30 * filo; met = met * (1 - filo) + .85 * filo; rug = rug * (1 - filo)
            tr = gradino(.100, .115, z) * gradino(.36, .33, z); vite = np.maximum(gradino(.0016, .0007, np.abs(dy - .0105 - .0042 * np.sin(z * 150))), gradino(.0026, .0014, np.hypot(dy - .0105 + .0030 * np.sign(np.sin(z * 150)), ((z * 150 / np.pi) % 1 - .5) * np.pi / 150))) * tr; c = mix(c, V(.58, .44, .235) * (.8 + .4 * N1[:, None]), vite * .85); h = h - vite * 1.1; ruv = ruv * (1 - vite) + .42 * vite   # tralcio intarsiato in bronzo
            gu = gradino(.056, .06, z) * gradino(.092, .086, z) + gradino(-.082, -.088, z); c = mix(c, V(.30, .215, .12) * (.7 + .5 * N1[:, None]), gu * .85)
        return c, np.clip(ruv, .2, 1), np.clip(met, 0, 1), h
    if tipo == 'corda': c = V(.34, .245, .155) * (.55 + .85 * N2[:, None]); c = mix(c, V(.30, .085, .060), gradino(.50, .68, N1) * .6); f = np.sin((p[:, 0] * .7 + p[:, 1] * 1.6 + p[:, 2] * .7) * 1500) * .5 + .5; return mix(c * (.75 + .4 * f[:, None]), V(.16, .08, .05), np.clip(cav, 0, 1) * .55), u * .92, um, f * .8
    ven = RUM.nuvole(p * V(220, 9, 220), 3) if tipo == 'legno' else RUM.nuvole(p * V(120, 7, 90), 3)
    if tipo == 'legno':
        c = mix(np.tile(V(.250, .130, .070), (len(p), 1)), V(.42, .27, .15), gradino(.35, .7, ven)); c = mix(c, V(.60, .47, .33), sporge * .45); q = (p - ACC['acc_arco'])[:, [0, 2, 1]] * V(1, 1, -1); h = np.abs(q[:, 1]); fa = np.clip(gradino(.085, .080, h) + gradino(.016, .012, np.abs(h - .30)) + gradino(.013, .010, np.abs(h - .52)), 0, 1) * (q[:, 2] > -.10); c = mix(c, V(.36, .07, .05) * (.7 + .7 * N2[:, None]), fa); co = (q[:, 2] < -.092) * (h < .63); c = np.where(co[:, None], V(.62, .56, .44), c); return c * (.8 + .4 * N1[:, None]), u * .72, um, ven * .8
    q = p - ACC['acc_scudo']; r = np.hypot(q[:, 1] / .285, q[:, 2] / .234); an = np.arctan2(q[:, 2] / .234, q[:, 1] / .285); asse_ = np.abs(((q[:, 2] / .058) % 1) - .5); c = mix(np.tile(V(.225, .140, .085), (len(p), 1)), V(.40, .27, .17), gradino(.35, .7, ven)); la = gradino(.42, .58, RUM.nuvole(p * 11 + 2, 3)); c = mix(c, V(.285, .080, .058) * (.7 + .6 * N2[:, None]), la * (n[:, 0] > .2) * .9); c = mix(c, V(.05, .03, .02), gradino(.46, .495, asse_) * .85)
    cer = gradino(.025, .018, np.abs(r - .60)) * (n[:, 0] > .2) * gradino(.7, .5, N1); c = mix(c, V(.40, .30, .17), cer * .7); cr = np.abs(((an - np.pi / 4) / (np.pi / 2) + .5) % 1 - .5) * r * .42 < .0165; fe = np.clip((r > .945) * 1. + (r < .23) + cr * (n[:, 0] > .1) * 1., 0, 1); ru = gradino(.45, .62, RUM.nuvole(p * 24, 3)); f_ = mix(V(.28, .275, .28) * (.8 + .5 * N2[:, None]), V(.33, .165, .08), ru * .8); c = mix(c, f_, fe); c = mix(c, V(.60, .58, .55), fe * sporge * .6); c = mix(c, V(.09, .06, .04), np.clip(cav, 0, 1) * .75)
    return c, .80 - .3 * fe * (1 - ru), fe * (.8 - .7 * ru), ven * .7 * (1 - fe) - gradino(.44, .5, asse_) * (1 - fe) * 1.5 + N2 * .4

def dipingi_lamelle(L):
    """Fascia bassa dell'atlante: 10 piastre di lacca antica tutte diverse, radice, lino, cuoio, cinghia, laccio."""
    v0 = int(round(FASCIA * L)); H = L - v0; C, Nn, O = np.zeros((H, L, 3)), np.zeros((H, L, 3)), np.zeros((H, L, 3)); k = lambda a, b, t: a + (np.asarray(b) - a) * np.asarray(t)[..., None]
    for c in range(16):
        x0, x1, y0, y1 = c % 8 * L // 8, (c % 8 + 1) * L // 8, c // 8 * H // 2, (c // 8 + 1) * H // 2; x, y = np.meshgrid((np.arange(x1 - x0) + .5) / (x1 - x0), (np.arange(y1 - y0) + .5) / (y1 - y0)); x = (x - .05) / .90; y = (y - .035) / .93; p = np.stack([x * .55, y * .66, 0 * x + c * 3.7 + 1], -1).reshape(-1, 3); r = lambda f, o=3, R=RUM: R.nuvole(p * np.asarray(f), o).reshape(x.shape)
        N1, N2, N3 = r(4.5), r(36, 3, RUM2), r(11, 4); m = np.zeros(x.shape); ru = np.full(x.shape, .85); q = np.ones(x.shape + (3,))
        if c < 10:   # lacca quasi nera, a tratti sangue di bue, consumata fino al cuoio; filo di bronzo solo dove resiste
            q = q * V(.150, .124, .108); q = k(q, V(.300, .115, .084), gradino(.50, .68, N1 + .12 * np.sin(c * 2.3)) * (.75 if c % 3 == 0 else .30)); q = q * (.72 + .56 * N2)[..., None]; ru = .46 + .22 * N2; bordo = np.minimum(np.minimum(x, 1 - x), np.minimum((1 - y) * 1.15, y + .02)); cons = gradino(.10, .0, bordo - .10 * (N3 - .42)) * gradino(.30, .55, N3); q = k(q, V(.365, .250, .165), cons * .85); ru = ru + .28 * cons
            filo = gradino(.030, .012, bordo + .022 * (N2 - .5)) * gradino(.40, .56, r(6, 2, RUM2)); q = k(q, V(.46, .345, .205) * (.8 + .4 * N3[..., None]), filo * .9); m = .55 * filo; ru = ru * (1 - filo) + .48 * filo
            gr = np.zeros(x.shape); rn = np.random.default_rng(SEME + 60 + c); rl = np.random.default_rng(SEME + 90 + c)
            for _ in range(5): a = rn.random(2); d = rn.normal(0, 1, 2); d /= np.hypot(*d); l_ = .10 + .28 * rn.random(); s_ = np.clip((x - a[0]) * d[0] + (y - a[1]) * d[1], 0, l_); gr = np.maximum(gr, gradino(.012, .004, np.hypot(x - a[0] - s_ * d[0], y - a[1] - s_ * d[1])) * (.5 + .5 * rn.random()))   # graffi
            q = k(q, V(.36, .25, .165), gr * .7); cre = gradino(.030, .010, np.abs(r((14, 22, 1), 2) - .5)) * gradino(.45, .60, N1); q = q * (1 - .45 * cre)[..., None]; h = gradino(0, .07, bordo) * 1.3 - .5 * gr - .5 * cre - .35 * cons + .14 * N2 + .5 * filo
            for g_i, lx in enumerate((.275, .365, .635, .725)):   # due coppie di cordoncini, dal foro fino alla riga sotto
                co = g_i // 2; sorte = rl.random(6)
                if sorte[0] < .17: q = k(q, V(.022, .016, .012), gradino(.045, .028, np.hypot(x - lx, (y - .40) * .8))); continue   # qui il laccio non c'e' piu': resta il foro
                rotto = sorte[1] < .20; a = .36 + .10 * sorte[2]; b = a + .10 + .22 * sorte[3] if rotto else 1.1; lx = lx + .030 * (sorte[4] - .5); largo = .024 + .016 * sorte[5]; molle = .006 + .026 * (sorte[2] > .7); dx = np.abs(x - lx - molle * np.sin(y * (5 + 4 * sorte[3]) + c + g_i) - (.10 * (sorte[0] - .5) * np.clip(y - a, 0, 1) if rotto else 0)); z = gradino(largo + .010, largo, dx) * (y > a) * (y < b); tr = .5 + .5 * np.sin(y * 88 + (x - lx) * 70); la = k(np.ones(x.shape + (3,)) * V(.335, .100, .076) * (.75 + .5 * sorte[1]), V(.40, .290, .205), np.clip(gradino(.48, .74, N1) * .7 + .75 * (sorte[4] > .72), 0, 1))
                q = q * (1 - .5 * gradino(.070, .036, dx) * (y > a) * (y < b))[..., None]; q = q * (1 - z)[..., None] + la * ((.66 + .34 * tr) * (.85 + .4 * N2) * z)[..., None]; h = h * (1 - z) + z * (1.6 + .5 * tr); m = m * (1 - z); ru = ru * (1 - z) + .95 * z; fo = gradino(.050, .030, np.hypot(x - lx, (y - a + .02) * .8)); q = k(q, V(.022, .016, .012), fo); h = h - fo * 1.3; ru = ru * (1 - .0 * fo); q = k(q, V(.21, .095, .045), gradino(.07, .02, np.abs(x - lx)) * gradino(a - .02, a - .06, y) * gradino(a - .22, a - .05, y) * .5 * N3)
            fa = gradino(.50, .78, r(7, 3, RUM2)) * .40; q = k(q, V(.255, .195, .130), fa); ru = np.clip(ru + .3 * fa, 0, 1); m = m * (1 - fa)
        elif c == CEL['radice']: ve = r((26, 5, 1)); q = q * V(.235, .165, .105) * (.45 + 1.1 * ve[..., None]); q = k(q, V(.215, .235, .115), gradino(.52, .68, N1) * .7); h = ve * 2.2; ru[:] = .95
        elif c == CEL['lino']: tr = r((90, 8, 1), 2) * .5 + r((8, 90, 1), 2) * .5; q = q * V(.470, .400, .300) * (.55 + .85 * tr[..., None]); q = k(q, V(.215, .145, .090), gradino(.46, .74, N1) * .75); q = k(q, V(.16, .11, .075), gradino(.10, .0, np.minimum(x, 1 - x) + .05 * (N2 - .5)) * .7); h = tr * 1.6; ru[:] = .96
        elif c in (12, 13): q = q * V(.195, .130, .088) * (.55 + .85 * N3[..., None]); q = k(q, V(.265, .180, .115), gradino(.55, .75, N1) * .45); gra = r(60, 2); h = gra * 1.0 - gradino(.03, .01, np.abs(r(9, 2, RUM2) - .5)) * .9; ru = .70 + .2 * N3
        elif c == CEL['cinghia']: q = q * V(.190, .115, .072) * (.6 + .8 * N3[..., None]); e = np.minimum(x, 1 - x); q = k(q, V(.36, .245, .155), gradino(.10, .02, e + .04 * (N2 - .5)) * .7); pu = gradino(.030, .015, np.abs(e - .17)) * (np.sin(y * 62) > -.2); q = k(q, V(.42, .32, .20), pu * .8); h = gradino(0, .12, e) * 1.2 + pu * .7 + r(50, 2) * .5; ru = .66 + .2 * N3
        else: tr = .5 + .5 * np.sin(y * 70 + x * 12.6); q = q * V(.262, .082, .062) * ((.55 + .45 * tr) * (.7 + .6 * N2))[..., None]; q = k(q, V(.33, .22, .15), gradino(.52, .72, N1) * .6); h = tr * 1.5; ru[:] = .95
        s_ = L / 512 * 1.5; n = unita(np.stack([-np.gradient(h, axis=1) * s_, -np.gradient(h, axis=0) * s_, np.ones_like(h)], -1)); C[y0:y1, x0:x1], Nn[y0:y1, x0:x1], O[y0:y1, x0:x1] = q, n, np.stack([np.ones_like(h), np.clip(ru, .2, 1), np.clip(m, 0, 1)], -1)
    return v0, np.clip(C, 0, 1), Nn, O

def dipingi_stoffe(L):
    """Teli logori color terra: trama grossa, polvere, orlo tinto quasi perso, buchi e frange fini."""
    c = np.zeros((L, L, 3)); al = np.zeros((L, L)); nr = np.zeros((L, L, 3)); nr[..., 2] = 1; dove = np.zeros((L, L), bool)
    for i, ((u0, v0, u1, v1), base, orlo_c) in enumerate(((UIA, V(.620, .500, .365), V(.420, .150, .110)), (UIP, V(.580, .465, .340), V(.400, .145, .108)), (UIM, V(.450, .450, .372), V(.450, .320, .200)))):
        a, b, x0, x1 = max(int(v0 * L) - 1, 0), int(v1 * L) + 1, int(u0 * L) - 1, int(u1 * L) + 1; X, Y = np.meshgrid(np.linspace(0, 1, x1 - x0), np.linspace(0, 1, b - a)); k_ = (u1 - u0) / (v1 - v0); p = np.stack([X * k_ * 2.4, Y * 2.4, 0 * X + i * 5.1], -1).reshape(-1, 3); r = lambda f, o=3, R=RUM: R.nuvole(p * np.asarray(f), o).reshape(X.shape); N1, N2 = r(3.), r(30., 3, RUM2); tr = r((70, 7, 1), 2) * .5 + r((7, 70, 1), 2) * .5; m = lambda a_, b_, t: a_ + (np.asarray(b_) - a_) * t[..., None]
        pa = 4. if L > 600 else 3.; xp, yp = np.meshgrid(np.arange(x1 - x0), np.arange(b - a)); xp = (xp - xp.mean()) * np.maximum(np.interp(Y * .955, MANTO[:, 0], MANTO[:, 4]) / .17, .42) if i == 2 else xp; xp = xp + 1.3 * (r(6., 2) - .5); yp = yp + 1.3 * (r(6., 2, RUM2) - .5); sx, sy = np.abs(np.sin(np.pi * xp / pa)), np.abs(np.sin(np.pi * yp / pa)); sopra = (np.floor(xp / pa) + np.floor(yp / pa)) % 2 < 1; tela = np.where(sopra, sx * (.70 + .30 * sy), .82 * sy * (.70 + .30 * sx)); tr = (.60 * tela + .40 * tr) if L > 300 else tr   # tela a filo grosso: un filo sopra e uno sotto
        q = np.ones(X.shape + (3,)) * base * (.55 + .85 * N1[..., None]) * (.55 + .9 * tr[..., None]); q = m(q, V(.390, .330, .240), gradino(.52, .76, r(5., 4, RUM2)) * .40); q = m(q, V(.190, .140, .098), gradino(.58, .80, r(4.2, 3) + .12 * Y) * .60); bd = np.minimum(X, 1 - X); q = m(q, orlo_c * (.7 + .6 * N2[..., None]), gradino(.150, .135, bd + .015 * (N1 - .5)) * gradino(.70, .45, N2 * .6 + N1 * .4)); q = m(q, V(.36, .275, .155), gradino(.012, .005, np.abs(bd - .165)) * gradino(.55, .42, N2) * .8); q = m(q, V(.215, .158, .105), gradino(.50, 1.05, Y + (N1 - .5) * .5) * .70)
        u = lambda f, z, R=RUM: R(np.stack([X.ravel() * f * k_ + .35 * np.sin(Y.ravel() * 9 + X.ravel() * 5), Y.ravel() * 2.5, 0 * X.ravel() + i + z], 1)).reshape(X.shape); lar = RUM.nuvole(np.stack([X.ravel() * 9 * k_, 0 * X.ravel(), 0 * X.ravel() + i], 1), 3).reshape(X.shape); fili = u(30, 3) * .5 + u(17, 7) * .5; fondo = (.955 - .27 * lar - .15 * gradino(.25, .75, fili)) if i < 2 else (.985 - .15 * lar - .09 * gradino(.25, .75, fili)); lato = .035 * u(6, 9, RUM2) * np.clip(Y * 2, .3, 1); A = (Y < fondo) & (bd > lato * (.4 + fili)); A &= (Y > .010 + .055 * lar + .03 * fili) if i == 2 else True
        if i == 2: orlo = bd < .110 + .05 * (N1 - .5); A = np.where(orlo, (Y > .055) & (Y < np.where(X < .5, .985, .940)), A & (Y < .925))   # ai lati l'orlo cucito resiste piu' di tutto: di taglio non resta un filo di briciole
        A &= ~((RUM2.nuvole(p * 5.0 + 2, 3).reshape(X.shape) + .06 * (fili - .5) > (.735 if i < 2 else .775) - .08 * Y) & (Y > .40))
        k1 = max(1, round(L / 512)) * (2 if i == 2 else 1); magro = A.copy()
        for _ in range(k1): magro = magro & np.roll(magro, 1, 0) & np.roll(magro, -1, 0) & np.roll(magro, 1, 1) & np.roll(magro, -1, 1)
        pieno = A; A = magro; tieni = A & (Y < .16) & (Y > .06)
        for _ in range(1200):
            z = tieni.copy(); z[1:] |= tieni[:-1]; z[:-1] |= tieni[1:]; z[:, 1:] |= tieni[:, :-1]; z[:, :-1] |= tieni[:, 1:]; z &= A
            if (z == tieni).all(): break
            tieni = z
        for _ in range(k1 + 1): z = tieni.copy(); z[1:] |= tieni[:-1]; z[:-1] |= tieni[1:]; z[:, 1:] |= tieni[:, :-1]; z[:, :-1] |= tieni[:, 1:]; tieni = z & pieno
        A = tieni; q = q * (.62 + .38 * np.clip((fondo - Y) / .06, 0, 1))[..., None]; h = tr * 1.6 + N2 * .5; gx, gy = np.gradient(h, axis=1) * .8, np.gradient(h, axis=0) * .8; c[a:b, x0:x1] = q; sf = A.astype(float)
        for _ in range(2 if L > 600 else 1): sf = np.pad(sf, 1); sf = (sf[:-2] + 2 * sf[1:-1] + sf[2:]) / 4; sf = (sf[:, :-2] + 2 * sf[:, 1:-1] + sf[:, 2:]) / 4
        al[a:b, x0:x1] = np.clip(sf * 1.12, 0, 1); nr[a:b, x0:x1] = unita(np.stack([-gx, -gy, np.ones_like(gx)], -1)); dove[a:b, x0:x1] = True
    return dove, np.clip(c, 0, 1), al, nr

# ---------------------------------------------------------------- cottura
def cuoci_pezzi(pezzi, uvs, L, tutti, area):
    col, nor, orm, m = np.zeros((L, L, 3)), np.zeros((L, L, 3)), np.zeros((L, L, 3)), np.zeros((L, L), bool)
    for z, uv in zip(pezzi, uvs):
        P, T, cam = z.P, z.T, z.cam; tri, bar = Q.riempi(uv, L); k = (tri >= 0) & ~m; m |= k; t = tri[k]; b = bar[k][..., None]; I = T[t]; N = z.N; p, n0 = (P[I] * b).sum(1), unita((N[I] * b).sum(1)); e1, e2 = P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]; u = uv[t]; d1, d2 = u[:, 1] - u[:, 0], u[:, 2] - u[:, 0]; det = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; det = np.where(np.abs(det) < 1e-12, 1e-12, det)[:, None]
        Ta = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det; Bi = -(e2 * d1[:, :1] - e1 * d2[:, :1]) / det; Ta = unita(Ta - n0 * (Ta * n0).sum(1, keepdims=True)); Bi = unita(Bi - n0 * (Bi * n0).sum(1, keepdims=True)); q = p.copy()
        if getattr(z, 'guscio', False):   # calotta leggera: sta sotto la curva vera, quindi si cerca il ferro partendo da fuori (se no pesca il colore dell'interno)
            fatto = np.zeros(len(p), bool)
            for a in np.arange(.022, -.014, -.0008): x = p + n0 * a; v = ~fatto & (cam(x) < 0); q[v] = x[v]; fatto |= v
        for _ in range(3): q -= np.clip(cam(q), -.004, .004)[:, None] * cam.normale(q, .0015)
        ep = max(1, round(3.2 * (.001 if z.tipo in ('osso', 'cranio') else z.passo) / z.passo)) * z.passo / (1 if z.nome == 'elmo_alto' else 2);   # multipli di mezzo passo: i gradini della griglia si annullano
        n = unita(sum(cam.normale(q + V(a, b, c_) * z.passo * .5, ep) for a in (-1, 1) for b in (-1, 1) for c_ in (-1, 1))) if z.tipo == 'metallo' else cam.normale(q, ep); bad = (n * n0).sum(1) < .1; n[bad] = n0[bad]; q[bad] = p[bad]; ao = np.zeros(len(p))
        for h, w in ((.005, .25), (.012, .27), (.026, .26), (.050, .22)):
            x = q + n * h; d = cam(x) + z.oltre(x)   # fuori dalla griglia il campo non cresce piu': senza questo le punte si anneriscono
            for o in tutti:
                if o is z or o.tipo in ('arma', 'legno', 'scudo', 'ancora') or z.tipo in ('arma', 'legno', 'scudo', 'ancora'): continue
                d = np.minimum(d, o.vicino(x))
            ao += w * np.clip(1 - np.maximum(d, 0) / h, 0, 1)
        ao = np.clip(1 - ao * .95, .14, 1); piano = (lambda x: cam(x)) if z.tipo in ('osso', 'cranio') else (lambda x: sum(cam(x + V(a, b, c) * z.passo / 4) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)) / 8); cv = (piano(q + n * .0045) + z.oltre(q + n * .0045)) / .0045; cav = np.clip((1 - cv) * 1.6 - .15, 0, 1); spo = np.clip((.90 + piano(q - n * .0026) / .0026) * 3.2, 0, 1); c, ru, me, h = colora(z.tipo, q, n, cav, spo, ao); H = lambda x: colora(z.tipo, x, n, cav, spo, ao)[3]; e = .0011; n = unita(n - .00042 * (Ta * ((H(q + Ta * e) - h) / e)[:, None] + Bi * ((H(q + Bi * e) - h) / e)[:, None]) * 1.)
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
        c = P[T].mean(1) - TE; q = c * V(0, 1, 1) + np.abs(c) * V(1, 0, 0); lab[(np.linalg.norm((q - V(.031, -.005, .058)) / V(.0215, .0185, .021), axis=1) < 1)] = 10; lab[(np.linalg.norm((q - V(.006, -.026, .082)) / V(.0105, .020, .010), axis=1) < 1)] = 11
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
def isole(T, lab=None):
    """Pezze di triangoli collegati (con lab: solo dentro la stessa etichetta) e loro forma: 1 = disco, 0 = anello, 2 = bolla chiusa, sotto zero = piena di buchi."""
    lab = np.zeros(len(T), int) if lab is None else lab; E = {}; vic = [[] for _ in T]; R = []; visti = np.zeros(len(T), bool)
    for i, t in enumerate(T.tolist()):
        for x, y in ((0, 1), (1, 2), (2, 0)): E.setdefault((min(t[x], t[y]), max(t[x], t[y])), []).append(i)
    for v in E.values():
        if len(v) == 2 and lab[v[0]] == lab[v[1]]: vic[v[0]].append(v[1]); vic[v[1]].append(v[0])
    for i in range(len(T)):
        if visti[i]: continue
        st, c = [i], []; visti[i] = True
        while st:
            x = st.pop(); c.append(x)
            for y in vic[x]:
                if not visti[y]: visti[y] = True; st.append(y)
        t = T[c]; lati = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0); R.append((np.array(sorted(c)), len(np.unique(t)) - len(lati) + len(c)))
    return R
def senza_bolle(P, T):
    """Toglie i frammenti chiusi staccati e minuscoli: stanno dentro il pezzo, non si vedono e rubano spazio alla texture."""
    ar = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); via = [i for i, _ in isole(T) if ar[i].sum() < .004 * ar.sum()]
    return np.delete(T, np.concatenate(via), 0) if via else T
def svolgi_pezzi(pezzi, fascia, margine):
    """Un solo svolgimento per tutti i pezzi; il cranio riceve piu' spazio. Le pezze venute male si dividono e si riprova."""
    P = np.concatenate([z.P * z.denso + V(i * 3, 0, 0) for i, z in enumerate(pezzi)]); o = np.cumsum([0] + [len(z.P) for z in pezzi]); T = np.concatenate([z.T + a for z, a in zip(pezzi, o)]); lab = np.concatenate([bucce(z) + i * 10000 for i, z in enumerate(pezzi)]); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); ar = np.linalg.norm(fn, axis=1)
    for giro in range(7):   # una pezza piena di buchi o chiusa non si stende (e il risultato cambierebbe ogni volta): si divide prima, per direzione
        for k, (i, forma) in enumerate(isole(T, lab)):
            if forma == 1 or len(i) < 4: continue
            if giro > 1: q = P[T[i]].mean(1); a = np.ptp(q, 0).argmax(); lab[i] = (q[:, a] > np.median(q[:, a])) + 10 ** 8 * (giro + 1) + k * 100; continue   # piatta e traforata: a meta' per il lungo
            m = np.zeros_like(P); [np.add.at(m, T[i][:, j], fn[i]) for j in range(3)]; m = unita(m[T[i]].sum(1)) if giro == 0 else fn[i] / (ar[i][:, None] + 1e-15); a = np.abs(m).argmax(1); lab[i] = accorpa(T[i], a * 2 + (np.take_along_axis(m, a[:, None], 1)[:, 0] > 0), 5 - 2 * giro) + 10 ** 8 * (giro + 1) + k * 100
    meglio = (9., None)
    for giro in range(4):
        u = stendi(P, T, lab, margine); q, a2 = stiramento(P, T, u); segno = np.sign(a2[ar > 0].sum()); male = 0; nuovo = lab.copy(); costo = ar[(q < .30) | (q > 3.2)].sum() / ar.sum() + 2 * ar[np.sign(a2) != segno].sum() / ar.sum(); meglio = (costo, u) if costo < meglio[0] else meglio
        for l in np.unique(lab):
            i = np.where(lab == l)[0]; w = ar[i] / ar[i].sum(); storto = w[(q[i] < .30) | (q[i] > 3.2)].sum() + 2 * w[np.sign(a2[i]) != segno].sum()
            if storto > .12 and len(i) > 6 and giro < 3: male += 1; vn = np.zeros_like(P); [np.add.at(vn, T[i][:, j], fn[i]) for j in range(3)]; m = unita(vn[T[i]].sum(1)) if giro == 0 else fn[i] / (ar[i][:, None] + 1e-15); k = np.abs(m).argmax(1); nuovo[i] = accorpa(T[i], k * 2 + (np.take_along_axis(m, k[:, None], 1)[:, 0] > 0), (6 + 3 * (len(i) > 60), 3, 1)[giro]) + 10 ** 10 * (giro + 1) + l * 100
        if '--prova' in sys.argv or os.environ.get('GUARDA'): print(f'    pezze {len(np.unique(lab))}, da rifare {male}, area fuori scala {ar[(q < .30) | (q > 3.2)].sum() / ar.sum():.1%}, rovesciata {ar[np.sign(a2) != segno].sum() / ar.sum():.1%}')
        if not male: break
        lab = nuovo
    u = meglio[1] * fascia; c = np.cumsum([0] + [len(z.T) for z in pezzi]); return [u[a:b] for a, b in zip(c, c[1:])]

def geometria(z, uv, specchio=False):
    """Vertici divisi lungo le cuciture; specchio = copia per l'altro lato."""
    ch = np.concatenate([z.T.reshape(-1, 1), np.round(uv.reshape(-1, 2) * 1e5)], 1); _, i, inv = np.unique(ch, axis=0, return_index=True, return_inverse=True); vi = z.T.reshape(-1)[i]; P, N, F = z.P[vi], z.N[vi], inv.reshape(-1, 3); osso = z.osso
    if specchio: P, N, F = P * SP, N * SP, F[:, ::-1]; osso = osso[:-2] + '_d'
    W = np.zeros((len(P), len(OSSA))); W[:, IX[osso]] = 1; return dict(P=P, N=N, uv=uv.reshape(-1, 2)[i], W=W, F=F, C=np.ones((len(P), 3)))

def unisci_geo(L):
    o = np.cumsum([0] + [len(g['P']) for g in L]); return {**{k: np.concatenate([g[k] for g in L]) for k in ('P', 'N', 'uv', 'W', 'C')}, 'F': np.concatenate([g['F'] + a for g, a in zip(L, o)])}

def bagliore(liv, osso):
    """Fuoco fatuo in fondo alle orbite: un nucleo piccolo e la sua luce sull'osso. La luce usa i triangoli stessi del cranio, quindi da nessun lato esce dall'orbita; e' piu' forte sul fondo rivolto in su, che si vede dall'alto sotto la visiera."""
    R = []; n = (14, 10, 6)[liv]; g_r, forza, lar = ((1.0, 1.0, .0170), (1.25, 1.25, .0190), (1.6, 1.6, .0210))[liv]
    for s in (1, -1):
        d = unita(V(s * .14, -.02, 1)); u = unita(np.cross([0, 1, 0], d)); v = np.cross(d, u); c = TE + V(s * .0300, -.0090, .0500); P, N, C, F = [c + d * .0045], [d], [1.], [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
        for k, (r, z, al) in enumerate(((.0036, .0034, 1.), (.0066, .0004, .55), (.0125, -.0050, 0.))):   # calotta: il bordo si perde all'indietro
            for i in range(n): a = 2 * np.pi * i / n; P.append(c + (u * np.cos(a) + v * np.sin(a)) * r * g_r + d * z); N.append(d); C.append(al)
            if k: o = 1 + (k - 1) * n; F += [(o + i, o + n + i, o + n + (i + 1) % n) for i in range(n)] + [(o + i, o + n + (i + 1) % n, o + (i + 1) % n) for i in range(n)]
        A = osso['P'][osso['F']]; B = osso['N'][osso['F']]; ce = A.mean(1); k = (np.linalg.norm(A - c, axis=2).min(1) < lar * 2.1) & ((unita(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0])) * unita(c - ce)).sum(1) > -.75) & (ce[:, 2] > c[2] - .020) & (osso['W'][osso['F'][:, 0], IX['testa']] > .5); A, B = A[k], B[k]
        if liv < 2: m, q = [(X[:, [0, 1, 2]] + X[:, [1, 2, 0]]) / 2 for X in (A, B)]; A, B = [np.concatenate([np.stack([X[:, 0], Y[:, 0], Y[:, 2]], 1), np.stack([X[:, 1], Y[:, 1], Y[:, 0]], 1), np.stack([X[:, 2], Y[:, 2], Y[:, 1]], 1), Y]) for X, Y in ((A, m), (B, q))]
        A, B = A.reshape(-1, 3), unita(B.reshape(-1, 3)); e = c - A; l = np.linalg.norm(e, axis=1); su = gradino(-.25, .50, B[:, 1]); al = forza * np.exp(-(l / (lar * (1 + .40 * su))) ** 2) * gradino(lar * 2.1, lar * 1.4, l) * (.26 + .74 * su) * gradino(-.95, .10, (B * e).sum(1) / l)
        o = len(P); P = np.concatenate([np.array(P), A + B * .0005]); N = np.concatenate([np.array(N), B]); C = np.concatenate([np.array(C), np.clip(al, 0, (.52, .70, .9)[liv])]); F = np.array(F); vivi = C[o:].reshape(-1, 3).max(1) > .02; F = np.concatenate([F, (o + np.arange(len(A)).reshape(-1, 3))[vivi]])
        usati, F = np.unique(F, return_inverse=True); F = F.reshape(-1, 3); P, N, C = P[usati], N[usati], C[usati]; W = np.zeros((len(P), len(OSSA))); W[:, IX['testa']] = 1; R.append(dict(P=P, N=N, uv=np.zeros((len(P), 2)), W=W, F=F, A=C, C=np.ones((len(P), 3))))
    g = unisci_geo(R); del g['C']; return {**g, 'A': np.concatenate([x['A'] for x in R])}

# ---------------------------------------------------------------- posa: braccia e gambe con cinematica inversa
def terna(d, b): d = unita(np.asarray(d, float)); b = np.asarray(b, float); b = unita(b - d * (b @ d)); return np.stack([d, b, np.cross(d, b)], 1)
def piega(A, T, l1, l2, polo):
    v = T - A; D = np.linalg.norm(v); d = np.clip(D, abs(l1 - l2) * 1.05, (l1 + l2) * .998); u = v / D; a = (l1 * l1 - l2 * l2 + d * d) / (2 * d); p = np.asarray(polo, float); p = unita(p - u * (p @ u)); return A + u * a + p * np.sqrt(max(l1 * l1 - a * a, 0)), A + u * d, D - (l1 + l2)
E = lambda a: (lambda r: Rz(r[2]) @ Ry(r[1]) @ Rx(r[0]))(np.radians(np.asarray(a, float)))
SFORO = [0.]
def slerp(A, B, u):
    R = A.T @ B; c = np.clip((np.trace(R) - 1) / 2, -1, 1); a = np.arccos(c)
    if a < 1e-4: return A
    if a > 3.12: from movimento import _lerp; return _lerp(A, B, u)
    k = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]) / (2 * np.sin(a)); K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]); return A @ (np.eye(3) + np.sin(a * u) * K + (1 - np.cos(a * u)) * K @ K)
def posa(q):
    """q: pos e rot del bacino, gradi di schiena e testa; M = polso (nel telaio del torace a riposo), L = verso della lama, K = verso del gomito, D = apertura dita, P = piede (x, y, z, tallone, giro)."""
    z = (0, 0, 0); W, P = {}, {}; x = RIP
    def osso(n, R):
        p = PADRE[n]; W[n] = R if p is None else W[p] @ R; P[n] = x[n] + np.array(q.get('pos', z), float) if p is None else P[p] + W[p] @ (x[n] - x[p])
    osso('bacino', E(q.get('rot', z)))
    for n in ('lombi', 'torace', 'collo', 'testa'): osso(n, E(q.get(n, z)))
    osso('mandibola', E((q.get('bocca', 3.), q.get('storta', 0.), 0))); ve = q.get('vento', (0, 0))
    for n, v in (('mantello1', (ve[0] * .45, 0, ve[1] * .5)), ('mantello2', (ve[0] * .55, 0, ve[1] * .8)), ('mantello3', (ve[0] * .40 + ve[1] * .5, 0, ve[1]))): osso(n, E(v))
    for l, s in (('s', 1), ('d', -1)):
        o = lambda n: n + '_' + l; osso(o('clavicola'), E(q.get('C' + l, z))); a, b, c = [o(n) for n in ('omero', 'avambraccio', 'mano')]; osso(a, np.eye(3)); To = W['torace']; T = P['torace'] + To @ (np.array(q['M' + l], float) - x['torace'])
        l1, l2 = np.linalg.norm(x[b] - x[a]), np.linalg.norm(x[c] - x[b]); g, T, sf = piega(P[a], T, l1, l2, To @ np.array(q.get('K' + l, (s * .5, -.25, -1)), float)); SFORO[0] = max(SFORO[0], sf); W[a] = minima(To @ unita(x[b] - x[a]), g - P[a]) @ To; P[b] = g; av = T - g; W[o('spallaccio')], P[o('spallaccio')] = W[a], P[a]   # le righe basse dello spallaccio seguono il braccio finche' lo scheletro e' intero
        if s < 0: osso('mantello0', slerp(np.eye(3), W['torace'].T @ W['clavicola_d'], .5))
        L = To @ np.array(q.get('L' + l, (0, 0, 1)), float)
        W[b] = terna(av, L) @ terna(x[c] - x[b], (0, 0, 1)).T; P[c] = T; lama = unita(L); f0 = x[o('dita')] - x[c]; fd = unita(av) - lama * (unita(av) @ lama) * .85; W[c] = terna(lama, fd) @ terna((0, 0, 1) if s > 0 else PRESA @ V(0, 0, 1), f0).T
        cu = q.get('D' + l, 0.); storte = Rx(np.radians(10 * gradino(0, 20, -cu))) if s < 0 else np.eye(3); osso(o('dita'), storte @ Rz(np.radians(cu * s))); osso(o('falangi'), Rz(np.radians((cu * 1.3 + min(cu + 10, 0) * 2.3) * s)))   # D sotto zero = chiude; col pugno le dita girano di traverso, dritte sull'impugnatura
        a, b, c = [o(n) for n in ('femore', 'tibia', 'piede')]; osso(a, np.eye(3)); f = np.array(q.get('P' + l, (0,) * 5), float); R = Ry(np.radians(f[4] + s * 8)) @ Rx(np.radians(f[3])); perno = V(x[c][0], 0, .109 if f[3] > 0 else -.062); T = perno + np.array(f[:3]) + R @ (x[c] - perno)
        l1, l2 = np.linalg.norm(x[b] - x[a]), np.linalg.norm(x[c] - x[b]); av = Ry(np.radians(f[4] + s * 14)) @ np.array(q.get('G' + l, (0, 0, 1)), float); g, T2, sf = piega(P[a], T, l1, l2, av); SFORO[0] = max(SFORO[0], sf); W[a] = terna(g - P[a], av) @ terna(x[b] - x[a], (0, 0, 1)).T; P[b] = g; W[b] = terna(T2 - g, av) @ terna(x[c] - x[b], (0, 0, 1)).T; P[c] = T2; W[c] = R; osso(o('punta'), Rx(np.radians(-max(f[3], 0))))
        co = W['bacino'].T @ W[a]; an = np.degrees(np.arctan2(-co[2, 1] * -1, co[1, 1])); osso(o('faldaA'), E((np.clip(an * .80 - 3, -75 + 40 * np.clip(-q.get('rot', z)[0] / 80, 0, 1), 4), 0, s * 4))); osso(o('faldaP'), E((np.clip(an * .75 + 3, -4, 60), 0, s * 4))); q['_' + l] = an
    av = min(q['_s'], q['_d'], 0); di = max(q['_s'], q['_d'], 0); inc = -q.get('rot', z)[0]
    gA, gP = av * .60 + inc * .5, di * .50 + inc * .4   # davanti lo spinge il ginocchio che sale, dietro la gamba che spinge; sotto il ginocchio il telo ricade
    for n, v in (('stoffaA1', gA - ve[0] * .15), ('stoffaA2', -gA * .45 - ve[0] * .25), ('stoffaA3', -gA * .35 - ve[0] * .25), ('stoffaP1', gP + ve[0] * .45), ('stoffaP2', -gP * .30 + ve[0] * .45), ('stoffaP3', -gP * .30 + ve[0] * .35)): osso(n, E((v, 0, ve[1] * .5)))
    for n, p, _ in OSSA:
        if n not in W: osso(n, np.eye(3))
    return P, W

def chiavi(tappe, t):
    from movimento import chiavi as k; return k(tappe, t)
def fluide(tappe, t):
    """Come `chiavi`, ma il gesto passa dalle pose senza fermarsi: si ferma solo dove cambia verso o dove una posa e' ripetuta."""
    P = []; prec = {}
    for ti, q in tappe: prec = {**prec, **q}; P.append((ti, prec))
    if t >= P[-1][0]: return P[-1][1]
    T = np.array([p[0] for p in P]); i = max(int(np.searchsorted(T, t, 'right')) - 1, 0); R = {}; h = np.diff(T); u = (t - T[i]) / h[i]
    def pend(D, j): 
        if j == 0 or j == len(T) - 1: return np.zeros_like(D[0])
        a, b = D[j - 1] / h[j - 1], D[j] / h[j]; return np.where(a * b > 0, 2 * a * b / np.where(a + b == 0, 1, a + b), 0.)
    for k in set().union(*[p[1] for p in P]):
        v = [np.array(p[1].get(k, 0.), float) for p in P]; m = max(x.ndim and x.size or 0 for x in v); v = [np.zeros(m) if m and not x.ndim else x for x in v]; D = [b - a for a, b in zip(v, v[1:])]; m0, m1 = pend(D, i) * h[i], pend(D, i + 1) * h[i]; x = (2*u**3 - 3*u*u + 1) * v[i] + (u**3 - 2*u*u + u) * m0 + (3*u*u - 2*u**3) * v[i + 1] + (u**3 - u*u) * m1; R[k] = float(x) if x.ndim == 0 else x
    return R

GUARDIA = dict(pos=(0, -.030, 0), rot=(4, -8, 0), lombi=(5, -3, 1), torace=(8, -4, 2), collo=(0, 5, 0), testa=(-21, 10, 5), Ms=(.315, .935, .085), Ls=(.10, .12, 1), Md=(-.330, .960, .080), Ld=(-.12, -.42, 1), Ps=(.03, 0, .13, 0, 4), Pd=(-.03, 0, -.12, 0, -10), Ds=PUGNO, Dd=PUGNO, bocca=0., vento=(2., 0.), Cs=(0, 0, 0), Cd=(0, 0, 0), Ks=(.5, -.25, -1), Kd=(-.5, -.25, -1), Gs=(0, 0, 1), Gd=(0, 0, 1), storta=0.)
def caviglia(q, l):
    s = 1 if l == 's' else -1; f = np.array(q.get('P' + l, (0,) * 5), float); a = RIP['piede_' + l]; R = Ry(np.radians(f[4] + s * 8)) @ Rx(np.radians(f[3])); perno = V(a[0], 0, .109 if f[3] > 0 else -.062); return perno + f[:3] + R @ (a - perno)
def altezza(q, piedi, teso=.992):
    """Quota del bacino che tiene la gamba d'appoggio distesa (rapporto `teso`) senza mai farle perdere il terreno."""
    R = E(q.get('rot', (0, 0, 0))); p = np.array(q.get('pos', (0, 0, 0)), float); L = sum(np.linalg.norm(RIP[b] - RIP[a]) for a, b in (('femore_s', 'tibia_s'), ('tibia_s', 'piede_s'))) * teso; y = 9.
    for l in piedi: h = RIP['bacino'] + V(p[0], 0, p[2]) + R @ (RIP['femore_' + l] - RIP['bacino']); c = caviglia(q, l); o = np.hypot(*(h - c)[[0, 2]]); y = min(y, c[1] + np.sqrt(max(L * L - o * o, 1e-4)) - h[1])
    return y
def andatura(t, T, v, duty, alza, tallone, larg=.0, centro=0., calcio=16.):
    """Piedi: in appoggio arretrano alla velocita' del corpo (non scivolano). alza e tallone sono (sinistro, destro)."""
    S = v * duty * T; q = {}; su = []
    for i, (k, f0, s) in enumerate((('Ps', 0., 1), ('Pd', .5, -1))):
        f = (t / T - f0) % 1.; al, ta = alza[i], tallone[i]
        if f < duty: u = f / duty; su.append(k[1]); q[k] = (s * larg, 0., S * (.5 - u) + centro, -12 * (1 - gradino(0, .16, u)) + ta * gradino(.52, 1.02, u), 0.)
        else:
            u = (f - duty) / (1 - duty); m = -S / duty * (1 - duty) * .55; h = u; zz = (2*h**3 - 3*h*h + 1) * -S / 2 + (h**3 - 2*h*h + h) * m + (3*h*h - 2*h**3) * S / 2 + (h**3 - h*h) * m; q[k] = (s * (larg + .02 * np.sin(np.pi * u)), al * np.sin(np.pi * u ** .85) ** 1.2, zz + centro, ta * (1 - gradino(0, .78, u)) + calcio * np.sin(np.pi * u) - 12 * gradino(.60, 1, u), 0.)
    return q, su
VP, TP, VC, TC = .95, 1.12, 3.4, .62; DP, DC = .62, .34
def fermo(t):
    w = 2 * np.pi * t / 4; s = np.sin; tic = gradino(2.0, 2.08, t) * (1 - gradino(2.3, 2.42, t)); tic2 = gradino(2.12, 2.18, t) * (1 - gradino(2.22, 2.28, t)); G_ = GUARDIA; r = s(2 * w)
    return {**G_, 'pos': (.010 * s(w), -.034 + .004 * r, 0), 'lombi': (5 + .8 * r, -3, 1 + 1.2 * s(w)), 'torace': (8 + 1.5 * r, -4 + 2 * s(w), 2), 'testa': (-21 - 1.2 * r + 5 * tic, 10 + 14 * tic - 6 * s(w), 5 + 13 * tic - 9 * tic2), 'bocca': max(.6 + .6 * r, 0) + 9 * tic2 + 4 * tic, 'Md': (-.330, .960 + .006 * r, .080 + .010 * s(w)), 'Ms': (.315, .935 + .006 * r, .085), 'Ds': PUGNO + 1.5 * r, 'vento': (3 + 3 * s(w + .7), 2 * s(w))}
def _passo(t):
    w = 2 * np.pi * t / TP; s, c = np.sin, np.cos; q, su = andatura(t, TP, VP, DP, (.085, .012), (26, 44), .018, -.015, 12.); j = np.sin(4 * w) * .5; zoppo = np.clip(-s(w), 0, 1) ** 2   # la destra trascina: il corpo ci cade sopra
    return {**GUARDIA, **q, 'pos': (.024 * s(w - .1), 0, .012 * c(2 * w)), 'rot': (5 + 3 * zoppo, 8 * c(w), 3.5 * s(w)), 'lombi': (5, -5 * c(w), -3 * s(w)), 'torace': (9 + 3 * zoppo, -9 * c(w), 4 - 4 * s(w)), 'collo': (2, 3 * c(w), 0), 'testa': (-22 + 3 * s(2 * w + 1.3) - 4 * zoppo, 5 * c(w), 5 + 4 * s(w + .8) + j), 'bocca': 1.5 + 1.5 * s(2 * w + 1.5),
            'Ms': (.300, .945, .055 - .17 * c(w)), 'Md': (-.325, .955 + .010 * s(2 * w), .060 + .09 * c(w)), 'Ls': (.1, .15, 1), 'Ld': (-.12, -.40 + .06 * s(2 * w), 1), 'vento': (6 + 3 * s(2 * w), 3 * s(w)), 'Ds': PUGNO}, su
QUOTA = {}
def cammina(t):
    if 'p' not in QUOTA:   # altezza del bacino lungo il ciclo: gamba d'appoggio distesa, poi curva ammorbidita
        x = np.arange(56) / 56 * TP; y = np.array([altezza(*_passo(a)) for a in x]); k = np.exp(-np.linspace(-2, 2, 9) ** 2); k /= k.sum(); z = sum(np.roll(y, i - 4) * k[i] for i in range(9)); QUOTA['p'] = z - max((z - y).max() - .004, 0)
    q, _ = _passo(t); y = float(np.interp((t % TP) / TP * 56, np.arange(57), np.append(QUOTA['p'], QUOTA['p'][0]))); q['pos'] = (q['pos'][0], y, q['pos'][2]); return q
def corre(t):
    w = 2 * np.pi * t / TC; s, c = np.sin, np.cos; q, _ = andatura(t, TC, VC, DC, (.20, .22), (58, 58), -.002, -.060, 34.); f = t / TC; m = (lambda a, b, k: tuple(np.array(a) + (np.array(b) - np.array(a)) * k)); k = .5 - .5 * c(w - .25)   # k = 0 spada avanti (appoggio sinistro), 1 spada indietro
    return {**GUARDIA, **q, 'pos': (.014 * s(w), -.066 + .040 * c(4 * np.pi * (f - .42)), .035), 'rot': (15 - 3 * c(4 * np.pi * (f - .10)), 13 * c(w - .4), 4 * s(w)), 'lombi': (8, -9 * c(w - .4), -3 * s(w)), 'torace': (11 + 3 * s(2 * w), -15 * c(w - .5), -2 * s(w)), 'collo': (-2, 6 * c(w - .5), 0), 'testa': (-27 + 3 * s(2 * w + 1), 7 * c(w - .5), 4 * s(w)), 'bocca': 7 + 4 * s(2 * w + 1.5),
            'Ms': (.290 + .02 * c(w), 1.11 + .05 * c(w), .10 - .27 * c(w - .3)), 'Ls': (-.05, .75, 1), 'Md': m((-.300, 1.185, .285), (-.355, .990, -.215), k), 'Ld': m((-.12, .80, .60), (-.18, -.50, .85), k), 'vento': (19 + 5 * s(2 * w), 5 * s(w)), 'Ds': PUGNO, 'Ks': (.55, -.1, -1), 'Kd': (-.7, -.1, -1)}
F0 = {k: v for k, v in fermo(0.).items()}
def nel_mondo(tappe):
    """Le tappe possono dire dove va il polso (destro, o lato="s") partendo dalla spalla (braccio = verso e distanza) e dove punta la lama, nel mondo: qui diventano misure del torace."""
    prec, R = {}, []
    for t, q in tappe:
        q = dict(q); br, la, l = q.pop('braccio', None), q.pop('lama', None), q.pop('lato', 'd'); tutto = {**prec, **q}
        if br is not None: P, W = posa(dict(tutto)); To = W['torace']; T = P['omero_' + l] + unita(V(*br[:3])) * br[3]; q['M' + l] = tuple(RIP['torace'] + To.T @ (T - P['torace'])); q['L' + l] = tuple(To.T @ unita(V(*la)))
        prec = {**prec, **q}; R.append((t, q))
    return R
# attacca1: fendente dall'alto (spada). Impatto a 0,50 s: braccio disteso in avanti, lama in diagonale nel petto di chi sta a 1,6 m, peso sul piede avanti
FENDENTE = nel_mondo([(0, F0), (.28, dict(pos=(-.03, -.060, -.095), rot=(-4, -26, 0), lombi=(-5, -14, 0), torace=(-9, -20, -5), collo=(0, 24, 0), testa=(-8, 30, 4), Md=(-.255, 1.700, -.080), Ld=(.30, .30, -.95), Kd=(-1, .1, .35), Ms=(.20, 1.20, .33), Ls=(-.3, .7, .6), bocca=8., vento=(-4, 0), Cd=(0, 0, -16))),
            (.36, dict(Md=(-.255, 1.715, -.070), Ld=(.30, .25, -1.), Ps=(.03, .075, .20, 6, 4), pos=(-.02, -.055, -.055))), (.43, dict(pos=(0, -.075, .06), braccio=(-.05, .80, .45, .47), lama=(.05, .92, -.20), Kd=(-1, .1, .1), torace=(0, 0, 0), lombi=(1, 0, 0), rot=(1, -4, 0), Ps=(.03, .030, .35, -8, 4), testa=(-14, 4, 0), collo=(0, 4, 0), Cd=(0, 8, -10))),
            (.50, dict(pos=(.02, -.125, .205), rot=(9, 18, 0), lombi=(8, 13, 0), torace=(10, 17, 3), Kd=(-1, -.4, 0), braccio=(-.02, -.11, 1., .536), lama=(.25, .46, .85), Ps=(.03, 0, .43, 0, 4), Pd=(-.03, 0, -.12, 32, -10), testa=(-26, -20, 0), collo=(-4, -16, 0), bocca=22., vento=(12, 0), Ms=(.36, 1.08, -.14), Cd=(0, 22, -2))),
            (.555, dict(braccio=(.16, -.42, .90, .530), lama=(.40, -.22, .89), torace=(14, 21, 4), pos=(.02, -.145, .215))), (.64, dict(braccio=(.32, -.62, .72, .520), lama=(.56, -.56, .62), torace=(17, 25, 5), pos=(.02, -.150, .215), bocca=16.)), (.78, dict(braccio=(.32, -.64, .70, .516), lama=(.58, -.56, .60), pos=(.02, -.145, .210), bocca=6., vento=(4, 0))),
            (.94, dict(pos=(0, -.055, .08), rot=(4, 0, 0), lombi=(5, 2, 0), torace=(10, 4, 2), Md=(-.18, 1.03, .30), Ld=(.20, -.35, .95), Kd=(-.6, -.25, -.9), Ps=(.03, .05, .24, 8, 4), Pd=(-.03, 0, -.12, 6, -10), testa=(-19, 4, 3), collo=(1, 0, 0), Ms=(.31, .95, .05), Cd=(0, 0, 0))), (1.12, F0)])
# attacca2: rovescio orizzontale (spada), dalla spalla sinistra verso destra. Impatto a 0,46 s
ROVESCIO = nel_mondo([(0, F0), (.28, dict(pos=(.03, -.075, -.05), rot=(5, 26, 0), lombi=(5, 14, 0), torace=(8, 22, 5), collo=(0, -22, 0), testa=(-12, -30, -4), Md=(.120, 1.330, .270), Ld=(.80, .45, -.40), Kd=(-.6, -.6, .5), Cd=(0, 20, -4), Ms=(.33, 1.00, -.10), bocca=6., vento=(3, -6))), (.35, dict(Md=(.125, 1.335, .260), Ld=(.80, .45, -.46), Pd=(-.02, .06, .02, 8, -6))),
            (.42, dict(pos=(0, -.100, .12), rot=(5, 8, 0), lombi=(5, 4, 0), torace=(8, 6, 0), Md=(.000, 1.340, .460), Ld=(.75, .20, .62), testa=(-14, -10, 0), collo=(0, -6, 0), Pd=(-.02, .025, .28, -6, -6))), (.46, dict(pos=(-.02, -.125, .215), rot=(7, -2, 0), lombi=(6, 0, 0), torace=(9, 0, -2), braccio=(.16, -.22, .96, .532), lama=(.12, .30, .95), Kd=(-.8, -.6, 0), Pd=(-.02, 0, .38, 0, -6), Ps=(.03, 0, .06, 30, 14), testa=(-14, 14, 0), collo=(0, 12, 0), bocca=18., vento=(8, 8), Cd=(0, 6, 0))),
            (.52, dict(braccio=(-.52, -.12, .84, .52), lama=(-.62, .10, .78), torace=(6, -14, -4), rot=(6, -12, 0), lombi=(5, -6, 0), Cd=(0, 0, 0))), (.62, dict(Md=(-.560, 1.300, .150), Ld=(-.90, .25, -.35), torace=(5, -30, -5), rot=(5, -24, 0), testa=(-12, 32, 2), collo=(0, 20, 0))), (.72, dict(Md=(-.555, 1.280, .130), Ld=(-.88, .22, -.42), bocca=5., vento=(3, 2))),
            (.90, dict(pos=(0, -.055, .08), rot=(4, -10, 0), lombi=(5, -4, 0), torace=(8, -8, 1), Md=(-.40, 1.05, .16), Ld=(-.40, -.20, .90), Kd=(-.5, -.25, -1), Pd=(-.03, .045, .08, 8, -8), Ps=(.03, 0, .13, 4, 6), testa=(-19, 12, 4), collo=(0, 6, 0), Ms=(.32, .95, .04))), (1.05, F0)])
# tiro: solo per chi ha l'arco (la corda e la freccia si muovono in questa animazione)
TIRO = [(0, F0), (.17, dict(pos=(0, -.04, -.01), rot=(2, -26, 0), torace=(0, -20, 4), testa=(-6, 26, 0), collo=(0, 14, 0), Ms=(.40, 1.15, .24), Ls=(.10, 1, .2), Md=(-.235, 1.640, -.130), Ld=(.2, .5, -1), Kd=(-1, .4, .2), Cd=(0, 0, -12), Dd=4.)), (.34, dict(Cd=(0, 18, 0), pos=(0, -.05, -.02), rot=(0, -38, 0), lombi=(1, -14, 0), torace=(0, -16, 0), collo=(0, 26, 0), testa=(-4, 38, 0), Ms=(.350, 1.27, .315), Ls=(.10, 1, .0), Md=(.200, 1.28, .27), Ld=(.3, 1, .1), Kd=(-1, -.2, -.2), Ks=(.2, -1, -.1), Ps=(.02, 0, .17, 0, 0), Pd=(-.03, 0, -.14, 0, -45), Dd=-6., bocca=5.)),
        (.46, dict(Ms=(.350, 1.35, .325), Md=(.27, 1.36, .28), Dd=-19., Cs=(0, 0, 4))), (.80, dict(Ms=(.672, 1.44, .235), Md=(.055, 1.465, .150), Kd=(-1, .15, -.5), torace=(-3, -20, 0), Cd=(0, -14, 0), testa=(-3, 41, -5), bocca=2.)), (.98, dict(Md=(.045, 1.467, .150))), (1.02, dict(Md=(-.10, 1.48, .06), Dd=10., Ms=(.678, 1.42, .235), Ls=(.10, .96, .25), bocca=14., vento=(-5, 0), torace=(-5, -24, 0))), (1.14, dict(Md=(-.16, 1.47, .02), Ls=(.1, .9, .42))), (1.55, F0)]
TESA = {}
def presa_d(q): P, W = posa(q); return P, W, P['mano_d'] + W['mano_d'] @ (PALMO * SP - RIP['mano_d'])
def corda_a(t): return gradino(.45, .80, t) if t < .985 else 0.   # quanto e' tirata la corda
def tira(t):
    """La mano destra sta davvero sulla corda da quando la prende a quando la lascia: si corregge il polso finche' il pugno coincide con la cocca."""
    prima = SFORO[0]; q = dict(chiavi(TIRO, t)); base = PALMO + V(0, .110, 0)
    if 'D' not in TESA: P, W, m = presa_d(dict(chiavi(TIRO, .90))); TESA['D'] = W['mano_s'].T @ (m - P['mano_s']) + RIP['mano_s'] - base
    g = gradino(.26, .385, t) * (t < .985)
    if g > 0:
        for _ in range(8): P, W, m = presa_d(q); d = P['mano_s'] + W['mano_s'] @ (base + TESA['D'] * corda_a(t) - RIP['mano_s']) - m; q['Md'] = np.array(q['Md'], float) + W['torace'].T @ d * (g if _ == 0 else 1. if g > .999 else 0.)
    SFORO[0] = prima
    return q
# attacca3: colpo di scudo
SCUDATA = nel_mondo([(0, F0), (.24, dict(pos=(.01, -.10, -.08), rot=(4, 16, 0), lombi=(6, 10, 0), torace=(10, 14, 0), collo=(2, -14, 0), testa=(-18, -20, 0), Ms=(.06, 1.24, .27), Ls=(.15, 1, .1), Ks=(1, -.4, .1), Md=(-.34, 1.0, -.05), bocca=8., Ps=(.03, .05, .20, 6, 4))), (.34, dict(pos=(.01, -.085, .16), Ps=(.03, .08, .55, -4, 4), Pd=(-.03, 0, -.12, 34, -10), Cs=(0, 6, 0))),
            (.44, dict(pos=(.02, -.150, .560), rot=(9, -20, 0), lombi=(9, -13, 0), torace=(10, -20, 0), collo=(0, 18, 0), testa=(-23, 28, 0), lato='s', braccio=(-.20, -.02, 1., .500), lama=(.05, 1, -.10), Ks=(1, -.35, .5), Cs=(0, -18, 0), bocca=24., Ps=(.03, 0, .80, 0, 4), Pd=(-.03, .02, .16, 40, -10), vento=(18, 0))), (.53, dict(pos=(.02, -.155, .565), Pd=(-.03, 0, .20, 36, -10), lato='s', braccio=(-.24, -.05, 1., .485), lama=(.05, 1, -.10))),
            (.66, dict(pos=(.01, -.11, .36), rot=(6, -14, 0), torace=(9, -12, 0), Ps=(.03, .06, .52, 8, 4), Pd=(-.03, 0, .20, 8, -10))), (.77, dict(pos=(0, -.07, .17), rot=(5, -8, 0), torace=(9, -5, 0), lombi=(6, -4, 0), Cs=(0, 0, 0), Ms=(.22, 1.10, .28), Ls=(.1, .8, .6), Ps=(.03, 0, .13, 0, 4), Pd=(-.03, .01, .16, 16, -10), Ks=(.8, -.4, -.4), bocca=6.)), (.86, dict(pos=(0, -.05, .06), Pd=(-.03, .05, .00, 10, -10))), (.95, F0)])
PARATA = [(0, F0), (.16, dict(pos=(0, -.135, -.03), rot=(8, -16, 0), lombi=(9, -6, 0), torace=(11, -8, 0), collo=(2, 10, 0), testa=(-20, 17, 0), Ms=(.045, 1.345, .335), Ls=(.12, 1, -.42), Ks=(1, -.4, .1), Md=(-.37, 1.04, -.10), Ld=(-.25, .35, .9), Ps=(.03, 0, .22, 0, 4), Pd=(-.03, 0, -.16, 14, -14))), (.34, dict(pos=(0, -.140, -.03))), (.42, dict(pos=(0, -.150, -.085), torace=(5, -4, 0), Ms=(.050, 1.330, .275), testa=(-14, 14, 6), bocca=9., vento=(-6, 0))), (.58, dict(pos=(0, -.135, -.03), torace=(11, -8, 0), Ms=(.045, 1.345, .335), testa=(-20, 17, 0), bocca=0., vento=(2, 0))), (.80, dict(pos=(0, -.135, -.03))), (1.0, F0)]
COLPO = [(0, F0), (.07, dict(pos=(.025, -.060, -.085), rot=(-7, 12, 3), lombi=(-9, 9, 0), torace=(-12, 16, -7), collo=(-10, 10, 0), testa=(-20, 20, 16), bocca=22., storta=7., Ms=(.41, 1.07, .12), Md=(-.43, 1.04, .02), Ld=(-.35, .05, 1), Ps=(.03, 0, .13, -8, 4), vento=(-9, 6))), (.20, dict(pos=(.01, -.075, -.06), rot=(4, 2, 0), torace=(14, 4, 4), lombi=(8, 2, 0), collo=(10, -4, 0), testa=(4, -8, -10), bocca=6., storta=-3., vento=(5, 0))), (.45, F0)]
# caduto: buttato sulla schiena, resta a terra e si rimette in piedi (a pezzi va solo con 'morte')
CADUTA = [(0, F0), (.12, dict(pos=(0, -.050, -.12), rot=(-12, 4, 0), lombi=(-8, 0, 0), torace=(-10, 0, 0), testa=(-14, 0, 8), bocca=18., Ms=(.44, 1.20, .16), Md=(-.46, 1.22, .10), Ld=(-.5, .4, .8), Ps=(.03, .05, .22, -14, 4))), (.34, dict(pos=(0, -.560, -.34), rot=(-44, 3, 0), lombi=(6, 0, 0), torace=(6, 0, 0), collo=(18, 0, 0), testa=(14, 0, 0), Ps=(.07, .22, .36, -34, 10), Pd=(-.07, .10, .24, -22, -12), Ms=(.50, 1.22, -.06), Md=(-.50, 1.24, -.04), Ld=(-.8, .5, .3), Gs=(.2, 1, .3), Gd=(-.2, 1, .3), vento=(-10, 0))),
          (.46, dict(pos=(0, -.835, -.42), rot=(-80, 2, 0), lombi=(0, 0, 0), torace=(-2, 0, 0), collo=(6, 0, 0), testa=(4, 8, 0), Ps=(.09, .16, .28, -20, 12), Pd=(-.10, .03, .14, -8, -16), Ms=(.51, 1.28, .085), Md=(-.53, 1.30, .075), Ld=(-.62, .78, .10), bocca=14.)), (.56, dict(pos=(0, -.815, -.42), testa=(16, 8, 0), Ps=(.09, .06, .24, -8, 12))), (.68, dict(pos=(0, -.840, -.42), rot=(-83, 2, 0), testa=(2, 14, 4), Ps=(.09, 0, .22, 0, 12), Pd=(-.10, 0, .12, 0, -16), bocca=8.)), (1.10, dict(pos=(0, -.840, -.42), testa=(6, -4, 0), bocca=0.)),
          (1.36, dict(pos=(0, -.780, -.34), rot=(-34, 4, 0), lombi=(18, 0, 0), torace=(22, 0, 0), collo=(12, 0, 0), testa=(-6, 0, 0), Ps=(.06, 0, .10, 0, 10), Pd=(-.07, 0, .02, 0, -14), Ms=(.40, .98, -.16), Md=(-.38, 1.02, .16), Ld=(-.25, .55, .8))), (1.62, dict(pos=(0, -.420, -.10), rot=(24, 0, 0), lombi=(16, 0, 0), torace=(16, 0, 0), testa=(-30, 0, 0), Ps=(.04, 0, .13, 0, 6), Pd=(-.04, 0, -.10, 26, -12), Ms=(.33, .92, .14), Md=(-.34, .98, .10), Ld=(-.12, -.10, 1), Gs=(.1, .3, 1), Gd=(-.1, .3, 1), vento=(4, 0))), (1.95, F0)]
ANIM = {'fermo': (4., fermo), 'cammina': (TP, cammina), 'corre': (TC, corre), 'attacca1': (1.12, lambda t: fluide(FENDENTE, t)), 'attacca2': (1.05, lambda t: fluide(ROVESCIO, t)), 'attacca3': (.95, lambda t: chiavi(SCUDATA, t)), 'tiro': (1.55, lambda t: tira(t)), 'parata': (1., lambda t: chiavi(PARATA, t)), 'colpito': (.45, lambda t: fluide(COLPO, t)), 'caduto': (1.95, lambda t: fluide(CADUTA, t))}
CICLI = {'fermo', 'cammina', 'corre'}

# --- crollo: ogni osso cade per conto suo e resta un mucchio
CENTRO = {n: RIP[n] for n in IX}
for l in ('_s', '_d'):
    for a, b in (('omero', 'avambraccio'), ('avambraccio', 'mano'), ('mano', 'falangi'), ('femore', 'tibia'), ('tibia', 'piede')): CENTRO[a + l] = (RIP[a + l] + RIP[b + l]) / 2
    CENTRO['piede' + l] = RIP['piede' + l] * V(1, 0, 1) + V(0, .03, .04); CENTRO['clavicola' + l] = V(np.sign(RIP['omero' + l][0]) * .12, 1.40, -.06)
CENTRO['testa'] = TE; CENTRO['torace'] = V(0, 1.30, .01); CENTRO['bacino'] = V(0, .95, 0)
def sdraiato(n, figlio, giro, rollio=0.): d = unita(RIP[figlio] - RIP[n]); return Ry(np.radians(giro)) @ Rx(np.radians(rollio)) @ minima(d, V(1, 0, 0))
def piatto(n, figlio, giro):
    """Braccio o mano di piatto a terra: cosi' spada, arco e scudo restano appoggiati e non entrano nel terreno."""
    R = Rz(np.pi / 2 * (1 if n.endswith('_s') else -1)); v = unita(R @ unita(RIP[figlio] - RIP[n])); return Ry(np.radians(giro)) @ minima(v, unita(v * V(1, 0, 1))) @ R
def mucchio():
    """Riposo finale: {osso: (centro nel mondo, rotazione, partenza)}; la quota viene dai punti veri del pezzo, cosi' tocca terra senza entrarci."""
    M = dict(bacino=((.02, -.12), E((-14, 12, 4)), .16), lombi=((-.03, -.02), E((74, 20, 0)), .15), torace=((-.05, .17), E((84, -18, 6)), .12), collo=((.03, .40), E((84, 40, 0)), .125), testa=((.24, .80), E((-6, 30, 58)), .115))
    for l, s in (('_s', 1), ('_d', -1)):
        k = 0 if s > 0 else 1; M['clavicola' + l] = (((.25, .09), (-.27, .27))[k], E(((74, 30, 20), (84, -50, -10))[k]), .17); M['omero' + l] = (((.52, .06), (-.42, .08))[k], sdraiato('omero' + l, 'avambraccio' + l, (24, 200)[k], 30), .15); M['avambraccio' + l] = (((.58, -.20), (-.54, .32))[k], piatto('avambraccio' + l, 'mano' + l, (50, -20)[k]), .19)
        M['mano' + l] = (((.68, -.42), (-.48, .56))[k], piatto('mano' + l, 'falangi' + l, (60, -48)[k]), .22); M['femore' + l] = (((.24, -.24), (-.27, -.18))[k], sdraiato('femore' + l, 'tibia' + l, (20, 150)[k]), .10); M['tibia' + l] = (((.20, -.46), (-.20, -.42))[k], sdraiato('tibia' + l, 'piede' + l, (165, 15)[k], 20), .06); M['piede' + l] = (((.15, .06), (-.18, .02))[k], E(((0, 26, 0), (0, -34, 0))[k]), .02)
    R = {}
    for n, ((x, z), r, t) in M.items(): p = GRUPPI.get(n); R[n] = (V(x, .04 if p is None else (.011 if n.startswith('mano') else .002) - ((p - CENTRO[n]) @ r.T)[:, 1].min(), z), r, t)
    return R
PUNTI, GRUPPI, MU = {}, {}, {}
def raccogli(pezzi, reti):
    """Punti di ogni osso (con la sua armatura base): servono per posare i pezzi a terra e per i controlli dei piedi."""
    for z in pezzi:
        p = z.P0[::max(1, len(z.P0) // 900)]; r = z.osso; PUNTI.setdefault(r, []).append(p)
        if z.doppio: PUNTI.setdefault(r[:-2] + '_d', []).append(p * SP)
    for g in reti:
        b = g['W'].argmax(1)
        for i in np.unique(b): PUNTI.setdefault(OSSA[i][0], []).append(g['P'][b == i])
    uni = {'spallaccio': 'clavicola', 'dita': 'mano', 'falangi': 'mano', 'punta': 'piede', 'mandibola': 'testa'}
    for n in list(PUNTI): PUNTI[n] = np.concatenate(PUNTI[n])
    PIEDI.update({l: (PUNTI['piede_' + l], PUNTI['punta_' + l]) for l in 'sd'}); GRUPPI.update(PUNTI)
    for l in ('_s', '_d', ''):
        for a, b in uni.items():
            if a + l in GRUPPI and b + l in GRUPPI: GRUPPI[b + l] = np.concatenate([GRUPPI[b + l], GRUPPI[a + l]])   # a terra si posano insieme
    MU.update(mucchio())
PIEDI = {}
# teli che si afflosciano: verso orizzontale in cui cadono e lato bello del telo
SUOLO = {'faldaA_s': ((.6, 1), 1, .18), 'faldaA_d': ((-.6, 1), 1, .18), 'faldaP_s': ((.6, -1), -1, .18), 'faldaP_d': ((-.6, -1), -1, .18)}
def monta(cW, cP, fl, P0, W0):
    """Da ossa libere (rotazione e centro) a posizioni e rotazioni di tutte; fl = quanto le stoffe sono afflosciate a terra."""
    P, W = {}, {}
    for n, p in [(o[0], o[1]) for o in OSSA]:
        if n in cW: W[n] = cW[n]; P[n] = cP[n] - W[n] @ (CENTRO[n] - RIP[n]); continue
        R = W0[p].T @ W0[n]; W[n] = W[p] @ R; P[n] = P[p] + W[p] @ (RIP[n] - RIP[p])
        if n in SUOLO and fl > 0: (dx, dz), lato, L = SUOLO[n]; se = np.clip((P[n][1] - .016) / L, -.25, .97); h = unita(V(dx, 0, dz)) * np.sqrt(1 - se * se); d = h - V(0, se, 0); W[n] = slerp(W[n], terna(d, V(0, 1, 0)) @ terna((0, -1, 0), (0, 0, lato)).T, fl)
        if n == 'mandibola': W[n] = slerp(W[n], W[p] @ E((16, 5, 0)), fl)
    return P, W
def gira(asse, a):
    k = unita(np.asarray(asse, float)); K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def quota(n, R):
    """Altezza del centro perche' il pezzo, girato cosi', tocchi terra senza entrarci."""
    p = GRUPPI.get(n); return .04 if p is None else (.011 if n.startswith('mano') else .002) - ((p - CENTRO[n]) @ R.T)[:, 1].min()
ROTOLA = {'testa': (unita(V(.45, 0, 1)), .40, .100, .95)}   # verso, strada, raggio, durata
for n_, (a_, d_) in {'omero_s': (24, .09), 'omero_d': (200, -.08), 'femore_s': (20, .08), 'femore_d': (150, .07), 'tibia_s': (165, -.07), 'tibia_d': (15, .06)}.items(): x_ = np.radians(a_); ROTOLA[n_] = (V(np.sin(x_), 0, np.cos(x_)) * np.sign(d_), abs(d_), .034, .55)
RIMBALZO = dict(testa=.105, torace=.050, bacino=.045, mano=.060, avambraccio=.050, piede=.02); DONDOLA = dict(testa=.20, torace=.075, bacino=.09, clavicola=.12, collo=.12, lombi=.10, mano=0., avambraccio=0.)
def morte(t):
    tr = chiavi([(0, F0), (.16, dict(pos=(0, -.10, -.03), torace=(-6, 6, -4), testa=(-22, 12, 14), bocca=20., Ms=(.36, 1.05, .1), Md=(-.38, 1.06, .1)))], t); P0, W0 = posa(tr); cW, cP = {}, {}
    for n, (cf, Rf, t0) in MU.items():
        c0 = P0[n] + W0[n] @ (CENTRO[n] - RIP[n]); ta = max(t - t0, 0); tipo = n.split('_')[0]; h = max(c0[1] - cf[1], .02); tf = np.sqrt(h / 5.6) + .02; dopo = ta - tf
        via, D, r_, Tr = ROTOLA.get(n, (V(1, 0, 0), 0., 1., .5)); resto = D * (1 - np.clip(dopo / Tr, 0, 1)) ** 2.2 if dopo > 0 else D; cl = cf - via * D   # dove tocca terra, prima di rotolare
        u = np.clip(ta / (tf * 1.12), 0, 1); u = u * u * (3 - 2 * u); c = c0 + (cl - c0) * u + via * (D - resto); asse = np.cross(V(0, 1, 0), via); Rr = lambda a: gira(asse, a) @ Rf
        R_ = slerp(W0[n], Rr(-D / r_), u) if dopo <= 0 else Rr(-resto / r_ + (DONDOLA.get(tipo, .05) * np.sin(np.clip(dopo - Tr * .55, 0, 9) * 13) * np.exp(-3.6 * max(dopo - Tr * .55, 0)) * (1 - gradino(1.55, 1.95, t))))
        y = c0[1] - 5.6 * max(ta - .02, 0) ** 2; suolo = quota(n, R_)
        if dopo > 0:
            y = suolo
            for a_, b_, al in ((0., .26, 1.), (.26, .42, .34), (.42, .52, .10)): y += RIMBALZO.get(tipo, .045) * min(h, 1) * al * max(1 - ((dopo - (a_ + b_) / 2) / ((b_ - a_) / 2)) ** 2, 0)
        c[1] = max(y, suolo); cP[n] = c; cW[n] = R_
    return monta(cW, cP, gradino(.22, .85, t), P0, W0)
PARTE = dict(piede=.30, tibia=.40, femore=.52, bacino=.66, lombi=.80, torace=.90, clavicola=1.02, collo=1.14, omero=1.10, avambraccio=1.22, mano=1.32, testa=1.56)
def rialza(t):
    """Il momento dell'Ossuto: le ossa tremano, strisciano verso il centro e si ricompongono dai piedi in su; il teschio arriva per ultimo, storto, e si raddrizza con uno scatto."""
    q = fluide([(0, dict(F0, pos=(0, -.14, -.02), torace=(24, -4, 2), lombi=(14, 0, 0), collo=(10, 0, 0), testa=(16, -58, 14))), (1.50, dict(pos=(0, -.13, -.02))), (2.02, dict(torace=(20, -4, 2), testa=(12, -58, 16), bocca=0.)), (2.10, dict(testa=(12, -58, 16), torace=(18, -4, 2))), (2.19, dict(testa=(-10, 16, -6), torace=(8, 0, 0))), (2.27, dict(testa=(-12, 8, 0))), (2.48, dict(pos=(0, -.05, .02), lombi=(-8, 0, 0), torace=(-14, 0, -3), collo=(-8, 0, 0), testa=(-22, 6, -6), bocca=26., Ms=(.44, 1.06, .18), Md=(-.46, 1.10, .16), Ld=(-.55, .75, .6), Ds=9.)), (2.74, dict(testa=(-20, 2, 7), bocca=22., Md=(-.46, 1.11, .16))), (3.15, F0)], t); P0, W0 = posa(q); cW, cP = {}, {}
    for n, (cf, Rf, _) in MU.items():
        t0 = PARTE[n.split('_')[0]] + (.06 if n.endswith('_d') else 0); x = np.clip((t - t0) / .52, 0, 1); k = hash_(n); c1 = P0[n] + W0[n] @ (CENTRO[n] - RIP[n]); tre = gradino(.05, .25, t) * (x < .01) * (.004 + .006 * gradino(t0 - .25, t0, t)); oriz = gradino(0, .80, x); z = np.clip((x - .22) / .78, 0, 1); su = 1 + 2.2 * (z - 1) ** 3 + 1.2 * (z - 1) ** 2 if z > 0 else 0.   # prima striscia, poi sale e scatta un filo oltre
        c = cf + (c1 - cf) * V(oriz, su, oriz) + V(np.sin(t * 61 + k), abs(np.sin(t * 53 + k * 2)), np.sin(t * 47 + k * 3)) * tre + V(np.sin(k * 5), 0, np.cos(k * 5)) * .07 * np.sin(np.pi * oriz); cW[n] = slerp(Rf, W0[n], gradino(.10, .92, x)); c[1] = max(c[1], quota(n, cW[n]) - .001) if x < .98 else c[1]; cP[n] = c
    return monta(cW, cP, 1 - gradino(.66, 1.6, t), P0, W0)
hash_ = lambda n: sum(map(ord, n)) % 17
CATENE = dict(  # stoffe che pendono: ossa, punta, lato bello, che cosa le spinge (osso, da, a, raggio, larghezza)
    stoffaA=(('stoffaA1', 'stoffaA2', 'stoffaA3', 'stoffaA4'), (0, .470, .151), 1, [(o + l, RIP[o + l], RIP[f + l], r_, .17) for l in ('_s', '_d') for o, f, r_ in (('femore', 'tibia', .066), ('tibia', 'piede', .062))]),
    stoffaP=(('stoffaP1', 'stoffaP2', 'stoffaP3', 'stoffaP4'), (0, .420, -.155), -1, [(o + l, RIP[o + l], RIP[f + l], r_, .17) for l in ('_s', '_d') for o, f, r_ in (('femore', 'tibia', .070), ('tibia', 'piede', .060))]),
    mantello=(('mantello1', 'mantello2', 'mantello3', 'mantello4'), (-.010, .850, -.162), -1, [('torace', V(-.04, 1.17, -.035), V(-.04, 1.44, -.035), .108, .16), ('bacino', V(0, .88, -.02), V(0, 1.06, -.02), .134, .18)]),
    lembo=(('lembo',), (-.114, 1.245, .118), 1, [('torace', V(-.08, 1.10, -.035), V(-.08, 1.46, -.035), .1335, .25)]))
MAX_MANTO = 34.; PIEGA_MANTO = np.radians(32)
def panni(pose, d, aria, ciclo=False, inizio=None, fine=None, passi=10, gambe=lambda t: True):
    """Le stoffe cadono davvero: ogni telo e' una catena con peso, aria, gambe e terreno che la spingono. pose = [(P, W)] a 30 al secondo; scrive le ossa dei teli e restituisce lo stato finale."""
    dt = 1 / 30 / passi; stato = {}
    for nome, (ossa, punta, lato, urti) in CATENE.items():
        R0 = np.array([RIP[o] for o in ossa] + [np.array(punta, float)]); L = np.linalg.norm(np.diff(R0, axis=0), axis=1); n = len(L); pa = PADRE[ossa[0]]
        fermi = [(P[pa] + W[pa] @ (R0[0] - RIP[pa]), W[pa], [(P[o] + W[o] @ (a - RIP[o]), P[o] + W[o] @ (b - RIP[o]), W['bacino' if o.split('_')[0] in ('femore', 'tibia') else o] @ V(0, 0, lato)) for o, a, b, _, _ in urti]) for P, W in pose]
        x = fermi[0][0] + (R0 - R0[0]) @ fermi[0][1].T if inizio is None else inizio[nome].copy(); xp = x.copy(); giri = 5 if ciclo else 1; reg = []
        for giro in range(giri):
            reg = [x.copy()]
            for f in range(1, len(pose)):
                (a0, W0, u0), (a1, W1, u1) = fermi[f - 1], fermi[f]
                for k in range(passi):
                    h = (k + 1) / passi; an = a0 + (a1 - a0) * h; Wn = W0 + (W1 - W0) * h; tt = (f - 1 + h) / 30 + giro * d; v = (x - xp) / dt; va = (a1 - a0) * 30
                    vento = V(.25 * np.sin(tt * 2 * np.pi / d * (2 if ciclo else 1)) + aria[1], 0, -aria[0] - (.15 * np.sin(tt * 2 * np.pi / d * (3 if ciclo else 2) + 1)))
                    acc = V(0, -9.8 if nome != 'mantello' else -14., 0) - 1.15 * (v - vento) - 4.2 * (v - va); acc[:, 2] += (.5 + 1.15 * aria[0]) * (1. if nome == 'mantello' else .45) * np.sin(tt * 2 * np.pi / d * (2 if ciclo else round(2.2 * d)) - 1.35 * np.arange(n + 1)); v = v + acc * dt; vm = np.linalg.norm(v, axis=1, keepdims=True); v = v * np.minimum(1, (5 if nome != 'mantello' else 3.2) / np.maximum(vm, 1e-9)); xp = x.copy(); x = x + v * dt; x[0] = an
                    dr = unita(Wn @ (R0[1] - R0[0])); x[1] += (an + dr * L[0] - x[1]) * (.018 if nome != 'mantello' else .003)   # la cintura lo tiene un poco
                    for i in range(2, n + 1): x[i] += (x[i - 1] + unita(x[i - 1] - x[i - 2]) * L[i - 1] - x[i]) * (.045 if nome != 'mantello' else .006)   # stoffa un poco rigida
                    for _ in range(5):
                        x[0] = an
                        for i in range(1, n + 1):
                            e = x[i] - x[i - 1]; l = np.linalg.norm(e) + 1e-9; c = e * (1 - L[i - 1] / l)
                            if i == 1: x[i] = x[i] - c
                            else: x[i] = x[i] - c * .5; x[i - 1] = x[i - 1] + c * .5
                        for (q0, q1, s0), (w0, w1, s1), (os_, _, _, ra, la) in zip(u0, u1, urti):
                            if os_[:4] in ('femo', 'tibi') and not gambe(tt): continue   # ossa sparse a terra: non spingono piu' i teli
                            A_, B_, S_ = q0 + (w0 - q0) * h, q1 + (w1 - q1) * h, s0 + (s1 - s0) * h; as_ = B_ - A_; l = np.linalg.norm(as_); as_ = as_ / l; S_ = unita(S_ - as_ * (S_ @ as_))
                            for i in range(1, n + 1):
                                w = x[i] - A_; q = w @ as_
                                if -.02 < q < l + .02:
                                    co = w @ S_; lat = np.linalg.norm(w - as_ * q - S_ * co)
                                    if lat < la and co < ra: li = ra * np.sqrt(1 - (max(lat - la * .55, 0) / (la * .45)) ** 2) if ra < .2 else ra; sp = S_ * np.clip(li - co, 0, .010) * (1 if S_[1] > -.45 or x[i][1] > .14 else 0); x[i] = x[i] + sp; xp[i] = xp[i] + sp * .92   # spinge senza lanciare
                        if nome == 'mantello' and Wn[1, 1] > 0:   # pesa: col busto dritto non si alza mai oltre l'angolo massimo; a terra e' libero
                            giu = unita(V(0, -1, 0) + .6 * unita(Wn @ (R0[n] - R0[1]))); lim = np.radians(np.interp(gradino(0, .50, Wn[1, 1]), [0, 1], [170, MAX_MANTO]))
                            for i in range(1, n + 1):
                                e = x[i] - x[i - 1]; l = np.linalg.norm(e) + 1e-9; co = e @ giu / l
                                if co < np.cos(lim): pe = unita(e / l - giu * co); m = (giu * np.cos(lim) + pe * np.sin(lim)) * l - e; x[i:] = x[i:] + m; xp[i:] = xp[i:] + m
                                if i == 1: continue
                                e = x[i] - x[i - 1]; l = np.linalg.norm(e) + 1e-9; su_ = unita(x[i - 1] - x[i - 2]); co = e @ su_ / l
                                if co < np.cos(PIEGA_MANTO): pe = unita(e / l - su_ * co); m = (su_ * np.cos(PIEGA_MANTO) + pe * np.sin(PIEGA_MANTO)) * l - e; x[i:] = x[i:] + m; xp[i:] = xp[i:] + m
                        for i in range(1, n + 1):
                            if x[i][1] < .024: x[i][1] = .024; xp[i][[0, 2]] += (x[i] - xp[i])[[0, 2]] * .5   # sul terreno striscia
                reg.append(x.copy())
        reg = np.array(reg)
        if ciclo: reg = reg + (reg[0] - reg[-1]) * np.linspace(0, 1, len(reg))[:, None, None]
        if fine is not None: k = gradino(d - .35, d, np.arange(len(reg)) / 30)[:, None, None]; reg = reg * (1 - k) + fine[nome] * k
        stato[nome] = reg[-1]; prima = {}
        for (P, W), X in zip(pose, reg):
            la = W[pa] @ V(1, 0, 0); dove = P[pa] + W[pa] @ (R0[0] - RIP[pa])
            for i, o in enumerate(ossa):
                dd = unita(X[i + 1] - X[i]); terra = gradino(.12, .04, X[i + 1][1]); l2 = la * (1 - terra) + unita(la * V(1, 0, 1) + V(1e-4, 0, 0)) * terra; l2 = l2 - dd * (l2 @ dd)
                if np.linalg.norm(l2) < .25: l2 = prima.get(o, l2) - dd * (prima.get(o, l2) @ dd)
                la = unita(l2); prima[o] = la; W[o] = terna(dd, la) @ terna(R0[i + 1] - R0[i], (1, 0, 0)).T; P[o] = dove; dove = dove + W[o] @ (R0[i + 1] - R0[i])
    return stato
ARIA = {'cammina': VP, 'corre': VC}
def cuoci_anim(fps=30):
    R = {}; ST = {}
    for n, (d, f) in {**{k: (d, (lambda f: lambda t: posa(f(t)))(f)) for k, (d, f) in ANIM.items()}, 'morte': (2.0, morte), 'rialza': (3.15, rialza)}.items():
        SFORO[0] = -9; N = round(d * fps); t = np.linspace(0, d, N + 1); lib = n in ('morte', 'rialza'); PP, QQ, basso = [], [], 9.; pose = [f(0. if n in CICLI and x == d else x) for x in t]
        if n == 'caduto':   # il punto piu' basso non entra mai nel terreno
            for P, W in pose:
                su = max(-min((P[b] + (p - RIP[b]) @ W[b].T)[:, 1].min() for b, p in PUNTI.items() if b.split('_')[0] not in ('faldaA', 'faldaP')), 0)
                for b in P: P[b] = P[b] + V(0, su, 0)
        ST[n] = panni(pose, d, (ARIA.get(n, 0.), 0.), n in CICLI, None if n == 'fermo' else ST['morte'] if n == 'rialza' else ST['fermo'], None if n in CICLI or n == 'morte' else ST['fermo'], gambe={'morte': lambda t: t < .20, 'rialza': lambda t: t > 1.30}.get(n, lambda t: True))
        for P, W in pose:
            basso = min(basso, min((P[b] + (p - RIP[b]) @ W[b].T)[:, 1].min() for b, p in PUNTI.items() if b.split('_')[0] not in ('faldaA', 'faldaP'))); PP.append([P[o] if p is None else W[p].T @ (P[o] - P[p]) for o, p, _ in OSSA]); QQ.append([quat(W[o] if p is None else W[p].T @ W[o]) for o, p, _ in OSSA])
        PP, QQ = np.array(PP, np.float32), np.array(QQ)
        for i in range(1, len(QQ)): QQ[i][(QQ[i] * QQ[i - 1]).sum(1) < 0] *= -1
        R[n] = (t.astype(np.float32), PP if lib else PP[:, :1], QQ.astype(np.float32)); print(f'  {n}: {d:.2f} s, arto troppo teso di {max(SFORO[0], 0) * 1000:.0f} mm, punto piu basso {basso * 1000:.0f} mm')
    return R
def controlla_colpi():
    """Prova automatica: all'impatto la lama attraversa un bersaglio (un torso) a 1,6 m e il braccio e' quasi disteso."""
    esito = True
    for n, t in (('attacca1', .50), ('attacca2', .46)):
        P, W = posa(dict(ANIM[n][1](t))); m = P['mano_d'] + W['mano_d'] @ (PALMO * SP - RIP['mano_d']); d = W['mano_d'] @ PRESA @ V(0, 0, 1); x = m + d * np.linspace(.1, .78, 60)[:, None]; r = np.hypot(x[:, 0], x[:, 2] - 1.6); k = (r < .20) & (x[:, 1] > .95) & (x[:, 1] < 1.50); a, b, c = P['omero_d'], P['avambraccio_d'], P['mano_d']; go = np.degrees(np.arccos(unita(a - b) @ unita(c - b))); ok = k.any() and go > 145; esito &= bool(ok)
        print(f"  {n} all'impatto: gomito {go:.0f} gradi, mano a {m[1]:.2f} m e {m[2]:.2f} avanti, punta a {x[-1][1]:.2f} m di quota e {x[-1][2]:.2f} avanti, {k.mean() * 68:.0f} cm di lama nel bersaglio {'ok' if ok else 'FUORI BERSAGLIO'}")
    P, W = posa(dict(ANIM['attacca3'][1](.44))); a = np.arange(48) * np.pi / 24; o = ACC['acc_scudo']; p = np.concatenate([o + np.stack([0 * a + .045 * (1 - k * k), .285 * k * np.cos(a), .234 * k * np.sin(a)], 1) for k in (1., .7, .35, .02)]); x = P['avambraccio_s'] + (p - RIP['avambraccio_s']) @ W['avambraccio_s'].T
    v = (np.abs(x[:, 0]) < .20) & (x[:, 1] > .85) & (x[:, 1] < 1.55); entra = (x[v, 2] - (1.6 - np.sqrt(np.maximum(.18 ** 2 - x[v, 0] ** 2, 0)))).max() if v.any() else -9.; ok = -.02 < entra < .16; esito &= bool(ok); print(f"  attacca3 all'impatto: scudo a {x[:, 1].mean():.2f} m di quota, {'dentro' if entra > 0 else 'distante'} {abs(entra) * 100:.0f} cm {'ok' if ok else 'FUORI BERSAGLIO'}")
    return esito
def controlla_piedi():
    """Prova automatica: in appoggio la suola sta a quota zero e non scivola. Si ferma se passa i limiti."""
    esito = True
    for n, v, T, d in (('cammina', VP, TP, DP), ('corre', VC, TC, DC)):
        for l, f0 in (('s', 0.), ('d', .5)):
            quote, punti = [], []
            for u in np.linspace(.0, 1., 41)[:-1]:
                t = u * d * T; P, W = posa(ANIM[n][1](t + f0 * T)); a = [P[b + '_' + l] + (p - RIP[b + '_' + l]) @ W[b + '_' + l].T for b, p in zip(('piede', 'punta'), PIEDI[l])]; quote.append(min(x[:, 1].min() for x in a)); punti.append(np.concatenate(a) + V(0, 0, v * t))
            Q = np.array(punti); passo = np.linalg.norm(np.diff(Q[:, :, [0, 2]], axis=0), axis=2); giu = np.minimum(Q[1:, :, 1], Q[:-1, :, 1]); k = giu.argmin(1); sciv = passo[np.arange(len(k)), k].sum(); lo, hi = min(quote) * 1000, max(quote) * 1000; ok = lo > -8 and hi < 10 and sciv < .03; esito &= ok
            print(f"  piede {'sinistro' if l == 's' else 'destro'} in {n}: suola tra {lo:.1f} e {hi:.1f} mm da terra, scivola {sciv * 1000:.1f} mm {'ok' if ok else 'FUORI LIMITE'}")
    return esito

def tiro_arco():
    """Corda che si tende e freccia: spostamento della corda (nel telaio della mano sinistra) e quanto e' tesa a ogni fotogramma di 'tiro'."""
    base = PALMO + V(0, .110, 0); t = np.linspace(0, ANIM['tiro'][0], round(ANIM['tiro'][0] * 30) + 1); tira(.9); D = TESA['D']; w = np.array([corda_a(x) if x < .985 else .10 * np.sin((x - .99) * 90) * np.exp(-(x - .99) * 14) for x in t]); return base, D, t.astype(np.float32), w.astype(np.float32), ((t > .36) & (t < .985)).astype(np.float32)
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
def scrivi(percorso, parti, vestiti, accessori_, texture, anim, extra):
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
        if mat == 0: g = {k: v for k, v in g.items() if k != 'C'}
        at = dict(POSITION=A(f32(g['P']), 'VEC3', 5126, 34962, True), NORMAL=A(f32(g['N']), 'VEC3', 5126, 34962), TEXCOORD_0=A(f32(g['uv']), 'VEC2', 5126, 34962))
        if ossa: J = np.argsort(-g['W'], 1)[:, :4]; w = np.take_along_axis(g['W'], J, 1); w = w / w.sum(1, keepdims=True); at.update(JOINTS_0=A(np.ascontiguousarray(np.where(w > 0, J, 0), np.uint8), 'VEC4', 5121, 34962), WEIGHTS_0=A(f32(w), 'VEC4', 5126, 34962))
        if 'A' in g: at['COLOR_0'] = A(f32(np.concatenate([np.ones((len(g['A']), 3)), g['A'][:, None]], 1)), 'VEC4', 5126, 34962)
        if 'C' in g: at['COLOR_0'] = A(f32(g['C']), 'VEC3', 5126, 34962)
        return dict(attributes=at, indices=A(np.ascontiguousarray(g['F'].ravel(), np.uint32), 'SCALAR', 5125, 34963), material=mat)
    tx = lambda i: dict(index=i); pbr = lambda b, me: dict(baseColorTexture=tx(b), metallicRoughnessTexture=tx(b + 2), metallicFactor=me, roughnessFactor=1)
    mats = [dict(name='corpo', normalTexture=tx(1), occlusionTexture=tx(2), pbrMetallicRoughness=pbr(0, 0)), dict(name='stoffa', alphaMode='MASK', alphaCutoff=.45, doubleSided=True, normalTexture=tx(4), occlusionTexture=tx(5), pbrMetallicRoughness=pbr(3, 0)),
            dict(name='bagliore', alphaMode='BLEND', doubleSided=False, emissiveFactor=[.0, .85, .36], extensions=dict(KHR_materials_emissive_strength=dict(emissiveStrength=(2.8, 3.0, 3.2)[int(extra['livello'])])), pbrMetallicRoughness=dict(baseColorFactor=[0, 0, 0, 1], metallicFactor=0, roughnessFactor=1)), dict(name='armatura', normalTexture=tx(4), occlusionTexture=tx(5), pbrMetallicRoughness=pbr(3, 1)), dict(name='corda_freccia', pbrMetallicRoughness=dict(baseColorFactor=[1, 1, 1, 1], metallicFactor=0, roughnessFactor=.75))]
    no = len(OSSA); nodi = [dict(name=n, translation=(x - (RIP[p] if p else 0)).tolist()) for n, p, x in OSSA]; mesh = [dict(name='scheletro', primitives=[prim(parti[0], 0), prim(parti[1], 2)])]
    for i, (n, p, _) in enumerate(OSSA):
        if p: nodi[IX[p]].setdefault('children', []).append(i)
    nodi += [dict(name='scheletro_corpo', mesh=0, skin=0), dict(name='scheletro', children=[0, no], extras=extra)]
    for nome, L in vestiti.items(): mesh.append(dict(name=nome[4:] + '_forma', primitives=[prim(g, m) for g, m in L])); nodi[no + 1]['children'].append(len(nodi)); nodi.append(dict(name=nome, mesh=len(mesh) - 1, skin=0, extras=dict(accessorio=True)))   # pezzi vestiti: stesse ossa, si accendono per nome
    for nome, osso, g in accessori_: g = {**g, 'P': g['P'] - RIP[osso]}; mesh.append(dict(name=nome[4:] + '_forma', primitives=[prim(g, 3, False)])); nodi[IX[osso]].setdefault('children', []).append(len(nodi)); nodi.append(dict(name=nome, mesh=len(mesh) - 1, extras=dict(accessorio=True)))
    base, D, tt, tesa, vista_f = tiro_arco(); padre = next(i for i, n in enumerate(nodi) if n['name'] == 'acc_arco'); co, fr = corda_arco(base), freccia(D, base)   # corda (forma 'tesa') e freccia, figli dell'arco
    co['C'] = np.tile(V(.58, .50, .36), (len(co['P']), 1)); pc = prim({**co, 'P': co['P'] - RIP['mano_s']}, 4, False); sp = np.zeros_like(co['P']); sp[3:6] = D; pc['targets'] = [dict(POSITION=A(f32(sp), 'VEC3', 5126, 34962, True))]
    mesh += [dict(name='arco_corda', primitives=[pc], weights=[0.], extras=dict(targetNames=['tesa'])), dict(name='arco_freccia', primitives=[prim(fr, 4, False)])]; nc = len(nodi); nodi[padre]['children'] = [nc, nc + 1]
    nodi += [dict(name='arco_corda', mesh=len(mesh) - 2), dict(name='arco_freccia', translation=(base - RIP['mano_s']).tolist(), scale=[.001] * 3, children=[nc + 2]), dict(name='arco_freccia_forma', mesh=len(mesh) - 1)]   # la forma sta in un nodo suo: la compressione cambia scala a chi ha la forma e l'animazione gliela riscriverebbe
    ims, txs = [], []
    for n, im in texture: b = io.BytesIO(); Image.fromarray(im).save(b, 'PNG'); ims.append(dict(name=n, mimeType='image/png', bufferView=vista(b.getvalue()))); txs.append(dict(source=len(ims) - 1, sampler=0))
    inv = np.tile(np.eye(4), (no, 1, 1)); inv[:, 3, :3] = [-o[2] for o in OSSA]; an = []
    for n, (t, p, q) in (anim or {}).items():
        ti = A(f32(t), 'SCALAR', 5126, None, True); s, ch = [], []
        for i in range(p.shape[1]): ch.append(dict(sampler=len(s), target=dict(node=i, path='translation'))); s.append(dict(input=ti, output=A(f32(p[:, i]), 'VEC3', 5126), interpolation='LINEAR'))
        for i in range(no): ch.append(dict(sampler=len(s), target=dict(node=i, path='rotation'))); s.append(dict(input=ti, output=A(f32(q[:, i]), 'VEC4', 5126), interpolation='LINEAR'))
        if n == 'tiro':
            ti = A(tt, 'SCALAR', 5126, None, True); k = np.maximum(vista_f, .001)[:, None] * np.ones(3)
            for nodo_, via, dati, tp in ((nc, 'weights', tesa, 'SCALAR'), (nc + 1, 'translation', base - RIP['mano_s'] + D * np.maximum(tesa, 0)[:, None], 'VEC3'), (nc + 1, 'scale', k, 'VEC3')): ch.append(dict(sampler=len(s), target=dict(node=nodo_, path=via))); s.append(dict(input=ti, output=A(f32(dati), tp, 5126), interpolation='STEP' if via == 'scale' else 'LINEAR'))
        an.append(dict(name=n, samplers=s, channels=ch))
    j = dict(extensionsUsed=['KHR_materials_emissive_strength'], asset=dict(version='2.0', generator='Vaelora art/sorgenti/mostri/scheletro.py'), scene=0, scenes=[dict(nodes=[no + 1])], nodes=nodi, meshes=mesh, materials=mats, skins=[dict(joints=list(range(no)), skeleton=0, inverseBindMatrices=A(f32(inv.reshape(no, 16)), 'MAT4', 5126))], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)], textures=txs, images=ims, accessors=acc, bufferViews=viste)
    if an: j['animations'] = an
    while len(buf) % 4: buf.append(0)
    j['buffers'] = [dict(byteLength=len(buf))]; js = json.dumps(j).encode(); js += b' ' * (-len(js) % 4); open(percorso, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(buf)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(buf), b'BIN\0') + buf)

TEX = [1024, 512, 256]
BASE = ['acc_elmo', 'acc_corazza', 'acc_spalla_s', 'acc_falde', 'acc_cintura', 'acc_mantello', 'acc_guardie', 'acc_spada']   # come si presenta l'Ossuto Errante
ATTACCHI = dict(acc_spada=['attacca1', 'attacca2'], acc_ancora=['attacca1', 'attacca2'], acc_scudo=['attacca3', 'parata'], acc_arco=['tiro'])   # quale arma usa quale animazione
def crea():
    """Opzioni in cima al file. --solo-anim riusa reti e texture dell'ultimo giro (cartella DEPOSITO) e rifa' solo le animazioni."""
    import pickle
    t0 = time.time(); prova = '--prova' in sys.argv; liv = next(([int(x) for x in a[10:].split(',')] for a in sys.argv if a.startswith('--livelli=')), [0] if prova else [0, 1, 2]); byte = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8); dep = os.environ.get('DEPOSITO', tempfile.gettempdir() + '/scheletro_deposito'); os.makedirs(dep, exist_ok=True)
    if '--solo-anim' in sys.argv: PUNTI_, PIEDI_, GRUPPI_, cot = pickle.load(open(dep + '/l0.pkl', 'rb')); PUNTI.update(PUNTI_); PIEDI.update(PIEDI_); GRUPPI.update(GRUPPI_); MU.update(mucchio()); liv = [0]
    else:
        cot = None; ossi = [cranio(), mandibola(), vertebre('collo', 'collo', np.linspace(1.482, 1.581, 5), (.0170, .0165, .0100, .0092), (.026, .018), (250, 110, 40)), vertebre('dorsali', 'torace', np.linspace(1.165, 1.455, 11), (.0215, .0165, .0110, .0095), (.036, .034), (450, 200, 80)), vertebre('lombari', 'lombi', np.linspace(1.015, 1.132, 4), (.0260, .0225, .0130, .0115), (.034, .034), (230, 100, 40)), gabbia(), bacino()] + braccio() + gamba(); ferri = [elmo(), cresta(), elmo_alto(), corda(), nodo()]; armi = accessori()
        for z in ossi:
            if z.nome not in ('cranio', 'mandibola'): z.tri = tuple(round(n * k) for n, k in zip(z.tri, (.86, 1.25, .8) if z.nome == 'gabbia' else (.86, .74, .55)))
        for z in ossi + ferri + armi: z.scolpisci()
        involucri(ossi); raccogli(ossi + ferri[:2], [corazza(2, 's'), spalla(2, 1), guardie(2), gronda(2)]); print(f'volumi: {sum(len(z.T0) for z in ossi + ferri + armi)} triangoli fitti, {time.time()-t0:.0f} s')
    anim = cuoci_anim(); giusti = controlla_piedi(); giusti = controlla_colpi() and giusti; grezzi = tempfile.mkdtemp()
    for l in liv:
        L = TEX[l]; suf = '' if l == 0 else f'_l{l}'
        if cot: parti, vestiti, acc, tx, extra = cot
        else:
            for z in ossi + ferri + armi:
                if l == 0 and hasattr(z, 'mano'): z.P, z.T = z.mano
                elif l and z.nome in GUSCI: z.P, z.T = GUSCI[z.nome](z, l); z.guscio = z.nome != 'acc_scudo'; z.N = Q.normali(z.P, z.T); continue
                else: z.P, z.T = Q.semplifica(*((getattr(z, 'rado', None) if l == 2 else None) or (z.P0, z.T0)), z.tri[l], [])
                if not hasattr(z, 'mano'): z.P = aderisci(z.P, z.cam); z.T = senza_bolle(z.P, z.T)
                if l: z.T = z.T[np.linalg.norm(np.cross(z.P[z.T[:, 1]] - z.P[z.T[:, 0]], z.P[z.T[:, 2]] - z.P[z.T[:, 0]]), axis=1) > 6e-7]   # via le schegge invisibili: guastano la scala delle pezze
                z.N = Q.normali(z.P, z.T)
            uv = svolgi_pezzi(ossi, 1., (.0018, .003, .004)[l]); col, nor, orm, m = cuoci_pezzi(ossi, uv, L, ossi, l); col, nor, orm = [Q.allarga(a, m, 8) for a in (col, nor, orm)]
            B = ferri + armi; ub = svolgi_pezzi(B, FASCIA - .004, (.0020, .004, .006)[l]); ca, na, oa, ma = cuoci_pezzi(B, ub, L, [], l); ca, na, oa = [Q.allarga(a, ma, 8) for a in (ca, na, oa)]
            dv, c, al, n = dipingi_stoffe(L); ca[dv], na[dv], oa[dv] = c[dv], n[dv] * .5 + .5, V(1, .94, 0); v0, c, n, o = dipingi_lamelle(L); ca[v0:], na[v0:], oa[v0:] = c, n * .5 + .5, o; al[v0:] = 1; al[~dv] = 1; al[:v0, int(.7035 * L):] = np.where(dv, al, 0)[:v0, int(.7035 * L):]   # attorno ai teli e' vuoto: niente briciole lungo gli orli
            G_ = [geometria(z, u) for z, u in zip(ossi, uv)] + [geometria(z, u, True) for z, u in zip(ossi, uv) if z.doppio]; fe = {z.nome: geometria(z, u) for z, u in zip(ferri, ub)}; parti = [unisci_geo(G_)]; parti.append(bagliore(l, parti[0])); gr = gronda(l)
            vestiti = dict(acc_elmo=[(unisci_geo([fe['elmo'], fe['cresta'], gr]), 3)], acc_elmo_alto=[(unisci_geo([fe['elmo_alto'], gr]), 3)], acc_cappuccio=[(cappuccio(l), 1)], acc_corazza=[(corazza(l, 's'), 3)], acc_corazza_d=[(corazza(l, 'd'), 3)], acc_spalla_s=[(spalla(l, 1), 3)], acc_spalla_d=[(spalla(l, -1), 3)], acc_falde=[(falde(l), 3)], acc_cintura=[(cinta(l) if l else unisci_geo([fe['corda'], fe['nodo']]), 3), (teli_cintura(l), 1)], acc_mantello=[(mantello(l), 1), (fermaglio(l), 3)], acc_guardie=[(guardie(l), 3)], acc_radici=[(radici(l), 3)], acc_sudario=[(sudario(l), 3)], acc_faretra=[(faretra(l), 3)])
            acc = []
            for z, u in zip(armi, ub[len(ferri):]): destra = z.osso.endswith('_d'); z2 = z.osso; z.osso = z2[:-2] + '_s'; g = geometria(z, u, destra); z.osso = z2; pa = PALMO * SP; acc.append((z.nome, z2, {**g, 'P': pa + (g['P'] - pa) @ PRESA.T, 'N': g['N'] @ PRESA.T} if destra else g))
            tx = [('corpo_colore', byte(col)), ('corpo_normal', byte(nor)), ('corpo_orm', byte(orm)), ('corpo_colore_armatura', np.dstack([byte(ca), byte(al)])), ('armatura_normal', byte(na)), ('armatura_orm', byte(oa))]
            nt = {'ossa': sum(len(g['F']) for g in parti), **{k: sum(len(g['F']) for g, _ in v) for k, v in vestiti.items()}, **{a[0]: len(a[2]['F']) for a in acc}}; extra = dict(livello=str(l), triangoliPezzi=nt, triangoli=nt['ossa'] + sum(nt[k] for k in BASE), velocitaPasso=VP, velocitaCorsa=VC, colpo=dict(attacca1=.50, attacca2=.46, attacca3=.44, tiro=1.0), attacchi=ATTACCHI, base=BASE, accessori=list(vestiti) + [a[0] for a in acc])
            if l == 0: pickle.dump((PUNTI, PIEDI, GRUPPI, (parti, vestiti, acc, tx, extra)), open(dep + '/l0.pkl', 'wb'))
        if os.environ.get('GUARDA'): from PIL import Image; [Image.fromarray(im).save(f'{os.environ["GUARDA"]}/{n_}{suf}.png') for n_, im in tx]
        gz = f'{grezzi}/scheletro{suf}.glb'; scrivi(gz, parti, vestiti, acc, tx, anim if l == 0 else None, extra); fine = f'{Q.USCITA}/scheletro{suf}.glb'
        if prova: shutil.copy(gz, fine)
        else: subprocess.run(['node', Q.RADICE + '/art/sorgenti/mostri/comprimi.mjs', gz, fine], check=True, cwd=Q.RADICE, stdout=subprocess.DEVNULL)
        print(f"  livello {l}: Ossuto Errante {extra['triangoli']} triangoli; {extra['triangoliPezzi']}; {os.path.getsize(fine)/1e6:.2f} MB; {time.time()-t0:.0f} s")
    if not giusti: sys.exit('piedi o colpi fuori dai limiti: vedi sopra')

if __name__ == '__main__': crea()
