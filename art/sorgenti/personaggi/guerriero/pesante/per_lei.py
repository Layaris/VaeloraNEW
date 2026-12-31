"""Le armature pesanti sui corpi di donna: quella del Guerriero alla Guerriera, quella del Ninja alla Ninja. I pezzi sono già dipinti e già sistemati sull'immagine: qui si sposta solo la forma, quindi le immagini restano una volta sola per lui e per lei.
Uso: [CHI=ninja_f] python -I per_lei.py <cartella mpfb2> <cartella di lavoro>   (dopo la ricetta di lui, che lascia pezzi.pkl o pezzi_n.pkl)
Busto, falde e gambe seguono la sua pelle con guerriera/adatta.py; le braccia, molto più fini, hanno una regola loro; per ultimo adatta.accorcia. Escono pesante_f (o _nf).blend e corpo_f.bin per finisci.mjs. Se cambia il suo corpo si rilancia."""
import os, sys, pickle, time
QUI = os.path.dirname(os.path.abspath(__file__)); NINJA = os.environ.get('CHI') == 'ninja_f'; F, DA = ('_nf', '_n') if NINJA else ('_f', ''); LEI = os.path.abspath(os.path.join(QUI, '../../ninja_f' if NINJA else '../../guerriera')); sys.path.insert(0, LEI); sys.path.append(QUI); sys.dont_write_bytecode = True
import comune, bpy      # il suo
import numpy as np
from geo import *
import ricetta as rf, adatta
rg = rf.rg
SPALLA = ('pes_spalla', 'pes_disco', 'pes_cupola', 'pes_lama', 'pes_cresta', 'pes_drago', 'pes_corno', 'pes_spina'); BRACCIO = ('pes_fascia', 'pes_guardia', 'pes_uncino', 'pes_gomito')
adatta.RIGIDI = tuple(adatta.RIGIDI) + ('pes_fibb', 'pes_emblema', 'pes_fermaglio', 'pes_borchia', 'pes_fermo')
class Arto:
    """Il braccio come una fila di fette lungo le ossa: centro e raggio, per lui e per lei."""
    def __init__(s, spalla, gomito, polso, lui, lei):
        s.P = np.array([spalla, gomito, polso]); s.T = np.linspace(-.15, 1.95, 43); s.m, s.f = s.fette(lui), s.fette(lei)
    def quota(s, P):
        a, b, c = s.P; u = ((P - a) @ (b - a)) / ((b - a) @ (b - a)); v = ((P - b) @ (c - b)) / ((c - b) @ (c - b)); return np.where(u < 1, u, 1 + np.maximum(v, 0))
    def asse(s, T): a, b, c = s.P; T = np.asarray(T)[..., None]; return np.where(T < 1, a + (b - a) * T, b + (c - b) * (T - 1))
    def fette(s, V_):
        t = s.quota(V_); R = V_ - s.asse(t); C, r = np.zeros((43, 3)), np.zeros(43)
        for i, q in enumerate(s.T): w = np.exp(-((t - q) / .05) ** 2)[:, None] + 1e-9; C[i] = (R * w).sum(0) / w.sum(); r[i] = (np.linalg.norm(R - C[i], axis=1) * w[:, 0]).sum() / w.sum()
        for _ in range(3): C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4; r[1:-1] = (r[:-2] + 2 * r[1:-1] + r[2:]) / 4
        return C, r
    def porta(s, P, resto=.85):
        """Stessa quota, stesso angolo: sulla carne il raggio diventa il suo, quello che sporge rimpicciolisce appena."""
        t = s.quota(P); I = lambda M: np.stack([np.interp(t, s.T, M[:, k]) for k in range(3)], 1); A = s.asse(t); q = P - A - I(s.m[0]); r = np.linalg.norm(q, axis=1); rm, rf_ = np.interp(t, s.T, s.m[1]), np.interp(t, s.T, s.f[1]); return A + I(s.f[0]) + q / np.maximum(r, 1e-6)[:, None] * np.where(r < rm, r * rf_ / rm, rf_ + (r - rm) * resto)[:, None]
def intorno(v, a, largo):
    """Il massimo dei vicini, addolcito: dritto e rovescio della lamiera si muovono insieme."""
    q = ((v[:, None] - v[None]) ** 2).sum(-1); a = np.where(q < largo ** 2 * 2.2, a[None], 0).max(1); w = np.exp(-q / (2 * largo ** 2)); return w @ a / w.sum(1)
