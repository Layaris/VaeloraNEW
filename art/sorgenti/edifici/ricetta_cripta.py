"""La Cripta di Lumeria vista da dentro: scala, Sala degli Ossari, Sala del Custode, Trono del Re Sepolto.
Uso: python ricetta_cripta.py <uscita.glb> [l1] [nomi...]. Misure uguali a packages/mappe/src/cripta.ts: chi ne cambia una cambia anche l'altra.
Tutto è muratura vera: ogni concio ha il suo spigolo, sporge o rientra di un dito e ha la sua tinta. Le parti lontane dagli occhi (volte) hanno conci più grandi."""
import sys, os; sys.dont_write_bytecode = True
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(QUI, '../comune'), QUI]
from kit import *
from ricetta_borgo import nuova, pietrone, L1, SOLO
PI = np.pi
FERRO = 2/255                                                                                         # al posto del vento: dice al materiale che è ferro, non pietra
def nuova(seme):
    m = Maglia(seme); m.leggero = L1; m.lastre = []; return m
POSTI = []                                                                                            # dove stanno le sculture (cripta-posti.json): [pezzo, sala, x, y, z, giro, scala, inclina x, inclina z]
def posto(m, nome, x=0., y=0., z=0., giro=0., scala=1., ix=0., iz=0.):
    M = m.pila[-1]; q = M@np.array([x, y, z, 1.]); k = np.hypot(M[0, 0], M[2, 0]); POSTI.append([nome, m.sala, *(round(float(v), 3) for v in (*q[:3], (giro+np.degrees(np.arctan2(-M[2, 0], M[0, 0])))%360, scala*k, ix, iz))])

