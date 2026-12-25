"""Ricetta dei pugnali del Ninja: lama corta che si allarga verso la punta come un'ala, acciaio freddo con una penna incisa, guardia a rondine d'argento brunito, manico fasciato verde acqua, pomolo ad anello.
Un ferro solo per le due mani: nella destra la lama esce dal lato del pollice, nella sinistra dal lato del mignolo (presa rovesciata), e il gioco lo gira da sé.
Origine nel pugno, lama verso +Z, filo verso +X. Uso: python -I ricetta.py <cartella di lavoro> [larghezza]     poi node finisci.mjs <cartella di lavoro>"""
import os, sys, math, importlib.util
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(QUI, '../../personaggi/guerriero'))
import bpy
import numpy as np
from geo import *
import disegni, trama, scultura, pittura, ricetta as rg
from trama import hx, mix
def _mod(n, f): s = importlib.util.spec_from_file_location(n, os.path.join(QUI, f)); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
sc, sp_ = _mod('sciabola', '../sciabola/ricetta.py'), _mod('spadone', '../spadone/ricetta.py')
pittura.RAMPE['argento'] = ('#090A0A', '#23282A', '#5A6362', '#A0A5A2'); pittura.ARGENTO['argento'] = '#E2E6E2'      # lo stesso argento brunito degli abiti (personaggi/ninja/pittura.py)
GUARDIA, PUNTA = .064, .395
K = PUNTA / .350      # la forma è disegnata su 35 cm; dalla visuale di gioco la lama si perdeva dietro il corpo: il 13% più lunga, larga uguale
def _c(P, n=30): q = curva([(x, z * K, 0) for x, z in P], n); return q[:, :2]
# contorno (verso il filo, lungo la lama dalla guardia): il dorso rientra e poi si slancia, il filo ha la pancia alta
dorso = _c([(-.0165, 0), (-.0150, .060), (-.0120, .130), (-.0125, .200), (-.0205, .270), (-.0370, .325), (-.0480, .350)])
filo = _c([(.0165, 0), (.0150, .040), (.0170, .100), (.0240, .170), (.0270, .225), (.0200, .280), (-.0060, .325), (-.0480, .350)])
bordi = lambda s, L: (np.minimum(np.interp(s, [0, .2, PUNTA - .05, PUNTA], [.0060, .0075, .0080, 0]), L * .3), np.minimum(np.interp(s, [0, .1, .22, PUNTA - .05, PUNTA], [.0085, .0110, .0150, .0130, 0]), L * .42))
def lama(n):
    s = np.concatenate([np.linspace(.006, PUNTA - .030, n), [PUNTA - .016, PUNTA - .006, PUNTA]]); a, b = np.interp(s, dorso[:, 1], dorso[:, 0]), np.interp(s, filo[:, 1], filo[:, 0]); L = b - a; bd, bf = bordi(s, L); sp = np.interp(s, [0, .22, PUNTA], [.0042, .0034, .0003])
    righe = [(a, np.interp(s, [0, PUNTA], [.0022, .0002])), (a + bd, sp), (a + bd + .0010, sp - .0008), (b - bf - .0010, sp - .0008), (b - bf, sp), (b, .0002 + 0 * s)]; out = []
    for lato in (1, -1):
        G = np.stack([np.stack([x, -lato * np.minimum(y, sp + 1e-4), s + GUARDIA], -1) for x, y in righe], 1); uv = np.stack([np.stack([s, x + .06], -1) for x, _ in righe], 1)
        p = griglia('lama' + str(lato), G, 'lama', uv=uv, dens=1.0, angolo=22); orienta(p, np.repeat([[0, -lato, 0]], len(p.v), 0)); out.append(p)
    out[1].gemello = out[0]; d = np.stack([np.stack([a, k * righe[0][1], s + GUARDIA], -1) for k in (-1, 1)], 1); c = griglia('costa', d, 'costa', dens=.7, angolo=30); orienta(c, np.repeat([[-1, 0, 0]], len(c.v), 0)); c.uv = c.uv[:, ::-1].copy(); return out + [c]
