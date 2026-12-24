"""Ricetta della sciabola del Guerriero: contorno misurato sulla tavola, guardia, pomolo, intreccio e belva scolpiti da noi, acciaio dipinto da noi. Origine nell'impugnatura, lama verso +Z, filo verso +X.
Uso: python -I ricetta.py <cartella di lavoro> [lato]"""
import os, sys, math
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(QUI, '../../personaggi/guerriero'))
import bpy
import numpy as np
from geo import *
import disegni, trama, scultura, pittura, ricetta as rg
from trama import hx, mix, R, d_oro
O = V(1100, 207); D = V(-.9599, .2804); K = 1 / 1268.   # centro della guardia, verso della lama, metri per pixel del ritaglio ingrandito 2,793 volte
def loc(p): q = np.asarray(p, float) - O; return np.stack([q @ V(.2804, .9599), q @ D], -1) * K     # (verso il filo, lungo la lama)
dorso = loc([(1045, 152), (870, 200), (700, 245), (540, 288), (440, 309), (388, 306), (368, 338), (320, 366), (250, 392), (150, 406), (75, 402), (4, 390)])
filo = loc([(1040, 300), (870, 366), (700, 432), (560, 490), (405, 550), (320, 557), (250, 550), (180, 528), (120, 496), (56, 448), (4, 390)])
GUARDIA = .115; PUNTA = float(dorso[-1, 1])        # la guardia sta 11,5 cm sopra il centro dell'impugnatura
def _dolce(T, da, a):
    """Infittisce il contorno: curvo dove la lama gira, secco sugli spigoli della tavola."""
    q = curva([(x, z, 0) for x, z in T[da:a]], 24); return np.vstack([T[:da], q[:, :2], T[a:]])
dorso, filo = _dolce(dorso, 6, 12), _dolce(filo, 4, 11)
def lama():
    s = np.concatenate([np.linspace(.02, dorso[5, 1] - .012, 13), [dorso[5, 1], dorso[6, 1]], np.linspace(dorso[6, 1] + .012, PUNTA - .03, 16), [PUNTA - .018, PUNTA - .008, PUNTA]])
    a = np.interp(s, dorso[:, 1], dorso[:, 0]); b = np.interp(s, filo[:, 1], filo[:, 0]); L = b - a; bd = np.interp(s, [0, .5, .66, PUNTA - .16, PUNTA], [.017, .019, .024, .022, .0]); bf = np.interp(s, [0, .5, .72, PUNTA - .12, PUNTA], [.022, .030, .040, .034, .0]); bd, bf = np.minimum(bd, L * .3), np.minimum(bf, L * .4); sp = np.interp(s, [0, .7, PUNTA], [.0052, .0042, .0004])
    righe = [(a, .0018 * np.ones_like(s)), (a + bd, sp), (a + bd + .0012, sp - .0010), ((a + bd + b - bf) / 2, sp - .0002), (b - bf - .0012, sp - .0010), (b - bf, sp), (b, .0002 * np.ones_like(s))]
    out = []
    for lato in (1, -1):
        G = np.stack([np.stack([x, -lato * np.minimum(y, sp + 1e-4), s + GUARDIA], -1) for x, y in righe], 1); uv = np.stack([np.stack([s, x + .1], -1) for x, _ in righe], 1)
        p = griglia('lama' + str(lato), G, 'lama', uv=uv, dens=1.0, angolo=22); orienta(p, np.repeat([[0, -lato, 0]], len(p.v), 0)); out.append(p)
    out[1].gemello = out[0]; d = np.stack([np.stack([a, y * np.ones_like(s), s + GUARDIA], -1) for y in (-.0018, .0018)], 1); c = griglia('costa', d, 'costa', angolo=30); orienta(c, np.repeat([[-1, 0, 0]], len(c.v), 0)); return out + [c]
