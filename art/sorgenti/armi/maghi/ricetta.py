"""Le armi dei due maghi. Origine nel pugno, ferro verso +Z, piatto nel piano XZ.
spada_luna   Eclissario: la lama sottile della spada del Ninja, acciaio lunare con il filo viola, fasciatura viola scura e una falce di luna sopra la guardia.
ventaglio    Sciamana: ventaglio da guerra aperto. Seta avorio a pieghe, gru e onde ricamate, stecche e punte d'ottone, due campanelle al perno.
campana      Sciamana: asta lunga a due mani con la campana d'ottone appesa dentro un giogo aperto.
Uso: python -I ricetta.py <cartella di lavoro> spada_luna|ventaglio|campana [lato]     poi node finisci.mjs <cartella di lavoro> <nome>"""
import math, os, sys, importlib.util
QUI = os.path.dirname(os.path.abspath(__file__)); lav, NOME = os.path.abspath(sys.argv[1]), sys.argv[2]; lato = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
os.environ['CHI'] = 'eclissario' if NOME == 'spada_luna' else 'sciamana'; sys.path.insert(0, os.path.join(QUI, '../../personaggi/maghi')); sys.dont_write_bytecode = True
import comune, bpy
import numpy as np
from geo import *
import trama, pittura, simboli, cucito
from trama import hx, mix
rg = comune.carica('ricetta.py', 'ricetta_g'); pittura.VAR = 'a'
def _mod(n, f): s = importlib.util.spec_from_file_location(n, os.path.join(QUI, f)); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
PI = math.pi
# ------------------------------------------------------------------ spada dell'Eclissario
def spada():
    sn = _mod('spada_ninja', '../spada_ninja/ricetta.py'); sc = sn.sc; LUNA = lambda r, H, alto, base=.60, **k: pittura.met(r, H, alto, base, **k)
    def lama(r):
        d = sc.d_lama(r); ax, sz = r.P[..., 0], r.P[..., 2] - sc.GUARDIA; b = np.interp(sz, sc.filo[:, 1], sc.filo[:, 0]); a = np.interp(sz, sc.dorso[:, 1], sc.dorso[:, 0]); L = np.maximum(b - a, 1e-4); d['c'] = sn.brunito(d['c'], '#A6AABA') * .90; v = r.n(.03, 3)
        f = liscio(.018, .005, b - ax) * liscio(.0, .02, L); d['c'] = mix(d['c'], hx('#5A48A6'), np.clip(f * (.60 + .4 * v), 0, .82)); s = liscio(.0045, .0012, b - ax); d['c'] = mix(d['c'], hx('#DCD4FA'), s * .88); d['r'] = np.clip(d['r'] + .06 * (1 - f), .3, 1); return d
    def guardia(r): H, _ = pittura.tavoletta(r.p.extra['tav'], r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]); return LUNA(r, H, .012)
    def manico(r):
        d = trama.cuoio(r, '#16151C', .5, .5); a = np.abs((((r.V + r.U * .55) / .026) % 1) - .5) * .026; b = np.abs((((r.V - r.U * .55) / .052) % 1) - .5) * .052; f = np.maximum(liscio(.0040, .0030, a), liscio(.0036, .0026, b)); k = trama.cuoio(r, '#43367A', .4, .55)
        for q in 'chrm': d[q] = mix(d[q], k[q], f) if q == 'c' else d[q] * (1 - f) + k[q] * f
        d['h'] = d['h'] + f * .0016; return d
    pittura.MAT.update(lama=lama, guardia=guardia, manico=manico, costa=sn.d_costa, oro=pittura.d_argento)
    pz = sc.costruisci(); trama.R.u0, trama.R.v0 = float(pz[0].uv.min(0)[0]), float(pz[0].uv.min(0)[1] - .1)
    a = np.linspace(-.12 * PI, 1.12 * PI, 25); q = (a + .12 * PI) / (1.24 * PI); P = np.stack([-.084 * np.cos(a), 0 * a, sc.GUARDIA + .092 - .078 * np.sin(a)], 1)      # falce di luna: le punte salgono ai lati della lama
    pz.append(tubo('falce', P, .0165 * np.sin(np.clip(q, .03, .97) * PI) ** .75 + .0006, 'argento', ns=8, schiaccia=.62, su=(0, 1, 0), dens=1.4, angolo=40))
    def stringi(p):      # il manico scende di un ottavo: la mano dell'Eclissario è più piccola di quella del Ninja
        sn.stringi(p)
        if p.mat == 'manico': p.v = p.v * [.86, .86, 1]
    return pz, stringi, [('base_lama', (.018, 0, sc.GUARDIA + .03)), ('punta_lama', (float(np.interp(sc.PUNTA - .02, sc.filo[:, 1], sc.filo[:, 0])) * .5 * sn.STRETTA, 0, sc.GUARDIA + sc.PUNTA - .02))]
