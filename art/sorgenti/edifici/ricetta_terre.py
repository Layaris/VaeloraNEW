"""Pezzi dei luoghi nuovi della valle: pareti di roccia, pietre alte dei Tumuli, porta della Cripta, guglie nere, tenda, torre di guardia, focolare.
Uso: python ricetta_terre.py <uscita.glb> [nomi...]. La roccia nasce dalla stessa macchina dei massi, il resto dal kit del Borgo."""
import sys, os; sys.dont_write_bytecode = True
QUI = os.path.dirname(os.path.abspath(__file__)); FILE, NOMI = sys.argv[1], sys.argv[2:]; sys.argv = sys.argv[:2]
for d in ('../comune', '../natura', '.'): sys.path.insert(0, os.path.join(QUI, d))
from ricetta_natura import *
from ricetta_borgo import nuova, pietrone, telo

def tingi(oggetti, tinta=None, segno=None):
    """tinta (G) bassa = niente muschio; segno 2 in B = pietra nera delle Braci."""
    for ob in oggetti:
        a = ob.data.color_attributes['_dati']; c = np.empty(len(a.data)*4, 'f4'); a.data.foreach_get('color', c); c = c.reshape(-1, 4)
        if tinta is not None: c[:, 1] = tinta
        if segno: c[:, 2] = segno/255
        a.data.foreach_set('color', c.ravel())
    return oggetti
def affila(pf, k=.6, piega=(0, 0)):
    """Stringe verso la cima e piega di lato."""
    P, F = pf; P = P.copy(); h = P[:, 1].max(); t = np.clip(P[:, 1]/h, 0, 1); P[:, 0] = P[:, 0]*(1-k*t)+piega[0]*t**1.6; P[:, 2] = P[:, 2]*(1-k*t)+piega[1]*t**1.6; return P, F

# --- pareti: fronte +Z, larghe circa 11 m, il dietro sta dentro il monte
SV = lambda seme, forma, **k: sasso_vero(seme, forma, **{**dict(piani=11, duro=15., ruga=.09, strati=.10, giu=-.35), **k})
def parete(seme, L=6.6, H=9.4, fette=4, nx=150, ny=96):
    """Parete spaccata: pochi speroni larghi e stretti divisi da crepe che pendono, facce piane girate ognuna a modo suo, un crollo e un cengione. Niente canne in fila, niente gradini alla stessa quota. Aperta dietro: lì c'è il monte."""
    r = np.random.default_rng(seme); x = np.linspace(-L, L, nx); t = np.linspace(0, 1, ny+22); w = r.uniform(.45, 1.7, fette); w = np.cumsum(w/w.sum())*2*L-L; tagli = np.r_[-L-3, w[:-1], L+3]; pende = np.r_[0, r.uniform(-.30, .30, fette-1), 0]; fuori = r.uniform(-1.0, 1.1, fette); alti = H*r.uniform(.72, 1.06, fette); alti[r.integers(fette)] = H*1.08; cresta = r.uniform(-.55, .55, fette); scarpa = r.uniform(-.02, .26, fette)
    n = 34; C = np.stack([r.uniform(-L-1, L+1, n), r.uniform(-2, H*1.15, n)], -1); fz = r.uniform(-.62, .62, n); fa = r.uniform(-.34, .34, (n, 2)); ang = r.uniform(-.7, .7); ca, sa = np.cos(ang), np.sin(ang)
    cengia = r.uniform(.42, .62)*H; pc = r.uniform(-.28, .28); dente = r.uniform(0, 6.3, 3); P = np.zeros((ny+22, nx, 3))
    for i, u in enumerate(x):
        for j, q in enumerate(t):
            y0 = -2.6+(H*1.1+2.6)*min(1, q/(ny/(ny+22))); m = u+.30*np.sin(y0*.55+seme)+.13*np.sin(y0*1.9+u); c = tagli+pende*(y0-2); k = int(np.clip(np.searchsorted(c, m)-1, 0, fette-1)); mezzo = .5*(max(c[k], -L)+min(c[k+1], L))
            h = min(alti[k]+cresta[k]*(m-mezzo)+.55*np.sin(u*1.3+dente[0])*np.sin(u*.47+dente[1])+.13*np.sin(u*3.1+dente[2]), H*1.12)-(abs(u)/L)**2.4*H*.42; y = min(y0, h); crepa = min(abs(m-c[k]), abs(c[k+1]-m))
            d = C-A3(u, y); e = np.hypot((d[:, 0]*ca+d[:, 1]*sa)/1.35, (-d[:, 0]*sa+d[:, 1]*ca)/1.9); a = np.argsort(e)[:2]; f = a[0]; faccia = fz[f]-fa[f, 0]*d[f, 0]*.8-fa[f, 1]*d[f, 1]*.6; giunto = max(0, 1-(e[a[1]]-e[a[0]])/.16)
            z = 1.9+fuori[k]+faccia-.24*giunto-scarpa[k]*max(y, 0)-.72*max(0, 1-crepa/.34)-.75*liscio(-.25, .25, y-cengia-pc*u)-(abs(u)/L)**5*3.0; sopra = max(0, y0-h)+max(0, q-ny/(ny+22))*(ny+22)/22*4.; P[j, i] = (u, y+.20*sopra+.25*np.sin(u*2.1+sopra)*min(sopra, 1), z-sopra*1.15)
    V = P.reshape(-1, 3); V = V+np.stack([onde3(V, .55, seme+3, 4), onde3(V, .55, seme+4, 4)*.7, onde3(V, .5, seme+5, 5)*1.3], -1)*.36; n = np.arange(V.shape[0]).reshape(ny+22, nx); a, b, c, d = n[:-1, :-1].ravel(), n[:-1, 1:].ravel(), n[1:, 1:].ravel(), n[1:, :-1].ravel()
    return V, np.vstack([np.stack([a, b, c], -1), np.stack([a, c, d], -1)])
