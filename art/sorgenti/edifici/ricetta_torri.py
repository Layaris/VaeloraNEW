"""Pezzi del Campo delle Tre Torri (docs/11.4): le tre torri, ognuna con la sua faccia, i muri antichi in rovina, i campi delle due squadre e quello che una battaglia lascia per terra.
Uso: python ricetta_torri.py <uscita.glb> [nomi...]. Segno 2 = pietra chiara e oro (Alba), 3 = ardesia e argento (Vespro), 1 = bronzo e terra (Guado): li legge materiali.ts.
Le torri fermano chi cammina a 2,1 m dal centro: sotto i 2,2 m di quota niente esce più di così, a parte gli spigoli."""
import sys, os; sys.dont_write_bytecode = True
QUI = os.path.dirname(os.path.abspath(__file__)); FILE, NOMI = sys.argv[1], sys.argv[2:]; sys.argv = sys.argv[:2]
for d in ('../comune', '../natura', '.'): sys.path.insert(0, os.path.join(QUI, d))
from ricetta_natura import *
import ricetta_borgo as RB
from ricetta_borgo import nuova, pietrone, telo, cassa, botte
O8 = np.pi/8; CHIARA, ARDESIA, BRONZO = 2/255, 3/255, 1/255

def cerchio(n, r, giro=0.): a = np.linspace(0, 2*np.pi, n+1)[:-1]+giro; return np.stack([r*np.cos(a), r*np.sin(a)], -1)
def tondo(m, r, z, spess, tinta, vento, raggi=0, foro=0., lung=.45):
    """Disco di metallo in piedi, faccia +Z, con i raggi se è un sole."""
    n = 24; c = cerchio(n, r); m.grezzo(np.stack([c[:, 0], c[:, 1], np.full(n, z+spess)], -1), np.stack([(.5+.47*c[:, 0]/r)/4, (2.5-.47*c[:, 1]/r)/4], -1), [[0, k, k+1] for k in range(1, n-1)], 'dettagli', tinta, vento)
    a = np.linspace(0, 2*np.pi, n+1); B = np.stack([np.stack([k*r*np.cos(a), k*r*np.sin(a), np.full(n+1, q)], -1) for k, q in ((1.07, z), (1.07, z+spess*.6), (1.0, z+spess))]); m.rete(B, np.stack([np.stack([.30+.1*np.sin(a), .55+0*a+.02*k], -1) for k in range(3)]), 'dettagli', tinta*.8, vento)
    for k in range(raggi):
        t = k*2*np.pi/raggi; d = A3(np.cos(t), np.sin(t), 0); s = A3(-np.sin(t), np.cos(t), 0); l = lung*(1. if k % 2 == 0 else .62); P = [d*r*1.10-s*r*.13, d*r*1.10+s*r*.13, d*(r*1.10+l*r), d*r*1.12]; P = [p+A3(0, 0, z+(.02 if i < 3 else spess*1.1)) for i, p in enumerate(P)]
        m.grezzo(P, np.array([(.30, .60), (.34, .60), (.32, .70), (.32, .62)]), [[0, 3, 2], [3, 1, 2]], 'dettagli', tinta, vento)
def giri(m, n, f, da=0.):
    for k in range(n): m.spingi(0, 0, 0, da+k*360/n); f(k); m.togli()
def braciere(m, y, r, tinta, vento, lati=12):
    """Coppa di metallo larga, con le braci accese dentro. Il fuoco vero lo mette il gioco."""
    m.tornio([(r*.42, y), (r*.30, y+r*.18), (r*.38, y+r*.36), (r*.86, y+r*.66), (r*1.04, y+r*.92), (r*1.0, y+r*.98), (r*.86, y+r*.86)], lati, 'dettagli', tinta=tinta, cella=(1, 2), uvs=(4, 1), tappo=False, vento=vento); m.tornio([(r*.88, y+r*.80), (r*.5, y+r*.92), (0, y+r*.98)], 9, 'dettagli', tinta=.4, cella=(1, 2), vento=.62, tappo=False)

