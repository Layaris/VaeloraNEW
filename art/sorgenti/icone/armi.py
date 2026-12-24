"""Armi: sciabola, spadone, lama oscura, pugnali, arco, bastone, bacchetta. Disegni in unità di 1/100 di casella, y in giù."""
from materie import *

def treccia(xc, y0, y1, amp, passo, fili=2):
    """nodo intrecciato lungo l'asse xc(y) con riccioli alterni"""
    y = np.linspace(y0, y1, 260); t = (y - y0) / passo * 2 * math.pi; r = [np.stack([xc(y) + np.sin(t + k * math.pi * 2 / fili) * amp(y), y], 1) for k in range(fili)]
    q = y0 + passo * .5; v = 1
    while q < y1 - passo * .4: r.append(spirale(xc(q) + v * amp(q) * .35, q, amp(q) * .75, 1.1, 90 if v > 0 else -90, v)); q += passo * .5; v = -v
    return r
LOTO = 'M0 -20 C7 -12 8 -6 7 -1 C11 -9 17 -13 22 -13 C23 -5 20 3 14 8 C19 7 24 7 27 9 C22 16 12 19 0 19 C-12 19 -22 16 -27 9 C-24 7 -19 7 -14 8 C-20 3 -23 -5 -22 -13 C-17 -13 -11 -9 -7 -1 C-8 -6 -7 -12 0 -20 Z'
def loto(x, y, k, mat, M, z=0, alt=3.4, **o):
    """il nostro fiore di loto, visto di fianco: tiene le gemme al posto delle stelle"""
    return fregio([np.array(p) * k + [x, y] for p in _sp(LOTO)], [q * k + [x, y] for q in (np.array([(-7, -1), (-4, 8), (0, 14)]), np.array([(7, -1), (4, 8), (0, 14)]), np.array([(-14, 8), (-8, 14)]), np.array([(14, 8), (8, 14)]))], mat, M, z=z, alt=alt, bis=2.8 * k ** .5, w=1.1, retro=False, passo=.2, **o)
def lama(s, sag, cuore, seme, M, spess=3.4, bisello=7., tacche=1., orn=None, filo=.55, passo=.22, rune=None):
    P = np.concatenate(tracciato(sag)); F = Foglio(P[:, 0].min() - 2, P[:, 1].min() - 2, P[:, 0].max() + 2, P[:, 1].max() + 2, passo, seme)
    m = F.pieno(sag); d = F.filo(sag) + F.rumore(9, ott=3) * .22 * tacche - gr(.5, .85, F.rumore(3.4)) * gr(.25, .6, F.rumore(23, ott=2)) * 1.5 * tacche; d = np.where(m > .5, d, 0); F.sagoma((d > .12).astype(np.float32)); d = np.maximum(F.sfoca(d, .25), 0)
    F.h = np.clip(d / bisello, 0, 1) * spess; F.h += np.clip(d / .9, 0, 1) * .25
    F.strato(1, s.lama); F.strato(gr(bisello * 1.02, bisello * .9, d), s.fil)
    if cuore:
        c = F.pieno(cuore); dc = F.filo(cuore); F.h -= gr(0, 1.2, dc) * 1.3; bordo = gr(1.9, 1.2, dc) * c; F.h += np.sin(np.clip(dc / 1.7, 0, 1) * math.pi) * .9; F.strato(c, s.cuore)
        if orn is not None: o = F.linee(orn, 2.3 * filo / .55) * gr(1.4, 2.2, dc); F.h += np.sqrt(np.clip(F.dist(o) / 1.0, 0, 1)) * 1.25; F.strato(gr(.3, .7, o), s.orn)
        F.strato(gr(.2, .6, bordo), s.orlo)
        if rune is not None: rune(F, c)
    return F.fine(retro=True, trasf=larga(M))
def larga(M, k=1.22, cx=50): return [matrice(scala=(k, 1, k), sposta=(cx * (1 - k), 0, 0)), *(M if isinstance(M, list) else [M])]
def presa(s, y0, y1, r, M, x=50, stile='nastro', mat1=None, mat2=None):
    F = foglio_tondo(r, y0, y1, .3, 'presa' + stile); L = y1 - y0; g1 = F.A / math.pi
    if stile == 'nastro':   # nastro incrociato a rombi sopra il cuoio
        w1 = np.abs(((F.Y / 9 + g1) % 1) - .5); w2 = np.abs(((F.Y / 9 - g1) % 1) - .5); n1, n2 = gr(.2, .3, w1), gr(.2, .3, w2); F.h = np.maximum(n1 * (1 + .3 * np.sin(F.Y / 9 * math.pi)), n2) * 1.35; F.strato(1, mat2 or s.cuoio2); F.strato(np.maximum(n1, n2), mat1 or s.st)
    else: w = np.abs(((F.Y / 5.4 + g1 / 2) % 1) - .5) * 2; F.h = np.sqrt(np.clip(1 - w**2, 0, 1)) * 1.3; F.strato(1, mat1 or s.cuoio)
    F.fine(tornio(F, [(y0, r * .92), ((y0 + y1) / 2, r * 1.05), (y1, r * .92)], .8, cx=x), trasf=M)
def tornito(prof, mat, M, x=50, ell=1., z=0, seme='tr', rilievo=None, passo=.3):
    p = np.array(prof, float); F = foglio_tondo(p[:, 1].max(), p[0, 0], p[-1, 0], passo, seme); F.strato(1, mat); rilievo and rilievo(F); F.fine(tornio(F, prof, ell, cx=x, cz=z), trasf=M)
def ghiera(s, y0, y1, r, M, x=50, mat=None, ell=.85, z=0):
    F = foglio_tondo(r, y0, y1, .25, 'gh'); t = (F.Y - y0) / (y1 - y0); F.h = np.clip(np.sin(t * math.pi), 0, 1) ** .5 * 1.4 - gr(.1, 0, np.abs(t - .5)) * .8; F.strato(1, mat or s.orlo); F.fine(tornio(F, [(y0, r), (y1, r)], ell, cx=x, cz=z), trasf=M)
def fregio(sag, orn, mat, M, z=0, alt=3., bis=2.6, w=1.3, seme='f', passo=.2, fondo=None, retro=True, bombo=0, solchi=None, mappa=None, borchie=None, matb=None, bordo=0, matbordo=None):
    """piastra sagomata con smusso, orlo e ricami in rilievo"""
    P = np.concatenate(_sp(sag)); F = Foglio(P[:, 0].min() - 1, P[:, 1].min() - 1, P[:, 0].max() + 1, P[:, 1].max() + 1, passo, seme); F.sagoma(sag); d = F.ds; F.h = np.sqrt(np.clip(1 - (1 - np.clip(d / bis, 0, 1)) ** 2, 0, 1)) * alt + gr(0, d.max() + .01, d) * bombo; F.strato(1, mat)
    if bordo: bordo = bordo * .82 * (1 + F.rumore(16, ott=2) * .22); b = gr(1, .8, d / bordo); F.h += np.clip(np.sin(np.clip(d / bordo, 0, 1) * math.pi), 0, 1) ** .7 * .9; F.strato(b, ORLO_ORO if matbordo is ORO else matbordo or mat)
    if solchi is not None: F.solco(solchi, w * .7, 1.1)
    if orn is not None: o = F.cordone(orn, w, w * .75); F.strato(gr(.3, .7, o), fondo or mat)
    if borchie: F.borchie(borchie[0], borchie[1], mat=matb or mat)
    F.fine(mappa or (lambda x, y, h: (x, -y, h + z)), retro=retro and mappa is None and z == 0, trasf=M); return F
