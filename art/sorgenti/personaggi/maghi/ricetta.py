"""Ricetta di Eclissario e Sciamana, uomo e donna. Gli abiti nascono e si dipingono sul corpo del Ninja; per le donne passano poi sul loro con guerriera/adatta.py; pelle, volto e capelli nascono sul corpo giusto.
Uso: python -I ricetta.py <cartella mpfb2> <cartella di lavoro> --chi eclissario|eclissario_f|sciamana|sciamana_f [--variante a|b] [--lato 2048] [--ao 32]
--pesante 1: la veste ricca (variante b) che si indossa con le armature dai Tumuli in su. Esce pesante_<e|ef|s|sf>.blend con i soli abiti; testa, mani e capelli restano quelli del corpo. Va lanciata nella cartella dove è già nata la 'a' (ci trova corpo_<..>.bin)."""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comune, bpy
import numpy as np
from PIL import Image
from mathutils import Vector
from geo import *
DONNA = comune.DONNA
import volto
if DONNA: _v = volto; sys.modules['volto'] = comune.carica('volto.py', 'volto_m', '../ninja'); uomo = comune.carica('corpo.py', 'corpo_m', '../ninja'); sys.modules['volto'] = _v
import corpo, vestiti, busto, gambe, braccia, capelli, disegni, abiti, pittura, tagli, cucito
veste = __import__('abiti_' + comune.CLASSE); rg = comune.carica('ricetta.py', 'ricetta_g')
import comune as _c
mani = _c.carica('mani.py', 'mani_', '../guerriera')
if DONNA: import adatta
_R0, _M0, _asse = np.array(braccia.RAGGI, float), list(braccia.MUSCOLI), braccia.asse
def braccia_di(giro, polso, w_, h_, dentro, giu):
    """Le braccia scolpite hanno misure loro: quelle di lui mentre si cuce, quelle di lei quando nasce la pelle."""
    K = _R0.copy(); K[:, 1:] *= giro; K[:, 1:] *= (1 - polso * liscio(.55, .15, K[:, 0]))[:, None]; braccia.RAGGI = [tuple(r) for r in K]; braccia.MUSCOLI = [(P, w * w_, h * h_) for P, w, h in _M0]
    def asse(c): T, A, D, av, fu = _asse(c); A = A.copy(); A[:, 0] -= dentro * liscio(1.0, .25, T); A[:, 2] -= giu * liscio(.8, .1, T); return T, A, D, av, fu
    braccia.asse = asse
LUI, LEI = (.73, .07, .92, .50, .026, 0), (.635, .08, .95, .36, .030, .008)
def STACCA(n): return 'foderi' if n.startswith('fodero_') else 'guerriero'      # il fodero è una maglia a parte: chi ha la spada in mano o in schiena decide se mostrarlo
def pelle_(c, parti):
    """Testa, mani, scollo, occhi. Il braccio sotto le maniche lunghe non si vede: resta solo quello che esce."""
    q = []; vestiti.pelle(c, q); vestiti.occhi(c, q, parti); abiti.rientra(c, q)
    for p in q:
        if p.nome.startswith('braccio'): k = p.att['arto'][:, 0]; p.f = [f for f in p.f if k[list(f)].max() > (1.10 if comune.CLASSE == 'eclissario' else .95)]; pulisci(p)
        elif p.nome == 'scollo' and (comune.CLASSE == 'eclissario' or comune.CHI == 'sciamana_f'): x = np.abs(p.v[:, 0]); p.f = [f for f in p.f if x[list(f)].min() < (.135 if comune.CLASSE == 'eclissario' else .105)]; pulisci(p)      # la spalla nuda sotto la manica usciva a toppe nere sull'ascella e sulla spalla
    return [p for p in q if p.f]
