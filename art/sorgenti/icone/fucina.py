"""La fucina del Fabbro, scena vera in Blender: python3 fucina.py [--prova] [uscita.webp]
Focolare di pietra aperto a sinistra, incudine VUOTA al centro (il gioco ci appoggia il pezzo), attrezzi, tinozza e finestra a grata a destra."""
import sys, os, types
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from oggetti import *
from oggetti import _roccia
from mathutils import Vector
PROVA = '--prova' in sys.argv; K = 1.6 if PROVA else 1.
PIETRA = sasso('#6e6054', '#4a4038', '#15100d', .88); PIETRA2 = sasso('#a4968a', '#5a4e44', '#1c1612', .8); TRAVE = legno('#a87a4e', '#4a2e1c', '#180d07', .6); TRAVE_Y = legno('#a87a4e', '#4a2e1c', '#180d07', .6)
GREZZO = metallo('#c8beb2', '#4a443e', '#1c1815', .6, 1.8, .8, met=.7)
FERRACCIO = metallo('#d8cec0', '#4c4640', '#1a1613', .42, 1.6, 1., patina='#5a3018', quanta=0.)

def mura(F, riga=34, larga=(46, 92), alt=7, giunto=2.2, seme=1):
    """corsi di pietra irregolari, ogni blocco con la sua altezza, tono e scheggiatura"""
    r = np.random.default_rng(seme); X = F.X + F.rumore(20, ott=3) * 3; Y = F.Y + F.rumore(24, ott=3) * 3.4; h = np.zeros_like(F.h); t = np.zeros_like(F.h); y = F.y0 - 10
    while y < F.y1 + 10:
        a = riga * r.uniform(.8, 1.25); x = F.x0 - r.uniform(10, 60)
        while x < F.x1 + 20:
            w = r.uniform(*larga); d = np.minimum(np.minimum(X - x, x + w - X), np.minimum(Y - y, y + a - Y)) - giunto / 2; q = np.clip(d / 5, 0, 1); h = np.maximum(h, np.sqrt(np.clip(1 - (1 - q) ** 2, 0, 1)) * alt * r.uniform(.6, 1.15) * (d > 0)); t = np.where(d > 0, r.uniform(0, 1), t); x += w
        y += a
    F.h += h + F.rumore(11, ott=5) * 2.4 + F.rumore(2.4, ott=2) * .5; return t
def parete(x0, y0, x1, y1, mappa, passo=.7, mat=None, seme='m', **k):
    F = Foglio(x0, y0, x1, y1, passo * K, seme); t = mura(F, **k); F.strato(1, mat or PIETRA); F.strato(gr(.5, 1, t) * .45, tinta('#0e0a08', .9)); F.strato(gr(.45, 0, t) * .25, tinta('#8a6a50', .9)); return F.fine(mappa)
def colonna(prof, mat, x=0, z=0, esp=8, passo=.5, rilievo=None, trasf=None, seme='col', sopra_=True):
    """volume verticale a pianta quadra smussata (o tonda, esp=2): prof = [(y, mezza x, mezza z)]"""
    P = np.array(prof, float); R = P[:, 1].max(); F = foglio_tondo(R, P[0, 0], P[-1, 0], passo * K, seme); F.strato(1, mat); rilievo and rilievo(F); c, s_ = np.sin(F.A), np.cos(F.A); n = (np.abs(c) ** esp + np.abs(s_) ** esp) ** (-1 / esp); wx, wz = np.interp(F.Y, P[:, 0], P[:, 1]) + F.h, np.interp(F.Y, P[:, 0], P[:, 2]) + F.h; F.fine(lambda *_: (x + c * n * wx, -F.Y, z + s_ * n * wz), trasf=trasf)
    if sopra_:   # faccia di sopra
        _, X, Z = P[0]; G = Foglio(-X, -Z, X, Z, passo * K, seme + 's'); G.sagoma(((np.abs(G.X / X) ** esp + np.abs(G.Y / Z) ** esp) < 1).astype(np.float32)); G.h = G.rumore(12, ott=3) * .3; G.strato(1, mat); G.fine(lambda a, b, h: (x + a, -P[0, 0] + h, z + b), trasf=trasf)