def _sp(q):
    from base import _spezzate
    return _spezzate(q)
def cabochon(cx, cy, r, colore, M, z=0, forza=.9, ell=1.2, tondo=.7):
    F = Foglio(cx - r * 1.1, cy - r * ell * 1.1, cx + r * 1.1, cy + r * ell * 1.1, .15, 'cab'); q = np.hypot((F.X - cx) / r, (F.Y - cy) / r / ell); F.sagoma((q < 1).astype(np.float32)); F.h = np.sqrt(np.clip(1 - q * q, 0, 1)) * r * tondo; F.strato(1, gemma(colore, forza)); F.fine(lambda x, y, h: (x, -y, h + z), trasf=M)
def rombo(cx, cy, r, colore, M, z=0, forza=.6, a=1.35, prof=.7):
    k = .55; V = [(cx + math.cos(t * g) * r * (q), -(cy + math.sin(t * g) * r * a * q), z + (0 if q == 1 else r * prof)) for q in (1, k) for t in range(0, 360, 90)]; sfaccetta(V, colore, .06, luce=colore, forza=forza, trasf=M, var=.55)
def nappa(x, y, l, mat, M, z=3, nodo=None, seme='n', w=5):
    """nappa di seta: nodo e frange"""
    F = Foglio(x - w * 1.5, y, x + w * 1.5, y + l, .2, seme); t = (F.Y - y) / l; q = (F.X - x) / (w * (.45 + .6 * gr(.12, .8, t)) + .01); fr = F.rumore(1.1, ott=2, sx=1, sy=26); F.sagoma(((np.abs(q) < 1) & (t < .9 + .1 * np.abs(fr) * 2)).astype(np.float32)); F.h = np.sqrt(np.clip(1 - q * q, 0, 1)) * w * .7 + fr * 1.2; F.strato(1, mat)
    if nodo: F.strato(gr(.2, .16, t), nodo); F.h += gr(.2, .16, t) * 1.2
    F.fine(lambda a, b, h: (a, -b, h + z), trasf=M)

SPADE = {
    1: dict(sag='M42 206 C38 150 36 104 43 64 C48 38 57 18 72 6 C71 32 66 54 62 78 C58 112 57 160 58 206 Z', cuore=None, solchi='M53 196 C49 150 48 110 53 74 C55 62 58 52 61 44', cx=50),
    10: dict(sag='M40 206 C32 158 31 104 39 62 C44 36 56 16 76 3 C77 22 74 36 69 47 L63 52 L67 64 L60 69 L64 82 L58 87 L61 101 L56 107 C56 140 58 170 60 206 Z', cuore='M46 198 C41 156 40 112 46 74 C48 62 52 50 58 42 C58 52 56 60 54 70 C50 104 50 150 53 198 Z', cx=48),
    20: dict(sag='M41 206 C45 172 30 138 31 96 C32 58 44 28 51 3 C58 28 71 58 72 96 C73 138 57 172 61 206 Z', cuore='M48 200 C50 168 41 132 42 98 C43 72 48 52 51 38 C55 52 60 72 61 98 C62 132 52 168 54 200 Z', cx=51),
    32: dict(sag='M37 206 C36 170 33 128 33 92 C33 62 38 42 50 26 C59 14 72 6 88 1 C88 20 84 38 76 52 L64 62 L68 74 C65 112 64 160 63 206 Z', cuore='M43 200 C42 160 40 124 41 92 C41 70 45 54 54 42 C60 34 68 28 76 22 C74 34 70 42 64 50 L55 60 L59 76 C56 112 57 160 57 200 Z', cx=49),
    52: dict(sag='M40 206 L34 168 L38 158 L29 124 L35 112 L29 84 L38 70 L37 48 L50 34 L54 16 L78 0 L77 26 L84 34 L73 50 L77 60 L66 78 L71 92 L62 108 L67 126 L60 146 L64 164 L60 206 Z', cuore='M47 198 L43 164 L45 120 L43 90 L50 62 L64 32 L63 52 L57 80 L56 120 L53 160 L54 198 Z', cx=50),
}
ELSE = {
    1: ('M28 205 Q29 201 34 201 L66 201 Q71 201 72 205 Q73 211 68 212 L56 212 L50 215 L44 212 L32 212 Q27 211 28 205 Z', 'M34 206.5 L66 206.5'),
    10: ('M50 197 L58 201 L70 198 L80 192 Q80 204 71 211 L58 211 L50 216 L42 211 L29 211 Q20 218 18 210 Q27 206 30 199 L42 201 Z', [spirale(68, 204, 3.6, 1.2, 180, -1), spirale(33, 205, 3.6, 1.2, 0, 1)]),
    20: ('M50 194 L58 200 C66 198 72 190 74 182 C82 194 78 210 66 213 L56 212 L50 220 L44 212 L34 213 C22 210 18 194 26 182 C28 190 34 198 42 200 Z', [spirale(68, 203, 5, 1.4, 200, -1), spirale(32, 203, 5, 1.4, -20, 1)]),
    32: ('M50 190 L56 199 L64 195 L70 186 L80 183 L78 194 L88 199 L76 205 L80 216 L70 212 L62 209 L56 216 L50 225 L44 216 L38 209 L30 212 L20 216 L24 205 L12 199 L22 194 L20 183 L30 186 L36 195 L44 199 Z', [spirale(71, 199, 6, 1.4, 180, -1), spirale(29, 199, 6, 1.4, 0, 1), 'M58 204 L78 210', 'M42 204 L22 210', 'M70 190 L74 187', 'M30 190 L26 187']),
    52: ('M50 186 L57 198 L68 192 L76 178 L80 190 L94 186 L84 201 L88 214 L74 209 L62 212 L50 230 L38 212 L26 209 L12 214 L16 201 L6 186 L20 190 L24 178 L32 192 L43 198 Z', ['M60 203 Q74 204 84 193', 'M40 203 Q26 204 16 193', 'M64 207 L80 208', 'M36 207 L20 208', 'M72 196 L76 186', 'M28 196 L24 186']),
}
def pomo(s, M, n, x=50, y=262, k=1.):
    m = s.orlo if n in (1, 10) else s.orn
    if n == 1: return tornito([(y, 4), (y + 3, 7), (y + 8, 8.6), (y + 13, 6), (y + 16, .1)], s.piastra, M, x, .8)
    if n == 10: return anello(x, y + 11, 8.5, 2.7, m, M)   # anello, come nelle vecchie sciabole orientali
    sag = {20: f'M{x-5} {y-1} L{x+5} {y-1} L{x+9} {y+8} L{x+6} {y+17} L{x} {y+22} L{x-6} {y+17} L{x-9} {y+8} Z', 32: f'M{x-5} {y-2} L{x+5} {y-2} L{x+13} {y+9} L{x+5} {y+15} L{x} {y+25} L{x-5} {y+15} L{x-13} {y+9} Z', 52: f'M{x-5} {y-2} L{x+5} {y-2} L{x+10} {y+4} L{x+15} {y-2} L{x+10} {y+14} L{x} {y+28} L{x-10} {y+14} L{x-15} {y-2} L{x-10} {y+4} Z'}[n]
    fregio(sag, None, m, M, alt=5, bis=5, seme='pomo'); rombo(x, y + 9, 4.2, s.gem, M, z=4.4)
