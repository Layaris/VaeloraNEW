"""Corazza, tenuta, giaco, veste (2 x 2 caselle): busti vuoti cuciti a strati su un torace vero. Spazio 200 x 200, centro x=100."""
from figure import *
from armi import loto,  _sp

def corpo(W, prof=.62, piu=0):
    """profondità del torace: W = [(y, mezza larghezza)]"""
    Y, L = np.array(W, float).T
    def z(x, y): w = np.interp(y, Y, L); return np.sqrt(np.clip(1 - np.clip(np.abs(x - 100) / w, 0, .985) ** 2, 0, 1)) * w * prof + piu
    return z
def sopra(z, off=0, k=1.):
    """mappa: il foglio sta sul corpo e il rilievo esce lungo la normale"""
    def f(x, y, h):
        e = .8; dx = (z(x + e, y) - z(x - e, y)) / 2 / e; dy = (z(x, y + e) - z(x, y - e)) / 2 / e; dx, dy = np.clip(dx, -1.6, 1.6), np.clip(dy, -1, 1); n = np.sqrt(1 + dx * dx + dy * dy); H = h * k + off; return x - dx / n * H, -(y - dy / n * H), z(x, y) + H / n
    return f
def pezza(sag, mat, mappa, M, alt=1.6, bis=2., bordo=0, mb=None, orn=None, mo=None, wo=1.5, cuci=None, borchie=None, mbo=None, opera=None, strappi=0, passo=.4, seme='pz', soglia=0):
    P = np.concatenate(_sp(sag)); F = Foglio(P[:, 0].min() - 1, P[:, 1].min() - 1, P[:, 0].max() + 1, P[:, 1].max() + 1, passo, seme); F.sagoma(sag)
    if strappi: t = F.rumore(5, ott=3) * strappi + np.abs(F.rumore(2.2, sy=9)) * strappi * .7; F.sagoma((F.ds - np.clip(t, 0, 9) * gr(.72, .95, (F.Y - F.y0) / (F.y1 - F.y0)) > .05).astype(np.float32))
    F.h = np.sqrt(np.clip(1 - (1 - np.clip(F.ds / bis, 0, 1)) ** 2, 0, 1)) * alt; F.strato(1, mat)
    if opera: opera(F)
    if orn is not None: o = F.cordone(orn, wo, wo * .6); F.strato(gr(.3, .7, o), mo or ORO)
    if bordo: bordo = bordo * .8 * (1 + F.rumore(20, ott=2) * .22); b = gr(1, .85, F.ds / bordo); F.h = F.h * (1 - b) + b * (alt + np.clip(np.sin(np.clip(F.ds / bordo, 0, 1) * math.pi), 0, 1) ** .6 * 1.5); F.strato(b, ORLO_ORO if mb is ORO or mb is None else mb)
    if cuci:   # punti di cucitura lungo il bordo
        k = gr(.45, .3, np.abs(F.ds - cuci)) * (np.sin((F.X + F.Y * 1.01) * 1.9) > -.1); F.h += k * .5; F.strato(k * .8, tinta('#d8b87c', .7))
    if borchie: F.borchie(borchie[0], borchie[1], mat=mbo or OTTONE)
    F.fine(mappa, trasf=M); return F
def sp(l, cx=100): return [np.array([(2 * cx - x, y) for x, y in q]) for q in _sp(l)]
def due(f):
    for v in (1, -1): f(v)
def lato(sag, v): return _sp(sag) if v > 0 else sp(sag)
def cinta(y, W, s, M, z, mat=None, h=11, seme='cinta', orlo=None, borchie=True, off=5):
    sag = f'M{100-W} {y-h/2} Q100 {y+3-h/2} {100+W} {y-h/2} L{100+W} {y+h/2} Q100 {y+3+h/2} {100-W} {y+h/2} Z'; b = [(100 + x, y + 1.5 * (1 - (x / W) ** 2)) for x in np.linspace(-W * .9, W * .9, 11)] if borchie else None
    pezza(sag, mat or s.cuoio2, sopra(z, off), M, alt=2.4, bis=2, bordo=1.8, mb=orlo or s.cuoio2, borchie=(b, 1.7) if b else None, mbo=s.orn, seme=seme)
def corda(P, r, mat, M, z, off=6, passo_t=8): P = liscia(P, passi=12); treccia3(np.c_[P, z(P[:, 0], P[:, 1]) + off], r, mat, M, passo_t=passo_t, fili=2)
def spalla(s, v, piastre, M, mat, bordo=2.2, mb=None, orn=None, base=(150, 48), rag=(36, 40), prof=30, off=8, punte=None, borchie=True, passo=.4):
    """spallaccio: scaglie sovrapposte su una cupola, dalla più bassa alla più alta"""
    cx, cy = base
    def cup(x, y): xx = x if v > 0 else 200 - x; q = ((xx - cx) / rag[0]) ** 2 + ((y - cy) / rag[1]) ** 2; return np.sqrt(np.clip(1.25 - q, 0, 2)) * prof
    for i, p in enumerate(piastre):
        sag = lato(p, v); L = np.concatenate(sag); o = [q if v > 0 else sp([q])[0] for q in _sp(orn[i])] if orn and orn[i] else None; bb = None
        pezza(sag, mat, sopra(cup, off + (len(piastre) - 1 - i) * -0 + i * 3.2, 1), M, alt=2.6, bis=3, bordo=bordo, mb=mb or s.orn, orn=o, mo=s.orn, wo=1.5, seme=f'spalla{i}{v}', passo=passo)
    for q in punte or []:
        (x0, y0), (x1, y1), r, zz = q; x0, x1 = (x0, x1) if v > 0 else (200 - x0, 200 - x1); A = liscia([(x0, y0), ((x0 * .55 + x1 * .45) + v * 1.5, (y0 * .5 + y1 * .5) + 2), (x1, y1)], passi=10); tubo(np.c_[A, np.linspace(zz, zz + 6, len(A))], (r, r * .75, .3), mb or s.orn, M)
COLLO_DIETRO = 'M62 37 Q72 33 78 31 Q100 25 122 31 Q128 33 138 37 L140 84 L60 84 Z'

