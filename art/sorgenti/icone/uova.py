"""Le uova dei dieci famigli e il nido (docs/14.2): gusci veri, con pori, macchie e lucido; dai rari in su un segno di luce della specie, lo stesso che porta il famiglio adulto.
Le uova escono con fai.py come tutte le icone (uovo_<specie>.webp). Il nido sono due pezzi, dietro e davanti, e in mezzo il gioco ci mette l'uovo: python3 art/sorgenti/icone/uova.py --nido"""
from base import *
import os, sys
from base import _ogg
from materie import *
SAG = [(-37, .05), (-36.4, 4.4), (-34, 9.6), (-29, 15.6), (-22, 20.8), (-13, 25.2), (-3, 28), (7, 29.2), (16, 28.2), (24, 24.8), (30, 19.6), (34.4, 12.8), (36.6, 6.2), (37.4, .05)]
def _guscio(fondo, ombra, seme, ruv=.34, pori=.16):
    """la base: calcare con sfumature larghe e grana fine, più scuro in basso"""
    a, b = lin(fondo), lin(ombra)
    def f(s): n = s.rumore(26, seme=seme, ott=3); n2 = s.rumore(1.3, seme=seme + 1, ott=2); t = np.clip(.30 + n * .55 + gr(-10, 40, s.Y) * .45, 0, 1); return misto(np.broadcast_to(a, s.h.shape + (3,)), b, t) * (1 + n2[..., None] * .10), 0., np.clip(ruv + n2 * .08 + n * .05, .15, .9)
    return f
def _macchie(F, grana, soglia, seme, fitte=.10, alto=0.): n = F.rumore(grana, seme=seme, ott=3) + gr(20, -34, F.Y) * alto; return gr(soglia, soglia + fitte, n)
def _punti(F, quanti, r0, r1, seme):
    c = np.random.default_rng(seme); m = np.zeros_like(F.h); w = F.x1 - F.x0
    for _ in range(quanti): x, y, r = c.uniform(F.x0, F.x1), c.uniform(-34, 34), c.uniform(r0, r1); k = max(.25, float(np.interp(y, *np.array(SAG).T)) / F.r0); d = np.abs(F.X - x); d = np.minimum(d, w - d) * k; m = np.maximum(m, gr(1.1, .72, np.hypot(d, (F.Y - y) * c.uniform(.8, 1.1)) / r))
    return m
def _vene(F, seme, grana=15, w=.055): n = F.rumore(grana, seme=seme, ott=3); return np.exp(-(n / w) ** 2)
piano = lambda c, ruv=.4, luce=None, forza=0.: (lambda s: (lin(c) * (1 + s.rumore(3, seme=9, ott=2)[..., None] * .22), 0., ruv, *((lin(luce) * forza,) if luce else ())))
def _uovo(seme, fondo, ombra, veste, ruv=.34, rilievo_=.10, inclina=-7):
    F = foglio_tondo(29.2, -37, 37.4, .22, f'uovo{seme}'); F.h += F.rumore(.9, seme=seme + 3, ott=2) * rilievo_ + F.rumore(9, seme=seme + 4, ott=2) * .25; F.strato(1, _guscio(fondo, ombra, seme, ruv)); veste(F); F.fine(tornio(F, SAG), trasf=matrice((14, 20, inclina))); return 1, 1
def riccio():   # nocciola, con le scaglie brune fitte in alto, come la corazza di aculei
    def v(F): F.strato(_macchie(F, 7, .12, 5, .14, .45) * .85, piano('#6a4226')); F.strato(_punti(F, 90, .5, 1.7, 6) * .9, piano('#3a2012'))
    return _uovo(1, '#e6cfa6', '#a9824f', v)
def gufetto():   # bianco sporco, tondo, con poche virgole grigie e un'ombra d'ardesia
    def v(F): F.strato(_macchie(F, 11, .16, 15, .3, .3) * .55, piano('#8d96a2')); F.strato(_punti(F, 46, .6, 2.1, 16) * .85, piano('#4d5663'))
    return _uovo(11, '#f3f0e6', '#b7b2a8', v)
