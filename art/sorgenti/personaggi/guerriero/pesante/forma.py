"""I pezzi nuovi dell'armatura pesante, posati sul corpo del Guerriero: corazza a piastre, bavero alto, spallacci a testa di drago con cresta e corna,
fianchi a tre strati, tabarro lungo, bracciali ad ala, ginocchiere a rombo. Convenzioni di vestiti.py: z in alto, fronte verso -Y, sinistra = +X.
Tutti i nomi cominciano con pes_: la pittura del Guerriero non li conosce, li dipinge pittura_p.py."""
import math
import numpy as np
import comune
from geo import *
import disegni, braccia, vestiti, busto, gambe, rilievi_p
from vestiti import telo, arco, pesi_catena, mescola, bordo_giu, anello

# pezzi del Guerriero che questa armatura sostituisce: tutto il resto (corpo, testa, capelli, stivali, corda, cinture) resta il suo
VIA = ('calzone', 'gilet', 'giogo', 'broccato', 'spallaccio', 'bavero', 'fascia_petto', 'giromanica', 'raggi', 'borchia_l', 'borchia_r', 'borchia_c', 'croce', 'lombare', 'cintura_alta', 'fibbia', 'punta', 'scudo', 'scudetto', 'ala', 'aletta', 'placca', 'falda', 'tabarro', 'dietro', 'straccio', 'striscia', 'emblema', 'schiniero', 'perno_l', 'perno_r', 'pernoi_l', 'pernoi_r', 'cavigliera')
def resta(n): return not any(n == k or n.startswith(k + '_') for k in VIA)

def su_griglia(v, nu): return np.repeat(v[:, None], nu, 1)
class Braccio:
    """Coordinate attorno al braccio sinistro: T lungo l'osso (0 spalla, 1 gomito), q angolo (0 davanti, pi/2 fuori e in alto, pi dietro)."""
    def __init__(s, t):
        Tf, A, D, av, fu = braccia.asse(None_c); s.T = Tf
        B = A.copy()
        for _ in range(520): B[1:-1] = (B[:-2] + 2 * B[1:-1] + B[2:]) / 4
        D = norm(np.gradient(B, axis=0)); av = norm(V(0, -1, 0) - D * (D @ V(0, -1, 0))[:, None]); fu = np.cross(D, av); s.fu = np.where((fu @ V(1, 0, .6))[:, None] < 0, -fu, fu); s.av, s.D = av, D
        s.A = A + V(0, 0, .030) * liscio(.42, .0, Tf)[:, None]; s.Q = np.linspace(-.6, math.pi + .6, 34); s.Tr = np.linspace(-.34, 1.2, 40); R = np.zeros((40, 34))
        for j, T in enumerate(s.Tr):
            a, v, f, _ = s.telaio(T)
            for i, q in enumerate(s.Q): r = raggio(t, a, v * math.cos(q) + f * math.sin(q), maxd=.13, ultimo=True); R[j, i] = r if r else np.nan
        for j in range(40):      # i buchi prendono il vicino
            k = np.isnan(R[j]); R[j] = np.where(k, np.interp(s.Q, s.Q[~k], R[j][~k]) if (~k).any() else .09, R[j])
        for _ in range(4): R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4; R[:, 1:-1] = (R[:, :-2] + 2 * R[:, 1:-1] + R[:, 2:]) / 4
        s.R = R
    def telaio(s, T): I = lambda M: np.array([np.interp(T, s.T, M[:, k]) for k in range(3)]); return I(s.A), norm(I(s.av)), norm(I(s.fu)), norm(I(s.D))
    def raggio(s, T, q):
        j = np.interp(T, s.Tr, np.arange(40)); i = np.interp(q, s.Q, np.arange(34)); a, b = min(int(j), 38), min(int(i), 32); u, v = j - a, i - b; R = s.R; return (R[a, b] * (1 - v) + R[a, b + 1] * v) * (1 - u) + (R[a + 1, b] * (1 - v) + R[a + 1, b + 1] * v) * u
    def punto(s, T, q, fuori): a, v, f, _ = s.telaio(T); return a + (v * math.cos(q) + f * math.sin(q)) * (s.raggio(T, q) + fuori)
None_c = None
SPALLA = {'clavicle_l': .76, 'upperarm_l': .24}      # uguale per tutto lo spallaccio: si muove intero, come una lamiera

