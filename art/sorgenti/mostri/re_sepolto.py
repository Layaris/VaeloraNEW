"""Re Sepolto, boss della Cripta (re_scheletro.glb). Ricrea tutto da zero: python3 art/sorgenti/mostri/re_sepolto.py
"Un re morto che non ha capito di essere morto": ossatura da gigante, corona fatta di piccole stele funebri, mezza maschera di bronzo con l'occhio chiuso, tre lapidi sulla spalla, il sudario che lo copriva ancora addosso,
una spada larga come una lapide con una porta aperta nella lama: dentro c'e' la stessa luce fredda che gli resta nel costato. Il segno del sole che tocca la luna viene dalla frase che ripete (missioni-storia).
Le ossa si scolpiscono con gli attrezzi di scheletro.py nella posa comune; poi ogni osso viene ingrossato e allungato (`PROPORZIONI`) e pelle, armatura e stoffe lo seguono.
Opzioni: --prova (solo il livello vicino, non compresso), --livelli=0,1,2, --solo-anim (riusa la cartella DEPOSITO e rifa' solo le mosse). Assi: +Z davanti, +Y alto, +X sinistra."""
import sys, os, time, subprocess, tempfile, shutil; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import scheletro as S
import quadrupedi as Q
from forma import *
SP, TE, RIP, IX = S.SP, S.TE, S.RIP, S.IX; NOME = 're_scheletro'; mix = S.mix
def nuovo_osso(n, p, x): S.OSSA.append((n, p, V(*x))); IX[n] = len(S.OSSA) - 1; RIP[n] = V(*x); S.PADRE[n] = p
def sposta(n, x): i = IX[n]; S.OSSA[i] = (n, S.PADRE[n], V(*x)); RIP[n] = V(*x)
# il sudario ha tre catene (schiena e due lati) lunghe fino a terra; la stola davanti arriva alle caviglie
VELI = [(1.375, -.175), (1.02, -.215), (.68, -.250), (.34, -.300)]; FINE_VELO = (.02, -.44)
for i, (y, z) in enumerate(VELI):
    sposta(f'mantello{i + 1}', (0, y, z))
    for l, s in (('s', 1), ('d', -1)): nuovo_osso(f'velo{i + 1}_{l}', f'velo{i}_{l}' if i else 'torace', (s * (.205 + .030 * i), y, z + .075 + .012 * i))
for i, y in enumerate((1.000, .790, .580, .370)): sposta(f'stoffaA{i + 1}', (0, y, .150 + .006 * i))

# ---------------------------------------------------------------- forme esatte (distanze) per i pezzi di metallo
def arco(u, v, hw, h):   # profilo di una stele: rettangolo con la testa tonda
    return np.where(v < h - hw, np.maximum(np.abs(u) - hw, -v), np.hypot(u, v - (h - hw)) - hw)
def lastra(d, w, sp, bordo=.0045, rilievo=.0016):   # contorno d, distanza dal piano w: cornice rialzata e campo piu' basso
    return np.maximum(d, np.abs(w) - sp - rilievo * gradino(-bordo - .0012, -bordo, d))
