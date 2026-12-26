"""I nemici umani, dal corpo base approvato: stesso metodo dei paesani del Borgo (corpo CC0, stoffe simulate, volti dipinti fitti, mani chiuse), abiti e facce nostri.
Uso: python3 banda.py <cartella mpfb2> <cartella di lavoro> predone|bruto [--ao 8] [--viste f,d,viso] [--prova]
I pezzi della persona (abiti, testa, mani) vanno in <nome>_corpo e <nome>_pelle; quelli che solo qualcuno porta in nodi acc_…"""
import os, sys, time, math, subprocess
QUI = os.path.dirname(os.path.abspath(__file__)); PAE = os.path.abspath(QUI + '/../personaggi/paesani'); sys.path[:0] = [PAE]; sys.path.append(QUI)
import bpy
from scipy import ndimage
import numpy as np
from PIL import Image
import ricetta as R, sartoria as S, sartoria_mestieri as SM, capelli as K, trama as TR, vesti as VE, persone as PE, disegni
from geo import *
from posa import Solutore, asse
from corpo import due
from sartoria import *
from sartoria import G_, U_
import guardaroba as GU

# ---------------------------------------------------------------- il corpo sta dritto a riposo, solo le dita sono già chiuse sull'impugnatura
ASTA = dict(predone=.0165, predona=.0160, bruto=.0215, gobbo=.0215); DITO = dict(predone=.0085, predona=.0078, bruto=.0115, gobbo=.0115)      # presa sottile e presa grossa: raggio di ciò che si impugna e metà di un dito. Le dita si fermano quando toccano
def impugnatura(o, P, k, r):
    """Centro e asse del manico nel pugno: appoggiato al palmo, sotto le nocche."""
    H, M, I, G = (np.array(o[n + k][1]) for n in ('hand_', 'middle_01_', 'index_01_', 'pinky_01_')); dm = norm(M - H); lat = norm(I - G); lat = norm(lat - dm * (lat @ dm)); n = np.cross(dm, lat) * (1 if k == 'l' else -1); sp = np.linalg.norm(M - H) * .14; return M - dm * .006 + n * (r + sp), lat, n, dm
class Riposo(Solutore):
    def risolvi(s, p):
        """Ogni dito si piega finché le falangi toccano il manico; il pollice gira dall'altra parte e lo chiude."""
        o = s.o; D = {n: np.eye(3) for n in o}; P = {n: np.array(o[n][1], float) for n in o}; r = p.get('asta', .018); mezzo = p.get('dito', .009); IND = {}
        for k in 'rl':
            c, lat, nn, dm = impugnatura(o, P, k, r); fuori = lambda q: q - c - lat * ((q - c) @ lat)
            for dito in ('middle', 'index', 'ring', 'pinky', 'thumb'):      # il medio per primo: le altre dita si piegano come lui, se no una si torceva nel palmo
                N = [f'{dito}_0{i}_{k}' for i in (1, 2, 3)]; coda = np.array(o[N[2]][2]); H = [np.array(o[n][1]) for n in N] + [coda]; po = dito == 'thumb'; grosso = r + mezzo * (1.05 if po else 1.)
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
                    if po and r > .022: e = 1.2 * ((Q[3] - IND[k]) ** 2).sum() + 6 * sum(max(0, grosso - float(np.linalg.norm(fuori(q)))) ** 2 for q in ((Q[1] + Q[2]) / 2, Q[2], (Q[2] + Q[3]) / 2, Q[3])) + .8 * (float(np.linalg.norm(fuori(Q[2]))) - grosso) ** 2      # presa grossa: il pollice gira attorno al manico e la punta si chiude sopra quella dell'indice
                    elif po: e = .8 * ((Q[3] - IND[k]) ** 2).sum() + sum(max(0, grosso - float(np.linalg.norm(fuori(q)))) ** 2 * 6 for q in ((Q[1] + Q[2]) / 2, Q[2], (Q[2] + Q[3]) / 2, Q[3])) + .3 * (float(np.linalg.norm(fuori(Q[2]))) - grosso) ** 2      # il pollice si piega sopra l'indice
                    if dito == 'pinky': e += 4 * sum(max(0, grosso - float(np.linalg.norm(fuori(q)))) ** 2 for q in ((Q[0] + Q[1]) / 2, Q[1], (Q[1] + Q[2]) / 2, Q[2], (Q[2] + Q[3]) / 2, Q[3]))
                    return e + (2e-7 if po or dito == 'middle' else 1.2e-5) * ((np.asarray(a) - ini) ** 2).sum()
                ini = np.array([.5, .5, .5, 0., 0.] if po else [1.05, 1.3, .75] if dito == 'middle' else COME); lo = np.array([-.3, -.1, -.1, -1.2, -1.] if po else [.2, .3, .1]); su = np.array([1.3, 1.25, 1.4, 1.2, 1.] if po else [1.5, 1.75, 1.2])
                if dito not in ('middle', 'thumb'): lo, su = np.maximum(lo, COME - .38), np.minimum(su, COME + .38)      # poco diverse dal medio: il mignolo si torceva da solo
                if dito == 'pinky': lo, su = np.array([-.75, .1, .1]), np.array([1.2, 1.75, 1.3])      # la sua nocca è più bassa: per passare sopra il manico deve potersi alzare
                piu = po or dito == 'pinky'; a = ini.copy(); best = costo(a); rs = np.random.RandomState(3); passo = .35
                for giro in range(1500 if not piu else 9000):
                    if piu and giro % 1500 == 0: tutte = (tutte if giro else []) + [(best, a)]; a = lo + (su - lo) * rs.rand(len(ini)) if giro else ini.copy(); best = costo(a); passo = .35
                    b = np.clip(a + rs.normal(0, passo, len(a)), lo, su); e = costo(b)
                    if e < best: a, best = b, e
                    passo = max(.01, passo * .997)
                if piu: best, a = min(tutte + [(best, a)], key=lambda q: q[0])
                if po and k == 'r': DE = a
                if po and k == 'l': a = DE * np.array([1, 1, 1, 1, -1])      # la sinistra è lo specchio della destra
                Gg, Q = posa(a)
                for i, n in enumerate(N): D[n] = Gg[i]; P[n] = Q[i]
                if dito == 'middle': COME = a.copy()
                if dito == 'index': g_ = .45 if r < .022 else .80; m_ = Q[2] * (1 - g_) + Q[3] * g_; IND[k] = m_ + norm(fuori(m_)) * mezzo * 1.9 - lat * mezzo * .3
                if k == 'r': print('  dito', dito, k, np.round(np.degrees(a)), 'dal manico', [round(1000 * (float(np.linalg.norm(fuori(q))) - r), 1) for q in Q[1:]], *(['dalla meta', round(1000 * float(np.linalg.norm(Q[3] - IND[k])), 1)] if po else []), flush=True)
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
mat('banda_sciarpa', lambda r: TR.panno(r, '#706a62', .6, '#4a4540', sbiadito=.24), 1.5)      # la tinge la specie: rosso scuro i Cremisi, viola scuro Nerina
mat('banda_fusciacca', lambda r: TR.fascia_(r, '#5b2a1e', '#3a1912') if r.p.nome == 'fascia' else TR.panno(r, '#5b2a1e', .5, '#3a1912'), 1.)
mat('banda_stivale', lambda r: (lambda d: {**d, 'c': d['c'] * TR.V_a(1.35, 1.0, .72), 'r': np.clip(d['r'] + .12, 0, 1)})(TR.d_stivale(r)), .7)
mat('banda_pelle', lambda r: (lambda d, e: TR.cucitura(TR.spigolo(d, r, e, .004, k=.5), r, e, .010, .008))(spenta(TR.pelle_conciata(r, '#4a3627'), .60, .86), np.minimum(TR.fondo(r), TR.lati(r))), .9)
def spenta(d, k, l=1.): g = d['c'].mean(-1, keepdims=True); d['c'] = (g + (d['c'] - g) * k) * l; return d
def pari_(d, r):
    """Una tinta sola su tutto il petto: ombre dei muscoli, sudore e fuliggine davano chiazze violacee che da lontano parevano lividi."""
    c = d['c']; l = c.mean(-1, keepdims=True); t = np.median((c / np.maximum(l, 1e-3)).reshape(-1, 3), 0); la = TR.sfoca(l[..., 0], .016 * r.ppm)[..., None]; k = np.clip(np.percentile(la, 60) / np.maximum(la, 1e-3), .6, 2.) ** .80; d['c'] = l * k * (t * .80 + c / np.maximum(l, 1e-3) * .20); return d