# ------------------------------------------------------------------ ALBA: pietra chiara e oro, quadrata, tetto con le corna e il sole in cima
def torre_alba():
    m = nuova(201); L = lambda y: 1.70-.075*(y-.9); T = lambda a=.05: m.r.uniform(.50-a, .50+a)
    m.tornio([(2.62, -1.), (2.62, .18), (2.54, .30)], 8, 'pietra', tinta=.42, uvs=(8, .5), giro=O8, vento=CHIARA); m.tornio([(2.44, .28), (2.42, .74), (2.32, .86)], 8, 'pietra', tinta=.48, uvs=(7.5, .5), giro=O8, vento=CHIARA)
    def lato(k):
        z0, z1 = L(.8), L(6.7); m.rete([[(-z0, .8, z0), (0, .8, z0), (z0, .8, z0)], [(-L(3.5), 3.5, L(3.5)), (0, 3.5, L(3.5)), (L(3.5), 3.5, L(3.5))], [(-z1, 6.7, z1), (0, 6.7, z1), (z1, 6.7, z1)]], [[(k*.37+q*1.6, -y*.5) for q in (0, .5, 1)] for y in (.8, 3.5, 6.7)], 'pietra', .52, CHIARA)
        for y, h, d in ((3.78, .20, .13), (5.92, .22, .16)): m.blocco(-L(y)-d, y, L(y)-.05, L(y)+d, y+h, L(y)+d, 'sasso', tinta=.60, smusso=.05); m.Q[-1][:, 1] = CHIARA
        for i in range(8):                                                             # cantonali: conci sporgenti, lunghi e corti
            y = .86+i*.36; w = .52 if i % 2 else .34; a = L(y); n0 = len(m.P); m.blocco(-a-.055, y, a-w, -a+w*.9, y+.34, a+.055, 'sasso', tinta=T(.09)+.06, smusso=.05); [q.__setitem__((slice(None), 1), CHIARA) for q in m.Q[n0:]]
        for i in range(5): y = 4.02+i*.37; w = .46 if i % 2 else .30; a = L(y); n0 = len(m.P); m.blocco(-a-.05, y, a-w, -a+w*.9, y+.35, a+.05, 'sasso', tinta=T(.09)+.06, smusso=.05); [q.__setitem__((slice(None), 1), CHIARA) for q in m.Q[n0:]]
        m.spingi(0, 4.92, L(4.9)-.02); tondo(m, .50, .05, .09, .80, CHIARA, 12, lung=.55); m.togli()
        for i in range(5):                                                             # mensole di pietra sotto il ballatoio
            x = -1.30+i*.65; n0 = len(m.P); m.blocco(x-.13, 6.08, 1.15, x+.13, 6.40, 1.66, 'sasso', tinta=.50, smusso=.02); m.blocco(x-.13, 6.36, 1.15, x+.13, 6.66, 1.98, 'sasso', tinta=.54, smusso=.02); [q.__setitem__((slice(None), 1), CHIARA) for q in m.Q[n0:]]
        for i in range(4): x = -1.95+i*1.30; n0 = len(m.P); m.blocco(x-.31, 6.94, 1.86, x+.31, 7.62, 2.16, 'sasso', tinta=T()+.05, smusso=.06); [q.__setitem__((slice(None), 1), CHIARA) for q in m.Q[n0:]]
        n0 = len(m.P); m.blocco(-2.16, 6.90, 1.90, 2.16, 7.24, 2.12, 'sasso', tinta=.50, smusso=.03); m.blocco(1.32, 7.2, 1.32, 1.80, 7.5, 1.80, 'sasso', tinta=.55, smusso=.06); [q.__setitem__((slice(None), 1), CHIARA) for q in m.Q[n0:]]
        m.tornio([(.17, 7.48), (.185, 7.60), (.15, 7.70), (.14, 10.25)], 10, 'legno', (1.56, 0, 1.56), .46, tappo=False); m.trave((-1.95, 10.20, 1.56), (1.95, 10.20, 1.56), .20, .26, tinta=.42); mensola(m, 1.56, 9.86, 1.60, 0, 1, .62)
    giri(m, 4, lato); n0 = len(m.P); m.blocco(-2.22, 6.62, -2.22, 2.22, 6.94, 2.22, 'sasso', tinta=.60, smusso=.06); [q.__setitem__((slice(None), 1), CHIARA) for q in m.Q[n0:]]
    m.tornio([(.62, 6.92), (.60, 7.05), (.34, 7.12), (.30, 7.40)], 12, 'sasso', tinta=.5, tappo=False, vento=CHIARA); braciere(m, 7.38, .82, .78, CHIARA)
    Tetto(2.05, 2.05, 10.32, 1.55, g=2.05, c=1.7, alza=.50, spinta=.30, sporto=.55, passo=.30, corso=.42, ricco=False).costruisci(m, True, False, colmo=False, tinta=.40)
    m.tornio([(.26, 11.75), (.34, 11.92), (.20, 12.06), (.09, 12.14), (.075, 12.52)], 10, 'dettagli', tinta=.74, cella=(1, 2), tappo=False, vento=CHIARA)
    for g in (0, 180): m.spingi(0, 13.22, 0, g); tondo(m, .56, 0, .10, .82, CHIARA, 16, lung=.62); m.togli()
    return [in_blender(m, 'torre_alba', ao_dist=2.6, campioni=48, minimo=.10)]

# ------------------------------------------------------------------ VESPRO: ardesia e argento, ottagona, artigli di pietra e la falce che tiene il fuoco
def torre_vespro():
    m = nuova(202); R = lambda y: 1.98-.115*(y-.8)+.006*(y-.8)**2; K = dict(vento=ARDESIA)
    m.tornio([(2.60, -1.), (2.60, .22), (2.50, .36)], 8, 'pietra', tinta=.40, uvs=(8, .5), giro=O8, **K); m.tornio([(2.36, .34), (2.34, .76), (2.22, .90)], 8, 'pietra', tinta=.46, uvs=(7, .5), giro=O8, **K)
    ys = np.array([.8, 2.2, 3.7, 5.2, 6.5]); m.tornio([(R(y), y) for y in ys], 8, 'pietra', tinta=.50, uvs=(6, .5), giro=O8, tappo=False, **K)
    m.tornio([(R(3.86)+.12, 3.76), (R(3.86)+.15, 3.96), (R(3.86)-.02, 4.08)], 8, 'sasso', tinta=.62, uvs=(5, .5), giro=O8, tappo=False, **K); m.tornio([(R(6.5)-.02, 6.40), (R(6.5)+.18, 6.56), (1.80, 7.05), (2.10, 7.30), (2.12, 7.62), (1.92, 7.70), (1.88, 7.48)], 8, 'sasso', tinta=.56, uvs=(6, .5), giro=O8, **K)
    m.tornio([(1.95, 7.44), (0, 7.46)], 8, 'lastre', tinta=.5, giro=O8, tappo=False, **K)
    def costa(k):                                                                       # costole sugli spigoli, che in cima diventano artigli
        y = np.array([.86, 2.4, 3.9, 5.4, 6.45, 7.05, 7.6]); z = np.array([*(R(y[:5])+.05), 1.86, 2.10]); alto = 9.9 if k % 2 else 8.9; t = np.linspace(0, 1, 6)[1:]; y = np.r_[y, 7.6+(alto-7.6)*t]; z = np.r_[z, 2.10+.34*np.sin(t*np.pi)-1.05*t**2.2]; s = np.r_[np.full(6, 1.), 1.25, 1.2-.95*t]
        m.spazza(np.stack([0*y, y, z], -1), [(.15, -.13), (.10, .13), (-.10, .13), (-.15, -.13)], 'sasso', su=(0, 0, 1), scala=s, tinta=.62, uvs=(.5, .5), **K)
    giri(m, 8, costa, 22.5)
    def finestra(k):
        z = R(5.0)*np.cos(O8); m.riquadro((-.17, 4.45, z+.02), (.17, 4.45, z+.02), (.17, 5.75, z-.10), (-.17, 5.75, z-.10), cella=(1, 2), tinta=.05)
        for s in (-1, 1): m.trave((s*.25, 4.35, z+.03), (s*.21, 5.60, z-.08), .12, .16, strato='sasso', tinta=.62, su=(0, 0, 1), testa=False); m.Q[-1][:, 1] = ARDESIA; m.trave((s*.22, 5.56, z-.07), (0, 5.98, z-.10), .12, .16, strato='sasso', tinta=.62, su=(0, 0, 1), testa=False); m.Q[-1][:, 1] = ARDESIA
    giri(m, 4, finestra, 45)
    m.tornio([(.70, 7.44), (.66, 7.60), (.36, 7.70), (.30, 8.0)], 8, 'sasso', tinta=.5, giro=O8, tappo=False, **K); braciere(m, 7.98, .72, .62, ARDESIA)
    c = np.linspace(-np.pi*1.30, np.pi*.30, 29); re, ri, yc, su = 1.62, 1.40, 10.15, .42; est = np.stack([re*np.cos(c), yc+re*np.sin(c)], -1); q = np.linspace(0, np.pi, 29); inn = np.stack([est[:, 0]*(1-.30*np.sin(q)), est[:, 1]+.62*np.sin(q)**1.3], -1); mez = (est+inn)/2   # la falce, corna in alto: il fuoco ci sta dentro
    for g in (1, -1): m.rete(np.stack([np.c_[est, 0*c], np.c_[mez, g*.11*np.sin(q)**.6+g*.01], np.c_[inn, 0*c]]), np.stack([np.stack([.30+.12*q/np.pi, .56+0*q+k*.05], -1) for k in range(3)]), 'dettagli', np.stack([0*q+.70, 0*q+.95, 0*q+.80]), ARDESIA, gira=g < 0)
    return [in_blender(m, 'torre_vespro', ao_dist=2.4, campioni=48, minimo=.10)]