def corazza(n):
    s = FASCE[n]; M = [matrice(sposta=(-100, 100, 0)), matrice((4, -13, 0), scala=(1, 1.12 if n > 10 else 1, 1))]; r = np.random.default_rng(n)
    z = corpo([(20, 40), (36, 62), (60, 60), (90, 58), (124, 49), (140, 52), (200, 78)], .66)
    pezza(COLLO_DIETRO, {1: CUOIO, 10: CUOIO_NERO, 20: VERDE, 32: BLU, 52: NERO}[n], lambda x, y, h: (x, -y, h - 10 + np.abs(x - 100) * .2), M, bordo=2.4, mb=s.orlo if n > 1 else CUOIO, seme='collo')
    busto = 'M66 32 Q56 34 47 42 Q50 62 45 86 Q48 108 54 128 L146 128 Q152 108 155 86 Q150 62 153 42 Q144 34 134 32 Q128 56 100 74 Q72 56 66 32 Z'
    # --- faldali: dietro stoffa, davanti piastre
    f0, f1 = {1: (TELA, CUOIO), 10: (ROSSO, CUOIO), 20: (VERDE, BRONZO), 32: (BLU, BRUNITO), 52: (VIOLA, OSSIDIANA)}[n]
    zf = corpo([(110, 52), (130, 56), (165, 74), (200, 84)], .5)
    def pg(k, u0=100): return lambda F: pieghe(F, (F.X - u0) / (50 + (F.Y - 120) * .4), k, 11, 5, gr(118, 170, F.Y))
    pezza('M56 124 L144 124 L166 184 L140 193 L122 184 L100 196 L78 186 L58 194 L34 184 Z', f0, sopra(zf, -6), M, opera=pg(n), strappi=5 if n in (1, 10, 32) else 2, bordo=3 if n > 10 else 0, mb=s.orn, seme=f'sotto{n}')
    if n == 1:    # strisce di cuoio
        for i, a in enumerate(np.linspace(-1, 1, 7)):
            x = 100 + a * 40; d = a * 14; pezza(f'M{x-7.5} 124 L{x+7.5} 124 L{x+d+8} 166 L{x+d} 173 L{x+d-8} 166 Z', CUOIO_CHIARO if i % 2 else CUOIO, sopra(zf, 1 + (i % 2) * 2), M, alt=2.2, cuci=1.6, borchie=([(x + d * .85, 162)], 2.2), mbo=FERRO, seme=f'st{i}')
    else:
        for v in (1, -1):
            sag = {10: 'M112 122 L146 122 L166 160 L158 172 L138 178 L118 170 Z', 20: 'M112 122 L147 122 L168 162 L150 178 L122 170 Z', 32: 'M112 122 L148 122 L174 164 L160 180 L134 178 L118 164 Z', 52: 'M112 122 L148 122 L182 170 L160 170 L150 188 L134 168 L120 172 Z'}[n]
            op = {10: lambda F: lamelle(F, gr(2, 3, F.ds), 12, 11, CUOIO, None, 3, xc=100, larghezza=1 + (F.Y - 122) * .006, punta=.35), 20: lambda F: lamelle(F, gr(2, 3, F.ds), 8.5, 12, BRONZO, OSSO, 3, xc=100, larghezza=1 + (F.Y - 122) * .006), 32: lambda F: lamelle(F, gr(3, 4, F.ds), 8, 11.5, BRUNITO, ROSSO, 3, xc=100, larghezza=1 + (F.Y - 122) * .007), 52: lambda F: lamelle(F, gr(3, 4, F.ds), 14, 14, OSSIDIANA, None, 3.4, xc=100, larghezza=1 + (F.Y - 122) * .008, punta=.5)}[n]
            pezza(lato(sag, v), f1, sopra(zf, 3), M, alt=2.4, bis=2.5, bordo=2.8, mb=s.orlo if n == 10 else s.orn, opera=op, seme=f'fald{n}{v}')
        # tabarro centrale ricamato
        ric = {10: None, 20: [spirale(100, 154, 7, 1.6, 90), spirale(100, 172, 5, 1.5, -90)], 32: [spirale(94, 152, 6.5, 1.5, 0, 1), spirale(107, 160, 6.5, 1.5, 180, 1), spirale(96, 170, 5, 1.4, 0, 1), 'M100 140 Q92 146 100 156 Q110 166 100 178'], 52: ['M100 134 L108 150 L100 172 L92 150 Z', 'M100 142 L104 151 L100 162 L96 151 Z']}[n]
        pezza('M85 124 L115 124 L119 178 L108 188 L100 194 L92 188 L81 178 Z', {10: ROSSO, 20: AVORIO, 32: ROSSO, 52: NERO}[n], sopra(zf, 9), M, alt=1.6, bordo=3 if n > 10 else 0, mb=s.orn, orn=ric, mo=s.orn, opera=lambda F: pieghe(F, (F.X - 100) / 26, 5 + n, 7, 3, gr(126, 150, F.Y)), strappi=6 if n == 10 else 3, seme=f'tab{n}')
    # --- busto
    if n == 1:
        def trap(F):   # imbottito a rombi
            a, b = (F.X * .8 + F.Y) / 13, (F.X * .8 - F.Y) / 13; q = np.minimum(np.abs(a % 1 - .5), np.abs(b % 1 - .5)) * 2; F.h += (1 - gr(1, .55, 1 - q + .0) * 0) * 0 - np.exp(-((1 - np.maximum(np.abs(a % 1 - .5), np.abs(b % 1 - .5)) * 2) / .16) ** 2) * 2.2
        pezza(busto, TELA, sopra(z, 0), M, opera=trap, alt=3, seme='b1')
        pezza('M62 60 Q80 82 100 86 Q120 82 138 60 L149 88 L144 124 L56 124 L51 88 Z', CUOIO_CHIARO, sopra(z, 4), M, alt=3.4, bis=3, cuci=3, opera=lambda F: (F.solco('M100 88 L100 124', 1.4, 1.6), F.solco('M58 104 Q100 116 142 104', 1.2, 1.4)), borchie=([(100 + v * x, y) for v in (1, -1) for x, y in ((41, 72), (45, 88), (42, 116), (9, 95), (9, 118))], 2.2), mbo=FERRO, seme='b1b')
        for v in (1, -1): pezza(lato('M126 32 L139 34 L143 74 L131 78 Z', v), CUOIO, sopra(z, 8), M, alt=2.4, cuci=2, borchie=([(100 + v * 37, 71)], 2.8), mbo=FERRO, seme=f'br{v}')
        q = 'M100 82 m0 0'; F = Foglio(82, 80, 118, 116, .3, 'disco'); d = np.hypot(F.X - 100, F.Y - 98); F.sagoma((d < 16).astype(np.float32)); F.h = gr(16, 13.5, d) * 2 + np.exp(-((d - 12.5) / 1.4) ** 2) * 1.8 + np.sqrt(np.clip(1 - (d / 8) ** 2, 0, 1)) * 4; F.strato(1, FERRO); F.borchie([(100 + math.cos(a) * 12.5, 98 + math.sin(a) * 12.5) for a in np.linspace(0, 2 * math.pi, 9)[:-1]], 1.3); F.fine(sopra(z, 8), trasf=M)
        for v in (1, -1): spalla(s, v, ['M137 32 Q160 28 174 46 Q180 60 176 74 Q160 66 140 72 Q134 50 137 32 Z'], M, CUOIO, bordo=2.4, mb=CUOIO_CHIARO, off=4)
    if n == 10:
        pezza(busto, CUOIO_NERO, sopra(z, 0), M, alt=2.4, seme='b10', opera=lambda F: F.solco(['M60 60 Q80 100 96 126', 'M140 60 Q120 100 104 126'], 1.2, 1.5))
        pezza('M58 62 Q78 84 100 88 Q122 84 142 62 L151 90 L145 126 L55 126 L49 90 Z', CUOIO, sopra(z, 4), M, alt=3, bis=3, bordo=2.6, mb=RAME, opera=lambda F: lamelle(F, gr(3, 4, F.ds), 13, 12, CUOIO, None, 3.2, xc=100, punta=.4), seme='b10b')
        pezza('M58 40 L70 34 L146 106 L142 122 Z', CUOIO_ROSSO, sopra(z, 9), M, alt=2.2, cuci=2, borchie=([(66 + k * 12.6, 45 + k * 12) for k in range(7)], 2.2), mbo=RAME, seme='trac')
        for k in range(9): a = (k / 8 - .5) * 2; x, y = 100 + a * 33, 78 - 34 * abs(a) ** 1.7 + 0; l = 15 - abs(a) * 5; tubo(in3(liscia([(x, y - 1), (x + 1.5 + a * 2, y + l * .5), (x + a * 5, y + l)]), float(z(x, y)) + 13), (2.7, 2.2, .3), OSSO, M)
        corda([(66, 36), (74, 56), (88, 72), (100, 78), (112, 72), (126, 56), (134, 36)], 1.5, CUOIO_NERO, M, z, 12)
        for v in (1, -1):
            spalla(s, v, ['M136 54 Q162 50 180 74 L170 90 L142 78 Z', 'M134 38 Q160 32 180 58 L174 74 L138 64 Z'], M, CUOIO, bordo=2.2, mb=RAME, off=2)
            m = 420; a, b = r.uniform(0, 1, m), r.uniform(0, 1, m); x = 124 + a * 50; y = 30 + a**1.8 * 26 + b * 13 - 4; P = np.c_[100 + v * (x - 100), y, 26 * np.sqrt(np.clip(1.2 - ((x - 142) / 42) ** 2, 0, 2)) + 10 + b * 6]; pelo(P, np.c_[v * (a - .25) * 1.3, .3 + b * .9, np.full(m, .75)], 13, PELO_BRUNO, M, spes=1.1, seme=n + v)
    if n == 20:
        pezza(busto, VERDE, sopra(z, 0), M, seme='b20')
        pezza('M56 52 Q76 82 100 88 Q124 82 144 52 L153 88 L146 127 L54 127 L47 88 Z', BRONZO, sopra(z, 3), M, alt=2.6, bordo=3, mb=OTTONE_VECCHIO, opera=lambda F: lamelle(F, gr(3, 4, F.ds), 8.5, 12.5, BRONZO, OSSO, 3.2, xc=100), seme='b20b')
        for v in (1, -1):   # costole d'osso sul petto
            for k, (y, l) in enumerate(((74, 34), (87, 37), (100, 33), (112, 26))): A = liscia([(100 + v * 3, y + 5), (100 + v * l * .5, y + 3 - k), (100 + v * l, y - 9 + k * 1.5)], passi=12); tubo(np.c_[A, z(A[:, 0], A[:, 1]) + 8], (3.4, 3, 1.1), OSSO, M)
            spalla(s, v, ['M138 64 Q166 62 186 88 L172 98 L142 86 Z', 'M136 48 Q164 44 188 70 L178 84 L140 72 Z', 'M132 34 Q160 26 186 54 L178 68 L136 58 Z'], M, BRONZO, bordo=2.6, mb=OTTONE_VECCHIO, orn=[None, None, [spirale(158, 47, 6, 1.5, 0, 1)]], punte=[((172, 50), (194, 34), 4, 24), ((178, 66), (198, 56), 3.4, 22)])
        rombo(100, 84, 7, s.gem, M, z=float(z(100, 84)) + 10); tubo(np.c_[liscia([(100, 92), (100, 124)]), np.full(15, float(z(100, 100)) + 7)], (4, 3), OSSO, M, rilievo=lambda F, t: F.__setattr__('h', F.h + np.abs(np.sin(F.Y * .42)) * 1.4))
    if n == 32:
        pezza(busto, BLU, sopra(z, 0), M, seme='b32', orn=[spirale(60, 60, 5, 1.4, 90, 1), spirale(140, 60, 5, 1.4, 90, -1), 'M58 68 Q66 92 62 118', 'M142 68 Q134 92 138 118'], mo=ORO, wo=1.3)
        pezza('M66 62 Q82 80 100 86 Q118 80 134 62 L146 92 L139 126 L61 126 L54 92 Z', BRUNITO, sopra(z, 4), M, alt=2.4, bordo=3, mb=ORO, opera=lambda F: lamelle(F, gr(3, 4, F.ds), 8, 11.5, BRUNITO, ROSSO, 3, xc=100), seme='b32b')
        for v in (1, -1):   # baveri incrociati di cuoio orlati d'oro
            pezza(lato('M126 28 L137 32 Q132 60 104 88 L92 92 L96 80 Q122 58 126 28 Z', v), CUOIO_NERO if v > 0 else CUOIO_ROSSO, sopra(z, 9 + (v > 0) * 2.5), M, alt=2.2, bordo=1.9, mb=ORO, borchie=([(100 + v * x, y) for x, y in ((31, 40), (28, 52), (21, 64), (11, 75))], 1.6), mbo=ORO, seme=f'bav{v}')
            spalla(s, v, ['M138 66 Q168 62 192 92 L176 104 L160 96 L142 92 Z', 'M136 50 Q166 44 194 74 L182 90 L162 80 L140 76 Z', 'M130 34 Q142 24 158 26 L166 16 L170 30 Q188 40 192 56 L182 72 L160 62 L136 62 Z'], M, BRUNITO, bordo=2.8, mb=ORO, orn=[[spirale(166, 86, 4.5, 1.4, 0, 1)], [spirale(168, 68, 5.5, 1.5, 0, 1)], [spirale(160, 45, 7.5, 1.7, 0, 1), 'M144 40 Q148 52 142 56', 'M172 42 Q184 50 182 62']], punte=[((180, 46), (199, 24), 4.2, 26), ((186, 66), (204, 50), 3.8, 24), ((184, 88), (202, 78), 3.2, 20)])
            corda([(100 + v * x, y) for x, y in ((8, 131), (26, 136), (44, 130))], 2.6, ROSSO, M, z, 9)
        rombo(100, 98, 8, s.gem, M, z=float(z(100, 98)) + 11); loto(100, 102, .72, ORO, M, z=float(z(100, 98)) + 7)
    if n == 52:
        pezza(busto, NERO, sopra(z, 0), M, seme='b52')
        for v in (1, -1):   # piastre d'ossidiana a taglio vivo
            for k, (a, o) in enumerate((('M102 104 L136 96 L143 126 L102 130 Z', None), ('M102 70 L128 44 L148 58 L154 86 L136 102 L102 106 Z', ['M108 78 L128 58 L144 70 L146 84 L132 94 L108 98 Z', 'M118 84 L130 72 L138 82 L128 90 Z']))): pezza(lato(a, v), OSSIDIANA, sopra(z, 3 + k * 2.5), M, alt=4.5, bis=7, bordo=2.2, mb=ORO, orn=sp(o) if o and v < 0 else o, mo=ORO, wo=1.3, seme=f'vet{k}{v}')
            pezza(lato('M118 34 L132 28 L140 36 L112 72 L102 74 Z', v), VIOLA, sopra(z, 9), M, bordo=1.9, mb=ORO, seme=f'bv{v}')
            spalla(s, v, ['M138 64 L166 66 L198 96 L172 94 L160 104 L142 88 Z', 'M136 48 L168 46 L200 72 L178 76 L164 88 L140 74 Z', 'M130 34 L148 22 L158 4 L166 26 L196 44 L180 56 L166 70 L136 60 Z'], M, OSSIDIANA, bordo=2.6, mb=ORO, orn=[None, ['M150 58 L168 58 L182 68'], ['M144 42 L158 34 L176 44 L164 58 Z']], punte=[((176, 34), (194, 8), 4.4, 26), ((186, 58), (208, 40), 4, 22)])
            for x, y, q, zz in ((58, 40, 8, 47), (80, 58, 6, 40), (62, 14, 4.6, 40)): rombo(100 + v * x, y, q, s.gem, M, z=zz, a=1.7, forza=.85)   # ametiste che crescono sullo spallaccio
            nappa(100 + v * 33, 134, 40, VIOLA, M, z=42, nodo=ORO, seme=f'np{v}', w=5.5); rombo(100 + v * 52, 152, 5.5, s.gem, M, z=float(zf(100 + v * 52, 152)) + 11, a=1.6)
            corda([(100 + v * x, y) for x, y in ((8, 131), (26, 139), (46, 131))], 2.4, ORO_TONDO, M, z, 9)
        A = liscia([(62, 70), (78, 96), (100, 108), (122, 96), (138, 70)], passi=6)
        for i, (x, y) in enumerate(A): anello(x, y, 3.8, 1.2, ORO_TONDO, M, z=float(z(x, y)) + 15, piega=0 if i % 2 else 62, ell=.8)
        loto(100, 92, .92, ORO, M, z=float(z(100, 88)) + 9); rombo(100, 88, 9.5, s.gem, M, z=float(z(100, 86)) + 13, a=1.5, forza=.9)
    # --- cintura e fibbia
    W = 47; cinta(128, W, s, M, corpo([(100, 52), (140, 53)], .66), mat={1: CUOIO, 10: CUOIO_NERO, 20: CUOIO_NERO, 32: CUOIO_NERO, 52: CUOIO_NERO}[n], h=13, orlo={1: CUOIO, 10: CUOIO_NERO}.get(n, s.orn)); zc = 40
    if n == 1: F = fregio('M88 119 L112 119 L112 138 L88 138 Z M93 124 L93 133 L107 133 L107 124 Z', None, FERRO, M, z=zc + 1, alt=3, bis=2, retro=False); tubo(in3([(100, 121), (100, 136)], zc + 4), 1.4, FERRO, M)
    elif n == 10: muso(100, 128, 18, RAME, M, z=zc, occhi=None, corna=False, fauci=False); nappa(122, 134, 34, ROSSO, M, z=zc - 2, w=5)
    elif n == 20: muso(100, 128, 20, OSSO, M, z=zc, occhi=s.gem, forza=1)
    elif n == 32: muso(100, 126, 27, ORO, M, z=zc, occhi=s.gem); nappa(128, 136, 40, ROSSO, M, z=zc - 4, w=5, nodo=ORO); nappa(73, 136, 34, ROSSO, M, z=zc - 4, w=5, nodo=ORO, seme='n2')
    else: muso(100, 126, 25, ORO, M, z=zc, occhi=s.gem, forza=1.4)
    return 2, 2