def balza_a(): return tingi(pietre_blender('balza_a', [parete(5, fette=4), sposta(SV(105, (1.3, 1.0, 1.1), liv=4), (-2.5, 0, 2.6), 20), sposta(SV(106, (.8, .6, .7), liv=4), (2.4, 0, 2.7), 70)], (('', 1700), ('_l1', 460), ('_l2', 130)), ao_dist=2.2, minimo=.12), None, 3)
def balza_b(): return tingi(pietre_blender('balza_b', [parete(17, 5.6, 11.5, 3), sposta(SV(114, (1.5, 1.3, 1.2), liv=4), (2.2, 0, 2.3), 10)], (('', 1600), ('_l1', 440), ('_l2', 120)), ao_dist=2.2, minimo=.12), None, 3)

def guglia_nera():
    """Fiamme di pietra: lame alte che si piegano dalla stessa parte."""
    G = lambda seme, f, c, g, k, pi, **o: sposta(affila(SV(seme, f, strati=.06, ruga=.13, duro=12., **o), k, pi), c, g)
    p = [G(121, (1.75, 11.5, 1.35), (0, 0, 0), 15, .74, (3.6, .6)), G(122, (1.2, 6.4, 1.3), (1.5, 0, .7), 60, .58, (1.9, 1.4)), G(123, (1.15, 7.6, .9), (-1.4, 0, .6), -30, .80, (-2.2, .9)), G(124, (.95, 3.0, .8), (.4, 0, 1.8), 10, .45, (.5, 1.3), liv=4), G(125, (.8, 3.8, .7), (-.8, 0, -1.4), 80, .66, (-.6, -1.6), liv=4), G(126, (1.3, 1.5, 1.0), (2.4, 0, -.8), 40, .3, (.2, 0), liv=4)]
    return tingi(pietre_blender('guglia_nera', p, (('', 1700), ('_l1', 420)), ao_dist=2., minimo=.2), .2, 2)

def monolite():
    def pietra(n, seme, f, seme2):
        P, F = sasso_vero(seme, f, 9, 16., .05, .03, giu=-.96); t = np.clip(P[:, 1]/f[1], -1, 1); P[:, 0] *= 1-.16*t; P[:, 2] *= 1-.20*t
        return pietre_blender(n, [(P+A3(0, f[1]*.80, 0), F), sposta(sasso_vero(seme2, (.42, .30, .36), 6, liv=4), (f[0]*.9, -.05, .35), 30), sposta(sasso_vero(seme2+1, (.30, .22, .28), 6, liv=4), (-f[0]*.7, -.06, .5), 80)], (('', 620), ('_l1', 170)), ao_dist=1.2)
    return pietra('monolite', 131, (.88, 2.05, .46), 133)+pietra('monolite_b', 141, (.74, 2.45, .52), 143)
def lastra(): return pietre_blender('lastra', [(lambda pf: (pf[0]+A3(0, .10, 0), pf[1]))(sposta(sasso_vero(151, (1.42, .20, .78), 8, 16., .05, .03, giu=-.9), giro=0, pend=(5, 7))), sposta(sasso_vero(152, (.4, .24, .3), 6, liv=4), (1.2, -.02, .7), 30)], (('', 340),), ao_dist=.8)