# ------------------------------------------------------------------ GUADO: sassi di fiume, travi e la grande campana di bronzo
def torre_guado():
    m = nuova(203); r = np.random.default_rng(203); m.tornio([(2.45, -1.6), (2.42, .2), (2.30, .5), (2.14, 1.6), (2.0, 2.75), (2.06, 2.80), (2.04, 2.98), (1.80, 3.0)], 18, 'lastre', tinta=.52, uvs=(5, .36))
    for k in range(17): a = k*2*np.pi/17+r.uniform(-.1, .1); q = r.uniform(.26, .44); pietrone(m, np.sin(a)*2.30, r.uniform(-.05, .16), np.cos(a)*2.30, q, 300+k, r.uniform(.36, .56), .7)
    for k in range(20): a = r.uniform(0, 6.3); y = r.uniform(.6, 2.5); q = 2.30-.115*y; pietrone(m, np.sin(a)*q*.955, y, np.cos(a)*q*.955, r.uniform(.17, .30), 340+k, r.uniform(.42, .62), .75)
    W, H0, H1 = 1.52, 2.95, 5.35; U = A3(0, 0, 1)
    def lato(k):
        m.riquadro((-W+.1, H0, W-.06), (W-.1, H0, W-.06), (W-.1, H1, W-.06), (-W+.1, H1, W-.06), strato='assi', tinta=.40, seg=(1, 2)); m.trave((-W, H0-.05, W), (-W, H1+.05, W), .26, .26, tinta=.40, su=U)
        for y in (H0+.10, 4.02, H1-.06): m.trave((-W-.12, y, W), (W+.12, y, W), .18, .22, tinta=.44)
        for s in (-1, 1): m.trave((s*(W-.12), H0+.22, W+.03), (s*.10, H1-.18, W+.03), .12, .17, tinta=.46, testa=False)
        for s in (-1, 1): m.trave((s*1.1, H1-.05, W-.3), (s*1.1, H1+.12, W+.62), .16, .18, tinta=.42)
        m.trave((-W, H1+.1, W), (-W*.94, 8.05, W*.94), .22, .22, tinta=.42, su=U); m.trave((-W-.25, 8.0, W*.94), (W+.25, 8.0, W*.94), .20, .26, tinta=.42)
        for s in (-1, 1): m.trave((s*W*.95, 7.25, W*.94), (s*W*.45, 7.95, W*.94), .13, .15, tinta=.44, testa=False)
        ringhiera(m, (-W-.42, 0, W+.42), (W+.42, 0, W+.42), H1+.22, .72, False)
    giri(m, 4, lato); w = W+.52
    for k in range(9): z = -w+(k+.5)*2*w/9; m.trave((-w-.04, H1+.19, z), (w+.04+r.uniform(-.06, .06), H1+.19, z), 2*w/9-.02, .08, strato='assi', tinta=m.var(.08), smusso=.1)
    m.riquadro((-w, H1+.13, -w), (w, H1+.13, -w), (w, H1+.13, w), (-w, H1+.13, w), strato='assi', tinta=.24)
    m.trave((-W-.1, 7.86, 0), (W+.1, 7.86, 0), .26, .30, tinta=.40)                       # la campana sta sotto la trave di mezzo, sopra la testa di chi suona
    m.tornio([(.80, 6.02), (.84, 6.06), (.79, 6.16), (.66, 6.34), (.58, 6.66), (.54, 7.02), (.42, 7.24), (.16, 7.36), (.10, 7.50), (.10, 7.72)], 20, 'dettagli', tinta=.60, cella=(1, 2), uvs=(6, 1), tappo=False, vento=BRONZO); m.tornio([(.0, 7.1), (.50, 7.0), (.60, 6.34), (.80, 6.02)], 16, 'dettagli', tinta=.12, cella=(1, 2), tappo=False, vento=BRONZO)
    for y, q in ((6.24, .745), (6.95, .565)): m.tornio([(q, y-.05), (q+.045, y), (q, y+.05)], 20, 'dettagli', tinta=.85, cella=(1, 2), uvs=(6, 1), tappo=False, vento=BRONZO)
    m.tornio([(.05, 6.9), (.05, 6.1), (.13, 6.0), (.12, 5.86), (0, 5.80)], 8, 'dettagli', tinta=.3, cella=(1, 2), tappo=False)
    m.trave((0, 6.55, 1.15), (0, 6.55, 2.75), .24, .24, tinta=.52, smusso=.25); [m.trave((s*.02, 6.62, z), (s*.5, 7.95, z), .04, .04, tinta=.6, smusso=0) for s in (-1, 1) for z in (1.42,)]; m.tornio([(.14, 6.40), (.15, 6.55), (.14, 6.70)], 8, c=(0, 0, 2.55), cella=(0, 3), tappo=False)
    Tetto(2.30, 2.30, 8.10, .95, g=2.30, prof=1.35, k=.72, c=1.6, alza=.42, spinta=.26, sporto=.55, passo=.32, corso=.45, ricco=False).costruisci(m, True, False, colmo=False, tinta=.46)
    for g in range(4): m.spingi(0, 0, 0, g*90); m.riquadro((-1.0, 8.55, .98), (1.0, 8.55, .98), (1.0, 9.35, .98), (-1.0, 9.35, .98), cella=(1, 0), tinta=.38); m.trave((-1.0, 8.5, 1.0), (-1.0, 9.4, 1.0), .15, .15, tinta=.42); m.togli()
    Tetto(1.62, 1.62, 9.30, 1.25, g=1.62, c=1.2, alza=.42, spinta=.24, sporto=.45, passo=.32, corso=.45, ricco=False).costruisci(m, True, False, colmo=False, tinta=.46); m.tornio([(.20, 10.42), (.28, 10.58), (.12, 10.74), (.17, 10.92), (.05, 11.2), (0, 11.6)], 8, 'dettagli', tinta=.6, cella=(1, 2), tappo=False, vento=BRONZO)
    for s in (-1, 1):                                                                    # le due ceste di ferro col fuoco, a sbalzo sui lati
        m.trave((s*1.3, 5.30, 0), (s*3.02, 5.46, 0), .16, .18, tinta=.40); m.trave((s*1.5, 4.55, 0), (s*2.55, 5.36, 0), .11, .13, tinta=.42, testa=False); m.spingi(s*2.82, 0, 0); braciere(m, 5.50, .46, .5, BRONZO, 10); m.togli()
    return [in_blender(m, 'torre_guado', ao_dist=2.4, campioni=48, minimo=.10)]