def spada(n):
    s, D = FASCE[n], SPADE[n]; M = matrice((0, -14, {1: -11, 10: -8, 20: -13, 32: -1, 52: -3}[n])); orn = None
    if n == 10: orn = ['M%d %d l0 0' % (0, 0)] and [np.array([(50 - 3.5 + (k % 2) * 7 - (y < 90) * -3, y), (50 + 3.5 - (k % 2) * 7 - (y < 90) * -3, y - 9)]) for k, y in enumerate(range(192, 60, -11))]
    if n == 20: orn = treccia(lambda y: 51 + 0 * np.asarray(y), 48, 192, lambda y: 1.5 + 5.5 * gr(195, 120, np.asarray(y, float)) * gr(40, 80, np.asarray(y, float)), 34)
    if n == 32: orn = treccia(lambda y: 49 + 17 * gr(80, 20, np.asarray(y, float)) , 34, 194, lambda y: 5.6 - 2.2 * gr(70, 40, np.asarray(y, float)), 30)
    if n == 52: orn = ['M50 196 L49 160 L54 148 L47 134 L53 120 L46 104 L53 90 L50 74 L58 60 L62 38', 'M49 160 L46 150', 'M53 120 L55 108', 'M46 104 L46 94', 'M53 90 L57 82']
    F = lama(s, D['sag'], D['cuore'], f'spada{n}', M, orn=orn, bisello=(6.5 if n != 52 else 5), tacche=.5 if n > 20 else 1, spess=4 if n != 52 else 5)
    if n == 1: fregio('M47 200 C44 160 44 120 48 84 L51 84 C48 120 49 160 51 200 Z', None, s.cuore, larga(M), z=3.2, alt=.6, bis=.8, retro=False)
    e, o = ELSE[n]; fregio(e, o, s.orlo if n != 20 else s.orn, M, alt=6, bis=3.5, w=1.6, seme=f'elsa{n}', solchi=None)
    if n > 1: (rombo if n >= 20 else cabochon)(50, 205, 5 if n >= 20 else 4, s.gem, M, z=5.2)
    presa(s, 212, 260, 6.3, M, stile='nastro' if n in (10, 32, 52) else 'spira'); ghiera(s, 213, 218, 6.5, M, mat=s.orn); ghiera(s, 257, 263, 6.2, M, mat=s.orn); pomo(s, M, n)
    if n == 10: nappa(60, 270, 26, ROSSO, M, z=4, seme='n10', w=4)
    return 1, 3

# ------------------------------------------------------------------ spadone
SPADONI = {
    1: dict(sag='M33 207 L31 44 L36 26 L50 6 L64 26 L69 44 L67 207 Z', cuore='M45 190 L44 60 Q50 50 56 60 L55 190 Z', giro=-6, k=1.12),
    10: dict(sag='M36 207 L35 130 C33 90 25 56 21 24 L34 16 L78 3 C82 36 72 62 68 94 L65 207 Z', cuore='M43 190 L42 130 C41 96 34 60 31 32 L68 18 C68 40 62 64 58 94 L56 190 Z', giro=-4, k=1.08),
    20: dict(sag='M38 207 L36 168 L25 160 L32 146 L31 40 C34 26 42 14 50 3 C58 14 66 26 69 40 L68 146 L75 160 L64 168 L62 207 Z', cuore='M44 190 L42 146 L41 52 Q44 36 50 26 Q56 36 59 52 L58 146 L56 190 Z', giro=-5, k=1.12),
    32: dict(sag='M36 207 L34 174 L20 162 L31 150 L29 96 L24 86 L29 74 L28 40 L36 20 L50 2 L64 20 L72 40 L71 74 L76 86 L71 96 L69 150 L80 162 L66 174 L64 207 Z', cuore='M43 192 L41 150 L39 92 L38 48 L50 24 L62 48 L61 92 L59 150 L57 192 Z', giro=-3, k=1.1),
    52: dict(sag='M38 207 L32 176 L16 170 L27 154 L22 134 L30 120 L20 100 L29 86 L21 62 L32 50 L30 28 L44 18 L52 1 L60 16 L70 26 L67 46 L79 60 L70 82 L80 98 L70 116 L78 132 L72 152 L85 168 L67 176 L62 207 Z', cuore='M46 194 L42 160 L45 120 L40 80 L46 48 L51 22 L56 48 L60 80 L55 120 L58 160 L54 194 Z', giro=-2, k=1.04),
}
def spadone(n):
    s, D = FASCE[n], SPADONI[n]; M = matrice((0, -14, D['giro'])); dr = lambda y: 50 + 0 * np.asarray(y, float); orn = None
    if n == 1: orn = ['M50 180 L50 70']
    if n == 10: orn = [np.array([(50 - 6, y), (50, y - 6), (50 + 6, y)]) + [-(y < 100) * (100 - y) * .06, 0] for y in range(184, 44, -13)]
    if n == 20: orn = [q for y in range(180, 56, -22) for q in (spirale(50 - 1, y, 6, 1.5, 90, 1), f'M43 {y-11} L57 {y-11}')]
    if n == 32: orn = treccia(dr, 44, 188, lambda y: 5 + 3 * gr(150, 80, np.asarray(y, float)), 36, 3)
    if n == 52: orn = ['M50 192 L49 160 L53 140 L47 120 L54 100 L46 80 L53 62 L51 34', 'M53 140 L56 132', 'M47 120 L43 108', 'M54 100 L57 88', 'M46 80 L43 72', 'M49 160 L46 150']
    lama(s, D['sag'], D['cuore'], f'spadone{n}', M, orn=orn, bisello=8 if n < 52 else 5, tacche=1 if n < 30 else .4, spess=5, filo=.7 if n == 1 else .55)
    if n == 10:   # anelli sul dorso, come nei grandi coltellacci da guerra
        for k in range(5): anello(25.5 + k * 1.9, 48 + k * 17, 7, 1.7, s.orlo, M, z=0, piega=20)
    e = {1: 'M20 198 L80 198 L82 208 L58 209 L50 214 L42 209 L18 208 Z', 10: 'M22 196 Q50 206 78 196 L84 206 Q66 214 50 214 Q34 214 16 206 Z', 20: 'M50 192 L60 198 L80 192 L90 200 L80 212 L60 210 L50 220 L40 210 L20 212 L10 200 L20 192 L40 198 Z', 32: 'M50 186 L58 198 L70 190 L88 184 L84 196 L94 204 L82 208 L76 220 L64 210 L50 226 L36 210 L24 220 L18 208 L6 204 L16 196 L12 184 L30 190 L42 198 Z', 52: 'M50 184 L58 198 L72 194 L92 176 L88 196 L98 208 L82 206 L72 222 L62 210 L50 232 L38 210 L28 222 L18 206 L2 208 L12 196 L8 176 L28 194 L42 198 Z'}[n]
    o = {1: 'M26 203 L74 203', 10: [spirale(70, 204, 4, 1.2, 180, -1), spirale(30, 204, 4, 1.2, 0, 1)], 20: [spirale(74, 202, 5.5, 1.5, 180, -1), spirale(26, 202, 5.5, 1.5, 0, 1)], 32: [spirale(73, 200, 6.5, 1.5, 180, -1), spirale(27, 200, 6.5, 1.5, 0, 1), 'M60 206 L72 214', 'M40 206 L28 214'], 52: ['M60 203 Q76 204 88 186', 'M40 203 Q24 204 12 186', 'M66 206 L74 214', 'M34 206 L26 214']}[n]
    fregio(e, o, s.orlo if n != 20 else s.orn, M, alt=6.5, bis=3.5, w=1.6, seme=f'espadone{n}')
    if n > 1: (rombo if n >= 20 else cabochon)(50, 204, 5.5 if n >= 20 else 4.5, s.gem, M, z=5.6)
    presa(s, 213, 268, 6.3, M, stile='nastro' if n in (32, 52) else 'spira', mat1=s.st if n in (10, 32, 52) else None); ghiera(s, 212, 218, 6.6, M, mat=s.orn); ghiera(s, 238, 243, 6.6, M, mat=s.orn); ghiera(s, 266, 271, 6.3, M, mat=s.orn); pomo(s, M, n, y=270)
    return 1, 3