def _rondine():
    """La guardia: una rondine in picchiata. Testa verso la lama, ali a falce che scendono sulle nocche, coda forcuta sul manico."""
    c = scultura.Creta(400, 1.0, .62); k = c.corda
    k([(.06, -.10), (.34, -.26), (.66, -.16), (.97, .30)], .17, .014, .26, .12, spig=.35, rm=.15)
    for i, (x, y) in enumerate([(.36, .10), (.54, .16), (.70, .26)]): k([(.12 + .12 * i, -.06 - .03 * i), (x - .06, y - .14), (x, y)], .060, .010, .24, .12, spig=.5)      # penne maestre
    k([(.10, -.16), (.36, -.31), (.68, -.20), (.95, .27)], .040, .010, .40, .20, spig=.6)
    k([(.0, .16), (.10, .34), (.20, .56)], .090, .010, .26, .12, spig=.4); k([(0, -.44), (0, .0), (0, .26)], .13, .10, .34, .26, spec=False)
    c.massa(0, -.34, .105, .125, .46, forma=1.5); k([(0, -.40), (0, -.60)], .055, .006, .44, .16, spig=.5, spec=False); c.massa(0, -.02, .060, .085, .58, k=.01); return dict(h=trama.sfoca(c.h, .006 * c.p), m=c.m)
def costruisci(liv=0):
    n, g, t, ns, na = ((14, (25, 17), 11, 9, 16), (8, (15, 11), 6, 7, 10), (4, (9, 7), 3, 5, 7))[liv]; pz = lama(n); pz += sc.scatola('guardia', _TAV['guardia'], .122, .076, .0, GUARDIA + .002, *g, .022, 'argento_')
    z = np.linspace(-.062, .056, t); u = (z - z[0]) / (z[-1] - z[0]); r = .0126 + .0022 * np.sin(u * math.pi); pz.append(tubo('manico', np.stack([-.004 * np.sin(u * math.pi), 0 * z, z], 1), r, 'manico', ns=ns, schiaccia=.80, su=(1, 0, 0), dens=1.2))
    a = np.linspace(0, 2 * math.pi, na + 1); A = np.stack([.0165 * np.sin(a), 0 * a, -.0845 - .0165 * np.cos(a)], 1); pz.append(tubo('anello', A, np.full(na + 1, .0046), 'oro', ns=max(4, ns - 3), su=(0, 1, 0), dens=1.0))
    pz.append(tubo('collo', np.stack([[0, 0, q] for q in (-.072, -.068, -.062, -.056)]), [.0075, .0130, .0150, .0128], 'oro', ns=ns, schiaccia=.85, su=(1, 0, 0), dens=1.0))
    for p in pz: p.pesi = {'x': np.ones(len(p.v))}; p.dens = dict(argento_=1.0, oro=.8, manico=.69).get(p.mat, p.dens)
    return pz
