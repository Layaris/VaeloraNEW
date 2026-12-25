"""Ricetta del Ninja: stessa catena del Guerriero (rasterizza, dipingi, occlusione, mesh), abiti e volto suoi.
Uso: python -I ricetta.py <cartella mpfb2> <cartella di lavoro> [--variante a|b] [--lato 2048] [--ao 32] [--faretra 1]"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comune, bpy
import numpy as np
from PIL import Image
from mathutils import Vector
from geo import *
import corpo, vestiti, busto, gambe, braccia, capelli, disegni, abiti, pittura, tagli
rg = comune.carica('ricetta.py', 'ricetta_g')
K_ = np.array(braccia.RAGGI, float); K_[:, 1:] *= .73; K_[:, 1:] *= (1 - .07 * liscio(.55, .15, K_[:, 0]))[:, None]; braccia.RAGGI = [tuple(r) for r in K_]; braccia.MUSCOLI = [(P, w * .92, h * .50) for P, w, h in braccia.MUSCOLI]; _asse = braccia.asse      # braccia più magre
def asse_(c):
    """La spalla rientra di due centimetri e mezzo: l'osso resta dov'è, la carne gli gira appena all'interno."""
    T, A, D, av, fu = _asse(c); A = A.copy(); A[:, 0] -= .026 * liscio(1.0, .25, T); return T, A, D, av, fu
braccia.asse = asse_
busto.campo_gilet = abiti.campo_giacca
def STACCA(n):
    """In quale maglia finisce un pezzo: i nomi sono quelli che conosce il gioco (personaggi/index.ts, mostraPezzo)."""
    if n.startswith('faretra'): return 'faretra'
    if n[:-1] in ('fodero_',): return 'foderi'
    if n[:-2] in ('manico', 'guardia', 'guardiab', 'anello', 'collo'): return 'pugnale_' + n[-1]
    return 'guerriero'
def costruisci(dati, faretra=True):
    ob, ao, parti = corpo.crea_corpo(dati); c = vestiti.Corpo(ob, ao); pz = []; c.capelli_campo, c.testa0 = capelli.campo, np.array(ao.data.bones['head'].head_local)
    abiti.giacca(c, pz); abiti.maniche(c, pz); abiti.vita(c, pz); abiti.pantaloni(c, pz); abiti.cosciale(c, pz); abiti.falde(c, pz); abiti.gamba(c, pz); abiti.bracciali(c, pz); braccia.crea(c) if False else None; vestiti.pelle(c, pz); vestiti.occhi(c, pz, parti); abiti.spallacci(c, pz); abiti.pugnali(c, pz)
    if faretra: abiti.faretra(c, pz)
    abiti.rientra(c, pz); abiti.cappuccio(c, pz); abiti.maschera(c, pz); capelli.crea(c, pz)
    H0, dm, Lm, lat, su = c.mano; g = json.load(open(os.path.join(comune.G, 'ossa-teli.json'))); extra = {n: (pa, np.array(h), np.array(t)) for n, (pa, h, t) in g.items()}; pr = H0 + dm * Lm * .92 - su * .036; s = V(-1, 1, 1); ag = {'presa_l': ('hand_l', pr, pr + lat * .1), 'presa_r': ('hand_r', pr * s, (pr + lat * .1) * s), 'schiena': ('spine_03', V(.10, .17, 1.45), V(-.02, .17, 1.35))}
    T = {**extra, **{k: ('head', *x) for k, x in capelli.OSSA.items()}, **ag}; bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT'); E = ao.data.edit_bones
    for n, (pa, h, t) in T.items(): e = E.new(n); e.head, e.tail = Vector(h), Vector(t); e.roll = 0
    for n, (pa, h, t) in T.items(): E[n].parent = E[pa]
    for n, k in (('presa_l', V(1, 1, 1)), ('presa_r', s)): E[n].align_roll(Vector(np.cross(dm * k, lat * k)))
    bpy.ops.object.mode_set(mode='OBJECT'); bpy.data.objects.remove(ob); fuori = tuple(x for x in os.environ.get('SENZA', '').split(',') if x); return c, ao, [p for p in rg.versi(pz) if not (fuori and p.nome.startswith(fuori))]