# ------------------------------------------------------------------ lama oscura: denti, uncini e una vena viola che pulsa
OSCURE = {
    1: dict(sag='M42 206 C34 172 32 140 36 110 L28 100 L38 92 C40 60 50 26 76 4 C74 34 66 58 62 84 C59 120 60 166 59 206 Z', cuore='M48 198 C43 160 43 124 48 92 C51 66 58 46 66 28 C62 56 57 72 55 92 C52 126 53 164 53 198 Z', giro=-9),
    10: dict(sag='M41 206 C33 180 32 160 36 140 L22 126 L37 120 C38 100 40 86 44 72 L32 54 L49 54 C54 34 64 18 82 2 C80 32 72 50 66 70 L74 82 L62 92 C58 128 60 166 60 206 Z', cuore='M48 198 C42 168 44 136 48 106 C52 74 60 50 70 28 C66 56 60 76 57 100 C53 134 53 166 53 198 Z', giro=-6),
    20: dict(sag='M42 206 C30 190 30 170 40 154 C50 138 48 126 40 114 C28 98 32 80 44 66 C52 54 52 36 60 2 C74 30 74 52 66 70 C58 84 60 96 66 108 C74 126 70 142 62 156 C56 168 58 186 60 206 Z', cuore='M49 200 C40 186 42 172 50 158 C58 142 57 128 49 112 C41 96 44 84 53 72 C60 62 61 50 62 26 C67 44 66 58 59 72 C51 86 52 98 58 110 C64 126 62 140 55 156 C49 170 51 184 55 200 Z', giro=-7),
    32: dict(sag='M40 206 C34 186 32 170 34 152 L16 144 L32 134 C32 116 32 104 35 90 L18 74 L38 74 C42 48 56 20 88 1 C84 22 80 36 74 50 L86 60 L70 70 C66 90 65 108 65 128 L78 140 L64 146 C62 168 62 188 62 206 Z', cuore='M48 200 C42 170 42 130 46 96 C50 66 60 42 74 24 C70 46 64 62 61 84 C56 120 56 164 55 200 Z', giro=-1),
    52: dict(sag='M42 206 L32 182 L36 160 L14 156 L32 140 L28 112 L10 96 L32 92 L38 66 L28 40 L48 48 L62 22 L86 0 L80 34 L94 48 L74 60 L70 86 L86 100 L68 110 L68 138 L80 152 L64 160 L66 184 L60 206 Z', cuore='M49 200 L44 168 L47 130 L45 98 L54 66 L74 26 L69 54 L62 86 L60 130 L57 168 L55 200 Z', giro=0),
}
def lama_oscura(n):
    s, D = FASCE[n], OSCURE[n]; M = matrice((0, -14, D['giro'])); v = '#8a3cff'; scuro = {1: BRUNITO, 10: metallo('#b8a8c0', '#38303e', '#140f18', .34, 1.2), 20: BRONZO, 32: metallo('#d4c4e8', '#3a3048', '#130e1c', .26, 1.), 52: OSSIDIANA}[n]
    q = types.SimpleNamespace(**{**vars(s), 'lama': scuro, 'fil': metallo('#eee4ff', '#8a80a4', '#3a324e', .22, 1.4, ang=80), 'cuore': tinta('#0c0714', .35), 'orn': tinta('#5a22c0', .3, luce=v, forza=2.2 + (n > 30) * 1.2) if n > 1 else tinta('#2c2438', .3, luce=v, forza=.12)})
    ys = np.arange(192, 30, -7.)
    m = Foglio(0, 0, 100, 210, .5).pieno(D['cuore']); mz = [(np.average(np.arange(m.shape[1]) * .5, weights=m[int(y * 2)] + 1e-6), y) for y in ys if m[int(y * 2)].sum() > 2]; caso = np.random.default_rng(n); vena = np.array([(x + (-1) ** i * caso.uniform(.3, 2.2), y + caso.uniform(-2, 2)) for i, (x, y) in enumerate(mz)]); orn = [vena] + [np.array([vena[i], vena[i] + [(-1) ** i * caso.uniform(2, 5), -caso.uniform(3, 9)]]) for i in range(1, len(vena) - 2, 2)]
    lama(q, D['sag'], D['cuore'], f'oscura{n}', M, orn=orn, bisello=5.5, tacche=.8, spess=4.4)
    e = {1: 'M50 196 L60 200 L78 194 L70 208 L58 210 L50 218 L42 210 L30 208 L22 194 L40 200 Z', 10: 'M50 194 L60 199 L76 186 L84 200 L70 210 L58 210 L50 220 L42 210 L30 216 L18 208 L30 200 L40 199 Z', 20: ELSE[20][0], 32: 'M50 186 L58 198 L74 190 L84 170 L92 192 L82 208 L64 210 L50 226 L36 210 L18 208 L8 192 L16 170 L26 190 L42 198 Z', 52: ELSE[52][0]}[n]
    fregio(e, [spirale(68, 203, 5, 1.3, 190, -1), spirale(32, 203, 5, 1.3, -10, 1)], s.orn if n > 1 else BRUNITO, M, alt=6, bis=3.5, w=1.5, seme=f'eo{n}'); rombo(50, 205, 5, v if n > 1 else '#2e2440', M, z=5.4, forza=1.2 if n > 1 else .1)
    presa(s, 212, 260, 6.1, M, stile='nastro' if n != 1 else 'spira', mat1=VIOLA if n > 1 else CUOIO_NERO, mat2=CUOIO_NERO); ghiera(s, 213, 218, 6.4, M, mat=s.orn); ghiera(s, 257, 262, 6.1, M, mat=s.orn); pomo(types.SimpleNamespace(**{**vars(s), 'gem': v, 'orlo': s.orn}), M, n if n > 10 else 1)
    return 1, 3