def disco(m, x, y, z, r, tinta, cella=0):
    """Tondo scolpito che sporge dal muro, con il suo bordo."""
    c = np.linspace(0, 2*np.pi, 25)[:-1]; m.grezzo(np.stack([x+r*np.cos(c), y+r*np.sin(c), np.full(24, z+.07)], -1), np.stack([(cella+.5+.47*np.cos(c))/4, (2.5-.47*np.sin(c))/4], -1), [[0, k, k+1] for k in range(1, 23)], 'dettagli', tinta)
    q = np.linspace(0, 2*np.pi, 25); B = np.stack([np.stack([x+r*1.05*np.cos(q), y+r*1.05*np.sin(q), np.full(25, z-.06)], -1), np.stack([x+r*np.cos(q), y+r*np.sin(q), np.full(25, z+.07)], -1)]); m.rete(B, np.stack([np.stack([q, 0*q], -1), np.stack([q, 0*q+.2], -1)])*.4, 'sasso', tinta*.8)

def porta_cripta():
    """Porta antica nel fianco del colle: due pilastri a conci, architrave col sole scolpito, battenti di pietra scura, tre gradini."""
    m = nuova(60)
    for i, (z, h) in enumerate(((3.6, .16), (2.9, .34), (2.2, .52))): n = 6-i; w = 4.4-.35*i; [m.blocco(-w+2*w*k/n+.015, -.6, .6, -w+2*w*(k+1)/n-.015, h+m.r.uniform(-.015, .015), z+m.r.uniform(-.05, .05), 'sasso', tinta=m.var(.07), smusso=.06) for k in range(n)]
    for s in (-1, 1):
        x = 2.75*s; m.blocco(x-1.15, -.6, -1.1, x+1.15, 1.05, 1.15, 'sasso', tinta=.44, smusso=.10); y = 1.05
        for k, h in enumerate((1.15, 1.0, 1.2, .95)): d = .06*(k % 2); m.blocco(x-.92+d, y, -.9, x+.92-d, y+h-.02, .92-d, 'sasso', tinta=m.var(.06), smusso=.07); y += h
        m.blocco(x-1.12, y, -1.0, x+1.12, y+.42, 1.12, 'sasso', tinta=.42, smusso=.10)
        disco(m, x, 2.75, .95, .66, .60)                         # il sole antico, uno per pilastro
        m.trave((s*1.72, .5, .35), (s*1.72, 5.3, .35), .30, .5, strato='sasso', tinta=.42, smusso=.15)
        m.riquadro((s*.86-.84, .5, -.10), (s*.86+.84, .5, -.10), (s*.86+.84, 5.35, -.10), (s*.86-.84, 5.35, -.10), strato='sasso', tinta=.20, seg=(4, 2))        # battenti
        for yy in (1.1, 4.7): m.blocco(s*.86-.80, yy, -.10, s*.86+.80, yy+.26, .02, 'sasso', tinta=.30, smusso=.04)
    disco(m, 0, 2.95, .02, 1.36, .46); m.trave((0, .5, -.02), (0, 5.35, -.02), .05, .14, tinta=.05, testa=False, strato='sasso', smusso=0)
    m.blocco(-4.15, 5.78, -1.05, 4.15, 6.95, 1.10, 'sasso', tinta=.45, smusso=.12, seg=1.1); m.blocco(-3.3, 6.95, -.95, 3.3, 7.55, .85, 'sasso', tinta=.42, smusso=.12); m.blocco(-1.9, 7.55, -.85, 1.7, 8.0, .7, 'sasso', tinta=.40, smusso=.16)
    m.riquadro((-1.7, 5.28, .55), (1.7, 5.28, .55), (1.7, 5.80, .55), (-1.7, 5.80, .55), strato='sasso', tinta=.36); m.riquadro((-1.7, 5.28, -.2), (1.7, 5.28, -.2), (1.7, 5.28, .55), (-1.7, 5.28, .55), strato='sasso', tinta=.30, doppio=True)
    for k in range(5): x = -3.0+1.5*k; disco(m, x, 6.36, 1.13, .44, .46, 2 if k % 2 else 0)
    for s in (-1, 1):                                                                      # bracieri di pietra sui gradini
        m.tornio([(.42, 0), (.44, .12), (.24, .24), (.20, .72), (.30, .84), (.52, 1.02), (.54, 1.14), (.44, 1.14), (.36, 1.02)], 12, 'sasso', (s*3.55, .15, 2.6), .46, (2, .5))
    return [in_blender(m, 'porta_cripta', ao_dist=2.2, campioni=48, minimo=.10)]

