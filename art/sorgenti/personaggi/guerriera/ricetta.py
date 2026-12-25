"""Ricetta della Guerriera: il vestito nasce sul corpo del Guerriero, si dipinge lì e poi passa sul corpo femminile; pelle, volto, braccia e capelli nascono direttamente su di lei.
Uso: python -I ricetta.py <cartella mpfb2> <cartella di lavoro> [--lato 2048] [--ao 32]"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comune, bpy
import numpy as np
from PIL import Image
from mathutils import Vector
from geo import *
import volto; _v = volto; sys.modules['volto'] = comune.carica('volto.py', 'volto_m'); uomo = comune.carica('corpo.py', 'corpo_m'); sys.modules['volto'] = _v
import corpo, vestiti, busto, gambe, braccia, capelli, disegni, pittura, adatta
rg = comune.carica('ricetta.py', 'ricetta_g')
K_ = np.array(braccia.RAGGI, float); K_[:, 1:] *= .665; K_[:, 1:] *= (1 - .10 * liscio(.95, .30, K_[:, 0]))[:, None]; braccia.RAGGI = [tuple(r) for r in K_]; braccia.MUSCOLI = [(P, w * .95, h * .42) for P, w, h in braccia.MUSCOLI]; _asse = braccia.asse      # braccia di chi combatte: tese, non gonfie
def asse_(c):
    """La spalla rientra di tre centimetri come il corpo: l'osso resta dov'è, la carne gli gira appena all'interno."""
    T, A, D, av, fu = _asse(c); A = A.copy(); A[:, 0] -= .030 * liscio(.95, .25, T); A[:, 2] -= .008 * liscio(.8, .1, T); return T, A, D, av, fu
braccia.asse = asse_
def rientra(p):
    """La pelle della spalla che sta sotto quella del braccio si ritira di qualche millimetro: con il braccio girato non deve bucarlo."""
    for s in (-1, 1): k = liscio(.205, .245, p.v[:, 0] * s)[:, None]; m = (p.v * k).sum(0) / max(k.sum(), 1e-6); p.v = p.v + (m - p.v) * k * V(0, .16, .16)
def tappo(c):
    """Le labbra si toccano: una lista scura appena dietro la piega chiude lo spiraglio rimasto tra i due orli."""
    X = np.linspace(-.021, .021, 9); y = [max(raggio(c.t, V(x, -.3, z), (0, 1, 0), maxd=.3) or 0 for z in (1.6750, 1.6825)) - .3 for x in X]
    q = np.array([[V(x, b + .0022, z) for x, b in zip(X, y)] for z in (1.6820, 1.6745)]); p = griglia('labbra', q, 'labbra', dens=.4, doppia=True); p.pesi = {'head': np.ones(len(p.v))}; return p
def costruisci(dati):
    obm, aom, _ = uomo.crea_corpo(dati); m = vestiti.Corpo(obm, aom); pz = []
    busto.busto(m, pz); busto.cinture(m, pz); gambe.pantaloni(m, pz); vestiti.corda(m, pz); gambe.gambe(m, pz); busto.bracciali(m, pz); vestiti.falde(m, pz); vestiti.teli(m, pz)
    for o in (obm, aom): bpy.data.objects.remove(o)
    ob, ao, parti = corpo.crea_corpo(dati); c = vestiti.Corpo(ob, ao); c.capelli_campo, c.testa0, c.avamb, c.mano = capelli.campo, np.array(ao.data.bones['head'].head_local), m.avamb, m.mano
    campo = adatta.Campo(m.v, c.v, c.f, adatta.Campo.zone(m.w)); c.campo = campo; torna = adatta.Campo(c.v, m.v, c.f, campo.zona); g_ = busto.campo_gilet; busto.campo_gilet = lambda P: g_(P + torna.sposta(P))      # la pelle chiede dove passa il gilet: si risponde nelle misure del Guerriero
    pelle = []; pelle += [p for p in pz if p.nome == 'fibb_a_l'][:0]; vestiti.pelle(c, pelle); [rientra(p) for p in pelle if p.nome == 'scollo']; vestiti.occhi(c, pelle, parti); capelli.crea(c, pelle); pelle.append(tappo(c))
    fisse = json.load(open(os.path.join(comune.G, 'ossa-teli.json'))); extra = {n: (pa, np.array(h), np.array(t)) for n, (pa, h, t) in fisse.items()}
    H0, dm, Lm, lat, su = c.mano; pr = H0 + dm * Lm * .92 - su * .036; s = V(-1, 1, 1); ag = {'presa_l': ('hand_l', pr, pr + lat * .1), 'presa_r': ('hand_r', pr * s, (pr + lat * .1) * s), 'schiena': ('spine_03', V(.10, .17, 1.45), V(-.02, .17, 1.35))}
    T = {**extra, **{k: ('head', *x) for k, x in capelli.OSSA.items()}, **ag}; bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT'); E = ao.data.edit_bones
    for n, (pa, h, t) in T.items(): e = E.new(n); e.head, e.tail = Vector(h), Vector(t); e.roll = 0
    for n, (pa, h, t) in T.items(): E[n].parent = E[pa]
    for n, k in (('presa_l', V(1, 1, 1)), ('presa_r', s)): E[n].align_roll(Vector(np.cross(dm * k, lat * k)))
    bpy.ops.object.mode_set(mode='OBJECT'); bpy.data.objects.remove(ob); rg.versi(pz); return c, ao, pz, pelle