# ------------------------------------------------------------------ pugnali incrociati (1 x 2)
PUGNALI = {
    1: ('M43 112 C41 80 42 44 58 8 C62 44 60 80 57 112 Z', 'M48 106 C47 80 48 58 54 36 C55 60 54 82 52 106 Z', 'M34 110 L66 110 L68 117 L50 121 L32 117 Z'),
    10: ('M42 112 C36 78 42 40 64 6 L62 40 L68 48 L60 58 L64 68 L58 76 L57 112 Z', 'M47 106 C44 80 47 54 56 34 C54 56 53 80 52 106 Z', 'M30 106 Q50 116 74 102 Q74 116 58 119 L50 122 L42 119 Q32 117 30 106 Z'),
    20: ('M42 112 C46 96 34 82 36 58 C38 36 46 22 52 4 C58 22 64 36 64 58 C66 82 54 96 58 112 Z', 'M48 106 C50 92 44 78 45 58 C46 44 49 38 51 28 C54 38 56 46 56 58 C56 78 50 92 52 106 Z', 'M50 104 L60 109 C70 106 72 98 72 92 C80 104 72 118 60 119 L50 125 L40 119 C28 118 20 104 28 92 C28 98 30 106 40 109 Z'),
    32: ('M41 112 C36 86 34 56 39 32 C43 12 51 -8 60 -24 C65 2 66 26 63 46 L71 54 L61 62 C60 80 59 96 59 112 Z', 'M47 106 C43 80 41 58 45 36 C48 20 53 6 58 -6 C60 14 59 34 57 50 C54 70 53 90 53 106 Z', 'M50 98 L57 106 C64 106 70 102 74 94 C80 106 75 118 62 119 L50 130 L38 119 C25 118 20 106 26 94 C30 102 36 106 43 106 Z'),
    52: ('M42 112 C36 92 35 70 39 48 L29 36 L41 32 C43 12 50 -8 57 -26 C64 -4 66 18 62 38 L72 50 L62 57 C64 78 62 96 58 112 Z', 'M47 106 C43 86 42 68 45 48 C47 30 52 10 57 -8 C60 12 59 30 56 44 C57 68 56 90 53 106 Z', 'M50 94 L58 106 L70 98 L78 82 L80 102 L72 116 L61 119 L50 132 L39 119 L28 116 L20 102 L22 82 L30 98 L42 106 Z'),
}
def pugnali(n):
    s = FASCE[n]; sag, cu, el = PUGNALI[n]; dr = {1: None, 10: ['M50 104 L50 60'], 20: treccia(lambda y: 50.5 + 0 * np.asarray(y, float), 34, 102, lambda y: 1.2 + 3.2 * gr(104, 74, np.asarray(y, float)), 24), 32: treccia(lambda y: 50 + 5 * gr(74, 12, np.asarray(y, float)), 20, 104, lambda y: 1.8 + 2.4 * gr(8, 40, np.asarray(y, float)), 26), 52: ['M50 102 L47 84 L53 68 L48 52 L54 34 L56 12', 'M46 84 L44 72', 'M54 68 L58 58', 'M48 52 L49 42']}[n]
    a = {1: 21, 10: 19, 20: 21, 32: 15, 52: 15}[n]
    for v, z in ((-1, -5), (1, 7)):
        M = [matrice(sposta=(-50, 88, 0)), matrice(scala=(v, 1, 1)), matrice((0, -12 * v, -a * v), (0, 0, z), 1.12)]
        lama(s, sag, cu if n > 1 else None, f'pugnale{n}{v}', M, orn=dr, bisello=5.5 if n < 52 else 4, spess=3.6, tacche=.7, passo=.2, filo=.5)
        fregio(el, None, s.orlo if n != 20 else s.orn, M, alt=4.6, bis=3, seme=f'ep{n}{v}'); (rombo if n >= 20 else cabochon)(50, 113, 4 if n > 1 else 3, s.gem, M, z=4)
        presa(s, 119, 150, 5.2, M, stile='nastro' if n >= 32 else 'spira', mat1=s.st if n >= 10 else None); ghiera(s, 119, 123, 5.4, M, mat=s.orn); ghiera(s, 148, 152, 5.1, M, mat=s.orn)
        if n == 10: anello(50, 160, 6.5, 2.1, s.orlo, M)
        elif n == 1: tornito([(151, 4), (154, 6.4), (159, 6.4), (163, .1)], s.piastra, M, 50, .8)
        else: fregio('M46 151 L54 151 L60 158 L50 172 L40 158 Z', None, s.orn, M, alt=4, bis=4, seme='pp'); rombo(50, 158, 2.8, s.gem, M, z=3.6)
    return 1, 2

# ------------------------------------------------------------------ arco (2 x 2): disegnato in piedi, pancia a sinistra, poi girato lungo la diagonale
ARCHI = {   # mezzo arco dall'impugnatura alla punta: linea di mezzo, larghezze, spessore. Ogni livello ha la sua sagoma
    1: ([(-26, 0), (-24, -30), (-12, -66), (12, -98)], (12, 11, 9, 6), 5),
    10: ([(-20, 0), (-32, -22), (-26, -54), (2, -80), (6, -98), (-8, -110)], (11, 14, 13, 9, 7, 5), 6),
    20: ([(-16, 0), (-32, -18), (-36, -46), (-12, -74), (10, -88), (12, -102), (-4, -112)], (12, 16, 15, 12, 9, 8, 5), 6.5),
    32: ([(-14, 0), (-34, -16), (-42, -44), (-20, -72), (8, -84), (14, -98), (-2, -116)], (13, 18, 18, 14, 11, 9, 4), 7),
    52: ([(-12, 0), (-30, -14), (-46, -40), (-26, -70), (6, -80), (16, -94), (-6, -118)], (13, 18, 19, 15, 12, 9, 3), 7)}