def graffi(m, su, gira, z0=.30, z1=.80):
    """Il segno dei predoni: tre graffi storti color osso, il terzo spezzato. Niente sole, niente cerchi: quello è lo stendardo di Solenne."""
    for c, a0, a1 in ((-.24, 0, .86), (0, .04, 1), (.23, 0, .46), (.17, .60, .92)):
        t = np.linspace(a0, a1, 6); w = .070*np.sin(np.pi*np.clip((t-a0)/(a1-a0)*.86+.10, 0, 1))**.7+.012; R = [[su(c+(.5-q)*.34+e*k+.02*np.sin(q*17+c*40), z0+(z1-z0)*q) for e in (-1, 1)] for q, k in zip(t, w)]
        m.rete(np.array(R), np.stack([np.stack([.935+0*t, .62+.2*t], -1), np.stack([.965+0*t, .62+.2*t], -1)], 1), 'stoffe', .52, .02*np.repeat(t[:, None], 2, 1), gira=gira)

def insegna():
    """Insegna dei predoni: palo storto, traversa legata, drappo bruno sfrangiato con i tre graffi, un teschio di cervo in cima fatto di rami."""
    m = nuova(64); r = np.random.default_rng(64); m.trave((0, -.5, 0), (.10, 2.4, .04), .13, .13, tinta=.34, storta=.05); m.trave((.10, 2.3, .04), (-.04, 4.75, 0), .11, .11, tinta=.34, storta=.04); m.trave((-.80, 4.02, .02), (.86, 4.16, .02), .09, .09, tinta=.30, storta=.05)
    n, k = 12, 8; a = np.linspace(0, 1, k+1); A, B = np.meshgrid(a, np.linspace(0, 1, n+1)); orlo = np.array([1.0, .82, .97, .74, .92, .80, 1.0, .70, .90]); BB = B*orlo[None]; f = lambda A, BB, B: np.stack([-.62+1.24*A+.04*BB, 4.06+.08*A-2.35*BB, .10+.06*np.sin(A*7+BB*3)*np.minimum(BB*3, 1)], -1)
    P = f(A, BB, B); UV = np.stack([.06+.36*A, .80+.17*BB], -1); m.rete(P[::-1], UV[::-1], 'stoffe', .16, .30*B[::-1]); m.rete(P[::-1]-A3(0, 0, .008), UV[::-1], 'stoffe', .10, .30*B[::-1], gira=True)
    graffi(m, lambda a, b: f(a*.95+.5, b*.88, b)+A3(0, 0, .016), True, .20, .72)
    for s in (-1, 1): m.trave((-.04, 4.62, .06), (s*.34, 4.98, .10), .05, .05, tinta=.8, smusso=.3); m.trave((s*.34, 4.98, .10), (s*.30, 5.36, .16), .035, .035, tinta=.8, smusso=.3); m.trave((s*.34, 4.98, .10), (s*.62, 5.16, .10), .03, .03, tinta=.8, smusso=.3)
    m.tornio([(.05, 4.40), (.09, 4.52), (.13, 4.68), (.10, 4.80), (0, 4.84)], 7, 'intonaco', (-.04, 0, .10), .40, tappo=False)
    for k in range(5): a = k*1.26; pietrone(m, np.sin(a)*.26, .02, np.cos(a)*.26, r.uniform(.13, .2), 40+k, .40, .7)
    return [in_blender(m, 'insegna', ao_dist=1.2, campioni=32, minimo=.12)]
def sacco():
    """Sacchi di iuta scura dei predoni."""
    m = nuova(65)
    for x, z, s, t in ((0, 0, 1, .20), (.55, .1, .9, .13), (.25, .45, .85, .24)): m.tornio([(.24*s, 0), (.32*s, .12*s), (.31*s, .36*s), (.18*s, .56*s), (.07*s, .62*s), (.13*s, .72*s), (0, .69*s)], 9, 'terra', (x, 0, z), t*.4, (1.2, .7), tappo=False); m.tornio([(.095*s, .585*s), (.11*s, .62*s), (.09*s, .655*s)], 7, 'legno', (x, 0, z), .2, tappo=False)
    return [in_blender(m, 'sacco', ao_dist=.7, campioni=32, minimo=.12)]