# ------------------------------------------------------------------ ventaglio
def ventaglio():
    Z0, R0, R1, AP, NP = .052, .105, .375, math.radians(68), 24; pz = []
    n = NP * 2 + 1; A = np.linspace(-AP, AP, n); R = np.array([R0, .15, .21, .27, .32, .352, R1]); amp = np.interp(R, [R0, R1], [.0030, .0085]); z_ = np.where(np.arange(n) % 2, 1., -1.)
    G = np.stack([np.stack([np.sin(A) * r, z_ * k, Z0 + np.cos(A) * r], -1) for r, k in zip(R, amp)]); U, W = np.meshgrid(np.linspace(0, 1, n), (R - R0) / (R1 - R0))
    for s, nome in ((-1, 'seta_a'), (1, 'seta_b')):
        p = griglia(nome, G + V(0, s * .0011, 0), 'seta', uv=np.stack([U * AP * 2 * .27, W * (R1 - R0)], -1), dens=1.5, angolo=20, inverti=s > 0); orienta(p, np.tile(V(0, s, 0), (len(p.v), 1))); p.att['tav'] = np.stack([U.ravel() if s < 0 else 1 - U.ravel(), 1 - W.ravel()], 1); pz.append(p)
    pz[1].gemello = None
    def stecca(nome, a, r0, r1, w0, w1, y, sp, mat='stecca'):
        d, x = V(math.sin(a), 0, math.cos(a)), V(math.cos(a), 0, -math.sin(a)); r = np.array([r0, r0 + .012, (r0 + r1) * .5, r1 - .02, r1]); w = np.interp(r, [r0, r1], [w0, w1]) * np.array([.55, 1, 1, 1, .20]); K = [(-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1)]
        G = np.array([[V(0, y, Z0) + d * q + x * (w_ * i) + V(0, sp * j, 0) for i, j in K] for q, w_ in zip(r, w)]); p = griglia(nome, G, mat, dens=.9, angolo=30); c = (V(0, y, Z0) + d * r[:, None]); orienta(p, (G - c[:, None]).reshape(-1, 3)); p.att['tav'] = np.stack([np.tile(np.linspace(0, 1, 5), 5), np.repeat((r - r0) / (r1 - r0), 5)], 1); return p
    B = [stecca(f'costola{i}', a, .012, R0 + .030, .0032, .0060, (-1) ** i * .0010, .0014) for i, a in enumerate(np.linspace(-AP, AP, 13)[1:-1])]
    for b in B[1:]: b.gemello = B[0]
    G_ = [stecca(f'guardia{i}', s * (AP + .012), -.010, R1 + .012, .0075, .0115, 0, .0050, 'ottone') for i, s in enumerate((-1, 1))]; G_[1].gemello = G_[0]; pz += B + G_
    P_ = [cucito.tornio('perno', V(0, 0, Z0), V(0, s, 0), [(.0, .021), (.0065, .021), (.0085, .017), (.0085, .011), (.0125, .008), (.0135, .0005)], 'ottone', 14) for s in (-1, 1)]; P_[1].gemello = P_[0]; pz += P_
    z = np.linspace(-.072, .050, 11); q = (z + .072) / .122; pz.append(tubo('manico', np.stack([0 * z, 0 * z, z], 1), .0112 + .0024 * np.sin(q * PI) + .002 * (q < .05), 'manico_m', ns=10, schiaccia=.80, su=(1, 0, 0), dens=1.2)); pz.append(cucito.tornio('pomo', V(0, 0, -.070), V(0, 0, -1), [(-.006, .0135), (.0, .0150), (.006, .0140), (.012, .009), (.015, .0005)], 'ottone', 12))
    # cordone corallo con due campanelle
    for i, (x, l) in enumerate(((.010, .085), (-.008, .058))): F = np.stack([np.array([0, x * .6, x, x * 1.1]), np.array([0, .004, .006, .004]), -.082 - np.array([0, .3, .7, 1.]) * l], 1); pz.append(tubo(f'filo{i}', F, .0022, 'cordone', ns=5, dens=.8)); pz.append(cucito.campanella(f'camp{i}', F[-1] - V(0, 0, .013), .0125))
    pz[-1].gemello = pz[-3]
    def seta(r):
        u, v = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; d = trama.tela(r, '#EFE7D6', .0014, usura=.05, col2='#DED2BB', nuvole=.08, filo=.04); W, H = AP * 2 * .27, R1 - R0; k = np.abs(((u * NP) % 1) - .5) * 2; d['c'] = d['c'] * (.80 + .22 * k)[..., None]
        ro = liscio(.55, .05, v); d['c'] = mix(d['c'], d['c'] * hx('#E08A6C') / hx('#EFE7D6'), ro * .75); D = simboli.gru(); g = np.zeros_like(u)
        for x, y, w, a in ((.50, .50, .30, 0.), (.235, .46, .19, .5), (.765, .46, .19, -.5)): X, Y = (u - x) * W, (v - y) * H; a_ = X * math.cos(a) + Y * math.sin(a); b_ = -X * math.sin(a) + Y * math.cos(a); g = np.maximum(g, pittura.tavola_su(D, a_ / (w * .62) + .5, b_ / (w * .62) + .5))
        d = pittura.filo_(d, r, g, '#B8432F'); b = v * H; f = liscio(.036, .0352, b); co = trama.tela(r, '#B04A3A', .0014, usura=.1, col2='#87352A'); d = pittura.su(d, co, f); d = pittura.filo_(d, r, np.maximum(pittura.onde_(u * W, .030 - b, .030, .017), np.clip(1.4 - np.abs(b - .0345) / .0014, 0, 1))); d = pittura.su(d, pittura.met(r, .6 + 0 * u, .0004, .72), liscio(.0042, .0036, b)); d['r'] = np.clip(d['r'] - .10, .3, 1); return d
    def ottone(r): t = r.p.Amap['tav'][..., 1]; return pittura.met(r, .62 + .10 * np.cos(t * 2 * PI * (9 if r.p.nome.startswith('guardia') else 2)), .0012, .66, contr=.4)
    def stecca_(r): d = trama.cuoio(r, '#6B3A26', .4, .5); return d
    pittura.MAT.update(seta=seta, ottone=ottone, stecca=stecca_, manico_m=manico_m); return pz, None, [('base_lama', (0, 0, Z0 + .12)), ('punta_lama', (0, 0, Z0 + R1))]