def spallacci(c, pz):
    global None_c
    None_c = c; t = bvh_pezzi(*[p for p in pz if p.nome in ('braccio_l', 'pes_corazza')]); b = c.arto = Braccio(t); L = []
    # ---- guscio (quattordicesimo giro, rifatto accanto alla tavola): una lamiera larga e tonda APPOGGIATA sulla spalla, dal bordo del dorso a mezzo bicipite, davanti e dietro. Sotto non resta pelle
    QA = 1.42; Ta, Tb, AP, nu, nv = -.36, .40, 1.72, 33, 19
    U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); cc = np.array([b.telaio(Ta + (Tb - Ta) * w)[0] for w in W[:, 0]]); GU = np.zeros((nv, nu, 3))
    for j in range(nv):
        for i in range(nu): u, w = U[j, i], W[j, 0]; T = Ta + (Tb - Ta) * w - .16 * float(liscio(.15, .7, u)) * (1 - w); GU[j, i] = b.punto(T, QA + u * AP, .020 + .020 * math.exp(-((T - .06) / .22) ** 2) + .026 * float(liscio(.16, .42, T)) ** 1.4 + .010 * float(liscio(.25, .7, u)))
    for _ in range(7):
        P = GU.copy(); GU[1:-1] = (GU[:-2] + 2 * GU[1:-1] + GU[2:]) / 4; GU[:, 1:-1] = (GU[:, :-2] + 2 * GU[:, 1:-1] + GU[:, 2:]) / 4; o = norm(P - cc[:, None]); GU += o * np.maximum(0, ((P - GU) * o).sum(-1, keepdims=True)) * .55      # liscia i muscoli, senza rientrare
    NG = norm(np.cross(np.gradient(GU, axis=1), np.gradient(GU, axis=0))); NG *= np.sign((NG * norm(GU - cc[:, None])).sum(-1, keepdims=True))
    def sul(T, q, h=0.):
        """un punto sopra il guscio e la sua direzione in fuori"""
        y = np.clip((T - Ta) / (Tb - Ta), 0, 1) * 18; x = np.clip((q - QA) / AP * .5 + .5, 0, 1) * 32; j, i = min(int(y), 17), min(int(x), 31); r, s = y - j, x - i; I = lambda M: (M[j, i] * (1 - s) + M[j, i + 1] * s) * (1 - r) + (M[j + 1, i] * (1 - s) + M[j + 1, i + 1] * s) * r; n = norm(I(NG)); return I(GU) + n * h, n
    p = griglia('pes_cupola_l', GU, 'piastra_spalla', dens=1.5, angolo=45); p.att['uw'] = np.stack([U.ravel(), W.ravel()], 1); orienta(p, (GU - cc[:, None]).reshape(-1, 3)); au = np.abs(U.ravel())
    # dietro (u > 0) la piastra è più lunga: scende verso la schiena e abbraccia la spalla; vista di spalle, corta com'era, restava un listello (diciottesimo giro)
    di = liscio(.0, .35, U.ravel()); giu_ = interp(au, [0, .10, .30, .55, .80, 1], [.86, .80, .74, .79, .77, .70]) * (1 - di) + interp(au, [0, .10, .30, .55, .80, 1], [.86, .84, .84, .86, .82, .82]) * di; tondo = liscio(.62, 1.0, au) ** 1.5 * di; giu_ = giu_ - .34 * tondo; su_ = interp(au, [0, .5, .8, 1], [-.02, .0, .07, .26]) * (1 - di) + interp(au, [0, .5, .8, 1], [-.02, -.02, .0, .06]) * di + .34 * tondo; e_ = np.minimum(giu_ - W.ravel(), W.ravel() - su_); p.v = p.v - norm((GU - cc[:, None]).reshape(-1, 3)) * (.013 * di * np.clip(1 - e_ / .22, 0, 1) ** 2)[:, None]      # tagliata dritta pareva una scatola (diciannovesimo giro)
    ritaglia(p, np.minimum(giu_ - W.ravel(), W.ravel() - su_)); L.append(mescola(doppio(p, .006), SPALLA))
    def lama(nome, T0, T1, ap, nu, nv, fuori, sotto, pesi, dens=1.5, sp=.008, ang=45):
        """sotto(u): dove finisce (0..1) lungo il braccio."""
        U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); G = np.array([[b.punto(T0 + (T1 - T0) * W[j, 0], QA + U[j, i] * ap, fuori(U[j, i], W[j, 0])) for i in range(nu)] for j in range(nv)])
        p = griglia(nome, G, 'piastra_spalla', dens=dens, angolo=ang); p.att['uw'] = np.stack([U.ravel(), W.ravel()], 1); cc = np.array([b.telaio(T0 + (T1 - T0) * w)[0] for w in W[:, 0]]); orienta(p, (G - cc[:, None]).reshape(-1, 3)); ritaglia(p, sotto(U.ravel()) - W.ravel()); return mescola(doppio(p, sp), pesi)
    # ---- una lama larga sotto il guscio: una punta sola, grande, in fuori, e l'orlo che corre quasi dritto davanti e dietro. La seconda copriva il bicipite (quindicesimo giro): sotto si vede il braccio, come sulla tavola
    punta = lambda u: interp(np.abs(u), [0, .10, .26, .60, .86, 1], [1.02, .90, .76, .84, .90, .86])
    f1 = lambda k, s: (lambda u, w: k + s * w ** 1.4 + .040 * w ** 2 * math.exp(-(u / .16) ** 2))
    # due lame sotto il guscio, ognuna infilata sotto quella prima e scostata di un dito: l'ombra fra l'una e l'altra si legge anche da dietro (diciassettesimo giro)
    L.append(lama('pes_lamaa_l', .10, .43, 1.80, 29, 7, f1(.020, .030), punta, {'clavicle_l': .52, 'upperarm_l': .48}))
    L.append(lama('pes_lamab_l', .29, .60, 1.66, 27, 7, f1(.015, .028), punta, {'clavicle_l': .26, 'upperarm_l': .74}))
    # ---- la belva: piccola, in rilievo vero, sul lato di fuori un poco in avanti. Attorno resta il blu del guscio
    D = rilievi_p.testa(); nu, nv = 43, 43; U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(-1, 1, nv)); H, M = disegni.sfoca(disegni.campiona(D['h'], nv, nu), .7), disegni.campiona(D['m'], nv, nu); G = np.zeros((nv, nu, 3)); T0, q0 = .085, QA - .30; a0, av, fu, dd = b.telaio(T0); o0, ne = sul(T0, q0); la = -av * math.sin(q0) + fu * math.cos(q0); alt, larg = .080, .070; R0 = float(np.linalg.norm(o0 - a0))
    dome = lambda u, v, h: sul(T0 + v * alt / .283, q0 + u * larg / R0, h)[0]
    for j in range(nv):
        for i in range(nu):
            u, v = U[j, i], W[j, i]; muso = .046 * math.exp(-(u / .27) ** 2 - ((v - .22) / .26) ** 2) + .018 * math.exp(-(u / .42) ** 2 - ((v - .74) / .15) ** 2) + .010 * math.exp(-(u / .5) ** 2 - (v / .5) ** 2); G[j, i] = dome(u, v, .003) + ne * (.004 * (1 - H[j, i]) + .030 * H[j, i] + muso * float(M[j, i]) - .006 * (1 - M[j, i])) + dd * (.020 * math.exp(-(u / .30) ** 2 - ((v - .24) / .24) ** 2) * H[j, i])
    p = griglia('pes_drago_l', G, 'pes_drago', uv=np.stack([(U + 1) * larg, (W + 1) * alt], -1), dens=2.2, angolo=70); p.att['tav'] = np.stack([U.ravel() * .5 + .5, W.ravel() * .5 + .5], 1); orienta(p, np.tile(ne, (len(p.v), 1))); ritaglia(p, M.ravel() - .5); bordo_giu(p, -ne * .012); L.append(mescola(p, SPALLA))
    # ---- la cresta: nasce sopra la belva, passa in cima al guscio e gira fin dietro: una costola d'oro liscia che si assottiglia. A lingue, da dietro, era una scaletta che sbiancava in corsa
    nu, nv = 45, 7; U, W = np.meshgrid(np.linspace(0, 1, nu), np.linspace(-1, 1, nv)); G = np.zeros((nv, nu, 3)); NC = np.zeros_like(G); q1, q2 = QA - .42, QA + 1.40
    mezza = lambda u: .40 * liscio(1.04, .45, u) * (.45 + .55 * liscio(0, .16, u)) + .02
    for j in range(nv):
        for i in range(nu): u, w = U[j, i], W[j, i]; T = .015 + .055 * u + w * .150; o, n = sul(T, q1 + (q2 - q1) * u + .05 * w * w, .006 + .020 * (1 - abs(w)) ** 1.1 * (1 - .35 * u) + .006 * math.exp(-(w / .16) ** 2)); G[j, i], NC[j, i] = o, n
    p = griglia('pes_cresta_l', G, 'pes_cresta', dens=1.8, angolo=60); p.att['uw'] = np.stack([U.ravel(), W.ravel() / mezza(U.ravel())], 1); orienta(p, NC.reshape(-1, 3)); ritaglia(p, mezza(U.ravel()) - np.abs(W.ravel())); nn = NC.reshape(-1, 3); bordo_giu(p, -norm(nn.mean(0)) * .008); L.append(mescola(p, SPALLA))
    # ---- punte: tre lame triangolari larghe e piatte in cima al guscio, davanti, in mezzo e dietro; due cornetti corti della belva
    def corno(nome, P, r, lato, piatto=.34): P = curva(P, 11); s = np.linspace(0, 1, 11); return mescola(tubo(nome, P, r * (1 - s) ** .92 * (1 + .25 * np.exp(-(s / .22) ** 2)) + .0007, 'pes_corno', ns=6, schiaccia=piatto, su=lato, dens=1.2, angolo=38), SPALLA)
    U_ = V(0, 0, 1)
    # le corna escono dal filo della cresta, corte e larghe alla radice come lame (lunghe e sottili parevano spine, diciottesimo giro), vanno in fuori e poi si piegano in su e indietro: coni dritti parevano appoggiati (diciassettesimo giro)
    for k, (u, L_, r_) in enumerate(((.14, .056, .0330), (.44, .072, .0400), (.76, .050, .0320))):
        o, n = sul(.015 + .055 * u, q1 + (q2 - q1) * u, .012); o2 = sul(.015 + .055 * u, q1 + (q2 - q1) * u + .12, .012)[0]; via = norm(o2 - o); fo = norm(n * V(1, 1, .35))
        P = curva([o - n * .022, o + n * L_ * .10, o + fo * L_ * .30 + U_ * L_ * .26, o + fo * L_ * .40 + U_ * L_ * .62 + via * L_ * .10, o + fo * L_ * .30 + U_ * L_ * 1.0 + via * L_ * .30], 10); s = np.linspace(0, 1, 10)
        L.append(mescola(tubo(f'pes_spina{k}_l', P, r_ * ((1 - s) ** .92 + .30 * np.exp(-(s / .14) ** 2)) + .0006, 'pes_corno', ns=7, schiaccia=.40, su=via, dens=1.3, angolo=55), SPALLA))
    for k, (u, s) in enumerate(((-.50, -1), (.50, 1))): o = dome(u, -.62, .014); L.append(corno(f'pes_corno{k}_l', [o - ne * .010, o + ne * .016 + U_ * .010 + la * s * .006, o + ne * .024 + U_ * .017 + la * s * .012, o + ne * .024 + U_ * .028 + la * s * .012], .0150, la, .6))
    # ---- borchie sulla cupola e sulla cresta, fascia di cuoio a mezzo braccio
    TT = np.array([.80] * 25); QQ = np.linspace(-math.pi, math.pi, 25)[:-1]; ta = bvh_pezzi(*[p for p in pz if p.nome == 'braccio_l']); aa, vv, ff, dd_ = b.telaio(.74); P = np.array([aa + (vv * math.cos(q) + ff * math.sin(q)) * ((raggio(ta, aa, vv * math.cos(q) + ff * math.sin(q), maxd=.13) or .06)) for q in QQ])
    # sei anelli posati sulla pelle uno per uno, con i pesi della pelle che coprono: prima era un cerchio solo, dritto, e da un lato restava staccato (tredicesimo giro)
    br = next(p for p in pz if p.nome == 'braccio_l'); Ts = np.array([.572, .578, .630, .690, .745, .751]); G = np.zeros((6, 33, 3))
    for j, T in enumerate(Ts):
        aa, vv, ff, _d = b.telaio(T); g = np.array([raggio(ta, aa, vv * math.cos(q) + ff * math.sin(q), maxd=.13) or .055 for q in np.linspace(-math.pi, math.pi, 33)[:-1]])
        for _ in range(2): g = (np.roll(g, 1) + 2 * g + np.roll(g, -1)) / 4
        g = np.r_[g, g[:1]] + (-.002 if j in (0, 5) else .0078 if j in (1, 4) else .0092); G[j] = [aa + (vv * math.cos(q) + ff * math.sin(q)) * r_ for q, r_ in zip(np.linspace(-math.pi, math.pi, 33), g)]
    # i due capi si accavallano di due dita, come una cinghia vera: chiusi giusti, in qualità bassa la semplificazione apriva una fessura di pelle (sedicesimo giro)
    ce = G.mean(1, keepdims=True); G = np.concatenate([G, (ce + (G - ce) * 1.018)[:, 1:3]], 1)
    p = griglia('pes_fascia_l', G, 'pes_cuoio', dens=1.1, angolo=50); orienta(p, (G - ce).reshape(-1, 3)); k = np.array([np.argmin(((br.v - x) ** 2).sum(1)) for x in p.v]); p.pesi = {n: w[k] for n, w in br.pesi.items()}; L.append(p)
    pz += L; pz += [p.specchia(p.nome[:-2] + '_r') for p in L]