if __name__ == '__main__':
    a = sys.argv[1:]; opt = {a[i][2:]: a[i + 1] for i in range(2, len(a) - 1, 2)}; dati, lav = a[0], a[1]; os.makedirs(lav, exist_ok=True); lato = int(opt.get('lato', 2048)); t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True); c, ao, vestito, pelle = costruisci(dati); fuori = tuple(x for x in os.environ.get('SENZA', '').split(',') if x); pz = [p for p in vestito + pelle if not (fuori and p.nome.startswith(fuori))]; T = lambda p: sum(len(q) - 2 for q in p.f)
    print('geometria', round(time.time() - t0, 1), 's; triangoli', sum(map(T, pz)), 'ossa', len(ao.data.bones)); print({p.nome: T(p) for p in pz if T(p) > 500})
    k = impacchetta(pz, lato); print('densità', round(k / 100, 2), 'pixel/cm'); rg.rasterizza(pz, lato); C, Nn, ORM, A = rg.dipingi(pz, c, lato); print('pittura', round(time.time() - t0, 1), 's')
    for p in vestito: adatta.vesti(c.campo, p)
    bc = rg.imm('guerriero_bc', np.dstack([C, A]), lav, True); n = rg.imm('guerriero_n', Nn * .5 + .5, lav, False); orm = rg.imm('guerriero_orm', ORM, lav, False); mats = [rg.materiale('guerriera', bc, n, orm, False), rg.materiale('guerriera_stoffe', bc, n, orm, True)]; ob = rg.mesh('guerriero', pz, lato, ao, mats)
    na = int(opt.get('ao', 32)); ob.data.uv_layers.active = ob.data.uv_layers['cottura']
    if na:
        s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = na; s.render.threads_mode = 'FIXED'; s.render.threads = 2; w = bpy.data.worlds.new('ao'); s.world = w; w.light_settings.distance = .22; im = bpy.data.images.new('ao', lato // 2, lato // 2)
        for m in mats: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t
        [o.select_set(False) for o in bpy.data.objects]; ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.bake(type='AO', margin=8); q = np.array(im.pixels[:]).reshape(lato // 2, lato // 2, 4)[::-1, :, 0]; q = disegni.sfoca(q, .8); ORM[..., 0] = np.clip(disegni.ridim(q, lato, lato), 0, 1)
        for p in pz:      # l'occhio sta in una conca; fra le ciocche passa luce
            if p.gemello is None: x, y, w, h = p.rett; z = np.s_[y:y + h, x:x + w, 0]
            if p.gemello is None and p.nome.startswith('occhio'): ORM[z] = np.maximum(ORM[z], .85)
            if p.gemello is None and p.mat in ('capelli', 'massa'): ORM[z] = 1 - .16 * (1 - ORM[z])
        for m in mats: m.node_tree.nodes.remove(m.node_tree.nodes.active)
        Image.fromarray((np.clip(ORM, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(lav, 'guerriero_orm.png')); orm.reload(); print('occlusione', round(time.time() - t0, 1), 's')
    ob.data.uv_layers.remove(ob.data.uv_layers['cottura']); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.abspath(lav), 'guerriero.blend'))