mat('banda_torso', lambda r: (lambda d: {**d, 'r': np.full(d['r'].shape, .80)})(pari_(spenta(TR.d_pelle_fabbro(r), .92, .86), r)), 1.15)
mat('banda_mano', lambda r: (lambda d: {**d, 'r': np.clip(d['r'] + .08, .66, 1)})(spenta(TR.d_mano(r), 1.02, .86)), 1.35)
def pelo_(r):
    d = TR.d_capelli(r); k = d['c'].mean(-1, keepdims=True); v = np.clip(r.V / r.H, 0, 1)[..., None]; k = k / max(np.percentile(k, 90), 1e-3); d['c'] = np.clip(k, 0, 1.4) * TR.V_a(.43, .32, .225) * (.48 + .77 * v); d['r'] = np.full(d['r'].shape, .92); a = TR.sfoca(d['a'].astype(float), max(1., r.w / 6 * .014)) > .50; q, n_ = ndimage.label(a); g = np.bincount(q.ravel()); g[0] = 0; d['a'] = (a & (g[q] > .02 * a.sum())).astype(float); return d      # via i peli sottilissimi: da lontano erano puntini neri
mat('banda_pelo', pelo_, 5.5); mat('banda_cuoio_pelo', lambda r: (lambda d: {**d, 'c': d['c'] * TR.V_a(.66, .57, .48)})(TR.cuoio(r, '#3a2a1e', .3, .9)), .5)
TINTI |= {'banda_sciarpa'}; GU.materiali(mat, TINTI, spenta)
def tinta_unica(f, chiave):
    """Viso, collo, petto e mani escono da pitture diverse: qui il mezzo tono di ognuna torna alla stessa tinta, e alla giunta del collo coincidono."""
    def g(r):
        d = f(r); c = r.ctx; T_ = r.pieno(c.sch['pelle'])[0, 0] * np.array(c.sch.get('tinta', (.95, .92, .90))) * (np.array(c.sch.get('viso_', (1, 1, 1))) if chiave in ('volto', 'collo') else np.array(c.sch.get('mani_', (1, 1, 1)))); q = liscio(.004, .045, TR.sfoca(r.A['cuci'][..., 0], 1.)) if 'cuci' in r.A else np.ones(d['c'].shape[:2]); fa = getattr(c, 'fatt_', {})
        if chiave != 'volto' or (r.p.nome == 'volto' and r.p.mat == 'volto'): C = d['c'][q > .95]; l = C.mean(-1); a, b = np.percentile(l, (50, 85) if chiave == 'volto' else (35, 75)); m = C[(l >= a) & (l <= b)].mean(0); fa[chiave] = T_ / np.maximum(m, 1e-3); c.fatt_ = fa; print('  tinta', c.nome, r.p.nome, m.round(3), '->', T_.round(3), flush=True)
        S_ = r.pieno(c.sch['pelle'])[0, 0] * .97 * (np.array([.86, .79, .74]) if chiave == 'torso' or (chiave == 'volto' and c.sch.get('sporco')) else 1.); S_ = (S_.mean() + (S_ - S_.mean()) * .92) * .86 if chiave == 'torso' else S_; d['c'] = d['c'] * (fa.get(chiave, 1.) * q[..., None] + T_ / S_ * (1 - q[..., None])); d['r'] = np.clip(d['r'], .66, 1); return d
    return g
TR.d_volto = tinta_unica(TR.d_volto, 'volto'); TR.d_mano = tinta_unica(TR.d_mano, 'mano'); TR.d_pelle = tinta_unica(TR.d_pelle, 'collo'); TR.d_banda_torso = tinta_unica(TR.d_banda_torso, 'torso'); TR.d_banda_mano = TR.d_mano
def occhio_(r, f=TR.d_occhio):
    """Riflesso piccolo, iride più chiara e bianco più scuro: con il riflesso pieno lo sguardo era sbarrato, senza era spento."""
    d = f(r); lu = np.minimum(np.hypot(r.U - .0105, r.V - .0108) / .0013, np.hypot(r.U - .0140, r.V - .0142) / .0008); k = np.clip(1.9 - lu, 0, 1)[..., None]; d['c'] = d['c'] * (1 - k) + (d['c'] * .28 + .05) * k; q = np.hypot(r.U - .012, r.V - .012) / .0110; iri = liscio(.44, .38, q) * liscio(.17, .23, q); d['c'] = d['c'] * (.84 + .40 * iri)[..., None] + TR.V_a(.022, .014, .008) * iri[..., None]; lu = np.clip(1.4 - np.hypot(r.U - .0108, r.V - .0136) / .00062, 0, 1)[..., None]; d['c'] = d['c'] * (1 - lu) + .92 * lu; d['r'] = np.full(d['r'].shape, .30); return d
TR.d_occhio = occhio_
def tirati_(r, grigi=0., f=TR.d_capelli_tirati):
    """L'attaccatura si dirada a ciocche: il bordo era una riga."""
    d = f(r, grigi); T = r.p.capo; L = T.riposo(r.P); e = TR.fili_testa(L, T, r.ctx.raccolta, r.p.extra['lin'], r.ppm)[3]; q = TR.verso_nodo(L, T, r.ctx.raccolta)[0]; d['a'] = (e > .0150 + .005 * (TR.fili1d(q, 46, 8) - .5) + .013 * (TR.fili1d(q, 9, 9) - .5)).astype(float); return d
TR.d_capelli_tirati = tirati_
R.VOLTI |= {'banda_pelo', 'banda_torso', 'banda_mano'}

# ---------------------------------------------------------------- schede. Corpo base: niente cicatrici, rughe forti o macchie. I segni personali si mettono sulla singola variante
def scheda(n, base, viso, corpo=None, togli=(), **k): PE.nuova(n, base, viso, corpo, {}, togli, **k)
MANI = {**due('hands/*-hand-scale-incr', .10)}
scheda('predone', 'passante_a', {'head/head-rectangular': .26, 'head/head-diamond': .14, 'head/head-scale-horiz-decr': .20, 'head/head-fat-decr': .50, 'forehead/forehead-temple-decr': .20, 'chin/chin-bones-incr': .50, 'chin/chin-prominent-incr': .28, 'chin/chin-width-incr': .14, **due('cheek/*-cheek-bones-incr', .62), **due('cheek/*-cheek-volume-decr', .55), 'nose/nose-hump-incr': .34, 'nose/nose-scale-vert-incr': .14, 'nose/nose-scale-depth-incr': .22, 'nose/nose-width2-incr': .16, 'eyebrows/eyebrows-trans-down': .42, 'eyebrows/eyebrows-trans-forward': .42, 'eyebrows/eyebrows-angle-down': .42, 'mouth/mouth-scale-horiz-incr': .12, **due('eyes/*-eye-height2-incr', .18), **due('eyes/*-eye-corner2-up', .45), **due('eyes/*-eye-height1-incr', .08), 'neck/neck-scale-horiz-incr': .30},
    corpo={**MANI, **due('arms/*-lowerarm-muscle-incr', .7), 'torso/torso-vshape-incr': .30}, altezza=1.78, muscoli=.66, peso=.42, vecchio=.20, testa=.97, origine=dict(asian=.6, caucasian=.4), pelle='#a87b5c', viso_=(.86, .80, .76), mani_=(.93, .87, .83), sporco=.30, volto=dict(eta=.30, grana=.9, guance=.18, rasata=.62, scavo=1., labbra='#8a5648', labbra_k=.36, cicatrice=None, ciglia=dict(alto=.0088, arco=.0016, sale=.0104, largo=.0040, k=.92)), scolpito=dict(angoli=.0004, zigomo=.0016, mento=.0014))
scheda('bruto', 'fabbro', {'head/head-square': .46, 'head/head-fat-incr': .05, 'head/head-scale-vert-decr': .06, 'forehead/forehead-scale-vert-decr': .16, 'forehead/forehead-trans-backward': .20, 'chin/chin-width-incr': .48, 'chin/chin-bones-incr': .62, 'chin/chin-prominent-incr': .34, **due('cheek/*-cheek-bones-incr', .46), 'nose/nose-width1-incr': .40, 'nose/nose-width2-incr': .55, 'nose/nose-width3-incr': .45, 'nose/nose-hump-incr': .34, 'nose/nose-flaring-incr': .30, 'nose/nose-point-down': .10, 'eyebrows/eyebrows-trans-forward': .66, 'eyebrows/eyebrows-trans-down': .60, 'eyebrows/eyebrows-angle-down': .46, 'mouth/mouth-scale-horiz-incr': .24, 'mouth/mouth-angles-down': .12, **due('eyes/*-eye-height2-incr', .06), **due('eyes/*-eye-corner2-up', .35), 'neck/neck-scale-horiz-incr': .95, 'neck/neck-scale-depth-incr': .75},
    corpo={**due('hands/*-hand-scale-incr', .45), 'stomach/stomach-pregnant-incr': .18, 'torso/torso-scale-horiz-incr': .20, 'torso/torso-scale-depth-incr': .22, 'torso/measure-shoulder-dist-incr': .55, 'torso/torso-muscle-dorsi-incr': .8}, altezza=1.96, muscoli=1., peso=.66, vecchio=.24, testa=.95, origine=dict(caucasian=.55, asian=.45), pelle='#87604a', tinta=(.88, .83, .79), sporco=.6, volto=dict(eta=.32, guance=.10, rasata=.35, scavo=1., labbra='#7a4a3e', labbra_k=.36, cicatrice=None, ciglia=dict(alto=.0080, arco=.0014, sale=.0102, largo=.0050, k=.92)), scolpito=dict(angoli=.0002))