def trave(a, b, w, d=None, mat=None, seme='tr', M=None):
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); v = (b - a) / L; F = foglio_tondo(w, 0, L, .7 * K, seme + str(a[0])); F.h = F.rumore(3, ott=3, sx=1, sy=16) * 1.1 + F.rumore(26, ott=2) * 1.2 - gr(.75, .95, F.rumore(2.4, sx=1, sy=30)) * 1.8; F.strato(1, mat or TRAVE)
    v2 = v * [1, -1, 1]; lato_ = unita(np.cross(v2, [0, 0, 1.])); su = np.cross(lato_, v2); c, s_ = np.sin(F.A), np.cos(F.A); n = (np.abs(c) ** 9 + np.abs(s_) ** 9) ** (-1 / 9); R1, R2 = w + F.h, (d or w) + F.h; O = a * [1, -1, 1]; P = O + v2 * F.Y[..., None] + lato_ * (c * n * R1)[..., None] + su * (s_ * n * R2)[..., None]; F.fine(lambda *_: (P[..., 0], P[..., 1], P[..., 2]), trasf=M)

def scena():
    r = np.random.default_rng(8)
    # muro di fondo e pavimento
    parete(-430, -260, 430, 175, lambda x, y, h: (x, -y, -170 + h), .9, seme='fondo', riga=42, larga=(54, 118), alt=9, seme_=0) if 0 else parete(-430, -260, 430, 175, lambda x, y, h: (x, -y, -170 + h), .9, seme='fondo', riga=42, larga=(54, 118), alt=9)
    F = Foglio(-430, -180, 430, 260, 1. * K, 'pav'); t = mura(F, 58, (70, 140), 3.4, 2.4, 5); F.strato(1, PIETRA2); F.strato(gr(.4, 1, t) * .5, tinta('#120d0a', .8)); F.fine(lambda x, y, h: (x, -150 + h, y))
    # pali e travi con mensole intagliate
    for x in (-148, 208): trave((x, -230, -140), (x, 152, -140), 13, 13, TRAVE_Y, 'palo'); fregio(f'M{x-13} -150 L{x+13} -150 L{x+13} -112 Q{x+16} -128 {x+44} -132 L{x+52} -150 L{x-52} -150 L{x-44} -132 Q{x-16} -128 {x-13} -112 Z', [spirale(x + v * 30, -141, 5, 1.4, 0, v) for v in (1, -1)], TRAVE, None, z=-126, alt=8, bis=4, w=2, retro=False, passo=.5 * K)
    trave((-430, -164, -132), (430, -164, -132), 16, 15, seme='arch')
    # --- focolare aperto
    fx = -246; colonna([(56, 92, 62), (66, 96, 66), (72, 90, 60), (82, 88, 58), (138, 90, 60), (142, 98, 68), (156, 100, 70)], PIETRA2, fx, -40, 14, .6, seme='foc', rilievo=lambda F: (F.__setattr__('h', F.rumore(10, ott=5) * 1.6 + F.rumore(2.2, ott=2) * .4), F.h.__isub__(gr(1.6, .8, np.abs((F.X / 46 + .5 * (F.Y > 104)) % 1 * 46 - 1.6)) * gr(78, 80, F.Y) * gr(140, 138, F.Y) * 2.6), F.h.__isub__(gr(1.4, .6, np.abs(F.Y - 108)) * 2.6), F.strato(gr(.3, .7, F.cordone([l for a in np.arange(-430, 431, 46) for l in (spirale(a, 94, 8, 1.6, 90, 1), spirale(a + 23, 124, 8, 1.6, 90, 1))], 2.4, 1.6)) * .55, sasso('#c4b4a0', '#7a6c5e', '#2a221c'))))
    colonna([(48, 84, 54), (57, 88, 58)], FERRACCIO, fx, -40, 12, .6, seme='telaio', rilievo=lambda F: F.borchie([(a, 52.5) for a in np.arange(-260, 261, 26.)], 3, mat=FERRO))
    # letto di brace: carboni veri con crepe accese
    G = Foglio(-80, -50, 80, 50, 1.2 * K, 'letto'); G.h = 14 * np.sqrt(np.clip(1 - (G.X / 84) ** 2 - (G.Y / 56) ** 2, 0, 1)) + G.rumore(7, ott=3) * 4; G.strato(1, rovente(sasso('#5a4038', '#241612', '#0a0504'), '#ff4408', 5., lambda s: gr(-.1, .7, s.rumore(9, ott=3) + .2))); G.fine(lambda x, y, h: (fx + x, -48 + h, -40 + y))
    for k in range(78 if not PROVA else 40):
        a, q = r.uniform(0, 7), r.uniform(0, 1) ** .6; x, z = math.cos(a) * q * 72, math.sin(a) * q * 44; _roccia(r.uniform(6, 11), matrice((r.uniform(0, 90), r.uniform(0, 360), 0), (fx + x, -44 + 17 * (1 - q * q) + r.uniform(0, 3), -40 + z)), sasso('#7a6a60', '#2a1f1b', '#0c0706'), r.uniform(.14, .3), int(r.integers(1, 999)), (1, .8, 1), '#ff4a0c', 3.4 * r.uniform(.5, 1.6) * (1.2 - q * .6))
    fiamme(fx, 34, -40, r)
    # cappa di pietra e ferro sopra il fuoco
    colonna([(-260, 44, 34), (-150, 46, 36), (-96, 86, 60), (-90, 90, 63)], PIETRA2, fx, -52, 10, .8, seme='cappa', rilievo=lambda F: F.__setattr__('h', F.rumore(12, ott=5) * 2.2 - gr(1.8, .8, np.abs(F.Y % 27 - 1.8)) * 2.6), sopra_=False); colonna([(-92, 92, 65), (-76, 94, 67)], FERRACCIO, fx, -52, 10, .7, seme='orlo', rilievo=lambda F: F.borchie([(a, -84) for a in np.arange(-270, 271, 27.)], 3.4, mat=FERRO), sopra_=False)
    # --- ceppo e incudine
    cx, cz = 0, 60; colonna([(92, 62, 50), (96, 64, 52), (140, 66, 54), (166, 72, 60)], legno('#b08254', '#54351f', '#1c0f08', .7), cx, cz, 2, .5, seme='ceppo', rilievo=lambda F: F.__setattr__('h', F.rumore(5, ott=3, sx=.8, sy=9) * 2.6 - gr(.6, .9, F.rumore(3, sx=1, sy=22)) * 3)); colonna([(112, 66, 54), (122, 66.5, 54.5)], FERRACCIO, cx, cz, 2, .5, seme='cer', rilievo=lambda F: (F.__setattr__('h', F.h + 1.6), F.borchie([(a, 117) for a in np.arange(-190, 191, 24.)], 2.8, mat=FERRO)), sopra_=False)
    inc = metallo('#efe6da', '#5a544e', '#201c19', .34, 1.6, 1.1); colonna([(72, 34, 22), (76, 44, 28), (84, 56, 34), (93, 60, 36)], inc, cx, cz, 5, .4, seme='base'); colonna([(52, 46, 24), (60, 28, 19), (68, 26, 18), (76, 36, 24)], inc, cx, cz, 5, .4, seme='vita'); colonna([(30, 66, 25), (31.2, 67, 26), (46, 66, 25.5), (54, 52, 23)], inc, cx + 8, cz, 9, .35, seme='tavola', rilievo=lambda F: F.__setattr__('h', F.rumore(9, ott=3) * .5))
    tubo(liscia([(-54, 43, cz), (-76, 42, cz), (-100, 38, cz), (-122, 32, cz)], passi=14), (15, 13.5, 9, 1.4), inc, passo=.4 * K, ell=1.2); T = Foglio(-56, -24, 72, 24, .35 * K, 'specchio'); T.sagoma(gr(24.4, 24, np.abs(T.Y))); T.h = T.rumore(10, ott=3) * .25 - _graffi_(T) * .3; T.strato(1, metallo('#fff6ea', '#a49c92', '#4e4842', .2, 3., .6)); T.fine(lambda x, y, h: (x, -29.6 + h, cz + y))
    # --- finestra a grata, notte fredda fuori
    wx, wy = 116, -62; N = Foglio(wx - 56, wy - 46, wx + 56, wy + 46, 2., 'notte'); N.strato(1, lambda s: (lin('#0a1424') * np.ones(s.h.shape + (3,)), 0., 1., lin('#3c5c94') * (.12 + .34 * np.clip((s.Y - s.y0) / -92 + 1, 0, 1))[..., None])); N.fine(lambda x, y, h: (x, -y, -158))
    for q in ((-58, 0), (58, 0)): trave((wx + q[0], wy - 54, -152), (wx + q[0], wy + 54, -152), 6, 8, seme='fi')
    for q in (-50, 50): trave((wx - 64, wy + q, -150), (wx + 64, wy + q, -150), 6.5, 9, seme='fo')
    for a in (-28, 0, 28): trave((wx + a, wy - 46, -152), (wx + a, wy + 46, -152), 2.4, 3, seme='gr')
    for a in (-24, 0, 24): trave((wx - 54, wy + a, -151), (wx + 54, wy + a, -151), 2.4, 3, seme='gs')
    # --- rastrelliera e attrezzi
    trave((226, -98, -112), (430, -98, -112), 6, 6, seme='ras')
    s = FASCE[1]
    def chiodo(x): tubo([(x, -98, -106), (x, -96, -92), (x, -100, -88)], 1.7, FERRACCIO, passo=.5)
    def martello(x, k, a): M = [matrice(sposta=(0, 0, 0), scala=k), matrice((0, 0, a), (x, 88, -92))]; tubo([(0, -4, 0), (0, 74, 0)], (3.4, 3, 4), TRAVE_Y, M, ell=.8); colonna([(70, 12, 9), (72, 13, 10), (88, 13, 10), (90, 12, 9)], inc, 0, 0, 7, .4, trasf=M, seme='mz'); fregio('M-13 71 L-30 74 L-34 80 L-30 86 L-13 89 Z', None, inc, M, alt=8, bis=5); fregio('M13 70 L26 69 L28 80 L26 91 L13 90 Z', None, inc, M, alt=9, bis=3)
    chiodo(246); martello(246, 1., 3); chiodo(284)
    for v in (1, -1): tubo(liscia([(284 + v * 7, -92, -90), (284 + v * 5, -50, -90), (284 - v * 1, -22, -90 + v * 2), (284 - v * 11, 0, -90), (284 - v * 3, 20, -90)], passi=14), (2.4, 2.8, 4, 3.4, 2), FERRACCIO, passo=.5 * K)
    cabochon(284, -20, 4.4, '#8a8078', None, z=-86, forza=0, ell=1); chiodo(322); M = matrice((0, 0, -2), (322, 90, -92)); tornito([(0, 3), (20, 4.4), (24, 5)], TRAVE_Y, M, 0); fregio('M-7 24 L7 24 L6 92 L0 104 L-6 92 Z', ['M0 32 L0 88'], inc, M, alt=3, bis=3.4, w=1.6); fregio('M-12 22 L12 22 L12 27 L-12 27 Z', None, FERRACCIO, M, alt=4, bis=2)
    # tinozza d'acqua con doghe
    bx, bz = 264, 10; pr = [(62, 48), (68, 49), (110, 50), (156, 45)]; F = foglio_tondo(50, 62, 156, .5 * K, 'tino'); q = (F.X / 17.4) % 1; F.h = -np.exp(-(np.minimum(q, 1 - q) / .045) ** 2) * 2.4 + F.rumore(3, ott=3, sx=1, sy=14) * 1.; F.strato(1, legno('#b48858', '#5e3c24', '#1e110a', .55))
    for y in (76, 140): k = gr(5.4, 4.9, np.abs(F.Y - y)); F.h = F.h * (1 - k) + k * 2.6; F.strato(k, FERRACCIO); F.borchie([(a, y) for a in np.arange(-150, 151, 30.)], 2.4, mat=FERRO)
    F.fine(tornio(F, pr, 1, bx, bz)); tornito([(62, 48), (62.5, 43), (90, 43)], TRAVE_Y, None, bx, z=bz); W = Foglio(-44, -44, 44, 44, 1., 'acqua'); d = np.hypot(W.X, W.Y); W.sagoma(gr(43.5, 43, d)); W.h = W.rumore(16, ott=3) * 1.; W.strato(1, tinta('#0a1418', .06)); W.fine(lambda x, y, h: (bx + x, -72 + h, bz + y)); tubo([(bx - 10, 100, bz + 6), (bx + 22, 20, bz - 8)], (2.6, 2.4), FERRACCIO); tubo([(bx + 22, 22, bz - 8), (bx + 30, -2, bz - 12)], (4.4, 3.6), TRAVE_Y)
    # davanti: lingotti, tenaglie a terra, cesto di carbone, spade da finire appoggiate al muro
    for x, z, a in ((96, 118, 12), (120, 108, -8), (108, 113, 4)): fregio('M-22 -7 L22 -7 L26 7 L-26 7 Z', None, FERRACCIO, [matrice((-62, a, 0), (x, -138 + (x == 108) * 13, z))], alt=10, bis=5)
    mola = [matrice((0, -28, 0), (172, -64, -62))]; t = np.radians(np.arange(0, 360, 4))
    for z, l in ((-9, -1), (0, 1)): fregio([np.stack([np.cos(t) * 41, np.sin(t) * 41], -1)], [spirale(0, 0, 33, 2.4, 0, 1)] if 0 else None, sasso('#a89a88', '#6e6252', '#2a231c', .8), [matrice((0, 0 if l > 0 else 180, 0), (0, 0, z)), *mola], alt=5, bis=4, solchi=[np.stack([np.cos(t) * 34, np.sin(t) * 34], -1)] if 0 else None, retro=False, passo=.35 * K)
    tornito([(-26, .1), (-25.5, 5), (-19, 6), (-18, 3.4), (18, 3.4), (19, 6), (25.5, 5), (26, .1)], FERRACCIO, [matrice((90, 0, 0), (0, 0, -4)), *mola], 0)
    for z in (-21, 13):
        for v in (1, -1): trave((v * 3, -4, z), (v * 30, 84, z), 4, 4, TRAVE_Y, f'mo{z}', M=mola)
        trave((-24, 56, z), (24, 56, z), 3.4, 3, TRAVE_Y, f'mt{z}', M=mola)
    tubo([(0, 0, 16), (0, 0, 24), (13, 12, 25), (14, 13, 36)], (2.2, 2.2, 2.2, 2.6), FERRACCIO, mola)
    c = [(126, 22), (130, 30), (150, 27), (158, 25)]; tornio_f(c, SABBIA, None, x=-118, z=92, rilievo=lambda F: F.__setattr__('h', (np.sin(F.X * .55) * np.sin(F.Y * .8 + (np.floor(F.X * .55 / math.pi) % 2) * math.pi) * .5 + .5) * 3.4), seme='cesto')
    for k in range(16): _roccia(r.uniform(5, 8), matrice((r.uniform(0, 90), r.uniform(0, 90), 0), (-118 + r.normal(0, 10), -124 + r.uniform(-2, 6), 92 + r.normal(0, 9))), sasso('#6a605a', '#1e1a18', '#080606'), None, int(r.integers(1, 999)))
