"""Ricetta della Ninja (tenuta A, sobria): gli abiti nascono e si dipingono sul corpo del Ninja, poi passano sul suo con adatta.py; pelle, volto, maschera di stoffa e capelli nascono direttamente su di lei.
Uso: python -I ricetta.py <cartella mpfb2> <cartella di lavoro> [--lato 2048] [--ao 32]"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comune, bpy
import numpy as np
from PIL import Image
from mathutils import Vector
from geo import *
import volto; _v = volto; sys.modules['volto'] = comune.carica('volto.py', 'volto_m', '../ninja'); uomo = comune.carica('corpo.py', 'corpo_m', '../ninja'); sys.modules['volto'] = _v
import corpo, vestiti, busto, gambe, braccia, capelli, disegni, abiti, pittura, tagli, adatta
from mani import mano
rg = comune.carica('ricetta.py', 'ricetta_g')
_R0, _M0, _asse = np.array(braccia.RAGGI, float), list(braccia.MUSCOLI), braccia.asse
def braccia_di(giro, polso, w_, h_, dentro, giu):
    """Le braccia scolpite hanno misure loro: quelle del Ninja mentre si cuce, le sue quando nasce la pelle."""
    K = _R0.copy(); K[:, 1:] *= giro; K[:, 1:] *= (1 - polso * liscio(.55, .15, K[:, 0]))[:, None]; braccia.RAGGI = [tuple(r) for r in K]; braccia.MUSCOLI = [(P, w * w_, h * h_) for P, w, h in _M0]
    def asse(c): T, A, D, av, fu = _asse(c); A = A.copy(); A[:, 0] -= dentro * liscio(1.0, .25, T); A[:, 2] -= giu * liscio(.8, .1, T); return T, A, D, av, fu
    braccia.asse = asse
LUI, LEI = (.73, .07, .92, .50, .026, 0), (.635, .08, .95, .36, .030, .008)
def STACCA(n):
    """In quale maglia finisce un pezzo: i nomi sono quelli che conosce il gioco (personaggi/index.ts, mostraPezzo)."""
    if n.startswith('faretra'): return 'faretra'
    if n[:-1] in ('fodero_',): return 'foderi'
    if n[:-2] in ('manico', 'guardia', 'guardiab', 'anello', 'collo'): return 'pugnale_' + n[-1]
    return 'guerriero'
def costruisci(dati):
    obm, aom, _ = uomo.crea_corpo(dati); m = vestiti.Corpo(obm, aom); pz = []; braccia_di(*LUI); g0 = busto.campo_gilet; busto.campo_gilet = abiti.campo_giacca
    abiti.giacca(m, pz); abiti.maniche(m, pz); abiti.vita(m, pz); abiti.pantaloni(m, pz); abiti.cosciale(m, pz); abiti.falde(m, pz); abiti.gamba(m, pz); abiti.bracciali(m, pz); abiti.pugnali(m, pz); abiti.faretra(m, pz); sf, abiti.sfoltisci = abiti.sfoltisci, lambda *a: None; abiti.cappuccio(m, pz); abiti.sfoltisci = sf      # quello che sta sotto lo scialle si toglie dopo, quando ha la forma sua
    pz[:] = [p for p in pz if not p.nome.startswith('giromanica')]      # l'orlo rosso della spalla sul suo braccio sottile spuntava dalla manica: lei non lo porta
    for o in (obm, aom): bpy.data.objects.remove(o)
    ob, ao, parti = corpo.crea_corpo(dati); c = vestiti.Corpo(ob, ao); c.capelli_campo, c.testa0, c.avamb, c.mano = capelli.campo, np.array(ao.data.bones['head'].head_local), m.avamb, m.mano
    campo = adatta.Campo(m.v, c.v, c.f, adatta.Campo.zone(m.w)); c.campo = campo; torna = adatta.Campo(c.v, m.v, c.f, campo.zona); busto.campo_gilet = lambda P: abiti.campo_giacca(P + torna.sposta(P))      # la pelle chiede dove passa la giacca: si risponde nelle misure del Ninja
    braccia_di(*LEI); pelle = []; vestiti.pelle(c, pelle); vestiti.occhi(c, pelle, parti); abiti.rientra(c, pelle); abiti.maschera(c, pelle); capelli.crea(c, pelle); sp = next(p for p in capelli.crocchia(c) if p.nome == 'forcina'); sp.extra['fantasma'] = True; pelle.append(sp)      # gli spilloni si vedono solo con la crocchia: qui prendono il posto nell'immagine
    fisse = json.load(open(os.path.join(comune.G, 'ossa-teli.json'))); extra = {n: (pa, np.array(h), np.array(t)) for n, (pa, h, t) in fisse.items()}
    H0, dm, Lm, lat, su = c.mano; pr = c.presa = H0 + dm * Lm * .92 - su * .036; [mano(p, c, .84, .84) for p in pelle if p.nome.startswith('mano')]; s = V(-1, 1, 1); ag = {'presa_l': ('hand_l', pr, pr + lat * .1), 'presa_r': ('hand_r', pr * s, (pr + lat * .1) * s), 'schiena': ('spine_03', V(.10, .17, 1.45), V(-.02, .17, 1.35))}
    T = {**extra, **{k: (capelli.PADRE.get(k, 'head'), *x) for k, x in capelli.OSSA.items()}, **ag}; bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT'); E = ao.data.edit_bones
    for n, (pa, h, t) in T.items(): e = E.new(n); e.head, e.tail = Vector(h), Vector(t); e.roll = 0
    for n, (pa, h, t) in T.items(): E[n].parent = E[pa]
    for n, k in (('presa_l', V(1, 1, 1)), ('presa_r', s)): E[n].align_roll(Vector(np.cross(dm * k, lat * k)))
    bpy.ops.object.mode_set(mode='OBJECT'); bpy.data.objects.remove(ob); rg.versi(pz); return c, ao, pz, pelle
def insieme(campo, G):
    """Pezzi rigidi che vanno insieme (faretra, foderi con le impugnature): si spostano e girano con la schiena, senza cambiare misura."""
    P = np.vstack([p.v for p in G]); Q = adatta.intero(P, P + campo.sposta(P, (0,), 0, .06), True); i = 0
    for p in G: p.v = Q[i:i + len(p.v)]; i += len(p.v)
def posa(sotto, G, aria=.004):
    """Avvicina alla schiena un gruppo rigido finché la tocca: la sua è più stretta e il gruppo restava staccato. Ritorna di quanto si è mosso."""
    t = bvh_pezzi(*sotto); g = []
    for x in np.vstack([p.v for p in G]):
        h = t.ray_cast(Vector((x[0], x[1] + .4, x[2])), Vector((0, -1, 0)), .8)
        if h[0] is not None and h[0].y > .02: g.append(x[1] - h[0].y)
    s = float(np.clip(np.percentile(g, 2) - aria, -.03, .12))
    for p in G: p.v = p.v - V(0, s, 0)
    return round(s, 4)
def scialle(campo, pz):
    """Il cappuccio abbassato scende sulle sue spalle, più strette e più basse: segue anche la pelle del braccio e ai lati si posa sulle maniche invece di restare sospeso."""
    p, f = [abiti.da(pz, n) for n in ('cappuccio', 'cappuccio_dentro')]; v0 = p.v.copy(); v = v0 + campo.sposta(v0, (0, 1), 0, .030); la = np.abs(v[:, 0]); v[:, 0] = np.sign(v[:, 0]) * (np.minimum(la, .085) + np.maximum(la - .085, 0) * (1 - .34 * liscio(1.60, 1.53, v[:, 2]))); t = bvh_pezzi(*[q for q in pz if q.nome in ('giacca', 'manica_l', 'manica_r', 'manicotto_l', 'manicotto_r')])
    for _ in range(2):
        q, *_r = vicino(t, v); d = v - q; s = np.linalg.norm(d, axis=1); lato = liscio(.085, .140, np.abs(v[:, 0])) * liscio(1.42, 1.47, v[:, 2]); giu = -d / np.maximum(s, 1e-6)[:, None] * (np.clip(s - .016, 0, .06) * lato * .9)[:, None]; v = v + np.stack([adatta._intorno(v, giu[:, i], .012) for i in range(3)], 1)
    for i, x in enumerate(v):      # mai sotto la stoffa che copre
        h = t.find_nearest(Vector(x)); n = np.array(h[1]); n = n if n @ (np.array(h[0]) - V(0, .01, 1.38)) > 0 else -n; e = (x - np.array(h[0])) @ n
        if h[3] < .05 and e < .008: v[i] = x + n * (.008 - e)
    D = v - v0; p.v = v; g = v0[:, None] - f.v[None] if len(v0) * len(f.v) < 2.5e7 else None; f.v = f.v + D[(g ** 2).sum(-1).argmin(0)]
def veste(c, ao, vestito, pelle):
    """Dopo la pittura: ogni pezzo passa sul suo corpo, le maniche si stringono sul braccio più sottile, spalle e braccia prendono la sua misura (ossa comprese)."""
    rig = lambda p: STACCA(p.nome) != 'guerriero' and p.nome != 'faretra_tracolla'; insieme(c.campo, [p for p in vestito if p.nome.startswith('faretra') and rig(p)])
    insieme(c.campo, [p for p in vestito if rig(p) and not p.nome.startswith('faretra')])
    for p in vestito:
        if not rig(p) and not p.nome.startswith('cappuccio'): adatta.vesti(c.campo, p)
        if p.nome.startswith('coda_'): x, y, z = p.v.T; via = liscio(1.12, .96, z) * liscio(-.03, .09, y) * (.026 + .050 * liscio(1.0, .55, z)); p.v[:, 1] += via; p.v[:, 0] += np.sign(x) * .022 * liscio(1.0, .60, z)      # dietro la stoffa cade dal bacino e si allarga: non fascia le gambe
        if p.nome.startswith('coda_'):
            z = p.v[:, 2]; co = [n for n in p.pesi if n.startswith(('thigh', 'calf'))]; k = 1 - .62 * liscio(1.02, .72, z); tolto = sum(np.asarray(p.pesi[n]) * (1 - k) for n in co); [p.pesi.__setitem__(n, np.asarray(p.pesi[n]) * k) for n in co]; l_ = p.nome[-2:];
            for n, w in (('blu_3' + l_, liscio(.80, .60, z)), ('blu_2' + l_, 1 - liscio(.80, .60, z))): p.pesi[n] = np.asarray(p.pesi.get(n, 0 * z)) + tolto * w      # più libere: le muovono le molle, non la coscia
    T, A, *_ = braccia.asse(c)
    for p in vestito:
        if p.nome.startswith('mani') and 'arto' in p.att: k = p.att['arto'][:, 0]; o = np.stack([np.interp(k, T, A[:, i]) for i in range(3)], 1) * V(1 if p.nome.endswith('l') else -1, 1, 1); p.v = o + (p.v - o) * (1 - .11 * liscio(-.15, .10, k))[:, None]
        if p.nome.startswith(('bracciale_', 'ala_')):      # il bracciale si chiude sul polso più sottile
            s = V(1 if p.nome.endswith('l') else -1, 1, 1); B = A * s; k = np.array([np.argmin(((B - x) ** 2).sum(1)) for x in p.v]); d = norm(B[min(len(B) - 1, k.max())] - B[max(0, k.min() - 1)]); o = B[k]; o = o + ((p.v - o) @ d)[:, None] * d; r = p.v - o; q = (p.v - B[-1]) @ d; f = .90 - .17 * liscio(-.15, -.02, q); R = np.linalg.norm(r, axis=1)      # verso la mano si stringe di più: niente vuoto attorno al polso
            t = bvh_pezzi(*[q_ for q_ in pelle if q_.nome == 'braccio' + p.nome[-2:]]); a_ = np.array([raggio(t, o_, r_, maxd=.10) or 0 for o_, r_ in zip(o, r)]); p.v = o + r * np.maximum(f, np.minimum(1., (a_ + .0035) / R))[:, None]
    scialle(c.campo, vestito); abiti.sfoltisci(abiti.da(vestito, 'cappuccio'), vestito)
    sotto_ = [p for p in vestito if p.nome.startswith(('giacca', 'fascia', 'cordone', 'cappuccio', 'coda_', 'calzone'))]; posa(sotto_, [p for p in vestito if rig(p) and not p.nome.startswith('faretra')])
    for p in vestito:
        if p.nome.startswith('faretra') and rig(p): p.v[:, 1] -= .13 * (1.50 - p.v[:, 2])      # la faretra si inclina e segue la schiena, che in vita rientra
    cap0 = bvh_pezzi(abiti.da(vestito, 'cappuccio')); fuori_ = lambda x: norm(x - V(0, .01, x[2]))      # sotto il cappuccio la tracolla non serve: si tolgono, così non lo bucano
    for p in vestito:
        if p.nome in ('faretra_tracolla', 'bavero_l', 'bavero_r'): sotto = np.array([x[2] > 1.40 and any(raggio(cap0, x - g - d * .030, d, maxd=.10) is not None for g, d in ((V(0, 0, .016), fuori_(x)), *(((0, V(0, 0, 1)), (0, norm(fuori_(x) + V(0, 0, 1)))) if x[2] > 1.485 else ()))) for x in p.v]); p.f = [q for q in p.f if not sotto[list(q)].all()]; pulisci(p)
    nuove = adatta.accorcia({b.name: (b.parent.name if b.parent else None, np.array(b.head_local), np.array(b.tail_local)) for b in ao.data.bones}, vestito + pelle)
    bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
    for b in ao.data.edit_bones: b.use_connect = False; R = b.matrix.to_3x3(); _, h, t = nuove[b.name]; b.head, b.tail = Vector(h), Vector(t); b.align_roll(R.col[2])
    bpy.ops.object.mode_set(mode='OBJECT')
if __name__ == '__main__':
    a = sys.argv[1:]; opt = {a[i][2:]: a[i + 1] for i in range(2, len(a) - 1, 2)}; dati, lav = a[0], a[1]; os.makedirs(lav, exist_ok=True); lato = int(opt.get('lato', 2048)); t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True); c, ao, vestito, pelle = costruisci(dati); fuori = tuple(x for x in os.environ.get('SENZA', '').split(',') if x); pz = [p for p in vestito + pelle if not (fuori and p.nome.startswith(fuori))]; T = lambda p: sum(len(q) - 2 for q in p.f)
    print('geometria', round(time.time() - t0, 1), 's; triangoli', sum(map(T, pz)), 'ossa', len(ao.data.bones)); print({p.nome: T(p) for p in pz if T(p) > 500})
    k = impacchetta(pz, lato); print('densità', round(k / 100, 2), 'pixel/cm'); tagli.rettangoli(pz, lato, lav); rg.rasterizza(pz, lato); C, Nn, ORM, A = rg.dipingi(pz, c, lato); print('pittura', round(time.time() - t0, 1), 's')
    veste(c, ao, vestito, pelle); tutti, pz = pz, [p for p in pz if not p.extra.get('fantasma')]
    bc = rg.imm('guerriero_bc', np.dstack([C, A]), lav, True); n = rg.imm('guerriero_n', Nn * .5 + .5, lav, False); orm = rg.imm('guerriero_orm', ORM, lav, False); mats = [rg.materiale('ninja', bc, n, orm, False), rg.materiale('ninja_stoffe', bc, n, orm, True)]; via = {'faretra': 3., 'foderi': 6., 'pugnale_l': 9., 'pugnale_r': 12.}; dove = [p.v for p in pz]
    for p in pz: p.v = p.v + np.array([via.get(STACCA(p.nome), 0.), 0, 0])      # l'ombra dei pezzi che si tolgono non resta dipinta sul corpo
    ob = rg.mesh('guerriero', pz, lato, ao, mats)
    for p, v in zip(pz, dove): p.v = v
    na = int(opt.get('ao', 32)); ob.data.uv_layers.active = ob.data.uv_layers['cottura']
    if na:
        s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = na; s.render.threads_mode = 'FIXED'; s.render.threads = 2; w = bpy.data.worlds.new('ao'); s.world = w; w.light_settings.distance = .22; im = bpy.data.images.new('ao', lato // 2, lato // 2)
        for m in mats: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t
        [o.select_set(False) for o in bpy.data.objects]; ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.bake(type='AO', margin=8); q = np.array(im.pixels[:]).reshape(lato // 2, lato // 2, 4)[::-1, :, 0]; q = disegni.sfoca(q, .8); ORM[..., 0] = np.clip(disegni.ridim(q, lato, lato), 0, 1)
        for p in pz:
            if p.gemello is not None: continue
            x, y, w, h = p.rett; z = np.s_[y:y + h, x:x + w, 0]
            if p.nome.startswith('occhio'): ORM[z] = np.maximum(ORM[z], .85)
            if p.nome.startswith(('calzone', 'manic', 'giacca', 'scollo', 'cappuccio_dentro')): ORM[z] = np.maximum(ORM[z], .60)      # sotto le stoffe che si muovono non resta mai nero pieno
            if p.nome.startswith(('braccio', 'cappuccio')): ORM[z] = np.maximum(ORM[z], .50)      # come per lui: si scoprono quando tende l'arco
            if p.mat in ('capelli', 'massa'): ORM[z] = 1 - .16 * (1 - ORM[z])
        for m in mats: m.node_tree.nodes.remove(m.node_tree.nodes.active)
        Image.fromarray((np.clip(ORM, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(lav, 'guerriero_orm.png')); orm.reload(); print('occlusione', round(time.time() - t0, 1), 's')
    # nel file del gioco i pezzi che si tolgono sono maglie a parte: la faretra, i foderi e le due impugnature
    bpy.data.objects.remove(ob); gruppi = {}
    for p in pz: gruppi.setdefault(STACCA(p.nome), []).append(p)
    for nome, G in gruppi.items(): ob = rg.mesh(nome, G, lato, ao, mats if nome == 'guerriero' else mats[:1]); ob.data.name = nome + '_rete'; ob.data.uv_layers.remove(ob.data.uv_layers['cottura'])
    tagli.aggiungi(rg, capelli.tagli(c, bvh_pezzi(*[p for p in vestito if p.nome in ('giacca', 'cappuccio', 'manica_l', 'manica_r', 'maschera')])), tutti, lato, ao, mats)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.abspath(lav), 'guerriero.blend'))