# Nerina: sottile e scattante, collo lungo, zigomi alti, occhi da gatta
scheda('predona', 'passante_b', {'head/head-oval': .42, 'head/head-invertedtriangular': .30, 'head/head-scale-horiz-decr': .16, 'head/head-fat-decr': .30, 'chin/chin-width-decr': .26, 'chin/chin-prominent-incr': .16, 'chin/chin-bones-incr': .10, **due('cheek/*-cheek-bones-incr', .52), **due('cheek/*-cheek-volume-decr', .16), 'nose/nose-scale-horiz-decr': .16, 'nose/nose-scale-vert-incr': .06, 'nose/nose-point-up': .10, 'nose/nose-width3-decr': .16, **due('eyes/*-eye-height2-incr', .22), **due('eyes/*-eye-height1-incr', .06), **due('eyes/*-eye-scale-incr', .18), **due('eyes/*-eye-corner2-up', .62), 'mouth/mouth-lowerlip-volume-incr': .26, 'mouth/mouth-upperlip-volume-incr': .16, 'eyebrows/eyebrows-angle-down': .30, 'eyebrows/eyebrows-trans-forward': .10, 'neck/neck-scale-vert-incr': .15},
    corpo={'torso/measure-shoulder-dist-decr': .90, 'torso/torso-scale-horiz-decr': .22, 'torso/torso-scale-depth-decr': .20, 'torso/measure-waist-circ-decr': .85, 'torso/torso-muscle-dorsi-decr': .60, 'torso/measure-hips-circ-incr': .55, 'hip/hip-scale-horiz-incr': .50, **due('legs/*-upperleg-scale-horiz-decr', .28), **due('legs/*-lowerleg-scale-horiz-decr', .34), **due('legs/*-lowerleg-scale-depth-decr', .25), **due('arms/*-upperarm-muscle-decr', .5), **due('arms/*-upperarm-scale-horiz-decr', .3), **due('arms/*-lowerarm-scale-horiz-decr', .25), 'neck/neck-scale-horiz-decr': .30}, togli=('torso/', 'stomach/', 'hip/', 'legs/', 'arms/'), altezza=1.70, muscoli=.44, peso=.34, vecchio=.05, testa=.96, origine=dict(asian=.6, caucasian=.4), pelle='#b98a6a', volto=dict(eta=.10, guance=.30, rasata=0, labbra='#9a5247', labbra_k=.60, cicatrice=None, ciglia=dict(alto=.0150, arco=.0040, sale=.0060, largo=.0030, lungo=1.4, k=.9, col='#2a1c14')), scolpito=dict(zigomo=.0014))
# Gobbo Martello: corpo suo, perché la schiena curva deve restare curva in ogni mossa
scheda('gobbo', 'fabbro', {'head/head-square': .20, 'head/head-rectangular': .26, 'head/head-age-incr': .40, 'forehead/forehead-scale-vert-decr': .20, 'forehead/forehead-trans-backward': .30, 'chin/chin-width-incr': .30, 'chin/chin-bones-incr': .50, 'chin/chin-prominent-incr': .74, **due('cheek/*-cheek-bones-incr', .66), **due('cheek/*-cheek-volume-decr', .46), 'nose/nose-width1-incr': .20, 'nose/nose-width3-incr': .52, 'nose/nose-scale-depth-incr': .50, 'nose/nose-scale-vert-incr': .16, 'nose/nose-hump-incr': .60, 'nose/nose-point-down': .34, 'eyebrows/eyebrows-trans-forward': .90, 'eyebrows/eyebrows-trans-down': .60, 'eyebrows/eyebrows-angle-down': .30, 'mouth/mouth-scale-horiz-incr': .30, 'mouth/mouth-angles-down': .20, **due('eyes/*-eye-height2-incr', .10), 'neck/neck-scale-horiz-incr': .95, 'neck/neck-scale-depth-incr': .75},
    corpo={**due('hands/*-hand-scale-incr', .50), 'stomach/stomach-pregnant-incr': .10, 'torso/torso-scale-horiz-incr': .16, 'torso/torso-scale-depth-incr': .26, 'torso/measure-shoulder-dist-incr': .55, 'torso/torso-muscle-dorsi-incr': .8}, altezza=1.90, muscoli=1., peso=.60, vecchio=.34, testa=.98, origine=dict(caucasian=.7, asian=.3), pelle='#8a6650', tinta=(.88, .83, .79), sporco=.6, volto=dict(eta=.50, guance=.10, rasata=.45, scavo=1., labbra='#7a4a3e', labbra_k=.30, cicatrice=None, ciglia=dict(alto=.0080, arco=.0014, sale=.0102, largo=.0054, k=.92)), scolpito=dict(angoli=.0002))