def _guardia():
    """Croce a quattro punte: rombo con occhio al centro, bracci a becco che si alzano verso la lama, spine e volute."""
    c = scultura.Creta(420, 1.0, .56); k = c.corda; m = c.massa
    c.massa(.62, .0, .30, .33, .16, forma=1.1); c.massa(.84, -.14, .16, .20, .14, forma=1.1)
    # braccio: un aquilone largo con l'orlo rilevato e la costola, un becco che piega verso la lama e uno sperone verso il manico
    k([(.10, .02), (.40, .02), (.66, -.04), (.98, -.30)], .20, .012, .22, .10, spig=.6, rm=.125); k([(.36, .02), (.60, .34), (.92, .10), (.98, -.32)], .055, .020, .36, .24, spig=.5, liscia=False); k([(.36, .02), (.56, -.30), (.80, -.36), (.98, -.32)], .055, .020, .36, .24, spig=.5, liscia=False)
    k([(.58, .30), (.66, .42), (.80, .50)], .060, .008, .30, .10, spig=.5); k([(.54, -.26), (.52, -.44), (.60, -.54)], .055, .008, .28, .10, spig=.5); k([(.46, .02), (.68, -.02), (.90, -.22)], .060, .012, .34, .16, spig=.6)
    k([(0, .50), (0, 0), (0, -.52)], .15, .15, .26, .26, spec=False); k([(.0, -.50), (.16, -.40), (.30, -.18)], .060, .030, .30, .20, spig=.4); k([(.0, .46), (.16, .36), (.28, .18)], .055, .030, .30, .20, spig=.4)
    for q, r, h in ((1.0, .040, .40), (.62, .026, .46)): k([(0, -.34 * q), (.26 * q, 0), (0, .34 * q)], r, r, h, spig=.6, liscia=False, n=3)
    m(0, 0, .26, .34, .30, forma=1.2); m(0, 0, .080, .095, .56, k=.01); pass
    return dict(h=trama.sfoca(c.h, .006 * c.p), m=c.m)
def _pomolo():
    """Pomolo a stella: quattro punte, castone a rombo con la pietra."""
    c = scultura.Creta(360, 1.0, 1.0); k = c.corda; K = dict(spec=False)
    for i in range(4): a = i * math.pi / 2 + math.pi / 4; d = V(math.cos(a), math.sin(a)); q = V(-d[1], d[0]); k([d * .1, d * .62, d * 1.02], .34, .012, .34, .12, spig=.5, **K); b = d * .52; k([b + q * .30, d * .78 + q * .13, d * .96], .060, .010, .34, .16, spig=.5, **K); k([b - q * .30, d * .78 - q * .13, d * .96], .060, .010, .34, .16, spig=.5, **K)
    c.massa(0, 0, .66, .66, .34); k([(0, -.52), (.46, 0), (0, .52), (-.46, 0), (0, -.52)], .075, .075, .50, spig=.6, liscia=False, **K); c.massa(0, 0, .24, .28, .62, k=.01); c.massa(-.07, -.09, .07, .08, .66, k=.01, spec=False)
    return dict(h=trama.sfoca(c.h, .006 * c.p), m=c.m)
def scatola(nome, tav, larg, alto, cx, cz, nx, ny, spess, mat):
    """Rilievo scolpito su due facce opposte, unite da un fianco."""
    X, Z = np.meshgrid(np.linspace(-larg / 2, larg / 2, nx), np.linspace(alto / 2, -alto / 2, ny)); H, M = disegni.campiona(tav['h'], ny, nx), disegni.campiona(tav['m'], ny, nx); U, W = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny)); out = []
    for lato in (1, -1):
        p = griglia(f'{nome}{lato}', np.stack([X + cx, -lato * (.004 + H * spess), Z + cz], -1), mat, uv=np.stack([U * larg, W * alto], -1), dens=1.6, angolo=50, inverti=lato > 0); p.att['tav'] = np.stack([U.ravel(), W.ravel()], 1); ritaglia(p, M.ravel() - .5); orienta(p, np.repeat([[0, -lato, 0]], len(p.v), 0)); p.extra['tav'] = tav
        n = len(p.v); from_ = p.v.copy(); e = {}
        for q in p.f:
            for i in range(len(q)):
                a, b = q[i], q[(i+1) % len(q)]
                if (b, a) in e: e.pop((b, a))
                else: e[(a, b)] = 1
        us = sorted({a for ab in e for a in ab}); mm = {a: n + i for i, a in enumerate(us)}; g = from_[us].copy(); g[:, 1] = 0; p.v = np.vstack([p.v, g]); p.uv = np.vstack([p.uv, p.uv[us]]); p.att = {k: np.concatenate([a, a[us]]) for k, a in p.att.items()}; p.f += [(b, a, mm[a], mm[b]) for a, b in e]; out.append(p)
    out[1].gemello = out[0]; return out
def costruisci():
    pz = lama()
    pz += scatola('guardia', _guardia(), .215, .1204, .0, GUARDIA + .012, 31, 19, .042, 'guardia')
    pz += scatola('pomolo', _pomolo(), .080, .080, 0, -.128, 17, 17, .040, 'guardia')
    z = np.linspace(-.094, .096, 15); r = .0150 + .0014 * np.sin(np.linspace(0, math.pi, 15)); m = tubo('manico', np.stack([0 * z, 0 * z, z], 1), r, 'manico', ns=12, schiaccia=.80, su=(1, 0, 0), dens=1.2); pz.append(m)
    for i, zz in enumerate((-.092, .094)): pz.append(tubo(f'anello{i}', np.stack([[0, 0, zz + k] for k in (-.009, -.007, 0, .007, .009)]), [.015, .0195, .0205, .0195, .015], 'oro', ns=12, schiaccia=.85, su=(1, 0, 0)))
    pz[-1].gemello = pz[-2]
    for p in pz: p.pesi = {'x': np.ones(len(p.v))}
    return pz