# ------------------------------------------------------------------ busto
def corazza(c, pz):
    """La stessa pelle del gilet, un dito più fuori: sopra ci si posano le piastre."""
    g = [p for p in pz if p.nome == 'gilet'][0]; N = normali_unite(g.v, g.f); v = g.v + N * (.004 + .004 * liscio(1.25, 1.35, g.v[:, 2]))[:, None]
    p = Pezzo('pes_corazza', v, g.f, g.uv, 'pes_corazza', {k: w.copy() for k, w in g.pesi.items()}, 1.0); pz.append(p); c.t_gilet0 = c.t_gilet; N0 = normali_vertici(c.vs, c.f); z = c.vs[:, 2]; c.t_gilet = bvh(c.vs + N0 * (.004 + .004 * liscio(1.25, 1.35, z))[:, None], c.f)
def piastre_busto(c, pz):
    def W(p): p.pesi = c.pesi(p.v); return p
    t = c.t_gilet; oy = -.02
    def patch(nome, a0, a1, z0, z1, nu, nv, fuori, campo, mat='piastra_petto', dens=1.35, sp=.0090, ang=50):
        U, Q = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); G = np.zeros((nv, nu, 3))
        for j in range(nv):
            for i in range(nu):
                a = a0 + (a1 - a0) * (U[j, i] * .5 + .5); z = z0 + (z1 - z0) * Q[j, i]; d = V(math.sin(a), -math.cos(a), 0); G[j, i] = V(0, oy, z) + d * ((raggio(t, (0, oy, z), d) or .13))
        for _ in range(3): G[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4; G[:, 1:-1] = (G[:, :-2] + 2 * G[:, 1:-1] + G[:, 2:]) / 4
        n = np.cross(np.gradient(G, axis=1), np.gradient(G, axis=0)); n = norm(n); ce = G - V(0, oy, 0) * [0, 1, 0]; n = np.where(((n * (G - np.array([0, oy, 0]) * [1, 1, 0])) [..., :2].sum(-1) < 0)[..., None], -n, n); f = np.vectorize(fuori)(U, Q); G = G + n * f[..., None]
        p = griglia(nome, G, mat, dens=dens, angolo=ang); p.att['uw'] = np.stack([U.ravel(), Q.ravel()], 1); orienta(p, n.reshape(-1, 3)); ritaglia(p, campo(U.ravel(), Q.ravel())); return W(doppio(p, sp))
    def coppia(p): pz.append(p); pz.append(p.specchia(p.nome[:-2] + '_r'))
    # pettorali: piastra bombata, taglio di dentro lungo la fascia d'oro, di fuori lungo il giromanica
    coppia(patch('pes_petto_l', .10, 1.36, 1.505, 1.335, 21, 13, lambda u, w: .0105 + .011 * max(0, 1 - ((u + .05) / .9) ** 2) * math.sin(math.pi * min(1, max(0, w * .86 + .10))), lambda u, w: np.minimum.reduce([interp(w, [0, .25, .6, 1], [.62, .86, 1.0, .62]) - u, u - interp(w, [0, .3, .62, .85, 1], [.0, -.36, -.74, -.92, -.70]), 1.02 - w - .10 * np.abs(u + .1) ** 2, w + .02])))
    coppia(patch('pes_clavicola_l', .30, 1.30, 1.545, 1.440, 17, 8, lambda u, w: .0195 + .007 * w, lambda u, w: np.minimum.reduce([interp(np.abs(u - .1), [0, .3, .7, 1.1], [1.0, .94, .72, .50]) - w, w + .02, interp(w, [0, .4, 1], [.80, .96, .9]) - u, u - interp(w, [0, .4, 1], [-.35, -.80, -.95])]), sp=.007))
    # tre lame sulla pancia, una sotto l'altra, che girano fino al fianco
    for k, (z0, z1, a, f0) in enumerate(((1.352, 1.284, 1.50, .0070), (1.300, 1.216, 1.54, .0095))): pz.append(patch('pes_ventre%s' % 'ab'[k], -a, a, z0, z1, 41, 5, lambda u, w, f0=f0: f0 + .005 * w + .003 * math.exp(-(u / .08) ** 2), lambda u, w: np.minimum(interp(np.abs(u), [0, .10, .5, 1], [1.02, .82, .80, .84]) - w, w - interp(np.abs(u), [0, .1, 1], [.10, .0, .0]) + .02), dens=1.2))
    # schiena: scapole e due lame, l'emblema del drago sta al centro
    coppia(patch('pes_scapola_l', math.pi - .16, math.pi - 1.30, 1.555, 1.350, 19, 13, lambda u, w: .0105 + .0030 * liscio(.25, .65, u) + .007 * max(0, 1 - u * u) * math.sin(math.pi * w), lambda u, w: np.minimum.reduce([interp(w, [0, .2, .45, .7, 1], [.70, .84, .74, .62, .40]) - u, u - interp(w, [0, .4, .8, 1], [-1.0, -.98, -.80, -.40]), 1.02 - w - .12 * np.abs(u) ** 2, w + .02])))
    # sotto le scapole due lamiere alte per parte: tagliate in diagonale, una sull'altra, scendono fin dentro la cintura
    coppia(patch('pes_dorsob_l', math.pi - .86, math.pi - 1.62, 1.395, 1.196, 13, 11, lambda u, w: -.0005 + .006 * w, lambda u, w: np.minimum.reduce([u + 1.02, 1.02 - u, w - .10 - .10 * u, 1.02 - w]), 'piastra_dorso', 1.2))
    coppia(patch('pes_dorsoa_l', math.pi + .03, math.pi - 1.06, 1.400, 1.196, 17, 12, lambda u, w: .0005 + .010 * liscio(.0, .5, w) + .003 * max(0, 1 - u * u) * w, lambda u, w: np.minimum.reduce([u + 1.02, interp(w, [0, .45, 1], [1.0, .84, .42]) - u, 1.02 - w, w + .02]), 'piastra_dorso', 1.3))
    c.t_pet = bvh_pezzi(*[p for p in pz if p.nome.startswith(('pes_corazza', 'pes_petto', 'pes_ventre', 'pes_dorso', 'pes_scapola'))]); guscio(c)
def guscio(c):
    """La superficie più esterna del busto con tutte le piastre: chi ci si posa sopra (cinghie, emblema) non finisce mai sotto una lama."""
    th = np.linspace(0, 2 * np.pi, 97)[:-1]; zz = np.linspace(1.20, 1.60, 41); R = np.array([[raggio(c.t_pet, (0, -.02, z), (math.sin(a), -math.cos(a), 0), ultimo=True, maxd=.4) or .13 for a in th] for z in zz]); R = np.minimum(R, .24); M = np.maximum.reduce([R, np.roll(R, 1, 1), np.roll(R, -1, 1), np.vstack([R[:1], R[:-1]]), np.vstack([R[1:], R[-1:]])])
    for _ in range(2): M = (np.roll(M, 1, 1) + 2 * M + np.roll(M, -1, 1)) / 4; M[1:-1] = (M[:-2] + 2 * M[1:-1] + M[2:]) / 4
    G = np.stack([np.sin(th)[None] * M, -np.cos(th)[None] * M - .02, np.repeat(zz[:, None], 96, 1)], -1); G = np.concatenate([G, G[:, :1]], 1); p = griglia('g', G, 'x'); orienta(p, np.repeat(np.stack([np.sin(np.r_[th, 0]), -np.cos(np.r_[th, 0]), 0 * np.r_[th, 0]], 1)[None], 41, 0).reshape(-1, 3)); c.t_gus = bvh_pezzi(p); c.r_gus = lambda a, z: np.interp(a % (2 * np.pi), np.r_[th, 2 * np.pi], np.r_[[np.interp(z, zz, M[:, i]) for i in range(96)], np.interp(z, zz, M[:, 0])])

def bavero(c, pz):
    """Fascia d'oro larga lungo lo scollo, incrociata sullo sterno, che sul collo diventa un bavero alto e aperto."""
    def W(p): p.pesi = c.pesi(p.v); return p
    t = c.t_gilet; A = [(-.036, -.15, 1.318), (-.022, -.15, 1.336), (-.008, -.15, 1.354), (.014, -.15, 1.382), (.034, -.15, 1.410), (.054, -.145, 1.447), (.071, -.13, 1.486), (.082, -.09, 1.534), (.081, -.040, 1.576), (.078, .010, 1.597), (.068, .048, 1.606), (.041, .071, 1.614), (0, .078, 1.617)]
    A = vicino(t, curva(A, 46))[0]
    for _ in range(3): A[1:-1] = (A[:-2] + 2 * A[1:-1] + A[2:]) / 4
    NA = vicino(t, A)[1]; In = norm(np.cross(norm(np.gradient(A, axis=0)), NA)); In = -In if In[16] @ V(-1, 0, 0) < 0 else In; piedi = liscio(1.505, 1.585, A[:, 2])[:, None]; fuori = norm(np.stack([A[:, 0], A[:, 1], 0 * A[:, 0]], 1)); nu = 8; Q0 = np.zeros((len(A), nu, 3))
    for j in range(nu):
        s = j / (nu - 1); Cg, Ng = vicino(t, A - In * (.046 * (1 - s) - .010)); petto = Cg + Ng * (.013 + .003 * math.sin(math.pi * s)); alto = .052 + .030 * liscio(.05, -.06, A[:, 1:2]); s_ = A + V(0, 0, 1) * (alto * s - .010 * (1 - s)) + fuori * (.012 - .006 * s + .020 * s * s); s_ = s_ + V(0, -.010, 0) * (s * liscio(.05, -.09, A[:, 1]))[:, None]; Q0[:, j] = petto * (1 - piedi) + s_ * piedi
    n = len(A); s = np.linspace(0, 1, n)
    for lato, g in (('l', 1), ('r', -1)):
        Q = Q0.copy(); Q[:, :, 0] *= g
        if g > 0: Q[:, :, 1] -= .007 * liscio(1.42, 1.36, Q[:, :, 2])
        p = griglia('pes_bavero_' + lato, Q, 'pes_bavero', inverti=g > 0, angolo=70, dens=1.35); p.att['uw'] = np.stack([np.tile(np.linspace(0, 1, nu), n), np.repeat(s, nu)], 1); p = W(doppio(p, .005))
        if g < 0: p.gemello = [q for q in pz if q.nome == 'pes_bavero_l'][0]
        pz.append(p)
    # fermaglio a rombo dove si incrociano
    def tavola(nome, D, cc, w, h, n, prof, mat, gobba=0, dietro=.02):
        U, T = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n)); H, M = disegni.campiona(D['h'], n, n), disegni.campiona(D['m'], n, n); G = np.stack([cc[0] + U * w / 2, cc[1] - H * prof + (U * w / 2) ** 2 * gobba, cc[2] - T * h / 2], -1); p = griglia(nome, G, mat, uv=np.stack([(U + 1) * w / 2, (T + 1) * h / 2], -1), dens=2.2, angolo=60, inverti=True); p.att['tav'] = np.stack([U.ravel() * .5 + .5, T.ravel() * .5 + .5], 1); ritaglia(p, M.ravel() - .5); return bordo_giu(p, V(0, dietro, 0))
    y = -.02 - float(c.r_gus(0, 1.350)); pz.append(W(tavola('pes_fermaglio', rilievi_p.fermaglio(), (0, y - .016, 1.350), .074, .098, 25, .016, 'pes_oro', 2.0, .03)))
    # cinghie che partono dal fermaglio e vanno ai fianchi, con la punta d'oro; borchie tonde sulla spallina
    tp = c.t_pet; k = np.array([V(math.sin(a), -math.cos(a), 0) * float(c.r_gus(a, z)) + V(0, -.02, z) for a, z in zip(np.linspace(.12, 1.62, 26), 1.338 - .062 * np.linspace(0, 1, 26) ** .8)]); q = W(nastro('pes_cinghia_l', k, .025, c.t_gus, 'pes_cinghia', alto=.0060, dentro=.004, nu=4, dens=1.15)); pz += [q, q.specchia('pes_cinghia_r')]
    for lato, s in (('l', 1), ('r', -1)):
        cc = vicino(tp, V(s * .128, -.14, 1.520)[None]); nn = cc[1][0]; cc = cc[0][0]; ux = norm(np.cross(V(0, 0, 1), nn)); uz = np.cross(nn, ux); rr, aa = np.meshgrid(np.linspace(0, 1, 7), np.linspace(0, 2 * np.pi, 21), indexing='ij'); hh = .012 * np.sqrt(np.maximum(0, 1 - rr ** 2 * .8)) + .006 - .02 * (rr > .99)
        b = griglia('pes_borchia_' + lato, cc + (ux * np.cos(aa)[..., None] + uz * np.sin(aa)[..., None]) * rr[..., None] * .027 + nn * hh[..., None], 'pes_borchia', uv=np.stack([.03 + .03 * rr * np.cos(aa), .03 - .03 * rr * np.sin(aa)], -1), dens=1.8); orienta(b, np.tile(nn, (len(b.v), 1)))
        if s < 0: b.gemello = [p for p in pz if p.nome == 'pes_borchia_l'][0]
        pz.append(W(b))
    # dietro: due cinghie larghe di cuoio chiaro che si incrociano sotto il drago, dalla spalla al fianco opposto, e un giogo di cuoio sotto il bavero
    def dorso(x, z): r_ = float(c.r_gus(math.pi - math.asin(np.clip(x / .17, -.95, .95)), z)); r_ = float(c.r_gus(math.pi - math.asin(np.clip(x / max(r_, .1), -.97, .97)), z)); return V(x, math.sqrt(max(r_ * r_ - x * x, 1e-4)) - .02, z)
    k = np.array([dorso(x, z) for x, z in zip(np.linspace(.128, -.150, 30), np.linspace(1.545, 1.226, 30))]); q = W(nastro('pes_tracolla_l', k, .026, c.t_gus, 'pes_tracolla', alto=.0065, dentro=.005, nu=4, dens=1.15)); k2 = k + V(0, .004, 0); q2 = q.specchia('pes_tracolla_r'); q2.v = q2.v + V(0, .0035, 0); pz += [q, q2]
    fi = np.linspace(-1.55, 1.55, 30); k = np.stack([.122 * np.sin(fi), -.008 + .112 * np.cos(fi), 1.585 - .052 * np.cos(fi) ** 1.0], 1); k = vicino(c.t_gus, k)[0]
    for _ in range(4): k[1:-1] = (k[:-2] + 2 * k[1:-1] + k[2:]) / 4
    pz.append(W(nastro('pes_giogo', k, .021, c.t_gus, 'pes_giogo', alto=.0050, dentro=.006, nu=4, dens=1.0)))
    for nome, x, z in (('pes_fibbietta_l', .108, 1.268), ('pes_fermo_l', .112, 1.527)):
        o = dorso(x, z); du = norm(dorso(x + .010, z - .0115) - dorso(x - .010, z + .0115)); nn = vicino(c.t_gus, o[None])[1][0]; nn = norm(nn - du * (nn @ du)); la = np.cross(nn, du); D = rilievi_p.fibbietta(); m_ = 17; U, T = np.meshgrid(np.linspace(-1, 1, m_), np.linspace(-1, 1, m_)); H, M = disegni.campiona(D['h'], m_, m_), disegni.campiona(D['m'], m_, m_); w2, h2 = (.023, .020) if 'fibbietta' in nome else (.019, .028)
        g = o + la * (U * w2)[..., None] + du * (T * h2)[..., None] + nn * (.0085 + .009 * H)[..., None]; p = griglia(nome, g, 'pes_fibbietta', uv=np.stack([(U + 1) * w2, (T + 1) * h2], -1), dens=1.8, angolo=60); p.att['tav'] = np.stack([U.ravel() * .5 + .5, T.ravel() * .5 + .5], 1); orienta(p, np.tile(nn, (len(p.v), 1))); ritaglia(p, M.ravel() - .5); bordo_giu(p, -nn * .008); W(p); pz += [p, p.specchia(nome[:-2] + '_r')]
    # emblema del drago sulla schiena, sopra le scapole
    import scultura
    D = rilievi_p.drago(); nx, nz = 74, 70; U, T = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, nz)); H, M = disegni.campiona(D['h'], nz, nx), disegni.campiona(D['m'], nz, nx); X, Z = (U - .5) * .262, 1.556 - T * .240; Y = np.zeros_like(X)
    for j in range(nz):
        for i in range(nx): x = X[j, i]; a = math.pi - math.atan2(x, .13); r_ = float(c.r_gus(a, Z[j, i])); r_ = float(c.r_gus(math.pi - math.asin(np.clip(x / max(r_, .1), -.95, .95)), Z[j, i])); Y[j, i] = math.sqrt(max(r_ * r_ - x * x, 1e-4)) - .02
    for _ in range(3): Y[1:-1, 1:-1] = (Y[:-2, 1:-1] + Y[2:, 1:-1] + Y[1:-1, :-2] + Y[1:-1, 2:]) / 4
    e = griglia('pes_emblema', np.stack([X, Y + .011 + np.maximum(H * .032, .0065), Z], -1), 'pes_emblema', dens=1.8, angolo=80); e.att['tav'] = np.stack([U.ravel(), T.ravel()], 1); orienta(e, np.tile(V(0, 1, 0), (len(e.v), 1))); ritaglia(e, M.ravel() - .5); bordo_giu(e, V(0, -.024, 0)); pz.append(W(e))