def _graffi_(F):
    from base import _graffi
    return _graffi(F, 2, 16)
def fiamme(x0, y0, z0, r, L=1.5, H=1.5, P=.9):
    """fuoco vero: un volume che brucia, rumore stirato verso l'alto che si restringe salendo"""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x0 / 100, -y0 / 100 + H / 2 - .04, z0 / 100)); o = bpy.context.object; o.scale = (L, H, P); m = bpy.data.materials.new('fuoco'); m.use_nodes = True; o.data.materials.append(m); T = m.node_tree; T.nodes.clear(); N, K_ = T.nodes.new, T.links.new
    def op(o_, a, b=None, c=False):
        n = N('ShaderNodeMath'); n.operation = o_; n.use_clamp = c
        for k, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[k].default_value = v
            else: K_(v, n.inputs[k])
        return n.outputs[0]
    g = N('ShaderNodeNewGeometry'); q = N('ShaderNodeSeparateXYZ'); K_(g.outputs['Position'], q.inputs[0]); x, y, z = (op('SUBTRACT', q.outputs[k], v) for k, v in ((0, x0 / 100), (1, -y0 / 100 - .04), (2, z0 / 100))); t = op('DIVIDE', y, H, True)
    def rum(sx, sy, seme, det, dist):
        c = N('ShaderNodeCombineXYZ'); K_(op('MULTIPLY', x, sx), c.inputs[0]); K_(op('ADD', op('MULTIPLY', y, sy), seme), c.inputs[1]); K_(op('MULTIPLY', z, sx), c.inputs[2]); n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = det; n.inputs['Distortion'].default_value = dist; K_(c.outputs[0], n.inputs[0]); return n.outputs[0]
    onda = op('MULTIPLY', op('SUBTRACT', rum(1.4, 1.9, 3.3, 1, 0), .5), op('MULTIPLY', t, 1.5)); X = op('ADD', x, onda); lar = op('ADD', op('MULTIPLY', op('POWER', op('SUBTRACT', 1, t), .8), .62), .03); R = op('DIVIDE', op('SQRT', op('ADD', op('MULTIPLY', X, X), op('MULTIPLY', op('MULTIPLY', z, z), 2.6))), lar)
    f = op('SUBTRACT', op('ADD', op('MULTIPLY', rum(5.2, 1.7, 7.1, 3, .9), 2.3), .02), op('ADD', op('MULTIPLY', op('POWER', R, 2.), .62), op('MULTIPLY', t, .78))); f = op('MULTIPLY', op('SUBTRACT', f, .42), 1.7, True); f = op('MULTIPLY', f, op('MULTIPLY', op('SUBTRACT', 1, t), 3, True))
    c = N('ShaderNodeValToRGB'); e = c.color_ramp.elements; e[0].position = 0; e[0].color = (.9, .035, .002, 1); e[1].position = 1; e[1].color = (1, .52, .12, 1); a = e.new(.4); a.color = (1, .17, .012, 1); K_(f, c.inputs[0])
    em = N('ShaderNodeEmission'); K_(c.outputs[0], em.inputs[0]); K_(op('MULTIPLY', op('POWER', f, 1.35), 15), em.inputs[1]); u = N('ShaderNodeOutputMaterial'); K_(em.outputs[0], u.inputs['Volume']); o.visible_shadow = False; bpy.context.scene.cycles.volume_step_rate = .35