def d_lama(r):
    """Acciaio freddo passato alla pietra; al centro, scavata, una penna lunga: rachide d'argento e barbe sottili, con smalto verde acqua consumato in fondo."""
    P = r.P; ax, sz = P[..., 0], P[..., 2] - GUARDIA; I = lambda T: np.interp(sz, T[:, 1], T[:, 0]); a, b = I(dorso), I(filo); L = b - a; bd, bf = bordi(sz, L); w = np.maximum(b - bf - a - bd, 1e-5); m_ = a + bd + w / 2
    lun = trama.ridim(np.random.RandomState(4).rand(max(8, int(r.H / .0007)), 30), r.h, r.w); mac, gra = r.n(.03, 4), trama.graffi(r.h, r.w, int(r.W * r.H * 9000), .025 * r.ppm, s=5); vel = np.interp((sz * .9 + ax) * 60 + 3 * r.n(.05, 2), np.arange(80), np.random.RandomState(9).rand(80)); t = np.clip(.50 + .10 * (lun - .5) + .5 * (mac - .5) + .4 * (vel - .5) + .10 * gra, 0, 1)
    rampa = lambda t, P: np.stack([np.interp(t, np.linspace(0, 1, len(P)), [hx(k)[i] for k in P]) for i in range(3)], -1); d = dict(c=rampa(t, ('#33393B', '#666E6E', '#8D9593', '#B9C0BD')), h=lun * .00006 - gra * .00008 + (mac - .5) * .00025, r=np.clip(.28 + .18 * (1 - t) + .08 * r.n(.012, 3), .26, .8), m=np.full(ax.shape, .88))
    fondo = PUNTA - .060; campo = liscio(0, .0007, ax - a - bd) * liscio(0, .0007, b - bf - ax) * liscio(fondo + .012, fondo + .008, sz + 1.6 * np.abs(ax - m_)) * liscio(.012, .016, sz); v = (ax - m_) / (w / 2); fr = np.clip((sz - .016) / (fondo - .016), 0, 1); apre = np.interp(fr, [0, .15, .7, 1], [.35, .85, .95, .05])
    rac = np.clip(1 - np.abs(v) / .13, 0, 1); q = (sz - np.abs(ax - m_) * 1.5) / .0062; q = q + .35 * (r.n(.02, 2) - .5); ba = np.abs((q % 1) - .5) * 2; barba = np.clip(1 - ba / .62, 0, 1) * (np.abs(v) < apre) * (np.abs(v) > .10); H = trama.sfoca(np.maximum(rac, barba * .55), .5) * campo
    sma = mix(hx('#0B1514') * np.ones(3), hx('#1E6E68'), np.clip(r.n(.02, 3) * 2.2 - .45, 0, 1) * .85); us = np.clip(r.n(.010, 3) * 2.6 - .5, .15, 1); d['c'] = mix(d['c'], sma, campo); d['m'] = d['m'] * (1 - campo) + .20 * campo; d['r'] = d['r'] * (1 - campo) + .42 * campo; d['h'] = d['h'] - .0010 * campo
    k = np.clip(H * 1.5, 0, 1) * us; d['c'] = mix(d['c'], hx('#AEB8B4'), k); d['m'] = d['m'] * (1 - k) + .85 * k; d['r'] = d['r'] * (1 - k) + .36 * k; d['h'] = d['h'] + H * .0011
    lin = np.maximum(np.clip(1.3 - np.abs(ax - a - bd) / .0007, 0, 1), np.clip(1.3 - np.abs(b - bf - ax) / .0007, 0, 1)) * (sz < fondo + .01); d['h'] += lin * .0005; fi = np.maximum(liscio(.0034, .0005, b - ax), .7 * liscio(.0016, .0003, ax - a)); d['c'] = mix(d['c'], hx('#DDE2DF'), fi * .8); d['r'] = d['r'] - .10 * fi; return d
def d_argento_(r):
    H = pittura.tavoletta(r.p.extra['tav'], r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1])[0] if 'tav' in r.p.extra else .5 + .3 * r.n(.006, 2); return pittura.metallo(r, H, .008, 'argento', .60, met=.76, ruv=.40, contr=.7)
d_oro = d_argento_
def d_manico(r):
    """Cordino piatto verde acqua incrociato su pelle scura: restano le losanghe."""
    d = trama.cuoio(r, '#14181A', .4, .5); a = np.abs((((r.V + r.U * .75) / .0165) % 1) - .5) * 2; b = np.abs((((r.V - r.U * .75) / .0165) % 1) - .5) * 2; fa, fb = liscio(.66, .56, a), liscio(.66, .56, b); f = np.maximum(fa, fb); k = trama.cuoio(r, '#1C5C58', .7, .66); tr = np.abs(((r.U / .0011) % 1) - .5) * 2; k['c'] = k['c'] * (.80 + .28 * tr)[..., None]
    for q in 'chrm': d[q] = mix(d[q], k[q], f) if q == 'c' else d[q] * (1 - f) + k[q] * f
    d['c'] = d['c'] * (1 - .45 * liscio(.10, .0, np.abs(a - .66)) * (1 - fb))[..., None]; d['h'] = d['h'] + f * .0011 + np.minimum(fa, fb) * .0005; return d