T5 = [1, 10, 20, 32, 52]

# ------------------------------------------------------------------ pezzi di sartoria
def manica(v, P, r, mat, M, polso=None, mpolso=None, seme=1, ell=.8, amp=2.2, orlo=True, fasce=0, mfasce=None):
    """manica vera, a tubo, con pieghe di traverso, bocca vuota e polsino"""
    A = liscia([(100 + v * (x - 100), y, z) for x, y, z in P], passi=10); F0 = Foglio(0, 0, 4, 4)
    def ril(F, t):
        n = F.rumore(9, ott=3, sx=2.4, sy=.8); F.h += np.abs(n) ** .7 * amp * (.5 + t); 
        if orlo: b = gr(.93, .95, t); F.h += b * 1.3; F.strato(b, mpolso or CUOIO)
        if fasce: b = gr(.3, .42, np.abs(((F.Y / 7 + F.A / math.pi / 2) % 1) - .5)) * gr(1 - fasce, 1 - fasce + .02, t); F.h += b * 1.2; F.strato(b, mfasce or TELA)
    tubo(A, r, mat, M, ell=ell, rilievo=ril, seme=f'man{seme}{v}', passo=.45)
    d = unita(A[-1] - A[-3]); tubo([A[-1] - d * 1.5, A[-1] - d * .8], (r[-1] * .97, .2), tinta('#0c0806', .9), M, ell=ell)