def monta():
    from base import _ogg
    s = bpy.context.scene; mondo(.10)
    def punto(p, c, e, r_): l = bpy.data.lights.new('p', 'POINT'); l.energy = e; l.color = lin(c); l.shadow_soft_size = r_; o = bpy.data.objects.new('p', l); o.location = p; s.collection.objects.link(o)
    punto((-2.46, .1, -.1), '#ff7a28', 230, .4); punto((-2.3, -.3, .7), '#ff6a1c', 150, .3)
    luce((-1.2, 2.6, 3.2), (0, -.4, .3), '#ffcf9a', 230, 1.6); luce((1.2, .75, -1.0), (.3, -.9, 1.2), '#7aa8ff', 30, .7); luce((3., 3.2, -1.2), (.3, -.4, .6), '#86aef0', 70, 1.); luce((3.6, 1.8, 2.4), (2.2, -.4, -.6), '#ffb880', 150, 1.5); luce((.2, .8, -1.25), (0, .3, -1.8), '#ff9a50', 14, .8)
    c = bpy.data.cameras.new('c'); c.lens = 50; c.sensor_width = 36; o = bpy.data.objects.new('c', c); o.location = (0, .95, 9.6); o.rotation_euler = (-math.atan2(1.07, 9.6), 0, 0); s.collection.objects.link(o); s.camera = o; c.dof.use_dof = True; c.dof.focus_distance = 9.05; c.dof.aperture_fstop = .55