def disponi(pz, lato, mar):
    """Due file: i pezzi piccoli uno accanto all'altro, poi la lama per tutta la larghezza. Ritorna pixel per metro e righe usate."""
    pp = {p.nome: p for p in pz if p.gemello is None}
    for p in pp.values(): p.uv = p.uv - p.uv.min(0); p.dim = np.maximum(p.uv.max(0), 1e-3)
    k = (lato - 2 * mar - 1) / pp['lama1'].dim[0]; x = y = alta = 0
    for n in ('manico', 'anello', 'guardia1', 'collo', 'lama1', 'costa'):
        p = pp[n]; w, h = [max(4, math.ceil(v * p.dens * k)) + 2 * mar for v in p.dim]
        if x + w > lato: x, y, alta = 0, y + alta, 0
        p.rett = (x + mar, y + mar, w - 2 * mar, h - 2 * mar); p.ppm = k * p.dens; x += w; alta = max(alta, h)
    for p in pz:
        if p.gemello is not None: p.rett, p.ppm = p.gemello.rett, p.gemello.ppm; p.uv = p.uv - p.uv.min(0)
    return k, y + alta
if __name__ == '__main__':
    lav, lato = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 1024; os.makedirs(lav, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); _TAV = dict(guardia=_rondine())
    for n in ('lama', 'argento_', 'oro', 'manico'): [setattr(m_, 'd_' + n, globals()['d_' + n]) for m_ in (trama, pittura)]
    pittura.MAT['oro'] = d_argento_
    trama.d_costa = lambda r: (lambda d: (d['m'].__setitem__(slice(None), .85), d)[1])(trama.ferro(r, '#A9B0AE', .8)); livelli = [costruisci(i) for i in range(3)]; pz = livelli[0]; u0, v0 = pz[0].uv.min(0); trama.R.u0, trama.R.v0 = float(u0), float(v0 - .06)
    for p in pz: p.uv0 = p.uv.min(0)
    alto = lato // 2; k, fondo_ = disponi(pz, lato, 5); print('pixel per metro', round(k), 'righe usate', fondo_, 'su', alto); assert fondo_ + 4 < alto
    rg.rasterizza(pz, lato); C, N, ORM, A = rg.dipingi(pz, None, lato); C, N, ORM = C[:alto], N[:alto], ORM[:alto]; im = rg.imm('pugnale_bc', C, lav, True), rg.imm('pugnale_n', N * .5 + .5, lav, False), rg.imm('pugnale_orm', ORM, lav, False); m = rg.materiale('pugnale', *im, False)
    for i, q in enumerate(livelli):
        if i: sp_.riusa(q, pz)
        ob = rg.mesh('pugnale' if not i else f'pugnale_l{i}', q, lato, None, [m, m]); ob.modifiers.clear(); ob.vertex_groups.clear(); print('livello', i, 'triangoli', sum(len(x) - 2 for p in q for x in p.f))
        while len(ob.data.uv_layers) > 1: ob.data.uv_layers.remove(ob.data.uv_layers[1])
        l = ob.data.uv_layers[0].data; w = np.zeros(len(l) * 2, np.float32); l.foreach_get('uv', w); w[1::2] = 1 - (1 - w[1::2]) * 2; l.foreach_set('uv', w)
        if not i: capo = ob
        else: ob.parent = capo
    for n, z in (('base_lama', GUARDIA + .02), ('punta_lama', GUARDIA + PUNTA - .008)): e = bpy.data.objects.new(n, None); e.location = (float(np.interp(z - GUARDIA, filo[:, 1], filo[:, 0])) * .5, 0, z); bpy.context.scene.collection.objects.link(e); e.parent = capo
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.abspath(lav), 'pugnale.blend')); bpy.ops.export_scene.gltf(filepath=os.path.join(os.path.abspath(lav), 'pugnale.glb'), export_format='GLB', export_yup=True, export_apply=False, export_animations=False, export_image_format='AUTO')
