"""I nemici umani, dal corpo base approvato: stesso metodo dei paesani del Borgo (corpo CC0, stoffe simulate, volti dipinti fitti, mani chiuse), abiti e facce nostri.
Uso: python3 banda.py <cartella mpfb2> <cartella di lavoro> predone|bruto [--ao 8] [--viste f,d,viso] [--prova]
I pezzi della persona (abiti, testa, mani) vanno in <nome>_corpo e <nome>_pelle; quelli che solo qualcuno porta in nodi acc_…"""
import os, sys, time, math, subprocess
QUI = os.path.dirname(os.path.abspath(__file__)); PAE = os.path.abspath(QUI + '/../personaggi/paesani'); sys.path[:0] = [PAE]; sys.path.append(QUI)
import bpy
import numpy as np
from PIL import Image
import ricetta as R, sartoria as S, sartoria_mestieri as SM, capelli as K, trama as TR, vesti as VE, persone as PE, disegni
from geo import *
from posa import Solutore, asse
from corpo import due
from sartoria import *
from sartoria import G_, U_

# ---------------------------------------------------------------- il corpo sta dritto a riposo, solo le dita sono già chiuse sull'impugnatura
ASTA = dict(predone=.0185, bruto=.027)      # raggio di ciò che si impugna: le dita si fermano lì
def impugnatura(o, P, k, r):
    """Centro e asse del manico nel pugno: appoggiato al palmo, sotto le nocche."""
    H, M, I, G = (np.array(o[n + k][1]) for n in ('hand_', 'middle_01_', 'index_01_', 'pinky_01_')); dm = norm(M - H); lat = norm(I - G); lat = norm(lat - dm * (lat @ dm)); n = np.cross(dm, lat) * (1 if k == 'l' else -1); sp = np.linalg.norm(M - H) * .14; return M - dm * .006 + n * (r + sp), lat, n, dm
class Riposo(Solutore):
    def risolvi(s, p):
        """Ogni dito si piega finché le falangi toccano il manico; il pollice gira dall'altra parte e lo chiude."""
        o = s.o; D = {n: np.eye(3) for n in o}; P = {n: np.array(o[n][1], float) for n in o}; r = p.get('asta', .018)
        for k in 'lr':
            c, lat, nn, dm = impugnatura(o, P, k, r); fuori = lambda q: q - c - lat * ((q - c) @ lat)
            for dito in ('index', 'middle', 'ring', 'pinky', 'thumb'):
                N = [f'{dito}_0{i}_{k}' for i in (1, 2, 3)]; coda = np.array(o[N[2]][2]); H = [np.array(o[n][1]) for n in N] + [coda]; po = dito == 'thumb'; grosso = r + np.linalg.norm(H[2] - H[1]) * (.34 if po else .30)
                d_ = norm(H[1] - H[0]); dv = norm(d_ - lat * (d_ @ lat) * .85); st = np.eye(3) if po or np.linalg.norm(np.cross(d_, dv)) < 1e-4 else asse(norm(np.cross(d_, dv)), math.acos(np.clip(d_ @ dv, -1, 1)))      # le dita chiuse stanno accostate
                def posa(a):
                    G = np.eye(3) if po else st; Q = [H[0]]; Gg = []
                    for i in range(3):
                        ax = np.cross(dm, nn) if po else st.T @ np.cross(dm, nn)
                        if po: d0 = norm(H[i + 1] - H[i]); ax = norm(np.cross(d0, norm(nn * .75 - lat * .15 + dm * .1))); G = G @ (asse(norm(H[1] - H[0]), a[4]) @ asse(norm(np.cross(d0, lat)), a[3]) if i == 0 else np.eye(3))
                        G = G @ asse(ax, a[i]); Gg.append(G); Q.append(Q[-1] + G @ (H[i + 1] - H[i]))
                    return Gg, Q
                def costo(a):
                    Gg, Q = posa(a); e = sum(((np.linalg.norm(fuori((Q[i] * (1 - t) + Q[i + 1] * t))) - grosso) * w) ** 2 for i, t, w in ((0, .75, .5), (1, .5, 1), (2, .5, 1.2), (2, 1., 1.)))
                    if po: e += .10 * ((Q[3] - c) @ lat - .012) ** 2 + .35 * max(0, -((Q[3] - c) @ nn) + .3 * r) ** 2 + .25 * max(0, ((Q[2] - c) @ lat) - .045) ** 2
                    return e + 2e-7 * ((np.asarray(a) - ini) ** 2).sum()
                ini = np.array([.5, .5, .5, 0., 0.] if po else [1.05, 1.3, .75]); lo = np.array([-.3, -.1, -.1, -.9, -.7] if po else [.2, .3, .1]); su = np.array([1.2, 1.1, 1.2, .9, .7] if po else [1.5, 1.75, 1.2]); a = ini.copy(); best = costo(a); rs = np.random.RandomState(3); passo = .35
                for giro in range(1500):
                    b = np.clip(a + rs.normal(0, passo, len(a)), lo, su); e = costo(b)
                    if e < best: a, best = b, e
                    passo = max(.01, passo * .997)
                Gg, Q = posa(a)
                for i, n in enumerate(N): D[n] = Gg[i]; P[n] = Q[i]
                if po or dito == 'middle': print('  dito', dito, k, np.round(np.degrees(a)), 'dal manico', [round(1000 * (float(np.linalg.norm(fuori(q))) - r), 1) for q in Q[1:]], flush=True)
        return D, P
R.Solutore = Riposo

# ---------------------------------------------------------------- materiali. Quelli in TINTI prendono il colore della specie: qui restano chiari e neutri
TINTI = {'banda_brache', 'banda_veste', 'banda_bavero', 'banda_pezza'}
def mat(nome, f, dens=1.): setattr(TR, 'd_' + nome, f); R.DENS[nome] = dens
def rattoppi(d, r, n, col, seme=3):
    """Toppe cucite a mano: chi vive alla macchia ripara quello che ha."""
    rs = np.random.RandomState(seme)
    for _ in range(n):
        x, y, a, b, g = rs.uniform(.08, .92) * r.W, rs.uniform(.15, .8) * r.H, rs.uniform(.022, .040), rs.uniform(.020, .036), rs.uniform(-.4, .4); u = (r.U - x) * math.cos(g) + (r.V - y) * math.sin(g); v = -(r.U - x) * math.sin(g) + (r.V - y) * math.cos(g); e = np.minimum(a - np.abs(u), b - np.abs(v)); k = liscio(-.0008, .0008, e)
        if k.max() < .5: continue
        q = TR.panno(r, col, .5); TR.unisci_(d, q, k); d['h'] = d['h'] + k * .0010; d['c'] = d['c'] * (1 - .35 * np.exp(-(e / .0016) ** 2))[..., None]; d = TR.cucitura(d, r, np.abs(e), .0045, .0075, '#d9cbaa')
    return d