def finisci(v, us, W=1380, H=615):
    x = np.maximum(v[..., :3], 0) * 1.05; k = v.shape[1] / W; rg = np.random.default_rng(4)
    # velo di fumo caldo vicino al fuoco e alone delle fiamme
    b = sum(nd.gaussian_filter(np.clip(x - .9, 0, 6), (q * k, q * k, 0)) * w for q, w in ((4, .35), (18, .30), (60, .30))); x = x + b; yy, xx = np.mgrid[0:v.shape[0], 0:v.shape[1]] / k
    for cx, cy, r_, c, f in ((240, 330, 520, '#ff8a3c', .05), (690, 190, 260, '#c87038', .035), (925, 190, 230, '#6a94d8', .035)): x = x + (np.exp(-(((xx - cx) ** 2 + (yy - cy) ** 2) / r_ ** 2) * 1.6) * f)[..., None] * lin(c)
    # scintille in volo
    im = Image.new('L', (v.shape[1] * 2, v.shape[0] * 2)); d = ImageDraw.Draw(im)
    for _ in range(95): a = 90 + rg.uniform(0, 1) ** 1.7 * 760; y = rg.uniform(40, 470); q = rg.uniform(.5, 1.5) * k * 2; t = rg.uniform(-.9, .9); l = rg.uniform(1, 6) * k * 2; X, Y = a * k * 2, y * k * 2; d.line([(X, Y), (X + math.sin(t) * l, Y - math.cos(t) * l)], fill=int(rg.uniform(90, 255)), width=max(1, int(q * 1.6)))
    sc = np.asarray(im.resize((v.shape[1], v.shape[0]), Image.BOX), np.float32)[..., None] / 255; x = x + sc * lin('#ff9a30') * 2.6 + nd.gaussian_filter(sc, (3 * k, 3 * k, 0)) * lin('#ff6a14') * 2.2
    x = x * (1 - .55 * np.clip(((xx / W - .5) ** 2 * 2.4 + (yy / H - .46) ** 2 * 1.9), 0, 1))[..., None]
    c = np.clip((x * (2.51 * x * .8 + .03)) / (x * (2.43 * x * .8 + .59) + .14), 0, 1) ** (1 / 2.2); c = c * .55 + _penn(c, max(1, int(round(1.6 * k)))) * .45; Y = c.mean(-1); c = np.clip(c + ((Y - nd.gaussian_filter(Y, 1. * k)) * .55 + (Y - nd.gaussian_filter(Y, 14 * k)) * .18)[..., None], 0, 1)
    Image.fromarray((c * 255).astype(np.uint8)).resize((W, H), Image.LANCZOS).save(us, **({} if us.endswith('.png') else dict(quality=84, method=6)))