def arco(n):
    s = FASCE[n]; A, w, sp = ARCHI[n]; G = [matrice((0, 0, -43), (100 - 8, -(100 - 8), 0))]; L = liscia(A, passi=14); d = unita(np.gradient(L, axis=0)); nn = np.stack([d[:, 1], -d[:, 0]], 1); nn *= np.sign(-nn[len(L) // 3, 0]); xg = A[0][0]
    q = np.interp(np.linspace(0, 1, len(L)), np.linspace(0, 1, len(w)), w)[:, None] / 2; fuori, dentro = L + nn * q, L - nn * q
    if n == 52:   # schegge d'ossidiana sul dorso
        for c, l in ((18, 12), (30, 15), (42, 11)): fuori = np.vstack([fuori[:c], [fuori[c] + nn[c] * l - d[c] * -7], fuori[c + 6:]]) if c + 6 < len(fuori) else fuori
    if n == 32:   # due lingue di fiamma sul dorso
        for c, l in ((20, 15), (36, 12)): k = np.exp(-((np.arange(len(fuori)) - c) / 4.) ** 2)[:, None]; fuori = fuori + nn[:len(fuori)] * k * l * .55 + d[:len(fuori)] * k * l * .7
    if n == 10:   # nodi di corno
        for c in (22, 40): k = np.exp(-((np.arange(len(fuori)) - c) / 2.2) ** 2)[:, None]; fuori = fuori + nn * k * 4.5
    mezzo = np.vstack([fuori, dentro[::-1]]); mat = {1: LEGNO, 10: LEGNO, 20: s.legno, 32: s.legno, 52: OSSIDIANA}[n]
    for v in (1, -1):
        P = mezzo * [1, v]; F = Foglio(P[:, 0].min() - 1, P[:, 1].min() - 1, P[:, 0].max() + 1, P[:, 1].max() + 1, .25, f'arco{n}{v}'); F.sagoma([P]); F.h = np.sqrt(np.clip(F.ds / 5, 0, 1)) * sp; F.strato(1, mat)
        if n == 1: _legno_vivo(F, None); F.strato(gr(1.8, .8, F.ds), CUOIO_CHIARO)
        if n == 10: F.strato(gr(-62, -70, F.Y * v), OSSO); F.strato(gr(2.6, 1.8, F.ds) * gr(-70, -62, F.Y * v), s.orn)
        if n >= 20:   # orlo di metallo e ricami lungo il legno
            o = gr(3.6, 2.9, F.ds); F.h += np.clip(np.sin(np.clip(F.ds / 3.6, 0, 1) * math.pi), 0, 1) ** .7 * 1.1; F.strato(o, s.orn)
            r = F.cordone([L[8:-14] * [1, v]] + [spirale(L[k][0], L[k][1] * v, 4.6, 1.3, 0, v) for k in (16, 30)], 1.5, 1.3); F.strato(gr(.3, .7, r), s.orn)
        for c in {1: (12, 24, 36), 10: (14, 32), 20: (24,), 32: (28,), 52: (26,)}[n]:   # legature di corda o seta
            u = np.abs((F.X - L[c][0]) * d[c][0] + (F.Y - L[c][1] * v) * d[c][1] * v); k = gr(5.4, 5, u) * (np.hypot(F.X - L[c][0], F.Y - L[c][1] * v) < 16); F.h += k * (1.5 + .5 * np.sin(u * 4.5)); F.strato(k, s.cuoio if n == 1 else s.st)
        F.fine(lambda x, y, h: (x, -y, h - 3 + np.abs(y) ** 1.6 * .003), retro=True, trasf=G)
        i = -9 if n > 1 else -4; pt = L[i] * [1, v]; zp = 2 + abs(pt[1]) ** 1.6 * .003; tubo([(pt[0] + 1, pt[1], zp + sp * .5), (14 if n > 1 else 13, 0, 7)], 1.2, tinta('#e0d2b0', .7), G); anello(pt[0], pt[1], 4.2, 1.5, s.orn if n > 1 else CUOIO_CHIARO, G, z=zp + sp * .6)
        if n >= 20: rombo(L[-14][0], L[-14][1] * v, 4.2, s.gem, G, z=zp + sp)
    # impugnatura fasciata, ghiere, scudetto con la gemma
    presa(s, -17, 17, 6.6, G, x=xg, stile='nastro' if n > 1 else 'spira', mat1=s.st if n > 1 else CUOIO)
    for y in (-18, 18): ghiera(s, y - 3, y + 3, 7.4, G, x=xg, mat=s.orn if n > 1 else BRUNITO)
    if n >= 20: fregio(f'M{xg-1} -20 L{xg+7} -9 L{xg+6} 0 L{xg+7} 9 L{xg-1} 20 L{xg-9} 11 L{xg-19} 0 L{xg-9} -11 Z', None, s.orn, G, z=6, alt=4.5, bis=3.5, retro=False, seme='scu'); rombo(xg - 3, 0, 5.4, s.gem, G, z=10)
    # freccia incoccata: asta, punta, penne
    zf = 13 if n >= 20 else 9; pn = {1: TELA, 10: ROSSO, 20: AVORIO, 32: ROSSO, 52: VIOLA}[n]; tubo([(18, 0, 8), (-74, 0, zf)], 1.7, LEGNO, G)
    fregio({1: 'M-92 0 L-72 -7 L-75 0 L-72 7 Z', 10: 'M-94 0 L-72 -8 L-64 -12 L-70 -2 L-70 2 L-64 12 L-72 8 Z'}.get(n, 'M-98 0 L-82 -9 L-66 -6 L-72 0 L-66 6 L-82 9 Z'), None, FILO, G, z=zf - 1, alt=2.4, bis=4, retro=False, seme='pun')
    for v in (1, -1): fregio([np.array([(-8, v * 1), (0, v * 8), (18, v * 8), (13, v * 1)])], [np.array([(x, v * 1.6), (x + 6, v * 7)]) for x in (-4, 1, 6)], pn, G, z=8.5, alt=1.1, bis=1, w=.5, retro=False, seme=f'pnn{v}')
    if n == 1: nappa(xg - 2, 20, 26, TELA, G, z=5, w=4)
    if n == 10: [penna(L[-1][0] + 2 + k * 5, -L[-1][1] - 6 - k * 3, 30, a, (AVORIO, ROSSO)[k], [*G], z=3 + k, w=4.5) for k, a in enumerate((60, 88))]
    if n == 32: nappa(L[30][0] + 6, -L[30][1] - 2, 30, ROSSO, G, z=7, nodo=ORO, w=5)
    return 2, 2

# ------------------------------------------------------------------ bastone e bacchetta
def _legno_vivo(F, t): n = F.rumore(5, ott=3, sx=.5, sy=5); F.h += n * .9 + gr(.7, 1, F.rumore(7)) * 1.4
def penna(x, y, l, ang, mat, M, z=4, w=5):
    F = Foglio(-w, 0, w, l, .2, 'penna'); t = F.Y / l; lar = w * np.clip(np.sin(np.clip(t * 1.02 + .02, 0, 1) * math.pi), 0, 1) ** .55 * (1 - .25 * t); F.sagoma(((np.abs(F.X) < lar) & (F.rumore(2, sx=6, sy=1) < .72)).astype(np.float32)); F.h = np.exp(-(F.X / .7) ** 2) * 1 + .35 * np.sin((np.abs(F.X) * 1.2 + F.Y) * 2.6) + (1 - (F.X / w) ** 2) * 1.2; F.strato(1, mat); F.strato(gr(.72, .8, t), stoffa('#6a5a50', '#2a201c', '#0e0a08')); F.fine(lambda a, b, h: (a, -b, h), trasf=[matrice((0, 0, ang), (x, -y, z)), *(M if isinstance(M, list) else [M])])
def campana(x, y, r, mat, M, z=0): tornito([(y, .1), (y + r * .2, r * .55), (y + r * .9, r * .8), (y + r * 1.7, r * 1.15), (y + r * 1.8, r * .9)], mat, M, x, z=z); tubo([(x, y + r * 1.5, z), (x, y + r * 2.5, z)], r * .22, BRUNITO, M)
def bastone(n):
    s = FASCE[n]; M = matrice((0, -12, {1: -10, 10: -9, 20: -9, 32: -8, 52: -7}[n])); v = '#4ad0c0' if n < 20 else s.gem; c = {1: '#58c8a0', 10: '#f0a838', 20: '#4ae0b0', 32: '#ff5a30', 52: '#8a34f0'}[n]
    y0 = {1: 70, 10: 74, 20: 86, 32: 88, 52: 92}[n]; asta = liscia([(50, y0 - 6), (51.5 if n < 20 else 50, 140), (48.5 if n < 20 else 50, 210), (50, 288)]); tubo(in3(asta), (5.4, 5, 4.6, 4), s.legno, M, rilievo=_legno_vivo if n < 20 else None)
    for a, b in ((118, 146),) if n < 52 else ((118, 146), (196, 214)): presa(s, a, b, 5.6, M, stile='nastro' if n > 1 else 'spira', mat1=s.st if n > 1 else CUOIO)
    for y in (116, 146, 200, 276) if n > 1 else (276,): ghiera(s, y - 3, y + 3.5, 5.8, M, mat=s.orn if n > 1 else BRUNITO)
    tornito([(276, 4.8), (286, 4.2), (296, .3)], s.orn if n > 1 else BRUNITO, M)
    if n == 1:   # radice che si arriccia attorno a un sasso di fiume
        tubo(in3(liscia([(50, 76), (42, 60), (28, 46), (24, 28), (36, 11), (56, 8), (71, 20), (71, 36), (60, 44)], passi=20)), (6, 6, 5.6, 5, 4.4, 3.4, 1.4), s.legno, M, rilievo=_legno_vivo); tubo(in3(liscia([(51, 78), (62, 64), (66, 54), (62, 46)], passi=16)), (5, 4, 1.6), s.legno, M, rilievo=_legno_vivo); cabochon(48, 30, 10.5, c, M, z=-3, forza=.9)
        tubo(in3(liscia([(36, 14), (44, 24), (54, 24), (64, 16)]), 5), .9, CUOIO, M); tubo(in3(liscia([(30, 44), (42, 38), (54, 38), (66, 42)]), 5), .9, CUOIO, M); nappa(40, 82, 32, TELA, M, z=5, nodo=CUOIO, w=5)
    if n == 10:  # corna di cervo, osso e piume
        for v_ in (1, -1): f = lambda l: in3([(50 + (x - 50) * v_, y) for x, y in liscia(l, passi=16)], 0); tubo(f([(50, 78), (62, 66), (76, 50), (80, 28), (72, 8)]), (6, 5, 4, 1), OSSO, M, rilievo=_legno_vivo); tubo(f([(68, 60), (82, 54), (92, 40)]), (3.6, 2.6, .7), OSSO, M); tubo(f([(78, 40), (68, 30), (64, 18)]), (3.4, 2.2, .6), OSSO, M)
        rombo(50, 42, 11, c, M, forza=.9, a=1.6); anello(50, 42, 17, 2.2, RAME, M, ell=1.25, z=0); presa(s, 70, 92, 6.5, M, stile='spira', mat1=ROSSO)
        for k, a in enumerate((-22, 4, 26)): penna(50 + (k - 1) * 6, 88, 34, a, (AVORIO, ROSSO, AVORIO)[k], M, z=6 + k)
    if n == 20:  # anello di bronzo con sonagli
        anello(50, 46, 34, 3.6, BRONZO, M, ell=1.12, rilievo=lambda F, t: F.cordone([np.stack([np.sin(F.y * .5) * 3, F.y], 1)], 1.2, 1)); fregio('M50 2 L56 14 L50 22 L44 14 Z', None, OTTONE, M, alt=5, seme='cima'); tornito([(64, 3), (72, 9), (80, 6), (90, 6)], OTTONE, M)
        anello(50, 44, 14, 2.2, OSSO, M); cabochon(50, 44, 10, c, M, z=-1, forza=1.1); tubo([(50, 58, 0), (50, 72, 0)], 3, BRONZO, M)
        for x, y in ((24, 66), (17, 42), (76, 66), (83, 42)): anello(x, y + 8, 5.5, 1.1, OTTONE, M, z=3); campana(x, y + 12, 5.5, OTTONE_VECCHIO, M, z=4)
    if n == 32:  # fenice stilizzata: due ali d'oro attorno a una gemma di fuoco
        for v_ in (1, -1):
            for k, (d, z) in enumerate((('M50 92 C74 90 96 70 97 34 C92 46 84 54 76 58 C84 42 84 24 74 6 C74 26 68 40 60 48 C62 62 58 74 50 80 Z', 0), ('M50 88 C68 82 80 66 80 46 C74 56 66 62 60 64 C60 74 56 80 50 82 Z', 5))): d = [np.array([(50 + (x - 50) * v_, y) for x, y in l]) for l in tracciato(d)]; o = [np.array([(50 + (x - 50) * v_, y) for x, y in l]) for l in tracciato('M56 84 C74 76 86 62 91 46 M58 74 C70 64 78 44 76 24')] if not k else None; fregio(d, o, ORO, M, z=z, alt=4.5, bis=3.5, w=1.3, seme=f'ala{k}', fondo=CUOIO_ROSSO, retro=False)
        rombo(50, 40, 13, c, M, z=2, forza=1.1, a=1.7); fregio('M50 62 L60 74 L56 92 L50 100 L44 92 L40 74 Z', None, ORO, M, z=6, alt=5, bis=4, retro=False); rombo(50, 80, 5, c, M, z=11); [(tubo(in3(liscia([(50, 96), (50 + 7 * v_, 104), (50 + 11 * v_, 112)]), 6), 1.1, ROSSO, M), nappa(50 + 11 * v_, 110, 34, ROSSO, M, z=6, nodo=ORO, w=5)) for v_ in (1, -1)]
    if n == 52:  # mezzaluna d'ossidiana e cristallo sospeso
        fregio('M50 96 C14 88 2 50 26 6 C22 40 32 60 50 66 C68 60 78 40 74 6 C98 50 86 88 50 96 Z', ['M50 84 C28 78 16 56 20 34', 'M50 84 C72 78 84 56 80 34', spirale(36, 74, 5, 1.2, 0, 1), spirale(64, 74, 5, 1.2, 180, -1)], OSSIDIANA, M, alt=7, bis=6, w=1.7, seme='luna', fondo=ORO, bordo=1.7, matbordo=ORO)
        rombo(50, 34, 14, c, M, z=0, forza=.9, a=1.8); 
        for x, y, r in ((34, 14, 3), (67, 10, 3.6), (50, 2, 3)): rombo(x, y, r, c, M, forza=1.5, a=1.8)
        fregio('M50 66 L60 80 L62 96 L50 112 L38 96 L40 80 Z', None, ORO, M, z=5, alt=5, bis=4, retro=False); rombo(50, 88, 5.5, c, M, z=10)
    return 1, 3
def bacchetta(n):
    s = FASCE[n]; M = [matrice(sposta=(-50, 100, 0)), matrice((0, -12, -20))]; c = {1: '#58c8a0', 10: '#f0a838', 20: '#4ae0b0', 32: '#ff5a30', 52: '#8a34f0'}[n]
    tubo(in3(liscia([(50, 70), (51 if n < 20 else 50, 120), (50, 184)])), (4.6, 4.2, 3), s.legno, M, rilievo=_legno_vivo if n < 20 else None); presa(s, 128, 160, 5.2, M, stile='nastro' if n > 10 else 'spira', mat1=s.st if n > 1 else CUOIO)
    for y in (127, 161): ghiera(s, y - 2.5, y + 2.5, 5.3, M, mat=s.orn if n > 1 else BRUNITO)
    tornito([(180, 3), (184, 5.4), (190, 4), (197, .2)], s.orn if n > 1 else BRUNITO, M)
    if n == 1:   # tre rametti intrecciati che tengono un seme lucido
        for a, b, k in ((26, 34, 1), (74, 34, -1), (50, 20, 1)): tubo(in3(liscia([(50, 82), (50 + (a - 50) * .8, 66), (a, 46), (50 + (a - 50) * .4, b - 12)], passi=16), k * 3), (3.8, 3, 2.4, .7), LEGNO, M, rilievo=_legno_vivo)
        cabochon(50, 48, 13, c, M, z=-4, forza=1); presa(s, 76, 92, 5.4, M, stile='spira', mat1=TELA); nappa(60, 86, 30, TELA, M, z=6, nodo=CUOIO, w=4)
    if n == 10:
        for v in (1, -1): tubo(in3([(50 + (x - 50) * v, y) for x, y in liscia([(50, 84), (68, 72), (76, 48), (62, 22)], passi=16)]), (5.4, 5, 4, .8), OSSO, M, rilievo=_legno_vivo); tubo(in3([(50 + (x - 50) * v, y) for x, y in liscia([(72, 60), (84, 52), (88, 40)], passi=12)]), (3, 2, .6), OSSO, M)
        rombo(50, 48, 11, c, M, a=1.6, forza=1); presa(s, 78, 96, 5.8, M, stile='spira', mat1=ROSSO)
        for k, a in enumerate((-30, 28)): penna(50 + (k * 2 - 1) * 4, 92, 36, a, (AVORIO, ROSSO)[k], M, z=5)
    if n == 20: anello(50, 46, 27, 3.4, BRONZO, M, ell=1.1); anello(50, 46, 14, 2, OSSO, M); cabochon(50, 46, 11, c, M, z=-2, forza=1.1); fregio('M50 4 L56 14 L50 26 L44 14 Z', None, OTTONE, M, alt=4.5); tornito([(72, 4), (80, 8), (88, 5)], OTTONE, M); [(anello(x, 66, 4.5, 1, OTTONE, M, z=3), campana(x, 69, 5.5, OTTONE_VECCHIO, M, z=4)) for x in (26, 74)]
    if n == 32:  # loto d'oro
        for k, (a, l, z) in enumerate(((-62, 46, -3), (62, 46, -3), (-34, 56, 0), (34, 56, 0), (0, 40, 7))): fregio(f'M0 0 C-14 {-l*.35} -12 {-l*.7} 0 {-l} C12 {-l*.7} 14 {-l*.35} 0 0 Z', [f'M0 -6 L0 {-l*.75}'] if k < 4 else None, ORO, [matrice((0, 0, -a), (50, -84, z)), *M], alt=4, bis=5, w=1.2, seme=f'pet{k}', fondo=CUOIO_ROSSO, retro=False)
        rombo(50, 40, 12, c, M, z=8, a=1.7, forza=.9); fregio('M50 74 L60 86 L50 102 L40 86 Z', None, ORO, M, z=9, alt=4, retro=False); rombo(50, 87, 4, c, M, z=13); tubo(in3(liscia([(51, 98), (57, 102), (60, 108)]), 5), 1, ROSSO, M); nappa(60, 106, 34, ROSSO, M, z=5, nodo=ORO, w=4.5)
    if n == 52: fregio('M50 90 C22 84 12 54 30 14 C30 42 36 56 50 62 C64 56 70 42 70 14 C88 54 78 84 50 90 Z', ['M50 78 C34 72 26 56 28 40', 'M50 78 C66 72 74 56 72 40'], OSSIDIANA, M, alt=6, bis=5, w=1.7, fondo=ORO, bordo=1.7, matbordo=ORO); rombo(50, 34, 12, c, M, a=1.8, forza=1.3); rombo(38, 8, 3, c, M, a=1.8, forza=1.4); rombo(62, 6, 3, c, M, a=1.8, forza=1.4); fregio('M50 62 L58 76 L50 100 L42 76 Z', None, ORO, M, z=5, alt=4, retro=False); rombo(50, 78, 4.4, c, M, z=9)
    return 1, 2

T5 = [1, 10, 20, 32, 52]
FORME = {'spada': (spada, T5, {}), 'spadone': (spadone, T5, {}), 'lama_oscura': (lama_oscura, T5, {'alone': .35}), 'pugnali': (pugnali, T5, {}), 'arco': (arco, T5, {}), 'bastone': (bastone, T5, {'alone': .3}), 'bacchetta': (bacchetta, T5, {'alone': .3})}