# ------------------------------------------------------------------ muri antichi in rovina
def concio(m, a, h, b, r, tinta, s=.05, usura=1., scoperto=True):
    """Concio lavorato a mano e consumato: spigoli tondi e disuguali, qualche scheggia saltata, facce un poco storte. Centro in x e z, da y=0 a h."""
    r = np.random.default_rng(r.integers(1 << 30)); ang = [(1, 1), (1, -1), (-1, -1), (-1, 1)]   # un seme per concio: la forma leggera usa le stesse misure
    if RB.L1:                                                                           # per i telefoni: quattro lati e uno smusso disuguale
        if not scoperto: s = 0                                                          # ha un concio sopra: bastano i lati e il coperchio, senza smusso
        g = np.array(ang)*(a, b)+r.uniform(-.014, .014, (4, 2)); k = s*r.uniform(.6, 1.5, 4); o = r.random(2); R = np.stack([np.stack([g[:, 0]*(1-e*k/a), np.full(4, y)-(k-s)*w, g[:, 1]*(1-e*k/b)], -1) for y, e, w in ((-.035, 0, 0), (h-s, 0, .8), (h, 1, .2))[:3 if scoperto else 2]]); R = np.concatenate([R, R[:, :1]], 1)
        per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(R[0], axis=0), axis=1))]; m.rete(R, np.stack([np.stack([per*.85+o[0], -q[:, 1]*.85+o[1]], -1) for q in R]), 'sasso', np.array([[tinta]*5, [tinta]*5, [tinta+.05]*5][:len(R)]), CHIARA)
        m.grezzo(R[-1][:4], R[-1][:4][:, [0, 2]]*.85+o[::-1], [[0, 1, 2, 3]], 'sasso', tinta+.02, CHIARA)
        return
    st = r.uniform(-.014, .014, (4, 2)); col = []; r1 = lambda: usura*(r.uniform(0, .5) if r.random() > .26 else r.uniform(1.0, 2.3))
    for k in range(4):                                                                  # il giro parte dallo spigolo davanti a destra e gira verso dietro
        (x0, z0), (x1, z1) = [np.array(ang[q % 4])*(a, b)+st[q % 4] for q in (k, k+1)]; d = A3(x1-x0, 0, z1-z0); l = np.linalg.norm(d); d = d/l; n = np.array(ang[k])+np.array(ang[(k+1) % 4]); n = A3(n[0]/2, 0, n[1]/2)
        for q in (min(s, l*.2), l*r.uniform(.28, .42), l*r.uniform(.58, .72), l-min(s, l*.2)): col.append((A3(x0, 0, z0)+d*q, n, q < l*.25 or q > l*.75))
    N = len(col); c = np.minimum([r1() for _ in col], 1.9); q = (c[0::4]+np.roll(c[3::4], 1))/2; c[0::4] = q; c[3::4] = np.roll(q, -1); g = np.minimum([r1()*.8 for _ in range(4)], 1.1); C0 = A3(0, 0, 0); R, T_ = [], []
    for i, (y, ins, bordo) in enumerate(((-.035, 0, 0), (h*r.uniform(.40, .60), 0, 0), (h-s, 0, 1), (h-s*.30, .30, 1), (h, 1., 1))):
        riga = []
        for k, (p, n, sp) in enumerate(col):
            e = ((k+1)//4) % 4; f = g[e]*(.35+.65*abs(np.sin(i*1.7+e*2.1+k)))*s*.7 if sp else 0; v = -np.array([ang[e][0], 0, ang[e][1]])*f if sp else -n*r.uniform(-.006, .012)
            q = p+v-n*(ins*s*(1+c[k]*(.9 if bordo else 0))); q[1] = y-(s*c[k]*(1.15 if i == 2 else .55 if i == 3 else .12) if bordo else 0); riga.append(q)
        riga.append(riga[0].copy()); R.append(riga); T_.append([tinta+(.05 if bordo and i > 2 else 0)+.05*min(1, c[k % N])*(i > 1) for k in range(N+1)])
    R = np.array(R); per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(R[0], axis=0), axis=1))]; o = r.random(2); m.rete(R, np.stack([np.stack([per*.85+o[0], -(q[:, 1]+(.42*s if i > 3 else 0))*.85+o[1]], -1) for i, q in enumerate(R)]), 'sasso', np.array(T_), CHIARA)
    giro = R[-1][:-1]; mez = giro*.52+giro.mean(0)*.48; mez[:, 1] = h+r.uniform(-.010, .008, N); V = np.vstack([giro, mez, giro.mean(0)[None]+A3(0, r.uniform(-.008, .008), 0)]); j = (np.arange(N)+1) % N; k = np.arange(N)
    F_ = np.vstack([np.stack([k, j, N+j], -1), np.stack([k, N+j, N+k], -1), np.stack([N+k, N+j, np.full(N, 2*N)], -1)]); m.grezzo(V, V[:, [0, 2]]*.85+o[::-1], F_, 'sasso', tinta+.02, CHIARA)