def tenda(nome='tenda', crollo=0., seme=61):
    """Tenda di tela pesante: colmo che fa la pancia fra i due pali, pieghe che partono dai picchetti, tre teli cuciti a punti grossi, toppe di colore diverso. Con `crollo` il palo di fondo è spezzato e la tela giace a terra."""
    m = nuova(seme); r = np.random.default_rng(seme); L, W = 2.35, 2.0; n, k = 15, 8; z = np.linspace(-L, L, n+1); t = np.linspace(0, 1, k+1); T, Z = np.meshgrid(t, z, indexing='ij')
    colmo = lambda zz: 2.62-.24*(1-(zz/L)**2)-crollo*1.95*liscio(L*.55, -L*.55, zz)
    def tela(tt, zz, s, su=0.):
        H = colmo(zz); pic = np.cos((zz/L)*np.pi*2); W1 = W*(1+.22*crollo*liscio(L*.4, -L, zz)); X = s*(.02+W1*tt**.90-.17*np.sin(np.pi*tt)+su); Y = H-(H-.05)*tt**1.02-.13*np.sin(np.pi*tt)+(.10-.09*pic)*tt**4+.045*np.sin(zz*7.1+s+tt*2)*tt*(1-tt)*2.2+crollo*.20*np.sin(zz*3.3+tt*7+s)*liscio(L*.5, -L*.3, zz)*np.sin(np.pi*tt)
        return np.stack([X+s*.05*pic*tt**3, np.maximum(Y, .03+.05*np.abs(np.sin(zz*5+tt*9)))+su*.6, zz*(1+.05*tt)-.10*(1-tt)*np.sign(zz)*np.abs(zz/L)**6], -1)
    tinte = r.uniform(-.035, .035, 3)
    for s in (-1, 1):
        ti = .20+tinte[np.clip(((Z/L+1)*1.5).astype(int), 0, 2)]*s-.07*np.exp(-((T-1)/.12)**2)+.05*np.sin(np.pi*T); UV = np.stack([Z*.21+.5+s*.17, .30+.66*T], -1); P = tela(T, Z, s); m.rete(P, UV, 'intonaco', ti, .03*T*(1-T)*2, gira=s < 0); m.rete(P-A3(s*.03, .03, 0), UV, 'intonaco', .06, .03*T*(1-T)*2, gira=s > 0)
        for zz in (-L/3, L/3, -L+.05, L-.05):                                                # cuciture: un cordone scuro e i punti chiari di traverso
            q = np.linspace(.02, .98, 9); A = np.stack([tela(q, np.full(9, zz+e), s, .012) for e in (-.035, .035)], 1); m.rete(A, np.stack([.03*np.arange(18).reshape(9, 2) % 1, .5+0*A[..., 0]], -1), 'terra', .0, gira=s < 0)
            if abs(zz) < 1:
                for a in np.linspace(.08, .92, 9): B = np.stack([tela(np.array([a-.012, a+.012]), np.full(2, zz+e*(.09+.02*np.sin(a*40))), s, .022) for e in (-1, 1)], 1); m.rete(B, B[..., [2, 1]], 'intonaco', .52, gira=s < 0)
        for a, b, da, db, tt in (((.30, -1.55, .13, .30, .02), (.66, .72, .15, .34, .40)) if s > 0 else ((.52, 1.62, .14, .28, .06), (.24, -.35, .11, .30, .36))):   # toppe
            q = np.linspace(-1, 1, 4); A, B = np.meshgrid(q, q, indexing='ij'); Q = tela(a+da*A*(1+.12*B), b+db*B*(1-.1*A), s, .02); m.rete(Q, np.stack([B*.1+.3, A*.1+.4], -1), 'terra' if tt < .1 else 'intonaco', tt, gira=s < 0)
            for e in np.linspace(-.8, .8, 5):
                for u, v, du, dv in ((e, 1, 0, .16), (e, -1, 0, .16), (1, e, .16, 0), (-1, e, .16, 0)): p = [tela(np.array([a+da*(u+g*du)]), np.array([b+db*(v+g*dv)]), s, .035)[0] for g in (-1, 1)]; o = unit(np.cross(p[1]-p[0], A3(s*.75, .66, 0)))*.012; m.grezzo([p[0]-o, p[1]-o, p[1]+o, p[0]+o], np.zeros((4, 2))+.4, [[0, 1, 2, 3], [3, 2, 1, 0]], 'intonaco', .55)
        for zz in (-L, 0, L): a = tela(np.array([.97]), np.array([zz]), s)[0]; b = A3(s*(abs(a[0])+.75), .02, zz*1.14); m.trave(a, b, .025, .025, tinta=.62, smusso=0); m.trave(b+A3(s*.05, -.1, 0), b+A3(-s*.03, .22, 0), .05, .05, tinta=.4, smusso=0)
    def testa(zz, x0, x1, tinta, onda, fuori=1):                                             # teli delle due teste: quello davanti scostato come una tenda vera
        q = np.linspace(0, 1, 9); A, B = np.meshgrid(q, q, indexing='ij'); H = colmo(np.array(zz))-.08; y = .06+(H-.06)*A; w = W*1.02*(1-A)**1.1; X = x0(w, A)+(x1(w, A)-x0(w, A))*B; Q = np.stack([X, y, zz+onda*np.sin(B*11+A*2)*(1-A)**.6], -1); UV = np.stack([.2+.35*B, .95-.6*A], -1); m.rete(Q, UV, 'intonaco', tinta, gira=fuori < 0); m.rete(Q, UV, 'intonaco', .05, gira=fuori > 0)
    testa(-L+.05, lambda w, A: -w, lambda w, A: w, .16, .05, -1); testa(L-.05, lambda w, A: -w, lambda w, A: -w*(.55+.40*(1-A)**2), .19, .09); testa(L-.05, lambda w, A: w*(.62+.30*(1-A)**2), lambda w, A: w, .19, .09)
    H = colmo(np.array(L)); m.trave((.02, -.2, L+.02), (-.03, H+.42, L+.02), .11, .11, tinta=.40, storta=.03)
    if crollo: m.trave((.15, -.1, -L*.62), (.35, .75, -L*.60), .11, .11, tinta=.40); m.trave((.5, .10, -L*.95), (-.9, .62, -L*.28), .10, .10, tinta=.42)
    else: m.trave((-.03, -.2, -L-.02), (.04, H+.34, -L-.02), .11, .11, tinta=.40, storta=.03)
    m.trave((0, H+.0, L+.24), (0, float(colmo(np.array(-L)))+.0, -L-.24), .085, .085, tinta=.42, storta=-.05)
    if not crollo:                                                                           # il drappo con i tre graffi, appeso di traverso sul colmo
        s = 1; d = np.linspace(.0, .52, 6); D, ZZ = np.meshgrid(d, np.linspace(-.50, .50, 5), indexing='ij'); m.rete(tela(D, ZZ-1.45, s, .045), np.stack([.06+.36*(ZZ+.5), .82+.14*D/.52], -1), 'stoffe', .16, .05*D, gira=False); graffi(m, lambda a, b: tela(np.array([b*.52]), np.array([a*.92-1.45]), s, .06)[0], False)
    m.riquadro((-W+.3, .05, L-.4), (W-.3, .05, L-.4), (W-.3, .06, -L+.4), (-W+.3, .06, -L+.4), cella=(0, 3), tinta=.15, seg=(2, 2)); m.blocco(-1.35, .03, -1.7, -.50, .28, .3, 'intonaco', tinta=.16)
    return [in_blender(m, nome, ao_dist=1.6, campioni=48, minimo=.10)]