def vita(c, pz):
    """Le cinture restano quelle del Guerriero: sopra, la belva d'oro davanti e dietro e un riparo di cuoio bordato."""
    import scultura
    D = scultura.belva(); n = 46; w, h, zc = .152, .163, 1.190; tc = c.t_cin; L = []      # misurate sulla tavola (tredicesimo giro): erano un terzo più grandi
    for nome, seg in (('pes_fibbia', -1), ('pes_fibbiad', 1)):
        k = 1 if seg < 0 else 1.05; cy = raggio(tc, (0, 0, zc), (0, seg, 0), ultimo=True); U, V_ = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n)); X, Z = (U - .5) * w * k, zc + (0 if seg < 0 else .014) + h * k * .53 - V_ * h * k; H = disegni.sfoca(disegni.campiona(D['h'], n, n), 1.0); M = disegni.campiona(D['m'], n, n); Y = cy + (.010 if seg < 0 else .016) - X ** 2 * 1.8 + H * .044 * k + .020 * k * np.exp(-(X / k / .028) ** 2 - ((V_ - .60) / .15) ** 2) + (.034 * liscio(.30, .66, V_) if seg > 0 else 0)
        p = griglia(nome, np.stack([X, Y * seg, Z], -1), 'pes_belva', uv=np.stack([U * w, V_ * h], -1), dens=2.2 if seg < 0 else 1.7, angolo=80); p.att['tav'] = np.stack([U.ravel(), V_.ravel()], 1); orienta(p, np.tile(V(0, seg, 0), (len(p.v), 1))); ritaglia(p, M.ravel() - .5); bordo_giu(p, V(0, -seg * .03, 0)); p.pesi = {'pelvis': np.full(len(p.v), .5), 'spine_01': np.full(len(p.v), .5)}
        L.append(p)
    pz += L
    for nome, seg in (('pes_scudetto', -1), ('pes_scudettod', 1)):      # punta di maglia d'oro sotto la belva
        cy = raggio(tc, (0, 0, 1.165), (0, seg, 0), ultimo=True); u, v = np.meshgrid(np.linspace(-1, 1, 15), np.linspace(0, 1, 7)); zz = 1.158 - v * ((.090 if seg < 0 else .118) * (1 - np.abs(u)) + .034); xx = u * .112; yy = cy + (.002 if seg < 0 else .026) - xx ** 2 * 2.6 + v * .038; q = griglia(nome, np.stack([xx, yy * seg, zz], -1), 'piastra_scudetto', dens=1.4, angolo=50); q.att['uw'] = np.stack([u.ravel(), v.ravel()], 1); orienta(q, np.tile(V(0, seg, 0), (len(q.v), 1))); q = doppio(q, .006); q.pesi = {'pelvis': np.ones(len(q.v))}
        if seg > 0: q.gemello = pz[-1]
        pz.append(q)

