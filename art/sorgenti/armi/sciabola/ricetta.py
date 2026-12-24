"""Ricetta della sciabola del Guerriero (ritaglio sciabola.png). Origine nell'impugnatura, lama verso +Z, filo verso +X.
Uso: python -I ricetta.py <cartella di lavoro> [lato]"""
import os, sys, math
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(QUI, '../../personaggi/guerriero'))
import bpy
import numpy as np
from geo import *
import disegni, trama, ricetta as rg
from trama import hx, mix, R, d_oro
O = V(1100, 207); D = V(-.9599, .2804); K = 1 / 1268.   # centro della guardia, verso della lama, metri per pixel del ritaglio ingrandito 2,793 volte
def loc(p): q = np.asarray(p, float) - O; return np.stack([q @ V(.2804, .9599), q @ D], -1) * K     # (verso il filo, lungo la lama)
dorso = loc([(1045, 152), (870, 200), (700, 245), (540, 288), (440, 312), (385, 322), (330, 352), (260, 385), (155, 408), (75, 412), (10, 412)])
filo = loc([(1040, 300), (870, 366), (700, 432), (560, 490), (405, 550), (320, 557), (250, 550), (180, 528), (120, 496), (60, 456), (10, 412)])
GUARDIA = .115; PUNTA = float(dorso[-1, 1])        # la guardia sta 11,5 cm sopra il centro dell'impugnatura
def lama():
    s = np.concatenate([np.linspace(.02, dorso[5, 1] - .012, 15), [dorso[5, 1]], np.linspace(dorso[5, 1] + .015, PUNTA - .03, 11), [PUNTA - .012, PUNTA]])
    a = np.interp(s, dorso[:, 1], dorso[:, 0]); b = np.interp(s, filo[:, 1], filo[:, 0]); L = b - a; bd = np.interp(s, [0, .5, .72, PUNTA - .16, PUNTA], [.017, .019, .024, .022, .0]); bf = np.interp(s, [0, .5, .72, PUNTA - .12, PUNTA], [.022, .030, .040, .034, .0]); bd, bf = np.minimum(bd, L * .3), np.minimum(bf, L * .4); sp = np.interp(s, [0, .7, PUNTA], [.0052, .0042, .0004])
    righe = [(a, .0018 * np.ones_like(s)), (a + bd, sp), (a + bd + .0012, sp - .0010), ((a + bd + b - bf) / 2, sp - .0002), (b - bf - .0012, sp - .0010), (b - bf, sp), (b, .0002 * np.ones_like(s))]
    out = []
    for lato in (1, -1):
        G = np.stack([np.stack([x, -lato * np.minimum(y, sp + 1e-4), s + GUARDIA], -1) for x, y in righe], 1); uv = np.stack([np.stack([s, x + .1], -1) for x, _ in righe], 1)
        p = griglia('lama' + str(lato), G, 'lama', uv=uv, dens=1.0, angolo=22); orienta(p, np.repeat([[0, -lato, 0]], len(p.v), 0)); out.append(p)
    out[1].gemello = out[0]; d = np.stack([np.stack([a, y * np.ones_like(s), s + GUARDIA], -1) for y in (-.0018, .0018)], 1); c = griglia('costa', d, 'costa', angolo=30); orienta(c, np.repeat([[-1, 0, 0]], len(c.v), 0)); return out + [c]
def scatola(nome, box, P, larg, alto, cx, cz, nx, ny, spess, mat, asse=True):
    """Rilievo dal ritaglio su due facce opposte, unite da un fianco."""
    x0, y0, x1, y1 = box; c = disegni.ritaglio('sciabola', x0, y0, x1, y1, 384, 384); r = disegni.rilievo(c, 40); m = disegni.poligono(P, 384, 384, 1.5); yy, xx = np.mgrid[0:384, 0:384] / 384; cup = np.clip(1 - np.hypot((xx - .5) / .62, (yy - .5) / .62), 0, 1); h = .55 * cup + .45 * r
    X, Z = np.meshgrid(np.linspace(-larg / 2, larg / 2, nx), np.linspace(alto / 2, -alto / 2, ny)); H, M = disegni.campiona(h, ny, nx), disegni.campiona(m, ny, nx); out = []
    for lato in (1, -1):
        p = griglia(f'{nome}{lato}', np.stack([X + cx, -lato * (.004 + H * spess), Z + cz], -1), mat, uv=np.stack(np.meshgrid(np.linspace(0, larg, nx), np.linspace(0, alto, ny)), -1), dens=1.6, angolo=45, inverti=lato > 0); ritaglia(p, M.ravel() - .5); orienta(p, np.repeat([[0, -lato, 0]], len(p.v), 0)); p.extra['dis'] = (disegni.norma(disegni.lum(c), 1, 99.5), r)
        n = len(p.v); from_ = p.v.copy(); e = {}
        for q in p.f:
            for i in range(len(q)):
                a, b = q[i], q[(i+1) % len(q)]
                if (b, a) in e: e.pop((b, a))
                else: e[(a, b)] = 1
        us = sorted({a for ab in e for a in ab}); mm = {a: n + i for i, a in enumerate(us)}; g = from_[us].copy(); g[:, 1] = 0; p.v = np.vstack([p.v, g]); p.uv = np.vstack([p.uv, p.uv[us]]); p.f += [(b, a, mm[a], mm[b]) for a, b in e]; out.append(p)
    out[1].gemello = out[0]; return out