def ellisse(p, c, r): q = p - c; k0 = np.sqrt(((q / r) ** 2).sum(-1)); k1 = np.sqrt(((q / np.asarray(r) ** 2) ** 2).sum(-1)); return k0 * (k0 - 1) / (k1 + 1e-9)
def liscio(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k / 4
def fascia(p, c, rx, rz, hh, sp, asse=None):   # anello ellittico piatto con due orli tondi
    q = (p - c) @ asse if asse is not None else p - c; k = np.hypot(q[..., 0] / rx, q[..., 2] / rz); g = np.hypot(q[..., 0] / rx ** 2, q[..., 2] / rz ** 2) + 1e-9; d = (k - 1) * k / g; a = np.maximum(np.abs(d) - sp, np.abs(q[..., 1]) - hh)
    return np.minimum(a, np.hypot(d, np.abs(q[..., 1]) - hh) - sp * 1.45), q
def segno(u, v, r):   # il sole che tocca la luna: disco e falce uno sull'altra
    return np.minimum(np.hypot(u, v - r * .95) - r * .62, np.maximum(np.hypot(u, v + r * .45) - r, -(np.hypot(u, v - r * .15) - r * .92)))
def pezzo(nome, osso, lo, hi, fn, passo, tri, tipo='regale', denso=1.2, taglio='sei'):
    z = S.Pezzo(nome, osso, Forma(), passo, tri, tipo, denso=denso, rotto=Forma(), taglio=taglio); z.campo = (V(*lo), V(*hi), fn); return z

def corona():
    """Cerchio basso e nove stele di bronzo in piedi: la centrale porta il segno del sole e della luna, una e' spezzata."""
    c = TE + V(0, .036, -.004); R = Rx(np.radians(-7)); rx, rz = .0985, .1215; ST = [(0, .031, .152), (39, .0245, .108), (-39, .0245, .108), (78, .023, .084), (-78, .023, .084), (118, .022, .072), (-118, .022, .072), (158, .021, .064), (-158, .021, .064)]
    def f(P):
        D, q = fascia(P, c, rx, rz, .0125, .0036, R)
        for k in range(18): a = np.radians(k * 20 + 10); D = np.minimum(D, np.linalg.norm(q - V(np.sin(a) * (rx + .0035), 0, np.cos(a) * (rz + .0035)), axis=-1) - .0042)
        for a, hw, h in ST:
            r = np.radians(a); b = V(np.sin(r) * (rx + .003), .006, np.cos(r) * (rz + .003)); n = unita(V(np.sin(r) / rx, 0, np.cos(r) / rz)); t = np.cross(V(0, 1, 0), n); le = np.radians(9 + 5 * (abs(a) > 60)); su = V(0, np.cos(le), 0) + n * np.sin(le); w = np.cross(t, su); e = q - b; u, v, z = e @ t, e @ su, e @ w; d = arco(u, v, hw, h)
            s = lastra(d, z, .0028)
            if a == 0: s = liscio(s, np.maximum(segno(u, v - .098, .0165), np.abs(z) - .0062), .0015)
            else: s = np.minimum(s, np.maximum(np.abs(arco(u, v - .020, hw * .42, h * .52)) - .0012, np.abs(z) - .0044))   # una porticina incisa in ogni stele
            if a == -39: s = np.maximum(s, v - .060 - .55 * u + .006 * np.sign(np.sin(u * 420)))
            if a == 118: s = np.maximum(s, v - .048 + .40 * u + .004 * np.sin(u * 600))
            D = np.minimum(D, s)
        return D
    return pezzo('corona', 'testa', c + V(-.150, -.035, -.170), c + V(.150, .172, .190), f, .0017, (3600, 1000, 280), denso=1.45)

def maschera():
    """Mezza maschera funebre sul lato destro del volto: serena, a occhio chiuso; si e' rotta lungo il naso e sotto lo zigomo. La luce esce dalla fessura della palpebra."""
    F = Forma(); H = lambda x, y, z: tuple(TE + V(x, y, z)); o = 'testa'
    F.uovo(o, H(0, -.014, .006), (.0785, .100, .0985), .004); F.fuso(o, H(0, .014, .0955), H(0, -.031, .1050), (.0062, .007), (.0095, .008), .010); F.uovo(o, H(0, -.036, .0985), (.0150, .0070, .0085), .008)
    F.tubo([(o, H(-.008, .012, .0985), (.0045, .0050)), (o, H(-.030, .024, .0930), (.0045, .0050)), (o, H(-.054, .016, .0760), (.0040, .0050)), (o, H(-.068, .000, .0520), (.0030, .0040))], .008); F.uovo(o, H(-.0325, -.004, .0845), (.0200, .0125, .0125), .006); F.uovo(o, H(-.045, -.034, .0730), (.0230, .0180, .0180), .018)
    def f(P):
        d = np.full(P.shape[:-1], 9.)
        for tipo, _, dati, k, op in F.pezzi: d = unisci(d, F._dist(P, tipo, dati), k, op)
        x, y, z = [P[..., i] - TE[i] for i in range(3)]; D = np.maximum(d, -(d + .0034)); rotta = x - .0045 - .0050 * np.sin(y * 150) - .0035 * np.sign(np.sin(y * 330 + 1)) - .012 * gradino(.0, .05, y); sotto = -.052 - .010 * np.sin(x * 130) + .30 * (x + .03) - y
        fess = np.maximum(np.abs(y + .0085 + 6.5 * (x + .0325) ** 2 - .0025) - .0015, np.abs(x + .0325) - .0165); D = np.maximum(np.maximum(D, rotta), np.maximum(sotto, -(z - .012))); D = np.maximum(D, y - .050); return np.maximum(D, -np.where(z > .05, fess, 9.))
    return pezzo('maschera', o, TE + V(-.095, -.080, -.005), TE + V(.030, .058, .140), f, .0014, (1000, 330, 90), 'oro', 1.9, (0, .1, 1))

def spalle():
    R = []; C = V(.150, 1.372, -.022)
    def guscio(p, r, y0, y1, x0, sp=.0034): d = ellisse(p, C, r); y, x = p[..., 1] - C[1], p[..., 0]; D = np.maximum(np.maximum(np.abs(d) - sp, x0 - x), np.maximum(y0 - y, y - y1)); return np.minimum(D, np.maximum(np.maximum(np.hypot(d - .002, y - y0 - .004) - .0055, x0 - x), y - y1))
    def sopra(s):
        def f(P):
            p = P * V(s, 1, 1); D = np.minimum(guscio(p, V(.128, .140, .140), .062, .30, .070), guscio(p, V(.143, .134, .154), .018, .074, .086)); a = np.arctan2(p[..., 2] - C[2], p[..., 0] - C[0])
            for k in (-60, -30, 0, 30, 60): r = np.radians(k); e = V(np.cos(r) * .143, 0, np.sin(r) * .154); y = .046; q = np.sqrt(1 - (y / .134) ** 2); D = np.minimum(D, np.linalg.norm(p - C - V(e[0] * q, y, e[2] * q), axis=-1) - .0072)
            for x, h, hw, g in ((.104, .100, .0235, 4), (.158, .142, .0265, 13), (.212, .104, .0235, 24)) if s > 0 else ((.120, .050, .0235, 8), (.176, .062, .0245, 18)):   # le lapidi piantate sulla spalla: a sinistra intere, a destra ne restano i mozziconi
                y = 1.372 + .140 * np.sqrt(max(1 - ((x - C[0]) / .128) ** 2, .05)) - .016; g_ = np.radians(g); t = V(np.cos(g_), -np.sin(g_), 0); su = V(np.sin(g_), np.cos(g_), -.14); su = unita(su); n = np.cross(t, su); e = p - V(x, y, -.030); u, v, z = e @ t, e @ su, e @ n; l = lastra(arco(u, v, hw, h), z, .0056, .0050, .0020); l = np.maximum(l, -np.maximum(np.abs(arco(u, v - .026, hw * .42, h * .50)) - .0011, .0062 - np.abs(z)))
                if s < 0: l = np.maximum(l, v - h * .72 - .5 * u * np.sign(x - .15) - .004 * np.sin(u * 500))
                D = np.minimum(D, l)
            return D
        return f
    def sotto(s):
        def f(P): p = P * V(s, 1, 1); D = guscio(p, V(.152, .130, .162), -.040, .026, .118); return D if s > 0 else np.maximum(D, -(np.linalg.norm((p - V(.275, 1.340, .080)) / V(1, 1, 1), axis=-1) - .050))
        return f
    for s, l in ((1, 's'), (-1, 'd')):
        a, b = sorted((s * .068, s * .305)); hi = 1.700 if s > 0 else 1.600
        R += [pezzo('spallone_' + l, 'clavicola_' + l, (a, 1.375, -.190), (b, hi, .145), sopra(s), .0024, (1500, 420, 130) if s > 0 else (1050, 300, 100)), pezzo('spallone2_' + l, 'spallaccio_' + l, (a, 1.320, -.195), (b, 1.410, .150), sotto(s), .0026, (260, 90, 34))]
    return R

def collare():
    c = V(0, 1.468, -.022); A = Rx(np.radians(17)); rx, rz = .118, .108
    def f(P):
        D, q = fascia(P, c, rx, rz, .0135, .0034, A)
        for a, hw, h in ((0, .0245, .105), (27, .0195, .074), (-27, .0195, .074), (54, .018, .060), (-54, .018, .060)):
            r = np.radians(a); b = V(np.sin(r) * (rx + .003), -.006, np.cos(r) * (rz + .003)); n = unita(V(np.sin(r) / rx, 0, np.cos(r) / rz)); t = np.cross(V(0, 1, 0), n); g = V(0, -.97, 0) + n * (.10 if a else .16); g = unita(g); e = q - b; u, v, z = e @ t, e @ g, e @ np.cross(t, g); s = lastra(arco(u, v, hw, h), z, .0026)
            if a == 0: s = np.minimum(s, np.maximum(segno(u, -(v - .070), .0140), np.abs(z) - .0056))
            D = np.minimum(D, s)
        return D
    return pezzo('collare', 'torace', (-.150, 1.330, -.165), (.150, 1.530, .150), f, .0020, (1100, 330, 110))
def cintura():
    c = V(0, 1.004, -.004)
    def f(P):
        D, q = fascia(P, c, .1530, .1270, .0240, .0036)
        for k in range(-5, 6):
            if k: a = np.radians(k * 30); n = unita(V(np.sin(a) / .153, 0, np.cos(a) / .127)); t = np.cross(V(0, 1, 0), n); e = q - V(np.sin(a) * .153, -.020, np.cos(a) * .127); D = np.minimum(D, lastra(arco(e @ t, e[..., 1], .0150, .040), e @ n, .0052, .0035, .0014))
        r = np.hypot(q[..., 0], q[..., 1]); z = q[..., 2] - .1330; D = np.minimum(D, np.maximum(r - .0560, np.abs(z) - .0040 - .0026 * gradino(.047, .049, r))); return np.minimum(D, np.maximum(segno(q[..., 0], q[..., 1] + .004, .0260), np.abs(z) - .0078))
    return pezzo('cintura', 'bacino', (-.180, .940, -.155), (.180, 1.066, .160), f, .0022, (1000, 320, 110))

PAL = S.PALMO.copy(); LAMA = dict(z0=.112, z1=1.070, w0=.0640, w1=.0760, p0=.155, p1=.345, pw=.0245)
def contorno_lama(y, z):
    w = np.interp(z, (.10, .16, .80, 1.0), (.052, LAMA['w0'], LAMA['w1'], LAMA['w1'])); cap = .046; zz = z - (LAMA['z1'] - cap); d = np.maximum(np.abs(y) - w, LAMA['z0'] - z); return np.where(zz > 0, (np.hypot(y / LAMA['w1'], zz / cap) - 1) * cap, d)
porta = lambda y, z, g=0.: arco(y, z - LAMA['p0'], LAMA['pw'] + g, LAMA['p1'] - LAMA['p0'] + g)
def lama():
    """Spada-stele: lama larga e piatta con la testa tonda come una lapide, una porta ad arco aperta sopra la guardia, iscrizioni nel solco."""
    def f(P):
        x, y, z = [P[..., i] - PAL[i] for i in range(3)]; d = contorno_lama(y, z); th = .0022 + .0078 * gradino(-.002, -.026, d); solco = np.maximum(np.abs(y) - .0230, np.maximum(.395 - z, z - .930)); solco = np.where(z > .905, np.hypot(y, z - .907) - .0230, solco); th = th - .0030 * gradino(.0005, -.0020, solco); po = porta(y, z); th = th + .0034 * gradino(.0095, .0080, po)
        D = np.maximum(np.maximum(d, np.abs(x) - th), -po)
        for yy, zz, r in ((-.079, .50, .015), (-.082, .715, .017), (-.078, .79, .008), (.083, .61, .017), (.079, .87, .010), (-.077, .285, .009)): D = np.maximum(D, r - np.hypot(y - yy, (z - zz) * .9))   # tacche
        D = np.maximum(D, (y * .75 + z * .66) - .738 + .004 * np.sin(z * 260))   # un angolo della testa e' saltato via
        g = np.abs(y); gu = np.maximum(np.maximum(np.abs(z - .096 - .10 * np.maximum(g - .05, 0)) - .0125 + .03 * np.maximum(g - .02, 0) * .5, g - .122), np.abs(x) - .0135 + .035 * np.maximum(g - .03, 0)); D = liscio(D, gu, .004); e = lastra(np.maximum(np.abs(z - .102) - .021, np.abs(g - .124) - .013), x, .0085, .004, .002); D = np.minimum(D, e)
        im = np.hypot(x / .86, y) - .0150 - .0011 * np.sin((z * 330 + np.arctan2(y, x) * 1)); D = np.minimum(D, np.maximum(im, np.maximum(-.205 - z, z - .088))); r = np.hypot(y, z + .232); D = np.minimum(D, np.maximum(r - .0340, np.abs(x) - .0085 - .0030 * gradino(.026, .028, r))); return np.minimum(D, np.maximum(segno(y, -(z + .232) - .003, .0165), np.abs(x) - .0125))
    z = pezzo('lama', 'mano_s', PAL + V(-.026, -.142, -.270), PAL + V(.026, .142, 1.075), f, .0023, (1900, 620, 200), 'lama', 1.25, (1, 0, 0)); return z

# ---------------------------------------------------------------- colori
COLORA = S.colora
def colora(tipo, p, n, cav, sporge, ao):
    if tipo in ('osso', 'cranio'):   # ossa piu' vecchie: grigie, macchiate, con i sali della cripta
        c, r, m, h = COLORA(tipo, p, n, cav, sporge, ao); g = c.mean(1, keepdims=True); c = (c * .55 + g * .45) * V(.80, .83, .86); ma = gradino(.50, .66, S.RUM.nuvole(p * 7 + 9, 4)); c = mix(c, V(.150, .135, .125), ma * .50); sa = gradino(.62, .74, S.RUM2.nuvole(p * 19 + 3, 3)) * gradino(0, .7, n[:, 1]); return mix(c, V(.72, .76, .78), sa * .45), np.clip(r + .05, 0, 1), m, h
    if tipo not in ('regale', 'oro', 'lama'): return COLORA(tipo, p, n, cav, sporge, ao)
    N1, N2, ox = S.RUM.nuvole(p * 13, 3), S.RUM2.nuvole(p * 70, 3), S.RUM.nuvole(p * 23 + 8, 4); u = np.ones(len(p)); gr = np.zeros(len(p))
    if tipo == 'lama':
        x, y, z = (p - PAL).T; d = contorno_lama(y, z); inl = z > .125; c = np.tile(V(.175, .182, .200), (len(p), 1)) * (.65 + .8 * N2[:, None]); c = mix(c, V(.21, .165, .125), gradino(.50, .70, ox) * .55); filo = gradino(-.016, -.004, d + .006 * (N2 - .5)) * inl; c = mix(c, V(.50, .52, .55), filo * .75 * gradino(.72, .50, ox)); met, ruv = u * .85 - .35 * gradino(.5, .7, ox), .42 + .30 * gradino(.45, .70, ox) - .10 * filo
        k = np.floor((z - .405) / .0205); rnd = lambda q: (np.sin(k * 127.1 + q * 311.7) * 43758.5453) % 1; zz = ((z - .405) / .0205 - k - .5) * .0205; ins = (k >= 0) & (z < .895) & (np.abs(y) < .021)   # iscrizioni: aste e tratti nostri, una riga dopo l'altra
        for q in range(3): y0 = -.013 + .013 * q + .003 * (rnd(q) - .5); a = (rnd(q + 5) - .5) * 1.7; al = .0045 + .0025 * rnd(q + 9); yy = (y - y0) * np.cos(a) - zz * np.sin(a); ll = (y - y0) * np.sin(a) + zz * np.cos(a); gr = np.maximum(gr, gradino(.0011, .0005, np.abs(yy)) * (np.abs(ll) < al) * (rnd(q + 3) > .18)); gr = np.maximum(gr, gradino(.0011, .0005, np.abs(np.hypot(y - y0, zz) - .0040)) * (rnd(q + 3) <= .18))
        gr = gr * ins; c = mix(c, V(.30, .46, .52), gr * .8); im = (z < .088) & (z > -.206) & (np.hypot(x / .86, y) < .0175); c = np.where(im[:, None], V(.085, .080, .095) * (.6 + .9 * N2[:, None]), c); met = np.where(im, 0, met); ruv = np.where(im, .9, ruv); bro = ((z >= .078) & (z < .126)) | (z <= -.196) | ((np.abs(porta(y, z)) < .010) & (z > .14)); cb, rb, mb, hb = colora('regale', p, n, cav, sporge, ao); c = np.where(bro[:, None], cb, c); ruv, met = np.where(bro, rb, ruv), np.where(bro, mb, met)
        return mix(c, V(.030, .032, .036), np.clip(cav * 1.0, 0, 1) * .6), np.clip(ruv, .22, 1), np.clip(met, 0, 1), N2 * .5 - gr * 2.2 + .3 * filo
    oro = gradino(.62, .40, ox + .25 * (N2 - .5) + .30 * cav) * (1. if tipo == 'oro' else .50 + .50 * sporge); c = np.tile(V(.170, .125, .080), (len(p), 1)) * (.65 + .75 * N2[:, None]); c = mix(c, V(.640, .470, .215) * (1 if tipo == 'regale' else 1.12), oro * (.62 if tipo == 'regale' else .92)); ve = np.clip(gradino(.54, .72, ox) * .75 + cav * .55 * gradino(.40, .60, N1), 0, 1); c = mix(c, V(.150, .290, .275), ve * .72)
    if tipo == 'oro':   # sotto l'occhio chiuso scendono tre righe scure, come pianto di fumo
        q = p - TE; ri = np.zeros(len(p))
        for x0 in (-.022, -.032, -.043): ri = np.maximum(ri, gradino(.0016, .0009, np.abs(q[:, 0] - x0 - .10 * (x0 + .032) * (-.012 - q[:, 1]) / .03)) * gradino(-.014, -.018, q[:, 1]) * (q[:, 2] > .04))
        c = mix(c, V(.030, .036, .050), ri * .9); gr = ri
    c = mix(c, V(.032, .030, .032), np.clip(cav * 1.15, 0, 1) * .72); return c, np.clip(.40 + .32 * ve + .10 * N2 - .06 * oro, .25, 1), np.clip(.88 - .75 * ve, 0, 1), N2 * .55 - ve * .35 - gr
S.colora = colora
UIA, UIM = (.510, .515, .740, .693), (.510, .005, .997, .505); S.COLSTO = .500
def dipingi(L):
    """Lino funebre: grigio freddo, macchiato d'umido verso terra, bordo blu notte con le porticine ricamate; la stola davanti porta il segno grande."""
    c = np.zeros((L, L, 3)); al = np.zeros((L, L)); nr = np.zeros((L, L, 3)); nr[..., 2] = 1; dove = np.zeros((L, L), bool)
    for i, (u0, v0, u1, v1) in enumerate((UIM, UIA)):
        a, b, x0, x1 = max(int(v0 * L) - 1, 0), int(v1 * L) + 1, int(u0 * L) - 1, int(u1 * L) + 1; X, Y = np.meshgrid(np.linspace(0, 1, x1 - x0), np.linspace(0, 1, b - a)); W_, H_ = ((1.25, 1.75), (.18, .84))[i]; p = np.stack([X * W_, Y * H_, 0 * X + i * 5.1], -1).reshape(-1, 3); r = lambda f, o=3, R=S.RUM: R.nuvole(p * np.asarray(f), o).reshape(X.shape); m = lambda a_, b_, t: a_ + (np.asarray(b_) - a_) * t[..., None]
        N1, N2, N3 = r(4.), r(55., 3, S.RUM2), r(11., 4, S.RUM2); tr = r((420, 30, 1), 2) * .5 + r((30, 420, 1), 2) * .5; q = np.ones(X.shape + (3,)) * (V(.430, .440, .435) if i == 0 else V(.105, .130, .195)) * (.60 + .75 * N1[..., None]) * (.55 + .9 * tr[..., None])
        q = m(q, V(.30, .265, .205) if i == 0 else V(.17, .15, .13), gradino(.50, .74, N3) * .55); q = m(q, V(.080, .078, .076), gradino(.35, 1.0, Y + .30 * (N3 - .5)) * (.40 if i == 0 else .35)); st = r((26, 2.6, 1), 3); q = m(q, V(.11, .115, .115), gradino(.56, .72, st) * gradino(.15, .7, Y) * .55)   # colature d'umido
        ex, ey = np.minimum(X, 1 - X) * W_, Y * H_; u_ = gradino(.62, .48, N2 * .5 + N1 * .5)
        if i == 0:
            fa = gradino(.082, .078, ex); q = m(q, V(.085, .105, .165) * (.7 + .8 * N2[..., None]), fa * .92); k = ((ey / .062) % 1 - .5) * .062; por = np.abs(arco(k, .060 - ex, .0125, .036)); ric = np.maximum(gradino(.0036, .0018, por) * (ex > .015), gradino(.0032, .0016, np.minimum(np.abs(ex - .012), np.abs(ex - .070)))) * u_; q = m(q, V(.50, .385, .185), ric * .85)
        else:
            ric = np.maximum(gradino(.0040, .0022, np.abs(ex - .012)), gradino(.0020, -.0010, segno((X - .5) * W_, -(ey - .540), .044))) ; po = np.abs(arco((X - .5) * W_, .470 - ey, .036, .330)); ric = np.maximum(ric, gradino(.0050, .0030, po)) * u_; q = m(q, V(.55, .43, .22), ric * .85)
        fili = r((60, 4, 1), 3) * .5 + r((26, 3, 1), 3, S.RUM2) * .5; lar = r((7., 0, 0), 3); fondo = (.985 - .13 * lar - .06 * gradino(.25, .75, fili)) if i == 0 else (.985 - .16 * lar - .10 * gradino(.25, .75, fili)); A = (Y < fondo) & (ex > .006 * r((3, 60, 1), 2)); buchi = r((9, 6, 1), 4, S.RUM2) + .10 * (fili - .5); A &= ~((buchi > .770 - .10 * Y) & (Y > .42) & (ex > .02)); A &= ~((np.abs(r((13, 1.2, 1), 2) - .5) < .006 + .012 * gradino(.72, 1, Y)) & (Y > .70 + .15 * N1) & (i == 0))   # strappi verso terra
        h = tr * 1.4 + N2 * .5 + ric * .8; gx, gy = np.gradient(h, axis=1) * .8, np.gradient(h, axis=0) * .8; q = q * (.60 + .40 * np.clip((fondo - Y) / .05, 0, 1))[..., None]; sf = A.astype(float)
        for _ in range(2 if L > 900 else 1): sf = np.pad(sf, 1, mode='edge'); sf = (sf[:-2] + 2 * sf[1:-1] + sf[2:]) / 4; sf = (sf[:, :-2] + 2 * sf[:, 1:-1] + sf[:, 2:]) / 4
        c[a:b, x0:x1] = q; al[a:b, x0:x1] = np.clip(sf * 1.12, 0, 1); nr[a:b, x0:x1] = unita(np.stack([-gx, -gy, np.ones_like(gx)], -1)); dove[a:b, x0:x1] = True
    return dove, np.clip(c, 0, 1), al, nr

# ---------------------------------------------------------------- stoffe
VELO = np.array([(0, 1.754, .004, .005, -.002, 4), (.05, 1.742, .055, .068, -.002, 6), (.105, 1.712, .0865, .1065, -.003, 26), (.15, 1.672, .0935, .1150, -.004, 58), (.20, 1.610, .0915, .1080, -.010, 66), (.26, 1.545, .0900, .0980, -.020, 72), (.31, 1.492, .1220, .1000, -.036, 78), (.355, 1.468, .1880, .1200, -.044, 82), (.40, 1.428, .2380, .1450, -.046, 88), (.47, 1.320, .2560, .1620, -.046, 98), (.60, 1.060, .2750, .1900, -.050, 104), (.74, .720, .3000, .2250, -.058, 106), (.88, .360, .3300, .2750, -.080, 106), (1., .010, .3700, .3750, -.120, 106)])
def sudario(liv):
    M = S.Maglia(); nx, ny = ((33, 23), (15, 12), (9, 8))[liv]; I = lambda t, k: np.interp(t, VELO[:, 0], VELO[:, k])
    def f(s, t):
        ap = I(t, 5); a = np.radians(ap + (360 - 2 * ap) * s); k = np.interp(t, [0, .10, .28, .42, .7, 1], [0, .0015, .006, .012, .024, .036]); pi = k * (.62 * np.sin(a * 7 + t * 2.2) + .45 * np.sin(a * 13 + 1.7 - t * 3)); lembo = .014 * np.exp(-(min(s, 1 - s) / .05) ** 2) * gradino(.12, .3, t); rx, rz = I(t, 2) + pi + lembo, I(t, 3) + pi + lembo
        return V(rx * np.sin(a), I(t, 1) + .012 * np.sin(a * 3 + 1) * gradino(.45, .9, t), I(t, 4) + rz * np.cos(a))
    def W(s, t):
        p = f(s, t); te = 1 - gradino(.22, .33, t); co = (1 - te) * (1 - gradino(.30, .38, t)); giu = gradino(1.44, 1.31, p[1]); la = gradino(.05, .20, abs(p[0])); l = '_s' if p[0] > 0 else '_d'; w = {'testa': te, 'collo': co, 'torace': max(1 - te - co - giu, 0)}; q = S.tre_ossa(tuple(f'mantello{i}' for i in range(1, 5)), p[1]); to = sum(w.values())
        for i in range(1, 5): v = q[f'mantello{i}'] * max(1 - to, 0); w[f'mantello{i}'] = v * (1 - la); w[f'velo{i}{l}'] = v * la
        return w
    S.telo(M, f, nx, ny, UIM, W, 1., (.0042, 0, 0)[liv]); return M.fine()
def bende(liv):   # le fasce della sepoltura restano solo su un braccio e su una gamba: il costato e' aperto, la luce si vede
    M = S.Maglia(); n = (26, 14)[liv]
    for osso, I, sp, h, gi in (('omero_d', 'omero', -1, (.05, .27), 3.2), ('avambraccio_s', 'avambraccio', 1, (.02, .23), 3.6), ('tibia_d', 'tibia', -1, (.10, .36), 3.4)):
        t = np.linspace(0, 1, n + 1); I = S.INV[I]; K = V(sp, 1, 1); S.nastro(M, np.array([I.punto(x * gi * 2 * np.pi, h[0] + (h[1] - h[0]) * x, .0032 + .0015 * np.sin(x * 19)) for x in t]) * K, np.array([I.fuori(x * gi * 2 * np.pi) for x in t]) * K, .040, osso, S.CEL['lino'], liv, .0020, .95)
    for osso, p, L in (('avambraccio_s', S.tra('avambraccio', 'mano', .30, .022, 0, -.012), .24), ('omero_d', S.tra('omero', 'avambraccio', .30) * SP + V(-.016, 0, -.010), .18)): p = np.array(p); S.nastro(M, S.liscia([p, p + V(0, -L * .3, -.014), p + V(.004, -L * .7, -.020), p + V(-.002, -L, -.012)], (7, 4)[liv]), V(1 if osso[-1] == 's' else -1, 0, 0), .036, osso, S.CEL['lino'], liv, .0018, .9)
    return M.fine()
def stola(liv):
    M = S.Maglia(); nx, ny = ((8, 14), (4, 7), (3, 5))[liv]
    def f(s, t): x = s * 2 - 1; L = .068 + .022 * t; pi = .6 * np.sin(x * 5.5 + .8) + .3 * np.sin(x * 10 + 2 + t); return V(x * L + .010 * np.sin(t * 3), 1.000 - .860 * t, .1445 + .020 * t - 3.6 * (x * L) ** 2 + (.003 + .016 * t) * pi)
    S.telo(M, f, nx, ny, UIA, lambda s, t: S.tre_ossa(tuple(f'stoffaA{i}' for i in range(1, 5)), f(s, t)[1]), 1., (.0040, 0, 0)[liv]); return M.fine()

# ---------------------------------------------------------------- la luce fredda: orbite, costato, porta della lama
def luce(l, ossa, spada):
    occhi = S.bagliore(l, ossa); c = V(0, 1.300, .010); A, B = ossa['P'][ossa['F']], ossa['N'][ossa['F']]; w = ossa['W'][ossa['F'][:, 0]]; m = A.mean(1); e = c - m; d = np.linalg.norm(e * V(1, .72, 1), axis=1); g = unita(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0])); k = (w[:, IX['torace']] + w[:, IX['lombi']] > .5) & (d < .155) & ((g * unita(e)).sum(1) > .10); A, B = A[k].reshape(-1, 3), unita(B[k].reshape(-1, 3)); e = c - A; d = np.linalg.norm(e * V(1, .72, 1), axis=1); al = .85 * np.exp(-(d / .120) ** 2) * gradino(-.25, .55, (B * unita(e)).sum(1)); W = np.zeros((len(A), len(S.OSSA))); W[:, IX['torace']] = 1
    co = dict(P=A + B * .0006, N=B, uv=np.zeros((len(A), 2)), W=ossa['W'][ossa['F'][k]].reshape(-1, len(S.OSSA)), F=np.arange(len(A)).reshape(-1, 3), A=al); n = (12, 8, 5)[l]; pw, h = LAMA['pw'], LAMA['p1'] - LAMA['p0']; an = np.linspace(0, np.pi, n); U = np.concatenate([[[-pw, 0], [pw, 0]], np.stack([np.cos(an) * pw, h - pw + np.sin(an) * pw], 1)]); U = np.concatenate([[[0, h * .42]], U]); P, N, F = [], [], []
    for s in (1, -1): o = len(P); P += [PAL + V(s * .0008, y, LAMA['p0'] + z) for y, z in U]; N += [V(s, 0, 0)] * len(U); q = [(0, i, i % (len(U) - 1) + 1) for i in range(1, len(U))]; F += [(o + a, o + b, o + c_) if s > 0 else (o + a, o + c_, o + b) for a, b, c_ in q]
    F = np.array(F); P = np.array(P); N = np.array(N); q = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); r = (q * N[F[:, 0]]).sum(1) < 0; F[r] = F[r][:, ::-1]; W = np.zeros((len(P), len(S.OSSA))); W[:, IX['mano_d']] = 1; po = dict(P=P, N=N, uv=np.zeros((len(P), 2)), W=W, F=F, A=np.where(np.arange(len(P)) % len(U) == 0, .85, .42)); A_ = spada['P']; return occhi, co, po