def muro_rotto(nome, L, seme, vuoto=None):
    """Muro imperiale a conci, spesso 0,84: un capo alto, uno sbriciolato, i conci caduti restano ai piedi. L = mezza lunghezza."""
    m = nuova(seme); r = np.random.default_rng(seme); alto = lambda x: .95+.95*np.clip((x/L+.55)*.9, 0, 1)**1.3-.95*np.clip((x/L-.78)*3.5, 0, 1)+.12*np.sin(x*3.1+seme); y = -.55; k = 0
    while y < 2.0:
        h = .50 if y < 0 else r.uniform(.30, .38); x = -L+(0 if k % 2 else -.0); sp = .47 if y < 0 else .42
        while x < L-.12:
            w = r.uniform(.55, 1.05) if (k % 2 or x > -L+.01) else .42; x1 = min(x+w, L); x1 = L if L-x1 < .3 else x1; c = (x+x1)/2
            if y+h*.55 < alto(c) and not (vuoto and y > .5 and abs(c-vuoto) < .55):
                e = r.uniform(-.03, .03); cima = y+h > alto(c)-.28; m.spingi(c, y, e, r.uniform(-1.3, 1.3)*(3 if cima else 1)); a = (x1-x)/2-.02; concio(m, a, h-.014, sp+r.uniform(-.018, .012), r, r.uniform(.06, .34), .034 if not cima else .055, 1. if not cima else 1.5, cima or y+h+.17 > min(alto(x), alto(x1), 9 if not vuoto or abs(c-vuoto) > 1.3 else .5)); m.togli()
            x = x1
        y += h; k += 1
    for i in range(7): s = r.choice((-1, 1)); pietrone(m, r.uniform(-L, L), .02, s*r.uniform(.50, .82), r.uniform(.09, .22), seme+20+i, r.uniform(.4, .55), .65)
    m.spingi(L*.84, -.10, .72, 24); concio(m, .36, .34, .22, r, .28, .055, 1.5); m.togli(); m.spingi(L*.98, -.16, -.66, -40); concio(m, .30, .32, .2, r, .24, .055, 1.5); m.togli()
    for q in m.Q: q[:, 1] = CHIARA   # anche i sassi caduti sono della stessa pietra
    return [in_blender(m, nome+('_l1' if RB.L1 else ''), ao_dist=1., campioni=32, minimo=.12, piega=50, salda=True)]
def anche_leggero(f):
    """Il pezzo e il suo gemello nome_l1 per i telefoni, costruito e non ridotto: tagliare i triangoli storcerebbe i conci."""
    a = f(); RB.L1 = True
    try: return a+f()
    finally: RB.L1 = False
def muro_a(): return anche_leggero(lambda: muro_rotto('muro_a', 3.4, 211))
def muro_b(): return anche_leggero(lambda: muro_rotto('muro_b', 2.7, 219, -.9))

def macerie(): return anche_leggero(conci_caduti)
def conci_caduti():
    """Quello che si è staccato dal muro: conci spezzati della stessa pietra, mezzi affondati, con schegge e terra attorno."""
    m = nuova(233); r = np.random.default_rng(233)
    for x, z, g, a, h, b, giu, ti in ((-.55, .10, 20, .44, .40, .32, .10, .16), (.42, .34, -34, .36, .36, .29, .10, .26), (.10, -.62, 71, .40, .34, .27, .17, .10), (-1.18, -.52, 8, .25, .27, .22, .11, .30), (1.12, -.30, 48, .29, .28, .23, .13, .20)):
        m.spingi(x, -giu, z, g); m.spingi(-a*.22); concio(m, a*.78, h, b, r, ti, .055, 1.6); m.togli(); pietrone(m, a*.50, h*.46, 0, b*.92, int(ti*100)+61, ti+.05, .60); m.togli()   # il capo spezzato non è mai un taglio dritto
    for i in range(8 if RB.L1 else 16): a = r.uniform(0, 6.3); d = r.uniform(.25, 1.75); s = r.uniform(.05, .16); pietrone(m, np.sin(a)*d, s*.15, np.cos(a)*d*.8, s, 300+i, r.uniform(.12, .45), .6)
    for q in m.Q: q[:, 1] = CHIARA
    return [in_blender(m, 'macerie'+('_l1' if RB.L1 else ''), ao_dist=.7, campioni=32, minimo=.14, piega=50, salda=True)]