for n_, r_ in ASTA.items(): PE.SCHEDE[n_]['posa'] = dict(asta=r_, dito=DITO[n_])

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
        g = np.array([[o + V(s_ * (.004 + u * .042) + x * .015 * (.5 + u), .010 + .012 * math.sin(u * 2.6), .012 - u * .050 + .004 * s_ * u + .004 * math.sin(x * 2 + u * 5)) for x in (-1, -.33, .33, 1)] for u in np.linspace(0, 1, 7)]); p = griglia(f'capo_maschera{s_}', g, mat_, doppia=True, angolo=180); orienta(p, np.repeat(V(0, 1, 0)[None], len(p.v), 0)); p.nodo = nodo; pz.append(mescola(p, {'head': .8, 'neck_01': .2}))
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
def pelliccia(c, pz, t, nodo='acc_pelliccia', fitta=1.):
    """Pelle di bestia sulle spalle: cuoio sotto, file di ciuffi veri che cadono e si coprono, più lunghi all'orlo."""
    N = c.ossa['neck_01'][1]; nu, nv = 41, 9; th = np.linspace(.62, 2 * math.pi - .62, nu); G = np.zeros((nv, nu, 3)); sp = abs(c.ossa['upperarm_l'][1][0])
    for i, a in enumerate(th):
        la, die = abs(math.sin(a)), math.cos(a) < 0
        for j, w in enumerate(np.linspace(0, .50 + .50 * float(liscio(0, .55, min(a - .62, 2 * math.pi - .62 - a))), nv)): R_ = .085 + (sp + .035 * la - .085 + (.0 if die else -.03)) * math.sin(min(w * 1.25, 1) * math.pi / 2); z = N[2] + .050 - (.20 + .10 * die * (1 - la)) * w ** 1.4; G[j, i] = V(N[0] + math.sin(a) * R_, N[1] + .010 - math.cos(a) * R_ * (.62 if not die else .74), z)
    C, n = vicino(t, G.reshape(-1, 3)); G = (C + n * (.010 if fitta == 1 else .021)).reshape(nv, nu, 3)
    for _ in range(3): G[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4
    G2 = G[:-1, 1:-1].copy(); k_ = np.random.RandomState(5).uniform(.15, 1.9, len(G2[0])); k_[::2] *= .25; G2[-1] = G2[-1] + (G2[-3] - G2[-1]) * (1 - np.clip(k_, 0, 1))[:, None] * .9; G2[-2] = (G2[-1] + G2[-3]) / 2; q_ = np.random.RandomState(8).uniform(0, .5, (2, len(G2))); q_[:, 1::2] += .45; G2[:, 0] += (G2[:, 2] - G2[:, 0]) * q_[0][:, None]; G2[:, -1] += (G2[:, -3] - G2[:, -1]) * q_[1][:, None]; G2[:, 1], G2[:, -2] = (G2[:, 0] + G2[:, 2]) / 2, (G2[:, -1] + G2[:, -3]) / 2      # l'orlo del cuoio è sfrangiato: dritto si vedeva fra i ciuffi
    p = griglia('pelliccia', G2, 'banda_cuoio_pelo', doppia=True, angolo=180); orienta(p, p.v - (N - V(0, 0, .25))); p.nodo = nodo; pz.append(pesi_corpo(c, p, ('spine', 'neck', 'clavicle', 'upperarm'), 4)); tp = bvh_pezzi(p, Pezzo('c', c.v, c.f, c.v[:, :2], '')); F = Finta(tp, N - V(0, 0, .16)); Cc = K.Ciocche(F, 8); rs = Cc.rs
    for j in range(nv - 1, -1, -1):
        w = j / (nv - 1); q_ = int((40 + 34 * w) * fitta)
        for i in range(q_):
            u = (i + rs.uniform(.1, .9)) / q_ * (nu - 1); x_ = np.interp(u, np.arange(nu), th); s_ = abs(math.sin(x_))
            if j > 5 and s_ > (.74 if math.cos(x_) > 0 else .92): continue      # niente ciuffi davanti all'ascella: a braccio mosso restavano da soli sul petto
            a, b = int(u), min(int(u) + 1, nu - 1); P_ = G[j, a] * (1 - u % 1) + G[j, b] * (u % 1); _, n_ = vicino(tp, P_[None]); fu = norm(G[min(j + 1, nv - 1), a] - G[max(j - 1, 0), a] + 1e-6); Cc.metti(P_, n_[0], fu + n_[0] * .55 + V(*rs.normal(0, .20, 3)), (.070 + .050 * w) * rs.uniform(.7, 1.35) * (.45 + .55 * liscio(0, 7, min(u, nu - 1 - u))), .021 / fitta ** .25 * rs.uniform(.7, 1.3), -n_[0] * .5, rs.randint(6), .55, 1.1, 4, su=.002 + .003 * rs.rand(), punta=.15, nastro=True)
    q = Cc.chiudi(pz, 'ciuffi', 'banda_pelo', dens=1.); q.nodo = nodo; pesi_corpo(c, q, ('spine', 'neck', 'clavicle', 'upperarm'))
    P = []      # il cordone gira tutto attorno al collo: prima finiva nel pelo, tagliato
    for a in np.linspace(0, 2 * math.pi, 30, endpoint=False): d = V(math.sin(a), -math.cos(a), 0); z = N[2] + .050 - .095 * ((1 + math.cos(a)) / 2) ** 1.4; P.append(V(0, N[1], z) + d * (min(raggio(c.t if fitta == 1 else t, (0, N[1], z), d, ultimo=fitta != 1, maxd=.2) or .08, .125 if fitta == 1 else .15) + .007))
    P = np.array(P)
    for _ in range(2): P = (np.roll(P, 1, 0) + 2 * P + np.roll(P, -1, 0)) / 4
    L = tubo('laccio_pelliccia', P, .006, 'corda', ns=6, chiuso=True, dens=1.); L.nodo = nodo; pz.append(pesi_corpo(c, L, ('spine', 'neck', 'clavicle')))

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
    """La casacca sotto il colletto, dietro: lì la stoffa ha un buco. Un velo solo la continua fin dentro il colletto: al centro sta appena sopra la stoffa, ai bordi ci entra dentro, così il contorno è tondo."""
    N = c.ossa['neck_01'][1]; tb, tc = bvh_pezzi(*[q for q in pz if q.nome == 'busto']), bvh_pezzi(*[q for q in pz if q.nome.startswith(('colletto', 'bavero'))]); A = np.radians(np.linspace(-58, 58, 17)); Z = np.linspace(N[2] - .105, N[2] + .035, 15); ovale = lambda a, z: np.hypot(np.degrees(a) / 50, np.clip((Z[8] - z) / (Z[8] - Z[0]), 0, 2) / .92); G = np.zeros((15, 17, 3))
    for i, a in enumerate(A):
        d = V(math.sin(a), math.cos(a), 0); R_ = np.full(15, np.nan)
        for j, z in enumerate(Z):
            o = V(0, N[1] - .01, z); r = raggio(tb, o, d, ultimo=True, maxd=.25); q = raggio(tc, o, d, maxd=.25)
            if r and (j < 3 or r < np.nanmax(R_) + .004): R_[j] = r - .002      # la schiena sale sempre verso il collo: un punto più in fuori è la spalla
            if q and j > 6: R_[j] = min(q - .005, R_[j] if R_[j] == R_[j] else 9)
        ok = np.isfinite(R_); R_ = np.interp(Z, Z[ok], R_[ok]); R_ = np.minimum.accumulate(R_) if ok.any() else R_; e_ = ovale(a, Z); R_ = R_ + .001 - .004 * liscio(.80, 1.04, e_) * liscio(Z[11], Z[8], Z); G[:, i] = [V(0, N[1] - .01, z) + d * r for z, r in zip(Z, R_)]
        print('  nuca', round(math.degrees(a)), ok.sum(), end='')
    for q in pz:      # la casacca sotto il velo rientra: il contorno non dipende più dal buco
        if q.nome != 'busto': continue
        o = V(0, N[1] - .01, 0); d = (q.v - o) * V(1, 1, 0); e_ = ovale(np.arctan2(d[:, 0], d[:, 1]), q.v[:, 2]); k = liscio(1., .80, e_) * (d[:, 1] > 0) * (q.v[:, 2] < Z[-1] + .02); q.v = q.v - norm(d + 1e-9) * (.0050 * k)[:, None]
    p = griglia('nuca', G, 'banda_veste', angolo=180); orienta(p, p.v - (N - V(0, 0, .05))); pz.append(pesi_corpo(c, p)); print()
def calzoni(c, pz, u, zv, giu, gonf, mat_):
    """Calzoni con le pieghe vere: a ventaglio dal cavallo, schiacciate dietro il ginocchio, a sbuffo sopra le fasce."""
    SM.calzoni_(c, pz, u, zv, giu, gonf, mat_); out = []
    for k, s in (('l', 1), ('r', -1)):
        i = [j for j, p in enumerate(pz) if p.nome == 'calzone_' + k][0]; t = pz[i].telo; G = t.G.copy(); C = G[:, :-1].mean(1, keepdims=True); N = norm((G - C) * V(1, 1, 0)); Z = G[..., 2]; la = N[..., 0] * s; fr = -N[..., 1]; an = np.arctan2(N[..., 0], fr); zk = c.ossa['calf_' + k][1][2]; zc = c.ossa['thigh_' + k][1][2] - .085; D = np.zeros(Z.shape); cresta = lambda q, w: np.exp(-(q / w) ** 2) - .55 * np.exp(-((q + 1.6 * w) / (1.2 * w)) ** 2)
        for j, (dz, m, a) in enumerate(((.075, .050, .006), (.038, -.040, .009), (.000, .034, .010), (-.036, -.036, .010), (-.070, .030, .009))): D += 1.4 * a * cresta(Z - zk - dz - m * la - .012 * np.sin(2 * an + j * 1.7), .015) * (.45 + .55 * liscio(.5, -.6, fr) if dz > -.05 else .9)
        for j, (m, a) in enumerate(((.17, .007), (.085, .009), (.005, .010), (-.075, .009), (-.15, .007))): D += 1.4 * a * cresta(Z - zc - m * (la + 1) * .5 - .008 * np.sin(3 * an + j), .017) * liscio(.75, -.5, la)
        G = G + N * D[..., None]; G[..., 0] = np.maximum(G[..., 0] * s, 0) * s; G[:, -1] = G[:, 0]; t.G = G; p = t.pezzo('calzone_' + k, mat_, 2, 2, inverti=True, angolo=180); p.telo = t; pz[i] = pesi_corpo(c, p, ('pelvis', 'thigh', 'calf'), 3); out.append((G.reshape(-1, 3), t.facce(), .004))
    return out
def stringi_polso(c, k, p):
    """Verso la mano il bracciale si chiude sulla misura vera del polso: era largo come un tubo."""
    E, W = c.ossa['lowerarm_' + k][1], c.ossa['hand_' + k][1]; d = norm(W - E); n = p.v - E; x = n @ d; o = E + x[:, None] * d; r = np.linalg.norm(p.v - o, axis=1); f = liscio(.35, 1, (x - x.min()) / np.ptp(x)); X = norm(np.cross(d, V(0, .3, 1))); Y = np.cross(d, X); pe = np.array([raggio(c.t, q, norm(v - q), maxd=.12) or .03 for q, v in zip(o, p.v)]); p.v = o + (p.v - o) * (np.minimum(r, r * (1 - f) + (pe + .0012 - .006 * (r < pe)) * f) / np.maximum(r, 1e-6))[:, None]
def tondi(th, a0, a1, lu): e = np.minimum(th - a0, a1 - th); return lu - .055 * np.exp(-(e / .10) ** 2) + .007 * np.sin(th * 9) + .004 * np.sin(th * 23 + 1)      # orlo con gli angoli tondi e un filo storto

# ---------------------------------------------------------------- abiti e teste
def punta_petto(c, k):
    """Il punto vero dove la maglia del corpo si infittisce ad anelli: è lì che nascevano le pieghe a stella."""
    q = R.capezzolo(c, k); i = np.where((np.abs(c.v - q) < V(.07, .08, .11)).all(1))[0]; d = np.sort(np.linalg.norm(c.v[i][:, None] - c.v[i][None], axis=2), 1)[:, 1:9].mean(1); m = c.v[i[np.argsort(d)[:12]]]; o = np.median(m, 0); print('  petto', k, q.round(3), o.round(3)); return o
def stira_petto(c, p):
    """Toglie le due pieghe a stella che la stoffa simulata lasciava sul petto."""
    v, f, uv = p.fitta; a, b = salda(v); g = [tuple(b[i] for i in x) for x in f]; g = [x for x in g if len(set(x)) == len(x)]; w = v[a]; k = np.zeros(len(w))
    for q in 'lr': q = c.punte[q]; d = w - q; k = np.maximum(k, liscio(.12, .07, np.abs(d[:, 0])) * liscio(.09, .04, d[:, 1]) * liscio(-.21, -.15, d[:, 2]) * liscio(.11, .06, d[:, 2]))
    T = np.asarray(uv, float)[a]; i = np.where(k > .001)[0]; Y = w.copy(); sc = []      # posizione morbida sul cartamodello: la stoffa lì era proprio ripiegata su se stessa
    for j in i:
        m = np.where(np.linalg.norm(w - w[j], axis=1) < .11)[0]; d = T[m] - T[j]; z = np.linalg.norm(d, axis=1) < .10; m, d = m[z], d[z]; _, u_ = np.unique(np.floor(d / .006).astype(int), axis=0, return_index=True); m, d = m[u_], d[u_]; e = np.exp(-(d ** 2).sum(1) / (2 * .024 ** 2)); A = np.stack([np.ones(len(m)), d[:, 0], d[:, 1], d[:, 0] ** 2, d[:, 1] ** 2, d[:, 0] * d[:, 1]], 1); Y[j] = np.linalg.solve(A.T @ (A * e[:, None]) + np.eye(6) * 1e-9, A.T @ (e[:, None] * w[m]))[0]; sc.append(len(m))
    print('  petto stirato', len(i), 'punti, vicini', int(np.median(sc)), 'spostati al massimo', round(1000 * float(np.linalg.norm(Y - w, axis=1).max()), 1), 'mm'); w = w + (Y - w) * k[:, None]; v = np.where((k > .001)[b][:, None], w[b], v); p.fitta = (v, f, uv); p.v = v[:len(p.v)].copy()
def predone(c, pz):
    """Casacca corta e lisa con le maniche rimboccate, fusciacca e cinghia, calzoni scuri stretti da fasce di tela, stivali bassi."""
    c.punte = {k: punta_petto(c, k) for k in 'lr'}
    for k in 'lr': q = c.punte[k]; w = np.exp(-(((c.v - q) ** 2).sum(1)) / .040 ** 2); c.v = c.v + (liscia(c.v, c.f, 60, .5) - c.v) * np.clip(w * 1.5, 0, 1)[:, None]      # sotto la stoffa i capezzoli facevano due pieghe a stella
    z = quote(c); zv = z['vita']; zi = zv + .20; la = .088; u = stivali(c, pz, 'banda_stivale', alto_z=.24); donna = c.nome == 'predona'; uc = calzoni(c, pz, u, zv, .22, .012 if donna else .034, 'banda_calzoni'); sottoveste(c, pz, zi, la, .046, 'banda_lino')
    b = busto_stoffa(c, 'busto', 'banda_veste', zv - .03, zi, la, off=.011 if donna else .017, agio=.0 if donna else .02, maniche=.80, piega=.8, lisci=14, colma=60); stira_petto(c, b); pz.append(pesi_corpo(c, b)); bt = tronco(c, b)
    g = gonna(c, 'gonna', 'banda_veste', zv - .01, zv - .30, .105 if c.nome == 'predona' else .085, ultimo=bvh_pezzi(bt), apre=(.16, 2 * np.pi - .16), base=-.002, onde=((7, .5, .5), (12, .5, 1)), urti=uc, nu=121, nv=49, ku=2, kv=4, giu=lambda th: tondi(th, .16, 2 * np.pi - .16, .29)); pz.append(pesi_gonna(c, g, zv, zv - .30)); SM.rimbocchi(c, pz, b, .80, 'banda_veste', 'banda_bavero'); baveri(c, pz, base_collo(c, .024), zi, la, 'banda_bavero', .042, zv); bavero_sotto(pz)
    s = cinta(c, bvh_pezzi(bt, g, *[p for p in pz if p.nome.startswith('bavero')]), 'fascia', 'banda_fusciacca', zv + .018, .078, nu=6, grinze=.003); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); SM.cinta_cuoio(c, pz, bvh_pezzi(bt, g, s), zv - .006, .046); cappio(c, pz, bvh_pezzi(bt, g, s), -.42, zv - .03, 'capo_a', 'banda_fusciacca', .055, .24, osso='gonna_r'); cappio(c, pz, bvh_pezzi(bt, g, s), -.24, zv - .03, 'capo_b', 'banda_fusciacca', .045, .17, osso='gonna_r'); borsa(c, pz, bvh_pezzi(g, s), 2.05 if donna else 1.0, zv - .015)      # sul fianco davanti: più indietro bucava il mantello di Ramiro in corsa
    for k in 'lr': pz.append(gambale_tela(c, k, bvh_pezzi(*[p for p in pz if p.nome in ('stivale_gambale_' + k, 'calzone_' + k)]), .080)); pz.append(bracciale(c, k, 'bracciale_' + k, 'bracciale_fabbro', 1.34, 1.84, c.t, off=.005, bordo=.002)); stringi_polso(c, k, pz[-1])
    sotto_suola(c, pz); chiudi_scarpe(c, pz); fondo_fasce(c, pz); toppa_nuca(c, pz); dom = dominante(c); pelle_scoperta(c, pz, [('collo', 'pelle', maschera_collo(c, zi), .9)] + [('mano_' + k, 'mano', maschera_mano(c, k, .42) | ((dom == 'upperarm_' + k) & (braccio_t(c, centri(c), k)[0] > .42)), 1.3) for k in 'lr'])      # la pelle entra bene nella manica: a braccio piegato si vedeva il vuoto