def manico_m(r):
    d = trama.cuoio(r, '#8E3528', .4, .5); a = np.abs((((r.V + r.U * .6) / .020) % 1) - .5) * .020; f = liscio(.0030, .0022, a); k = pittura.met(r, .7 + 0 * r.U, .0, .62)
    for q in 'chrm': d[q] = mix(d[q], k[q], f) if q == 'c' else d[q] * (1 - f) + k[q] * f
    d['h'] = d['h'] + f * .0012; return d
# ------------------------------------------------------------------ campana
def campana():
    """Campana rituale da una mano sola: manico corto, giogo a lira, la campana in mezzo."""
    def raccogli(p): p.v = p.v * (V(1, 1, .9) if p.nome == 'presa' else .9)
    pz = []; T = cucito.tornio; z = np.linspace(-.165, .300, 12); r = .0140 + .0012 * np.cos((z + .165) / .465 * 2 * PI); a = tubo('asta', np.stack([0 * z, 0 * z, z], 1), r, 'legno', ns=10, dens=.9, angolo=60); pz.append(a)
    zz = np.linspace(-.100, .10, 9); pz.append(tubo('presa', np.stack([0 * zz, 0 * zz, zz], 1), .0166 - .001 * np.cos(np.linspace(0, 2 * PI, 9)), 'manico_m', ns=10, dens=1.0))
    pz.append(T('puntale', V(0, 0, -.150), V(0, 0, -1), [(-.030, .0155), (-.026, .0195), (.0, .0190), (.010, .0245), (.022, .0225), (.050, .013), (.105, .0006)], 'ottone', 12))
    A = [T(f'anello{i}', V(0, 0, q), V(0, 0, 1), [(-.013, .0150), (-.010, .0205), (.0, .0225), (.010, .0205), (.013, .0150)], 'ottone', 12) for i, q in enumerate((-.112, .112, .225))]; pz += A
    for b in A[1:]: b.gemello = A[0]
    ZC = .560; pz.append(T('collo', V(0, 0, .275), V(0, 0, 1), [(-.02, .0155), (-.015, .024), (.0, .027), (.018, .022), (.040, .030), (.056, .022), (.064, .010)], 'ottone', 14))
    # giogo a lira: due bracci larghi che salgono e si chiudono in due punte
    q = np.linspace(0, 1, 23); an = (-.5 + 1.36 * q) * PI; R_ = .165 * (1 - .10 * q ** 2); X, Z = np.cos(an) * R_, ZC + np.sin(an) * R_ * 1.22; X[0] = 0; X = X + .012 * np.sin(q * PI) ; P = np.stack([X, 0 * X, Z], 1); P[0] = V(0, 0, ZC - .201); w = .024 * np.sin(np.clip(.22 + q * .77, 0, 1) * PI) ** .8 + .0008; g = tubo('giogo_l', P, w, 'giogo', ns=9, schiaccia=.52, su=(0, 1, 0), dens=1.3, angolo=45); g.att['tav'] = np.stack([np.tile(np.linspace(0, 1, len(g.v) // 23), 23), np.repeat(q, len(g.v) // 23)], 1) if len(g.v) % 23 == 0 else np.stack([0 * g.v[:, 0], np.linspace(0, 1, len(g.v))], 1); pz.append(g); m = g.specchia('giogo_r'); m.gemello = g; pz.append(m)
    x = np.linspace(-.150, .150, 11); pz.append(tubo('traversa', np.stack([x, 0 * x, ZC + .118 - .030 * (1 - (x / .150) ** 2)], 1), .0088 + .004 * np.exp(-(x / .03) ** 2), 'ottone_l', ns=8, dens=1.1))
    top = ZC + .088; C = T('campana', V(0, 0, top), V(0, 0, -1), [(-.004, .006), (.004, .010), (.010, .012), (.016, .034), (.026, .050), (.042, .058), (.070, .061), (.100, .064), (.128, .072), (.150, .086), (.160, .0945), (.166, .0955), (.168, .0900), (.160, .0850), (.140, .070), (.060, .054), (.030, .040), (.024, .001)], 'bronzo_c', 20, dens=1.9); pz.append(C)
    pz.append(T('batacchio', V(0, 0, top - .060), V(0, 0, -1), [(0, .004), (.080, .0045), (.092, .012), (.106, .0185), (.120, .016), (.130, .008), (.134, .0006)], 'ottone', 10)); pz.append(T('gemma', V(0, 0, ZC + .204), V(0, 0, 1), [(-.026, .001), (-.018, .012), (.0, .019), (.022, .010), (.046, .0006)], 'gemma', 8))
    for i, s in enumerate((-1, 1)):      # due campanelle ai lati del giogo
        o = V(s * .172, 0, ZC - .035); F = np.stack([o, o - V(0, 0, .020), o - V(0, 0, .040)]); pz.append(tubo(f'filo{i}', F, .0022, 'cordone', ns=5, dens=.8)); pz.append(cucito.campanella(f'camp{i}', F[-1] - V(0, 0, .017), .0165))
    pz[-1].gemello = pz[-3]; pz[-2].gemello = pz[-4]
    for i, (s, l) in enumerate(((1, .19), (-1, .15))):      # nastri corti annodati sotto il giogo
        q = np.linspace(0, 1, 12); G = np.stack([np.stack([s * (.018 + .030 * np.sin(q * 2.2)) + k * (.012 + .006 * q), .012 * s * np.sin(q * 5 + i) + 0 * q, .270 - q * l], -1) for k in (-1, 0, 1)], 1); p = griglia(f'nastro{i}', G, 'nastro_c', dens=1.0, angolo=80); orienta(p, np.tile(V(0, -1, 0), (len(p.v), 1))); p.att['tav'] = np.stack([np.tile([0, .5, 1], 12), np.repeat(q, 3)], 1); pz += [doppio(p, .0016)]
    t_ = lambda r: (r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1])
    def bronzo(r):
        u, v = t_(r); q = v * 17; H = .52 + .24 * np.clip(1.3 - np.abs(((v * 26) % 1) - .5) / .2, 0, 1) * ((v > .22) & (v < .30) | (v > .52) & (v < .58)); D = simboli.corolla(); U = ((u * 6) % 1); f = pittura.tavola_su(D, U, (v - .32) / .17); o = pittura.onde_(u * .56, (.70 - v) * .30, .0467, .026) * (v > .58) * (v < .74); H = np.maximum(H, .52 + .42 * f + .40 * o); d = pittura.met(r, H, .0030, .62, contr=.55); s = liscio(.80, .86, v); d['c'] = d['c'] * (1 - .62 * s)[..., None]; return d
    def giogo(r): u, v = t_(r); H = .62 - .22 * np.clip(1.3 - np.abs(((v * 9) % 1) - .5) / .05, 0, 1) + .08 * np.cos(u * 4 * PI); return pittura.met(r, H, .0016, .66, contr=.45)
    def ottone(r): u, v = t_(r); return pittura.met(r, .62 + .12 * np.cos(v * 4 * PI), .0010, .66, contr=.4)
    def legno(r):
        d = trama.cuoio(r, '#5A3222', .5, .55); s = np.sin(r.U * 900 + 6 * r.n(.05, 3)); d['c'] = d['c'] * (.92 + .10 * s)[..., None]; e = np.abs((r.V if r.H > r.W else r.U) % .17 - .085); return d
    def gemma(r): v = r.n(.02, 2); z = np.zeros_like(r.U); return dict(c=mix(r.pieno('#B8361F'), r.pieno('#FFB37A'), np.clip(r.p.Amap['tav'][..., 1] * 1.1 - .2 + .3 * v, 0, 1)), h=z, r=z + .22, m=z)
    def nastro_(r):
        v = r.p.Amap['tav'][..., 1]; d = trama.tela(r, '#B04A3A', .0014, usura=.1, col2='#87352A'); k = np.abs(r.p.Amap['tav'][..., 0] - .5) * 2; return pittura.filo_(d, r, np.clip(1.4 - np.abs(k - .74) / .08, 0, 1))
    pittura.MAT.update(ottone=ottone, ottone_l=lambda r: pittura.met(r, .55 + 0 * r.U, .0, .60), bronzo_c=bronzo, giogo=giogo, legno=legno, manico_m=manico_m, gemma=gemma, nastro_c=nastro_); return pz, raccogli, [('base_lama', (0, 0, .27)), ('punta_lama', (0, 0, (ZC + .27) * .90))]
if __name__ == '__main__':
    os.makedirs(lav, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); pz, dopo, nodi = dict(spada_luna=spada, ventaglio=ventaglio, campana=campana)[NOME]()
    for p in pz: p.pesi = {'x': np.ones(len(p.v))}
    print(NOME, 'triangoli', sum(len(q) - 2 for p in pz for q in p.f)); print('densità', impacchetta(pz, lato) / 100); rg.rasterizza(pz, lato); C, N, ORM, A = rg.dipingi(pz, None, lato)
    if dopo: [dopo(p) for p in pz]
    im = rg.imm(NOME + '_bc', C, lav, True), rg.imm(NOME + '_n', N * .5 + .5, lav, False), rg.imm(NOME + '_orm', ORM, lav, False); m = rg.materiale(NOME, *im, False); ob = rg.mesh(NOME, pz, lato, None, [m, m]); ob.modifiers.clear(); ob.vertex_groups.clear()
    while len(ob.data.uv_layers) > 1: ob.data.uv_layers.remove(ob.data.uv_layers[1])
    for n, p in nodi: e = bpy.data.objects.new(n, None); e.location = p; bpy.context.scene.collection.objects.link(e); e.parent = ob
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(lav, NOME + '.blend')); bpy.ops.export_scene.gltf(filepath=os.path.join(lav, NOME + '.glb'), export_format='GLB', export_yup=True, export_apply=False, export_animations=False, export_image_format='AUTO')