def costruisci(dati):
    obm, aom, parti = (uomo if DONNA else corpo).crea_corpo(dati); m = vestiti.Corpo(obm, aom); pz = []; braccia_di(*LUI); g0 = busto.campo_gilet
    m.capelli_campo, m.testa0 = capelli.campo, np.array(aom.data.bones['head'].head_local); veste.cuci(m, pz)
    if not DONNA:
        c, ao, ob = m, aom, obm; busto.campo_gilet = veste.PELLE_SOTTO; pelle = pelle_(c, parti)
    else:
        for o in (obm, aom): bpy.data.objects.remove(o)
        ob, ao, parti = corpo.crea_corpo(dati); c = vestiti.Corpo(ob, ao); c.capelli_campo, c.testa0, c.avamb, c.mano = capelli.campo, np.array(ao.data.bones['head'].head_local), getattr(m, 'avamb', None), m.mano
        c.campo = campo = adatta.Campo(m.v, c.v, c.f, adatta.Campo.zone(m.w)); torna = adatta.Campo(c.v, m.v, c.f, campo.zona); busto.campo_gilet = lambda P: veste.PELLE_SOTTO(P + torna.sposta(P)); braccia_di(*LEI); pelle = pelle_(c, parti)
    H0, dm, Lm, lat, su = c.mano; pr = c.presa = H0 + dm * Lm * .92 - su * .036; s = V(-1, 1, 1)
    for p in pelle:
        if p.nome.startswith('mano'): affina(p, c)
    ag = {'presa_l': ('hand_l', pr, pr + lat * .1), 'presa_r': ('hand_r', pr * s, (pr + lat * .1) * s), 'schiena': ('spine_03', V(.10, .17, 1.45), V(-.02, .17, 1.35))}
    T = {**{n: (pa, np.array(h), np.array(t)) for n, (pa, h, t) in cucito.OSSA.items()}, **{k: (capelli.PADRE.get(k, 'head'), *x) for k, x in capelli.OSSA.items()}, **ag}; bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT'); E = ao.data.edit_bones
    for n, (pa, h, t) in T.items(): e = E.new(n); e.head, e.tail = Vector(h), Vector(t); e.roll = 0
    for n, (pa, h, t) in T.items(): E[n].parent = E[pa]
    for n, k in (('presa_l', V(1, 1, 1)), ('presa_r', s)): E[n].align_roll(Vector(np.cross(dm * k, lat * k)))
    bpy.ops.object.mode_set(mode='OBJECT'); bpy.data.objects.remove(ob); rg.versi([p for p in pz if not p.nome.startswith(('sottana', 'gonna_', 'grembiule', 'mantello', 'lembo_', 'coda_'))]); return c, ao, pz, pelle      # i teli larghi hanno già il loro verso, dritto e fodera: contando l'aria intorno si girerebbero
MANI = {'eclissario': (.94, .95, .885, .87), 'eclissario_f': (.80, .80, .94, .78), 'sciamana': (.88, .89, .86, .78), 'sciamana_f': (.74, .74, .90, .70)}[comune.CHI]      # dita, palmo, misura, polso
def affina(p, c):
    """Mani affusolate: dita e palmo più sottili, un poco più piccole attorno alla presa (l'arma resta nel pugno), polso stretto."""
    if not DONNA: mani.PIEGA = {k: (0, 0) for k in mani.PIEGA}
    di, pa, mi, po = MANI; mani.mano(p, c, di, pa); s = V(1 if p.nome.endswith('_l') else -1, 1, 1); H0, dm, Lm, lat, su = c.mano; H0, dm, pr = H0 * s, dm * s, c.presa * s; q = (p.v - H0) @ dm; o = H0 + q[:, None] * dm; k = liscio(.050, -.005, q); p.v = o + (p.v - o) * (1 - (1 - po) * k)[:, None]; p.v = p.v + (pr + (p.v - pr) * mi - p.v) * (1 - liscio(.040, .0, q))[:, None]