def concio(m, o, ex, ey, n, w, h, sp, tinta, k=.035, curva=None):
    """Una pietra di muro: o = angolo in basso a sinistra, ex/ey versori sul piano, n = verso chi guarda. sp = quanto sporge."""
    if L1: q = np.array([[0, 0, 1], [w, 0, 1], [w, h, 1], [0, h, 1]]); F = [[0, 1, 2, 3]]
    else:
        g = .012; q = np.array([[g, g, 0], [w-g, g, 0], [w-g, h-g, 0], [g, h-g, 0], [g+k, g+k, 1], [w-g-k, g+k, 1], [w-g-k, h-g-k, 1], [g+k, h-g-k, 1]]); F = [[4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
    s2 = np.where(q[:, 2] > 0, sp, sp-.055); P = o+q[:, :1]*ex+q[:, 1:2]*ey+s2[:, None]*n; u = m.r.random(2)*7; su = 1 if m.r.random() < .5 else -1; m.lastre.append((m.n, np.stack([(q[:, 0]-w/2 > 0)*w-w/2, (q[:, 1]-h/2 > 0)*h-h/2], -1))); m.grezzo(P, q[:, :2]*np.array([.5*su, -.5])+u, F, 'sasso', tinta)

def muro(m, p0, p1, y0, y1, corso=.62, lungo=1.25, tinta=.40, buchi=(), scuro=0.):
    """Parete a conci tra due punti in pianta, vista da chi ha p0 a sinistra. buchi = [(da, a, y0, y1)] lungo la parete."""
    p0, p1 = np.array(p0, float), np.array(p1, float); L = np.hypot(*(p1-p0)); e = (p1-p0)/L; ex, ey = A3(e[0], 0, e[1]), A3(0, 1, 0); n = np.cross(ex, ey); nc = max(1, int(round((y1-y0)/(corso*(1.9 if L1 and not buchi else 1))))); hh = (y1-y0)/nc
    if L1: lungo *= 2.2
    elif not buchi: q = [A3(p0[0], y0, p0[1]), A3(p1[0], y0, p1[1]), A3(p1[0], y1, p1[1]), A3(p0[0], y1, p0[1])]; m.riquadro(*[tuple(v-n*.040) for v in q], strato='sasso', tinta=.30)   # dietro le fughe c'è malta, non il vuoto
    for c in range(nc):
        y = y0+c*hh; tagli = [0.]; x = lungo*(.5 if c % 2 else 1.)*m.r.uniform(.85, 1.15)
        while x < L-.4*lungo: tagli.append(x); x += lungo*m.r.uniform(.72, 1.3)
        tagli.append(L); lim = sorted(set(tagli+[b for a, b, u, v in buchi if u < y+hh*.6 and v > y+hh*.4]+[a for a, b, u, v in buchi if u < y+hh*.6 and v > y+hh*.4]))
        for a, b in zip(lim[:-1], lim[1:]):
            if b-a < .06 or any(a >= g0-.01 and b <= g1+.01 and u < y+hh*.6 and v > y+hh*.4 for g0, g1, u, v in buchi): continue
            concio(m, A3(p0[0], y, p0[1])+ex*a, ex, ey, n, b-a, hh, m.r.uniform(-.022, .03), np.clip(tinta+m.r.uniform(-.09, .10)-scuro*(1-c/nc), .05, .95))

def pavimento(m, x0, x1, z0, z1, y=0., passo=1.5, dentro=None, tinta=.42):
    """Lastroni, non uno uguale all'altro, con lo spigolo consumato: qualcuno è affondato di un dito."""
    p = passo*(1.6 if L1 else 1); nz = max(1, int(round((z1-z0)/p))); d = (z1-z0)/nz
    for j in range(nz):
        x = x0; first = True
        while x < x1-.05:
            w = p*m.r.uniform(.75, 1.5)*(.55 if first and j % 2 else 1); first = False; w = min(w, x1-x) if x1-x-w > .5 else x1-x; cx, cz = x+w/2, z0+(j+.5)*d
            if dentro is None or dentro(cx, cz, w/2, d/2): concio(m, A3(x, y, z0+(j+1)*d), A3(1, 0, 0), A3(0, 0, -1), A3(0, 1, 0), w, d, m.r.uniform(-.018, .010), np.clip(tinta+m.r.uniform(-.10, .10), 0, 1), k=.03)
            x += w

def arco(m, c, ex, r, y, prof, sp=.48, tinta=.46, conci=13, giu=None, chiave=True):
    """Arco a tutto sesto di conci. c = centro in pianta, ex = verso della luce dell'arco, r = raggio dentro, prof = spessore del muro."""
    ex = unit(A3(ex[0], 0, ex[1])); ez = np.cross(ex, A3(0, 1, 0)); c = A3(c[0], y, c[1]); n = 7 if L1 else conci
    for k in range(n):
        a0, a1 = PI*k/n, PI*(k+1)/n; g = 0 if L1 else .004; a0 += g; a1 -= g; r0, r1 = r+m.r.uniform(-.015, .015), r+sp*(1.22 if chiave and k == n//2 else 1); pr = prof/2+(.05 if chiave and k == n//2 else m.r.uniform(-.01, .015)); d = lambda a, q: -ex*np.cos(a)*q+A3(0, 1, 0)*np.sin(a)*q
        am = (a0+a1)/2; Q = [d(a0, r0), d(am, r0), d(a1, r0), d(a1, r1), d(am, r1), d(a0, r1)]; A = np.array([c+q+ez*pr for q in Q]+[c+q-ez*pr for q in Q]); ti = np.clip(tinta+m.r.uniform(-.08, .08), 0, 1); u = m.r.random(2)
        uv = np.array([[a, b] for a, b in ((0, 0), (.25, 0), (.5, 0), (.5, .3), (.25, .3), (0, .3))]*2)+u; m.grezzo(A, uv, [[0, 1, 4, 5], [1, 2, 3, 4], [7, 6, 11, 10], [8, 7, 10, 9]], 'sasso', ti)
        S2 = np.array([c+q+ez*s*pr for q in (Q[0], Q[1], Q[2]) for s in (1, -1)]); m.grezzo(S2, np.array([[i*.25, j*prof*.5] for i in range(3) for j in range(2)])+u, [[0, 1, 3, 2], [2, 3, 5, 4]], 'sasso', ti*.92)

def timpano(m, c, ex, r, y, alto, mezzo, prof, tinta=.40):
    """Riempie il muro sopra un arco fino a `alto`, largo `mezzo` per parte. Due facce."""
    ex = unit(A3(ex[0], 0, ex[1])); ez = np.cross(ex, A3(0, 1, 0)); c = A3(c[0], 0, c[1]); n = 8 if L1 else 20; X = np.linspace(-mezzo, mezzo, n+1); giu = y+np.sqrt(np.maximum(0, r*r-X*X)); giu = np.where(np.abs(X) > r, y, giu)
    for s in (1, -1):
        P = np.stack([c+ex*x+A3(0, 1, 0)*(g+(alto-g)*t)+ez*s*prof/2 for t in (0, .5, 1) for x, g in zip(X, giu)]).reshape(3, n+1, 3); uv = np.stack([P@ex*.5, -P[..., 1]*.5], -1); m.rete(P, uv, 'pietra', tinta, gira=s < 0)

def volta(m, x0, x1, z0, z1, y, rialzo, tinta=.34, lungo=1.6, spicchi=11):
    """Volta a botte lungo z: file di conci grandi, viste da sotto."""
    cx, a = (x0+x1)/2, (x1-x0)/2; n = 6 if L1 else spicchi; t = np.linspace(0, PI, n+1); L = lungo*(2.4 if L1 else 1)
    for k in range(n):
        A, B = (A3(cx-a*np.cos(q), y+rialzo*np.sin(q), 0) for q in (t[k], t[k+1])); ey = B-A; h = np.linalg.norm(ey); ey /= h; z = z0-(L*.5 if k % 2 else 0); nn = np.cross(A3(0, 0, -1), ey)
        while z < z1-.01:
            a0, b0 = max(z, z0), min(z+L*m.r.uniform(.85, 1.15), z1); z = b0 if b0 > a0 else z+L
            if b0-a0 > .05: concio(m, A3(A[0], A[1], b0), A3(0, 0, -1), ey, nn, b0-a0, h, m.r.uniform(-.03, .03), np.clip(tinta+m.r.uniform(-.09, .07), 0, 1), k=.05)

def sole(m, c, n, r, tinta=.60, cella=0):
    """Il sole antico scolpito in un tondo (è lo stesso della porta fuori). c centro, n verso chi guarda."""
    n = unit(np.array(n, float)); su = A3(0, 1, 0) if abs(n[1]) < .9 else A3(0, 0, -1); ex = unit(np.cross(su, n)); ey = np.cross(n, ex); N = 14 if L1 else 28; a = np.linspace(0, 2*PI, N+1); D = lambda q, o: np.array(c)+np.outer(np.cos(a)*q, ex)+np.outer(np.sin(a)*q, ey)+n*o
    m.grezzo(D(r, .07)[:-1], np.stack([(cella+.5+.47*np.cos(a[:-1]))/4, (2.5-.47*np.sin(a[:-1]))/4], -1), [[0, k, k+1] for k in range(1, N-1)], 'dettagli', tinta); m.rete(np.stack([D(r*1.10, -.08), D(r*1.10, .05), D(r, .08)]), np.stack([np.stack([a, 0*a+v], -1) for v in (0, .15, .22)])*.4, 'sasso', tinta*.8)

def pilastro(m, x, z, r, alto, tinta=.45, disco=True, giro=0, luce=False):
    """Pilastro ottagonale a tamburi, con zoccolo, collarino e capitello a gradoni."""
    m.spingi(x, 0, z, giro); q = PI/8; T = lambda pr, ti, ta=False: m.tornio([(a*r/.92, b) for a, b in pr], 8, 'sasso', tinta=ti, giro=q, tappo=ta, uvs=(max(2, round(r*4)), .5))
    m.blocco(-r*1.22, -.1, -r*1.22, r*1.22, .34, r*1.22, tinta=tinta-.04, smusso=.06); T([(1.12, .32), (1.14, .46), (1.02, .58), (.98, .70)], tinta)
    n = max(2, int(round((alto-1.8)/1.05))); y = .70
    for k in range(n): h = (alto-.70-.95)/n; d = m.r.uniform(-.02, .02); T([(.90+d, y), (.94+d, y+.05), (.94+d, y+h-.05), (.90+d, y+h)], np.clip(tinta+m.r.uniform(-.09, .09), 0, 1)); y += h
    T([(.96, y), (1.06, y+.07), (.96, y+.14)], tinta+.05); T([(.94, y+.14), (1.0, y+.36), (1.24, y+.60)], tinta); m.blocco(-r*1.30, y+.58, -r*1.30, r*1.30, y+.96, r*1.30, tinta=tinta+.03, smusso=.05)
    if disco and not L1: [sole(m, A3(np.sin(a), 0, np.cos(a))*r*.985+A3(0, 2.35, 0), (np.sin(a), 0, np.cos(a)), r*.36, .52) for a in (PI/2, -PI/2, 0, PI)]
    m.togli()

T5 = lambda q, n=5: np.stack([q*np.cos(np.linspace(0, 2*PI, n+1)[:-1]), q*np.sin(np.linspace(0, 2*PI, n+1)[:-1])], -1)
def lungo(m, p, d, l, r=.020, tinta=.80):
    """Osso lungo con le due teste."""
    p, d = np.array(p, float), unit(np.array(d, float))*l/2
    if L1: m.trave(p-d, p+d, r*2.2, r*2.2, strato='sasso', tinta=tinta) if False else m.spazza([p-d, p+d], T5(r*1.2, 3), 'sasso', tinta=tinta); return
    m.spazza([p-d, p-d*.86, p-d*.6, p+d*.6, p+d*.86, p+d], T5(r), 'sasso', scala=[1.2, 1.75, .85, .85, 1.7, 1.1], tinta=tinta, uvs=(.5, .5))

def fiammella(m, x, y, z, k=1.):
    m.tornio([(.0, 0), (.019*k, .026*k), (.013*k, .055*k), (.0, .115*k)], 5, 'dettagli', (x, y, z), .9, cella=(1, 0), vento=.98, tappo=False)
CANDELE = ((0, 0, .30), (.10, .035, .20), (-.085, .05, .235), (.03, -.095, .15), (-.07, -.07, .10), (.055, .115, .085), (-.15, -.01, .06), (.155, -.05, .11))   # come in ricetta_cripta_scolpite.py
def candele(m, x, y, z, giro=0, k=1., luce=False):
    """Un grappolo di candele: la cera è una scultura, qui si accendono. luce = rischiara anche la pietra intorno."""
    posto(m, 'candele', x, y, z, giro, k); m.spingi(x, y, z, giro); [fiammella(m, a*k, (h+.004)*k, b*k, k) for i, (a, b, h) in enumerate(CANDELE) if i not in (3, 6)]; m.togli()
    if luce: q = m.pila[-1]@np.array([x, y+.45, z, 1.]); LUCI.append([m.sala, *(round(float(v), 2) for v in q[:3])])
LUCI = []
TELE = []
def tela(m, o, a, b):
    """Ragnatela tesa in un angolo: o = l'angolo, a e b = fin dove arrivano i fili."""
    TELE.append([m.sala, *(round(float(v), 2) for q in (o, a, b) for v in q)])

def loculo(m, o, giro, w, h, prof, seme, tipo):
    """Nicchia nel muro: fondo scuro, mensola; le ossa accatastate sono sculture."""
    r = np.random.default_rng(seme); m.spingi(*o, giro); R = lambda a, b, c, d, t: m.riquadro(a, b, c, d, strato='sasso', tinta=t)
    R((0, 0, -prof), (w, 0, -prof), (w, h, -prof), (0, h, -prof), .10); R((0, 0, 0), (0, 0, -prof), (0, h, -prof), (0, h, 0), .18); R((w, 0, -prof), (w, 0, 0), (w, h, 0), (w, h, -prof), .18); R((0, 0, .0), (w, 0, .0), (w, 0, -prof), (0, 0, -prof), .30); R((0, h, -prof), (w, h, -prof), (w, h, 0), (0, h, 0), .10)
    m.blocco(-.10, -.16, -.12, w+.10, .02, .10, tinta=.50, smusso=.03); k = min(w/1.77, 1.); x0 = (w-1.75*k)/2; specchio = r.random() < .5
    if tipo in ('ossa', 'teschi', 'resti'): posto(m, 'mucchio_'+tipo, x0, .0, -.03, 0, k)
    elif tipo == 'urne': [posto(m, n, x, .02, -.30, r.uniform(0, 360), min(1., h/.92)*q) for n, x, q in (('urna', w*.22, 1.), ('urna_rotta', w*.62, .95))]; candele(m, w*.88, .0, -.22, r.uniform(0, 360), .8)
    else: candele(m, w*.24, .0, -.26, r.uniform(0, 360), .9); candele(m, w*.74, .0, -.24, r.uniform(0, 360), 1.05); posto(m, 'teschio', w*.5, .02, -.24, r.uniform(-20, 20), 1.15)
    m.togli()

def sarcofago(m, x, z, giro, seme, aperto=False):
    """Cassa e coperchio scolpiti. Aperto: il coperchio è scivolato di lato e dentro c'è chi ci dorme."""
    posto(m, 'cassa', x, 0, z, giro)
    if aperto: posto(m, 'coperchio', x+.40, .80, z+.10, giro+7, 1, 0, -9); posto(m, 'teschio', x-.18, .34, z-.72, 12, 1.1, -38); m.riquadro((x-.5, .33, z+1.1), (x+.5, .33, z+1.1), (x+.5, .33, z-1.1), (x-.5, .33, z-1.1), strato='sasso', tinta=.06); lungo(m, (x-.2, .37, z-.1), (.1, 0, 1), .45, .024, .7); lungo(m, (x-.05, .37, z+.3), (-.2, 0, 1), .45, .024, .7)
    else: posto(m, 'coperchio', x, .815, z, giro+(180 if seme % 2 else 0))

def braciere(m, x, y, z, seme):
    """Coppa di pietra su tre zampe, piena di brace."""
    m.spingi(x, y, z); m.blocco(-.42, -.05, -.42, .42, .12, .42, tinta=.42, smusso=.05); m.tornio([(.17, .10), (.20, .18), (.12, .30), (.11, .55), (.20, .68), (.40, .78), (.52, .98), (.55, 1.06), (.47, 1.07), (.42, 1.0)], 10, 'sasso', tinta=.36, tappo=False); m.tornio([(.44, 1.0), (.30, 1.06), (0, 1.10)], 9, 'dettagli', tinta=.4, cella=(1, 2), vento=.70, tappo=False)
    for k in range(5): a = k*1.257+seme; m.trave((np.sin(a)*.33, 1.02, np.cos(a)*.33), (-np.sin(a+.5)*.20, 1.16, -np.cos(a+.5)*.20), .09, .09, tinta=.06, smusso=.2)
    m.togli()

def macerie(m, x, z, q, seme, r0=.9, y=0.):
    r = np.random.default_rng(seme)
    for k in range(q if not L1 else q//2): a, d, s = r.uniform(0, 6.28), r0*r.random()**.6, r.uniform(.07, .26); pietrone(m, x+np.sin(a)*d, y+s*.25, z+np.cos(a)*d, s, seme*7+k, r.uniform(.30, .52), .75)

def radici(m, via, seme, grosso=.13, rami=5, giu=1.6):
    """Radici che hanno sfondato la volta: un ceppo grosso che corre sulla pietra lungo `via` (punti), si divide e lascia pendere barbe sottili."""
    r = np.random.default_rng(seme); via = np.array(via, float); lu = np.r_[0, np.cumsum(np.linalg.norm(np.diff(via, axis=0), axis=1))]; at = lambda t: np.array([np.interp(t*lu[-1], lu, via[:, i]) for i in range(3)])
    def ramo(f, n, g0, g1, lati, tinta=.34): V = np.array([f(t) for t in np.linspace(0, 1, n)]); m.spazza(V, T5(1., lati), 'corteccia', scala=np.linspace(g0, g1, n), tinta=tinta, uvs=(.6, .9), tappi=False)
    q = 2 if L1 else 1
    for k in range(3 if not L1 else 2): o, fa = r.uniform(-.20, .20, 3)*(k > 0), r.uniform(0, 6, 2); ramo(lambda t: at(t*(1-.18*k))+o*(.3+t)+np.array([np.sin(t*9+fa[0]), .35*np.sin(t*13+fa[1]), np.cos(t*8+fa[1])])*.10*np.sin(min(t*4, 1)*1.5), 11//q, grosso*(1-.3*k), grosso*.32, 6 if not L1 else 4)
    for k in range(rami if not L1 else rami//2):
        t0 = r.uniform(.12, .95); p = at(t0); d = unit(np.array([r.uniform(-1, 1), -.25, r.uniform(-1, 1)])); l, L, fa = r.uniform(.3, 1.0), giu*r.uniform(.45, 1.1), r.uniform(0, 6)
        ramo(lambda t: p+d*l*np.sin(min(t*2, 1)*1.57)+np.array([.07*np.sin(t*8+fa), -L*t**1.35, .07*np.cos(t*7+fa)]), 8//q, grosso*.34, .006, 5 if not L1 else 3, .40)
        if not L1:
            for j in range(3): t1 = r.uniform(.35, .85); b = p+d*l+np.array([0, -L*t1**1.35, 0]); e = r.uniform(-.22, .22, 2); l2 = L*r.uniform(.25, .5); ramo(lambda t: b+np.array([e[0]*t, -l2*t, e[1]*t]), 4, .014, .003, 3, .46)

def catena(m, a, b, cala=0., passo=.115, g=.013):
    """Catena di ferro tra due punti; cala = quanto fa pancia. Anelli ovali, uno di piatto e uno di taglio."""
    a, b = np.array(a, float), np.array(b, float); n = max(2, int((np.linalg.norm(b-a)+cala*.6)/(passo*(2 if L1 else 1)))); f = lambda t: a+(b-a)*t-A3(0, cala*4*t*(1-t), 0)
    if L1: V = [f(t) for t in np.linspace(0, 1, 7 if cala else 2)]; m.spazza(V, T5(g*1.6, 3), 'sasso', tinta=.30, vento=FERRO, tappi=False); return
    for i in range(n):
        p, q = f(i/n), f((i+1)/n); d = unit(q-p); s = unit(np.cross(d, A3(.31, .1, .95) if i % 2 else A3(.95, .1, -.31))); L = np.linalg.norm(q-p)*.5+g*1.5; c = (p+q)/2; w = passo*.30; k = np.linspace(0, 2*PI, 9); V = np.array([c+d*L*np.clip(1.25*np.cos(x), -1, 1)+s*w*np.sin(x) for x in k]); nn = np.cross(d, s); P = []
        for j in range(9): o = unit(V[j]-c-d*(np.clip((V[j]-c)@d, -(L-w), L-w))); P.append([V[j]+(o*np.cos(x)+nn*np.sin(x))*g for x in (0, 2.09, 4.19, 6.283)])
        m.rete(np.array(P), np.stack(np.meshgrid(np.arange(4)*.02, np.arange(9)*.05), -1), 'sasso', .30, FERRO)

def corona(m, x, y, z, r0, alto):
    """Lampadario: un cerchio di ferro battuto appeso a tre catene, con le candele piantate sopra."""
    n = 12 if L1 else 28; a = np.linspace(0, 2*PI, n+1); m.rete(np.stack([np.stack([x+q*np.sin(a), 0*a+y+h, z+q*np.cos(a)], -1) for q, h in ((r0, 0), (r0+.03, 0), (r0+.035, .10), (r0-.0, .11), (r0-.03, .10), (r0-.03, .0), (r0, 0))]), np.stack(np.meshgrid(a*r0*.5, np.arange(7)*.04), -1), 'sasso', .30, FERRO, gira=True)
    for k in range(3): q = k*2.094+.4; catena(m, (x+r0*np.sin(q), y+.09, z+r0*np.cos(q)), (x, y+1.15, z))
    catena(m, (x, y+1.12, z), (x, alto, z)); r = np.random.default_rng(int(x*7+z*3) % 97)
    for k in range(4 if L1 else 8): q = k*PI/4*(2 if L1 else 1)+.1; X, Z = x+r0*np.sin(q), z+r0*np.cos(q); h = r.uniform(.07, .20); m.tornio([(.050, .10), (.055, .12), (.030, .125), (.028, .12+h), (.0, .125+h)], 5 if L1 else 7, 'intonaco', (X, y, Z), .85, tappo=False); r.random() < .8 and fiammella(m, X, y+.125+h, Z, 1.15)
    m.trave((x-r0, y+.05, z), (x+r0, y+.05, z), .035, .035, strato='sasso', tinta=.3); m.trave((x, y+.05, z-r0), (x, y+.05, z+r0), .035, .035, strato='sasso', tinta=.3)

def drappo(m, x, y, z, giro, w, l, seme, tinta=.40):
    """Drappo funebre appeso a un'asta: pieghe morbide, fondo strappato a punte. Si vede dai due lati."""
    r = np.random.default_rng(seme); m.spingi(x, y, z, giro); nx, ny = (7, 4) if L1 else (15, 11); t = np.linspace(-1, 1, nx); orlo = 1-.20*np.abs(np.sin(t*7+seme))*r.uniform(.4, 1, nx)-.10*np.abs(t); P, U = [], []
    for k in range(ny): q = k/(ny-1); P.append(np.stack([t*w/2*(1-.06*q), -l*q*orlo, .06+.055*np.sin(t*8.5+q*1.2+seme)*(.35+.65*q)+.03*np.sin(q*5+seme)], -1)); U.append(np.stack([.02+.21*(t*.5+.5), .02+.44*q*orlo], -1))
    P, U = np.array(P), np.array(U); ti = np.tile(tinta*(1-.45*np.linspace(0, 1, ny)[:, None]), (1, nx)); m.rete(P, U, 'stoffe', ti); m.rete(P-A3(0, 0, .012), U, 'stoffe', ti*.8, gira=True); m.trave((-w/2-.12, .03, .05), (w/2+.12, .03, .05), .08, .08, strato='sasso', tinta=.30, smusso=.3); m.togli()

def custode_di_pietra(m, x, z, giro, alto=3.4, quale='a'):
    """Il guardiano scolpito sul suo dado di pietra: base a gradoni con il sole antico davanti."""
    k = alto/3.40; m.spingi(x, 0, z, giro); m.blocco(-.98*k, -.05, -.74*k, .98*k, .16, .86*k, tinta=.42, smusso=.05); m.blocco(-.86*k, .14, -.64*k, .86*k, .52, .74*k, tinta=.48, smusso=.05); sole(m, (0, .33, .75*k), (0, 0, 1), .15, .56); posto(m, 'guardiano_'+quale, 0, .51, -.02, 0, k)
    if quale == 'b': posto(m, 'testa_caduta', .62*k, .10, 1.02*k, 40, k, 78, 0)
    m.togli()

def varco(m, z, alto, verso, r=2.0, y=2.0, prof=.9):
    """Portale tra una sala e un passaggio: stipiti, arco e sole in chiave. verso = +1 se la sala sta a sud."""
    for s in (-1, 1):
        for k, h in enumerate((.75, .65, .72)): yy = (0, .75, 1.40)[k]; m.blocco(s*2.38-.42, yy-.02 if k else -.1, z-prof/2-.05*(k % 2), s*2.38+.42, yy+h-.02, z+prof/2+.05*(k % 2), tinta=m.var(.07), smusso=.05)
    timpano(m, (0, z), (1, 0), r+.42, y, 4.55, 2.86, .2, .38)                                      # la pietra tra l'arco e il muro
    arco(m, (0, z), (1, 0), r, y, prof, .55, .48); sole(m, (0, y+r+.30, z+verso*prof*.56), (0, 0, verso), .42, .62)

# ---------------------------------------------------------------- le sale
def cripta_scala():
    m = nuova(201); m.sala = 'scala'
    for i in range(9): y = 3-.36*i-.10*i*0; z1 = 48.6-i*1.0; h = max(.0, min(3, (z1-.6-39.2)*.36)); [m.blocco(-3+k*1.5+.01, -1, z1-1.02, -3+(k+1)*1.5-.01, h+m.r.uniform(-.015, .01), z1, 'sasso', tinta=m.var(.09), smusso=.05) for k in range(4)]
    pavimento(m, -3, 3, 38, 39.7); muro(m, (-3, 50), (-3, 38), 0, 5.2, scuro=.10)
    muro(m, (3, 38), (3, 50), 0, 5.2, scuro=.10); volta(m, -3, 3, 38, 50, 5.1, 1.6); muro(m, (3, 48.6), (-3, 48.6), 0, 6.8, tinta=.36)
    muro(m, (-3.1, 38.12), (3.1, 38.12), 4.5, 6.9, tinta=.36); muro(m, (-3.1, 38.12), (-2.7, 38.12), 0, 4.5, tinta=.36); muro(m, (2.7, 38.12), (3.1, 38.12), 0, 4.5, tinta=.36)   # il muro del portale visto da chi scende
    for s in (-1, 1): m.blocco(s*1.55-.32, 2.6, 48.2, s*1.55+.32, 5.4, 48.7, tinta=.48, smusso=.05); m.riquadro((s*.02 if s < 0 else 1.25, 3, 48.42), (-1.25 if s < 0 else .02, 3, 48.42), (-1.25 if s < 0 else .02, 5.2, 48.42), (s*.02 if s < 0 else 1.25, 5.2, 48.42), strato='sasso', tinta=.22)
    m.blocco(-2, 5.3, 48.1, 2, 5.8, 48.75, tinta=.46, smusso=.06); sole(m, (0, 6.1, 48.5), (0, 0, -1), .5, .6)
    for s in (-1, 1):
        for i, z in enumerate((45.6, 42.4)): loculo(m, (s*2.99, (z-39.2)*.36+1.25, z+s*.6), 90*(-1 if s > 0 else 1), 1.2, .62, .5, 300+i+10*s, ('candele', 'teschi')[i])
    candele(m, -2.62, 0, 39.05, 30, 1.25, True); candele(m, 2.66, 0, 38.75, 120, 1.0); posto(m, 'urna', 2.55, 0, 39.45, 10, 1.0); [LUCI.append(['scala', s*2.3, round((z-39.2)*.36+1.5, 2), z+s*.6+.6]) for s, z in ((-1, 45.6), (1, 45.6))]
    macerie(m, -2.3, 39.4, 7, 21, .6); radici(m, [(2.9, 5.6, 45.6), (2.3, 6.25, 44.2), (.9, 6.6, 42.8), (-.6, 6.6, 41.4), (-2.2, 6.1, 40.4)], 5, .11, 6, 1.5); return m
def cripta_ossari():
    m = nuova(202); m.sala = 'ossari'; H = 4.5; tipi = ('ossa', 'teschi', 'resti', 'candele', 'teschi', 'urne', 'ossa'); B = []; W = 26.
    posti = [(i*2.35+1.15+(i//3)*.75, i) for i in range(9)]
    for i0, y in ((0, .95), (1, 2.35)): B += [(x, x+1.75, y, y+.95) for x, i in posti]
    muro(m, (-12, 38), (-12, 12), 0, 6.65, corso=.475, buchi=B, scuro=.12); muro(m, (12, 12), (12, 38), 0, 6.65, corso=.475, buchi=B, scuro=.12)
    for riga, y in ((0, .95), (1, 2.375)):
        for x, i in posti: loculo(m, (-11.99, y, 38-x), 90, 1.75, .95, .62, 400+i+20*riga, tipi[(i*3+riga*2+i//2) % 7]); loculo(m, (11.99, y, 12+x), -90, 1.75, .95, .62, 440+i+20*riga, tipi[(i*3+riga*4+1+i//3) % 7])
    muro(m, (-2.8, 38), (-12, 38), 0, 5.0); muro(m, (12, 38), (2.8, 38), 0, 5.0); muro(m, (-12, 12), (-2.8, 12), 0, 5.0); muro(m, (2.8, 12), (12, 12), 0, 5.0)
    muro(m, (2.8, 38), (-2.8, 38), 4.3, 5.0, tinta=.36); muro(m, (-2.8, 12), (2.8, 12), 4.3, 5.0, tinta=.36)
    for a, b in (((12, 38), (-12, 38)), ((-12, 12), (12, 12))): muro(m, a, b, H+.5, 8.0, tinta=.38)
    varco(m, 11.9, 4.4, 1); varco(m, 38.1, 4.4, -1)
    pavimento(m, -12, 12, 12, 38)
    for x in (-6, 6):
        for z in (33, 25, 17): pilastro(m, x, z, .85, H)
        for z0, z1 in ((33, 25), (25, 17)): arco(m, (x, (z0+z1)/2), (0, 1), 3.05, H-1.35, 1.05, .5, .47, 15); timpano(m, (x, (z0+z1)/2), (0, 1), 3.5, H-1.35, 6.5, 4, .95)
        for z, zz in ((35.5, 38), (14.5, 12)): m.blocco(x-.5, H-.02, min(z-1.7, zz), x+.5, 6.5, max(z+1.7, zz), tinta=.42, smusso=.04)
        for z in (33, 25, 17): m.blocco(min(x*2, x), H-.02, z-.42, max(x*2, x), H+.42, z+.42, tinta=.44, smusso=.05)
        X0, X1 = (-12, -6.4) if x < 0 else (6.4, 12)
        for k in range(9): z0 = 12+26*k/9; m.riquadro((X0, 6.42, z0), (X1, 6.42, z0), (X1, 6.42, z0+26/9), (X0, 6.42, z0+26/9), strato='pietra', tinta=.30+m.r.uniform(-.05, .05), seg=(2, 3))
    volta(m, -6.4, 6.4, 12, 38, H+.9, 2.3)
    for z in (33, 25, 17):                                                                              # costoloni della volta
        a = np.linspace(0, PI, 7 if L1 else 13); V = [A3(-6.0*np.cos(q), H+.75+2.25*np.sin(q), z) for q in a]; m.spazza(V, [(-.38, -.12), (.38, -.12), (.38, .30), (-.38, .30)], 'sasso', tinta=.45, uvs=(.5, .5), tappi=False, su=(0, 0, 1)) if False else [m.trave(V[i], V[i+1], .76, .42, su=unit(A3(0, H, z)-V[i]), strato='sasso', smusso=.12, tinta=m.var(.06), passo=9) for i in range(len(V)-1)]
    for i, (x, z) in enumerate(((-9.2, 29), (9.2, 29), (-9.2, 21), (9.2, 21))): sarcofago(m, x, z, 0, 60+i, i in (1, 2))
    for i, (x, z) in enumerate(((-4.1, 33), (4.1, 33), (-4.1, 17), (4.1, 17), (-9.4, 25), (9.4, 25))): braciere(m, x, 0, z, i)
    for i, (x, z, q) in enumerate(((-4.6, 28.6, 9), (3.4, 35.6, 8), (4.7, 20.6, 10), (-3.8, 14.2, 9), (10.9, 23.4, 8), (-10.9, 26.8, 6))): macerie(m, x, z, q, 80+i, 1.0)
    r = np.random.default_rng(9)
    for k in range(26 if not L1 else 8):
        x, z = r.choice([-1, 1])*r.uniform(3.6, 11), r.uniform(13, 37); (posto(m, 'teschio', x, .0, z, r.uniform(0, 360), 1.05, r.uniform(-25, 5), r.uniform(-30, 30)) if k % 3 == 0 else lungo(m, (x, .035, z), (r.uniform(-1, 1), .02, r.uniform(-1, 1)), r.uniform(.3, .48), .024, r.uniform(.55, .85)))
    vo = lambda x: H+.9+2.3*np.sqrt(max(0, 1-(x/6.4)**2))-.10                                          # la pelle della volta: le radici ci corrono sotto
    radici(m, [(.4, vo(.4)+.3, 30.6), (-.9, vo(.9)-.06, 29.6), (-2.6, vo(2.6)-.05, 29.4), (-4.1, vo(4.1)-.03, 28.6), (-5.2, vo(5.2), 28.9)], 3, .16, 9, 1.7); radici(m, [(1.0, vo(1)+.3, 18.6), (2.4, vo(2.4)-.05, 19.6), (3.9, vo(3.9)-.05, 20.2), (5.1, vo(5.1), 21.2)], 4, .13, 7, 1.4)
    radici(m, [(11.9, 6.3, 35.2), (11.86, 4.9, 34.9), (11.84, 4.0, 35.5), (11.86, 3.6, 36.4)], 14, .10, 4, .8)
    for z in (29, 21): corona(m, 0, 5.15, z, .82, vo(0))
    for s in (-1, 1): catena(m, (s*5.5, 5.35, 33), (s*5.5, 5.35, 25), 1.1) if s > 0 else catena(m, (s*5.5, 5.35, 25), (s*5.5, 5.35, 17), 1.25); catena(m, (s*5.35, 5.6, 25), (s*5.35, 3.5, 25)); drappo(m, s*7.4, 4.75, 12.10, 0, 1.35, 3.0, 61+s); drappo(m, s*7.4, 4.75, 37.90, 180, 1.35, 3.2, 65+s)
    for s in (-1, 1):
        for z, d in ((33, 1), (25, -1), (17, 1)): tela(m, (s*6.85, 4.45, z+d*.46), (s*8.9, 4.5, z+d*.46), (s*6.85, 3.3, z+d*.46)); tela(m, (s*11.98, 4.45, z-d*.46), (s*10.7, 4.45, z-d*.46), (s*11.98, 3.35, z-d*.9))
        tela(m, (s*11.98, 4.9, 37.98), (s*10.2, 4.9, 37.98), (s*11.98, 3.4, 37.2)); tela(m, (s*11.98, 4.9, 12.02), (s*11.98, 4.8, 13.9), (s*10.9, 3.6, 12.02)); tela(m, (s*5.98, 4.0, 25+s*3.9), (s*5.98, 4.45, 25+s*1.9), (s*5.98, 2.9, 25+s*4.0))
    for i, (n, x, z, k) in enumerate((('urna', -11.45, 37.3, 1.15), ('urna_rotta', -10.7, 37.45, 1.05), ('urna', 11.45, 37.35, 1.05), ('urna', -11.5, 12.6, 1.1), ('urna', -10.8, 12.5, .85), ('urna_rotta', 11.35, 12.7, 1.15), ('urna', 11.55, 13.5, .95), ('urna', -9.75, 30.6, .8), ('urna_rotta', 9.7, 30.65, .85), ('urna', 9.75, 19.35, .85))): posto(m, n, x, 0, z, i*77, k)
    candele(m, -8.65, 0, 30.62, 20, 1.2, True); candele(m, 8.75, 0, 22.62, 80, 1.2, True); candele(m, -11.55, 0, 13.4, 160, 1.1, True); candele(m, 10.7, 0, 37.5, 200, 1.1, True); return m
def passaggio(m, z0, z1):
    muro(m, (-2.4, z1), (-2.4, z0), 0, 3.0, scuro=.08); muro(m, (2.4, z0), (2.4, z1), 0, 3.0, scuro=.08); volta(m, -2.4, 2.4, z0, z1, 2.95, 1.35, spicchi=7); pavimento(m, -2.4, 2.4, z0, z1)
def cripta_passaggi():
    m = nuova(203); m.sala = 'passaggi'; passaggio(m, 6.2, 12); passaggio(m, -21, -14.6); macerie(m, -1.8, 9.2, 6, 31, .5); macerie(m, 1.9, -18, 6, 32, .5); return m
def cripta_custode():
    m = nuova(204); m.sala = 'custode'; C = A3(0, 0, -4); R = 11.; H = 5.0; n = 32; P = [C+A3(np.sin(k/n*2*PI)*R, 0, np.cos(k/n*2*PI)*R) for k in range(n+1)]; nic = (4, 12, 20, 28)
    for k in range(n):
        a, b = P[k], P[k+1]; mid = (a+b)/2                                                                # si gira guardando dentro: b a sinistra
        if abs(mid[0]) < 2.2: muro(m, (b[0], b[2]), (a[0], a[2]), 4.3, H+.3, tinta=.38); continue
        if k in [q-1 for q in nic]+list(nic): muro(m, (b[0], b[2]), (a[0], a[2]), 4.35, H+.3, tinta=.38); continue
        muro(m, (b[0], b[2]), (a[0], a[2]), 0, H+.3, corso=.6, scuro=.12)
    for q in nic:                                                                                         # quattro nicchie con i guardiani di pietra
        a = q/n*2*PI; d = A3(np.sin(a), 0, np.cos(a)); t = A3(np.cos(a), 0, -np.sin(a)); w = 2*R*np.sin(PI/n)*1.0; A, B = C+d*R*.985-t*w, C+d*R*.985+t*w; A2, B2 = A+d*1.5, B+d*1.5
        muro(m, (B2[0], B2[2]), (A2[0], A2[2]), 0, 4.5, tinta=.14); muro(m, (B[0], B[2]), (B2[0], B2[2]), 0, 4.5, tinta=.20); muro(m, (A2[0], A2[2]), (A[0], A[2]), 0, 4.5, tinta=.20); g = np.degrees(a)+180; Av, Bv = A-d*.45-t*.1, B-d*.45+t*.1; [m.riquadro(*[q+A3(0, h, 0) for q in o], strato='sasso', tinta=ti, doppio=True) for h, o, ti in ((4.44, (A2, B2, Bv, Av), .15), (.012, (Av, Bv, B2, A2), .34))]
        custode_di_pietra(m, *(C+d*(R+.62))[[0, 2]], g, 3.15, 'b' if q == 20 else 'a'); tela(m, B2+A3(0, 4.3, 0)-d*.05, B2+A3(0, 4.3, 0)-t*1.5-d*.05, B2+A3(0, 2.9, 0)-d*.5); [candele(m, *(C+d*(R+.16)+t*s*1.42)*np.array([1, 0, 1]), g+s*40, 1.15, s > 0) for s in (-1, 1)]; arco(m, (C+d*R*.985)[[0, 2]], (t[0], t[2]), w*.96, 2.35, .7, .42, .48, 11)
    for k in range(8):                                                                                    # mezze colonne e costoloni che salgono all'occhio
        a = (k+.5)/8*2*PI; d = A3(np.sin(a), 0, np.cos(a)); c = C+d*(R-.25); pilastro(m, c[0], c[2], .52, H+.2, .46, False, np.degrees(a)); V = [C+d*(R-.45)*np.cos(t)+A3(0, H+.2+4.1*np.sin(t), 0) for t in np.linspace(0, 1.36, 5 if L1 else 9)]
        [m.trave(V[i], V[i+1], .52, .40, su=unit(C+A3(0, H, 0)-V[i]), strato='sasso', smusso=.15, tinta=m.var(.06), passo=9) for i in range(len(V)-1)]
    ng, nh = (16, 4) if L1 else (32, 8)                                                                   # cupola a conci, aperta in cima
    for j in range(nh):
        t0, t1 = 1.36*j/nh, 1.36*(j+1)/nh
        for i in range(ng):
            a0, a1 = (i+.5*(j % 2))/ng*2*PI, (i+1+.5*(j % 2))/ng*2*PI; q = lambda a, t: C+A3(np.sin(a), 0, np.cos(a))*R*np.cos(t)+A3(0, H+.25+4.25*np.sin(t), 0); A, B, D, E = q(a1, t0), q(a0, t0), q(a0, t1), q(a1, t1); ce = (A+B+D+E)/4; nn = unit(C+A3(0, H, 0)-ce)*m.r.uniform(-.03, .03); K = .96 if not L1 else 1; m.riquadro(*[ce+(p-ce)*K+nn for p in (A, B, D, E)], strato='sasso', tinta=np.clip(.33+m.r.uniform(-.09, .08), 0, 1)); L1 or m.riquadro(*[ce+(p-ce)*1.02-unit(C+A3(0, H, 0)-ce)*.07 for p in (A, B, D, E)], strato='sasso', tinta=.05)
    r1 = R*np.cos(1.36); m.tornio([(r1+.35, H+4.38), (r1-.05, H+4.30), (r1-.05, H+4.9), (r1-.02, H+6.6)], 12 if L1 else 24, 'sasso', C, .5, (8, .5), tappo=False)
    dentro = lambda x, z, a, b: np.hypot(x, z+4) < R+.9; pavimento(m, -11.5, 11.5, -15.5, 7.5, dentro=dentro, tinta=.40)
    m.tornio([(5.3, .0), (5.3, .055), (4.85, .06), (4.85, .0)], 24 if L1 else 48, 'sasso', C, .56, (24, .5), tappo=False); m.tornio([(2.0, .0), (2.0, .055), (1.7, .06), (1.7, .0)], 16 if L1 else 32, 'sasso', C, .56, (10, .5), tappo=False)
    varco(m, 6.75, 4.4, -1); varco(m, -14.7, 4.4, 1)
    for i, (x, z) in enumerate(((-7, 2.6), (7, 2.6), (-7, -10.6), (7, -10.6))): braciere(m, x, 0, z, i+4)
    for i, (x, z, q) in enumerate(((-9.4, -4.6, 8), (8.6, -1.6, 7), (3.6, 5.2, 6), (-3.4, -13.2, 7))): macerie(m, x, z, q, 120+i, .8)
    cu = lambda a, t: C+A3(np.sin(a), 0, np.cos(a))*(R*np.cos(t)-.15)+A3(0, H+.2+4.15*np.sin(t), 0)      # la pelle della cupola: le radici scendono dall'occhio
    radici(m, [C+A3(1.6, H+5.4, .3)]+[cu(1.35+.5*np.sin(t*2), t) for t in (1.30, 1.08, .85, .62, .42)], 7, .17, 9, 1.9); radici(m, [C+A3(-1.6, H+5.2, -.5)]+[cu(4.25-.4*np.sin(t*3), t) for t in (1.28, 1.05, .82)], 8, .14, 7, 2.2); radici(m, [C+A3(.2, H+5.3, -1.7)]+[cu(3.3, t) for t in (1.25, 1.12)], 9, .10, 5, 2.6)
    for k in (0, 3, 4, 7): a = (k+.5)/8*2*PI; d = A3(np.sin(a), 0, np.cos(a)); c = C+d*(R-.80); drappo(m, c[0], H-.55, c[2], np.degrees(a)+180, .72, 2.5+.3*(k % 2), 90+k)
    for a in (.62, 2.2, 3.85, 5.5): q = C+A3(np.sin(a), 0, np.cos(a))*5.6; catena(m, q+A3(0, H+3.55, 0), q+A3(0, H+3.55-2.3-.5*np.sin(a*5), 0))
    for i, (a, n, k) in enumerate(((.52, 'urna', 1.05), (.60, 'urna_rotta', .9), (1.86, 'urna', .95), (2.66, 'urna_rotta', 1.05), (3.62, 'urna', 1.1), (4.42, 'urna', .85), (5.60, 'urna_rotta', 1.))): q = C+A3(np.sin(a), 0, np.cos(a))*10.42; posto(m, n, q[0], 0, q[2], i*71, k)
    return m
def cripta_trono():
    m = nuova(205); m.sala = 'trono'; H = 8.6; X = 15.; Z0, Z1 = -53., -21.
    Q = 8.6/11; bl = [(a, a+2.2, k*Q, (k+1)*Q) for a in (4.2, 12.0, 19.6) for k in (1, 3)]
    muro(m, (-X, Z1), (-X, Z0), 0, H, corso=.80, lungo=1.7, buchi=bl, scuro=.14); muro(m, (X, Z0), (X, Z1), 0, H, corso=.80, lungo=1.7, buchi=[(32-b, 32-a, u, v) for a, b, u, v in bl], scuro=.14)
    for i, (a, b, u, v) in enumerate(bl): loculo(m, (-X+.01, u, Z1-a), 90, 2.2, Q, .62, 500+i, ('teschi', 'ossa', 'candele', 'resti', 'urne', 'teschi')[i % 6]); loculo(m, (X-.01, u, Z1-b), -90, 2.2, Q, .62, 520+i, ('ossa', 'candele', 'teschi', 'urne', 'teschi', 'resti')[i % 6])
    muro(m, (X, Z1), (2.8, Z1), 0, H, corso=.8, lungo=1.7); muro(m, (-2.8, Z1), (-X, Z1), 0, H, corso=.8, lungo=1.7); muro(m, (2.8, Z1), (-2.8, Z1), 4.4, H, corso=.8); NI = [(15+s*11.4-1.45, 15+s*11.4+1.45, 0, 4.78) for s in (-1, 1)]; muro(m, (-X, Z0), (X, Z0), 0, H, corso=.8, lungo=1.7, scuro=.10, buchi=NI)
    muro(m, (X, Z1), (-X, Z1), H, 14, corso=.9, lungo=2, tinta=.32); muro(m, (-X, Z0), (X, Z0), H, 14, corso=.9, lungo=2, tinta=.32); varco(m, -21.1, 4.4, -1)
    pavimento(m, -X, X, Z0, Z1, passo=1.9)
    for s in (-1, 1):
        x = s*8.6
        for z in (-28.5, -36, -43.5): pilastro(m, x, z, 1.25, 7.4, .46)
        for z0, z1 in ((-28.5, -36), (-36, -43.5)): arco(m, (x, (z0+z1)/2), (0, 1), 2.5, 7.35, 1.5, .55, .48, 15); timpano(m, (x, (z0+z1)/2), (0, 1), 3.0, 7.35, 11.0, 3.75, 1.35)
        for z, zz in ((-24.75, Z1), (-48.25, Z0)): arco(m, (x, z), (0, 1), 2.5, 7.35, 1.5, .55, .48, 15); timpano(m, (x, z), (0, 1), 3.0, 7.35, 11.0, 3.75 if zz == Z1 else 4.75, 1.35)
        for z in (-28.5, -36, -43.5): arco(m, (s*11.9, z), (1, 0), 2.6, 7.35, 1.1, .5, .46, 11)
        X0, X1 = (-X, -7.9) if s < 0 else (7.9, X)
        for k in range(10): z0 = Z0+3.2*k; m.riquadro((X0, 10.4, z0), (X1, 10.4, z0), (X1, 10.4, z0+3.2), (X0, 10.4, z0+3.2), strato='pietra', tinta=.24+m.r.uniform(-.04, .04), seg=(1, 2))
        muro(m, (s*X, Z1) if s < 0 else (s*X, Z0), (s*X, Z0) if s < 0 else (s*X, Z1), H, 10.5, corso=.95, lungo=2.2, tinta=.28)
    volta(m, -7.95, 7.95, Z0, Z1, 10.9, 2.9, lungo=2.2, spicchi=13)
    for z in (-28.5, -36, -43.5):
        a = np.linspace(0, PI, 7 if L1 else 15); V = [A3(-7.6*np.cos(q), 10.7+2.8*np.sin(q), z) for q in a]; [m.trave(V[i], V[i+1], 1.0, .55, su=unit(A3(0, 10, z)-V[i]), strato='sasso', smusso=.12, tinta=m.var(.06), passo=9) for i in range(len(V)-1)]
    c = A3(0, 0, -49.2)                                                                                   # il rialzo: quattro gradini ovali
    for i in range(4): r = 8.3-.62*i; h = .30*(i+1); m.tornio([(r+.03, h-.34), (r+.02, h-.06), (r-.04, h), (r-.75, h+.004)], 20 if L1 else 48, 'sasso', c, .44+.03*i, (26, .5), scala=(1/.82, 1), tappo=False)
    m.tornio([(5.8, 1.2), (3, 1.203), (0, 1.205)], 20 if L1 else 48, 'lastre', c, .48, (9, .33), scala=(1/.82, 1), tappo=False)
    posto(m, 'trono', 0, 1.2, -50.0)
    for s in (-1, 1): candele(m, s*2.2, 1.2, -52.4, s*30, 1.5, True); candele(m, s*3.0, 1.2, -52.5, s*70, 1.15); posto(m, 'urna', s*4.0, 1.2, -52.5, 40*s, 1.1)
    for i, (x, y, z) in enumerate(((-5, 0, -23.6), (5, 0, -23.6), (-5, 0, -34.5), (5, 0, -34.5), (-6.2, 1.2, -46.6), (6.2, 1.2, -46.6))): braciere(m, x, y, z, i+9)
    for i, (x, z) in enumerate(((-11.9, -32.2), (11.9, -32.2), (-11.9, -39.8), (11.9, -39.8))): sarcofago(m, x, z, 0, 70+i, i == 3)
    for s in (-1, 1):                                                                                     # due nicchie nel muro di fondo: i guardiani del re stanno nel muro, non in mezzo alla sala
        x = s*11.4; a, b, f = x-1.45, x+1.45, Z0-1.75; muro(m, (a, f), (b, f), 0, 4.8, corso=.8, tinta=.14); muro(m, (a, Z0), (a, f), 0, 4.8, corso=.8, tinta=.28); muro(m, (b, f), (b, Z0), 0, 4.8, corso=.8, tinta=.28); m.riquadro((a, 4.78, f), (b, 4.78, f), (b, 4.78, Z0), (a, 4.78, Z0), strato='sasso', tinta=.12); m.riquadro((a, .012, Z0+.05), (b, .012, Z0+.05), (b, .012, f), (a, .012, f), strato='sasso', tinta=.34)
        arco(m, (x, Z0), (1, 0), 1.45, 3.33, .5, .46, .48, 11); timpano(m, (x, Z0-.02), (1, 0), 1.86, 3.33, 5.0, 1.88, .12, .36); custode_di_pietra(m, x, Z0-.78, 0, 3.75); candele(m, x+s*1.12, 0, Z0-.2, 30, 1.3, True); candele(m, x-s*1.15, 0, Z0-.1, 130, 1.0); posto(m, 'urna', s*13.9, 0, -52.5, 20, 1.2); posto(m, 'urna_rotta', s*14.4, 0, -51.7, 200, 1.1); posto(m, 'urna', s*14.45, 0, -22.0, 90, 1.1); posto(m, 'urna_rotta', s*13.7, 0, -21.6, 160, 1.15)
        tela(m, (s*12.8, 4.7, Z0-1.0), (s*11.4, 4.72, Z0-1.0), (s*12.82, 3.2, Z0-.4)); tela(m, (s*14.98, 7.2, Z1-.05), (s*12.6, 7.4, Z1-.05), (s*14.98, 4.9, Z1-1.2)); tela(m, (s*9.95, 7.2, -36.5), (s*12.4, 7.35, -36.5), (s*9.9, 5.7, -36.4)); tela(m, (s*14.98, 8.4, Z0+.05), (s*14.98, 8.3, Z0+2.6), (s*13.2, 6.6, Z0+.05))
        for z in (-32.2, -39.8): posto(m, 'urna', s*(12.35), 0, z-1.62, z*9, .85); candele(m, s*11.45, 0, z+1.60, z*5, 1.2, z < -35)
    for i, (x, z, q) in enumerate(((-6.4, -30, 9), (10.8, -25, 9), (6.2, -40.6, 8), (-13.4, -46, 10), (13.2, -36, 7), (2.8, -26.4, 5))): macerie(m, x, z, q, 150+i, 1.1)
    r = np.random.default_rng(19)
    for k in range(20 if not L1 else 6): x, z = r.choice([-1, 1])*r.uniform(5.6, 14), r.uniform(-46, -22.5); (posto(m, 'teschio', x, .0, z, r.uniform(0, 360), 1.05, r.uniform(-25, 5), r.uniform(-30, 30)) if k % 3 == 0 else lungo(m, (x, .035, z), (r.uniform(-1, 1), .02, r.uniform(-1, 1)), r.uniform(.3, .48), .024, r.uniform(.55, .85)))
    for s in (-1, 1):
        for i, z in enumerate((-28.5, -36, -43.5)): drappo(m, s*7.42, 6.7, z, -90*s, 1.05, 3.1+.3*(i % 2), 30+i+7*s)
        drappo(m, s*4.3, 7.9, Z0+.06, 0, 1.7, 5.2, 41+s)
    vo = lambda x: 10.9+2.9*np.sqrt(max(0, 1-(x/7.95)**2))-.12
    radici(m, [(-1.2, vo(1.2)+.3, -31), (-3.0, vo(3), -32.2), (-4.9, vo(4.9), -31.6), (-6.5, vo(6.5), -32.9), (-7.4, 11.2, -33.6)], 13, .22, 11, 2.6); radici(m, [(2.4, vo(2.4)+.3, -40.6), (4.2, vo(4.2), -39.6), (5.8, vo(5.8), -40.4), (7.0, vo(7), -39.4)], 15, .18, 9, 2.4); radici(m, [(-14.9, 9.8, -46), (-14.86, 8.2, -45.6), (-14.84, 6.6, -46.4), (-14.86, 5.4, -46.1)], 16, .15, 6, 1.2)
    for z in (-32.2, -40.): corona(m, 0, 6.9, z, 1.25, vo(0))
    for s in (-1, 1): catena(m, (s*7.7, 8.3, -28.5), (s*7.7, 8.3, -36), 1.5); catena(m, (s*7.7, 8.3, -36), (s*7.7, 8.3, -43.5), 1.7); catena(m, (s*2.6, 12.6, -47.2), (s*2.6, 7.4, -47.2))
    return m

def cripta_sigillo():
    """La lastra che chiude un passaggio: porta ad arco di pietra, bordata, con il sole antico nel mezzo e otto raggi incisi. Base in (0,0,0), larga come il varco; scende nel pavimento."""
    m = nuova(206); m.sala = 'sigillo'; n = 10 if L1 else 24; a = np.linspace(0, PI, n+1); bordo = [A3(-1.99, 0, 0)]+[A3(-1.99*np.cos(q), 2+1.99*np.sin(q), 0) for q in a]+[A3(1.99, 0, 0)]
    for s in (1, -1):
        P = np.array([A3(0, 1.9, s*.20)]+[b*A3(.99, .995, 1)+A3(0, 0, s*.20) for b in bordo]); m.grezzo(P, np.stack([P[:, 0]*.5, -P[:, 1]*.5], -1), [[0, k+1, k] if s > 0 else [0, k, k+1] for k in range(1, len(P)-1)]+[[0, 1, len(P)-1] if s > 0 else [0, len(P)-1, 1]], 'sasso', .40); sole(m, (0, 2.05, s*.20), (0, 0, s), .98, .58)
        for k in range(8): q = k*PI/4+PI/8; d = A3(np.cos(q), np.sin(q), 0); o = A3(0, 2.05, s*.23); m.trave(o+d*1.18, o+d*(1.62 if k in (0, 3, 4, 7) else 1.72), .16, .07, su=(0, 0, 1), strato='sasso', tinta=.52, smusso=.3)
    m.spazza(bordo, [(-.27, -.16), (.27, -.16), (.27, .02), (-.27, .02)], 'sasso', su=(0, 0, 1), tinta=.50, uvs=(.5, .5)) if False else [m.trave(bordo[i]*A3(.955, .98, 1), bordo[i+1]*A3(.955, .98, 1), .54, .22, su=unit(A3(0, 1.9, 0)-(bordo[i]+bordo[i+1])/2), strato='sasso', smusso=.2, tinta=m.var(.06), passo=9) for i in range(len(bordo)-1)]
    return m

TUTTE = dict(cripta_scala=cripta_scala, cripta_ossari=cripta_ossari, cripta_passaggi=cripta_passaggi, cripta_custode=cripta_custode, cripta_trono=cripta_trono, cripta_sigillo=cripta_sigillo)
def con_lastre(o, m):
    """A ogni concio la sua misura: mezza larghezza e mezza altezza con il segno dell'angolo (_LASTRA). Il materiale ci disegna spigoli mangiati, crepe e polvere negli angoli."""
    v = np.zeros((m.n, 2), 'f4')
    for a, q in m.lastre: v[a:a+len(q)] = q
    c = o.data.attributes.new('_lastra', 'FLOAT2', 'POINT'); c.data.foreach_set('vector', v.ravel()); return o
if __name__ == '__main__':
    import bpy, json; [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; f = []
    for n in SOLO or TUTTE: m = TUTTE[n](); f.append(con_lastre(in_blender(m, n, ao_dist=1.9, campioni=8 if L1 else 24, suolo=False, minimo=.10), m))
    esporta(f, sys.argv[1])
    if not SOLO and not L1: open(os.path.join(QUI, '../../../apps/client/src/mondo/cripta-posti.json'), 'w').write('{"pezzi":[\n'+',\n'.join(json.dumps(p) for p in POSTI)+'\n],\n"luci":'+json.dumps(LUCI)+',\n"tele":'+json.dumps(TELE)+'}\n')