def tenda_giu(): return tenda('tenda_giu', 1., 66)

def fusto(m, h0, h1, r0, seme, tinta, rotto=(True, True), giri=13):
    """Pezzo di colonna scanalata; dove è `rotto` il bordo sale e scende a schegge e dentro si vede la pietra viva."""
    q = np.random.default_rng(seme); a = np.linspace(0, 2*np.pi, giri*2+1); R = r0*np.where(np.arange(giri*2+1) % 2, .90, 1.); def_ = lambda k: .20*np.sin(a+q.uniform(0, 6))+.13*np.sin(2*a+q.uniform(0, 6))+.07*q.uniform(-1, 1, len(a)); g = def_(0); g[-1] = g[0]; b = def_(1); b[-1] = b[0]; giu = h0+(b if rotto[0] else 0*b); su = h1+(g*1.5 if rotto[1] else 0*g); t = np.linspace(0, 1, 3)
    Y = giu[None]+(su-giu)[None]*t[:, None]; K = 1-.08*t[:, None]*(h1-h0)/4; P = np.stack([R*np.sin(a)*K, Y, R*np.cos(a)*K], -1); m.rete(P, np.stack(np.broadcast_arrays(a[None]*.24, -Y*.42), -1), 'sasso', tinta-.05+.1*t[:, None]+0*Y)
    for e, y, s in ((2, su, 1), (0, giu, -1)):
        c = P[e].mean(0)+A3(0, -.14*s, 0); mezza = c+(P[e]-c)*.55+A3(0, 1, 0)*(q.uniform(-.09, .09, len(a))[:, None]); mezza[-1] = mezza[0]; O = np.stack([P[e], mezza, np.repeat(c[None], len(a), 0)]); m.rete(O, O[..., [0, 2]]*.5+.5, 'sasso', tinta+.14, gira=s > 0)