def costruisci():
    pz = lama()
    # guardia a quattro punte: nel ritaglio è inclinata, si ridisegna dritta (x verso il filo, z verso la lama)
    G = [(.0, .42), (.06, .30), (.13, .40), (.24, .30), (.36, .28), (.42, .04), (.5, .18), (.58, .04), (.64, .28), (.76, .30), (.87, .40), (.94, .30), (1, .42), (.93, .52), (.96, .66), (.84, .60), (.70, .66), (.60, .80), (.56, .98), (.44, .98), (.40, .80), (.30, .66), (.16, .60), (.04, .66), (.07, .52)]
    pz += scatola('guardia', (372, 26, 416, 124), G, .200, .085, .0, GUARDIA + .012, 23, 13, .020, 'guardia')
    pz += scatola('pomolo', (494, 12, 536, 64), [(.5, .0), (.72, .10), (.98, .30), (.86, .50), (.98, .72), (.66, .82), (.5, 1), (.34, .82), (.02, .72), (.14, .50), (.02, .30), (.28, .10)], .074, .078, 0, -.128, 13, 13, .026, 'guardia')
    z = np.linspace(-.094, .096, 15); r = .0150 + .0014 * np.sin(np.linspace(0, math.pi, 15)); m = tubo('manico', np.stack([0 * z, 0 * z, z], 1), r, 'manico', ns=12, schiaccia=.80, su=(1, 0, 0), dens=1.2); pz.append(m)
    for i, zz in enumerate((-.092, .094)): pz.append(tubo(f'anello{i}', np.stack([[0, 0, zz + k] for k in (-.009, -.007, 0, .007, .009)]), [.015, .0195, .0205, .0195, .015], 'oro', ns=12, schiaccia=.85, su=(1, 0, 0)))
    pz[-1].gemello = pz[-2]
    for p in pz: p.pesi = {'x': np.ones(len(p.v))}
    return pz