# ------------------------------------------------------------------ i campi di guerra
def padiglione_guerra(nome, u):
    """Il padiglione del capo: tondo, spicchi di tela chiara e del colore della squadra, orlo a punte, asta con il pomo. u = colonna del telaio nell'atlante delle stoffe."""
    m = nuova(221); n = 12; R, H, P = 2.55, 2.25, 4.35
    for k in range(n):
        a = np.linspace(k, k+1, 5)*2*np.pi/n+np.pi/n; rig = k % 2; st, ti = ('stoffe', .62) if rig else ('intonaco', .52); U = lambda A, B: np.stack(np.broadcast_arrays(u+.012+.055*A, .56+.36*B), -1) if rig else np.stack(np.broadcast_arrays(A*.5+k*.3, .2+.6*B), -1); t = np.linspace(0, 1, 5); A = np.tile(np.linspace(0, 1, 5), (5, 1)); pancia = 1-.045*np.sin(np.pi*A)
        if k != 2: b = t[:, None]; rr = (R-.12+.12*(1-b))*pancia+.05*np.sin(A*9+k)*(1-b); m.rete(np.stack([rr*np.sin(a), .02+(H-.02)*b+0*A, rr*np.cos(a)], -1), U(A, 1-b), st, ti, .02*(1-b)+0*A)
        else:                                                                             # l'ingresso: due lembi scostati
            for s in (0, 1): q = np.linspace(0, 1, 5); al = (.42-.24*q[:, None]**.5)*np.linspace(0, 1, 5)[None]; al = al if s == 0 else 1-al[:, ::-1]; aa = a[0]+(a[-1]-a[0])*al; m.rete(np.stack([(R+.02)*np.sin(aa), .02+(H-.02)*(q[:, None])+0*al, (R+.02)*np.cos(aa)], -1), U(al, 1-q[:, None]+0*al), 'intonaco', .40)
        b = t[:, None]; rr = ((R+.22)*(1-b)+.05)*pancia; y = H-.02+(P-H)*(b**1.35)-.10*np.sin(np.pi*b)*np.sin(np.pi*A); m.rete(np.stack(np.broadcast_arrays(rr*np.sin(a), y, rr*np.cos(a)), -1), U(A, 1-b), st, ti+.05)
        aa = np.linspace(k, k+1, 5)*2*np.pi/n+np.pi/n; giu = np.array([.20, .36, .50, .36, .20]); A2 = np.tile(np.linspace(0, 1, 5), (2, 1)); B2 = np.array([[.5], [.3]])+0*A2; UB = np.stack([A2*.4, .3+B2], -1) if rig else np.stack([u+.012+.055*A2, .56+.36*B2], -1)   # l'orlo a punte, coi colori scambiati
        m.rete(np.stack([np.stack([(R+.24)*np.sin(aa), H-giu, (R+.24)*np.cos(aa)], -1), np.stack([(R+.22)*np.sin(aa), 0*aa+H, (R+.22)*np.cos(aa)], -1)]), UB, 'intonaco' if rig else 'stoffe', .58, np.array([[.05], [0.]])+0*A2)
        c = a[0]; p = A3(np.sin(c)*(R+.1), 1.95, np.cos(c)*(R+.1)); f = A3(np.sin(c)*(R+1.25), -.05, np.cos(c)*(R+1.25)); (m.trave(p, f, .03, .03, tinta=.6, smusso=0), m.trave(f+A3(0, -.1, 0), f+A3(np.sin(c)*.08, .24, np.cos(c)*.08), .06, .06, tinta=.4, smusso=0)) if k % 2 == 0 else None
    m.tornio([(R*.98, .015), (0, .02)], 14, 'terra', tinta=.16, tappo=False); m.tornio([(.07, 4.2), (.06, 5.1)], 7, 'legno', tinta=.4, tappo=False); m.tornio([(.06, 5.05), (.15, 5.18), (.13, 5.32), (0, 5.55)], 8, 'dettagli', tinta=.7, cella=(1, 2), tappo=False, vento=CHIARA); return [in_blender(m, nome, ao_dist=1.6, campioni=32, minimo=.12)]
def padiglione_falchi(): return padiglione_guerra('padiglione_falchi', .583)
def padiglione_orsi(): return padiglione_guerra('padiglione_orsi', .833)

def pilone():
    """Uno per capo dell'ingresso del campo: tre tronchi legati, pietre al piede, un braccio con la lanterna."""
    m = nuova(223); r = np.random.default_rng(223)
    for x, z, h in ((-.20, .08, 4.1), (.20, .10, 3.7), (.0, -.22, 4.5)): m.trave((x*1.5, -.6, z*1.5), (x, h, z), .34, .34, tinta=.36, su=(0, 0, 1), smusso=.29, testa=False); m.tornio([(.17, h-.02), (0, h+.46)], 7, 'legno', (x, 0, z), .52, tappo=False)
    for y in (.95, 2.5, 3.35): m.tornio([(.44-.02*y, y-.11), (.47-.02*y, y), (.44-.02*y, y+.11)], 10, c=(0, 0, 0), cella=(0, 3), uvs=(3, 1), tappo=False)
    for k in range(9): a = k*.7+r.uniform(-.1, .1); pietrone(m, np.sin(a)*.52, .02, np.cos(a)*.52, r.uniform(.18, .32), 60+k, .44, .7)
    m.trave((-.1, 2.95, .1), (1.15, 3.12, .1), .13, .14, tinta=.42); m.trave((.1, 2.4, .1), (.72, 3.02, .1), .09, .10, tinta=.42, testa=False); m.trave((1.02, 2.72, .1), (1.02, 3.08, .1), .03, .03, tinta=.3, smusso=0)
    m.tornio([(.05, 2.26), (.15, 2.32), (.16, 2.60), (.20, 2.62), (.04, 2.78)], 6, 'dettagli', (1.02, 0, .1), .4, cella=(1, 2), tappo=False); m.tornio([(.165, 2.35), (.17, 2.58)], 6, 'dettagli', (1.02, 0, .1), .6, cella=(2, 2), vento=.70, tappo=False); return [in_blender(m, 'pilone', ao_dist=.9, campioni=32, minimo=.14)]

def braciere_campo():
    """Il braciere da cui parte la fiaccola: tamburo di pietra, tre zampe di ferro, coppa larga con le braci."""
    m = nuova(230); m.tornio([(.60, -.4), (.60, .10), (.54, .18), (.42, .22), (.38, .52), (.44, .58), (.44, .66)], 10, 'sasso', tinta=.44, uvs=(3, .5))
    for k in range(3): a = k*2.094+.5; s, c = np.sin(a), np.cos(a); m.spazza([(s*.62, .0, c*.62), (s*.50, .45, c*.50), (s*.40, .80, c*.40), (s*.60, 1.12, c*.60), (s*.70, 1.20, c*.70)], [(.035, -.03), (.035, .03), (-.035, .03), (-.035, -.03)], 'dettagli', tinta=.45, uvs=(.05, .05), uv0=(.32, .56), vento=BRONZO)
    m.tornio([(.30, .66), (.24, .74), (.34, .88), (.54, 1.02), (.64, 1.16), (.68, 1.18), (.66, 1.22), (.56, 1.18), (.40, 1.06)], 14, 'dettagli', tinta=.55, cella=(1, 2), uvs=(4, 1), tappo=False, vento=BRONZO); m.tornio([(.57, 1.13), (.36, 1.20), (0, 1.24)], 10, 'dettagli', tinta=.40, cella=(1, 2), vento=.62, tappo=False)
    for k in range(5): a = k*1.257; m.trave((np.sin(a)*.42, 1.14, np.cos(a)*.42), (np.sin(a+2.4)*.16, 1.42, np.cos(a+2.4)*.16), .09, .09, tinta=.10, smusso=.25)
    return [in_blender(m, 'braciere_campo', ao_dist=.8, campioni=32, minimo=.14)]