def sciarpa(mat, M, z, y=44, w=36, code=(1,), l=70, seme=3):
    """sciarpa avvolta al collo, tre giri di stoffa, con le code che pendono"""
    for k, (dy, r, k2) in enumerate(((0, 8, 1), (8, 8.5, 1.06), (15, 7, .92))):
        a = np.linspace(math.pi, 3 * math.pi, 49); A = np.stack([100 + np.sin(a) * w * k2, y + dy + np.cos(a) * 9 + (np.cos(a) > 0) * np.cos(a) * (3 + k * 3), np.cos(a) * 26 + 14 + k * 2], 1); tubo(A, r * .8, mat, M, chiuso=True, rilievo=lambda F, t: F.__setattr__('h', F.h + F.rumore(4, ott=2, sx=1, sy=7) * 2.6 * np.clip(np.minimum(t, 1 - t) / .07, 0, 1)), passo=.45, seme=f'sc{k}')
    for c in code:
        x = 100 + c * 20; pezza(f'M{x-8} {y+22} L{x+7} {y+20} L{x+12*c+9} {y+l} L{x+12*c} {y+l+10} L{x+12*c-10} {y+l+2} Z', mat, sopra(z, 9), M, opera=lambda F: pieghe(F, (F.X - x) / 14, seme, 6, 3), strappi=4, seme=f'coda{c}')
def nodo(x, y, mat, M, z, l=44, w=8, seme=1):
    """nodo di cintura con due capi"""
    for v, a in ((1, 8), (-1, -5)): pezza([np.array([(x - 4, y), (x + 4, y), (x + v * a + w * .7, y + l), (x + v * a - w * .7, y + l - 5)])], mat, sopra(z, 8 + v), M, opera=lambda F: pieghe(F, (F.X - x - (F.Y - y) * v * a / l) / 9, seme + v, 6, 2.4), strappi=2.5, seme=f'capo{v}{x}')
    F = Foglio(x - 8, y - 7, x + 8, y + 7, .3, 'nodo'); q = ((F.X - x) / 7.6) ** 2 + ((F.Y - y) / 6.2) ** 2; F.sagoma((q < 1).astype(np.float32)); F.h = np.sqrt(np.clip(1 - q, 0, 1)) * 6 + np.sin((F.X - x) * .9 + (F.Y - y) * .5) * .7; F.strato(1, mat); F.fine(sopra(z, 9), trasf=M)