def base_colonna(m, r): m.blocco(-r*1.5, -.5, -r*1.5, r*1.5, .26, r*1.5, 'pietra', tinta=.40, smusso=.07); m.tornio([(r*1.34, .25), (r*1.38, .34), (r*1.12, .46), (r*1.04, .52)], 18, 'sasso', tinta=.44, uvs=(2, .5), tappo=False)
def colonna_alta(): m = nuova(67); base_colonna(m, .50); fusto(m, .48, 2.3, .50, 1, .46, (False, False)); m.spingi(.03, 0, -.02, 14); fusto(m, 2.31, 4.35, .465, 2, .50, (False, True)); m.togli(); return [in_blender(m, 'colonna_alta', ao_dist=1.2, campioni=32, minimo=.12)]
def colonna_bassa(): m = nuova(68); base_colonna(m, .50); fusto(m, .48, 1.75, .50, 5, .47, (False, True)); [pietrone(m, x, .04, z, s, 90+i, .46, .6) for i, (x, z, s) in enumerate(((1.0, .5, .24), (-.75, .95, .17), (.6, -1.0, .19)))]; return [in_blender(m, 'colonna_bassa', ao_dist=1.0, campioni=32, minimo=.12)]
def colonna_giu():
    """Colonna caduta e spezzata in tre, mezza sepolta: scanalature, bordi rotti, i pezzi non più in fila."""
    m = nuova(69)
    for x, z, y, g, pend, l, k in ((-1.55, .0, .27, 4, 5, 2.1, 11), (.75, .22, .20, -9, -6, 1.5, 12), (2.35, -.35, .10, 24, 10, 1.0, 13)):
        A = nuova(k); fusto(A, -l/2, l/2, .50, k, .66); P = np.vstack(A.P); a, b = np.radians(90+pend), np.radians(g); P = np.stack([P[:, 0]*np.cos(a)+P[:, 1]*np.sin(a), P[:, 0]*-np.sin(a)+P[:, 1]*np.cos(a), P[:, 2]], -1); P = np.stack([P[:, 0]*np.cos(b)+P[:, 2]*np.sin(b)+x, P[:, 1]+y, -P[:, 0]*np.sin(b)+P[:, 2]*np.cos(b)+z], -1)
        o = 0
        for p, uv, q, f in zip(A.P, A.T, A.Q, A.F): f = f-o; m.grezzo(P[o:o+len(p)], uv, f, 'sasso', q[:, 0]); o += len(p)
    [pietrone(m, x, -.02, z, s, 95+i, .45, .6) for i, (x, z, s) in enumerate(((-.2, .55, .22), (1.6, .75, .15), (1.75, -.75, .2), (3.0, .3, .13)))]
    return [in_blender(m, 'colonna_giu', ao_dist=1.0, campioni=32, minimo=.12)]

