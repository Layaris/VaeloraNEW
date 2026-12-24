"""Stoffe vere: ogni telo è simulato da Blender sopra il corpo già in posa. La maglia fitta dà le pieghe alla texture, quella rada va nel gioco."""
import numpy as np, bpy, time as _t
from geo import *

def _ogg(nome, v, f):
    me = bpy.data.meshes.new(nome); me.from_pydata(np.asarray(v).tolist(), [], [list(q) for q in f]); me.update(); o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o); return o

def simula(v, f, fermo, urti, passi=45, agio=0.0, massa=.25, tira=18, piega=.35, aria=1.2, spess=.006, qual=5, riposo=None, amico=8, vento=None, attrito_=5, gonfia=0.0, sfrega=.0):
    """v, f: maglia di partenza. fermo 0..1: quanto resta appuntato. urti: [(v, f, spessore)]. agio > 0: stoffa più grande di così (fa pieghe). riposo: forma del cartamodello."""
    t0_ = _t.time(); s = bpy.context.scene; s.frame_start, s.frame_end = 1, passi; s.frame_set(1); s.gravity = (0, 0, -9.81); o = _ogg('telo', v, f); g = o.vertex_groups.new(name='fermo'); [g.add([i], float(k), 'REPLACE') for i, k in enumerate(fermo) if k > .001]; cor = []
    for n, (cv, cf, sp) in enumerate(urti):
        # Blender spinge fuori dal lato della normale: i teli girati verso dentro vanno rovesciati, altrimenti risucchiano
        cv = np.asarray(cv, float); t = np.array([q[:3] for q in cf]); nn = np.cross(cv[t[:, 1]] - cv[t[:, 0]], cv[t[:, 2]] - cv[t[:, 0]]); mm = cv[t].mean(1)
        if (nn * (mm - mm.mean(0)) * V(1, 1, 0)).sum() < 0: cf = [tuple(q)[::-1] for q in cf]
        q = _ogg(f'urto{n}', cv, cf); q.modifiers.new('c', 'COLLISION'); q.collision.thickness_outer = sp; q.collision.thickness_inner = .03; q.collision.cloth_friction = attrito_; q.collision.damping = .5; cor.append(q)
    if riposo is not None:
        o.shape_key_add(name='Basis'); k = o.shape_key_add(name='riposo'); k.data.foreach_set('co', np.asarray(riposo, np.float32).ravel())
    m = o.modifiers.new('t', 'CLOTH'); q = m.settings; q.quality = qual; q.mass = massa; q.air_damping = aria; q.tension_stiffness = q.compression_stiffness = tira; q.shear_stiffness = tira * .5; q.bending_stiffness = piega; q.tension_damping = q.compression_damping = amico; q.shear_damping = amico; q.bending_damping = .5; q.vertex_group_mass = 'fermo'; q.pin_stiffness = 6; q.shrink_min = q.shrink_max = -agio
    if riposo is not None: q.rest_shape_key = k
    if gonfia: q.use_pressure = True; q.uniform_pressure_force = gonfia
    m.collision_settings.collision_quality = 2; m.collision_settings.distance_min = spess; m.collision_settings.use_self_collision = False; m.point_cache.frame_start, m.point_cache.frame_end = 1, passi
    for i in range(1, passi + 1): s.frame_set(i)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); w = np.zeros(len(v) * 3, np.float32); e.data.vertices.foreach_get('co', w); w = w.reshape(-1, 3).astype(float)
    for x in [o] + cor: d = x.data; bpy.data.objects.remove(x); bpy.data.meshes.remove(d)
    s.frame_set(1); print('  simulata', len(v), 'punti,', [len(u[0]) for u in urti], round(_t.time() - t0_, 1), 's', flush=True); return w

def fuori(v, t, d, giri=1, liscia_=None):
    """Riporta fuori dalla superficie t i punti rimasti dentro o troppo vicini."""
    v = v.copy()
    for _ in range(giri):
        C, N = vicino(t, v); h = ((v - C) * N).sum(1); k = h < d; v[k] = C[k] + N[k] * d
    return v