def cavallo_frisia():
    """Barriera di pali appuntiti incrociati su una trave."""
    m = nuova(224); r = np.random.default_rng(224); m.trave((-1.55, .62, 0), (1.55, .66, .04), .17, .17, tinta=.36, smusso=.25, storta=.04)
    for k in range(7): x = -1.32+k*.44+r.uniform(-.05, .05); s = 1 if k % 2 else -1; a = A3(x-.05, -.08, -s*.62); b = A3(x+r.uniform(-.08, .08), 1.38+r.uniform(-.1, .1), s*.68); m.trave(a, b, .11, .11, tinta=.42, smusso=.28, testa=False); d = unit(b-a); m.spazza([b-d*.02, b+d*.26], [(.055, -.055), (.055, .055), (-.055, .055), (-.055, -.055)], 'legno', scala=[1, .05], tinta=.66)
    return [in_blender(m, 'cavallo_frisia', ao_dist=.8, campioni=24, minimo=.16)]
def lama_lancia(m, b, d, k=1.):
    L_ = [b-d*.05, b+d*.10*k, b+d*.36*k]; m.spazza(L_, [(.055*k, 0), (0, .014), (-.055*k, 0), (0, -.014)], 'dettagli', su=(.3, 0, 1), scala=[.4, 1, .05], tinta=.85, uvs=(.1, .1), uv0=(.30, .55))
def lance():
    """Lance piantate e spezzate, con uno scudo appoggiato: segno di chi è passato prima."""
    m = nuova(225)
    for p, q, punta in (((0, -.2, 0), (.42, 2.25, .10), 0), ((-.42, -.2, .26), (-.88, 1.95, .52), 0), ((.36, -.2, -.42), (.50, 1.05, -.62), 1)): p, q = A3(*p), A3(*q); m.trave(p, q, .045, .045, tinta=.52, smusso=.25); lama_lancia(m, q, unit(q-p)) if not punta else m.trave(q, q+A3(.42, -.12, .1), .04, .04, tinta=.56, smusso=.25)
    P = np.linspace(0, 1, 5); m.rete([[A3(.24+.30*x+.02*np.sin(x*8), 1.60-y*.55-.10*x, .07+.05*np.sin(x*5+y*3)) for x in P] for y in P[::-1]], [[(.955+.03*x, .60+.2*y) for x in P] for y in P[::-1]], 'stoffe', .30, np.repeat(P[None], 5, 0)*.25); m.rete([[A3(.24+.30*x+.02*np.sin(x*8), 1.60-y*.55-.10*x, .065+.05*np.sin(x*5+y*3)) for x in P] for y in P[::-1]], [[(.955+.03*x, .60+.2*y) for x in P] for y in P[::-1]], 'stoffe', .24, np.repeat(P[None], 5, 0)*.25, gira=True)
    return [in_blender(m, 'lance', ao_dist=.5, campioni=16, minimo=.3)]
def scudi():
    """Scudi e una spada lasciati a terra."""
    m = nuova(226)
    for x, z, r_, g, inc, cel in ((0, 0, .50, 20, 74, (0, 2)), (.86, .40, .44, 110, 58, (1, 1))):
        n = 16; c = cerchio(n, r_); a, b = np.radians(g), np.radians(inc); f = lambda u, v, w: A3(x, .10+r_*np.cos(b)*.92, z)+np.array([np.cos(a)*u+np.sin(a)*(v*np.sin(b)+w*np.cos(b)), v*np.cos(b)+w*np.sin(b), -np.sin(a)*u+np.cos(a)*(v*-np.sin(b)*-1+w*np.cos(b))])
        T = np.array([f(p[0], p[1], 0) for p in c]); C = f(0, 0, .09); V = np.vstack([C[None], T]); uv = np.vstack([[(cel[0]+.5)/4, (cel[1]+.5)/4]], ) if 0 else np.vstack([np.array([[(cel[0]+.5)/4, (cel[1]+.5)/4]]), np.stack([(cel[0]+.5+.46*c[:, 0]/r_)/4, (cel[1]+.5-.46*c[:, 1]/r_)/4], -1)])
        F_ = [[0, k+1, (k+1) % n+1] for k in range(n)]; m.grezzo(V, uv, F_, 'dettagli', .62); m.grezzo(V, uv, [[q[0], q[2], q[1]] for q in F_], 'dettagli', .30)
    m.trave((-.95, .05, .5), (-.30, .10, .86), .07, .02, strato='sasso', tinta=.9, smusso=0); m.Q[-1][:, 1] = ARDESIA; m.trave((-1.03, .05, .62), (-.90, .05, .40), .05, .05, tinta=.3); m.trave((-.97, .05, .50), (-1.18, .05, .38), .045, .045, tinta=.25)
    return [in_blender(m, 'scudi', ao_dist=.5, campioni=16, minimo=.3)]
def frecce(): return anche_leggero(frecce_piantate)
def frecce_piantate():
    """Frecce piantate: asta sottile, tre penne a pinna, il filo che le lega, la cocca. Ognuna è entrata con la sua pendenza, una si è spezzata."""
    m = nuova(227); m.leggero = False; r = np.random.default_rng(227); uv = lambda n: np.stack([.96+.01*(np.arange(n) % 2), .70+.05*np.arange(n)/n], -1)
    for k in range(7):
        a = r.uniform(0, 6.3); d_ = r.uniform(.1, .95); p = A3(np.sin(a)*d_, -.05, np.cos(a)*d_); d = unit(A3(.50+r.uniform(-.26, .20), 1.0, .22+r.uniform(-.24, .24))); q = p+d*r.uniform(.56, .74); rotta = k == 4; g0 = r.uniform(0, 2)
        if rotta: q = p+d*.30; m.trave(q-d*.01, q+unit(A3(.55, -.75, .2))*.24, .011, .011, tinta=.56, smusso=0, testa=False)
        m.trave(p, q, .012, .012, tinta=.50+r.uniform(-.08, .10), smusso=0, testa=False)
        if rotta: continue
        if not RB.L1: m.trave(q-d*.175, q-d*.160, .017, .017, tinta=.22, smusso=0, testa=False); m.trave(q-d*.012, q+d*.012, .017, .017, tinta=.22, smusso=0)
        for g in range(3):
            s = unit(np.cross(d, A3(np.sin(g*2.094+g0), .1, np.cos(g*2.094+g0)))); o = [q-d*.160, q-d*.125+s*.021, q-d*.055+s*.036, q-d*.022+s*.033, q-d*.030]; ti = .34 if g == 0 else .74
            m.grezzo(o, uv(5), [[0, 1, 2], [0, 2, 3], [0, 3, 4]], 'stoffe', ti); m.grezzo(o, uv(5), [[2, 1, 0], [3, 2, 0], [4, 3, 0]], 'stoffe', ti*.78)
    return [in_blender(m, 'frecce'+('_l1' if RB.L1 else ''), ao_dist=.3, campioni=8, minimo=.5)]