# ------------------------------------------------------------------ fianchi, teli
def trapezio(p, H):
    """Riscrive le uv di un telo: ogni riga prende la sua larghezza vera, se no in fondo, dove si allarga, trama e oro si stiravano. La pittura trova in 'lar' quanto è largo il telo a quell'altezza e in 'uv' dove si è fra i due orli."""
    U, W = p.att['uv'][:, 0], p.att['uv'][:, 1]; w = np.unique(np.round(W, 6)); L = np.full(len(w), np.nan)
    for k, q in enumerate(w):
        i = np.where(np.abs(W - q) < 1e-5)[0]; i = i[np.argsort(U[i])]
        if len(i) > 4 and U[i[-1]] - U[i[0]] > .5: L[k] = np.linalg.norm(np.diff(p.v[i], axis=0), axis=1).sum() / (U[i[-1]] - U[i[0]])      # anche dove uno strappo o il taglio obliquo si è mangiato un orlo
    ok = ~np.isnan(L); g = np.polyfit(w[ok], L[ok], 2 if ok.sum() > 5 else 1); La = np.maximum(np.polyval(g, W), .02); M = La.max(); p.uv = np.stack([M / 2 + (U - .5) * La, W * H], 1); p.att['lar'] = La[:, None]; return p
def sbuffo(c, pz):
    """I calzoni si gonfiano sopra il ginocchio e si stringono dentro lo stivale. Prendono il posto di quelli del Guerriero, che qui non si disegnano: due stoffe una sull'altra si bucavano a vicenda."""
    q = next(p for p in pz if p.nome == 'calzone_l'); N = normali_unite(q.v, q.f); th, z = q.att['tav'][:, 0], q.att['tav'][:, 1]; dav = np.clip(np.cos(th), 0, 1) ** 2; N = norm(.3 * N + .7 * np.stack([np.sin(th), -np.cos(th), 0 * th], 1))      # si gonfia in fuori, non lungo le pieghe: se no il panno si rimboccava su sé stesso
    pancia = liscio(.86, .66, z) * liscio(.495, .575, z); fuori = .044 * pancia * (1 - .97 * dav ** .6 * liscio(.84, .66, z)) + .010 * pancia * np.sin(th * 7 + 9 * z + 1.3 * np.sin(th * 3)) * liscio(.80, .60, z) + .0035 * liscio(.44, .48, z); gm = np.abs(np.sin(th)) * (q.v[:, 0] < .10) * (np.sin(th) < 0); v = q.v + N * (fuori * (1 - .75 * gm))[:, None]; v[:, 0] = np.where(q.v[:, 0] < .002, q.v[:, 0], np.maximum(v[:, 0], .0006)); v[:, 2] -= .016 * pancia * liscio(.70, .56, z)
    s = Pezzo('pes_sbuffo_l', v, q.f, q.uv.copy(), 'pes_calza', {k: w.copy() for k, w in q.pesi.items()}, .85, angolo=180); s.att = {k: a.copy() for k, a in q.att.items()}; pz += [s, s.specchia('pes_sbuffo_r')]; c.t_cal = bvh_pezzi(*[p for p in pz if p.nome.startswith('calzone')], *pz[-2:])
