"""Ricetta dello spadone del Guerriero: sorella maggiore della sciabola (stesso acciaio velato, stesso intreccio scavato, stesso bronzo), ma da due mani:
lama larga e pesante, radice stretta fasciata di cuoio con due becchi di parata, guardia larga, impugnatura lunga, pomolo da contrappeso.
Origine nel pugno destro, lama verso +Z, filo verso +X. Il pugno sinistro sta ELSA metri più in basso.
Uso: python -I ricetta.py <cartella di lavoro> [lato]     poi node finisci.mjs <cartella di lavoro>"""
import os, sys, math, importlib.util
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(QUI, '../../personaggi/guerriero'))
import bpy
import numpy as np
from geo import *
import disegni, trama, scultura, pittura, ricetta as rg
from trama import hx, mix
_s = importlib.util.spec_from_file_location('sciabola', os.path.join(QUI, '../sciabola/ricetta.py')); sc = importlib.util.module_from_spec(_s); _s.loader.exec_module(sc)
ELSA = .165; GUARDIA = .118; RADICE = .150      # la radice è il tratto stretto e non affilato sopra la guardia
# contorno: (verso il filo, lungo la lama dalla guardia), metri
dorso = V([-.050, 0], [-.050, RADICE - .012], [-.066, RADICE + .030], [-.071, .42], [-.070, .74], [-.066, .980], [-.092, 1.012], [-.101, 1.075], [-.104, 1.150], [-.104, 1.230], [-.100, 1.330])
filo = V([.050, 0], [.050, RADICE - .012], [.066, RADICE + .030], [.076, .42], [.086, .74], [.094, .94], [.096, 1.03], [.086, 1.11], [.056, 1.19], [.004, 1.26], [-.100, 1.330])
PUNTA = 1.330; TACCA = .980
def _denso(T, a, b, n=26): q = curva([(x, z, 0) for x, z in T[a:b]], n); return np.vstack([T[:a], q[:, :2], T[b:]])
dorso, filo = _denso(dorso, 6, 11), _denso(filo, 4, 11)
TACCA_FINE = 1.012
bordi = lambda s, L: (np.minimum(np.interp(s, [0, RADICE, .6, 1.0, PUNTA - .16, PUNTA], [.012, .021, .023, .029, .024, .0]), L * .3), np.minimum(np.interp(s, [0, RADICE, .6, 1.0, PUNTA - .12, PUNTA], [.012, .030, .036, .046, .036, .0]), L * .4))
def lama(passi):
    n1, n2 = passi; s = np.unique(np.concatenate([[.012, RADICE - .012, RADICE + .008, RADICE + .030], np.linspace(RADICE + .06, TACCA - .012, n1), [TACCA, 1.012], np.linspace(1.03, PUNTA - .03, n2), [PUNTA - .012, PUNTA]]))
    a = np.interp(s, dorso[:, 1], dorso[:, 0]); b = np.interp(s, filo[:, 1], filo[:, 0]); L = b - a; bd, bf = bordi(s, L); sp = np.interp(s, [0, .5, 1.0, PUNTA], [.0098, .0082, .0060, .0004]); tz = np.interp(s, [RADICE - .012, RADICE + .030], [.0050, .0004])
    righe = [(a, np.interp(s, [0, RADICE, 1.0, PUNTA], [.0052, .0030, .0022, .0002])), (a + bd, sp), (a + bd + .0014, sp - .0014), ((a + bd + b - bf) / 2, sp - .0004), (b - bf - .0014, sp - .0014), (b - bf, sp), (b, tz)]
    out = []
    for lato in (1, -1):
        G = np.stack([np.stack([x, -lato * np.minimum(y, sp + 1e-4), s + GUARDIA], -1) for x, y in righe], 1); uv = np.stack([np.stack([s, x + .11], -1) for x, _ in righe], 1)
        p = griglia('lama' + str(lato), G, 'lama', uv=uv, dens=1.0, angolo=22); orienta(p, np.repeat([[0, -lato, 0]], len(p.v), 0)); out.append(p)
    out[1].gemello = out[0]; y0 = righe[0][1]; d = np.stack([np.stack([a, k * y0, s + GUARDIA], -1) for k in (-1, 1)], 1); c = griglia('costa', d, 'costa', dens=.7, angolo=30); orienta(c, np.repeat([[-1, 0, 0]], len(c.v), 0)); c.uv = c.uv[:, ::-1].copy(); return out + [c]