def d_lama(r):
    """Acciaio lucidato a mano con il filo chiaro; al centro un campo nero scavato con intreccio e testa di belva in rilievo dorato."""
    P = r.P; ax, sz = P[..., 0], P[..., 2] - GUARDIA; I = lambda T: np.interp(sz, T[:, 1], T[:, 0]); a, b = I(dorso), I(filo); L = b - a
    bd = np.minimum(np.interp(sz, [0, .5, .66, PUNTA - .16, PUNTA], [.017, .019, .024, .022, .0]), L * .3); bf = np.minimum(np.interp(sz, [0, .5, .72, PUNTA - .12, PUNTA], [.022, .030, .040, .034, .0]), L * .4); w_ = b - bf - a - bd
    lun = trama.ridim(np.random.RandomState(2).rand(max(8, int(r.H / .0009)), 30), r.h, r.w); mac, gra = r.n(.045, 4), trama.graffi(r.h, r.w, int(r.W * r.H * 3500), .05 * r.ppm, s=7); t = np.clip(.52 + .30 * (lun - .5) + .55 * (mac - .5) + .10 * gra, 0, 1)
    rampa = lambda t, P: np.stack([np.interp(t, np.linspace(0, 1, len(P)), [hx(k)[i] for k in P]) for i in range(3)], -1); d = dict(c=rampa(t, ('#24201D', '#4C463F', '#7C746B', '#B4ABA0')), h=lun * .00010 - gra * .00012 + (mac - .5) * .0004, r=np.clip(.40 + .16 * (1 - t) + .08 * r.n(.02, 3), .32, .8), m=np.full(ax.shape, .62))
    fondo = PUNTA - .085; campo = liscio(0, .0010, ax - a - bd) * liscio(0, .0010, b - bf - ax) * liscio(fondo + .02, fondo + .012, sz + .25 * np.abs(ax - (a + bd + w_ / 2))) * liscio(.012, .016, sz); k = trama.cuoio(r, '#1B1714', .5, .62)
    d['c'] = mix(d['c'], k['c'], campo); d['h'] = d['h'] * (1 - campo) + (k['h'] * .5 - .0012) * campo; d['r'] = d['r'] * (1 - campo) + .60 * campo; d['m'] = d['m'] * (1 - campo) + .25 * campo
    # tralcio inciso: due viticci sottili e irregolari che si scavalcano, ricci e foglie a punta che ne escono; larghi metà del campo, oro antico solo sul filo del rilievo
    rs = np.random.RandomState(11); f, g_ = r.foglio(), r.foglio(); ss = np.linspace(.022, fondo - .012, 500); ca = np.interp(ss, dorso[:, 1], dorso[:, 0]); cb = np.interp(ss, filo[:, 1], filo[:, 0]); bd2, bf2 = np.interp(ss, [0, .5, .66, PUNTA - .16], [.017, .019, .024, .022]), np.interp(ss, [0, .5, .72, PUNTA - .12], [.022, .030, .040, .034]); m_, l_ = (ca + bd2 + cb - bf2) / 2, (cb - bf2 - ca - bd2) / 2
    l_ = l_ * np.interp(ss, [.022, .07, fondo - .10, fondo - .012], [.6, 1, 1, .25]); Q = lambda q, y: (float(q) - r.u0, float(np.interp(q, ss, m_) + y * np.interp(q, ss, l_)) - r.v0); PI2 = 2 * math.pi
    onda = [lambda q: .44 * np.sin(PI2 * q / .148 + .9 * np.sin(PI2 * q / .39)) + .10 * np.sin(PI2 * q / .061), lambda q: -.42 * np.sin(PI2 * q / .148 + .4 + .8 * np.sin(PI2 * q / .33 + 1)) + .09 * np.sin(PI2 * q / .047 + 2), lambda q: .15 * np.sin(PI2 * q / .074 + 1)]
    for o, (w0, w1) in zip(onda, ((.0040, .0026), (.0036, .0024), (.0022, .0016))): f.affusola([Q(q, o(q)) for q in ss], w0, w1)
    q = .045
    while q < fondo - .05:
        k_ = rs.randint(2); y = float(onda[k_](q)); v = 1 if y > 0 else -1; L_ = float(np.interp(q, ss, l_)); ra = L_ * rs.uniform(.24, .36)
        trama.voluta(f, *Q(q + .012, y * .45), ra, 1.57 * v + rs.uniform(-.5, .5), v, 1.15 + rs.uniform(0, .35), .0027)
        for av in (.020, .036): dy = v * rs.uniform(.22, .42); f.affusola(scultura.curva2([Q(q + av * .3, y * .75), Q(q + av, y + dy * .35), Q(q + av + .014, y + dy), Q(q + av + .006, y + dy * 1.15)], 16), .0030, .0005)
        g_.affusola(scultura.curva2([Q(q - .012, -y * .3), Q(q + .006, -y * .9), Q(q + .026, -y * 1.15)], 16), .0120, .0010); g_.affusola(scultura.curva2([Q(q, y * .2), Q(q + .016, y * .1), Q(q + .036, y * .5)], 16), .0110, .0010); q += rs.uniform(.028, .042)
    fili, foglie = trama.sfoca(f.mappa(), .7), trama.sfoca(g_.mappa(), 1.6); H = np.maximum(fili, foglie * .50) * campo
    cres = np.clip((fili - .55) * 2.2, 0, 1) * campo; us = np.clip(r.n(.010, 3) * 2.6 - .55, .15, 1); c_ = mix(hx('#17100A') * np.ones(3), hx('#5A4226'), np.clip(H * 1.3, 0, 1)); c_ = mix(c_, hx('#9A7442'), cres * us); g = np.clip(H * 4, 0, 1)
    d['c'] = mix(d['c'], c_, g); d['h'] = d['h'] + H * .0022; d['r'] = d['r'] * (1 - g) + (.62 - .14 * cres) * g; d['m'] = d['m'] * (1 - g) + (.25 + .35 * cres) * g
    # cornici del campo, filo affilato, tacca del dorso
    lin = np.maximum(np.clip(1.3 - np.abs(ax - a - bd) / .0012, 0, 1), np.clip(1.3 - np.abs(b - bf - ax) / .0012, 0, 1)) * (sz < fondo + .03); d['h'] = d['h'] + lin * .0008; d['c'] = mix(d['c'], hx('#A89E90'), lin * .6); fi = liscio(.0050, .0008, b - ax); d['c'] = mix(d['c'], hx('#D6CFC4'), fi * .85); d['r'] = d['r'] - .10 * fi; tac = np.clip(1 - np.abs(sz - dorso[6, 1] + (ax - a) * .25) / .0012, 0, 1) * (1 - campo); d['c'] = d['c'] * (1 - .45 * tac)[..., None]; d['h'] = d['h'] - tac * .0006; return d