if __name__ == '__main__':
    a = sys.argv[1:]; opt = {a[i][2:]: a[i + 1] for i in range(2, len(a) - 1, 2)}; dati, lav = a[0], a[1]; os.makedirs(lav, exist_ok=True); lato = int(opt.get('lato', 2048)); t0 = time.time(); abiti.VAR = capelli.VAR = pittura.VAR = opt.get('variante', 'a')
    bpy.ops.wm.read_factory_settings(use_empty=True); c, ao, pz = costruisci(dati, opt.get('faretra', '1') == '1'); T = lambda p: sum(len(q) - 2 for q in p.f)
    print('geometria', round(time.time() - t0, 1), 's; triangoli', sum(map(T, pz)), 'ossa', len(ao.data.bones)); print({p.nome: T(p) for p in pz if T(p) > 500})
    k = impacchetta(pz, lato); print('densità', round(k / 100, 2), 'pixel/cm'); tagli.rettangoli(pz, lato, lav); rg.rasterizza(pz, lato); C, Nn, ORM, A = rg.dipingi(pz, c, lato); print('pittura', round(time.time() - t0, 1), 's')
    bc = rg.imm('guerriero_bc', np.dstack([C, A]), lav, True); n = rg.imm('guerriero_n', Nn * .5 + .5, lav, False); orm = rg.imm('guerriero_orm', ORM, lav, False); mats = [rg.materiale('ninja', bc, n, orm, False), rg.materiale('ninja_stoffe', bc, n, orm, True)]; via = {'faretra': 3., 'foderi': 6., 'pugnale_l': 9., 'pugnale_r': 12.}; dove = [p.v for p in pz]
    for p in pz: p.v = p.v + np.array([via.get(STACCA(p.nome), 0.), 0, 0])      # l'ombra dei pezzi che si tolgono non resta dipinta sul corpo
    ob = rg.mesh('guerriero', pz, lato, ao, mats)
    for p, v in zip(pz, dove): p.v = v
    na = int(opt.get('ao', 32)); ob.data.uv_layers.active = ob.data.uv_layers['cottura']      # nomi interni uguali al Guerriero: esportazione e gioco leggono gli stessi
    if na:
        s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = na; s.render.threads_mode = 'FIXED'; s.render.threads = 2; w = bpy.data.worlds.new('ao'); s.world = w; w.light_settings.distance = .22; im = bpy.data.images.new('ao', lato // 2, lato // 2)
        for m in mats: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t
        [o.select_set(False) for o in bpy.data.objects]; ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.bake(type='AO', margin=8); q = np.array(im.pixels[:]).reshape(lato // 2, lato // 2, 4)[::-1, :, 0]; q = disegni.sfoca(q, .8); ORM[..., 0] = np.clip(disegni.ridim(q, lato, lato), 0, 1)
        for p in pz:
            if p.gemello is None and p.nome.startswith('occhio'): x, y, w, h = p.rett; ORM[y:y + h, x:x + w, 0] = np.maximum(ORM[y:y + h, x:x + w, 0], .85)
            if p.gemello is None and p.nome.startswith(('calzone', 'manic', 'giacca', 'scollo', 'cappuccio_dentro')): x, y, w, h = p.rett; ORM[y:y + h, x:x + w, 0] = np.maximum(ORM[y:y + h, x:x + w, 0], .60)      # sotto le stoffe che si muovono non resta mai nero pieno
            if p.gemello is None and p.nome.startswith(('braccio', 'cappuccio')): x, y, w, h = p.rett; ORM[y:y + h, x:x + w, 0] = np.maximum(ORM[y:y + h, x:x + w, 0], .50)      # spalla e scialle si scoprono quando tende l'arco: nascosti a riposo restavano neri
            if p.gemello is None and p.mat in ('capelli', 'massa'): x, y, w, h = p.rett; ORM[y:y + h, x:x + w, 0] = 1 - .16 * (1 - ORM[y:y + h, x:x + w, 0])
        for m in mats: m.node_tree.nodes.remove(m.node_tree.nodes.active)
        Image.fromarray((np.clip(ORM, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(lav, 'guerriero_orm.png')); orm.reload(); print('occlusione', round(time.time() - t0, 1), 's')
    # nel file del gioco i pezzi che si tolgono sono maglie a parte: la faretra, i foderi e le due impugnature
    bpy.data.objects.remove(ob); gruppi = {}
    for p in pz: gruppi.setdefault(STACCA(p.nome), []).append(p)
    for nome, G in gruppi.items(): ob = rg.mesh(nome, G, lato, ao, mats if nome == 'guerriero' else mats[:1]); ob.data.name = nome + '_rete'; ob.data.uv_layers.remove(ob.data.uv_layers['cottura'])
    tagli.aggiungi(rg, capelli.tagli(c, bvh_pezzi(*[p for p in pz if p.nome in ('giacca', 'cappuccio', 'manica_l', 'manica_r', 'maschera')])), pz, lato, ao, mats)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.abspath(lav), 'guerriero.blend'))