def volpe():   # avorio ambrato: la polvere d'oro si addensa in una fascia che fa luce
    def v(F): fa = np.exp(-((F.Y + 4 + F.rumore(16, seme=27) * 9) / 10) ** 2); F.strato(_macchie(F, 5, .10, 25, .16) * .55, piano('#b2642a')); F.strato(np.clip(fa * gr(-.35, .45, F.rumore(3.2, seme=26, ott=3)), 0, 1), piano('#ffc451', .25, '#ffb02e', 1.5)); F.strato(_punti(F, 40, .4, 1.1, 28) * fa, piano('#fff2c0', .2, '#ffe28a', 3.4))
    return _uovo(21, '#f4e2bd', '#c08a4a', v, .28)
def lupacchiotto():   # cenere: guscio di carbone screpolato, sotto cova la brace
    def v(F): F.h += F.rumore(5, seme=33, ott=4) * .5; q = _vene(F, 35, 17, .05) * gr(-.2, .35, F.rumore(22, seme=36, ott=2)); F.h -= q * .9; F.strato(_macchie(F, 9, .05, 34, .4) * .6, piano('#8b8782', .8)); F.strato(np.clip(q * 1.3, 0, 1), piano('#ff7a24', .5, '#ff4a10', 3.6))
    return _uovo(31, '#6b6866', '#2f2d2f', v, .72, .22)
def tartaruga():   # cuoio di giada: piastre appena segnate, venature verdi e chiare
    def v(F): q = _vene(F, 45, 24, .04); F.h -= q * .55; F.strato(_macchie(F, 14, .0, 44, .5) * .5, piano('#2f8a63', .3)); F.strato(q * .8, piano('#c8f6dc', .25, '#4fe89a', .9)); F.strato(_punti(F, 26, .5, 1.3, 46), piano('#e6ffe8', .2, '#7dffb4', 2.))
    return _uovo(41, '#a8d8b4', '#4c8f72', v, .22, .08)
def gazza():   # verde azzurro picchiettato di bruno, come le uova vere di gazza, con un velo d'argento
    def v(F): F.strato(_macchie(F, 4.2, .16, 55, .10, .25) * .8, piano('#5d5a44')); F.strato(_punti(F, 120, .35, 1.3, 56) * .85, piano('#3c3a30')); F.strato(np.exp(-((F.rumore(13, seme=57, ott=2)) / .07) ** 2) * .85, lambda s: (lin('#eef4ff'), 1., .22, lin('#a8ccff') * .35))
    return _uovo(51, '#bcdcd2', '#7ba59f', v, .26)
def lucertola():   # cuoio rosso mattone, bucciato, con le braci tra una scaglia e l'altra
    def v(F): n = F.rumore(3.6, seme=64, ott=1); F.h += gr(-.2, .5, n) * .9; q = gr(-.10, -.42, n) * gr(-.1, .4, F.rumore(18, seme=65, ott=2)); F.strato(gr(.1, .6, n) * .55, piano('#d0673a', .55)); F.strato(q, piano('#ffb03a', .5, '#ff5a12', 3.4))
    return _uovo(61, '#a4482c', '#4e1c14', v, .58, .12)
def lince():   # grigio viola d'ombra, rosette nere e una fenditura di luce viola
    def v(F):
        n = F.rumore(8.5, seme=74, ott=1); a = np.exp(-((n - .30) / .085) ** 2); F.strato(gr(.34, .5, n) * .45, piano('#5a4a72')); F.strato(np.clip(a * 1.2, 0, 1) * gr(-.7, -.1, F.rumore(3, seme=75, ott=2)), piano('#17131f', .4)); q = _vene(F, 77, 30, .030) * gr(0., .4, F.rumore(20, seme=78, ott=2)); F.strato(np.clip(q * 1.3, 0, 1), piano('#d9b8ff', .3, '#9a4cff', 3.6))
    return _uovo(71, '#a59cb0', '#4d4560', v, .36)