def fianchi(c, pz):
    """Tre masse, come sulla tavola: davanti e dietro un telo solo, largo; per lato una gonna a falde sovrapposte. In mezzo si vedono i calzoni."""
    sbuffo(c, pz)
    # l'arco parte più fuori del corpo: le piastre stanno larghe, a campana, come nella bozza
    def pann(nome, mat, a0, a1, giu, sag, cont, marg, pg, ap, nv=9, nu=17, r=.166, urto=None): return telo(c, nome, mat, arco(1.134, a0, a1, r, 9, -.004, r - .022), giu, nv, nu, sag, cont, 'falda_l', 2, marg=marg, pieghe=pg, spess=.005, urto=urto or c.t_cal, alfa=False, dens=1.35, ossa=False, apre=ap)
    def gradino(p, k): v = p.att['uv'][:, 1]; o = norm(p.v * V(1, 1, 0)); p.v = p.v + o * (k * np.clip(v / max(v.max(), .01), 0, 1) ** 3)[:, None]; return p      # l'orlo si scosta in fuori: sotto, la falda dopo riparte più in dentro e il profilo fa uno scalino
    a_ = gradino(pann('pes_fiancoa_l', 'falda_pesa', .80, 2.36, .225, .034, lambda u, v: np.minimum(interp(u, [0, .10, .34, .62, .88, 1], [.60, .66, .84, .98, .92, .84]) - v + .002, (u - .10 * np.clip(v - .1, 0, 1) + .004) * 2), .034, (1, .0), .48, 8, 17), .032)
    b_ = gradino(pann('pes_fiancoc_l', 'falda_pesa', .84, 2.16, .365, .026, lambda u, v: np.minimum(np.minimum(interp(u, [0, .16, .30, .44, .60, .76, .88, 1], [.72, .84, .78, .96, .88, 1.0, .90, .84]) - v + .002, v - .42), (u - .08 * np.clip(v - .1, 0, 1) + .004) * 2), .024, (1, .0), .45, 11, 17), .032)
    # piastre e stoffe del fianco hanno la stessa regola dei pesi: con ossa diverse, correndo la stoffa di sotto bucava la piastra di sopra
    def fianco(q): q.pesi = {}; pesi_catena(q, 'strac_l', 3, np.clip((1.09 - q.v[:, 2]) / .60, 0, 1)); coscia(q, *SEGUE_COSCIA, True)
    for q in (a_, b_): fianco(q); pz += [q, q.specchia(q.nome[:-2] + '_r')]
    c.t_f1 = bvh_pezzi(*[p for p in pz if p.nome.startswith('calzone')])
    # sotto le due piastre due strati di stoffa: uno strappato a lingue, che fa il terzo scalino, e la gonna con l'orlo d'oro. Destra e sinistra non sono uguali
    OR = dict(l=([.86, .88, .90, .93, .945, .965, .98, 1.0, .97], [.76, .88, .80, .95, .84, .98, .88, 1.0, .90]), r=([.90, .905, .92, .925, .95, .96, .975, 1.0, .98], [.84, .78, .93, .83, .97, .86, 1.0, .90, .96]))
    for lato, s in (('l', 1), ('r', -1)):
        for nome, mat, z0, giu, a0, a1, r, ap, nv, osso, dens, or_, su_, sc in (('pes_fiancob_', 'pes_strato', 1.112, .450, .88, 1.96, .166, .50, 11, 'strac_', 1.0, OR[lato][1], .56, .040), ('pes_gonna_', 'pes_gonna', 1.100, .625, .84, 1.74, .146, .47, 17, 'strac_', 1.1, OR[lato][0], .0, .012), ('pes_lembo_', 'pes_fodera', 1.090, .770, 1.02, 1.92, .138, .39, 17, 'strac_', .8, [.80, .88, .86, .90, .93, .97, 1.0, .92, .84], .70, .0)):
            q = telo(c, nome + lato, mat, arco(z0, a0, a1, r, 9, -.004, r - .022), giu, nv, 17, .012, lambda u, v: np.minimum(interp(u, np.linspace(0, 1, 9), or_ if s > 0 or nome != 'pes_lembo_' else or_[::-1]) - v + .01, v - su_ + .001), osso + 'l', 3, urto=c.t_cal, marg=.008, svasa=.30, pieghe=(1.3, .012), dens=dens, apre=ap, ossa=False)
            gradino(q, sc); t = liscio(.735, .800, q.v[:, 2]) * liscio(1.06, .98, q.v[:, 2]); q.v -= norm(q.v * V(1, 1, 0)) * (.013 * t)[:, None]      # dove sta sotto la piastra la stoffa rientra di un dito: a gamba indietro la tagliava
            trapezio(q, giu); stretta(q); stacca(q, c.t_cal, dict(pes_lembo_=.008, pes_gonna_=.015, pes_fiancob_=.026)[nome]); fianco(q)
            pz.append(q if s > 0 else ribalta(q, nome + 'r'))
def increspa(p, modo, seme, alto=.0065):
    """Le pieghe della cintura nella maglia: le stesse dell'immagine, più larghe (diciannovesimo giro)."""
    N = normali_unite(p.v, p.f); u, v = p.att['uv'][:, 0], p.att['uv'][:, 1]; la = p.att['lar'].ravel() if 'lar' in p.att else np.full(len(u), .18); fu = np.sign((N * (p.v * V(1, 1, 0))).sum(1).mean()); p.v = p.v + N * (fu * alto * rilievi_p.solchi(u, v, la, modo, seme, 1.7))[:, None]; return p
def coscia(p, quanto, dietro=.28, fila=False):
    """dietro: quanto segue la coscia la parte verso la schiena. Per gli strati del fianco è alto: con troppa differenza fra davanti e dietro, a gamba indietro gli strati si accorciavano a fisarmonica e quello di sotto tagliava la piastra. fila: il peso dipende solo da quanto si è avanti o indietro, non dall'angolo: due strati uno sull'altro, alla stessa altezza, si muovono uguali e non si scambiano mai di posto"""
    z = p.v[:, 2]; av = liscio(2.15, 1.05, np.arctan2(np.abs(p.v[:, 0]), -p.v[:, 1])) if not fila else liscio(.13, -.13, p.v[:, 1]); k = (dietro + (.92 - dietro) * av) * (1 - liscio(.86, 1.05, z)) * quanto; p.pesi = {n: w * (1 - k) for n, w in p.pesi.items() if w.max() > 0}; p.pesi['thigh_l'] = k
SEGUE_COSCIA = (.92, .84)      # quanto gli strati del fianco seguono la coscia, davanti e dietro: con .38 dietro, nei fermi a gambe larghe il calzone usciva dalla falda (chiusura del diciannovesimo giro)
def stacca(p, sotto, marg, giri=4, largo=.022):
    """La stoffa sta sempre almeno a 'marg' dal calzone che copre, anche dopo essere stata stretta e piegata; i vicini la seguono."""
    for _ in range(giri):
        h = [sotto.find_nearest(Vector(v)) for v in p.v]; C = np.array([x[0] for x in h]); N = np.array([x[1] for x in h]); d = ((p.v - C) * N).sum(1); s = np.where(np.linalg.norm(p.v - C, axis=1) < .07, np.clip(marg - d, 0, .05), 0) * liscio(1.06, .98, p.v[:, 2])
        if s.max() < .0008: break
        q = ((p.v[:, None] - p.v[None]) ** 2).sum(-1); m = np.where(q < largo ** 2 * 2.2, s[None], 0).max(1); w = np.exp(-q / (2 * largo ** 2)); p.v = p.v + N * (w @ m / w.sum(1))[:, None]
    return p
def ribalta(p, nome): q = p.specchia(nome); q.gemello = None; return q      # come specchia, ma con la sua immagine
def stretta(p, k=.30, gira=.02):
    """la campana si apre di lato, davanti e dietro resta vicina alle gambe; l'orlo di dentro scende in diagonale verso il fianco. La svolta è graduale: di scatto, a cavallo del fianco, una colonna si ripiegava a rovescio e il nero di dietro bucava il telo a schegge"""
    t = liscio(1.10, .55, p.v[:, 2]); p.v[:, 1] *= 1 - k * t; a = -gira * t * (1 - p.att['uv'][:, 0]) * np.clip(p.v[:, 1] / .12, -1, 1); x, y = p.v[:, 0].copy(), p.v[:, 1].copy(); p.v[:, 0] = x * np.cos(a) - y * np.sin(a); p.v[:, 1] = x * np.sin(a) + y * np.cos(a)