mat('banda_veste', lambda r: rattoppi(TR.polvere(TR.panno(r, '#b4ab9b', .6, '#7d7465', sbiadito=.20), r, .3, .9, .30), r, 3 if r.p.nome == 'gonna' else 0, '#8d8474'), .95)
mat('banda_bavero', lambda r: TR.panno(r, '#877d6e', .5, '#5e5649'), 1.)
mat('banda_pezza', lambda r: TR.panno(r, '#a59a88', .6, '#6f6656', sbiadito=.24), 1.5)
mat('banda_calzoni', lambda r: TR.polvere(TR.panno(r, '#52463a', .6, '#382f25', sbiadito=.08), r, .1, .7, .5), .75)
mat('banda_brache', lambda r: TR.polvere(TR.panno(r, '#8f8a81', .6, '#67625a', sbiadito=.10), r, .1, .8, .5), .75)
mat('banda_lino', lambda r: TR.panno(r, '#94866c', .5, '#6a5d47', sbiadito=.12), .7)
mat('banda_benda', lambda r: TR.panno(r, '#6e2a20', .5, '#451812', sbiadito=.22), 1.4)
mat('banda_sciarpa', lambda r: TR.panno(r, '#4a3f36', .6, '#30281f', sbiadito=.24), 1.5)
mat('banda_fusciacca', lambda r: TR.fascia_(r, '#5b2a1e', '#3a1912') if r.p.nome == 'fascia' else TR.panno(r, '#5b2a1e', .5, '#3a1912'), 1.)
mat('banda_stivale', lambda r: (lambda d: {**d, 'c': d['c'] * TR.V_a(1.35, 1.0, .72), 'r': np.clip(d['r'] + .12, 0, 1)})(TR.d_stivale(r)), .7)
mat('banda_pelle', lambda r: (lambda d, e: TR.cucitura(TR.spigolo(d, r, e, .004, k=.5), r, e, .010, .008))(spenta(TR.pelle_conciata(r, '#4a3627'), .60, .86), np.minimum(TR.fondo(r), TR.lati(r))), .9)
def spenta(d, k, l=1.): g = d['c'].mean(-1, keepdims=True); d['c'] = (g + (d['c'] - g) * k) * l; return d
mat('banda_torso', lambda r: (lambda d: {**d, 'r': np.clip(d['r'] + .12, .70, 1)})(spenta(TR.d_pelle_fabbro(r), .92, .86)), 1.15)
mat('banda_mano', lambda r: (lambda d: {**d, 'r': np.clip(d['r'] + .08, .66, 1)})(spenta(TR.d_mano(r), 1.02, .86)), 1.35)
def pelo_(r):
    d = TR.d_capelli(r); k = d['c'].mean(-1, keepdims=True); v = np.clip(r.V / r.H, 0, 1)[..., None]; k = k / max(np.percentile(k, 90), 1e-3); d['c'] = np.clip(k, 0, 1.4) * TR.V_a(.36, .27, .19) * (.40 + .85 * v); d['r'] = np.full(d['r'].shape, .92); return d
mat('banda_pelo', pelo_, 5.5); mat('banda_cuoio_pelo', lambda r: (lambda d: {**d, 'c': d['c'] * TR.V_a(.5, .45, .4)})(TR.cuoio(r, '#3a2a1e', .3, .9)), .5)
R.VOLTI |= {'banda_pelo', 'banda_torso', 'banda_mano'}

# ---------------------------------------------------------------- schede
def scheda(n, base, viso, corpo=None, togli=(), **k): PE.nuova(n, base, viso, corpo, {}, togli, **k)
MANI = {**due('hands/*-hand-scale-incr', .10)}
scheda('predone', 'passante_a', {'head/head-rectangular': .26, 'head/head-diamond': .14, 'head/head-scale-horiz-decr': .20, 'head/head-fat-decr': .50, 'forehead/forehead-temple-decr': .20, 'chin/chin-bones-incr': .50, 'chin/chin-prominent-incr': .28, 'chin/chin-width-incr': .14, **due('cheek/*-cheek-bones-incr', .62), **due('cheek/*-cheek-volume-decr', .55), 'nose/nose-hump-incr': .34, 'nose/nose-scale-vert-incr': .14, 'nose/nose-scale-depth-incr': .22, 'nose/nose-width2-incr': .16, 'eyebrows/eyebrows-trans-down': .42, 'eyebrows/eyebrows-trans-forward': .42, 'eyebrows/eyebrows-angle-down': .42, 'mouth/mouth-scale-horiz-incr': .12, **due('eyes/*-eye-height2-incr', .18), **due('eyes/*-eye-corner2-up', .45), **due('eyes/*-eye-height1-incr', .08), 'neck/neck-scale-horiz-incr': .30},
    corpo={**MANI, **due('arms/*-lowerarm-muscle-incr', .7), 'torso/torso-vshape-incr': .30}, altezza=1.78, muscoli=.66, peso=.42, vecchio=.20, testa=.97, origine=dict(asian=.6, caucasian=.4), pelle='#a87b5c', sporco=.30, volto=dict(eta=.50, grana=1.1, guance=.18, rasata=.62, scavo=1., labbra='#8a5648', labbra_k=.36, cicatrice=(.040, -.030, .020, 1.1), ciglia=dict(alto=.0128, arco=.0016, sale=.0078, largo=.0040, k=.92)), scolpito=dict(angoli=.0004, zigomo=.0016, mento=.0014))