def d_lama(r):
    s, x = r.U + .02, r.V + pz_min; P = r.P; ax, sz = P[..., 0], P[..., 2] - GUARDIA; a = np.interp(sz, dorso[:, 1], dorso[:, 0]); b = np.interp(sz, filo[:, 1], filo[:, 0]); L = b - a
    bd = np.minimum(np.interp(sz, [0, .5, .72, PUNTA - .16, PUNTA], [.017, .019, .024, .022, .0]), L * .3); bf = np.minimum(np.interp(sz, [0, .5, .72, PUNTA - .12, PUNTA], [.022, .030, .040, .034, .0]), L * .4)
    d = trama.ferro(r, '#A9A29B', .9); lun = trama.ridim(np.random.RandomState(2).rand(max(8, int(r.H / .0012)), 24), r.h, r.w); d['c'] = d['c'] * (.86 + .28 * lun[..., None]); d['m'][:] = 1; d['r'] = .20 + .16 * lun + .12 * r.n(.02, 3); d['h'] = lun * .00012
    campo = liscio(0, .0012, ax - a - bd) * liscio(0, .0012, b - bf - ax); k = trama.ferro(r, '#1D1916', .35)
    for q in 'chrm': d[q] = mix(d[q], k[q], campo) if q == 'c' else d[q] * (1 - campo) + k[q] * campo
    d['r'] = d['r'] + campo * .12; f = r.foglio(); ss = np.linspace(.03, PUNTA - .10, 400); ca = np.interp(ss, dorso[:, 1], dorso[:, 0]) + .019; cb = np.interp(ss, filo[:, 1], filo[:, 0]) - np.interp(ss, [0, .5, .72, PUNTA], [.022, .030, .040, .034]); me, am = (ca + cb) / 2, (cb - ca) * .33 * np.interp(ss, [0, .08, .8, PUNTA - .1], [.75, 1, .85, .25])
    U = lambda q: q - r.u0; W = lambda q: q - r.v0; w = 2 * math.pi / .125
    for fa, am2, sp in ((0, 1, .0042), (math.pi, 1, .0042), (math.pi / 2, .55, .0028), (-math.pi / 2, .55, .0028)): f.linea(list(zip(U(ss), W(me + am2 * am * np.sin(ss * w + fa) + .12 * am * np.sin(ss * w * 3 + fa)))), sp)
    for i, q in enumerate(np.arange(.07, PUNTA - .14, .0625)):
        j = np.searchsorted(ss, q); v = 1 if i % 2 else -1; trama.voluta(f, U(q), W(me[j] + v * am[j] * .52), am[j] * .40, 1.57 * v, v, 1.2, .0026)
    m = f.mappa(); m2 = trama.sfoca(m, 1); d = trama.oro_su(d, r, m, .0022, '#B8924F', ruv=.32); lin = np.maximum(np.clip(1 - np.abs(ax - a - bd - .0006) / .0009, 0, 1), np.clip(1 - np.abs(b - bf - ax - .0006) / .0009, 0, 1)); d['c'] = mix(d['c'], r.pieno('#E6DCD0'), lin * .6)
    fi = liscio(.008, 0, b - ax); d['c'] = mix(d['c'], r.pieno('#D8D2CA'), fi * .8); d['r'] = d['r'] - .1 * fi; tac = np.clip(1 - np.abs(sz - dorso[5, 1] - (ax - a) * .35) / .0010, 0, 1) * (1 - campo); d['c'] = d['c'] * (1 - .35 * tac)[..., None]; return d
def d_guardia(r): l, q = r.p.extra['dis']; return trama.oro_da(r, trama.rit(r, l), trama.rit(r, q), '#AE8A54', .0030)
def d_manico(r):
    d = trama.cuoio(r, '#1F1A19', .5, .5); a = np.abs((((r.V + r.U * .55) / .026) % 1) - .5) * .026; b = np.abs((((r.V - r.U * .55) / .052) % 1) - .5) * .052; f = np.maximum(liscio(.0036, .0026, a), liscio(.0034, .0024, b)); k = trama.cuoio(r, '#7A241C', .4, .55)
    for q in 'chrm': d[q] = mix(d[q], k[q], f) if q == 'c' else d[q] * (1 - f) + k[q] * f
    d['h'] = d['h'] + f * .0016; return d
def d_costa(r): d = trama.ferro(r, '#B5AEA6', .8); d['m'][:] = 1; return d
if __name__ == '__main__':
    lav, lato = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 1024; os.makedirs(lav, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True)
    for n in ('lama', 'guardia', 'manico', 'costa'): setattr(trama, 'd_' + n, globals()['d_' + n])
    pz = costruisci(); u0, v0 = pz[0].uv.min(0); pz_min = v0 - .1; trama.R.u0, trama.R.v0 = float(u0), float(v0 - .1); print('triangoli', sum(len(q) - 2 for p in pz for q in p.f)); print('densità', impacchetta(pz, lato) / 100); rg.rasterizza(pz, lato); C, N, ORM, A = rg.dipingi(pz, None, lato)
    im = rg.imm('sciabola_bc', C, lav, True), rg.imm('sciabola_n', N * .5 + .5, lav, False), rg.imm('sciabola_orm', ORM, lav, False); m = rg.materiale('sciabola', *im, False); ao = bpy.data.objects.new('v', None); ob = rg.mesh('sciabola', pz, lato, None, [m, m]); ob.modifiers.clear(); ob.vertex_groups.clear(); bpy.data.objects.remove(ao)
    for n, z in (('base_lama', GUARDIA + .03), ('punta_lama', GUARDIA + PUNTA - .02)): e = bpy.data.objects.new(n, None); e.location = (float(np.interp(z - GUARDIA, filo[:, 1], filo[:, 0])) * .5, 0, z); bpy.context.scene.collection.objects.link(e); e.parent = ob
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.abspath(lav), 'sciabola.blend'))