def baveri(mats, M, z, off=5, giu=(96, 124), bordo=1.6, mb=None, largo=11, orn=None, cuci=None):
    """scollo incrociato, come nelle tavole di Daniele"""
    for v, m in zip((-1, 1), mats):
        x1, y1 = giu; sag = f'M{128-largo*.2} 34 L{128+largo} 37 Q{134} 66 {x1+largo} {y1} L{x1-largo*.6} {y1} Q{x1+20} 70 {128-largo*.2} 34 Z'; pezza(lato(sag, v), m, sopra(z, off + (v > 0) * 2.4), M, alt=2, bordo=bordo, mb=mb or CUOIO, cuci=cuci, seme=f'bavero{v}')
def borsello(x, y, M, z, mat=CUOIO, k=1., fib=FERRO, off=9):
    pezza(f'M{x-8*k} {y} L{x+8*k} {y} L{x+9*k} {y+13*k} Q{x} {y+18*k} {x-9*k} {y+13*k} Z', mat, sopra(z, off), M, alt=5 * k, bis=4, cuci=1.6, seme=f'bs{x}'); pezza(f'M{x-9*k} {y-2} L{x+9*k} {y-2} L{x+8*k} {y+6*k} L{x} {y+9*k} L{x-8*k} {y+6*k} Z', mat, sopra(z, off + 4 * k), M, alt=2.4, cuci=1.4, borchie=([(x, y + 5.5 * k)], 1.8), mbo=fib, seme=f'bt{x}')
def coltellino(x, y, a, M, z, s):
    T = [matrice((0, 0, a), (x, -y, z)), *M]; fregio('M-2.6 0 L2.6 0 L2.2 18 L0 24 L-2.2 18 Z', None, FILO, T, alt=1.4, bis=2.4, retro=False); fregio('M-4 -2 L4 -2 L4 1.4 L-4 1.4 Z', None, s.orn, T, alt=2, z=.6, bis=1, retro=False); tubo([(0, -2, .8), (0, -13, .8)], 1.9, s.cuoio2, T, rilievo=lambda F, t: F.__setattr__('h', np.abs(np.sin(F.Y * 1.4)) * .7)); anello(0, -15.5, 2.8, .8, FERRO, T, z=.8)
def quadro(n, k=1., gy=-12): return [matrice(sposta=(-100, 100, 0)), matrice((4, gy, 0), scala=(1, k, 1))]
def base_schiena(m, M, orlo): pezza(COLLO_DIETRO, m, lambda x, y, h: (x, -y, h - 10 + np.abs(x - 100) * .2), M, bordo=2.2, mb=orlo, seme='collo')

def tenuta(n):
    s = FASCE[n]; M = quadro(n); z = corpo([(20, 36), (36, 54), (60, 52), (90, 50), (122, 43), (140, 47), (200, 66)], .64); o = s.orn if n > 1 else CUOIO
    tun, sot, sci = {1: (SABBIA, TELA, None), 10: (CUOIO, VERDE, ROSSO), 20: (NERO, VERDE, VERDE), 32: (BLU, NERO, ROSSO), 52: (NERO, VIOLA, VIOLA)}[n]; base_schiena(sot, M, o)
    r0 = {1: 15, 10: 15, 20: 14, 32: 15, 52: 14}[n]
    for v in (1, -1): manica(v, [(136, 50, 10), (152, 62, 11), (164, 86, 11), (172, 110, 13)] if n > 1 else [(136, 50, 10), (152, 62, 11), (164, 84, 11)], (r0 + 2, r0, r0 - 2.6, r0 - 4 if n > 1 else r0), tun if n < 20 else sot, M, seme=n, fasce=.42 if n > 1 else 0, mfasce={10: CUOIO_NERO, 20: OSSO, 32: CUOIO_NERO, 52: CUOIO_NERO}.get(n), mpolso=o)
    zf = corpo([(110, 46), (130, 50), (165, 62), (200, 70)], .5)
    pezza('M58 122 L142 122 L156 176 L138 192 L118 178 L100 190 L80 180 L62 194 L44 176 Z', sot, sopra(zf, -4), M, opera=lambda F: pieghe(F, (F.X - 100) / (44 + (F.Y - 120) * .4), 3 + n, 10, 5, gr(118, 160, F.Y)), strappi=5, seme=f'ts{n}')
    for v in (1, -1): pezza(lato('M102 122 L143 122 L160 168 L140 180 L112 172 Z', v), tun, sopra(zf, 2 + (v > 0) * 2), M, alt=2.2, bordo=2.2, mb=o, cuci=4, opera=(lambda F: lamelle(F, gr(3, 4, F.ds), 12, 12, s.piastra, None, 2.8, xc=100, larghezza=1 + (F.Y - 122) * .006, punta=.4)) if n in (20, 52) else (lambda F: pieghe(F, (F.X - 100) / 50, 9 + v, 9, 2.6, gr(120, 160, F.Y))), seme=f'tl{n}{v}')
    pezza('M66 32 Q58 34 48 42 Q54 64 50 86 Q52 108 57 126 L143 126 Q148 108 150 86 Q146 64 152 42 Q142 34 134 32 Q126 60 100 84 Q74 60 66 32 Z', tun, sopra(z, 0), M, alt=2.4, opera=lambda F: (pieghe(F, (F.X - 100) / 50 + (F.Y - 80) / 160, n, 8, 2.4, gr(50, 120, F.Y)), n >= 20 and lamelle(F, gr(78, 80, F.Y) * gr(3, 4, F.ds) * (np.abs(F.X - 100) > 6), 9, 10, s.piastra, s.st, 2.4, xc=100)), seme=f'tb{n}')
    baveri((s.cuoio2, s.cuoio) if n > 1 else (CUOIO, CUOIO), M, z, off=5, mb=o, cuci=None if n > 10 else 2.4)
    pezza('M56 46 L67 38 L146 104 L143 119 Z', s.cuoio2 if n > 1 else CUOIO_CHIARO, sopra(z, 10), M, alt=2.4, bordo=1.6, mb=o, seme='tracolla')
    if n > 1:
        for k in range(3 if n < 32 else 4): x, y = 84 + k * 14, 66 + k * 11.5; coltellino(x, y, 14, M, float(z(x, y)) + 14, s)
    else: borsello(124, 92, M, z, CUOIO_CHIARO, 1.1, off=12)
    if sci: sciarpa(sci, M, z, y=33 if n < 32 else 32, w=30, code=(-1,) if n < 32 else (-1, 1), l=76 if n < 32 else 92, seme=n)
    if n >= 20:
        for v in ((1,) if n == 20 else (1, -1)): spalla(s, v, ['M134 58 Q156 56 174 82 L160 92 L138 76 Z', 'M130 42 Q154 36 174 62 L164 76 L134 64 Z'] if n < 52 else ['M134 58 L160 60 L184 88 L160 90 L138 76 Z', 'M130 42 L150 34 L170 22 L172 46 L184 66 L160 74 L134 64 Z'], M, s.piastra, mb=s.orlo if n == 20 else ORO, orn=[None, [spirale(152, 54, 5, 1.5, 0, 1)]] if n != 52 else None, base=(146, 56), rag=(32, 36), prof=24, off=5, bordo=2.2)
    cinta(126, 45, s, M, corpo([(100, 48), (140, 49)], .66), mat=s.cuoio2 if n > 1 else ROSSO, h=12, orlo=o, borchie=n > 1)
    if n == 1: nodo(116, 128, ROSSO, M, z)
    else:
        borsello(70, 126, M, z, s.cuoio, 1., s.orn); borsello(132, 127, M, z, s.cuoio, .9, s.orn); (fregio('M100 114 L108 120 L114 128 L108 136 L100 142 L92 136 L86 128 L92 120 Z', None, s.orn, M, z=39, alt=4, bis=3.4, retro=False), rombo(100, 128, 5, s.gem, M, z=42)) if n < 32 else muso(100, 127, 19, ORO, M, z=38, occhi=s.gem)
    return 2, 2