def _becchi():
    """Due becchi di parata in bronzo alla fine della radice: un colletto che abbraccia la lama e due artigli piegati verso la punta."""
    c = scultura.Creta(380, 1.0, .62); k = c.corda
    k([(-.40, -.22), (.0, -.34), (.40, -.22)], .20, .20, .26, .20, spig=.35); k([(-.36, .02), (0, -.10), (.36, .02)], .07, .07, .40, spig=.6, liscia=False)
    k([(.34, -.20), (.74, -.10), (.98, .44)], .22, .012, .30, .14, spig=.45); k([(.46, -.14), (.72, .0), (.90, .34)], .070, .010, .40, .20, spig=.6)
    c.massa(0, -.24, .13, .13, .44, forma=1.2); c.massa(0, -.24, .055, .055, .58, k=.01); return dict(h=trama.sfoca(c.h, .006 * c.p), m=c.m)
def costruisci(liv=0):
    """liv: 0 da vicino, 1 a media distanza, 2 da lontano. Stesse parti e stesso posto sulla tavola dei colori: cambia solo la fittezza."""
    g, t, ns, pas = (((27, 15), 13, 10, (11, 14)), ((15, 9), 7, 7, (5, 7)), ((9, 5), 3, 5, (2, 4)))[liv]; pz = lama(pas)
    pz += sc.scatola('guardia', _TAV['guardia'], .290, .128, .0, GUARDIA + .010, *g, .050, 'guardia')
    pz += sc.scatola('becchi', _TAV['becchi'], .250, .100, .0, GUARDIA + RADICE + .010, *g, .034, 'guardia')
    pz += sc.scatola('pomolo', _TAV['pomolo'], .100, .100, 0, -.318, g[1] + 2, g[1] + 2, .052, 'guardia')
    z = np.linspace(-.275, .098, t); u = (z - z[0]) / (z[-1] - z[0]); r = .0158 + .0016 * np.sin(u * math.pi) + .0016 * np.exp(-((z + .083) / .012) ** 2); pz.append(tubo('manico', np.stack([0 * z, 0 * z, z], 1), r, 'manico', ns=ns, schiaccia=.80, su=(1, 0, 0), dens=1.1))
    # radice fasciata: cuoio stretto sulla lama, tra la guardia e i becchi
    for i, zz in enumerate((-.272, .096)): pz.append(tubo(f'anello{i}', np.stack([[0, 0, zz + k] for k in ((-.011, -.008, 0, .008, .011) if liv < 2 else (-.011, 0, .011))]), [.016, .0215, .0225, .0215, .016] if liv < 2 else [.018, .0225, .018], 'oro', ns=ns, schiaccia=.85, su=(1, 0, 0)))
    pz[-1].gemello = pz[-2]
    for p in pz: p.pesi = {'x': np.ones(len(p.v))}; p.dens = 1.25 if p.mat == 'guardia' else p.dens
    return pz