def unisci_luci(L): o = np.cumsum([0] + [len(g['P']) for g in L]); return {**{k: np.concatenate([g[k] for g in L]) for k in ('P', 'N', 'uv', 'W', 'A')}, 'F': np.concatenate([g['F'] + a for g, a in zip(L, o)])}

# ---------------------------------------------------------------- proporzioni da re: per ogni osso (di traverso, per il lungo) oppure i tre assi
PROPORZIONI = dict(bacino=(1.20, 1.0, 1.16), lombi=(1.14, 1.04, 1.14), torace=(1.27, 1.08, 1.22), clavicola=(1.27, 1.08, 1.22), collo=(1.22, .92, 1.22), testa=(1.12,) * 3, mandibola=(1.12,) * 3, spallaccio=(1.25, 1.10, 1.22), omero=1.13, avambraccio=1.17, mano=(1.34,) * 3, dita=(1.34,) * 3, falangi=(1.34,) * 3, femore=1.00, tibia=1.00, piede=(1.24,) * 3, punta=(1.24,) * 3); GROSSO = 1.32; TESTA_ = {'omero': 'avambraccio', 'avambraccio': 'mano', 'femore': 'tibia', 'tibia': 'piede'}
def proporzioni():
    """Per ogni osso la sua matrice e la sua nuova giuntura: le giunture restano attaccate."""
    A, J = {}, {}
    for n, p, x in S.OSSA:
        b = n.split('_')[0]; l = n[len(b):]
        if b.startswith(('mantello', 'velo', 'lembo')): A[n] = np.diag((1.27, 1.02, 1.22))
        elif b.startswith(('stoffa', 'falda')): A[n] = np.diag((1.20, 1.0, 1.16))
        elif np.isscalar(PROPORZIONI[b]): d = unita(RIP[TESTA_[b] + l] - x); A[n] = GROSSO * np.eye(3) + (PROPORZIONI[b] - GROSSO) * np.outer(d, d)
        else: A[n] = np.diag(PROPORZIONI[b])
        J[n] = x.copy() if p is None else J[p] + A[p] @ (x - RIP[p])
    return A, J