def teli(c, pz):
    def lega(p, osso, n, z0, z1): p.pesi = {}; pesi_catena(p, osso, n, np.clip((z0 - p.v[:, 2]) / (z0 - z1), 0, 1)); return p
    def sotto_telo(nome, cima, giu, da, orlo, osso, n, z0, z1, marg, dietro):
        """il secondo telo, blu notte e strappato: nasce nascosto a metà di quello buono, spostato di lato, e sotto ne esce una punta"""
        q = telo(c, nome, 'pes_fodera', cima, giu, 19, 13, .026, lambda u, v: np.minimum(interp(u, np.linspace(0, 1, 9), orlo) - v + .008, v - da - .16 * liscio(.42, 0, u)), osso, n, urto=c.t_cal, marg=marg, svasa=.30, pieghe=(1.4, .008), dens=.85, ossa=False); trapezio(q, giu); lega(q, osso, n, z0, z1); q.v[:, 1] += dietro * np.clip((1.09 - q.v[:, 2]) / .3, 0, 1); pz.append(q)
    # davanti: un pannello blu largo fra due bande d'oro, la punta un poco fuori centro
    p = telo(c, 'pes_tabarro', 'pes_tabarro', [(-.080, -.154, 1.130), (-.041, -.165, 1.130), (.0, -.169, 1.130), (.041, -.165, 1.130), (.080, -.154, 1.130)], .775, 23, 19, .034, lambda u, v: interp(u, [0, .10, .24, .38, .48, .60, .76, .90, 1], [.86, .90, .915, .960, 1.0, .950, .925, .885, .90]) - v + .012, 'tab_a', 4, urto=c.t_cal, svasa=.78, pieghe=(1.3, .009), dens=1.62, ossa=False); trapezio(p, .775); increspa(p, 'v', 3); pz.append(lega(p, 'tab_a', 4, 1.13, .455))
    sotto_telo('pes_sottoa', [(-.112, -.146, 1.130), (-.072, -.155, 1.130), (-.030, -.159, 1.130), (.012, -.158, 1.130), (.050, -.150, 1.130)], .860, .62, [.80, .84, .93, 1.0, .90, .95, .86, .80, .76], 'tab_a', 4, 1.13, .455, .001, 0)
    # strisce rosse ai lati, corte: le nappe della corda ci cadono sopra
    tf = bvh_pezzi(*[p for p in pz if p.nome.startswith(('calzone', 'pes_fianco', 'pes_gonna'))])
    for lato, s, osso, n, z1, g in (('r', -1, 'str_r', 3, .74, .37), ('l', 1, 'tab_a', 4, .455, .34)):
        q = telo(c, 'pes_striscia_' + lato, 'pes_striscia', [(s * .112, -.146, 1.140), (s * .127, -.138, 1.140), (s * .143, -.128, 1.140)], g, 12, 6, .026, lambda u, v: np.ones_like(u), osso, n, urto=tf, marg=.010, pieghe=(1, .006), dens=1.0, ossa=False); lega(q, osso, n, 1.13, z1)
        if s > 0: q.gemello = [p for p in pz if p.nome == 'pes_striscia_r'][0]; q.uv = q.uv / q.uv.max(0) * q.gemello.uv.max(0)
        pz.append(q)
    # dietro, per lato: un telo largo che dal gluteo gira sul fianco e copre l'orlo della gonna davanti. Sul fianco, sotto le piastre, ha gli stessi pesi delle piastre: con le ossa sue, a gamba indietro ci passava sopra (diciottesimo giro). L'oro sta solo sull'orlo di dentro e in basso
    for lato, s in (('l', 1), ('r', -1)):
        q = telo(c, 'pes_dietro_l', 'pes_lato', arco(1.105, math.pi - .86, math.pi - 1.98, .158, 11, .0, .126), .655, 19, 21, .014, lambda u, v: interp(u, np.linspace(0, 1, 9), [.84, .86, .89, .91, .94, .955, .985, 1.0, .97] if s > 0 else [.88, .885, .90, .93, .935, .965, .97, 1.0, .98]) - v + .006, 'blu_l', 3, urto=c.t_cal, svasa=.34, pieghe=(2.0, .013), dens=1.05, apre=.53, marg=.012, ossa=False); trapezio(q, .655); stretta(q, .22, .14); stacca(q, c.t_cal, .022); q.pesi = {}; pesi_catena(q, 'blu_l', 3, np.clip((1.105 - q.v[:, 2]) / .505, 0, 1)); B = q.pesi; q.pesi = {}; pesi_catena(q, 'strac_l', 3, np.clip((1.09 - q.v[:, 2]) / .60, 0, 1)); m = liscio(.115, .035, q.v[:, 1]); q.pesi = {**{n: w * (1 - m) for n, w in B.items()}, **{n: w * m for n, w in q.pesi.items()}}; coscia(q, *SEGUE_COSCIA, True); pz.append(q if s > 0 else ribalta(q, 'pes_dietro_r'))
    # il capo della corda che pende dietro, sul fianco sinistro
    td = bvh_pezzi(*[p for p in pz if p.nome.startswith(('calzone', 'pes_fianco', 'pes_dietro'))]); q = telo(c, 'pes_striscia_d', 'pes_striscia', [(.112, .136, 1.140), (.126, .130, 1.140), (.140, .122, 1.140)], .33, 12, 6, .030, lambda u, v: np.ones_like(u), 'blu_l', 3, urto=td, marg=.016, pieghe=(1, .006), dens=1.0, ossa=False); lega(q, 'blu_l', 3, 1.13, .60); q.gemello = [p for p in pz if p.nome == 'pes_striscia_r'][0]; q.uv = q.uv / q.uv.max(0) * q.gemello.uv.max(0); pz.append(q)
    # il telo di mezzo dietro è una stoffa sola, larga quasi uguale da cima a fondo, appesa solo alle sue ossa: legata alle cosce si tendeva come una tenda (giro 14), aperta in due diventava due stracci (giro 15). Sta tre dita dietro i calzoni, così la gamba gli passa accanto
    q = telo(c, 'pes_dietroc', 'pes_dietroc', [(-.099, .110, 1.150), (-.051, .125, 1.150), (0, .129, 1.150), (.051, .125, 1.150), (.099, .110, 1.150)], .780, 21, 19, .028, lambda u, v: interp(u, [0, .10, .22, .36, .50, .62, .76, .88, 1], [.80, .83, .87, .93, 1.0, .945, .885, .84, .81]) - v + .008, 'rosso', 3, urto=c.t_cal, marg=.040, svasa=.24, pieghe=(1.4, .010), dens=1.55, ossa=False); trapezio(q, .780); increspa(q, 'v', 5); lega(q, 'rosso', 3, 1.15, .55)
    q.v[:, 1] += .068 * np.clip((1.09 - q.v[:, 2]) / .3, 0, 1); pz.append(q)
    sotto_telo('pes_sottod', [(-.128, .092, 1.150), (-.084, .106, 1.150), (-.040, .112, 1.150), (.004, .112, 1.150), (.048, .106, 1.150)], .880, .60, [.78, .82, .86, .92, 1.0, .90, .94, .84, .80], 'rosso', 3, 1.15, .55, .024, .068)
    # la nappa rossa davanti al telo: un nastro che scende dalla corda, un anello d'oro e il fiocco intero, appoggiati sul telo e mossi con lui (diciassettesimo giro)
    ta = next(p for p in pz if p.nome == 'pes_tabarro'); tv = bvh_pezzi(ta, *[p for p in pz if p.nome.startswith('calzone')])
    def davanti(x, z): h = tv.ray_cast(Vector((x, -.6, z)), Vector((0, 1, 0))); return h[0].y if h[0] is not None else -.17
    zz = np.linspace(1.135, .690, 15); X = -.044 - .010 * (1.135 - zz) / .3; Y = np.array([davanti(x, z) for x, z in zip(X, zz)]); Y = np.minimum(np.convolve(np.r_[Y[0], Y[0], Y, Y[-1], Y[-1]], np.ones(5) / 5, 'valid'), Y); asse = np.stack([X, Y, zz], 1); su_asse = lambda z, f: np.stack([np.interp(z, zz[::-1], X[::-1]), np.interp(z, zz[::-1], Y[::-1]) - f, z], 1)
    z = np.linspace(1.140, .848, 9); L_ = [tubo('pes_nappa_n', su_asse(z, .010), .0125, 'pes_fiocco', ns=6, schiaccia=.34, su=V(1, 0, 0), dens=1.0, angolo=70)]
    z = np.array([.860, .850, .838, .826, .800, .766, .728, .690]); L_.append(tubo('pes_nappa_f', su_asse(z, .020), np.array([.004, .0125, .0150, .0125, .0170, .0205, .0225, .0215]), 'pes_fiocco', ns=9, schiaccia=.78, su=V(1, 0, 0), dens=1.3, angolo=75))
    z = np.array([.845, .840, .832, .824, .819]); L_.append(tubo('pes_nappa_o', su_asse(z, .020), np.array([.0135, .0172, .0178, .0172, .0135]), 'pes_corno', ns=9, schiaccia=.82, su=V(1, 0, 0), dens=1.2, angolo=50))
    for q in L_: D2 = ((q.v[:, None, [0, 2]] - ta.v[None][:, :, [0, 2]]) ** 2).sum(-1); i = np.argsort(D2, 1)[:, :4]; q.pesi = {n: np.asarray(k)[i].mean(1) for n, k in ta.pesi.items()}
    pz += L_
    # le due punte a scaglie poggiano sul loro telo e si muovono con lui: legate al bacino, quando la stoffa si alzava sulla coscia le bucava e correndo sparivano
    for punta, sotto in (('pes_scudetto', 'pes_tabarro'), ('pes_scudettod', 'pes_dietroc')):
        s, g = (next(p for p in pz if p.nome == n) for n in (punta, sotto)); D2 = ((s.v[:, None, [0, 2]] - g.v[None][:, :, [0, 2]]) ** 2).sum(-1); i = np.argsort(D2, 1)[:, :4]; w = 1 / (np.take_along_axis(D2, i, 1) + 1e-6); w /= w.sum(1, keepdims=True); s.pesi = {n: (np.asarray(k)[i] * w).sum(1) for n, k in g.pesi.items()}
        seg = 1 if punta.endswith('d') else -1; D3 = ((s.v[:, None, [0, 2]] - s.v[None][:, :, [0, 2]]) ** 2).sum(-1); j = np.argsort(D3, 1)[:, :6]; fuori = (seg * g.v[:, 1])[i].max(1); mia = (seg * s.v[:, 1])[j].min(1); su = np.maximum(0, fuori + .011 - mia); su = su[j].max(1); s.v[:, 1] += seg * su; print('punta', punta, 'staccata di', su.min().round(4), su.max().round(4))