scheda('bruto', 'fabbro', {'head/head-square': .46, 'head/head-fat-incr': .05, 'head/head-scale-vert-decr': .06, 'forehead/forehead-scale-vert-decr': .16, 'forehead/forehead-trans-backward': .20, 'chin/chin-width-incr': .48, 'chin/chin-bones-incr': .62, 'chin/chin-prominent-incr': .34, **due('cheek/*-cheek-bones-incr', .46), 'nose/nose-width1-incr': .40, 'nose/nose-width2-incr': .55, 'nose/nose-width3-incr': .45, 'nose/nose-hump-incr': .34, 'nose/nose-flaring-incr': .30, 'nose/nose-point-down': .10, 'eyebrows/eyebrows-trans-forward': .66, 'eyebrows/eyebrows-trans-down': .60, 'eyebrows/eyebrows-angle-down': .46, 'mouth/mouth-scale-horiz-incr': .24, 'mouth/mouth-angles-down': .12, **due('eyes/*-eye-height2-incr', .06), **due('eyes/*-eye-corner2-up', .35), 'neck/neck-scale-horiz-incr': .95, 'neck/neck-scale-depth-incr': .75},
    corpo={**due('hands/*-hand-scale-incr', .45), 'stomach/stomach-pregnant-incr': .18, 'torso/torso-scale-horiz-incr': .20, 'torso/torso-scale-depth-incr': .22, 'torso/measure-shoulder-dist-incr': .55, 'torso/torso-muscle-dorsi-incr': .8}, altezza=1.96, muscoli=1., peso=.66, vecchio=.24, testa=.95, origine=dict(caucasian=.55, asian=.45), pelle='#87604a', sporco=.6, volto=dict(eta=.55, guance=.10, rasata=.35, scavo=1., labbra='#7a4a3e', labbra_k=.36, cicatrice=(.044, -.022, .022, 1.0), ciglia=dict(alto=.0118, arco=.0014, sale=.0080, largo=.0050, k=.92)), scolpito=dict(angoli=.0002))
for n_, r_ in ASTA.items(): PE.SCHEDE[n_]['posa'] = dict(asta=r_)

# ---------------------------------------------------------------- pezzi nuovi
def sciarpa_viso(c, pz, T, nodo='acc_maschera', mat_='banda_sciarpa'):
    """Fazzoletto legato dietro la testa: copre naso e bocca, tira sugli zigomi e ricade a punta sul petto, con le pieghe che nascono dal nodo."""
    nu, nv = 65, 27; ph = np.linspace(-math.pi, math.pi, nu); w = np.linspace(0, 1, nv); G = np.zeros((nv, nu, 3)); sopra_ = lambda a: np.interp(abs(a), [0, .25, .6, 1.1, 1.7, 2.4, 3.15], [T.naso[2] + .026, T.naso[2] + .021, T.naso[2] + .018, T.naso[2] + .010, T.or_[2] - .040, T.or_[2] - .046, T.or_[2] - .048]); sotto = lambda a: np.interp(abs(a), [0, .5, 1.1, 1.8, 2.5, 3.15], [T.mento - .062, T.mento - .046, T.mento - .012, T.or_[2] - .078, T.or_[2] - .078, T.or_[2] - .076])
    for i, a in enumerate(ph):
        d = V(math.sin(a), -math.cos(a), 0); r = []
        for j, u in enumerate(w): z = sopra_(a) * (1 - u) + sotto(a) * u; q = V(0, T.cy, z); r.append(raggio(T.t, q, d, ultimo=True, maxd=.2) or .055)
        r = np.array(r)
        if abs(a) < 1.6: # dalla punta del naso la stoffa cade dritta, non segue la bocca né il sottogola
            r = np.maximum(r, np.maximum.accumulate(r - .0) - .030 * np.maximum(w - .30, 0) * 2 * np.clip(1.6 - abs(a), 0, 1))
        G[:, i] = [V(0, T.cy, sopra_(a) * (1 - u) + sotto(a) * u) + d * (x + .0045) for u, x in zip(w, r)]
    for _ in range(4): G[1:-1, 1:-1] = (G[:-2, 1:-1] + G[2:, 1:-1] + G[1:-1, :-2] + G[1:-1, 2:] + 2 * G[1:-1, 1:-1]) / 6
    A = np.abs(ph)[None]; W = w[:, None]; pie = sum(k * np.abs(np.sin((W * f1 + .16 * np.sin(A * 1.7 + s) + .10 * np.cos(ph * 2 + s)[None]) * np.pi)) ** 1.6 for k, f1, s in ((.0050, 2.6, .4), (.0028, 4.7, 1.9))) * (.35 + .65 * np.sin(np.clip(W * 1.15, 0, 1) * np.pi)) * np.interp(A, [0, .5, 1.6, 3.2], [.65, 1, 1, .7]); N = norm((G - V(0, T.cy, 0)) * V(1, 1, 0)); G = G + N * pie[..., None]; G[:, -1] = G[:, 0]; C, n = vicino(T.t, G.reshape(-1, 3)); h = ((G.reshape(-1, 3) - C) * n).sum(1); G = np.where((h < .0035)[:, None], C + n * .0035, G.reshape(-1, 3)).reshape(nv, nu, 3)
    p = griglia('maschera', T.posa(G), mat_, doppia=True, angolo=180); orienta(p, np.repeat(N[None] if N.ndim == 2 else N, 1, 0).reshape(-1, 3)); p.nodo = nodo; q = liscio(T.mento + .004, T.mento - .060, G[..., 2].ravel()); mescola(p, {'head': 1 - .55 * q, 'neck_01': .55 * q}); pz.append(p)
    o = T.posa(G[2:-2, 0].mean(0)); 
    for s_ in (-1, 1): # il nodo e i due capi
        g = np.array([[o + V(s_ * (.004 + u * .030) + x * .015 * (.5 + u), .010 + .012 * math.sin(u * 2.6), .012 - u * .115 + .004 * s_ * u + .004 * math.sin(x * 2 + u * 5)) for x in (-1, -.33, .33, 1)] for u in np.linspace(0, 1, 7)]); p = griglia(f'capo_maschera{s_}', g, mat_, doppia=True, angolo=180); orienta(p, np.repeat(V(0, 1, 0)[None], len(p.v), 0)); p.nodo = nodo; pz.append(mescola(p, {'head': .8, 'neck_01': .2}))
    p = SM.sfera('nodo_maschera', o + V(0, .008, .010), .017, mat_, 8, dens=1.2); p.nodo = nodo; pz.append(fissa(p, 'head'))