def giaco(n):
    s = FASCE[n]; M = quadro(n, 1., -14); z = corpo([(20, 34), (36, 52), (60, 52), (90, 50), (116, 42), (140, 48), (200, 72)], .64); V = '#ffae38' if n == 32 and s.gem == '#e0281c' else '#8a3cff'; o = {1: CUOIO, 10: RAME}.get(n, s.orn)
    m1, m2 = {1: (CUOIO_NERO, NERO), 10: (CUOIO_NERO, VIOLA), 20: (NERO, VERDE), 32: (CUOIO_NERO, VIOLA), 52: (OSSIDIANA, VIOLA)}[n]; stof = NERO if n != 10 else VIOLA
    base_schiena(m2, M, o); zf = corpo([(100, 44), (130, 50), (165, 66), (200, 78)], .5)
    pezza('M60 116 L140 116 L168 188 L150 198 L136 186 L118 198 L100 186 L84 198 L66 188 L50 199 L32 186 Z', m2, sopra(zf, -8), M, opera=lambda F: pieghe(F, (F.X - 100) / (40 + (F.Y - 110) * .5), 8 + n, 10, 6, gr(112, 160, F.Y)), strappi=8, seme=f'gs{n}')
    for v in (1, -1):
        manica(v, [(134, 50, 6), (150, 64, 7), (162, 90, 7), (168, 116, 9)], (17, 15, 12, 10), stof, M, seme=20 + n, fasce=.36, mfasce=CUOIO_NERO, mpolso=o)
        pezza(lato('M108 118 L142 116 L172 178 L156 194 L142 182 L126 196 L112 180 Z', v), stof if n < 52 else m2, sopra(zf, 2 + (v > 0)), M, alt=2.4, bordo=2.6, mb=o, strappi=5, opera=lambda F: pieghe(F, (F.X - 100) / (42 + (F.Y - 110) * .5), 4 + n + v, 10, 5, gr(112, 160, F.Y)), seme=f'gf{n}{v}')
        if n >= 20: pezza(lato('M116 120 L144 118 L164 156 L150 164 L126 158 Z', v), s.piastra, sopra(zf, 8), M, bordo=2.4, mb=o, opera=lambda F: lamelle(F, gr(2.4, 3.4, F.ds), 13, 12, s.piastra, None, 3, xc=100, larghezza=1 + (F.Y - 118) * .008, punta=.6), seme=f'gl{n}{v}')
    vene = lambda F: None
    def crepe(F):   # crepe di luce viola nel cuoio
        r = np.random.default_rng(n); L = []
        for v in (1, -1):
            for k in range(3): x, y = 100 + v * (8 + k * 13), 122; l = [(x, y)]; [l.append((l[-1][0] + r.uniform(-4, 5) * v, l[-1][1] - r.uniform(5, 9))) for _ in range(4 + k)]; L.append(np.array(l))
        q = F.linee(L, 1.3); F.h -= F.sfoca(q, .5) * 1.4; F.strato(gr(.2, .8, q), tinta('#3a1080' if V == '#8a3cff' else '#7a3408', .3, luce=V, forza=2.6 if V == '#8a3cff' else 1.5) if n > 1 else tinta('#120c18', .5, luce=V, forza=.1))
    pezza('M66 32 Q58 34 48 42 Q54 64 50 86 Q52 104 57 122 L143 122 Q148 104 150 86 Q146 64 152 42 Q142 34 134 32 Q122 60 102 92 L98 92 Q78 60 66 32 Z', m1, sopra(z, 1), M, alt=3, bis=3, opera=lambda F: (F.solco(['M58 76 Q80 90 98 94', 'M142 76 Q120 90 102 94', 'M56 104 Q100 112 144 104', 'M100 92 L100 122'], 1.5, 1.8), crepe(F)), seme=f'gb{n}')
    for v in (1, -1):   # collo alto e rigido, a punta
        pezza(lato('M100 96 L108 66 L122 42 L122 14 L140 8 L146 30 L138 50 L122 74 Z' if n < 32 else 'M100 98 L108 66 L121 42 L118 12 L142 -4 L150 24 L142 50 L124 76 Z', v), m1 if n > 1 else CUOIO, sopra(z, 6 + (v > 0)), M, alt=2.6, bordo=2.2, mb=o, cuci=4, seme=f'cl{v}')
        for y in (84, 98, 112): F = Foglio(100, y - 4, 124, y + 4, .3, 'fib'); 
    for y in (100, 113): pezza(f'M78 {y-3.5} L122 {y-3.5} L122 {y+3.5} L78 {y+3.5} Z', s.cuoio2, sopra(z, 6), M, alt=1.8, bordo=0, borchie=([(82, y), (118, y)], 1.6), mbo=o if n > 1 else FERRO, seme=f'cg{y}'); fregio(f'M95 {y-5} L105 {y-5} L105 {y+5} L95 {y+5} Z M98 {y-2} L98 {y+2} L102 {y+2} L102 {y-2} Z', None, o if n > 1 else FERRO, M, z=float(z(100, y)) + 8, alt=2, bis=1.4, retro=False)
    if n > 1:   # catena sul petto
        A = liscia([(66, 60), (78, 80), (98, 90), (120, 82), (138, 62)], passi=5)
        for i, (x, y) in enumerate(A): anello(x, y, 3.6, 1., CATENA if n < 32 else ORO_TONDO, M, z=float(z(x, y)) + 12, piega=0 if i % 2 else 62, ell=.8)
    lati = {1: (1,), 10: (1,), 20: (1, -1), 32: (1, -1), 52: (1, -1)}[n]
    for v in lati:
        gr_ = v > 0 or n >= 32; pi = ['M134 62 L164 62 L190 90 L166 92 L140 82 Z', 'M130 44 L160 42 L188 66 L170 78 L136 68 Z', 'M126 34 L146 24 L172 34 L184 50 L166 62 L132 52 Z'] if gr_ else ['M134 54 Q156 50 176 76 L160 86 L136 72 Z']
        if n == 52: pi = ['M134 62 L166 60 L196 80 L172 94 L140 84 Z', 'M130 46 L164 40 L204 50 L186 72 L168 78 L136 68 Z', 'M124 36 L138 14 L150 -10 L160 18 L184 14 L196 40 L168 62 L132 52 Z']
        pu = [((166, 40), (190, 8), 5, 22), ((152, 34), (166, 4), 4.4, 24), ((180, 58), (204, 40), 4.4, 20)] if gr_ and n < 52 else None
        spalla(s, v, pi if n > 1 else pi[1:], M, s.piastra if n > 1 else CUOIO_NERO, mb=o if n > 1 else FERRO, base=(148, 54) if n < 52 else (150, 44), rag=(36, 38) if n < 52 else (56, 58), prof=26, off=4, bordo=2.3, punte=pu if n > 1 else [((166, 44), (184, 20), 4, 20), ((178, 60), (196, 48), 3.4, 18)], orn=[None, None, [spirale(154, 44, 5, 1.4, 0, 1)]] if n in (20, 32) and gr_ else None)
        if n == 52:   # schegge d'ametista che crescono dallo spallaccio
            for x, y, q, z_ in ((156, 40, 9, 42), (178, 50, 6, 40), (150, 12, 5, 38)): rombo(100 + v * (x - 100), y, q, s.gem, M, z=z_, a=1.9, forza=.8)
    cinta(124, 44, s, M, corpo([(100, 47), (140, 49)], .66), mat=CUOIO_NERO, h=12, orlo=o, borchie=True)
    if n < 10: anello(100, 126, 9, 2, FERRO, M, z=42); cabochon(100, 126, 6, '#4a3a66', M, z=40, forza=.12)
    else: muso(100, 125, {10: 17, 20: 19, 32: 22, 52: 23}[n], {10: BRUNITO, 20: OSSO}.get(n, s.orn), M, z=38, occhi=V, forza=1.8, corna=n > 10)
    return 2, 2