FIANCHI = {'eclissario': .055, 'eclissario_f': .02, 'sciamana': .07, 'sciamana_f': .04}[comune.CHI]
def figura(pz):
    """La Sciamana: vita sottile sotto la fascia, bacino morbido, petto appena in avanti, spalle più strette. Tutti i panni si muovono insieme, così nessuno buca l'altro."""
    G = lambda z, c, l: np.exp(-((z - c) / l) ** 2)
    for p in pz:
        x, y, z = p.v.T; T = p.att['arto'][:, 0] if 'arto' in p.att else None
        spalla = .014 * liscio(.09, .16, np.abs(x)) * liscio(1.36, 1.46, z) * (1 if T is None else liscio(.45, .0, T))
        if T is None: w, b = G(z, 1.180, .085), G(z, 1.000, .085); x = x * (1 - .13 * w + .075 * b); y = .012 + (y - .012) * (1 - .08 * w + b * np.where(y > .012, .10, .0) + np.where(y < .012, .07, 0) * G(z, 1.345, .055))
        p.v = np.stack([x - np.sign(x) * spalla, y, z], 1)
def fianchi(pz):
    """Il fianco resta stretto: gonne, falde e calzoni rientrano un poco tra la vita e il ginocchio, così la figura scende dritta e si apre solo in basso."""
    for p in pz:
        if not p.nome.startswith(('gonna_', 'sottana', 'grembiule', 'petalo', 'lembo_', 'coda_', 'calzone', 'capofascia', 'camp', 'filo')): continue
        z = p.v[:, 2]; m = liscio(.55, .88, z) * liscio(1.15, 1.05, z); p.v[:, 0] *= 1 - FIANCHI * m; p.v[:, 1] *= 1 - FIANCHI * .5 * m
        if p.nome.startswith('calzone') and comune.CLASSE == 'eclissario': s = 1 if p.nome.endswith('l') else -1; o = np.stack([s * np.interp(z, [.50, .90, 1.05], [.150, .105, .085]), np.interp(z, [.50, 1.0], [-.012, .004])], 1); k = (.07 * liscio(1.06, .96, z) if not DONNA else .15 * liscio(1.10, 1.04, z)) * liscio(.50, .62, z) + (.20 * liscio(.03, -.03, p.v[:, 1]) * liscio(1.10, 1.06, z) * liscio(.66, .90, z) if DONNA else 0); p.v[:, :2] = o + (p.v[:, :2] - o) * (1 - k)[:, None]
        if p.nome.startswith('calzone') and comune.CLASSE == 'eclissario': p.v[:, :2] *= 1 - .10 * liscio(1.05, 1.085, z)[:, None]      # l'orlo dei calzoni resta sotto la falda, non la buca alla cintura
SOTTO_CAPELLI = ('giacca', 'colletto', 'mantello', 'bavero', 'manica_l', 'manica_r', 'gorgiera')
def muro(pz): return bvh_pezzi(*[p for p in pz if p.nome.startswith(SOTTO_CAPELLI) and 'dentro' not in p.nome])
def indossa(c, ao, vestito, pelle):
    """Dopo la pittura: ogni pezzo passa sul suo corpo, poi spalle e braccia prendono la sua misura, ossa comprese."""
    T, A, *_ = braccia.asse(c); RIG = ('fodero_', 'lama', 'falce', 'falena', 'pettorale', 'corolla', 'alamaro', 'camp', 'fiocco')
    for p in vestito:
        if p.nome.startswith(RIG): Z = (1, 0) if p.nome.startswith(('lama', 'falce')) else (0,) if p.v[:, 2].min() > 1.05 else (0, 2); p.v = adatta.intero(p.v, adatta.forme(p.v + c.campo.sposta(p.v, Z, 0, .05), (0,), 0, p.nome) if Z != (1, 0) else p.v + c.campo.sposta(p.v, Z, 0, .05), True)
        elif 'arto' in p.att: adatta.vesti(c.campo, p); k = p.att['arto'][:, 0]; o = np.stack([np.interp(k, T, A[:, i]) for i in range(3)], 1) * V(1 if p.nome.endswith('l') else -1, 1, 1); p.v = o + (p.v - o) * (1 - .10 * liscio(-.15, .10, k) * liscio(1.9, 1.2, k))[:, None]
        else: adatta.vesti(c.campo, p)
        if p.nome.startswith(('bracciale_', 'ala_')):
            s = V(1 if p.nome.endswith('l') else -1, 1, 1); B = A * s; k = np.array([np.argmin(((B - x) ** 2).sum(1)) for x in p.v]); d = norm(B[min(len(B) - 1, k.max())] - B[max(0, k.min() - 1)]); o = B[k]; o = o + ((p.v - o) @ d)[:, None] * d; q = (p.v - B[-1]) @ d; p.v = o + (p.v - o) * (.88 - .15 * liscio(-.15, -.02, q))[:, None]
    nuove = adatta.accorcia({b.name: (b.parent.name if b.parent else None, np.array(b.head_local), np.array(b.tail_local)) for b in ao.data.bones}, vestito + pelle)
    bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
    for b in ao.data.edit_bones: b.use_connect = False; R = b.matrix.to_3x3(); _, h, t = nuove[b.name]; b.head, b.tail = Vector(h), Vector(t); b.align_roll(R.col[2])
    bpy.ops.object.mode_set(mode='OBJECT')