def sbuca(p, sotto, marg, forza, giri=3, largo=.020):
    """Se la stoffa o la piastra finisce dentro quello che copre, esce di quel tanto; i vicini la seguono, così non si vede una bozza."""
    for _ in range(giri):
        C, N = vicino(sotto, p.v); d = ((p.v - C) * N).sum(1); s = np.where(np.linalg.norm(p.v - C, axis=1) < .05, np.clip(marg - d, 0, .04), 0) * forza(p.v)
        if s.max() < .0005: break
        p.v = p.v + N * intorno(p.v, s, largo)[:, None] if len(p.v) < 4500 else p.v + N * s[:, None]
def fuori(p, sotto, marg, dire):
    """Come sbuca, ma da fuori verso dentro lungo una direzione: serve sui teli sottili, dove il punto più vicino può essere il rovescio."""
    D = dire(p.v); s = np.zeros(len(p.v))
    for i, (v, d) in enumerate(zip(p.v, D)):
        h = sotto.ray_cast(Vector(v + d * .06), Vector(-d), .06 + marg)
        if h[0] is not None: s[i] = .06 + marg - h[3]
    p.v = p.v + D * intorno(p.v, s, .020)[:, None]
if __name__ == '__main__':
    dati, lav = sys.argv[1], os.path.abspath(sys.argv[2]); t0 = time.time(); D = pickle.load(open(f'{lav}/pezzi{DA}.pkl', 'rb')); pz = D['pezzi']; lato = D['lato']
    bpy.ops.wm.read_factory_settings(use_empty=True); c, ao, vestito, pelle = rf.costruisci(dati); ossa = {b.name: (b.parent.name if b.parent else None, np.array(b.head_local), np.array(b.tail_local)) for b in ao.data.bones}
    lei = next(p for p in pelle if p.nome == 'braccio_l'); LEI_B = (lei.v.copy(), list(lei.f)); lei = LEI_B[0]; a = Arto(ossa['upperarm_l'][1], ossa['lowerarm_l'][1], ossa['hand_l'][1], D['braccio'], lei); print('raggi', [round(float(np.interp(q, a.T, a.f[1]) / np.interp(q, a.T, a.m[1])), 2) for q in (.1, .5, .9, 1.2, 1.6)])
    prima = {p.nome: p.v.copy() for p in vestito}; rf.veste(c, ao, vestito, pelle)
    cu = next(p for p in pz if p.nome == ('pes_spallaa_l' if NINJA else 'pes_cupola_l')).v; Q = a.porta(cu, .92); ca, cb = cu.mean(0), Q.mean(0); X, Y = cu - ca, Q - cb; k = float((X * Y).sum() / (X ** 2).sum()) * (1 if NINJA else .88); print('spallaccio x', round(k, 3)); G = V(1, 1, 1)
    for p in pz:
        p.v0 = p.v.copy(); l = {'_l': 1, '_r': -1}.get(p.nome[-2:], 0); s = V(l or 1, 1, 1)
        if p.nome.startswith(SPALLA): p.v = (cb + (p.v * s - ca) * k) * s
        elif p.nome.startswith(BRACCIO): p.v = a.porta(p.v * s, .60 if 'gomito' in p.nome else .85 if NINJA else .70) * s
        else: adatta.vesti(c.campo, p)
        if p.nome.startswith(('pes_fibbia', 'pes_fibbiad', 'pes_scudetto')) and 'fibbiet' not in p.nome: o = V(p.v[:, 0].mean(), np.sign(p.v[:, 1].mean()) * np.abs(p.v[:, 1]).min(), p.v[:, 2].max()); p.v = o + (p.v - o) * V(.86, .90, .86)      # la belva in proporzione alla sua vita
    for s, l in ((1, '_l'), (-1, '_r')):      # la fascia di cuoio gira attorno al suo braccio vero, un dito fuori
        if NINJA: break
        t = bvh(LEI_B[0] * V(s, 1, 1), [q[::s] for q in LEI_B[1]]); sbuca(next(p for p in pz if p.nome == 'pes_fascia' + l), t, .0045, lambda P: np.ones(len(P)), 4, .030)
    adatta.accorcia(ossa, pz)
    if NINJA:
        import sys as _s; _s.path.append(os.path.join(QUI, '../../ninja/pesante')); import forma_n as forma
        cap = next(p for p in vestito if p.nome == 'cappuccio'); sp = next(p for p in pz if p.nome == 'pes_spilla'); q = prima['cappuccio'][:len(cap.v)] if len(prima['cappuccio']) == len(cap.v) else None; x0 = V(0, -.13, 1.498); k = np.argsort(((q - x0) ** 2).sum(1))[:40]; tc = bvh_pezzi(cap); sp.v = sp.v0 + (cap.v[k] - q[k]).mean(0)
        g = [x[1] - h[0].y for x in sp.v for h in [tc.ray_cast(Vector((x[0], -.6, x[2])), Vector((0, 1, 0)))] if h[0] is not None]; sp.v = sp.v - V(0, np.percentile(g, 96) - .004, 0)      # la rondine si riappoggia sullo scialle, che su di lei cade diverso
        # la rondine della cintura si stende sulla sua fascia: la differenza fra la vita di lui e la sua, addolcita
        fi = next(p for p in pz if p.nome == 'pes_fibbia'); cin = [p for p in vestito if p.nome.startswith(('fascia', 'cordone'))]; z0 = fi.v0[:, 2].mean(); X = (fi.v0 - V(0, 0, z0)) * V(.92, 1, .92); dz = fi.v[:, 2].mean() - z0
        class Suo: pass
        def davanti(pezzi, P): t = bvh_pezzi(*pezzi); y = [t.ray_cast(Vector((x[0], -.6, x[2])), Vector((0, 1, 0)))[0] for x in P]; return np.array([h.y if h is not None else np.nan for h in y])
        suoi = []
        for p in cin: q = Suo(); q.v, q.f = prima[p.nome], p.f; suoi.append(q)
        d = davanti(cin, X + V(0, 0, z0 + dz)) - davanti(suoi, fi.v0); ok = ~np.isnan(d); w = np.exp(-((X[:, None] - X[None][:, ok]) ** 2)[..., ::2].sum(-1) / (2 * .018 ** 2)); fi.v = X + V(0, 0, z0 + dz); fi.v[:, 1] += (w @ d[ok]) / w.sum(1) - .009; print('fibbia', int(ok.sum()), len(ok), np.round(np.nanpercentile(d, [5, 50, 95]), 3), 'dz', round(float(dz), 3))
        for s, l in ((1, '_l'), (-1, '_r')):      # le tre penne si alzano insieme finché stanno fuori dallo scialle e dalla manica
            G_ = [p for p in pz if p.nome.startswith(SPALLA) and p.nome.endswith(l)]; t = bvh_pezzi(*[p for p in vestito if p.nome in ('cappuccio', 'manica' + l, 'manicotto' + l)]); dire = norm(V(s * .62, 0, .78)); P_ = np.vstack([p.v[:len(p.v) // 2] for p in G_ if 'spalla' in p.nome])
            for _ in range(12):
                C, N = vicino(t, P_); d = ((P_ - C) * N).sum(1); vic = np.linalg.norm(P_ - C, axis=1) < .05; e = .006 - np.percentile(d[vic], 4)
                if e < .0008: break
                P_ = P_ + dire * min(e, .006)
                for p in G_: p.v = p.v + dire * min(e, .006)
            print('spalla', l, 'resta dentro', round(float(e), 4))
    else: import forma
    if not NINJA:      # la gonna di lei: più stretta sui fianchi, e le falde di lato coprono meno giro, così davanti e dietro si aprono due spacchi (diciassettesimo giro)
        for p in pz:
            if p.nome.startswith(('pes_fianco', 'pes_gonna', 'pes_lembo')):
                g = liscio(1.12, .80, p.v[:, 2]); s = np.sign(p.v[:, 0].mean()); a_ = np.arctan2(p.v[:, 1], s * p.v[:, 0]); r_ = np.hypot(p.v[:, 0], p.v[:, 1]) * (1 - .10 * g); a_ = a_ * (1 - .16 * g); p.v[:, 0] = s * np.cos(a_) * r_; p.v[:, 1] = np.sin(a_) * r_
    # niente entra nel corpo: si controlla contro quello che resta addosso a lei
    resta = [p for p in vestito if forma.resta(p.nome)] + pelle; cal = bvh_pezzi(*[p for p in vestito if p.nome.startswith(('calzone', 'gambale'))])
    if NINJA:      # tasselli e coda stanno sopra i lembi del vestito: prima quelli sotto, poi quelli sopra
        so = [p for p in vestito if p.nome.startswith(('calzone', 'coda_', 'lembo'))]; anca = lambda P: norm(np.stack([P[:, 0] - np.sign(P[:, 0]) * .07, P[:, 1] + .01, P[:, 2] * 0], 1))
        for chi, dire in (('pes_tassob', anca), ('pes_tassoa', anca), ('pes_codac', lambda P: np.tile(V(0, 1, 0), (len(P), 1)))):
            q = [p for p in pz if p.nome.startswith(chi)]; t = bvh_pezzi(*so)
            for p in q: fuori(p, t, .007, dire)
            so += q
        fi, tb = [next(p for p in pz if p.nome == n) for n in ('pes_fibbia', 'pes_tabarro')]; z0 = tb.v[:, 2].max(); g = np.array([tb.v[np.argsort(((tb.v[:, [0, 2]] - x[[0, 2]]) ** 2).sum(1))[:4], 1].max() for x in fi.v]); w = np.clip((z0 + .008 - fi.v[:, 2]) / .008, 0, 1); print('coda', np.round([fi.v[w > .9, 1].min(), g[w > .9].min(), g[w > .9].max()], 3)); fi.v[:, 1] = fi.v[:, 1] * (1 - w) + np.maximum(fi.v[:, 1], g + .014) * w      # la coda della rondine s'infila sotto il telo, come su di lui
    if not NINJA:      # la lama dietro la ginocchiera finisce più in basso: sul calzone gonfio di lei faceva un gradino che copriva mezza piastra (diciannovesimo giro)
        for p in pz:
            if p.nome.startswith('pes_alaa'): z0, h_ = p.v[:, 2].min(), np.ptp(p.v[:, 2]); t = (p.v[:, 2] - z0) / h_; p.v = np.column_stack([p.v[:, 0], p.v[:, 1], z0 + h_ * (np.minimum(t, .40) + .90 * np.maximum(t - .40, 0))])
    STRATI = (('pes_lembo', .008), ('pes_gonna', .015), ('pes_dietro_', .021), ('pes_fiancob', .025), ('pes_fiancoc', .032), ('pes_fiancoa', .038)); falde = None if NINJA else bvh_pezzi(*[p for p in vestito if p.nome.startswith(('calzone', 'gambale'))], *[p for p in pz if p.nome.startswith('pes_sbuffo')])      # ogni strato sta sopra quello di prima: tutti alla stessa distanza si tagliavano, e dell'orlo delle piastre restavano pezzetti d'oro isolati (chiusura del diciannovesimo giro)
    for p in pz:
        if p.nome.startswith(('pes_fianco', 'pes_gonna', 'pes_lembo', 'pes_tabarro', 'pes_dietro', 'pes_sotto', 'pes_striscia')): sbuca(p, cal if NINJA else falde, next((m for n, m in STRATI if p.nome.startswith(n)), .006) if not NINJA else .016 if p.nome.startswith(('pes_gonna', 'pes_dietro', 'pes_fianco')) else .006, lambda P: liscio(1.13, 1.08, P[:, 2]))
        if p.nome.startswith(('pes_ala', 'pes_tibia', 'pes_caviglia', 'pes_legac', 'pes_perno', 'pes_coscia', 'pes_cinghia')) and not (p.nome.startswith('pes_cinghia') and not NINJA): sbuca(p, cal, .003, lambda P: np.ones(len(P)))
        if not NINJA and p.nome.startswith('pes_rombo'):      # la coppa resta intera e viene avanti tutta insieme finché sta fuori dal calzone: spinta punto per punto si piegava, lasciata lì affogava nella stoffa (diciottesimo giro)
            g = [x[1] - h[0].y for x in p.v for h in [cal.ray_cast(Vector((x[0], -.6, x[2])), Vector((0, 1, 0)))] if h[0] is not None]; q = float(np.clip(np.percentile(g, 72), 0, .022)); p.v = p.v - V(0, q, 0); print('coppa', p.nome, 'avanti di', round(q, 4)); ce = p.v.mean(0); ce[1] = p.v[:, 1].max(); h_ = (p.v[:, 2] - p.v[:, 2].min()) / np.ptp(p.v[:, 2]); p.v = ce + (p.v - ce) * np.stack([.88 + 0 * h_, 1 + .08 * liscio(.10, .50, h_), .88 + 0 * h_], 1)      # su di lei più piccola e più alta di cresta: l'orlo di dietro resta dov'è, la punta esce dal calzone (diciannovesimo giro)
    if not NINJA:      # poi ogni strato esce anche da quelli che ha sotto, in ordine e con posto per la coscia che si muove: la piastra di mezzo affondava nel telo lungo e del suo orlo restavano pezzetti isolati
        def giro_(P): d = P - V(0, P[:, 1].mean(), 0); d[:, 2] = 0; return d / np.maximum(np.linalg.norm(d, axis=1), 1e-6)[:, None]
        for l in ('_l', '_r'):
            S_ = [[p for p in pz if p.nome.startswith(n) and p.nome.endswith(l)] for n in ('pes_lembo', 'pes_gonna', 'pes_fiancob', 'pes_fiancoc', 'pes_fiancoa')]; print('strati', l, [len(x) for x in S_])
            for i in range(1, 5):
                for p in S_[i]:
                    v0 = p.v.copy()
                    for _ in range(2): fuori(p, bvh_pezzi(*[q for x in S_[:i] for q in x]), (0, .006, .016, .034, .016)[i], giro_)
                    print('strato', p.nome, 'fuori di', round(float(np.abs(p.v - v0).max()), 4))
    if not NINJA:      # lo sbuffo del calzone di lei è più gonfio della coppa: dietro alla coppa la stoffa si schiaccia, come se la cinghia la stringesse
        for l in ('_l', '_r'):
            co = next(p for p in pz if p.nome == 'pes_rombo' + l)
            for n, marg, giu, su_ in (('pes_sbuffo', .013, .050, .014), ('pes_alaa', .008, .060, .016), ('pes_alab', .007, .022, .006), ('pes_legac0', .004, .018, .004), ('pes_legac1', .004, .018, .004)):      # anche le ali: allargate sul calzone di lei passavano davanti alla coppa e ne coprivano la lama
                p = next(p for p in pz if p.nome == n + l); n0 = 0
                for _ in range(2):
                    X = p.v.copy(); av = X[:, 1] < co.v[:, 1].mean() + .05; D2 = np.hypot(X[:, None, 0] - co.v[None, :, 0], X[:, None, 2] - co.v[None, :, 2]); k = np.argsort(D2, 1)[:, :6]; e = np.clip(co.v[:, 1][k].max(1) + marg - X[:, 1], 0, .08) * liscio(giu, su_, D2.min(1)) * av; X[:, 1] += e; p.v = X; n0 = max(n0, e.max())
                print('dietro la coppa', n + l, round(float(n0), 4))
    # i teli dietro seguono la coscia con la stessa regola delle piastre che li coprono (forma.SEGUE_COSCIA): con pesi diversi correndo si scambiavano di posto
    P, K = [], []
    for p in vestito + pelle: ce = np.array([p.v[list(q)].mean(0) for q in p.f]); P.append(ce); K.append(np.full(len(ce), p in pelle or forma.resta(p.nome)))
    P, K = np.vstack(P).astype(np.float32), np.concatenate(K).astype(np.uint8); open(f'{lav}/corpo{F}.bin', 'wb').write(np.uint32(len(P)).tobytes() + (P[:, [0, 2, 1]] * np.float32([1, 1, -1])).astype(np.float32).tobytes() + K.tobytes())
    m = []; n_ = 'ninja_pesante' if NINJA else 'pesante'
    for n, al in ((n_, False), (n_ + '_stoffe', True)): x = bpy.data.materials.new(n); x.use_nodes = True; x.surface_render_method = 'DITHERED' if al else x.surface_render_method; m.append(x)
    ob = rg.mesh('pesante', pz, lato, ao, m); ob.data.uv_layers.remove(ob.data.uv_layers['cottura']); bpy.ops.wm.save_as_mainfile(filepath=f'{lav}/pesante{F}.blend'); print('fatto', round(time.time() - t0, 1), 's')