def tubo_griglia(p, G, chiusa):
    pass

class Telo:
    """Griglia (nv, nu) fitta: si simula, poi si dirada di k. Le UV sono quelle del cartamodello, in metri."""
    def __init__(s, G, chiuso=False):
        s.G = np.asarray(G, float); s.nv, s.nu = s.G.shape[:2]; s.chiuso = chiuso; s.R = s.G.copy()
    def facce(s, nu=None, nv=None):
        nu, nv = nu or s.nu, nv or s.nv; F = [(j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i) for j in range(nv - 1) for i in range(nu - 1)]
        if s.chiuso: F = [tuple((q // nu) * nu + (q % nu) % (nu - 1) for q in f) for f in F]
        return F
    def simula(s, fermo, urti, **k):
        """fermo: (nv, nu). Se chiuso l'ultima colonna è la prima."""
        v = s.G.reshape(-1, 3); F = s.facce(); us = sorted({i for q in F for i in q}); m = {a: b for b, a in enumerate(us)}; r = s.R.reshape(-1, 3)[us] if k.pop('usa_riposo', False) else None
        w = simula(v[us], [tuple(m[i] for i in q) for q in F], np.broadcast_to(fermo, (s.nv, s.nu)).ravel()[us], urti, riposo=r, **k); v = v.copy(); v[us] = w; s.G = v.reshape(s.nv, s.nu, 3)
        if s.chiuso: s.G[:, -1] = s.G[:, 0]
        return s
    def liscia(s, n=1):
        G = s.G
        for _ in range(n):
            G[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4
            if s.chiuso: H = G[:, :-1]; H = (np.roll(H, 1, 1) + 2 * H + np.roll(H, -1, 1)) / 4; G[:, :-1] = H; G[:, -1] = H[:, 0]
            else: G[:, 1:-1] = (G[:, :-2] + 2 * G[:, 1:-1] + G[:, 2:]) / 4
        return s
    def pezzo(s, nome, mat, ku, kv, inverti=False, spess=0., separa=True, **k):
        R = s.R; du = np.linalg.norm(np.diff(R, axis=1), axis=2).mean(0); dv = np.linalg.norm(np.diff(R, axis=0), axis=2).mean(1); U, W = np.meshgrid(np.r_[0, np.cumsum(du)], np.r_[0, np.cumsum(dv)]); uv = np.stack([U, W], -1)
        assert (s.nu - 1) % ku == 0 and (s.nv - 1) % kv == 0, (nome, s.nu, s.nv); g = s.G[::kv, ::ku].copy()
        p = griglia(nome, g, mat, uv=uv[::kv, ::ku], inverti=inverti, **k); h = griglia('h', s.G, mat, uv=uv, inverti=inverti); p.fitta = (h.v, h.f, h.uv); p.gu = uv[::kv, ::ku]
        if spess: doppio(p, spess, False)
        return p
    def urto(s, sp=.004): return (s.G.reshape(-1, 3), s.facce(), sp)

def urto_corpo(c, sp=.006):
    """Il corpo come ostacolo, senza volto né dita: sono fittissimi e la stoffa non li tocca."""
    if not hasattr(c, 'ostacolo'):
        no = sum(w for n, w in c.w.items() if n.split('_')[0] in ('index', 'middle', 'ring', 'pinky', 'thumb', 'ball')) + np.where(c.v[:, 2] > c.ossa['head'][1][2] + .02, c.w['head'], 0); f = [q for q in c.f if max(no[i] for i in q) < .5]; us = np.array(sorted({i for q in f for i in q})); m = {a: b for b, a in enumerate(us)}; c.ostacolo = (c.v[us], [tuple(m[i] for i in q) for q in f])
    return (*c.ostacolo, sp)
def urto_pezzo(p, sp=.004): return (p.v, p.f, sp)