def leoncino():   # sabbia dorata con le macchie del cucciolo; il fregio di lanterne gira attorno e scalda
    def v(F):
        F.strato(_macchie(F, 8, .20, 84, .16) * .6, piano('#9a5a24')); w = F.x1 - F.x0; u = (F.X - F.x0) / w * 9; k = np.abs((u % 1) - .5) * 2; yy = F.Y - 5 - np.cos(u * 2 * np.pi) * 1.2; l = gr(1.05, .8, np.hypot(k / .52, yy / 6.4)); F.h += l * 1.1; F.strato(l, piano('#ffb648', .25, '#ff8a1a', 2.2)); F.strato(l * np.exp(-(k / .12) ** 2) * .9, piano('#fff2c4', .2, '#ffe08a', 3.))
        for y in (-4.4, 14.4): r = np.exp(-((F.Y - y - np.cos(u * 2 * np.pi) * .5) / 1.) ** 2); F.h += r * .8; F.strato(np.clip(r * 1.3, 0, 1), ORO)
    return _uovo(81, '#efcf92', '#a8702e', v, .30)
def draghetto():   # carta piegata: facce piane di pergamena, pieghe secche, tratti di china rossa e oro nelle pieghe
    c = np.random.default_rng(94); P = []; Y, R = np.array(SAG).T
    for i, y in enumerate(np.linspace(-37, 37.4, 8)): r = float(np.interp(y, Y, R)); n = 1 if i in (0, 7) else 7; P += [(math.sin((j + (i % 2) * .5) / n * 2 * math.pi) * r, -y, math.cos((j + (i % 2) * .5) / n * 2 * math.pi) * r) for j in range(n)]
    T = matrice((14, 24, -7)); sfaccetta(P, '#e8d2a0', .7, trasf=T, var=.16, seme=91)
    F = foglio_tondo(29.2, -37, 37.4, .22, 'uovo91'); w = F.x1 - F.x0; m = np.zeros_like(F.h)
    for x0 in (.42, .60): x = F.x0 + w * x0; m = np.maximum(m, F.linee([liscia([(x - 6, -16), (x - 1, -11), (x + 6, -15)]), liscia([(x, -20), (x + 1, -4), (x - 1, 12)]), liscia([(x - 7, -2), (x + 1, -4), (x + 7, 0)]), liscia([(x - 6, 14), (x - 2, 8), (x + 5, 15)])], 1.7))
    F.sagoma(m); F.h -= .9; F.strato(1, piano('#c8261a', .5, '#ff3a20', .9)); f = tornio(F, SAG); F.fine(f, trasf=T, soglia=.35); return 1, 1
_o = dict(alone=.35)
FORME = {f'uovo_{n}': (f, (0,), o) for n, f, o in (('riccio', riccio, {}), ('gufetto', gufetto, {}), ('volpe', volpe, _o), ('lupacchiotto', lupacchiotto, _o), ('tartaruga', tartaruga, _o), ('gazza', gazza, _o), ('lucertola', lucertola, _o), ('lince', lince, _o), ('leoncino', leoncino, _o), ('draghetto', draghetto, _o))}