def bavero_sotto(pz):
    """Il capo del bavero di sotto spuntava oltre quello di sopra, con il bordo chiaro: ora finisce coperto."""
    s, d = ([p for p in pz if p.nome == 'bavero_' + k][0] for k in 'lr'); b = s.v[:, 2] < s.v[:, 2].max(); z = np.linspace(s.v[:, 2].min(), s.v[:, 2].max(), 60); X = np.array([s.v[np.abs(s.v[:, 2] - q) < .012, 0].max(initial=-9) for q in z]); fr = d.v[:, 1] < 0; m = np.interp(d.v[:, 2], z, X) - .010; i = fr & (d.v[:, 0] > m) & (d.v[:, 2] < d.v[:, 2].min() + .09); print('  bavero di sotto accorciato', int(i.sum()), round(1000 * float((d.v[:, 0] - m)[i].max(initial=0))), 'mm'); d.v[i, 0] = m[i]
def testa_predone(c, pz):
    T = c.capo = K.Testa(c); Q = (0, .80, .75); l = K.linea(T, stempia=.014); c.linea_capelli = l; K.cuffia(T, pz, l, Q); K.crocchia(T, pz, (0, .80, .62), .022, .034, asse=(0, .9, .1)); C = K.Ciocche(T, 21); K.ciuffi(T, C, l, Q, 14, .034, .0040, fuori=.10); C.chiudi(pz); benda_fronte(c, pz, T); sciarpa_viso(c, pz, T); return T
def gobba(c):
    """La schiena storta è nel corpo: un dosso sopra la scapola destra, e la pelle che ci sale sopra morbida."""
    N = c.ossa['neck_01'][1]; o = V(-.055, N[1] + .115, N[2] - .100); d = np.linalg.norm((c.v - o) / V(.185, .17, .175), axis=1); k = liscio(1., .12, d) * (c.v[:, 1] > N[1] - .035 - .05 * (c.v[:, 2] > N[2] - .02)); b = sum(c.w[n] for n in c.w if n.startswith(('spine', 'clavicle', 'neck'))); c.v = c.v + norm(V(-.12, .80, .50)) * (.170 * k * np.clip(b * 1.3, 0, 1))[:, None]; c.albero()