def ingrossa(A, J, geo):
    nomi = [o[0] for o in S.OSSA]; AA = np.stack([A[n] for n in nomi]); JJ = np.stack([J[n] for n in nomi]); XX = np.stack([RIP[n] for n in nomi]); IT = np.stack([np.linalg.inv(a).T for a in AA])
    for g in geo:
        W = g['W'] / g['W'].sum(1, keepdims=True); P = np.zeros_like(g['P']); N = np.zeros_like(g['N'])
        for i in np.nonzero(W.any(0))[0]: P += W[:, i:i + 1] * (JJ[i] + (g['P'] - XX[i]) @ AA[i].T); N += W[:, i:i + 1] * (g['N'] @ IT[i].T)
        g['P'], g['N'] = P, unita(N)
def adotta(J, PAL2, piede):
    """Da qui in poi `posa` e le stoffe lavorano sul corpo del re."""
    for i, (n, p, _) in enumerate(S.OSSA): S.OSSA[i] = (n, p, J[n].copy())
    for n in J: RIP[n] = J[n].copy(); S.CENTRO[n] = J[n].copy()
    S.PALMO = PAL2; S.ACC.update(acc_spada=PAL2); S.PERNO[:] = piede; S.SEGUE[0] = .42; S.LUCE = [.012, .17, .62]; k = 1.30
    gambe = lambda r1, r2, la: [(o + l, RIP[o + l], RIP[f + l], r_, la) for l in ('_s', '_d') for o, f, r_ in (('femore', 'tibia', r1), ('tibia', 'piede', r2))]; to = lambda x, r: [('torace', V(x, RIP['torace'][1], -.045), V(x, RIP['collo'][1], -.040), r, .22), ('bacino', V(x, RIP['bacino'][1] - .10, -.02), V(x, RIP['bacino'][1] + .10, -.02), .165, .24)]
    S.CATENE.clear(); S.CATENE['stoffaA'] = (tuple(f'stoffaA{i}' for i in range(1, 5)), (0, .150, .190), 1, gambe(.085, .080, .20)); S.MANTI = {'mantello', 'velo_s', 'velo_d'}; S.CATENE['mantello'] = (tuple(f'mantello{i}' for i in range(1, 5)), (0, .030, RIP['mantello4'][2] - .165), -1, to(0, .165) + gambe(.090, .080, .16))
    for l, s in (('s', 1), ('d', -1)): q = f'velo_{l}'; S.CATENE[q] = (tuple(f'velo{i}_{l}' for i in range(1, 5)), (RIP[f'velo4_{l}'][0] + s * .04, .030, RIP[f'velo4_{l}'][2] - .130), -1, to(s * .12, .130) + gambe(.095, .085, .16)[(0 if s > 0 else 2):(2 if s > 0 else 4)])