def copia(p): q = Pezzo(p.nome, p.v.copy(), p.f, p.uv.copy(), p.mat, {k: w.copy() for k, w in p.pesi.items()}, p.dens); q.att = p.att; return q
if __name__ == '__main__':
    a = sys.argv[1:]; opt = {a[i][2:]: a[i + 1] for i in range(2, len(a) - 1, 2)}; dati, lav = a[0], a[1]; os.makedirs(lav, exist_ok=True); lato = int(opt.get('lato', 2048)); t0 = time.time(); PES, F = opt.get('pesante') == '1', '_' + comune.CLASSE[0] + ('f' if DONNA else ''); abiti.VAR = capelli.VAR = pittura.VAR = 'b' if PES else opt.get('variante', 'a')
    bpy.ops.wm.read_factory_settings(use_empty=True); c, ao, vestito, pelle = costruisci(dati)
    # i capelli lunghi si posano sui vestiti: per lei bisogna sapere prima dove finiranno (la prova si fa su copie)
    if DONNA:
        pr = [copia(p) for p in vestito if p.nome.startswith(SOTTO_CAPELLI) and 'dentro' not in p.nome]
        for p in pr: adatta.vesti(c.campo, p)
        c.t_vesti = muro(pr)
    else: c.t_vesti = muro(vestito)
    if PES: vestito, pelle = [p for p in vestito if STACCA(p.nome) == 'guerriero'], []
    else: capelli.crea(c, pelle)
    fuori = tuple(x for x in os.environ.get('SENZA', '').split(',') if x); pz = [p for p in vestito + pelle if not (fuori and p.nome.startswith(fuori))]; T = lambda p: sum(len(q) - 2 for q in p.f); vuoti = [p.nome for p in pz if not p.f]; assert not vuoti, vuoti
    print('geometria', round(time.time() - t0, 1), 's; triangoli', sum(map(T, pz)), 'ossa', len(ao.data.bones)); print({p.nome: T(p) for p in pz if T(p) > 500})
    k = impacchetta(pz, lato); print('densità', round(k / 100, 2), 'pixel/cm'); 0 if PES else tagli.rettangoli(pz, lato, lav); rg.rasterizza(pz, lato); C, Nn, ORM, A = rg.dipingi(pz, c, lato); print('pittura', round(time.time() - t0, 1), 's')
    if DONNA: indossa(c, ao, vestito, pelle)
    fianchi(vestito)
    if comune.CHI == 'sciamana_f': figura(vestito)
    if not PES and abiti.VAR == 'a':      # che cosa resta addosso sotto la veste ricca: lo legge guerriero/pesante/finisci.mjs
        P, K = [], []
        for p in pz: P.append(np.array([p.v[list(q)].mean(0) for q in p.f])); K.append(np.full(len(p.f), p in pelle or STACCA(p.nome) != 'guerriero'))
        P, K = np.vstack(P), np.concatenate(K).astype(np.uint8); open(os.path.join(lav, f'corpo{F}.bin'), 'wb').write(np.uint32(len(P)).tobytes() + (P[:, [0, 2, 1]] * [1, 1, -1]).astype(np.float32).tobytes() + K.tobytes())
    bc = rg.imm(('pesante' if PES else 'guerriero') + '_bc', np.dstack([C, A]), lav, True); n = rg.imm(('pesante' if PES else 'guerriero') + '_n', Nn * .5 + .5, lav, False); orm = rg.imm(('pesante' if PES else 'guerriero') + '_orm', ORM, lav, False); mats = [rg.materiale(comune.CLASSE + ('_pesante' if PES else ''), bc, n, orm, False), rg.materiale(comune.CLASSE + ('_pesante' if PES else '') + '_stoffe', bc, n, orm, True)]; dove = [p.v for p in pz]
    for p in pz: p.v = p.v + np.array([6. if STACCA(p.nome) != 'guerriero' else 0., 0, 0])      # l'ombra del fodero, che si può togliere, non resta dipinta sul corpo
    ob = rg.mesh('guerriero', pz, lato, ao, mats)
    for p, v in zip(pz, dove): p.v = v
    na = int(opt.get('ao', 32)); ob.data.uv_layers.active = ob.data.uv_layers['cottura']      # nomi interni uguali al Guerriero: esportazione e gioco leggono gli stessi
    if na:
        s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = na; s.render.threads_mode = 'FIXED'; s.render.threads = 2; w = bpy.data.worlds.new('ao'); s.world = w; w.light_settings.distance = .22; im = bpy.data.images.new('ao', lato // 2, lato // 2)
        for m in mats: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t
        [o.select_set(False) for o in bpy.data.objects]; ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.bake(type='AO', margin=8); q = np.array(im.pixels[:]).reshape(lato // 2, lato // 2, 4)[::-1, :, 0]; q = disegni.sfoca(q, .8); ORM[..., 0] = np.clip(disegni.ridim(q, lato, lato), 0, 1)
        for p in pz:
            if p.gemello is not None: continue
            x, y, w, h = p.rett; z = np.s_[y:y + h, x:x + w, 0]
            if p.nome.startswith('occhio'): ORM[z] = np.maximum(ORM[z], .85)
            elif p.mat in ('capelli', 'massa'): ORM[z] = 1 - .16 * (1 - ORM[z])
            elif p.nome.startswith(('testa', 'mano')): pass
            else: ORM[z] = np.maximum(ORM[z], .58 if not p.nome.endswith(('dentro', 'dentro_l', 'dentro_r')) else .45)      # sotto le stoffe che si muovono non resta mai nero pieno
        for m in mats: m.node_tree.nodes.remove(m.node_tree.nodes.active)
        Image.fromarray((np.clip(ORM, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(lav, ('pesante' if PES else 'guerriero') + '_orm.png')); orm.reload(); print('occlusione', round(time.time() - t0, 1), 's')
    bpy.data.objects.remove(ob); gruppi = {}
    for p in pz: gruppi.setdefault(STACCA(p.nome), []).append(p)
    for nome, G in gruppi.items(): ob = rg.mesh(nome, G, lato, ao, mats if nome == 'guerriero' else mats[:1]); ob.data.name = nome + '_rete'; ob.data.uv_layers.remove(ob.data.uv_layers['cottura'])
    if PES: o = bpy.data.objects['guerriero']; o.name = 'pesante'; o.data.name = 'pesante_rete'; bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.abspath(lav), f'pesante{F}.blend')); sys.exit()
    if opt.get('tagli', '1') == '1': tagli.aggiungi(rg, capelli.tagli(c, muro(vestito)), pz, lato, ao, mats)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.abspath(lav), 'guerriero.blend'))