def torre():
    """Torre di guardia: quattro pali inclinati, controventi, pianerottolo con parapetto, tettuccio di tegole e scala a pioli."""
    m = nuova(62); H = 4.7; b, c = 1.62, 1.18; q = lambda y: b+(c-b)*y/H; U = A3(0, 0, 1)
    for x in (-1, 1):
        for z in (-1, 1): m.trave((x*b*1.02, -.4, z*b*1.02), (x*c, H, z*c), .24, .24, tinta=.46, su=U, smusso=.2); m.trave((x*c, H-.1, z*c), (x*c, H+2.45, z*c), .16, .16, tinta=.48); pietrone(m, x*b, .02, z*b, .34, 7+x+3*z, .46, .5)
    for y in (1.6, 3.2):
        w = q(y)
        for s in (-1, 1): m.trave((-w-.15, y, s*w), (w+.15, y, s*w), .13, .16, tinta=.44); m.trave((s*w, y+.13, -w-.15), (s*w, y+.13, w+.15), .13, .16, tinta=.44)
    for s in (-1, 1):
        for y0, y1, g in ((.2, 1.6, 1), (1.6, 3.2, -1), (3.2, H, 1)): m.trave((-g*q(y0), y0, s*(q(y0)+.06)), (g*q(y1), y1, s*(q(y1)+.06)), .09, .12, tinta=.42, testa=False)
        for y0, y1, g in ((.2, 1.6, -1), (1.6, 3.2, 1), (3.2, H, -1)): m.trave((s*(q(y0)+.06), y0, -g*q(y0)), (s*(q(y1)+.06), y1, g*q(y1)), .12, .09, tinta=.42, testa=False)
    w = 1.72
    for s in (-1, 1): m.trave((-w-.1, H-.12, s*1.05), (w+.1, H-.12, s*1.05), .16, .20, tinta=.44)
    for k in range(9): z = -w+(k+.5)*2*w/9; m.trave((-w-.05, H+.05, z), (w+.05+m.r.uniform(-.08, .08), H+.05, z), 2*w/9-.02, .08, strato='assi', tinta=m.var(.08), smusso=.1)
    m.riquadro((-w, H-.02, -w), (w, H-.02, -w), (w, H-.02, w), (-w, H-.02, w), strato='assi', tinta=.3)
    from kit import ringhiera
    for p0, p1 in (((-w+.08, 0, w-.08), (-.45, 0, w-.08)), ((.45, 0, w-.08), (w-.08, 0, w-.08)), ((w-.08, 0, w-.08), (w-.08, 0, -w+.08)), ((w-.08, 0, -w+.08), (-w+.08, 0, -w+.08)), ((-w+.08, 0, -w+.08), (-w+.08, 0, w-.08))): ringhiera(m, p0, p1, H+.08, .85, False)
    for s in (-1, 1): m.trave((s*.34, -.1, w+.95), (s*.34, H+.75, w+.02), .08, .10, tinta=.45); m.trave((-c-.3, H+2.40, s*c), (c+.3, H+2.40, s*c), .14, .16, tinta=.45); m.trave((s*c, H+2.5, -c-.3), (s*c, H+2.5, c+.3), .14, .16, tinta=.45)
    for k in range(12): t = (k+.6)/12.4; m.trave((-.38, -.1+(H+.85)*t, w+.95-.93*t), (.38, -.1+(H+.85)*t, w+.95-.93*t), .055, .055, tinta=.5, smusso=0)
    Tetto(1.95, 1.95, H+2.45, 1.45, g=1.95, c=1.4, alza=.34, spinta=.2, sporto=.6, passo=.32, corso=.5, ricco=False).costruisci(m, True, False, colmo=False, tinta=.46); m.tornio([(.18, H+3.7), (.24, H+3.86), (.10, H+4.0), (.14, H+4.16), (0, H+4.5)], 8, 'legno', tinta=.4, tappo=False)
    telo(m, -.36, .36, H+.95, 1.9, uv=(.10, .75), z=-w-.02)
    return [in_blender(m, 'torre', ao_dist=2.5, campioni=48, minimo=.10)]

def falo():
    """Cerchio di pietre annerite, ceppi incrociati, brace che resta accesa."""
    m = nuova(63); r = np.random.default_rng(63)
    for k in range(11): a = k*.571+r.uniform(-.1, .1); pietrone(m, np.sin(a)*.80, .06, np.cos(a)*.80, r.uniform(.17, .25), 20+k, .30, .7)
    for k in range(6): a = k*1.047+.3; m.trave((np.sin(a)*.62, .06, np.cos(a)*.62), (np.sin(a+2.6)*.10, .52+.05*(k % 2), np.cos(a+2.6)*.10), .13, .13, tinta=.10, smusso=.25)
    m.tornio([(.70, .02), (.50, .09), (.2, .14), (0, .15)], 12, 'terra', tinta=.05, tappo=False); m.tornio([(.34, .11), (.18, .17), (0, .19)], 9, 'dettagli', tinta=.4, cella=(1, 2), vento=.62, tappo=False)
    return [in_blender(m, 'falo', ao_dist=.6, campioni=32, minimo=.2)]

if __name__ == '__main__':
    TUTTI = dict(balza_a=balza_a, balza_b=balza_b, guglia_nera=guglia_nera, monolite=monolite, lastra=lastra, porta_cripta=porta_cripta, tenda=tenda, tenda_giu=tenda_giu, colonna_alta=colonna_alta, colonna_bassa=colonna_bassa, colonna_giu=colonna_giu, torre=torre, falo=falo, insegna=insegna, sacco=sacco); pulisci(); f = []
    for n in NOMI or TUTTI: f += TUTTI[n]()
    esporta(f, FILE)