TEX = [(1024, 2048), (512, 1024), (256, 512)]
def crea():
    import pickle
    t0 = time.time(); prova = '--prova' in sys.argv; liv = next(([int(x) for x in a[10:].split(',')] for a in sys.argv if a.startswith('--livelli=')), [0] if prova else [0, 1, 2]); byte = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8); dep = os.environ.get('DEPOSITO', tempfile.gettempdir() + '/re_deposito'); os.makedirs(dep, exist_ok=True); solo = '--solo-anim' in sys.argv; cot = None
    if solo: J, PAL2, piede, PU, PI, cot = pickle.load(open(dep + '/re0.pkl', 'rb')); liv = [0]
    else:
        ossi = [S.cranio(), S.mandibola(), S.vertebre('collo', 'collo', np.linspace(1.482, 1.581, 5), (.0170, .0165, .0100, .0092), (.026, .018), (250, 110, 40)), S.vertebre('dorsali', 'torace', np.linspace(1.165, 1.455, 11), (.0215, .0165, .0110, .0095), (.036, .034), (450, 200, 80)), S.vertebre('lombari', 'lombi', np.linspace(1.015, 1.132, 4), (.0260, .0225, .0130, .0115), (.034, .034), (230, 100, 40)), S.gabbia(), S.bacino()] + S.braccio() + S.gamba(); ferri = [corona(), maschera(), *spalle(), collare(), cintura()]; armi = [lama()]
        for z in ossi: z.tri = tuple(round(n * k) for n, k in zip(z.tri, (.92, 1.2, .8) if z.nome == 'gabbia' else (.80, .74, .55)))
        for z in ferri: z.tri = tuple(round(n * k) for n, k in zip(z.tri, (.90, .95, 1.)))
        for z in ossi + ferri + armi: z.scolpisci()
        S.involucri(ossi); S.raccogli(ossi, []); A, J = proporzioni(); print(f'volumi: {sum(len(z.T0) for z in ossi + ferri + armi)} triangoli fitti, {time.time()-t0:.0f} s', flush=True)
    grezzi = tempfile.mkdtemp(); pronte = {}
    for l in ([] if solo else liv):
        L, L2 = TEX[l]
        for z in ossi + ferri + armi:
            z.P, z.T = Q.semplifica(*((getattr(z, 'rado', None) if l == 2 else None) or (z.P0, z.T0)), z.tri[l], []); z.P = S.aderisci(z.P, z.cam); z.T = S.senza_bolle(z.P, z.T)
            if l: z.T = z.T[np.linalg.norm(np.cross(z.P[z.T[:, 1]] - z.P[z.T[:, 0]], z.P[z.T[:, 2]] - z.P[z.T[:, 0]]), axis=1) > 6e-7]
            z.N = Q.normali(z.P, z.T)
        uv = S.svolgi_pezzi(ossi, 1., (.0018, .003, .004)[l]); col, nor, orm, m = S.cuoci_pezzi(ossi, uv, L, ossi, l); col, nor, orm = [Q.allarga(a, m, 8) for a in (col, nor, orm)]; B = ferri + armi; ub = S.svolgi_pezzi(B, .499, (.0016, .003, .005)[l]); ca, na, oa, ma = S.cuoci_pezzi(B, ub, L2, [], l); ca, na, oa = [Q.allarga(a, ma, 8) for a in (ca, na, oa)]; al = np.zeros((L2, L2))
        dv, c, al, n = dipingi(L2); ca[dv], na[dv], oa[dv] = c[dv], n[dv] * .5 + .5, V(1, .93, 0); v0, c, n, o = S.dipingi_lamelle(L2); c = (c * .55 + c.mean(-1, keepdims=True) * .45) * V(.78, .86, 1.02); ca[v0:], na[v0:], oa[v0:] = c, n * .5 + .5, o; al[v0:] = 1; al[:v0, :int(.503 * L2)] = 1
        G_ = [S.geometria(z, u) for z, u in zip(ossi, uv)] + [S.geometria(z, u, True) for z, u in zip(ossi, uv) if z.doppio]; ossa = S.unisci_geo(G_); fe = [S.geometria(z, u) for z, u in zip(ferri, ub)]; g = S.geometria(armi[0], ub[-1], True); occhi, costato, porta_ = luce(l, ossa, g); pa = PAL * SP; gira = lambda g: g.update(P=pa + (g['P'] - pa) @ S.PRESA.T, N=g['N'] @ S.PRESA.T); porta_.update(P=porta_['P'] * SP, N=porta_['N'] * SP, F=porta_['F'][:, ::-1]); gira(g); gira(porta_)
        veste = [S.falde(l), S.guardie(l)] + ([bende(l)] if l < 2 else []); parti = [ossa, unisci_luci([occhi, costato])]; vestiti = dict(acc_regalia=[(S.unisci_geo(fe + veste), 3)], acc_sudario=[(sudario(l), 1), (stola(l), 1)], acc_lama=[(g, 3)], acc_luce=[(porta_, 2)]); vestiti['acc_sudario'] = [(S.unisci_geo([x for x, _ in vestiti['acc_sudario']]), 1)]
        ingrossa(A, J, parti + [x for v in vestiti.values() for x, _ in v]); nt = {'ossa': sum(len(x['F']) for x in parti), **{k: sum(len(x['F']) for x, _ in v) for k, v in vestiti.items()}}
        tx = [('corpo_colore', byte(col)), ('corpo_normal', byte(nor)), ('corpo_orm', byte(orm)), ('corpo_colore_armatura', np.dstack([byte(ca), byte(al)])), ('armatura_normal', byte(na)), ('armatura_orm', byte(oa))]; pronte[l] = (parti, vestiti, [], tx, dict(livello=str(l), triangoliPezzi=nt, triangoli=sum(nt.values()), base=list(vestiti), accessori=list(vestiti))); print(f'  livello {l}: {sum(nt.values())} triangoli {nt}, {time.time()-t0:.0f} s', flush=True)
        if os.environ.get('GUARDA'): from PIL import Image; [Image.fromarray(im).save(f'{os.environ["GUARDA"]}/re_{n_}_l{l}.png') for n_, im in tx]
    if not solo:   # le misure del corpo nuovo, con i piedi riportati a terra
        PU = {}
        for n, p in S.PUNTI.items(): PU[n] = J[n] + (p - RIP[n]) @ A[n].T
        giu = min(PU[f'{b}_{l}'][:, 1].min() for b in ('piede', 'punta') for l in 'sd'); PU = {n: p - V(0, giu, 0) for n, p in PU.items()}; J = {n: x - V(0, giu, 0) for n, x in J.items()}; PAL2 = J['mano_s'] + 1.34 * (PAL - RIP['mano_s']); z0 = RIP['piede_s'][2]; piede = [J['piede_s'][2] + 1.24 * (.109 - z0), J['piede_s'][2] + 1.24 * (-.062 - z0)]; PI = {l: (PU['piede_' + l], PU['punta_' + l]) for l in 'sd'}
        for parti, vestiti, *_ in pronte.values():
            for x in parti + [x for v in vestiti.values() for x, _ in v]: x['P'] = x['P'] - V(0, giu, 0)
        if 0 in pronte: pickle.dump((J, PAL2, piede, PU, PI, pronte[0]), open(dep + '/re0.pkl', 'wb'))
    else: pronte = {0: cot}
    adotta(J, PAL2, piede); S.PUNTI.clear(); S.PUNTI.update(PU); S.PIEDI.update(PI); print('altezza: spalla', RIP['omero_s'].round(3), 'testa', RIP['testa'].round(3), 'mano', RIP['mano_s'].round(3), flush=True)
    import mosse_re; anim, giusti = mosse_re.cuoci(S)
    for l in liv:
        parti, vestiti, acc, tx, extra = pronte[l]; extra.update(mosse_re.EXTRA); suf = '' if l == 0 else f'_l{l}'; gz = f'{grezzi}/{NOME}{suf}.glb'; S.scrivi(gz, parti, vestiti, acc, tx, anim if l == 0 else None, extra, NOME); fine = f'{os.environ.get("USCITA", Q.USCITA)}/{NOME}{suf}.glb'
        if prova: shutil.copy(gz, fine)
        else: subprocess.run(['node', Q.RADICE + '/art/sorgenti/mostri/comprimi.mjs', gz, fine, '--leggero'], check=True, cwd=Q.RADICE, stdout=subprocess.DEVNULL)
        print(f"  livello {l}: Re Sepolto {extra['triangoli']} triangoli, {os.path.getsize(fine)/1e6:.2f} MB; {time.time()-t0:.0f} s", flush=True)
    if not giusti: sys.exit('piedi fuori dai limiti: vedi sopra')
if __name__ == '__main__': crea()