def gobbo(c, pz): gobba(c); bruto(c, pz, False)
def bruto(c, pz, pelo=True):
    """Petto nudo e segnato, cinghie incrociate, cinturone doppio, falde di cuoio grezzo sui calzoni scuri."""
    z = quote(c); zv = z['vita'] - .02; u = stivali(c, pz, 'banda_stivale', alto_z=.36); uc = calzoni(c, pz, u, zv + .02, .34, .040, 'banda_brache'); corpo_ = Pezzo('c', c.v, [q for q, n in zip(c.f, dominante(c)) if n.startswith(('spine', 'neck', 'clavicle', 'pelvis'))], c.v[:, :2], ''); t = bvh_pezzi(corpo_, *[p for p in pz if p.nome.startswith('calzone')]); D_ = []
    for q, a0, a1, lu in (('d', -.62, .62, .36), ('l', .72, np.pi - .05, .30), ('r', np.pi + .05, 2 * np.pi - .72, .30)): D_.append(gonna(c, 'falda_' + q, 'banda_pelle', zv + .025, zv - lu, .10, ultimo=t, apre=(a0, a1), base=.006, onde=((5, .5, .5), (9, .5, 1)), amp=.010, urti=uc, nu=61, nv=37, ku=2, kv=4, giu=lambda th, a0=a0, a1=a1, lu=lu: tondi(th, a0, a1, lu + .01), piega=2.5, massa=.5)); pz.append(pesi_gonna(c, D_[-1], zv, zv - lu))
    s = cinta(c, bvh_pezzi(corpo_, *D_), 'fascia', 'banda_fusciacca', zv + .050, .098, nu=7, grinze=.004); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); SM.cinta_cuoio(c, pz, bvh_pezzi(s), zv + .020, .070)
    N = c.ossa['neck_01'][1]; tb2 = bvh_pezzi(corpo_); zt = zv + .10; y = N[1]
    for n, P in (('cinghia_a', [(24, zt - .045), (4, zt + .08), (-22, N[2] - .15), (-38, N[2] - .085), ('su', -.110, y), (-142, N[2] - .06), (-160, N[2] - .13), (-179.9, zt + .10), (152, zt - .045)]),):
        P = percorso(c, tb2, P); C = curva(P, 34); C, _ = vicino(tb2, C)
        for _ in range(2): C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4
        pz.append(pesi_corpo(c, nastro(n, C, .052, tb2, 'cinghia', alto=.007, nu=4)))
    for k in 'lr': pz.append(gambale_tela(c, k, bvh_pezzi(*[p for p in pz if p.nome in ('stivale_gambale_' + k, 'calzone_' + k)]), .080)); pz.append(bracciale(c, k, 'bracciale_' + k, 'bracciale_fabbro', 1.42, 1.84, c.t, off=.010, bordo=.002)); stringi_polso(c, k, pz[-1])
    m = centri(c); dom = dominante(c); mani = [maschera_mano(c, k, 1.80) for k in 'lr']; gamba = np.isin(dom, ['thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'ball_l', 'ball_r']); braccia = np.isin(dom, ['upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r'])
    pelle_scoperta(c, pz, [('dorso', 'banda_torso', ~mani[0] & ~mani[1] & ~gamba & (braccia | (m[:, 2] > zv - .04)), 1.15)] + [('mano_' + k, 'banda_mano', q, 1.3) for k, q in zip('lr', mani)]); sotto_suola(c, pz); chiudi_scarpe(c, pz); fondo_fasce(c, pz); sotto_fascia(c, pz, zv + .102, .016); pelo and pelliccia(c, pz, bvh_pezzi(corpo_, *[p for p in pz if p.nome == 'cinghia_a']))
def sotto_fascia(c, pz, z, dentro):
    """Pelle e cinghia rientrano sotto la fusciacca: quando il Bruto si china non la bucano più."""
    y = c.ossa['spine_01'][1][1]
    for p in pz:
        if p.nome not in ('dorso', 'cinghia_a'): continue
        d = p.v - np.array([0, y, 0]); d[:, 2] = 0; f = liscio(z, z - .035, p.v[:, 2]) * (np.abs(p.v[:, 0]) < .30); p.v = p.v - norm(d) * (dentro * f)[:, None]
def testa_bruto(c, pz):
    T = c.capo = K.Testa(c); Q = (0, .45, 1); l = K.linea(T, alta=-.004, stempia=.020); c.linea_capelli = l; K.cuffia(T, pz, l, Q); K.crocchia(T, pz, (0, .45, 1), .030, .055, asse=(0, .5, 1), fascia='bronzo'); C = K.Ciocche(T, 3); K.ciuffi(T, C, l, Q, 26, .045, .0050, fuori=.20, a=.60); C.chiudi(pz); C2 = K.Ciocche(T, 3); C2.rs = C.rs; C = C2
    zb = lambda L: np.minimum.reduce([L[:, 2] * 0 + .05, K.basetta(T, L, np.interp(np.abs(L[:, 0]), [0, .018, .030, .046, .062, .08], [T.bocca + .0215, T.bocca + .0205, T.bocca + .004, T.bocca + .006, T.bocca + .034, T.ez])) - L[:, 2], L[:, 2] - np.interp(L[:, 1], [T.naso[1], T.or_[1]], [T.mento - .020, T.mento + .030]), T.or_[1] - .012 - L[:, 1]]); K.barba(T, pz, 'barba_nera', zb, alto=.006); K.barba_ciuffi(T, C, lambda L: np.minimum(zb(L), T.or_[1] - .034 - L[:, 1]), .030, .015); K.baffi(T, C, 7, .030, .022, .60)
    for k in range(27): x = (k - 13) * .0027 + C.rs.uniform(-.001, .001); q, n = K.pelle_vicino(T, x, T.mento + .010 + abs(x) * .4 + .0045 * (k % 3)); C.metti(q, n, V(x * 7, -.40, -1), (.080 - abs(x) * 1.1) * C.rs.uniform(.6, 1.1), .0108 * C.rs.uniform(.75, 1.1), V(-x * 20, .30, -.3), k % 6, .35, .4, 6, su=.001 + .001 * (k % 3))
    p = C.chiudi(pz, 'barba_ciuffi'); L = T.riposo(p.v); via = (np.abs(L[:, 0]) > .056) & (L[:, 2] < T.or_[2] + .025); n = len(p.f); p.f = [q for q in p.f if not any(via[i] for i in q)]; print('  ciocche sotto l\'orecchio tolte', p.nome, n - len(p.f)); return T      # penzolavano dal lobo come un orecchino nero
def testa_predona(c, pz):
    """Capelli tirati in una coda alta, corta e viva, con due ciocche sfuggite davanti alle orecchie."""
    T = c.capo = K.Testa(c); Q = (0, .80, .72); l = K.linea(T, False, -.010); c.linea_capelli = l; K.cuffia(T, pz, l, Q, gonfio=(.0040, .010)); o, a = K.crocchia(T, pz, (0, .80, .66), .021, .026, asse=(0, .85, .5)); C = K.Ciocche(T, 13); K.ciuffi(T, C, l, Q, 16, .036, .0040, fuori=.10)
    for s in (-1, 1):
        for k, (f, L, w) in enumerate(((1.00, .075, .0055), (1.10, .095, .0060), (1.20, .060, .0045))): z = l(f) + .020; d = V(math.sin(f) * s, -math.cos(f), 0); q = V(0, T.cy, z); C.metti(q + d * raggio(T.t, q, d, maxd=.3), d, d * .2 + V(0, .25, -1), L, w, V(0, .5, 0) - d * .3, k, .15, .4, 8, su=.003)
    C.chiudi(pz); C = K.Ciocche(T, 5); b = o + a * .024; rs = C.rs
    for i in range(34): r = V(*rs.normal(0, 1, 3)); r = norm(r - a * (r @ a)); C.metti(b + r * .010 * rs.uniform(.2, 1), norm(a * .3 + r), a * 1.1 + r * .30, .215 * rs.uniform(.75, 1.15), .0180, V(0, .20, -2.6) + r * .3, i % 6, .30, .5, 8, su=.001)
    p = C.chiudi(pz); p.nome = 'coda'; p.quanti = 500; benda_fronte(c, pz, T); sciarpa_viso(c, pz, T); return T
def testa_gobbo(c, pz):
    T = c.capo = K.Testa(c); Q = (0, .45, 1); l = K.linea(T, alta=.012, stempia=.034); c.linea_capelli = l; K.cuffia(T, pz, l, (0, .7, .5)); C = K.Ciocche(T, 3); K.ciuffi(T, C, l, Q, 20, .040, .0050, fuori=.20, a=.60); C.chiudi(pz); return T
S.ABITI.update(predone=predone, bruto=bruto, predona=predone, gobbo=gobbo); K.TESTE.update(predone=testa_predone, bruto=testa_bruto, predona=testa_predona, gobbo=testa_gobbo)

# ---------------------------------------------------------------- dal modello al gioco
QUANTI = dict(volto=2500, testa=800, collo=450, mano_l=1100, mano_r=1100, barba=800, gambale_l=400, gambale_r=400, busto=2100, gonna=1320, colletto_l=310, colletto_r=310, bavero_l=390, bavero_r=390, falda_d=330, falda_l=300, falda_r=300, stivale=900, calzone_l=780, calzone_r=780, dorso=2900, camicia=200, ciuffi=6200, cuffia=720, fascia=420, cintura=560, maschera=1150, benda0=280, benda1=200)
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
            q = getattr(p, 'quanti', None) or QUANTI.get(p.nome, QUANTI.get('stivale' if p.nome.startswith('stivale') else '', len(F))); n = max(12, min(q, len(F)) * (k if p.nome not in ('volto',) else k ** .75)); P, Nn, uv, W = P[a], Nn[a], uv[a], W[a]
            P, Nn, uv, W, F = pulito(P, Nn, uv, W, riduci(P, F, n, lav)); mt = 'corpo' if p.mat in TINTI else 'ritaglio' if (p.alfa or p.mat in ('banda_pelo',)) else 'doppio' if p.doppia else 'occhi'; mt += '2' if getattr(p, 'guarda', False) else ''; nodo = getattr(p, 'nodo', c.nome + ('_corpo' if mt == 'corpo' else '_pelle')); nodo += '__' + mt if any(q[0] == nodo and q[1] != mt for q in out) else ''; g = out.setdefault((nodo, mt), [[], [], [], [], [], 0, {}]); [x.append(y) for x, y in zip(g[:4], (P, Nn, uv, W))]; g[4].append(F + g[5]); g[5] += len(P); g[6][p.nome] = len(F)
    return {q: (*map(np.concatenate, g[:5]), g[6]) for q, g in out.items()}
def cuoci(gruppi, mats, lato, camp, solo=None):
    """Ombra negli incavi. Prima la persona da sola, poi ogni accessorio con la persona accanto."""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = camp; s.cycles.use_denoising = False; s.render.threads_mode = 'FIXED'; s.render.threads = 3; w = bpy.data.worlds.new('ao'); s.world = w; w.light_settings.distance = .20; I = bpy.data.images.new('ao', lato, lato); I.generated_color = (1, 1, 1, 1); nodi = []
    for m in mats.values(): t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = I; m.node_tree.nodes.active = t; nodi.append((m, t))
    for nodo, ob in gruppi.items():
        if solo is not None and nodo not in solo: continue
        for n, o in gruppi.items(): o.hide_render = not (n == nodo or n == '')
        [o.select_set(False) for o in bpy.data.objects]; ob.select_set(True); bpy.context.view_layer.objects.active = ob; ob.data.uv_layers.active = ob.data.uv_layers['cottura']; bpy.ops.object.bake(type='AO', margin=6, use_clear=False); ob.data.uv_layers.active = ob.data.uv_layers['UVMap']
    out = np.array(I.pixels[:]).reshape(lato, lato, 4)[::-1, :, 0]; [m.node_tree.nodes.remove(t) for m, t in nodi]; [setattr(o, 'hide_render', False) for o in gruppi.values()]; return out
def attacca_vita(p, pz, zv):
    """L'orlo di sopra segue la cintura che lo stringe: seguendo solo il bacino, da caduti si apriva un vuoto."""
    s = [x for x in pz if x.nome == 'cintura'][0]; q = liscio(zv - .10, zv - .035, p.v[:, 2]); i = np.array([((s.v - v) ** 2).sum(1).argmin() for v in p.v]); W = {n: np.asarray(w, float) * (1 - q) for n, w in p.pesi.items()}
    for n, w in s.pesi.items(): W[n] = W.get(n, 0 * q) + np.asarray(w, float)[i] * q
    p.pesi = W
def crea(dati, lav, nome, opt):
    import umani as U, moto_umani as M
    t0 = time.time(); dice = lambda *a: print(*a, f'{time.time() - t0:.0f}s', flush=True); TR.CARTELLA[0] = dati; VE.MEMORIA[0] = lav + '/memoria'; os.makedirs(VE.MEMORIA[0], exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); c, pz = R.persona(nome, dati)
    for p in pz:
        if p.mat == 'banda_torso': R.muscoli(c, p); c.cap = {k: R.capezzolo(c, k) for k in 'lr'}
    zv = quote(c)['vita']; T = c.capo
    for p in pz:      # palpebra di sopra più bassa di un quinto
        for k in 'lr':
            w = p.pesi.get('palpebra_' + k)
            if w is None: continue
            L = T.riposo(p.v) - T.oc[k]; a = -.24 * c.palpebra * np.asarray(w); y, z = L[:, 1].copy(), L[:, 2].copy(); L[:, 1], L[:, 2] = y * np.cos(a) + z * np.sin(a), z * np.cos(a) - y * np.sin(a); p.v = T.posa(L + T.oc[k])
    for p in pz:      # falde e gonna seguono la coscia già poco sotto la cintura, e i calzoni sotto si stringono: a gamba alzata non bucano più
        if any(k.startswith('gonna_') for k in p.pesi) and not p.nome.startswith('capo_'): q = liscio(zv - .02, zv - .15, p.v[:, 2]); mescola(p, {'pelvis': 1 - q, 'gonna_f': q}); attacca_vita(p, pz, zv)
        if p.nome == 'fibbia': q = [x for x in pz if x.nome == 'cintura'][0]; i = ((q.v - p.v.mean(0)) ** 2).sum(1).argmin(); mescola(p, {k: float(w[i]) for k, w in q.pesi.items() if w[i] > .01}); p.v[:, 1] += q.v[i, 1] - p.v[:, 1].max() + .004      # la fibbia sta sul cinturone: seguiva solo il bacino e si staccava
        if p.nome.startswith('calzone_'): k = p.nome[-1]; A, B = c.ossa['thigh_' + k][1], c.ossa['calf_' + k][1]; t = np.clip((p.v - A) @ (B - A) / ((B - A) @ (B - A)), 0, 1); a = A + t[:, None] * (B - A); dietro = liscio(-.01, .05, p.v[:, 1] - a[:, 1]) if nome in ('predone', 'predona') else 0.; p.v = p.v + (a - p.v) * ((.13 + .20 * dietro) * liscio(zv - .42, zv - .28, p.v[:, 2]) * liscio(zv - .02, zv - .12, p.v[:, 2]))[:, None]
    for k in 'lr':      # sotto il bordo delle fasce il calzone resta dentro e segue solo il polpaccio: a ginocchio piegato le bucava
        p, f = ([x for x in pz if x.nome == n + k] for n in ('calzone_', 'gambale_'))
        if not (p and f): continue
        p, f = p[0], f[0]; K_, F_ = c.ossa['calf_' + k][1], c.ossa['foot_' + k][1]; asse = lambda z: F_ + (K_ - F_) * ((z - F_[2]) / (K_[2] - F_[2]))[:, None]; su = f.v[:, 2].max(); r = lambda P: P - asse(P[:, 2]); rf = np.linalg.norm(r(f.v)[:, :2], axis=1)
        for i in np.where(p.v[:, 2] < su + .03)[0]:
            j = ((f.v - p.v[i]) ** 2).sum(1).argsort()[:4]; d = r(p.v[i:i + 1])[0]; L = np.linalg.norm(d[:2]); m = np.median(rf[j]) - .009 + .035 * np.clip((p.v[i, 2] - su + .015) / .045, 0, 1); p.v[i, :2] -= d[:2] * max(0, 1 - m / max(L, 1e-6))
        p.f = [q for q in p.f if max(p.v[i, 2] for i in q) > su - .09]      # più sotto non si vede, e alla caviglia spuntava
        q = liscio(su - .02, su + .07, p.v[:, 2]); ca = 'calf_' + k; W = {n: np.asarray(w, float) * q for n, w in p.pesi.items()}; W[ca] = W.get(ca, 0 * q) + (1 - q); p.pesi = W
    GUA = GU.veste(c, pz, sys.modules[__name__]) if nome in GU.CHI else []; volti = GU.spostamenti(c, dati, nome) if not opt.get('prova') or opt['viste'] else {}; [GU.libera_cappuccio(c, pz, GUA, volti) for _ in (1,) if nome in ('predone', 'gobbo')]; dice('guardaroba', {p.nome: R.T_(p) for p in GUA if R.T_(p) > 150})
    if volti:
        for p in pz:
            if GU.di_testa(p): p.nodo = 'acc_crocchia' if p.nome.startswith('crocchia') and nome == 'predone' else 'acc_barba' if p.nome == 'barba_ciuffi' and nome == 'bruto' else 'acc_volto_a'      # sotto cappucci e cappelli il nodo di capelli non c'è
    for p in pz: p.gr = 'v'
    dice(nome, 'forma', sum(map(R.T_, pz)), {p.nome: R.T_(p) for p in pz if R.T_(p) > 250}); lato = opt['lato']; at = R.atlanti([(c, pz)], lato, lav)['v']; dice('pittura'); la2 = opt['lato2']; at2 = R.atlanti([(c, GUA)], la2, lav)['v'] if GUA else None; dice('pittura guardaroba')
    for p in pz:      # le pieghe della stoffa si devono leggere anche da qualche passo
        if p.gemello is None and p.mat.startswith('banda_') and p.mat not in ('banda_torso', 'banda_mano', 'banda_pelo'): x, y, w, h = p.rett; q = at[2][y:y + h, x:x + w]; q[..., :2] *= {'banda_veste': 1.6 if p.nome == 'busto' else 1.15, 'banda_calzoni': 1.25, 'banda_brache': 1.5, 'banda_pelle': .85}.get(p.mat, 1.3); q /= np.linalg.norm(q, axis=-1, keepdims=True)
    im = lambda: [R.imm(f'{nome}_bc', np.dstack([at[0], at[1]]), lav, True), R.imm(f'{nome}_n', at[2] * .5 + .5, lav, False), R.imm(f'{nome}_orm', at[3], lav, False)]; I = im(); mats = {'v': R.materiale('v', *I, False), 'vm': R.materiale('vm', *I, True)}; RR = R.dati_maglia(pz, lato); obs = {}; dove = lambda p: '' if getattr(p, 'nodo', '') in ('acc_volto_a', 'acc_crocchia', 'acc_barba') else getattr(p, 'nodo', '')
    def oggetti(RR, mats, coda=''):
        for n in sorted({dove(x[0]) for l in RR.values() for x in l}): Rn = {k: [x for x in l if dove(x[0]) == n] for k, l in RR.items()}; Rn = {k: l for k, l in Rn.items() if l}; obs[n + coda] = R.maglia(nome + n + coda, Rn, mats)
    oggetti(RR, mats); base_ = list(obs)
    if GUA: I2 = [R.imm(f'{nome}_g_bc', np.dstack([at2[0], at2[1]]), lav, True), R.imm(f'{nome}_g_n', at2[2] * .5 + .5, lav, False), R.imm(f'{nome}_g_orm', at2[3], lav, False)]; mats2 = {'v': R.materiale('v2', *I2, False), 'vm': R.materiale('vm2', *I2, True)}; RR2 = R.dati_maglia(GUA, la2); oggetti(RR2, mats2, '#')
    if opt['ao']:
        z = np.clip(disegni.ridim(disegni.sfoca(cuoci(obs, mats, lato // 2, opt['ao'], base_), .8), lato, lato), 0, 1); at[3][..., 0] = np.minimum(at[3][..., 0], .22 + .78 * z)
        for p in pz:
            if p.gemello is None and p.mat.startswith(('capelli', 'chioma', 'barba', 'banda_pelo')): x, y, w, h = p.rett; o = at[3][y:y + h, x:x + w, 0]; o[:] = .55 + .45 * o
            if p.gemello is None and (p.nome.startswith(('calzone', 'gonna', 'falda'))): x, y, w, h = p.rett; o = at[3][y:y + h, x:x + w, 0]; o[:] = .62 + .38 * o      # sotto la falda era nero: a gamba alzata si vedeva una macchia
            if p.gemello is None and p.mat == 'banda_mano': x, y, w, h = p.rett; o = at[3][y:y + h, x:x + w, 0]; o[:] = .5 + .5 * o      # avambracci chiari come il viso
            if getattr(p, 'velo', None): s, ve = p.velo; o = at[3][s + (0,)]; o[:] = o + (1 - o) * ve
        Image.fromarray((np.clip(at[3], 0, 1) * 255 + .5).astype(np.uint8)).save(f'{lav}/{nome}_orm.png'); I[2].reload(); dice('occlusione')
        if GUA:
            z = np.clip(disegni.ridim(disegni.sfoca(cuoci(obs, mats2, la2 // 2, opt['ao'], [n for n in obs if n not in base_]), .8), la2, la2), 0, 1); at2[3][..., 0] = np.minimum(at2[3][..., 0], .20 + .80 * z)
            for p in GUA:
                if p.gemello is None and p.mat in ('gua_mantella', 'gua_orlo', 'gua_cappuccio'): x, y, w, h = p.rett; o = at2[3][y:y + h, x:x + w, 0]; o[:] = .58 + .42 * o      # l'orlo e le pieghe restano morbidi
                if p.gemello is None and p.mat.startswith(('barba', 'capelli', 'banda_pelo')): x, y, w, h = p.rett; o = at2[3][y:y + h, x:x + w, 0]; o[:] = .55 + .45 * o
            for p in GUA:      # i volti dipinti a parte hanno la stessa ombra cotta del primo: rifatta fra cappelli e cappucci usciva grigia
                b_ = next((b for b in pz if (getattr(p, 'nodo', ''), p.nome) in GU.SUOI and b.nome == p.nome and b.gemello is None), None)
                if b_ is not None: x, y, w, h = p.rett; X, Y, W, H = b_.rett; at2[3][y:y + h, x:x + w, 0] = np.asarray(Image.fromarray(at[3][Y:Y + H, X:X + W, 0].astype(np.float32)).resize((w, h), Image.BOX))
            Image.fromarray((np.clip(at2[3], 0, 1) * 255 + .5).astype(np.uint8)).save(f'{lav}/{nome}_g_orm.png'); I2[2].reload(); dice('occlusione guardaroba')
    if opt['viste']:
        for x in pz: # nell'anteprima la stoffa ha già il colore della specie
            pass
        R.studio.allestisci(24); F_ = []
        for gruppo in opt['mostra']: # quali accessori si vedono: una riga per ogni gruppo
          for n, o in obs.items(): o.hide_render = not (n == '' or n.rstrip('#') in gruppo)
          fs = []
          for k in opt['viste'].split(','): a, z, am, osso = R.VISTE[k]; H = c.ossa[osso][1] if osso else V(*c.centro(1.1), 0); f = f'{lav}/a_{nome}_{k}.png'; R.studio.scatta(f, (H[0], H[1], H[2] + z), am, az=a, w=560, h=780); fs.append(f)
          L = [Image.open(f).convert('RGB') for f in fs]; F = Image.new('RGB', (560 * len(L), 780)); [F.paste(x, (560 * i, 0)) for i, x in enumerate(L)]; F_.append(F)
        F = Image.new('RGB', (F_[0].width, 780 * len(F_))); [F.paste(x, (0, 780 * i)) for i, x in enumerate(F_)]; F.save(f'{lav}/A_{nome}.png'); dice('viste')
    if opt.get('prova'): return
    u = scheletro(c); anim, extra = M.mosse(u, nome, lav); dice('mosse'); tela_ = lambda at: [(np.clip(x, 0, 1) * 255 + .5).astype(np.uint8) for x in (np.dstack([at[0], at[1]]), at[2] * .5 + .5, at[3])]; tela, tela2 = tela_(at), tela_(at2) if GUA else []
    for l in list(RR.values()):      # gli altri volti: stessa pittura, stesse uv, ossa diverse
        for p, w_, N_ in list(l):
            if getattr(p, 'nodo', '') != 'acc_volto_a': continue
            for nodo, D in volti.items():
                if (nodo, p.nome) in GU.SUOI: continue
                q = GU.sposta(c, T, p, D); q.nodo = nodo; l.append((q, w_, np.array([q.extra['N'][i] for f in q.f for i in f]) if 'N' in q.extra else normali_angoli(q.v, q.f, q.angolo)))
    for l in (RR2.values() if GUA else ()):
        for i, (p, w_, N_) in enumerate(l):
            if getattr(p, 'sposta_', None): q = GU.sposta(c, T, p, volti[p.sposta_]); l[i] = (q, w_, normali_angoli(q.v, q.f, q.angolo) if 'N' not in q.extra else N_)
    for k_, l in (RR2.items() if GUA else ()): RR.setdefault(k_, []).extend(l)
    for suf, liv, k, la in (('', 0, 1., 2048), ('_l1', 1, .34, 1024), ('_l2', 2, .11, 512)):
        geo = geometria(c, pz, RR, k, lav, U); tri = {}; [tri.__setitem__(n, tri.get(n, 0) + len(g[4])) for (n, _), g in geo.items()]; te = [np.asarray(Image.fromarray(x).resize((q_, q_), Image.LANCZOS)) if q_ < len(x) else x for x, q_ in [(x, la) for x in tela] + [(x, la2 * la // 2048) for x in tela2]]
        gz = f'{lav}/{nome}{suf}.glb'; U.scrivi(gz, nome, u, [(n, m, *g[:5]) for (n, m), g in geo.items()], te, anim if not liv else None, dict(livello=str(liv), triangoli=sum(v for q, v in tri.items() if not q.startswith('acc_')), banda=1, **extra)); print(f'  livello {liv}:', tri, {q: v for g in geo.values() for q, v in g[5].items() if v > 300} if not liv else ''); subprocess.run(['node', QUI + '/comprimi.mjs', gz, f'{U.USCITA}/{nome}{suf}.glb', '--leggero'], check=True, cwd=U.RADICE, stdout=subprocess.DEVNULL); dice(f'    {os.path.getsize(f"{U.USCITA}/{nome}{suf}.glb") / 1e6:.2f} MB')
if __name__ == '__main__':
    a = sys.argv[1:]; o = {x[2:]: (a[i + 1] if i + 1 < len(a) and not a[i + 1].startswith('--') else True) for i, x in enumerate(a) if x.startswith('--')}; pos = a[:next((i for i, x in enumerate(a) if x.startswith('--')), len(a))]; lav = os.path.abspath(pos[1]); os.makedirs(lav, exist_ok=True)
    for n in pos[2:]: crea(os.path.abspath(pos[0]), lav, n, dict(ao=int(o.get('ao', 12)), lato=int(o.get('lato', 2048)), lato2=int(o.get('lato2', 1536)), viste=o.get('viste', ''), mostra=[g.split(',') for g in o['mostra'].split('/')] if o.get('mostra') else [()], prova=o.get('prova')))