def _acciaio(r):
    """Lo stesso acciaio e lo stesso intreccio della sciabola, con nastri più larghi e passo più lungo."""
    P = r.P; ax, sz = P[..., 0], P[..., 2] - GUARDIA; I = lambda T: np.interp(sz, T[:, 1], T[:, 0]); a, b = I(dorso), I(filo); L = b - a
    bd, bf = bordi(sz, L); w_ = b - bf - a - bd
    lun = trama.ridim(np.random.RandomState(2).rand(max(8, int(r.H / .0009)), 30), r.h, r.w); mac, gra = r.n(.045, 4), trama.graffi(r.h, r.w, int(r.W * r.H * 3500), .05 * r.ppm, s=7); ob_ = sz * .92 + ax * .9; vel = np.interp(ob_ * 26 + 3 * r.n(.09, 2), np.arange(60), np.random.RandomState(6).rand(60)); t = np.clip(.46 + .10 * (lun - .5) + .55 * (mac - .5) + .42 * (vel - .5) + .10 * gra, 0, 1)      # velature oblique, come acciaio passato alla pietra
    rampa = lambda t, P: np.stack([np.interp(t, np.linspace(0, 1, len(P)), [hx(k)[i] for k in P]) for i in range(3)], -1); d = dict(c=rampa(t, ('#4A4540', '#827B73', '#A59E95', '#C4BCB0')), h=lun * .00010 - gra * .00012 + (mac - .5) * .0004, r=np.clip(.30 + .20 * (1 - t) + .08 * r.n(.02, 3), .28, .8), m=np.full(ax.shape, .88))
    fondo = PUNTA - .120; campo = liscio(0, .0014, ax - a - bd) * liscio(0, .0014, b - bf - ax) * liscio(fondo + .02, fondo + .012, sz + .25 * np.abs(ax - (a + bd + w_ / 2))) * liscio(RADICE + .034, RADICE + .042, sz); k = trama.cuoio(r, '#574E46', .5, .62)
    d['c'] = mix(d['c'], k['c'], campo); d['h'] = d['h'] * (1 - campo) + (k['h'] * .5 - .0012) * campo; d['r'] = d['r'] * (1 - campo) + .60 * campo; d['m'] = d['m'] * (1 - campo) + .25 * campo
    # intreccio inciso a mano: tre nastri scuri che si scavalcano con il filo d'oro consumato sui margini; passo, larghezza e mezzeria non sono mai uguali. Foglie a punta ai lati
    fr = np.clip((sz - RADICE - .055) / (fondo - RADICE - .075), 0, 1); m_, l_ = a + bd + w_ / 2, w_ / 2; amp = l_ * .44 * np.interp(fr, [0, .06, .55, .85, 1], [.5, 1, 1.05, .8, .05]); PI2 = 2 * math.pi; q = sz + .006 * np.sin(PI2 * sz / .33) + .016 * (r.n(.075, 2) - .5) + .005 * (r.n(.018, 2) - .5); lb = np.interp(fr, [0, .5, 1], [.0066, .0074, .0034]) * (.55 + .9 * r.n(.022, 2)); m_ = m_ + .010 * (r.n(.060, 2) - .5) + .0022 * (r.n(.012, 2) - .5); H = np.zeros_like(sz); oro_ = np.zeros_like(sz); dentro = (sz > RADICE + .046) & (sz < fondo - .010)
    def nastro_(y, dy, alto, largo):
        """Nastro bombato lungo y(q): dy è la pendenza, alto l'altezza del suo dorso (chi è più alto passa sopra)."""
        nonlocal H, oro_
        e = np.abs(ax - m_ - y) / np.sqrt(1 + dy ** 2) / largo; k = (e < 1) & dentro; h = alto * (.55 + .45 * np.sqrt(np.clip(1 - e ** 2, 0, 1))); su = k & (h > H); H = np.where(su, h, H); oro_ = np.where(su, np.maximum(np.clip(1 - np.abs(e - .80) / .22, 0, 1), .30 * np.clip(1 - e / .18, 0, 1)), oro_)
    G_ = lambda t: np.gradient(t, axis=0) / np.maximum(np.abs(np.gradient(sz, axis=0)), 1e-9)
    passo = .168
    for i in range(3): fa = PI2 * q / passo + i * PI2 / 3; y = amp * (np.sin(fa) + .16 * np.sin(2.3 * fa + i)); nastro_(y, np.clip(PI2 / passo * amp * np.cos(fa), -2, 2), .72 + .28 * np.cos(2 * fa + .5), lb)
    for i in range(int((fondo - RADICE) * .80 / (passo / 2))):      # occhielli e foglie negli spazi tra i nastri
        q0 = RADICE + .085 + i * passo / 2; v = 1 if i % 2 else -1; i0 = float(np.interp(q0, sz[:, sz.shape[1] // 2], amp[:, amp.shape[1] // 2])); u_, w2 = sz - q0, (ax - m_) * v - i0 * .95
        e = np.abs(np.hypot(u_ / 1.5, w2) - .0088) / .0034; k = (e < 1) & (H < .5) & dentro; H = np.where(k, np.maximum(H, .5 * np.sqrt(np.clip(1 - e ** 2, 0, 1))), H); oro_ = np.where(k, np.maximum(oro_, np.clip(1 - e, 0, 1) * .8), oro_)
        fo_ = np.clip(1 - np.abs(w2 - .006 - (u_ - .006) * .55) / (.0050 * np.clip(1 - np.abs(u_ - .023) / .023, 0, 1) + 1e-6), 0, 1); k = (fo_ > 0) & (H < .35) & dentro; H = np.where(k, np.maximum(H, .42 * np.sqrt(fo_)), H); oro_ = np.where(k, np.maximum(oro_, np.clip(1 - np.abs(fo_ - .25) / .25, 0, 1) * .7), oro_)
    H, oro_ = trama.sfoca(H, .6) * campo, trama.sfoca(oro_, .6) * campo; us = np.clip(r.n(.012, 3) * 2.4 - .45, .25, 1); cav = np.clip((trama.sfoca(H, .004 * r.ppm) - H) * 2, 0, 1); c_ = mix(hx('#1E1610') * np.ones(3), hx('#3A2918'), np.clip(H * 1.1 - .2, 0, 1) * (.4 + .6 * us)); ro_ = oro_ * np.clip(r.n(.016, 3) * 3 - .75, .08, 1); c_ = mix(c_, hx('#A07C4C'), ro_); c_ = mix(c_, hx('#DCC69C'), np.clip(ro_ * 2 - 1.2, 0, 1) * .7); g = np.clip(H * 5, 0, 1); d['c'] = d['c'] * (1 - .6 * cav * (1 - g))[..., None]
    d['c'] = mix(d['c'], c_, g); d['h'] = d['h'] + H * .0042; d['r'] = d['r'] * (1 - g) + (.64 - .16 * oro_) * g; d['m'] = d['m'] * (1 - g) + (.30 + .35 * oro_) * g
    # cornici del campo, filo affilato, tacca del dorso
    lin = np.maximum(np.clip(1.3 - np.abs(ax - a - bd) / .0012, 0, 1), np.clip(1.3 - np.abs(b - bf - ax) / .0012, 0, 1)) * (sz < fondo + .03); d['h'] = d['h'] + lin * .0008; d['c'] = mix(d['c'], hx('#B8AFA2'), lin * .5); d['m'] = np.maximum(d['m'], lin * .9); fi = np.maximum(liscio(.0070, .0010, b - ax), .7 * liscio(.0026, .0004, ax - a)); d['c'] = mix(d['c'], hx('#D2CABE'), fi * .75); d['r'] = d['r'] - .12 * fi; tac = np.clip(1 - np.abs(sz - TACCA_FINE + (ax - a) * .25) / .0012, 0, 1) * (1 - campo); d['c'] = d['c'] * (1 - .65 * tac)[..., None]; pia = liscio(.030, 0, sz - TACCA_FINE + (ax - a) * .25) * (sz > TACCA_FINE - (ax - a) * .25) * (1 - campo) * (ax < m_); d['c'] = d['c'] * (1 + .30 * pia)[..., None]; d['h'] = d['h'] - tac * .0010 - pia * .0012; return d
def d_lama(r):
    """Il campo inciso e l'acciaio sono quelli della sciabola; sopra, la radice stretta è fasciata di cuoio rosso scuro con fili d'oro consumati."""
    d = _acciaio(r); P = r.P; ax, sz = P[..., 0], P[..., 2] - GUARDIA; w = liscio(RADICE + .004, RADICE - .004, sz)
    a = np.abs((((sz + ax * .30) / .0165) % 1) - .5) * 2; k = trama.cuoio(r, '#45150F', .45, .55); giro = np.sqrt(np.clip(1 - a ** 2, 0, 1)); solco = liscio(.80, .98, a)
    c = k['c'] * (.55 + .50 * giro)[..., None]; c = mix(c, hx('#150D0A'), solco * .8); fo = np.clip(1 - np.abs(a - .52) / .10, 0, 1) * np.clip(r.n(.012, 3) * 3 - .9, 0, 1); c = mix(c, hx('#A07C4C'), fo * .7)
    d['c'] = mix(d['c'], c, w); d['h'] = d['h'] * (1 - w) + (k['h'] + giro * .0022) * w; d['r'] = d['r'] * (1 - w) + (k['r'] - .15 * fo) * w; d['m'] = d['m'] * (1 - w) + (.05 + .5 * fo) * w; return d
def disponi(pz, lato, margine=6):
    """La lama per tutta la larghezza, il resto in file sotto. Ritorna pixel per metro e righe usate."""
    pp = [p for p in pz if p.gemello is None]
    for p in pp: p.uv = p.uv - p.uv.min(0); p.dim = np.maximum(p.uv.max(0), 1e-3)
    k = (lato - 2 * margine - 1) / max(p.dim[0] for p in pp); x = y = alta = 0
    for p in sorted(pp, key=lambda p: (p.dim[0] <= 1, -p.dim[1] * p.dens)):
        w, h = [max(4, math.ceil(v * p.dens * k)) + 2 * margine for v in (p.dim if p.dim[0] <= 1 else p.dim / p.dens)]
        if x + w > lato: x, y, alta = 0, y + alta, 0
        p.rett = (x + margine, y + margine, w - 2 * margine, h - 2 * margine); p.ppm = k * (p.dens if p.dim[0] <= 1 else 1); x += w; alta = max(alta, h)
    for p in pz:
        if p.gemello is not None: p.rett, p.ppm = p.gemello.rett, p.gemello.ppm; p.uv = p.uv - p.uv.min(0)
    return k, y + alta
def riusa(q, capo):
    """Un livello più leggero sta sugli stessi pixel di quello da vicino: stesso rettangolo, stessa origine."""
    m = {p.nome: p for p in capo}
    for p in q:
        c = m[p.nome]; d = c.dim if c.gemello is None else c.gemello.dim; u0 = c.uv0; p.gemello = c.gemello or c; p.rett, p.ppm = c.rett, c.ppm
        p.uv = (p.uv - p.uv.min(0)) / np.maximum(np.ptp(p.uv, axis=0), 1e-6) * d if p.mat in ('manico', 'oro', 'costa') else p.uv - u0
if __name__ == '__main__':
    lav, lato = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 2048; os.makedirs(lav, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True)
    _TAV = dict(guardia=sc._guardia(), becchi=_becchi(), pomolo=sc._pomolo())
    for n in ('guardia', 'manico', 'costa'): setattr(trama, 'd_' + n, getattr(sc, 'd_' + n))
    trama.d_lama = d_lama; livelli = [costruisci(i) for i in range(3)]; pz = livelli[0]; u0, v0 = pz[0].uv.min(0); trama.R.u0, trama.R.v0 = float(u0), float(v0 - .1)
    for p in pz: p.uv0 = p.uv.min(0)
    alto = lato // 2; k, fondo_ = disponi(pz, lato); print('pixel per metro', round(k), 'righe usate', fondo_, 'su', alto); assert fondo_ + 4 < alto
    rg.rasterizza(pz, lato); C, N, ORM, A = rg.dipingi(pz, None, lato); C, N, ORM = C[:alto], N[:alto], ORM[:alto]       # la tavola è larga il doppio di quanto è alta
    im = rg.imm('spadone_bc', C, lav, True), rg.imm('spadone_n', N * .5 + .5, lav, False), rg.imm('spadone_orm', ORM, lav, False); m = rg.materiale('spadone', *im, False)
    for i, q in enumerate(livelli):
        if i: riusa(q, pz)
        ob = rg.mesh('spadone' if not i else f'spadone_l{i}', q, lato, None, [m, m]); ob.modifiers.clear(); ob.vertex_groups.clear(); print('livello', i, 'triangoli', sum(len(x) - 2 for p in q for x in p.f))
        while len(ob.data.uv_layers) > 1: ob.data.uv_layers.remove(ob.data.uv_layers[1])
        l = ob.data.uv_layers[0].data; w = np.zeros(len(l) * 2, np.float32); l.foreach_get('uv', w); w[1::2] = 1 - (1 - w[1::2]) * 2; l.foreach_set('uv', w)
        if not i: capo = ob
        else: ob.parent = capo
    for n, z in (('base_lama', GUARDIA + RADICE + .03), ('punta_lama', GUARDIA + PUNTA - .02)): e = bpy.data.objects.new(n, None); e.location = (float(np.interp(z - GUARDIA, filo[:, 1], filo[:, 0])) * .5, 0, z); bpy.context.scene.collection.objects.link(e); e.parent = capo
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.abspath(lav), 'spadone.blend'))
    bpy.ops.export_scene.gltf(filepath=os.path.join(os.path.abspath(lav), 'spadone.glb'), export_format='GLB', export_yup=True, export_apply=False, export_animations=False, export_image_format='AUTO')
