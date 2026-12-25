"""Armatura pesante del Guerriero: modella e dipinge solo i pezzi nuovi, sulle ossa e sul corpo che ci sono già.
Uso: python -I ricetta.py <cartella mpfb2> <cartella di lavoro> [--lato 2048] [--ao 12]
Esce: pesante.blend (scheletro e pezzi nuovi), più corpo.npz (i pezzi del Guerriero che restano: serve a finisci.mjs per ritagliarli dal modello del gioco)."""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comune, bpy
import numpy as np
from PIL import Image
from geo import *
rg = comune.carica('ricetta.py', 'ricetta_g')
import disegni, vestiti, forma, pittura_p
def costruisci(dati):
    c, ao, pz = rg.costruisci(dati); vecchi = list(pz); vestiti.OSSA_EXTRA = dict(vestiti.OSSA_EXTRA); forma.crea(c, pz); nuovi = rg.versi([p for p in pz if p.nome.startswith('pes_')]); return c, ao, vecchi, nuovi
T = lambda p: sum(len(q) - 2 for q in p.f)
def lavora(costruisci, resta, chi='', mat='pesante'):
    """Tutta la catena, uguale per ogni corazza: costruisci(dati) -> corpo, scheletro, pezzi di prima, pezzi nuovi; resta(nome): quali pezzi di prima si vedono ancora. chi: '' o '_n' in coda ai nomi dei file."""
    a = sys.argv[1:]; opt = {a[i][2:]: a[i + 1] for i in range(2, len(a) - 1, 2)}; dati, lav = a[0], os.path.abspath(a[1]); os.makedirs(lav, exist_ok=True); lato = int(opt.get('lato', 2048)); na = int(opt.get('ao', 12)); t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True); c, ao, vecchi, pz = costruisci(dati); print('geometria', round(time.time() - t0, 1), 's; triangoli nuovi', sum(map(T, pz)), 'restano', sum(T(p) for p in vecchi if resta(p.nome))); print({p.nome: T(p) for p in pz})
    # per ogni pezzo vecchio: punti sparsi sulla superficie, e se resta o se ne va
    P, K = [], []
    for p in vecchi:
        ce = np.array([p.v[list(q)].mean(0) for q in p.f]); P.append(ce); K.append(np.full(len(ce), resta(p.nome)))
    P, K = np.vstack(P).astype(np.float32), np.concatenate(K).astype(np.uint8); open(f'{lav}/corpo{chi}.bin', 'wb').write(np.uint32(len(P)).tobytes() + P[:, [0, 2, 1]].__mul__(np.float32([1, 1, -1])).astype(np.float32).tobytes() + K.tobytes())
    k = impacchetta(pz, lato); print('densità', round(k / 100, 2), 'pixel/cm'); rg.rasterizza(pz, lato); C, Nn, ORM, A = rg.dipingi(pz, c, lato); print('pittura', round(time.time() - t0, 1), 's')
    bc = rg.imm(f'pesante{chi}_bc', np.dstack([C, A]), lav, True); n = rg.imm(f'pesante{chi}_n', Nn * .5 + .5, lav, False); orm = rg.imm(f'pesante{chi}_orm', ORM, lav, False); mats = [rg.materiale(mat, bc, n, orm, False), rg.materiale(mat + '_stoffe', bc, n, orm, True)]; ob = rg.mesh('pesante', pz, lato, ao, mats); ob.data.uv_layers.active = ob.data.uv_layers['cottura']
    # gli stessi pezzi, con il loro posto sull'immagine, per i corpi di donna (per_lei.py)
    import pickle; copia = {p.nome: Pezzo(p.nome, p.v.copy(), p.f, p.uv, p.mat, p.pesi, p.dens, p.alfa, p.doppia, p.angolo, **p.extra) for p in pz}
    for p in pz: q = copia[p.nome]; q.gemello = copia.get(p.gemello.nome) if p.gemello is not None else None; q.__dict__.update({k: getattr(p, k) for k in ('rett', 'dim') if hasattr(p, k)})
    pickle.dump(dict(pezzi=list(copia.values()), lato=lato, braccio=next(p for p in vecchi if p.nome == 'braccio_l').v), open(f'{lav}/pezzi{chi}.pkl', 'wb'))
    # il corpo che resta sotto: per l'occlusione e per le tavole di confronto, con le immagini di lavoro del Guerriero se ci sono
    if na:
        for p in vecchi: p.rett, p.dim = (0, 0, 8, 8), np.ones(2)
        corpo = rg.mesh('corpo', [p for p in vecchi if resta(p.nome) and not p.alfa], lato, ao, mats); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = na; s.render.threads_mode = 'FIXED'; s.render.threads = 2; w = bpy.data.worlds.new('ao'); s.world = w; w.light_settings.distance = .20; im = bpy.data.images.new('ao', lato // 2, lato // 2)
        for m in mats: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t
        [o.select_set(False) for o in bpy.data.objects]; ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.bake(type='AO', margin=8); q = np.array(im.pixels[:]).reshape(lato // 2, lato // 2, 4)[::-1, :, 0]; ORM[..., 0] = .34 + .66 * np.clip(disegni.ridim(disegni.sfoca(q, .8), lato, lato), 0, 1)      # mai nero: chi gioca lo vede di spalle e in ombra, e lì i panni diventavano buchi
        for m in mats: m.node_tree.nodes.remove(m.node_tree.nodes.active)
        Image.fromarray((np.clip(ORM, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{lav}/pesante{chi}_orm.png'); orm.reload(); bpy.data.objects.remove(corpo); print('occlusione', round(time.time() - t0, 1), 's')
    ob.data.uv_layers.remove(ob.data.uv_layers['cottura']); bpy.ops.wm.save_as_mainfile(filepath=f'{lav}/pesante{chi}.blend')
if __name__ == '__main__': lavora(costruisci, forma.resta)