# ------------------------------------------------------------------ nido
def nido(davanti):
    """Rametti intrecciati attorno a una conca di paglia e muschio, visti un poco dall'alto."""
    c = np.random.default_rng(7); T = matrice((30, 0, 0)); LE = [legno(*q) for q in (('#caa06a', '#7d5734', '#2c1a0c'), ('#a88a68', '#5f4630', '#1e130a'), ('#8e6a4a', '#4a3020', '#160c06'))]; PA = [tinta(q, .6, var=.3) for q in ('#e6cd86', '#c8a452', '#f2e0a8')]; MU = tinta('#6f8a3c', .9, var=.5)
    def rametto(a, r, y, l, w, mat, su=0., dritto=.0):
        t = np.linspace(-1, 1, 7) * l / 2 / r; q = np.stack([np.sin(a + t) * (r + dritto * (t * r / l) ** 2 * 6 + c.normal(0, .5, 7)), y + t * su * r * .3 + c.normal(0, .5, 7), np.cos(a + t) * (r + dritto * (t * r / l) ** 2 * 6)], 1); tubo(liscia(q, passi=5), (w * .7, w, w * .85, w * .45), mat, T, passo=.5, seme=f'ra{c.integers(9999)}', rilievo=lambda F, t: F.__setattr__('h', F.h + F.rumore(1.2, ott=2, sy=6) * w * .22))
    for i in range(210):
        a = c.uniform(-math.pi, math.pi); z = math.cos(a)
        if (z > .02) != davanti: continue
        s = c.uniform(0, 1); r = 36 + 13 * math.sin(math.pi * (.15 + .7 * s)) + c.normal(0, 1.4); y = 14 - 24 * s + c.normal(0, 1.2); rametto(a, r, y, c.uniform(22, 44), c.uniform(.8, 1.7), LE[c.integers(3)], c.normal(0, .5), c.uniform(-.4, 1.))
    for i in range(150):
        a = c.uniform(-math.pi, math.pi)
        if (math.cos(a) > .02) != davanti: continue
        rametto(a, c.uniform(33, 40), c.uniform(-11, 0), c.uniform(10, 26), c.uniform(.35, .7), PA[c.integers(3)], c.normal(0, 1.2), c.uniform(-1, 1.6))
    if not davanti:                                                                    # il fondo: paglia distesa e un'ombra calda
        F = Foglio(-38, -38, 38, 38, .5, 'fondo'); d = np.hypot(F.X, F.Y); F.sagoma((d < 37).astype(np.float32)); F.h = d ** 2 / 90 + F.rumore(4, ott=3) * 1.4 - 6; F.strato(1, tinta('#7a5a2c', .9, var=.6)); F.strato(gr(.1, .4, F.rumore(6, ott=3)) * .7, MU); F.fine(lambda x, y, h: (x, h - 6, y), trasf=T)
        for i in range(110): a, r = c.uniform(-3.14, 3.14), 34 * c.uniform(0, 1) ** .5; b = c.uniform(-3.14, 3.14); l = c.uniform(8, 18); p = np.array([math.sin(a) * r, 4 - r * r / 90, math.cos(a) * r]); q = np.array([math.sin(b), -.05, math.cos(b)]) * l / 2; tubo(liscia([p - q, p + [0, -1.5, 0], p + q], passi=5), (.3, .55, .25), PA[c.integers(3)], T, passo=.5, seme=f'pa{i}')
    else:                                                                              # due piume lisce e tre foglie, dove cade l'occhio
        from mestieri import foglia
        for x, y, z, a, col in ((-34, 6, 36, -62, ('#f4f0e6', '#c9c2b4', '#6a6458')), (30, 10, 38, 48, ('#ffd9a0', '#c98a4a', '#5a3214')), (-6, 17, 48, 96, ('#c8e08a', '#6c9444', '#22380f'))): foglia(21, 5.4, [matrice((-14, 0, -a)), matrice(sposta=(x, -y, z)), T], col, int(z), nerv=9, curva=.010)
    _ogg.append((None, None, None, np.array([[-60., -47, 0], [60., 53, 0]])))
if __name__ == '__main__' and '--nido' in sys.argv:
    RAD = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../apps/client/public/icone/famigli')); us = sys.argv[sys.argv.index('--uscita') + 1] if '--uscita' in sys.argv else RAD; os.makedirs(us, exist_ok=True)
    for n, d in (('nido_dietro', False), ('nido_davanti', True)): pulisci(); nido(d); luci(1.); ritocca(rendi(1.2, 1, 420, 24 if '--prova' in sys.argv else 72, margine=.0), 1.2, 1, casella=300, contrasto=.4).save(f'{us}/{n}.webp', quality=82, method=6, alpha_quality=90); print(n, os.path.getsize(f'{us}/{n}.webp'), flush=True)