def _penn(c, r):
    from base import _pennello
    return _pennello(c, None, r)
if __name__ == '__main__':
    us = next((a for a in sys.argv[1:] if a.endswith(('.webp', '.png'))), os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../apps/client/public/icone/fucina.webp')))
    pulisci(); s = bpy.context.scene; s.render.film_transparent = False; s.cycles.max_bounces = 4; s.cycles.adaptive_threshold = .03; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'; scena(); monta(); k = .6 if PROVA else 1.2; s.render.resolution_x, s.render.resolution_y = int(1380 * k), int(615 * k); s.render.resolution_percentage = 100; s.cycles.samples = 28 if PROVA else 56
    import tempfile
    f = os.path.join(tempfile.gettempdir(), f'fucina-{os.getpid()}.exr'); q = s.render.image_settings; q.file_format = 'OPEN_EXR'; q.color_mode = 'RGBA'; q.color_depth = '32'; s.render.filepath = f; bpy.ops.render.render(write_still=True); i = bpy.data.images.load(f); i.colorspace_settings.name = 'Non-Color'; w, h = i.size; v = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(v); os.remove(f); v = v.reshape(h, w, 4)[::-1].copy(); np.save(us.rsplit('.', 1)[0] + '.npy', v) if PROVA else None; finisci(v, us); print('fatto', us, os.path.getsize(us))