def benda_fronte(c, pz, T, nodo='acc_fascia', mat_='banda_benda'):
    ph = np.linspace(-math.pi, math.pi, 41)[:-1]; P = []
    for p in ph: d = V(math.sin(p), -math.cos(p), 0); q = V(0, T.cy, T.ez + .052 - .014 * (1 - math.cos(p)) / 2); P.append(q + d * (raggio(T.t, q, d, maxd=.3) + .006 + .012 * liscio(.5, 1.5, abs(p))))
    P = np.array(P); N = norm((P - T.cen) * V(1, 1, 0))
    for i, (al, dz) in enumerate(((.034, 0.), (.015, .006))): f = nastro(f'benda{i}', P + V(0, 0, dz) + N * .002 * i + np.stack([0 * ph, 0 * ph, .003 * np.sin(ph * 2 + 1) * i], 1), al, T.t, mat_, alto=.0065 + .003 * i, nu=5, chiuso=True, normale=N, bombato=.0015, dens=1.1); f.v = T.posa(f.v); f.nodo = nodo; pz.append(fissa(f, 'head'))
    for s in (-1, 1):
        q = P[0]; G = np.array([[q + V(s * (.004 + w * .024) + x * .012, .010 + .012 * math.sin(w * 3), -w * (.15 + .03 * s) + .003 * i) for i, x in enumerate((-1, 0, 1))] for w in np.linspace(0, 1, 7)]); p = griglia(f'capo_benda{s}', T.posa(G), mat_, doppia=True, angolo=180); orienta(p, np.repeat(V(0, 1, 0)[None], len(p.v), 0)); p.nodo = nodo; pz.append(fissa(p, 'head'))
class Finta:
    """Fa credere alle ciocche che la testa sia il busto: servono per la pelliccia."""
    def __init__(s, t, cen): s.t, s.cen = t, cen
    def posa(s, P): return np.asarray(P)
    def girare(s, N): return np.asarray(N)
def pelliccia(c, pz, t, nodo='acc_pelliccia'):
    """Pelle di bestia sulle spalle: cuoio sotto, file di ciuffi veri che cadono e si coprono, più lunghi all'orlo."""
    N = c.ossa['neck_01'][1]; nu, nv = 41, 9; th = np.linspace(.62, 2 * math.pi - .62, nu); G = np.zeros((nv, nu, 3)); sp = abs(c.ossa['upperarm_l'][1][0])
    for i, a in enumerate(th):
        la, die = abs(math.sin(a)), math.cos(a) < 0
        for j, w in enumerate(np.linspace(0, 1, nv)): R_ = .085 + (sp + .035 * la - .085 + (.0 if die else -.03)) * math.sin(min(w * 1.25, 1) * math.pi / 2); z = N[2] + .050 - (.20 + .10 * die * (1 - la)) * w ** 1.4; G[j, i] = V(N[0] + math.sin(a) * R_, N[1] + .010 - math.cos(a) * R_ * (.62 if not die else .74), z)
    C, n = vicino(t, G.reshape(-1, 3)); G = (C + n * .010).reshape(nv, nu, 3)
    for _ in range(3): G[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4
    p = griglia('pelliccia', G, 'banda_cuoio_pelo', doppia=True, angolo=180); orienta(p, p.v - (N - V(0, 0, .25))); p.nodo = nodo; pz.append(pesi_corpo(c, p, ('spine', 'neck', 'clavicle', 'upperarm'), 4)); tp = bvh_pezzi(p, Pezzo('c', c.v, c.f, c.v[:, :2], '')); F = Finta(tp, N - V(0, 0, .16)); Cc = K.Ciocche(F, 8); rs = Cc.rs
    for j in range(nv - 1, -1, -1):
        w = j / (nv - 1); q_ = int(40 + 34 * w)
        for i in range(q_):
            u = (i + rs.uniform(.1, .9)) / q_ * (nu - 1); a, b = int(u), min(int(u) + 1, nu - 1); P_ = G[j, a] * (1 - u % 1) + G[j, b] * (u % 1); _, n_ = vicino(tp, P_[None]); fu = norm(G[min(j + 1, nv - 1), a] - G[max(j - 1, 0), a] + 1e-6); Cc.metti(P_, n_[0], fu + n_[0] * .55 + V(*rs.normal(0, .20, 3)), (.070 + .050 * w) * rs.uniform(.7, 1.35), .021 * rs.uniform(.7, 1.3), -n_[0] * .5, rs.randint(6), .55, 1.1, 4, su=.002 + .003 * rs.rand(), punta=.15, nastro=True)
    q = Cc.chiudi(pz, 'ciuffi', 'banda_pelo', dens=1.); q.nodo = nodo; pesi_corpo(c, q, ('spine', 'neck', 'clavicle', 'upperarm'))
    a, b = G[3, 0], G[3, -1]; m = (a + b) / 2 + V(0, -.02, -.01); L = tubo('laccio_pelliccia', curva(np.array([a, m, b]), 9), .006, 'corda', ns=6, dens=1.); L.nodo = nodo; pz.append(pesi_corpo(c, L, ('spine', 'neck', 'clavicle')))

def sotto_suola(c, pz):
    """Il fondo delle scarpe: da caduti si vedevano vuote."""
    for k in 'lr':
        q = [p for p in pz if p.nome == 'stivale_suola_' + k][0]; b = np.where(q.v[:, 2] < q.v[:, 2].min() + .0005)[0]; m = len(b) // 2 * 2; b = b[:m]; h = m // 2; f = [(i, i + 1, m - 2 - i, m - 1 - i) for i in range(h - 1)]; p = Pezzo('fondo_' + k, q.v[b], f, q.v[b][:, :2], 'suola', {n: w[b] for n, w in q.pesi.items()}, .5); orienta(p, np.repeat(V(0, 0, -1)[None], m, 0)); pz.append(p)
def chiudi_scarpe(c, pz):
    """Il tallone aveva un foro a triangolo, e il bordo basso del gambale si staccava a piede steso."""
    for k in 'lr':
        t, g = ([p for p in pz if p.nome == f'stivale_{n}_' + k][0] for n in ('tomaia', 'gambale')); assert len(t.v) == 16 * 13; t.v[:13, 2] = t.v[13:26, 2].min()
        t.pesi['foot_' + k] = t.pesi['foot_' + k] + .85 * t.pesi['calf_' + k]; t.pesi['calf_' + k] = .15 * t.pesi['calf_' + k]      # il collo della scarpa restava attaccato al polpaccio e si tirava come un laccio
        an = c.ossa['foot_' + k][1]; K_ = c.ossa['calf_' + k][1]; a = an + (K_ - an) * ((g.v[:, 2] - an[2]) / (K_[2] - an[2]))[:, None]; s = 1 - .24 * liscio(an[2] + .075, an[2] + .012, g.v[:, 2]); g.v[:, :2] = a[:, :2] + (g.v - a)[:, :2] * s[:, None]
def fondo_fasce(c, pz):
    """Le fasce erano un tubo vuoto: a piede steso, da dietro, si vedeva attraverso."""
    for k in 'lr':
        f = [p for p in pz if p.nome == 'gambale_' + k][0]; assert len(f.v) == 19 * 21; b = f.v[-21:]; m = b[:-1].mean(0); G = np.stack([b, m + (b - m) * .8 + V(0, 0, .012), m + (b - m) * .3 + V(0, 0, .022), np.repeat((m + V(0, 0, .024))[None], 21, 0)]); p = griglia('sotto_fascia_' + k, G, 'tela_gambale', dens=.4, angolo=70); orienta(p, np.repeat(V(0, 0, -1)[None], len(p.v), 0)); pz.append(mescola(p, {'calf_' + k: 1.}))
def toppa_nuca(c, pz):
    """La casacca sotto il colletto, dietro: senza, tra le spalle e il collo si vedeva un buco."""
    M = centri(c); N = c.ossa['neck_01'][1]; s = ~facce_testa(c) & (np.abs(M[:, 0]) < .115) & (M[:, 1] > N[1] - .02) & (M[:, 2] > N[2] - .13) & (M[:, 2] < N[2] + .03); p = parte_corpo(c, 'nuca', s, 'banda_veste', dens=.7, angolo=180); v = liscia(c.v, c.f, 6, .5); v = v + normali_vertici(v, c.f) * .0145; p.v = v[p.dal_corpo]; p.extra.pop('N'); pz.append(p)

# ---------------------------------------------------------------- abiti e teste
def predone(c, pz):
    """Casacca corta e lisa con le maniche rimboccate, fusciacca e cinghia, calzoni scuri stretti da fasce di tela, stivali bassi."""
    z = quote(c); zv = z['vita']; zi = zv + .20; la = .088; u = stivali(c, pz, 'banda_stivale', alto_z=.24); uc = SM.calzoni_(c, pz, u, zv, .22, .050, 'banda_calzoni'); sottoveste(c, pz, zi, la, .046, 'banda_lino')
    b = busto_stoffa(c, 'busto', 'banda_veste', zv - .03, zi, la, off=.017, agio=.02, maniche=.80, piega=.8, lisci=14, colma=60); pz.append(pesi_corpo(c, b)); bt = tronco(c, b)
    g = gonna(c, 'gonna', 'banda_veste', zv - .01, zv - .30, .085, ultimo=bvh_pezzi(bt), apre=(.16, 2 * np.pi - .16), base=-.002, onde=((7, .5, .5), (12, .5, 1)), urti=uc, nu=121, nv=49, ku=3, kv=6); pz.append(pesi_gonna(c, g, zv, zv - .30)); SM.rimbocchi(c, pz, b, .80, 'banda_veste', 'banda_bavero'); baveri(c, pz, base_collo(c, .024), zi, la, 'banda_bavero', .042, zv)
    s = cinta(c, bvh_pezzi(bt, g, *[p for p in pz if p.nome.startswith('bavero')]), 'fascia', 'banda_fusciacca', zv + .010, .095, nu=6, grinze=.003); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); SM.cinta_cuoio(c, pz, bvh_pezzi(bt, g, s), zv - .006, .046); cappio(c, pz, bvh_pezzi(bt, g, s), -.42, zv - .03, 'capo_a', 'banda_fusciacca', .055, .24, osso='gonna_r'); cappio(c, pz, bvh_pezzi(bt, g, s), -.24, zv - .03, 'capo_b', 'banda_fusciacca', .045, .17, osso='gonna_r'); borsa(c, pz, bvh_pezzi(g, s), 2.05, zv - .015)
    for k in 'lr': pz.append(gambale_tela(c, k, bvh_pezzi(*[p for p in pz if p.nome in ('stivale_gambale_' + k, 'calzone_' + k)]), .080)); pz.append(bracciale(c, k, 'bracciale_' + k, 'bracciale_fabbro', 1.38, 1.88, c.t, off=.006))
    sotto_suola(c, pz); chiudi_scarpe(c, pz); fondo_fasce(c, pz); toppa_nuca(c, pz); dom = dominante(c); pelle_scoperta(c, pz, [('collo', 'pelle', maschera_collo(c, zi), .9)] + [('mano_' + k, 'mano', maschera_mano(c, k, .42) | ((dom == 'upperarm_' + k) & (braccio_t(c, centri(c), k)[0] > .42)), 1.3) for k in 'lr'])      # la pelle entra bene nella manica: a braccio piegato si vedeva il vuoto