def carro_rotto():
    """Carro rovesciato su un fianco: una ruota per aria, una staccata, il carico sparso."""
    m = nuova(228); r = np.random.default_rng(228)
    def ruota(c, asse, R=.62, manca=()):
        asse = unit(A3(*asse)); u = unit(np.cross(asse, A3(.1, 1, .2))); v = np.cross(asse, u); a = np.linspace(0, 2*np.pi, 17); c = A3(*c); m.spazza(c+R*np.cos(a)[:, None]*u+R*np.sin(a)[:, None]*v, [(.055, -.05), (.055, .05), (-.055, .05), (-.055, -.05)], 'legno', su=asse, tinta=.42, uvs=(.5, .5), tappi=False)
        for k in range(8):
            if k not in manca: e = np.cos(k*np.pi/4)*u+np.sin(k*np.pi/4)*v; m.trave(c+e*.07, c+e*(R-.03), .06, .06, tinta=.48, testa=False, smusso=0)
        m.trave(c-asse*.13, c+asse*.13, .19, .19, tinta=.36, smusso=.25)
    g = np.radians(62); f = lambda x, y, z: A3(x, .12+y*np.sin(g)+z*np.cos(g)*.0+max(z, 0)*np.cos(g), y*-np.cos(g)+z*np.sin(g)*.35)
    for k in range(6): y = .08+k*.21; m.trave(f(-1.35, y, 0), f(1.30+r.uniform(-.15, .1), y, 0), .19, .055, su=(0, .45, .9), strato='assi', tinta=m.var(.08))
    for x in (-1.1, 0, 1.05): m.trave(f(x, -.02, .10), f(x, 1.35, .10), .11, .11, tinta=.40, su=(1, 0, 0))
    for x in (-1.36, 1.30): [m.trave(f(x, .05+q, -.05), f(x, .05+q, -.62), .05, .19, su=(0, 1, 0), strato='assi', tinta=.44) for q in (.0, .55)] if x < 0 else None
    m.trave(f(1.0, .70, .16), A3(2.95, -.02, .55), .11, .11, tinta=.44, storta=.05); m.trave((-.25, .62, .34), (-.25, 1.45, .02), .12, .12, tinta=.36); ruota((-.25, 1.34, .30), (0, .55, .85), .60, (2,)); ruota((1.55, .10, 1.15), (.08, 1, .12), .60, (5, 6))
    m.spingi(-1.4, -.03, -1.0, 30); cassa(m, 0, 0, 0, .7, .5, .55, 0); m.togli(); m.spingi(-.4, .28, -1.25, 65); P = len(m.P); m.togli()
    for x, z, s in ((.35, -.85, 1), (.9, -1.05, .85)): m.tornio([(.24*s, 0), (.32*s, .12*s), (.30*s, .34*s), (.16*s, .52*s), (.07*s, .56*s), (.12*s, .64*s), (0, .62*s)], 9, 'terra', (x, -.03, z), .22, (1.2, .7), tappo=False)
    return [in_blender(m, 'carro_rotto', ao_dist=1., campioni=32, minimo=.14)]
def canne():
    """Ciuffo di canne del ruscello."""
    m = nuova(229); r = np.random.default_rng(229)
    for k in range(22):
        a = r.uniform(0, 6.3); d = .42*r.uniform(0, 1)**.6; h = r.uniform(.75, 1.45); p = A3(np.sin(a)*d, -.25, np.cos(a)*d); via = unit(A3(np.sin(a)+r.uniform(-.6, .6), 0, np.cos(a)+r.uniform(-.6, .6))); s = np.cross(via, A3(0, 1, 0)); w = r.uniform(.018, .034); t = np.linspace(0, 1, 4); R = np.stack([np.stack([p+via*(.42*h*q**2.2)+A3(0, h*q*(1-.10*q*q)+.0, 0)+s*e*w*(1-.85*q**2) for e in (-1, 1)]) for q in t]); uv = np.stack([np.stack([.2+.05*k+0*t, t*.6], -1), np.stack([.26+.05*k+0*t, t*.6], -1)], 1); v = np.repeat((.30*t**1.5)[:, None], 2, 1); m.rete(R, uv, 'erba', .30+.5*r.random(), v); m.rete(R, uv, 'erba', .25+.4*r.random(), v, gira=True)
    for k in range(5): a = k*1.3; p = A3(np.sin(a)*.22, -.2, np.cos(a)*.22); h = r.uniform(1.25, 1.6); q = p+A3(np.sin(a)*.12, h, np.cos(a)*.12); m.trave(p, q, .014, .014, tinta=.5, smusso=0, testa=False); m.Q[-1][:, 1] = np.repeat([0, .30], len(m.Q[-1])//2) if len(m.Q[-1]) % 2 == 0 else 0; m.tornio([(0, 0), (.017, .02), (.021, .06), (.021, .15), (.014, .185), (0, .20)], 7, 'terra', q-A3(0, .02, 0), .12, tappo=False, vento=.30)
    return [in_blender(m, 'canne', ao_dist=.4, campioni=8, minimo=.4)]

if __name__ == '__main__':
    TUTTI = dict(torre_alba=torre_alba, torre_vespro=torre_vespro, torre_guado=torre_guado, muro_a=muro_a, muro_b=muro_b, macerie=macerie, padiglione_falchi=padiglione_falchi, padiglione_orsi=padiglione_orsi, pilone=pilone, braciere_campo=braciere_campo, cavallo_frisia=cavallo_frisia, lance=lance, scudi=scudi, frecce=frecce, carro_rotto=carro_rotto, canne=canne); pulisci(); f = []
    for n in NOMI or TUTTI: f += TUTTI[n]()
    esporta(f, FILE)