def veste(n):
    s = FASCE[n]; M = quadro(n, 1., -10); z = corpo([(20, 34), (36, 50), (60, 48), (90, 45), (110, 38), (130, 42), (200, 74)], .64)
    m1, m2, fas, o = {1: (TELA, SABBIA, TEAL, CUOIO_CHIARO), 10: (ROSSO, AVORIO, CUOIO, RAME), 20: (TEAL, AVORIO, VERDE, OTTONE_VECCHIO), 32: (AVORIO, ROSSO, ROSSO, ORO), 52: (VIOLA, NERO, BLU, ORO)}[n]; base_schiena(m2, M, o)
    zf = corpo([(100, 40), (130, 46), (165, 64), (200, 80)], .5); L = {1: 0, 10: 2, 20: 3, 32: 5, 52: 6}[n]
    # sottogonna, falde aperte, pannello centrale
    pezza(f'M66 108 L134 108 L{166+L} 190 Q134 200 100 197 Q66 200 {34-L} 190 Z', m2, sopra(zf, -5), M, opera=lambda F: pieghe(F, (F.X - 100) / (34 + (F.Y - 104) * .5), 2 + n, 12, 5.5, gr(104, 150, F.Y)), bordo=3.4 if n > 1 else 0, mb=o, seme=f'vg{n}')
    for v in (1, -1):
        ric = None if n == 1 else [spirale(100 + v * 48, 168, 7, 1.6, 90, v), spirale(100 + v * 33, 174, 5.5, 1.5, 0, v), spirale(100 + v * 57, 154, 4.6, 1.4, 90, v)]
        pezza(lato(f'M106 108 L136 108 L{170+L} 180 L{150+L} 192 L128 184 L116 178 Z', v), m1, sopra(zf, 1 + (v > 0)), M, alt=2, bordo=3 if n > 1 else 2.2, mb=o, orn=ric, mo=s.orn, wo=1.3, opera=lambda F: pieghe(F, (F.X - 100) / (34 + (F.Y - 104) * .5), 7 + n + v, 10, 4.6, gr(108, 150, F.Y)), seme=f'vf{n}{v}')
        # maniche larghe a campana, che pendono
        zm = lambda x, y, v=v: 16 * np.sqrt(np.clip(1.1 - (((x if v > 0 else 200 - x) - 160 - (y - 80) * .16) / 26) ** 2, 0, 1)) - 2
        w = {1: 0, 10: 3, 20: 5, 32: 8, 52: 9}[n]; sag = f'M132 38 Q150 40 160 58 L{186+w*.6} {118+w} Q{176} {136+w*1.6} {152-w*.5} {140+w*1.4} Q146 112 138 84 Z'; ric = None if n < 10 else [spirale(100 + v * 66, 118, 6, 1.5, 0, v), spirale(100 + v * 58, 102, 4.5, 1.4, 90, v)]
        pezza(lato(f'M150 120 L{182+w*.4} {112+w} Q180 {130+w} 158 {136+w} Z', v), tinta('#120c0a', .9), sopra(zm, -5), M, seme='buio')
        pezza(lato(sag, v), m1, sopra(zm, 0), M, alt=2, bordo=3.6 if n > 1 else 2.6, mb=o if n > 1 else TEAL, orn=ric, mo=s.orn, wo=1.3, opera=lambda F, v=v: pieghe(F, ((F.X - 100) * v - 50 - (F.Y - 60) * .3) / 26, 12 + n, 8, 4.6, gr(40, 100, F.Y)), seme=f'vm{n}{v}')
    pezza('M90 112 L110 112 L117 184 L100 193 L83 184 Z', {1: TEAL, 10: AVORIO, 20: AVORIO, 32: ROSSO, 52: BLU}[n], sopra(zf, 6), M, alt=1.6, bordo=2.6, mb=o, orn={1: None, 10: [np.array([(94, y), (100, y - 6), (106, y)]) for y in range(134, 184, 9)], 20: [spirale(100, 160, 7, 1.7, 90), spirale(100, 137, 5, 1.5, -90, 1)], 32: [spirale(97, 142, 5.4, 1.5, 0, 1), spirale(104, 156, 5.4, 1.5, 180, 1), spirale(97, 170, 5.4, 1.5, 0, 1)], 52: ['M106 134 A0 0', spirale(100, 146, 7, 1.0, -60, 1, .7), 'M100 158 L104 165 L100 174 L96 165 Z']}[n] if n != 52 else [spirale(100, 144, 7, .72, -50, 1, .75), 'M100 157 L104 165 L100 175 L96 165 Z'], mo=s.orn, opera=lambda F: pieghe(F, (F.X - 100) / 26, 5, 6, 2.4, gr(120, 150, F.Y)), seme=f'vp{n}')
    pezza('M68 33 Q58 36 52 44 Q57 64 55 84 Q58 98 62 112 L138 112 Q142 98 145 84 Q143 64 148 44 Q142 36 132 33 Q124 58 100 82 Q76 58 68 33 Z', m1, sopra(z, 0), M, alt=2, opera=lambda F: pieghe(F, (F.X - 100) / 48 + np.abs(F.X - 100) * (F.Y - 70) * .0004, 14 + n, 8, 3.2, gr(44, 100, F.Y)), seme=f'vb{n}')
    baveri((m2, {1: TEAL, 32: ROSSO}.get(n, m2)), M, z, off=4, giu=(97, 108), mb=o, largo=12)
    # fascia alta alla vita con cordone e nappe
    zc = corpo([(90, 43), (108, 41), (130, 45)], .66)
    pezza('M57 92 Q100 99 143 92 L145 118 Q100 126 55 118 Z', fas, sopra(zc, 4), M, alt=2.6, bordo=2 if n > 1 else 0, mb=o, opera=lambda F: F.__setattr__('h', F.h + np.abs(np.sin((F.Y + ((F.X - 100) / 40) ** 2 * 5) * .52)) ** .7 * 1.6), orn=None if n < 20 else [np.array([(x, 107 + 5 * (-1) ** k + 3) for k, x in enumerate(range(62, 142, 7))])], mo=s.orn, wo=1.2, seme=f'vc{n}')
    corda([(56, 107), (78, 111), (100, 112), (122, 111), (144, 107)], 2.2, {1: ROSSO, 10: OSSO, 20: OSSO}.get(n, ROSSO if n == 32 else ORO), M, zc, 10)
    nc = {1: ROSSO, 10: ROSSO, 20: AVORIO, 32: ROSSO, 52: VIOLA}[n]; nappa(92, 114, 46, nc, M, z=42, nodo=s.orn, w=4.6, seme='v1'); nappa(108, 114, 38, nc, M, z=43, nodo=s.orn, w=4.6, seme='v2')
    if n == 1: cabochon(100, 111, 7, '#58c8a0', M, z=40)
    else: fregio('M100 98 L108 104 L114 111 L108 118 L100 126 L92 118 L86 111 L92 104 Z', None, o if n != 20 else OSSO, M, z=39, alt=4, bis=3.4, retro=False); rombo(100, 111, 5.6, {10: '#e0a030', 20: '#2ab890', 32: s.gem, 52: '#8a34f0'}[n], M, z=42)
    # collare: perline, piume, osso, oro
    P = liscia([(66, 44), (76, 64), (100, 80), (124, 64), (134, 44)], passi=7)
    if n in (1, 10, 20):
        for i, (x, y) in enumerate(P): cabochon(x, y, 3 if i % 3 else 4, {1: '#a86a34', 10: '#c04028', 20: '#d8c8a0'}[n] if i % 3 else {1: '#48a088', 10: '#e8c070', 20: '#2ab890'}[n], M, z=float(z(x, y)) + 9, forza=.12, ell=1)
    if n in (10, 20):
        for k, a in enumerate(np.linspace(-1, 1, 5)): x, y = 100 + a * 26, 78 - a * a * 18; (penna(x, y, 22, a * 26, (AVORIO, ROSSO)[k % 2], M, z=float(z(x, y)) + 11, w=4) if n == 10 else tubo(in3(liscia([(x, y), (x + a * 3, y + 8), (x + a * 5, y + 16)]), float(z(x, y)) + 11), (2.6, 2.2, .4), OSSO, M))
    if n == 10:
        r = np.random.default_rng(4)
        for v in (1, -1): m = 420; a, b = r.uniform(0, 1, m), r.uniform(0, 1, m); x = 120 + a * 42; y = 34 + a**1.7 * 22 + b * 11 - 3; pelo(np.c_[100 + v * (x - 100), y, 17 * np.sqrt(np.clip(1.2 - ((x - 136) / 40) ** 2, 0, 2)) + 8 + b * 5], np.c_[v * (a - .3) * 1.2, .3 + b * .9, np.full(m, .75)], 12, PELO_BIANCO, M, spes=1.1, seme=v + 9)
    if n == 20:   # scialle corto con frange d'osso
        zs = lambda x, y: 22 * np.sqrt(np.clip(1.3 - ((np.abs(x - 100) - 40) / 38) ** 2 - ((y - 56) / 44) ** 2, 0, 2))
        for v in (1, -1):
            pezza(lato('M124 36 Q152 34 168 62 L172 80 L156 78 L150 88 L138 80 L130 86 Q134 60 124 36 Z', v), VERDE, sopra(zs, 4), M, alt=2, bordo=2.4, mb=OTTONE_VECCHIO, orn=[spirale(100 + v * 50, 58, 6, 1.6, 0, v)], mo=OSSO, opera=lambda F: pieghe(F, (F.X - 100) / 40, 31, 8, 3), seme=f'sci{v}')
            for x, y in ((131, 84), (150, 86), (171, 78), (140, 79), (160, 77)): tubo(in3(liscia([(100 + v * (x - 100), y), (100 + v * (x - 99), y + 7), (100 + v * (x - 98), y + 14)]), float(zs(x, y)) + 6), (2.4, 2, .3), OSSO, M)
    if n >= 32:   # mantellina d'oro a petali sulle spalle
        for v in (1, -1):
            for k, (a, sg) in enumerate((('A', 'M130 52 Q152 50 172 74 L166 86 L154 76 L144 82 L136 68 Z'), ('B', 'M126 35 Q150 30 168 54 L162 66 L148 58 L138 66 L130 52 Z'))): pezza(lato(sg if n == 32 else sg.replace('L154 76', 'L158 72').replace('Q150 30 168 54', 'L150 22 L172 52'), v), (ROSSO if n == 32 else OSSIDIANA) if k == 0 else (AVORIO if n == 32 else BLU), sopra(lambda x, y, v=v: 24 * np.sqrt(np.clip(1.25 - (((x if v > 0 else 200 - x) - 144) / 34) ** 2 - ((y - 56) / 40) ** 2, 0, 2)), 4 + k * 3), M, alt=2.2, bordo=2.4, mb=ORO, orn=[spirale(100 + v * 47, 49, 4.4, 1.4, 0, v)] if k else None, seme=f'pet{k}{v}')
        fregio('M100 62 L108 72 L122 66 L114 80 L100 94 L86 80 L78 66 L92 72 Z', None, ORO, M, z=float(z(100, 78)) + 10, alt=3.6, bis=3, retro=False); rombo(100, 78, 6, s.gem, M, z=float(z(100, 78)) + 13)
    return 2, 2

FORME = {**{f'{k}_umbrar': (f, [32], {}) for k, f in (('corazza', corazza), ('tenuta', tenuta), ('veste', veste))}, 'giaco_umbrar': (giaco, [32], {'alone': .3}), 'corazza': (corazza, T5, {}), 'tenuta': (tenuta, T5, {}), 'giaco': (giaco, T5, {'alone': .3}), 'veste': (veste, T5, {})}