def testa_predone(c, pz):
    T = c.capo = K.Testa(c); Q = (0, .80, .75); l = K.linea(T, stempia=.014); c.linea_capelli = l; K.cuffia(T, pz, l, Q); K.crocchia(T, pz, (0, .80, .62), .022, .034, asse=(0, .9, .1)); C = K.Ciocche(T, 21); K.ciuffi(T, C, l, Q, 40, .055, .0055, fuori=.30); C.chiudi(pz); benda_fronte(c, pz, T); sciarpa_viso(c, pz, T); return T
def bruto(c, pz):
    """Petto nudo e segnato, cinghie incrociate, cinturone doppio, falde di cuoio grezzo sui calzoni scuri."""
    z = quote(c); zv = z['vita'] - .02; u = stivali(c, pz, 'banda_stivale', alto_z=.36); uc = SM.calzoni_(c, pz, u, zv + .02, .34, .060, 'banda_brache'); corpo_ = Pezzo('c', c.v, [q for q, n in zip(c.f, dominante(c)) if n.startswith(('spine', 'neck', 'clavicle', 'pelvis'))], c.v[:, :2], ''); t = bvh_pezzi(corpo_, *[p for p in pz if p.nome.startswith('calzone')]); D_ = []
    for q, a0, a1, lu in (('d', -.62, .62, .36), ('l', .72, np.pi - .20, .30), ('r', np.pi + .20, 2 * np.pi - .72, .30)): D_.append(gonna(c, 'falda_' + q, 'banda_pelle', zv + .01, zv - lu, .10, ultimo=t, apre=(a0, a1), base=.006, onde=((5, .5, .5), (9, .5, 1)), amp=.010, urti=uc, nu=61, nv=37, ku=4, kv=4, piega=2.5, massa=.5)); pz.append(pesi_gonna(c, D_[-1], zv, zv - lu))
    s = cinta(c, bvh_pezzi(corpo_, *D_), 'fascia', 'banda_fusciacca', zv + .035, .125, nu=7, grinze=.004); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); SM.cinta_cuoio(c, pz, bvh_pezzi(s), zv + .020, .070)
    N = c.ossa['neck_01'][1]; tb2 = bvh_pezzi(corpo_); zt = zv + .10; y = N[1]
    for n, P in (('cinghia_a', [(24, zt - .015), (4, zt + .08), (-22, N[2] - .15), (-38, N[2] - .085), ('su', -.110, y), (-142, N[2] - .06), (-160, N[2] - .13), (-179.9, zt + .10), (152, zt - .015)]),):
        P = percorso(c, tb2, P); C = curva(P, 34); C, _ = vicino(tb2, C)
        for _ in range(2): C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4
        pz.append(pesi_corpo(c, nastro(n, C, .052, tb2, 'cinghia', alto=.007, nu=4)))
    for k in 'lr': pz.append(gambale_tela(c, k, bvh_pezzi(*[p for p in pz if p.nome in ('stivale_gambale_' + k, 'calzone_' + k)]), .080)); pz.append(bracciale(c, k, 'bracciale_' + k, 'bracciale_fabbro', 1.28, 1.88, c.t, off=.007))
    m = centri(c); dom = dominante(c); mani = [maschera_mano(c, k, 1.80) for k in 'lr']; gamba = np.isin(dom, ['thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'ball_l', 'ball_r']); braccia = np.isin(dom, ['upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r'])
    pelle_scoperta(c, pz, [('dorso', 'banda_torso', ~mani[0] & ~mani[1] & ~gamba & (braccia | (m[:, 2] > zv - .04)), 1.15)] + [('mano_' + k, 'banda_mano', q, 1.3) for k, q in zip('lr', mani)]); sotto_suola(c, pz); chiudi_scarpe(c, pz); fondo_fasce(c, pz); pelliccia(c, pz, bvh_pezzi(corpo_, *[p for p in pz if p.nome == 'cinghia_a']))
def testa_bruto(c, pz):
    T = c.capo = K.Testa(c); Q = (0, .45, 1); l = K.linea(T, alta=-.004, stempia=.020); c.linea_capelli = l; K.cuffia(T, pz, l, Q); K.crocchia(T, pz, (0, .45, 1), .030, .055, asse=(0, .5, 1), fascia='bronzo'); C = K.Ciocche(T, 3)
    zb = lambda L: np.minimum.reduce([L[:, 2] * 0 + .05, K.basetta(T, L, np.interp(np.abs(L[:, 0]), [0, .018, .030, .046, .062, .08], [T.bocca + .0215, T.bocca + .0205, T.bocca + .004, T.bocca + .006, T.bocca + .034, T.ez])) - L[:, 2], L[:, 2] - np.interp(L[:, 1], [T.naso[1], T.or_[1]], [T.mento - .020, T.mento + .030]), T.or_[1] - .012 - L[:, 1]]); K.barba(T, pz, 'barba_nera', zb, alto=.006); K.barba_ciuffi(T, C, zb, .030, .015); K.baffi(T, C, 7, .030, .022, .60)
    for k in range(27): x = (k - 13) * .0027 + C.rs.uniform(-.001, .001); q, n = K.pelle_vicino(T, x, T.mento + .010 + abs(x) * .4 + .0045 * (k % 3)); C.metti(q, n, V(x * 7, -.40, -1), (.080 - abs(x) * 1.1) * C.rs.uniform(.6, 1.1), .0108 * C.rs.uniform(.75, 1.1), V(-x * 20, .30, -.3), k % 6, .35, .4, 6, su=.001 + .001 * (k % 3))
    C.chiudi(pz); return T
S.ABITI.update(predone=predone, bruto=bruto); K.TESTE.update(predone=testa_predone, bruto=testa_bruto)

# ---------------------------------------------------------------- dal modello al gioco
QUANTI = dict(volto=2500, testa=800, collo=450, mano_l=1200, mano_r=1200, barba=800, gambale_l=440, gambale_r=440, busto=2200, gonna=1700, stivale=900, calzone_l=700, calzone_r=700, dorso=3100, camicia=200, ciuffi=6500, cuffia=720, fascia=420, cintura=560, maschera=1150, benda0=280, benda1=200)
def triangoli(p): return np.array([t for q in p.f for t in (((q[0], q[1], q[2]), (q[0], q[2], q[3])) if len(q) == 4 else (q,))])
class Scheletro: pass
def scheletro(c):
    """Le ossa e la pelle nel verso del gioco, più come sta l'impugnatura dentro il pugno: serve a moto_umani."""
    import umani as U; u = Scheletro(); G2 = U.G2; u.J = {}
    for n, (q, h, t) in c.ossa.items():
        m = U.nome_osso(n)
        if m and (n in ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head') or n.rpartition('_')[0] in U.NOMI): u.J[m] = G2(np.array(h))
    u.presa = {}
    for k, l, a in (('r', '_d', 'arma'), ('l', '_s', 'arco')): o, lat, n, dm = impugnatura(c.ossa, None, k, ASTA[c.nome]); u.J[a] = G2(o); u.presa[l] = (G2(lat), G2(dm))
    u.J['corda'] = u.J['arco']; u.v = G2(c.v); u.W = ossa_gioco(c.w, c.v, U); return u
def ossa_gioco(pesi, v, U):
    W = np.zeros((len(v), len(U.CATENA))); s = np.clip(v[:, 0] / .16 + .5, 0, 1); s = s * s * (3 - 2 * s)
    for n, w in pesi.items():
        w = np.asarray(w, float)
        if n.startswith('gonna_'): W[:, U.IX['bacino']] += .10 * w; W[:, U.IX['femore_s']] += .90 * w * s; W[:, U.IX['femore_d']] += .90 * w * (1 - s); continue
        m = 'testa' if n.startswith(('occhio_', 'palpebra_')) else U.nome_osso(n) or 'bacino'; W[:, U.IX[m]] += w
    return W / np.maximum(W.sum(1, keepdims=True), 1e-9)
def riduci(P, F, n, lav):
    if len(F) <= n: return F
    a, b, c = (f'{lav}/rid{os.getpid()}.{x}' for x in ('f32', 'u32', 'u32o')); P.astype('<f4').tofile(a); F.astype('<u4').tofile(b); subprocess.run(['node', QUI + '/riduci.mjs', a, b, str(int(n)), c], check=True); return np.fromfile(c, '<u4').astype(int).reshape(-1, 3)
def pulito(P, N, uv, W, F): F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; u, i = np.unique(F, return_inverse=True); return P[u], N[u], uv[u], W[u], i.reshape(-1, 3)
def geometria(c, pz, RR, k, lav, U):
    """{(nodo, materiale): P, N, uv, W, F}. k: quanta parte dei triangoli resta."""
    out = {}
    for l in RR.values():
        for p, u, N in l:
            if k < .2 and p.nome.startswith(('ciglia', 'capo_', 'fibbia', 'colletto', 'laccio')): continue
            ang = np.array([a for q in p.f for a in q]); T, o = [], 0
            for q in p.f: T += [(o, o + 1, o + 2)] + ([(o, o + 2, o + 3)] if len(q) == 4 else []); o += len(q)
            W = ossa_gioco({n: np.asarray(w) for n, w in p.pesi.items()}, p.v, U)[ang]; P = U.G2(p.v[ang]); Nn = U.G2(N); uv = u[ang]; key = np.hstack([np.round(P, 5), np.round(Nn, 1), np.round(uv, 5)]); _, a, b = np.unique(key, axis=0, return_index=True, return_inverse=True); F = b.ravel()[np.array(T)]
            q = QUANTI.get(p.nome, QUANTI.get('stivale' if p.nome.startswith('stivale') else '', len(F))); n = max(12, min(q, len(F)) * (k if p.nome not in ('volto',) else k ** .75)); P, Nn, uv, W = P[a], Nn[a], uv[a], W[a]
            P, Nn, uv, W, F = pulito(P, Nn, uv, W, riduci(P, F, n, lav)); mt = 'corpo' if p.mat in TINTI else 'ritaglio' if (p.alfa or p.mat in ('banda_pelo',)) else 'doppio' if p.doppia else 'occhi'; nodo = getattr(p, 'nodo', c.nome + ('_corpo' if mt == 'corpo' else '_pelle')); nodo += '__' + mt if any(q[0] == nodo and q[1] != mt for q in out) else ''; g = out.setdefault((nodo, mt), [[], [], [], [], [], 0, {}]); [x.append(y) for x, y in zip(g[:4], (P, Nn, uv, W))]; g[4].append(F + g[5]); g[5] += len(P); g[6][p.nome] = len(F)
    return {q: (*map(np.concatenate, g[:5]), g[6]) for q, g in out.items()}
def cuoci(gruppi, mats, lato, camp):
    """Ombra negli incavi. Prima la persona da sola, poi ogni accessorio con la persona accanto."""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = camp; s.cycles.use_denoising = False; s.render.threads_mode = 'FIXED'; s.render.threads = 3; w = bpy.data.worlds.new('ao'); s.world = w; w.light_settings.distance = .20; I = bpy.data.images.new('ao', lato, lato); I.generated_color = (1, 1, 1, 1); nodi = []
    for m in mats.values(): t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = I; m.node_tree.nodes.active = t; nodi.append((m, t))
    for nodo, ob in gruppi.items():
        for n, o in gruppi.items(): o.hide_render = not (n == nodo or n == '')
        [o.select_set(False) for o in bpy.data.objects]; ob.select_set(True); bpy.context.view_layer.objects.active = ob; ob.data.uv_layers.active = ob.data.uv_layers['cottura']; bpy.ops.object.bake(type='AO', margin=6, use_clear=False); ob.data.uv_layers.active = ob.data.uv_layers['UVMap']
    out = np.array(I.pixels[:]).reshape(lato, lato, 4)[::-1, :, 0]; [m.node_tree.nodes.remove(t) for m, t in nodi]; [setattr(o, 'hide_render', False) for o in gruppi.values()]; return out
def crea(dati, lav, nome, opt):
    import umani as U, moto_umani as M
    t0 = time.time(); dice = lambda *a: print(*a, f'{time.time() - t0:.0f}s', flush=True); TR.CARTELLA[0] = dati; VE.MEMORIA[0] = lav + '/memoria'; os.makedirs(VE.MEMORIA[0], exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); c, pz = R.persona(nome, dati)
    for p in pz:
        if p.mat == 'banda_torso': R.muscoli(c, p); c.cap = {k: R.capezzolo(c, k) for k in 'lr'}
    zv = quote(c)['vita']
    for p in pz:      # falde e gonna seguono la coscia già poco sotto la cintura, e i calzoni sotto si stringono: a gamba alzata non bucano più
        if any(k.startswith('gonna_') for k in p.pesi) and not p.nome.startswith('capo_'): q = liscio(zv - .02, zv - .15, p.v[:, 2]); mescola(p, {'pelvis': 1 - q, 'gonna_f': q})
        if p.nome == 'fibbia': q = [x for x in pz if x.nome == 'cintura'][0]; i = ((q.v - p.v.mean(0)) ** 2).sum(1).argmin(); mescola(p, {k: float(w[i]) for k, w in q.pesi.items() if w[i] > .01}); p.v[:, 1] += q.v[i, 1] - p.v[:, 1].max() + .004      # la fibbia sta sul cinturone: seguiva solo il bacino e si staccava
        if p.nome.startswith('calzone_'): k = p.nome[-1]; A, B = c.ossa['thigh_' + k][1], c.ossa['calf_' + k][1]; t = np.clip((p.v - A) @ (B - A) / ((B - A) @ (B - A)), 0, 1); a = A + t[:, None] * (B - A); p.v = p.v + (a - p.v) * (.13 * liscio(zv - .42, zv - .28, p.v[:, 2]) * liscio(zv - .02, zv - .12, p.v[:, 2]))[:, None]
    for k in 'lr':      # sotto il bordo delle fasce il calzone resta dentro e segue solo il polpaccio: a ginocchio piegato le bucava
        p, f = ([x for x in pz if x.nome == n + k] for n in ('calzone_', 'gambale_'))
        if not (p and f): continue
        p, f = p[0], f[0]; K_, F_ = c.ossa['calf_' + k][1], c.ossa['foot_' + k][1]; asse = lambda z: F_ + (K_ - F_) * ((z - F_[2]) / (K_[2] - F_[2]))[:, None]; su = f.v[:, 2].max(); r = lambda P: P - asse(P[:, 2]); rf = np.linalg.norm(r(f.v)[:, :2], axis=1)
        for i in np.where(p.v[:, 2] < su + .03)[0]:
            j = ((f.v - p.v[i]) ** 2).sum(1).argsort()[:4]; d = r(p.v[i:i + 1])[0]; L = np.linalg.norm(d[:2]); m = np.median(rf[j]) - .009 + .035 * np.clip((p.v[i, 2] - su + .015) / .045, 0, 1); p.v[i, :2] -= d[:2] * max(0, 1 - m / max(L, 1e-6))
        p.f = [q for q in p.f if max(p.v[i, 2] for i in q) > su - .09]      # più sotto non si vede, e alla caviglia spuntava
        q = liscio(su - .02, su + .07, p.v[:, 2]); ca = 'calf_' + k; W = {n: np.asarray(w, float) * q for n, w in p.pesi.items()}; W[ca] = W.get(ca, 0 * q) + (1 - q); p.pesi = W
    for p in pz: p.gr = 'v'
    dice(nome, 'forma', sum(map(R.T_, pz)), {p.nome: R.T_(p) for p in pz if R.T_(p) > 250}); lato = opt['lato']; at = R.atlanti([(c, pz)], lato, lav)['v']; dice('pittura')
    for p in pz:      # le pieghe della stoffa si devono leggere anche da qualche passo
        if p.gemello is None and p.mat.startswith('banda_') and p.mat not in ('banda_torso', 'banda_mano', 'banda_pelo'): x, y, w, h = p.rett; q = at[2][y:y + h, x:x + w]; q[..., :2] *= {'banda_veste': 1.6 if p.nome == 'busto' else 1.15, 'banda_calzoni': .75, 'banda_brache': 1.1, 'banda_pelle': .85}.get(p.mat, 1.3); q /= np.linalg.norm(q, axis=-1, keepdims=True)
    im = lambda: [R.imm(f'{nome}_bc', np.dstack([at[0], at[1]]), lav, True), R.imm(f'{nome}_n', at[2] * .5 + .5, lav, False), R.imm(f'{nome}_orm', at[3], lav, False)]; I = im(); mats = {'v': R.materiale('v', *I, False), 'vm': R.materiale('vm', *I, True)}; RR = R.dati_maglia(pz, lato); nodi = [''] + sorted({getattr(p, 'nodo', '') for p in pz} - {''}); obs = {}
    for n in nodi: Rn = {k: [x for x in l if getattr(x[0], 'nodo', '') == n] for k, l in RR.items()}; Rn = {k: l for k, l in Rn.items() if l}; obs[n] = R.maglia(nome + n, Rn, mats)
    if opt['ao']:
        z = np.clip(disegni.ridim(disegni.sfoca(cuoci(obs, mats, lato // 2, opt['ao']), .8), lato, lato), 0, 1); at[3][..., 0] = np.minimum(at[3][..., 0], .22 + .78 * z)
        for p in pz:
            if p.gemello is None and p.mat.startswith(('capelli', 'chioma', 'barba', 'banda_pelo')): x, y, w, h = p.rett; o = at[3][y:y + h, x:x + w, 0]; o[:] = .55 + .45 * o
            if p.gemello is None and p.nome.startswith('calzone'): x, y, w, h = p.rett; o = at[3][y:y + h, x:x + w, 0]; o[:] = .62 + .38 * o      # sotto la falda era nero: a gamba alzata si vedeva una macchia
            if getattr(p, 'velo', None): s, ve = p.velo; o = at[3][s + (0,)]; o[:] = o + (1 - o) * ve
        Image.fromarray((np.clip(at[3], 0, 1) * 255 + .5).astype(np.uint8)).save(f'{lav}/{nome}_orm.png'); I[2].reload(); dice('occlusione')
    if opt['viste']:
        for x in pz: # nell'anteprima la stoffa ha già il colore della specie
            pass
        for gruppo in opt['mostra']: # quali accessori si vedono
            for n, o in obs.items(): o.hide_render = not (n == '' or n in gruppo)
        R.studio.allestisci(24); fs = []
        for k in opt['viste'].split(','): a, z, am, osso = R.VISTE[k]; H = c.ossa[osso][1] if osso else V(*c.centro(1.1), 0); f = f'{lav}/a_{nome}_{k}.png'; R.studio.scatta(f, (H[0], H[1], H[2] + z), am, az=a, w=560, h=780); fs.append(f)
        L = [Image.open(f) for f in fs]; F = Image.new('RGB', (560 * len(L), 780)); [F.paste(x, (560 * i, 0)) for i, x in enumerate(L)]; F.save(f'{lav}/A_{nome}.png'); dice('viste')
    if opt.get('prova'): return
    u = scheletro(c); anim, extra = M.mosse(u, nome, lav); dice('mosse'); tela = [(np.clip(x, 0, 1) * 255 + .5).astype(np.uint8) for x in (np.dstack([at[0], at[1]]), at[2] * .5 + .5, at[3])]
    for suf, liv, k, la in (('', 0, 1., 2048), ('_l1', 1, .34, 1024), ('_l2', 2, .11, 512)):
        geo = geometria(c, pz, RR, k, lav, U); tri = {}; [tri.__setitem__(n, tri.get(n, 0) + len(g[4])) for (n, _), g in geo.items()]; te = [np.asarray(Image.fromarray(x).resize((la, la), Image.LANCZOS)) if la < lato else x for x in tela]
        gz = f'{lav}/{nome}{suf}.glb'; U.scrivi(gz, nome, u, [(n, m, *g[:5]) for (n, m), g in geo.items()], te, anim if not liv else None, dict(livello=str(liv), triangoli=sum(v for q, v in tri.items() if not q.startswith('acc_')), banda=1, **extra)); print(f'  livello {liv}:', tri, {q: v for g in geo.values() for q, v in g[5].items() if v > 300} if not liv else ''); subprocess.run(['node', QUI + '/comprimi.mjs', gz, f'{U.USCITA}/{nome}{suf}.glb', '--leggero'], check=True, cwd=U.RADICE, stdout=subprocess.DEVNULL); dice(f'    {os.path.getsize(f"{U.USCITA}/{nome}{suf}.glb") / 1e6:.2f} MB')
if __name__ == '__main__':
    a = sys.argv[1:]; o = {x[2:]: (a[i + 1] if i + 1 < len(a) and not a[i + 1].startswith('--') else True) for i, x in enumerate(a) if x.startswith('--')}; pos = a[:next((i for i, x in enumerate(a) if x.startswith('--')), len(a))]; lav = os.path.abspath(pos[1]); os.makedirs(lav, exist_ok=True)
    for n in pos[2:]: crea(os.path.abspath(pos[0]), lav, n, dict(ao=int(o.get('ao', 12)), lato=int(o.get('lato', 2048)), viste=o.get('viste', ''), mostra=[o.get('mostra', '').split(',')] if o.get('mostra') else [()], prova=o.get('prova')))