def d_guardia(r): H, _ = pittura.tavoletta(r.p.extra['tav'], r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]); return pittura.metallo(r, H, .012, 'oro', .30, met=.6, ruv=.50)
def d_manico(r):
    d = trama.cuoio(r, '#1F1A19', .5, .5); a = np.abs((((r.V + r.U * .55) / .026) % 1) - .5) * .026; b = np.abs((((r.V - r.U * .55) / .052) % 1) - .5) * .052; f = np.maximum(liscio(.0036, .0026, a), liscio(.0034, .0024, b)); k = trama.cuoio(r, '#4E1813', .4, .55)
    for q in 'chrm': d[q] = mix(d[q], k[q], f) if q == 'c' else d[q] * (1 - f) + k[q] * f
    d['h'] = d['h'] + f * .0016; return d
def d_costa(r): d = trama.ferro(r, '#B5AEA6', .8); d['m'][:] = .55; d['r'] = d['r'] + .1; return d
if __name__ == '__main__':
    lav, lato = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 1024; os.makedirs(lav, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True)
    for n in ('lama', 'guardia', 'manico', 'costa'): setattr(trama, 'd_' + n, globals()['d_' + n])
    pz = costruisci(); u0, v0 = pz[0].uv.min(0); pz_min = v0 - .1; trama.R.u0, trama.R.v0 = float(u0), float(v0 - .1); print('triangoli', sum(len(q) - 2 for p in pz for q in p.f)); print('densità', impacchetta(pz, lato) / 100); rg.rasterizza(pz, lato); C, N, ORM, A = rg.dipingi(pz, None, lato)
    im = rg.imm('sciabola_bc', C, lav, True), rg.imm('sciabola_n', N * .5 + .5, lav, False), rg.imm('sciabola_orm', ORM, lav, False); m = rg.materiale('sciabola', *im, False); ao = bpy.data.objects.new('v', None); ob = rg.mesh('sciabola', pz, lato, None, [m, m]); ob.modifiers.clear(); ob.vertex_groups.clear(); bpy.data.objects.remove(ao)
    for n, z in (('base_lama', GUARDIA + .03), ('punta_lama', GUARDIA + PUNTA - .02)): e = bpy.data.objects.new(n, None); e.location = (float(np.interp(z - GUARDIA, filo[:, 1], filo[:, 0])) * .5, 0, z); bpy.context.scene.collection.objects.link(e); e.parent = ob
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.abspath(lav), 'sciabola.blend'))