# ------------------------------------------------------------------ braccia e gambe
def bracciali(c, pz):
    A, d, Lg, x, y = c.avamb; av = norm(V(0, -1, 0) - d * (d @ V(0, -1, 0))); fu = x; K = np.array(busto.RB)
    def pesi_av(p): t = ((p.v - A) @ d) / Lg; m = liscio(.90, 1.06, t) * .75; p.pesi = {'lowerarm_l': 1 - m, 'hand_l': m}; return p
    nu, nv = 25, 45; U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); D = rilievi_p.guardia(); H = disegni.sfoca(disegni.campiona(D['h'], nv, nu), .6); G = np.zeros((nv, nu, 3)); mez = interp(W[:, 0], [0, .06, .14, .26, .42, .6, .8, .92, 1], [.10, .46, .86, 1.24, 1.30, 1.04, 1.06, 1.26, 1.10])
    T0, T1 = .74, 2.02
    for j in range(nv):
        w = W[j, 0]; t = T0 + (T1 - T0) * w; r0 = np.interp(max(t, 1.1), K[:, 0], K[:, 1]) + .010; o = A + d * Lg * (t - 1); muso = math.exp(-((w - .52) / .13) ** 2)
        for i in range(nu): u = U[j, i]; q = u * mez[j] + .34; r = r0 + .006 * max(0, 1 - abs(u) * 1.6) + .014 * muso * max(0, 1 - u * u) + .040 * H[j, i] + .030 * liscio(.34, 0, w) ** 1.3 + .007 * liscio(.82, 1, w) ** 2; G[j, i] = o + (fu * math.cos(q) + av * math.sin(q)) * r
    p = griglia('pes_guardia_l', G, 'piastra_guardia', dens=1.7, angolo=60); p.att['tav'] = np.stack([U.ravel() * .5 + .5, W.ravel()], 1); orienta(p, np.tile(fu, (len(p.v), 1))); ritaglia(p, interp(W.ravel(), [0, .04, 1], [.5, 1.02, 1.02]) - np.abs(U.ravel())); L = [pesi_av(doppio(p, .005))]
    pt = lambda w, q, h: A + d * Lg * (T0 + (T1 - T0) * w - 1) + (fu * math.cos(q) + av * math.sin(q)) * (np.interp(max(1.1, T0 + (T1 - T0) * w), K[:, 0], K[:, 1]) + h)
    for k, (w, q, l) in enumerate(((.30, 1.12, .050), (.32, -.42, .046), (.90, .34, .028))): o = pt(w, q, .012); n = fu * math.cos(q) + av * math.sin(q); P = curva([o, o + n * l * .5 - d * l * .25, o + n * l * .75 - d * l * .95], 8); s = np.linspace(0, 1, 8); L.append(pesi_av(tubo(f'pes_uncino{k}_l', P, .0085 * (1 - s) ** .7 + .0007, 'pes_corno', ns=6, schiaccia=.7, dens=1.1, angolo=70)))
    pz += L; pz += [p.specchia(p.nome[:-2] + '_r') for p in L]
def ginocchia(c, pz):
    ax = gambe.ax; RG = np.array(sorted(gambe.RG)); cen = lambda z: ax(np.clip(z, .12, .515)) * V(1, 1, 0) + V(0, np.interp(np.clip(z, .12, .515), RG[:, 0], RG[:, 4]), z); rad = lambda z, t: float(gambe.ell(np.array([t]), *[np.array([np.interp(z, RG[:, 0], RG[:, i])]) for i in (1, 2, 3, 3)])[0]); L = []
    def lamina(nome, z0, z1, apre, nu, nv, fuori, campo, mat='piastra_gamba', dens=1.4, sp=.006, giro=.12):
        U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); G = np.zeros((nv, nu, 3))
        for j in range(nv):
            z = z0 + (z1 - z0) * W[j, 0]
            for i in range(nu): t = U[j, i] * apre + giro; G[j, i] = cen(z) + V(math.sin(t), -math.cos(t), 0) * (rad(z, t) + fuori(U[j, i], W[j, 0]))
        p = griglia(nome, G, mat, dens=dens, angolo=42, inverti=True); p.att['uw'] = np.stack([U.ravel(), W.ravel()], 1); ritaglia(p, campo(U.ravel(), W.ravel())); return mescola(doppio(p, sp), {'calf_l': 1})
    # due lame ad ali sotto lo scudo, la più bassa scende sulla tibia con la punta
    ali = lambda k: (lambda u, w: np.minimum(interp(np.abs(u), [0, .18, .45, .75, .92, 1], k) - w, w - interp(np.abs(u), [0, .5, .85, 1], [.10, .02, .0, .10]) + .01))
    L.append(lamina('pes_alab_l', .500, .300, 1.50, 23, 11, lambda u, w: .020 + .030 * max(0, 1 - abs(u) * 1.3) * w + .016 * abs(u) ** 2 * (1 - w), ali([1.0, .84, .52, .46, .40, .26])))
    L.append(lamina('pes_alaa_l', .572, .400, 1.42, 23, 9, lambda u, w: .034 + .030 * max(0, 1 - abs(u) * 1.3) + .022 * abs(u) ** 2 * (1 - w), ali([1.0, .84, .58, .54, .46, .30])))
    # la coppa: calotta tonda d'acciaio, più bassa e più larga dello scudo di prima, con la lama che le scorre sotto. Una cinghia la aggancia allo schiniere, con un perno per parte (diciottesimo giro)
    D = rilievi_p.ginocchio(); nu, nv = 21, 37; U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(-1, 1, nv)); H = disegni.sfoca(disegni.campiona(D['h'], nv, nu), .4); cc = cen(.505); w2, h2 = .073, .092; X = U * w2; G = np.stack([cc[0] + .014 + X, cc[1] - .1445 + X ** 2 * 11.0 - H * .034 + .024 * np.clip(-W - .35, 0, 1) + .044 * np.clip(W - .25, 0, 1), .520 - W * h2], -1)
    lim = interp(W.ravel(), *rilievi_p.SCUDO); p = griglia('pes_rombo_l', G, 'piastra_rombo', dens=1.9, angolo=40, inverti=True); p.att['tav'] = np.stack([U.ravel() * .5 + .5, W.ravel() * .5 + .5], 1); ritaglia(p, lim - np.abs(U.ravel())); L.append(mescola(doppio(p, .006), {'calf_l': 1}))
    # sopra le ali, se no non si vedevano: una per parte dalla coppa al polpaccio, e una intera di traverso allo stinco con la sua borchia
    L.append(lamina('pes_legacc_l', .398, .370, 1.70, 21, 3, lambda u, w: .0170 + .0235 * max(0, 1 - abs(u) * 1.35), lambda u, w: np.ones_like(u), 'pes_cinghia', 1.0, .004, .0))
    n_ = V(math.sin(-.62), -math.cos(-.62), 0); L.append(mescola(tubo('pes_pernoc_l', cen(.384) + n_ * (rad(.384, -.62) + .030) + n_ * np.array([0, .007, .012, .014])[:, None], np.array([.0190, .0182, .0110, .0006]), 'pes_corno', ns=9, dens=1.2, angolo=50), {'calf_l': 1}))
    for k, g in ((0, .98), (1, -.98)):
        L.append(lamina(f'pes_legac{k}_l', .503, .469, .46, 7, 3, lambda u, w, g=g: .042 + .022 * ((g + .46 * u) / 1.42) ** 2 * .6 - .020 * max(0, abs(g + .46 * u) - 1.25), lambda u, w: np.ones_like(u), 'pes_cinghia', 1.0, .004, g))
        t = g + .20 * np.sign(g); o = cen(.484) + V(math.sin(t), -math.cos(t), 0) * (rad(.484, t) + .049); n_ = V(math.sin(t), -math.cos(t), 0); L.append(mescola(tubo(f'pes_perno{k}_l', o + n_ * np.array([0, .008, .013, .015])[:, None], np.array([.0180, .0172, .0105, .0006]), 'pes_corno', ns=9, dens=1.2, angolo=50), {'calf_l': 1}))
    # stinco: una lamiera scura e liscia al posto dello schiniero del Guerriero, che aveva la costa d'ottone e da lontano faceva due righe gialle
    L.append(lamina('pes_tibia_l', .440, .186, 1.62, 21, 9, lambda u, w: .0095 + .012 * max(0, 1 - abs(u) / .30) ** 1.2, lambda u, w: interp(w, [0, .2, 1], [.88, 1.02, .94]) - np.abs(u)))
    # caviglia: polsino a punta
    L.append(lamina('pes_caviglia_l', .262, .150, 1.75, 23, 8, lambda u, w: .012 + .018 * max(0, 1 - abs(u) * 2.6) + .020 * w ** 1.6, lambda u, w: np.minimum(1.02 - w - .20 * np.exp(-((np.abs(u) - .72) / .14) ** 2), w - interp(np.abs(u), [0, .22, .5, .8, 1], [.0, .34, .52, .40, .52]) + .01), sp=.005))
    pz += L; pz += [p.specchia(p.nome[:-2] + '_r') for p in L]
def crea(c, pz):
    corazza(c, pz); piastre_busto(c, pz); bavero(c, pz); vita(c, pz); fianchi(c, pz); teli(c, pz); bracciali(c, pz); ginocchia(c, pz); spallacci(c, pz)
    for p in pz:
        while p.gemello is not None and p.gemello.gemello is not None: p.gemello = p.gemello.gemello
