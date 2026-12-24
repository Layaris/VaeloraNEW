"""Edifici e arredi del Borgo di Lumeria. Uso: python ricetta_borgo.py <uscita.glb> [l1]
Misure prese dalla bozza (riferimenti/LEGGIMI-riferimenti.md). Fronte verso +Z."""
import sys, os; sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'comune'))
from kit import *
L1 = 'l1' in sys.argv[2:]; SOLO = [a for a in sys.argv[2:] if a != 'l1']
def nuova(seme): m = Maglia(seme); m.leggero = L1; return m
def tetto(*a, **k): return Tetto(*a, ricco=not L1, passo=.40 if L1 else .24, corso=.32, **k)

def portale():
    m = nuova(1)
    for sx in (-1, 1):
        for x, r, h in ((3.35, .46, 6.1), (6.1, .36, 4.55)):                         # pilastri doppi su blocchi
            X = sx*x
            m.blocco(X-r*1.75, 0, -r*2.0, X+r*1.75, .38, r*2.0, 'pietra', tinta=.5, smusso=.05); m.blocco(X-r*1.45, .36, -r*1.65, X+r*1.45, 1.15, r*1.65, 'pietra', tinta=.54, smusso=.09); m.blocco(X-r*1.22, 1.12, -r*1.3, X+r*1.22, 1.38, r*1.3, 'pietra', tinta=.5, smusso=.05)
            m.trave((X, 1.36, 0), (X, h, 0), r*1.75, r*1.75, su=(0, 0, 1), tinta=.5, smusso=.10, passo=.8)
            for y in (1.55, 2.9): m.trave((X-r*.96, y, 0), (X+r*.96, y, 0), r*1.93, .12, tinta=.36, testa=False)
            for zz in (-1, 1):                                                       # contrafforti inclinati
                if x < 4: m.trave((X, .40, zz*1.62), (X, 3.35, zz*.34), .28, .28, su=(1, 0, 0), tinta=.47); m.blocco(X-.36, 0, zz*1.58-.36, X+.36, .60, zz*1.58+.36, 'pietra', tinta=.47, smusso=.06); m.blocco(X-.20, .56, zz*1.555-.23, X+.20, .72, zz*1.555+.23, 'pietra', tinta=.42, smusso=.04)   # il puntone entra nel plinto e nel pilastro
        # campata laterale
        a, b = sx*3.75, sx*6.75
        m.trave((a, 3.55, 0), (b, 3.55, 0), .34, .42, tinta=.48); m.trave((a, 4.35, 0), (b, 4.35, 0), .30, .34, tinta=.46)
        for zz in (.13, -.13):
            for i in range(3): p = [A3(sx*(3.85+.62*i), 3.76, zz), A3(sx*(3.85+.62*(i+1)), 3.76, zz), A3(sx*(3.85+.62*(i+1)), 4.18, zz), A3(sx*(3.85+.62*i), 4.18, zz)]; p = p if sx*zz > 0 else [p[1], p[0], p[3], p[2]]; m.riquadro(*p, cella=(2, 1), tinta=.5)
        for zz in (.17, -.17):
            for xx, s2 in ((3.8, 1), (5.75, -1)): m.riquadro(*[A3(sx*(xx+s2*u), v, zz) for u, v in ((0, 2.95), (.06, 2.95), (.42, 3.34), (0, 3.34))], strato='legno', tinta=.42, doppio=True)
        m.spingi(sx*5.55)
        tetto(2.05, 1.40, 4.55, 1.05, dritto=-sx, g=.6, alza=.30, spinta=.18, c=1.1, sporto=.9, k=.55, kc=.42, corna=1.05).costruisci(m, tinta=.5); m.togli()
        for x in (4.6, 6.1): mensola(m, sx*x, 4.40, .06, 0, 1, .62); mensola(m, sx*x, 4.40, -.06, 180, 1, .62)
    # campata centrale: tre ordini di travi, pannelli intagliati, targa
    for y, h, w, l in ((4.62, .46, .46, 4.1), (5.62, .40, .42, 4.25), (6.18, .22, .62, 4.35)): m.trave((-l, y, 0), (l, y, 0), w, h, tinta=.48)
    for sx in (-1, 1):
        for zz in (.19, -.19): m.riquadro(*[A3(sx*u, v, zz) for u, v in ((2.9, 3.70), (2.9, 4.4), (2.05, 4.4), (2.35, 4.22), (2.62, 4.20), (2.70, 3.98))[:4]], strato='legno', tinta=.42, doppio=True)
    n = 7
    for i in range(n):
        x0, x1 = -2.9+5.8*i/n+.05, -2.9+5.8*(i+1)/n-.05
        if i != 3:
            m.riquadro((x0, 4.88, .12), (x1, 4.88, .12), (x1, 5.40, .12), (x0, 5.40, .12), cella=(1, 1) if i % 2 else (2, 1), tinta=.52); m.riquadro((x1, 4.88, -.12), (x0, 4.88, -.12), (x0, 5.40, -.12), (x1, 5.40, -.12), cella=(1, 1) if i % 2 else (2, 1), tinta=.52)
        if i: m.trave((x0-.05, 4.84, 0), (x0-.05, 5.44, 0), .16, .34, su=(0, 0, 1), tinta=.44, testa=False)
    m.trave((-.85, 5.14, .28), (.85, 5.14, .28), .14, .80, tinta=.42); m.riquadro((-.76, 4.80, .36), (.76, 4.80, .36), (.76, 5.48, .36), (-.76, 5.48, .36), uv=(.03, .335, .47, .47), strato='stoffe', tinta=.36)
    m.blocco(-4.3, 5.70, -.10, 4.3, 7.15, .10, 'assi', tinta=.40, smusso=0, seg=.9)
    for x in (-3.35, -1.68, 0, 1.68, 3.35): mensola(m, x, 6.26, .08, 0, 2, .80); mensola(m, x, 6.26, -.08, 180, 2, .80)
    tetto(5.45, 2.25, 6.72, 1.75, g=.95, alza=.40, spinta=.26, c=1.6, sporto=1.3, k=.55, kc=.46, corna=1.5).costruisci(m, tinta=.5)
    return m

def casa(seme, lx, lz, base=.45, h1=3.0, h2=2.5, ov=1.6, H=4.1, g=0., fronti=('finestra', 'porta', 'finestra'), giro=1.75, su='finestra', alza=.75, balcone=False):
    """Casa a uno o due piani. lx, lz = mezze misure dei muri; il colmo corre lungo X, i timpani guardano +X e -X."""
    m = nuova(seme); m.blocco(-lx-.55, -.8, -lz-.55, lx+.55, base, lz+.55, 'pietra', tinta=.5, smusso=.05)
    for i, (w, y) in enumerate(((1.5, base*.66), (1.5, base*.33))): m.blocco(-w, -.5, lz+.5, w, y, lz+.9+.35*i, 'pietra', tinta=.52)
    nx, nz = max(2, int(round(2*lx/2.5))), max(2, int(round(2*lz/2.6))); cx = np.linspace(-lx, lx, nx+1); cz = np.linspace(-lz, lz, nz+1)
    def piano(y0, h, r, tipi, basi, ll, lw):
        X = cx*ll/lx; Z = cz*lw/lz
        for x in X:
            for z in (-lw, lw): colonna(m, x, z, y0, y0+h, r, basi, tinta=.47)
        for z in Z[1:-1]:
            for x in (-ll, ll): colonna(m, x, z, y0, y0+h, r, basi, tinta=.47)
        for i in range(nx):
            t = tipi[i % len(tipi)]; campata(m, (X[i]+r*.6, 0, lw), (X[i+1]-r*.6, 0, lw), h-.24, t, y0); campata(m, (X[nx-i]-r*.6, 0, -lw), (X[nx-i-1]+r*.6, 0, -lw), h-.24, 'intonaco' if t == 'porta' else t, y0)
        for i in range(nz):
            t = tipi[(i*2) % len(tipi)]; t = 'finestra' if t == 'porta' else t
            campata(m, (ll, 0, Z[nz-i]-r*.6), (ll, 0, Z[nz-i-1]+r*.6), h-.24, t, y0); campata(m, (-ll, 0, Z[i]+r*.6), (-ll, 0, Z[i+1]-r*.6), h-.24, t, y0)
        for z in (-lw, lw): m.trave((-ll-.45, y0+h-.12, z), (ll+.45, y0+h-.12, z), .26, .30, tinta=.45)
        for x in (-ll, ll): m.trave((x, y0+h-.12, -lw-.45), (x, y0+h-.12, lw+.45), .26, .30, tinta=.45)
        for x in X: mensola(m, x, y0+h+.02, lw, 0, 1, .8); mensola(m, x, y0+h+.02, -lw, 180, 1, .8)
        for z in Z[1:-1]: mensola(m, ll, y0+h+.02, z, 90, 1, .8); mensola(m, -ll, y0+h+.02, z, -90, 1, .8)
    piano(base, h1, .17, fronti, True, lx, lz); y = base+h1
    if h2:
        lx2, lz2 = lx-.25, lz-.25; A, B = lx+giro, lz+giro
        tetto(A, B, y-.35, B*.95, g=B, prof=giro+.30, k=.78, alza=.34, spinta=.22, c=1.6, sporto=giro).costruisci(m, tinta=.5)
        y2 = y-.35+B*.95*(.78*(giro+.3)/B+.22*((giro+.3)/B)**1.9)+.02
        m.blocco(-lx2-.04, y-.3, -lz2-.04, lx2+.04, y2+.05, lz2+.04, 'assi', tinta=.36, smusso=0)
        piano(y2, h2, .15, (su,), False, lx2, lz2)
        if balcone:
            for p, q in (((-lx2-.5, 0, lz2+.5), (lx2+.5, 0, lz2+.5)), ((lx2+.5, 0, lz2+.5), (lx2+.5, 0, -lz2-.5)), ((-lx2-.5, 0, -lz2-.5), (-lx2-.5, 0, lz2+.5))): ringhiera(m, p, q, y2+.02, .62)
        y = y2+h2; lx, lz = lx2, lz2
    q = ov/(lz+ov); m.blocco(-lx+.08, y-.30, -lz+.08, lx-.08, y-.42+H*(.5*q+.5*q*q), lz-.08, 'assi', tinta=.30, smusso=0)      # sottotetto chiuso: tra muro e gronda non si vede il cielo
    tetto(lx+ov*(.80 if g == 0 else 1), lz+ov, y-.22, H, g=g, alza=alza*.62, spinta=.32, c=2.2, sporto=ov, tim=ov*.8, k=.50, curva=2.0).costruisci(m, tinta=.5)
    return m

def casa_alta(): return casa(2, 5.2, 4.5, ov=1.85, H=4.3, su='finestra2', fronti=('finestra', 'porta', 'rombi', 'finestra'), alza=.95)
def padiglione(): return casa(3, 4.6, 3.6, H=3.1, g=2.4, ov=1.7, su='finestra', balcone=True, fronti=('rombi', 'porta', 'rombi'), alza=.8)
def casa_bassa(): return casa(4, 3.9, 2.7, base=.4, h1=2.7, h2=0, H=2.4, g=1.7, ov=1.35, fronti=('finestra', 'porta', 'intonaco'), alza=.6)

def pietrone(m, x, y, z, r, seme, tinta=.5, sch=.7, strato='sasso'):
    """Sasso irregolare."""
    q = np.random.default_rng(seme); f = q.uniform(0, 6, 3); n, k = (8, 5) if not L1 else (6, 3); a = np.linspace(0, 2*np.pi, n+1); b = np.linspace(-np.pi/2, np.pi/2, k+1); A, B = np.meshgrid(a, b)
    R = r*(1+.14*np.sin(2*A+f[0])*np.cos(B)+.10*np.sin(3*A+f[1])*np.cos(B)+.08*np.sin(3*B+f[2])); m.rete(np.stack([x+R*np.cos(B)*np.sin(A), y+R*np.sin(B)*sch, z+R*np.cos(B)*np.cos(A)], -1), np.stack([A*r*.5, -B*r*.5], -1)+q.random(2), strato, tinta)

def cassa(m, x, y, z, a, h, b, giro=0, tinta=.52):
    m.spingi(x, y, z, giro); q = .07; m.tinta0 = tinta
    for sg, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1)):
        w = a if ax == 0 else b; d = (b if ax == 0 else a)/2-.02
        P = lambda u, v: A3(u*sg, v, d*sg) if ax == 0 else A3(d*sg, v, -u*sg)
        e, f = w/2-.07, 0 if L1 else q; m.riquadro(P(-e, f), P(e, f), P(e, h-f), P(-e, h-f), strato='assi', tinta=tinta, uv=(0, 0, w*.8, h*.5))   # gli angoli restano fuori dai montanti: niente nero falso
        n = lambda: A3(0, 0, sg*.02) if ax == 0 else A3(sg*.02, 0, 0)
        if not L1:
            for v in (q/2, h-q/2): m.trave(P(-w/2, v)+n(), P(w/2, v)+n(), .06, q, tinta=tinta-.05)
            m.trave(P(-w/2+.05, q)+n(), P(w/2-.05, h-q)+n(), .035, q, tinta=tinta-.03, testa=False)
    for u in (-1, 1):
        for v in (-1, 1): m.trave((u*(a/2-.02), 0, v*(b/2-.02)), (u*(a/2-.02), h+.01, v*(b/2-.02)), .09, .09, tinta=tinta-.05)
    m.riquadro((-a/2, h, b/2), (a/2, h, b/2), (a/2, h, -b/2), (-a/2, h, -b/2), strato='assi', tinta=tinta+.03, uv=(0, 0, a*.8, b*.5)); m.togli()

def giara(m, x, z, h=.9, r=.36, y=0, tinta=.5):
    m.tornio([(r*.55, y), (r*.72, y+h*.10), (r*.98, y+h*.38), (r, y+h*.55), (r*.86, y+h*.76), (r*.56, y+h*.90), (r*.52, y+h*.94), (r*.66, y+h*.98), (r*.66, y+h), (r*.52, y+h*.99), (r*.45, y+h*.8)], 14 if not L1 else 7, c=(x, 0, z), cella=(3, 2), uvs=(2, 1), tinta=tinta, tappo=False)
def cesto(m, x, z, h=.5, r=.28, y=0, pieno=None):
    m.tornio([(r*.75, y), (r*.95, y+h*.5), (r, y+h), (r*.9, y+h), (r*.85, y+h*.75)], 12 if not L1 else 6, c=(x, 0, z), cella=(1, 3), uvs=(4, 1), tappo=False)
    if pieno: m.tornio([(r*.86, y+h*.75), (r*.5, y+h*.98), (0, y+h*1.05)], 9, 'roccia', (x, 0, z), pieno, (2, 2), tappo=False)
def botte(m, x, z, h=.95, r=.34, y=0, piena=True):
    m.tornio([(r*.82, y), (r*.97, y+h*.3), (r, y+h*.5), (r*.97, y+h*.7), (r*.82, y+h)], 14 if not L1 else 7, 'assi', (x, 0, z), .5, (1, .5))
    if not L1:
        for v, k in ((.14, .92), (.36, 1.0), (.64, 1.0), (.86, .92)): m.tornio([(r*k+.012, y+h*v-.025), (r*k+.018, y+h*v), (r*k+.012, y+h*v+.025)], 14, c=(x, 0, z), cella=(1, 2), tinta=.45, tappo=False)

def forgia():
    m = nuova(5); lx, lz = 4.4, 3.1; b = .16
    m.blocco(-lx-1.0, 0, -lz-.8, lx+1.0, b, lz+1.15, 'lastre', tinta=.5, smusso=.05)
    n = 15                                                                            # cordolo di conci consumati
    for i in range(n): x0 = -lx-1.05+(2*lx+2.1)*i/n; m.blocco(x0+.015, 0, lz+1.0, x0+(2*lx+2.1)/n-.015, b+.03+m.r.uniform(-.015, .02), lz+1.42+m.r.uniform(-.03, .03), 'pietra', tinta=m.var(.09), smusso=.05)
    for i in range(10): z0 = -lz-.8+(2*lz+2.0)*i/10; m.blocco(lx+.9, 0, z0+.015, lx+1.3, b+.03+m.r.uniform(-.015, .02), z0+(2*lz+2.0)/10-.015, 'pietra', tinta=m.var(.09), smusso=.05)
    X = np.array([-lx, -.9, 1.6, lx]); XF = np.array([-lx, -.9, lx]); h1 = 3.6; r = .21
    for x in X: colonna(m, x, -lz, b, b+h1, r, True, tinta=.50)
    for x in XF: colonna(m, x, lz, b, b+h1, r, True, tinta=.54)
    colonna(m, lx, 0, b, b+h1, r, True, tinta=.5); colonna(m, -lx, 0, b, b+h1, r, True, tinta=.5)
    for i in range(3): campata(m, (X[3-i]-r*.6, 0, -lz), (X[2-i]+r*.6, 0, -lz), h1-.3, 'intonaco', b); m.riquadro((X[i], b, -lz+.10), (X[i+1], b, -lz+.10), (X[i+1], b+h1-.3, -lz+.10), (X[i], b+h1-.3, -lz+.10), strato='assi', seg=(4, 4), tinta=.34)
    campata(m, (-lx, 0, -lz+r*.6), (-lx, 0, -r*.6), h1-.3, 'assi', b); campata(m, (-lx, 0, r*.6), (-lx, 0, lz-r*.6), h1-.3, 'assi', b); campata(m, (lx, 0, -r*.6), (lx, 0, -lz+r*.6), h1-.3, 'pietra', b)
    for z in (-lz, lz):
        m.trave((-lx-.6, b+h1-.15, z), (lx+.6, b+h1-.15, z), .30, .40, tinta=.52); m.trave((-lx, b+h1-.72, z), (lx, b+h1-.72, z), .18, .26, tinta=.48)
        if z > 0:
            for i in range(10): x = -lx+.5+i*(2*lx-1)/9; m.trave((x, b+h1-.62, z), (x, b+h1-.3, z), .12, .12, tinta=.46, testa=False)
    for x in (-lx, lx): m.trave((x, b+h1-.15, -lz-.6), (x, b+h1-.15, lz+.6), .30, .40, tinta=.52)
    for x in X: m.trave((x, b+h1-.15, -lz), (x, b+h1-.15, lz), .22, .28, tinta=.46, testa=False)
    for x in X: mensola(m, x, b+h1+.04, lz, 0, 1, .85); mensola(m, x, b+h1+.04, -lz, 180, 1, .85)
    for z in (0,): mensola(m, lx, b+h1+.04, z, 90, 1, .85); mensola(m, -lx, b+h1+.04, z, -90, 1, .85)
    gi = 1.40; A, B = lx+gi, lz+gi; y = b+h1-.12
    tetto(A, B, y, B*.9, g=B, prof=gi+.25, k=.85, alza=.36, spinta=.24, c=1.6, sporto=gi).costruisci(m, tinta=.5)
    q = (gi+.25)/B; y2 = y+B*.9*(.85*q+.15*q**1.9); lx2, lz2 = lx-.25, lz-.25
    m.blocco(-lx2, y+.5, -lz2, lx2, y2+.62, lz2, 'assi', tinta=.42, smusso=0, seg=1.0)
    for z in (-lz2, lz2): m.trave((-lx2-.5, y2+.12, z), (lx2+.5, y2+.12, z), .2, .22, tinta=.46); m.trave((-lx2-.7, y2+.52, z), (lx2+.7, y2+.52, z), .24, .28, tinta=.46)
    for x in (-lx2, lx2): m.trave((x, y2+.12, -lz2-.5), (x, y2+.12, lz2+.5), .2, .22, tinta=.46); m.trave((x, y2+.52, -lz2-.7), (x, y2+.52, lz2+.7), .24, .28, tinta=.46)
    for i in range(7): x = -lx2+2*lx2*i/6; m.trave((x, y2, lz2+.03), (x, y2+.6, lz2+.03), .13, .13, tinta=.48, testa=False)
    for x in np.linspace(-lx2, lx2, 4): mensola(m, x, y2+.60, lz2, 0, 1, .7); mensola(m, x, y2+.60, -lz2, 180, 1, .7)
    tetto(lx2+1.35, lz2+1.45, y2+.55, 3.7, g=2.2, alza=.50, spinta=.32, c=2.2, sporto=1.35, k=.52).costruisci(m, tinta=.5)
    # --- focolare con fuoco, camino di pietre, mantice
    m.spingi(1.25, b, 1.75); m.blocco(-1.15, 0, -.62, 1.15, .16, .62, tinta=.72, smusso=.04, cella=(1, 2)); m.blocco(-1.0, .14, -.5, 1.0, .70, .5, tinta=.60, smusso=.02, cella=(1, 2)); m.blocco(-1.2, .68, -.68, 1.2, .88, .68, tinta=.80, smusso=.05, cella=(1, 2))
    for x in (-.75, 0, .75): m.riquadro((x-.3, .2, .515), (x+.3, .2, .515), (x+.3, .64, .515), (x-.3, .64, .515), cella=(0, 2), tinta=.42)
    for i in range(16):
        a = i/16*2*np.pi; pietrone(m, .78*np.cos(a), .93, .44*np.sin(a), .12, 30+i, .18+m.r.uniform(-.05, .05))
    m.tornio([(.70, .90), (.5, 1.02), (0, 1.10)], 12, c=(0, 0, 0), cella=(1, 2), uvs=(4, 1), tappo=False, vento=.92, scala=(1, .6))
    if not L1:
        for i in range(26): a, d = m.r.uniform(0, 6.28), m.r.uniform(0, .55); pietrone(m, d*np.cos(a), 1.05, d*.6*np.sin(a), m.r.uniform(.05, .09), 60+i, .15, strato='sasso')
    m.togli()
    m.spingi(1.25, b, .35)
    m.tornio([(.86, .45), (.84, .95), (.60, 1.35), (.66, 1.42), (.62, 1.52), (.48, 1.9), (.44, 2.5), (.50, 2.56), (.50, 2.68), (.42, 2.74), (.40, 3.3)], 14, 'pietra', tinta=.22, uvs=(3, .5), tappo=False)
    m.blocco(-.92, 0, -.7, .92, .5, .55, 'pietra', tinta=.24); m.togli()
    # --- incudine su blocco lavorato
    m.spingi(3.95, b, 3.62, 12, 1/.76)                                                # la forgia si posa a 0.76: l'incudine resta a grandezza vera
    m.blocco(-.34, .06, -.23, .34, .56, .23, 'assi', tinta=.46); m.blocco(-.46, .54, -.31, .46, .66, .31, 'assi', tinta=.42, smusso=.04); m.blocco(-.48, .57, -.33, .48, .625, .33, tinta=.5, smusso=0, cella=(1, 2))
    for x in (-1, 1):
        for z in (-1, 1): m.trave((x*.46, 0, z*.31), (x*.35, .58, z*.22), .15, .15, tinta=.36, smusso=.2)
    m.trave((-.42, .15, .28), (.42, .15, .28), .06, .09, tinta=.24); m.trave((-.42, .15, -.28), (.42, .15, -.28), .06, .09, tinta=.24)
    fe = lambda x0, y0, z0, x1, y1, z1, t: m.blocco(x0, y0, z0, x1, y1, z1, tinta=t, smusso=.018, cella=(1, 2))
    fe(-.27, .66, -.17, .27, .73, .17, .75); fe(-.15, .72, -.09, .16, .84, .09, .55); fe(-.24, .82, -.12, .44, .97, .12, .95); fe(-.25, .965, -.115, .43, .985, .115, 1.6)     # piede, vita, corpo, piano lucido
    m.spazza([(-.22, .885, 0), (-.36, .895, 0), (-.52, .915, 0), (-.70, .945, 0)], [(.105, -.085), (.105, .075), (0, .10), (-.105, .075), (-.105, -.085), (0, -.105)], 'dettagli', scala=[1, .86, .55, .08], tinta=1.15, uvs=(.1, .1), uv0=(.30, .55)); m.togli()
    # --- casse, tavolo, rastrelliera, attrezzi
    cassa(m, 5.0, b, 1.9, .95, .85, .70, 8); cassa(m, 4.95, b, .9, .8, .62, .7, -12); cassa(m, 5.0, b+.86, 1.85, .55, .45, .5, -20); botte(m, .1, -2.0, y=b); botte(m, .85, -2.2, y=b); giara(m, 3.4, -2.2, y=b)
    m.spingi(3.4, b, 2.5, 0)
    m.togli()
    for i in range(7):                                                                # attrezzi appesi al muro di fondo
        x = -3.9+i*.33; m.trave((x, b+1.25, -lz+.2), (x, b+2.05, -lz+.2), .035, .035, tinta=.6, smusso=0); m.blocco(x-.10, b+1.98, -lz+.15, x+.10, b+2.10, -lz+.25, tinta=.7, cella=(1, 2))
    m.trave((-4.1, b+1.9, -lz+.16), (-1.7, b+1.9, -lz+.16), .05, .10, tinta=.5)
    for i in range(9): m.trave((-3.9+.02*i, b+.12+.13*(i % 3), -1.9+.17*(i//3)), (-2.9, b+.12+.13*(i % 3), -1.9+.17*(i//3)), .13, .13, tinta=m.var(), smusso=.25)   # legna
    return m

def tettoia():
    """Piccola tettoia di scandole accanto alla forgia, con rastrelliera e cavalletto."""
    m = nuova(6)
    for x in (-1.1, 1.1):
        for z in (-.65, .65): m.trave((x, 0, z), (x, 2.45, z), .20, .20, tinta=.5, passo=.8)
    for z in (-.65, .65): m.trave((-1.4, 2.42, z), (1.4, 2.42, z), .14, .18, tinta=.48); m.trave((-1.1, .75, z), (1.1, .75, z), .10, .12, tinta=.48)
    for x in (-1.1, 1.1): m.trave((x, 2.5, -.95), (x, 2.5, .95), .13, .16, tinta=.48); m.trave((x, .75, -.65), (x, .75, .65), .1, .12, tinta=.48)
    n = 8 if not L1 else 4                                                            # falde concave di scandole
    for sg in (1, -1):
        d = np.linspace(0, 1.15, n+1); y = 2.42+1.0*(.45*d/1.15+.55*(d/1.15)**1.7); xs = np.linspace(-1.75, 1.75, 11 if not L1 else 4)
        for j in range(n):
            P = np.stack([np.stack([xs*sg, y[j]+.05+.02*np.sin(xs*7+j), np.full(xs.shape, sg*(1.18-d[j]+.05))], -1), np.stack([xs*sg, y[j+1]+0*xs, np.full(xs.shape, sg*(1.18-d[j+1]))], -1)])
            vv = d[j]*.55, d[j+1]*.55; m.rete(P, np.stack([np.stack([xs*.5, np.full(xs.shape, vv[0])], -1), np.stack([xs*.5, np.full(xs.shape, vv[1])], -1)]), 'assi', .60)
        G = np.stack([np.stack([xs*sg, y[j]-.03+0*xs, np.full(xs.shape, sg*(1.2-d[j]))], -1) for j in range(n+1)]); m.rete(G, G[..., [0, 2]]*.5, 'assi', .36, gira=True)
    m.trave((-1.85, 3.46, 0), (1.85, 3.46, 0), .16, .16, tinta=.5)
    m.riquadro((-1.05, .8, -.62), (1.05, .8, -.62), (1.05, 2.3, -.62), (-1.05, 2.3, -.62), strato='assi', seg=(2, 2), doppio=True)
    for i in range(5): x = -.8+.4*i; m.trave((x, .2, -.4), (x+.05, 2.1, -.55), .045, .045, tinta=.6, smusso=0); m.riquadro((x-.05, 1.9, -.5), (x+.15, 1.9, -.5), (x+.05, 2.35, -.52), (x-.02, 2.3, -.52), cella=(1, 2), doppio=True)
    return m

def catasta():
    """Legna da ardere accatastata tra due paletti."""
    m = nuova(50); r = np.random.default_rng(50)
    for x in (-.98, .98): m.trave((x, 0, .2), (x*1.04, 1.12, .2), .09, .09, tinta=.42, smusso=.2)
    if L1: m.blocco(-.9, 0, -.40, .9, .86, .42, 'legno', tinta=.44, smusso=0); return m
    for j in range(6):
        for i in range(11-(j % 2)):
            x = -.84+.168*i+.084*(j % 2); q = r.uniform(.072, .088); a = r.uniform(0, 6.28, 3); m.trave((x+a[0]*.004, .08+.145*j, -.42-r.uniform(0, .06)), (x, .08+.145*j, .42+r.uniform(0, .09)), q*2, q*2, tinta=.44+r.uniform(-.10, .14), smusso=.32 if i % 3 else .0, passo=3)
    return m

def ceppo():
    """Ceppo per spaccare la legna, con l'accetta piantata e qualche ciocco."""
    m = nuova(51); m.tornio([(.40, 0), (.36, .10), (.33, .30), (.34, .50)], 12 if not L1 else 7, 'corteccia', (0, 0, 0), .46, (1, .6), tappo=False); k = 12; a = np.linspace(0, 2*np.pi, k+1)[:-1]
    m.grezzo(np.stack([.34*np.sin(a), 0*a+.50, .34*np.cos(a)], -1), np.stack([.625+.115*np.sin(a), .875+.115*np.cos(a)], -1), [[0, i, i+1] for i in range(1, k-1)], 'dettagli', .56)
    m.trave((.05, .56, .02), (.62, .96, .16), .045, .06, tinta=.58, smusso=.25); m.blocco(-.10, .44, -.02, .12, .66, .035, tinta=.85, smusso=.01, cella=(1, 2))
    for x, z, g in ((.62, -.25, 20), (.55, .52, 75), (-.60, .30, -30), (-.42, -.55, 100)): m.spingi(x, .07, z, g); m.trave((-.22, 0, 0), (.22, .01, 0), .15, .13, tinta=m.var(.1), smusso=.3); m.togli()
    return m

def cesti():
    """Ceste di vimini colme di carbone e di minerale."""
    m = nuova(52); cesto(m, 0, 0, .52, .34, pieno=.16); cesto(m, .72, .12, .40, .27, pieno=.30); cesto(m, .30, .62, .34, .24, pieno=.18)
    if not L1:
        for i in range(12): d, a = m.r.uniform(.4, .75), m.r.uniform(.2, 2.6); pietrone(m, .3+d*np.cos(a), .03, .35+d*np.sin(a), m.r.uniform(.035, .06), 200+i, .16)
        for x, z, h, r0 in ((0, 0, .52, .34), (.72, .12, .40, .27)):
            for sg in (-1, 1): m.spazza([(x+sg*(r0-.02), h-.02, z-.09), (x+sg*(r0+.02), h+.09, z-.05), (x+sg*(r0+.02), h+.09, z+.05), (x+sg*(r0-.02), h-.02, z+.09)], [(.018, -.018), (.018, .018), (-.018, .018), (-.018, -.018)], 'dettagli', uvs=(.1, .1), uv0=(.05, .80), tinta=.5)
        for i in range(9): a = i*.7; pietrone(m, .18*np.cos(a), .52, .18*np.sin(a), .07, 220+i, .14)
    return m

def mola():
    """Mola ad acqua per affilare: ruota di arenaria sul telaio, con la manovella."""
    m = nuova(53); m.leggero = False; c = np.linspace(0, 2*np.pi, (17 if not L1 else 13))[:-1]; sez = np.stack([.36*np.cos(c), .36*np.sin(c)], -1); m.spazza([(-.075, .74, 0), (.075, .74, 0)], sez, 'sasso', tinta=.56, uvs=(.6, .6))
    for x in (-.24, .24):
        for z in (-1, 1): m.trave((x*1.25, 0, z*.46), (x, .80, z*.05), .08, .09, tinta=.46, smusso=.2)
        m.trave((x*1.2, .26, -.34), (x*1.2, .26, .34), .06, .07, tinta=.44)
    m.trave((-.30, .22, -.30), (.30, .22, -.30), .06, .07, tinta=.44); m.trave((-.42, .74, 0), (.36, .74, 0), .05, .05, tinta=.4); m.trave((.36, .74, 0), (.36, .52, .06), .045, .05, tinta=.42); m.trave((.34, .52, .06), (.52, .52, .06), .045, .045, tinta=.5)
    m.blocco(-.20, .18, -.26, .20, .36, .26, 'assi', tinta=.42); return m

def secchi():
    """Due secchi di doghe con manico, uno rovesciato."""
    m = nuova(54)
    for x, z, g in ((0, 0, 0), (.52, .2, 50)):
        m.spingi(x, 0, z, g); m.tornio([(.15, 0), (.20, .36), (.18, .36), (.14, .06), (0, .06)], 12 if not L1 else 6, 'assi', (0, 0, 0), .46, (1, .5), tappo=False)
        if not L1:
            for y, r0 in ((.07, .163), (.27, .190)): m.tornio([(r0+.006, y-.018), (r0+.012, y), (r0+.008, y+.018)], 12, cella=(1, 2), tinta=.55, tappo=False)
            t = np.linspace(0, np.pi, 8); m.spazza(np.stack([-.19*np.cos(t), .35+.20*np.sin(t), 0*t], -1), [(.012, -.012), (.012, .012), (-.012, .012), (-.012, -.012)], 'dettagli', uvs=(.1, .1), uv0=(.05, .80), tinta=.45)
        m.togli()
    return m

def cavalletto():
    m = nuova(7)
    for x in (-.42, .42): m.trave((x, 0, -.34), (x, .95, .05), .08, .08, tinta=.5); m.trave((x, 0, .34), (x, .95, -.05), .08, .08, tinta=.5)
    m.trave((-.6, .92, 0), (.6, .92, 0), .12, .12, tinta=.52); m.trave((-.42, .35, 0), (.42, .35, 0), .06, .08, tinta=.5); return m

def stendardo(stoffa=True):
    m = nuova(8); m.blocco(-.42, 0, -.42, .42, .22, .42, 'pietra', tinta=.48); m.blocco(-.3, .2, -.3, .3, .48, .3, 'pietra', tinta=.52)
    m.tornio([(.115, .4), (.12, 2.2), (.105, 4.4), (.085, 6.1)], 9, 'legno', tinta=.5, tappo=False); m.tornio([(.10, 6.05), (.14, 6.12), (.09, 6.22), (.05, 6.42), (0, 6.5)], 8, 'legno', tinta=.45, tappo=False)
    m.trave((-.62, 5.45, 0), (1.22, 5.53, 0), .11, .13, tinta=.5, passo=.4, storta=.03)
    for q in (.0,): m.tornio([(.16, 5.32), (.17, 5.5), (.16, 5.68)], 9, c=(0, 0, 0), cella=(0, 3), uvs=(2, 1), tappo=False)
    m.trave((.05, 4.75, 0), (.62, 5.45, 0), .07, .07, tinta=.48)
    telo(m, .34, 1.04, 5.36, 3.0, uv=(.004, .996)); 
    for x in (.40, .60, .80, .98): m.tornio([(.03, 5.34), (.05, 5.44), (.03, 5.60)], 5, c=(x, 0, 0), cella=(0, 3), tappo=False)
    return m

def telo(m, x0, x1, y, l, uv=(0, 1), strato='stoffe', u0=.004, u1=.496, punte=True, z=0., onda=.05, tinta=.5):
    """Drappo che pende, due punte in basso, con peso del vento crescente verso il fondo."""
    n, k = (14, 8) if not L1 else (5, 4); a = np.linspace(0, 1, k+1); b = np.linspace(0, 1, n+1); A, B = np.meshgrid(a, b); fondo = np.abs(2*A-1)*.42/l if punte else 0
    BB = B*(1-(.42/l if punte else 0)+fondo); P = np.stack([x0+(x1-x0)*A, y-l*BB, z+onda*np.sin(A*7+B*3)*np.minimum(B*3, 1)+.03*np.sin(B*9)], -1)
    V = uv[0]+(uv[1]-uv[0])*BB; U = u0+(u1-u0)*A; w = .42*B*(.75+.25*A); m.rete(P[::-1], np.stack([U, V], -1)[::-1], strato, tinta, w[::-1]); m.rete(P[::-1]-A3(0, 0, .006), np.stack([U, V], -1)[::-1], strato, tinta-.06, w[::-1], gira=True)

def lanterna():
    """Lanterna di pietra alta 3 m con tettuccio e luce calda."""
    m = nuova(9); m.leggero = False; m.blocco(-.62, 0, -.62, .62, .26, .62, 'pietra', tinta=.48, smusso=.05); m.blocco(-.46, .25, -.46, .46, .62, .46, 'pietra', tinta=.52, smusso=.06)
    m.tornio([(.30, .6), (.33, .74), (.23, .82), (.21, 1.55), (.25, 1.66), (.38, 1.78), (.42, 1.90)], 8, 'sasso', tinta=.5, uvs=(1, .5), giro=np.pi/8)
    for x in (-.27, .27):
        for z in (-.27, .27): m.trave((x, 1.88, z), (x, 2.48, z), .10, .10, tinta=.40, smusso=.1)
    for g in range(4): m.spingi(0, 0, 0, g*90); m.riquadro((-.25, 1.92, .23), (.25, 1.92, .23), (.25, 2.46, .23), (-.25, 2.46, .23), cella=(1, 0), tinta=.6, vento=.86); m.togli()
    m.blocco(-.36, 2.44, -.36, .36, 2.54, .36, 'legno', tinta=.4)
    t = Tetto(.66, .66, 2.50, .52, g=.66, k=.45, alza=.08, spinta=.05, c=.5, sporto=.1, passo=.11, corso=.15, kc=.34, ricco=not L1); t.costruisci(m, travetti=False, figure=False, colmo=False, sott=.05, tinta=.5) if not L1 else Tetto(.66, .66, 2.50, .52, g=.66, k=.45, alza=.08, c=.5, passo=.33, corso=.3, ricco=False).costruisci(m, False, False, colmo=False, sott=.05)
    m.tornio([(.13, 2.98), (.15, 3.06), (.07, 3.12), (.13, 3.22), (.09, 3.34), (0, 3.46)], 8, 'pietra', tinta=.42, tappo=False); return m

def staccionata():
    """Modulo da 2 m, pali grezzi."""
    m = nuova(10)
    for x in (-1, 0): m.trave((x, 0, 0), (x+m.r.uniform(-.02, .02), 1.02+m.r.uniform(-.04, .05), 0), .15, .15, tinta=m.var(), smusso=.22); m.tornio([(.10, 1.02), (.11, 1.08), (.05, 1.17), (0, 1.19)], 7, 'legno', c=(x, 0, 0), tappo=False)
    for y in (.82, .42): m.trave((-1.1, y, .05), (1.1, y+m.r.uniform(-.03, .03), .05), .08, .13, tinta=m.var(), smusso=.2, storta=.02)
    return m

def paletto():
    m = nuova(11); m.tornio([(.15, 0), (.145, .5), (.13, .72), (.09, .80), (0, .82)], 9, 'legno', tinta=.5, tappo=False); m.tornio([(.155, .48), (.17, .54), (.155, .60)], 9, cella=(0, 3), uvs=(2, 1), tappo=False); return m

def bancarella():
    """Bancarella delle stoffe: tenda a righe con bordo smerlato, banco, rotoli, drappi appesi."""
    m = nuova(12); X, Z = 2.3, 1.5
    for x in (-X, 0, X): m.trave((x, 0, Z), (x, 2.62, Z), .17, .17, tinta=.5, smusso=.2); m.trave((x, 0, -Z), (x, 3.75, -Z), .17, .17, tinta=.48, smusso=.2)
    m.trave((-X-.3, 2.60, Z), (X+.3, 2.60, Z), .13, .15, tinta=.48); m.trave((-X-.3, 3.72, -Z), (X+.3, 3.72, -Z), .13, .15, tinta=.48)
    for x in (-X, 0, X): m.trave((x, 2.6, Z+.3), (x, 3.75, -Z-.1), .10, .12, tinta=.46)
    # tenda con pance tra i travetti e bordo smerlato
    nx, nz = (56, 10) if not L1 else (8, 3); q = np.linspace(-1, 1, nx+1); t = np.linspace(0, 1, nz+1); Q, T = np.meshgrid(q, t); zz = Z+.75-(2*Z+1.05)*T; panc = -.13*np.sin(np.abs((Q+1) % 1)*np.pi)*np.sin(np.pi*np.clip(T*1.1, 0, 1)); yy = 2.60+1.18*T+.10*np.sin(T*3.1)+panc+.05+.030*np.sin(np.abs((Q+1) % 1-.5)*34+T*5)*np.sin(np.pi*T)**.5-.05*np.sin(np.pi*T)*np.abs(np.sin(Q*2.2*np.pi))
    P = np.stack([Q*(X+.45), yy, zz], -1); U = .502+(Q*.5+.5)*.496; V = .49-.48*T; w = .10*(1-T)
    m.rete(P, np.stack([U, V], -1), 'stoffe', .54, w); m.rete(P-A3(0, .012, 0), np.stack([U, V], -1), 'stoffe', .40, w, gira=True)
    s = np.linspace(-1, 1, 105 if not L1 else 17); on = .19+.10*np.abs(np.sin((s+1)*13*np.pi/2))+.035*np.sin(s*41+1)+.03*np.sin(s*97)+.10*np.exp(-((s-.37)/.03)**2); on0 = np.interp(s, q, yy[0])
    B = np.stack([np.stack([s*(X+.45), on0-on, np.full(s.shape, Z+.77)], -1), np.stack([s*(X+.45), on0, np.full(s.shape, Z+.75)], -1)]); UU = np.stack([np.stack([.502+(s*.5+.5)*.496, .49+0*s], -1), np.stack([.502+(s*.5+.5)*.496, .44+0*s], -1)]); W = np.stack([np.full(s.shape, .30), np.full(s.shape, .10)])
    m.rete(B, UU, 'stoffe', .50, W); m.rete(B-A3(0, 0, .01), UU, 'stoffe', .42, W, gira=True)
    for sx in (-1, 1):                                                                # fianchi della tenda
        z = np.linspace(-Z-.30, Z+.75, 25); y = np.interp(z, zz[::-1, 0], yy[::-1, 0]); o = .22+.08*np.abs(np.sin(np.arange(25)*np.pi/3)); C = np.stack([np.stack([np.full(25, sx*(X+.46)), y-o, z], -1), np.stack([np.full(25, sx*(X+.45)), y, z], -1)]); uu = np.stack([np.stack([.502+np.linspace(0, .33, 25), np.full(25, .49)], -1), np.stack([.502+np.linspace(0, .33, 25), np.full(25, .44)], -1)]); W = np.stack([np.full(25, .25), np.full(25, .08)])
        m.rete(C, uu, 'stoffe', .48, W, gira=sx > 0); m.rete(C+A3(-sx*.01, 0, 0), uu, 'stoffe', .42, W, gira=sx < 0)
    # banco a due ripiani
    for zc, h in ((.95, .80), (.05, 1.12)):
        m.riquadro((-X+.1, h, zc+.45), (X-.1, h, zc+.45), (X-.1, h, zc-.45), (-X+.1, h, zc-.45), strato='assi', uv=(0, 0, .9, 2.2), seg=(1, 5)); m.trave((-X+.05, h-.06, zc+.47), (X-.05, h-.06, zc+.47), .07, .16, tinta=.46)
        for x in (-X+.2, -.7, .7, X-.2): m.trave((x, 0, zc+.36), (x, h-.05, zc+.36), .11, .11, tinta=.46)
        m.riquadro((-X+.2, .1, zc+.30), (X-.2, .1, zc+.30), (X-.2, h-.1, zc+.30), (-X+.2, h-.1, zc+.30), strato='assi', seg=(1, 4), tinta=.38)
    def rotolo(x, y, z, r, l, c, giro):
        m.spingi(x, y, z, giro); a = np.linspace(0, 2*np.pi, 15 if not L1 else 6); k = .5+c/12
        f = m.r.uniform(0, 6.28, 2); us = np.array([-.5, -.47, -.42, -.33, -.12, .12, .33, .42, .47, .5]) if not L1 else np.linspace(-.5, .5, 4); R_ = lambda u: r*(1+.045*np.sin(a*3+f[0]+u*5)*(np.abs(u) > .3)+.030*np.sin(a*5+f[1])*(np.abs(u) > .4)-.10*(np.abs(u) > .49)+.02*np.sin(u*11+f[1]))      # pieghe alle estremità: la stoffa non è un tubo
        P = np.stack([np.stack([np.full(a.shape, u*l), R_(u)*np.sin(a), R_(u)*np.cos(a)], -1) for u in us]); UU = np.stack([np.stack([k+.004+(.0753)*np.abs(((a/(np.pi)) % 2)-1), np.full(a.shape, .52+.45*(u+.5))], -1) for u in us]); m.rete(P, UU, 'stoffe', .44+m.r.uniform(-.07, .07), gira=False)
        for sg in (-1, 1): m.grezzo(np.stack([np.full(len(a)-1, sg*l/2), r*np.sin(a[:-1]), r*np.cos(a[:-1])], -1), np.stack([.625+.118*np.sin(a[:-1]), .625+.118*np.cos(a[:-1])], -1), [[0, i, i+1] if sg > 0 else [0, i+1, i] for i in range(1, len(a)-2)], 'dettagli', .5+.10*(c % 3))
        m.togli()
    ii = 0
    for x in np.arange(-X+.60, X-.3, .92):                                            # file di rotoli: alcuni di testa, altri di fianco; qualche lembo pende dal banco
        c = m.r.permutation(6)
        for k, (z, y, r0) in enumerate(((1.16, .945, .135), (.86, .95, .14), (1.00, 1.18, .125))): rotolo(x+m.r.uniform(-.05, .05), y, z, r0, .84+.10*(k == 1), int(c[k]), m.r.uniform(-14, 14))
        k = .5+(0, 3, 1, 4, 0)[ii % 5]/12
        if ii % 2 == 0: telo(m, x-.34, x+.30, .845, .40, (.60, .98), u0=k+.004, u1=k+.079, punte=False, z=1.485, onda=.028, tinta=.46); m.riquadro((x-.34, .846, 1.485), (x+.30, .846, 1.485), (x+.30, .815, 1.18), (x-.34, .815, 1.18), strato='stoffe', uv=(k+.004, .60, k+.079, .52), tinta=.46)
        for k, (z, y, r0) in enumerate(((.28, 1.265, .14), (-.04, 1.27, .145), (.12, 1.51, .13))):
            if ii % 2 == 0 or k == 2: rotolo(x+m.r.uniform(-.05, .05), y, z, r0, .9, int(c[3+k]), m.r.uniform(-10, 10))
            else: [rotolo(x-.28+.28*j, 1.265+.0*j, .16, .13, .72, int(c[(j+k) % 6]), 90+m.r.uniform(-8, 8)) for j in range(3)] if k == 0 else None
        ii += 1
    for i in range(7):                                                                # drappi appesi
        x0 = -X+.35+i*.62; k = .5+(i % 6)/12; telo(m, x0, x0+.52, 2.55, 1.0+.12*(i % 3), (.52, .98), u0=k+.004, u1=k+.079, punte=False, z=Z-.35-.9*(i % 2), onda=.03)
    for z in (Z-.35, Z-1.25): m.trave((-X, 2.58, z), (X, 2.58, z), .045, .045, tinta=.5, smusso=0)
    cassa(m, -X+.45, 0, Z+.42, .86, .58, .52, 3, tinta=.62); cesto(m, -X+1.22, Z+.45, .52, .25); giara(m, -X+1.80, Z+.55, .92, .40); giara(m, -X+2.5, Z+.35, .6, .24, tinta=.62); cassa(m, 1.4, 0, Z+.45, .9, .55, .6, -8)
    return m

def tavolo():
    m = nuova(13); m.riquadro((-.9, .82, .45), (.9, .82, .45), (.9, .82, -.45), (-.9, .82, -.45), strato='assi', uv=(0, 0, .5, .9)); m.trave((-.92, .78, .45), (.92, .78, .45), .06, .10, tinta=.5); m.trave((-.92, .78, -.45), (.92, .78, -.45), .06, .10, tinta=.5)
    for x in (-.8, .8):
        for z in (-.36, .36): m.trave((x, 0, z), (x, .78, z), .10, .10, tinta=.48)
    
    for g in (0, 180): m.spingi(0, 0, 0, g); m.riquadro((-.78, .06, .38), (.78, .06, .38), (.78, .76, .38), (-.78, .76, .38), strato='assi', seg=(1, 3), tinta=.50); m.trave((-.8, .40, .39), (.8, .40, .39), .04, .08, tinta=.46); m.riquadro((.80, .06, .34), (.80, .06, -.34), (.80, .76, -.34), (.80, .76, .34), strato='assi', tinta=.48); m.togli()
    giara(m, .5, 0, .34, .13, y=.83); giara(m, .15, .1, .24, .10, y=.83, tinta=.62); cesto(m, -.45, 0, .2, .22, y=.83, pieno=.6); return m
def casse(): m = nuova(14); cassa(m, 0, 0, 0, .95, .72, .7, 5); cassa(m, .12, .73, -.02, .7, .5, .55, -14); cassa(m, 1.0, 0, .1, .7, .5, .6, 20); return m
def giare(): m = nuova(15); giara(m, 0, 0, 1.0, .40); giara(m, .75, .15, .72, .29, tinta=.6); giara(m, .3, .62, .5, .2, tinta=.45); return m
def botti(): m = nuova(16); botte(m, 0, 0); botte(m, .75, .1); botte(m, .35, .65, .8, .3); return m
def sacchi():
    m = nuova(17)
    for x, z, s in ((0, 0, 1), (.55, .1, .9), (.25, .45, .85)): m.tornio([(.24*s, 0), (.31*s, .12*s), (.30*s, .38*s), (.18*s, .58*s), (.08*s, .64*s), (.13*s, .72*s), (0, .70*s)], 9, 'intonaco', (x, 0, z), .52, (1, .6), tappo=False)
    return m
def pozzo():
    m = nuova(18); m.tornio([(.95, 0), (.95, .16), (.86, .18), (.86, .85), (.95, .88), (.95, 1.0), (.72, 1.0), (.72, .3)], 14, 'pietra', uvs=(3, .5), tappo=False)
    for x in (-1.05, 1.05): m.trave((x, 0, 0), (x, 2.5, 0), .16, .16, tinta=.5)
    m.trave((-1.25, 1.75, 0), (1.25, 1.75, 0), .14, .14, tinta=.5, smusso=.3); m.tornio([(.13, 0), (.13, .5)], 8, cella=(0, 3), c=(0, 1.75, 0)) if 0 else None
    tetto(1.7, 1.1, 2.45, .95, g=0, alza=.25, spinta=.15, c=1., sporto=.8, tim=.3).costruisci(m, tinta=.5); return m
def carretto():
    m = nuova(19); m.riquadro((-1.1, .72, .55), (1.1, .72, .55), (1.1, .72, -.55), (-1.1, .72, -.55), strato='assi', uv=(0, 0, .6, 1.1), doppio=True)
    for z in (-.55, .55):
        m.trave((-1.2, .70, z), (2.3, .74, z), .09, .11, tinta=.5); m.riquadro((-1.1, .72, z), (1.1, .72, z), (1.1, 1.08, z), (-1.1, 1.08, z), strato='assi', uv=(0, 0, 1.1, .2), doppio=True)
        c = A3(-.15, .52, z*1.28); a = np.linspace(0, 2*np.pi, 17); V = c+np.stack([.50*np.cos(a), .50*np.sin(a), 0*a], -1); m.spazza(V, [(.05, -.045), (.05, .045), (-.05, .045), (-.05, -.045)], 'legno', su=(0, 0, 1), tinta=.45, uvs=(.5, .5), tappi=False)
        for k in range(8): e = A3(np.cos(k*np.pi/4), np.sin(k*np.pi/4), 0); m.trave(c+e*.06, c+e*.48, .05, .05, tinta=.5, testa=False, smusso=0)
        m.trave(c-A3(0, 0, .09), c+A3(0, 0, .09), .15, .15, tinta=.4, smusso=.25)
    botte(m, -.5, 0, .8, .3, y=.73); m.spingi(.45, .73, 0); [m.tornio([(.22, 0), (.29, .12), (.27, .34), (.10, .52), (.13, .6), (0, .58)], 8, 'intonaco', (x, 0, z), .52, (1, .6), tappo=False) for x, z in ((0, .2), (.05, -.25))]; m.togli(); return m
def staccionata_rotta():
    """Resti di un recinto: un palo storto, una traversa caduta."""
    m = nuova(30); m.trave((-1, -.1, 0), (-.86, .86, .10), .15, .15, tinta=.44, smusso=.22); m.trave((0, -.1, 0), (-.04, .52, -.05), .15, .15, tinta=.40, smusso=.22); m.trave((-1.15, .70, .10), (.35, .10, .16), .08, .13, tinta=.42, smusso=.2, storta=.03); m.trave((-.2, .06, .5), (1.5, .07, .18), .08, .12, tinta=.38, smusso=.2, storta=.05); return m

def ponte():
    """Ponticello di assi sul ruscello: 3.4 m di largo, 6 m di lungo, corre lungo Z."""
    m = nuova(31)
    for x in (-1.5, 0, 1.5): m.trave((x, .02, -3.1), (x, .02, 3.1), .26, .24, tinta=.42)
    n = 22
    for i in range(n): z = -3.0+6.0*(i+.5)/n; w = 1.72+m.r.uniform(-.06, .06); m.trave((-w, .18+m.r.uniform(-.008, .008), z), (w, .18+m.r.uniform(-.008, .008), z), 6.0/n-.02, .08, tinta=m.var(.10), smusso=.1, passo=3)
    for sx in (-1, 1):
        for z in (-2.85, -.95, .95, 2.85): m.trave((sx*1.66, -.5, z), (sx*1.66, 1.02, z), .15, .15, tinta=.5, smusso=.2); m.tornio([(.10, 1.0), (.11, 1.06), (.05, 1.15), (0, 1.17)], 7, 'legno', c=(sx*1.66, 0, z), tappo=False)
        m.trave((sx*1.66, .90, -3.0), (sx*1.66, .90, 3.0), .09, .12, tinta=.5, smusso=.2); m.trave((sx*1.66, .52, -2.9), (sx*1.66, .52, 2.9), .07, .09, tinta=.48, smusso=.2)
        for z in (-3.1, 3.1): m.blocco(sx*1.66-.35, -.6, z-.3, sx*1.66+.35, .12, z+.3, 'pietra', tinta=.45, smusso=.06)
    return m

def rovina_arco():
    """Muro antico con porta tonda, spezzato in alto."""
    m = nuova(32); r = np.random.default_rng(32); R0, yc, W, sp = 1.55, 1.55, 3.6, .42; an = np.linspace(-np.pi*.27, np.pi*1.27, 49); cs, sn = np.cos(an), np.sin(an)
    alto = 3.9+.5*np.sin(cs*2.1+1)-1.7*np.clip(cs*1.3-.25, 0, 1)**1.2; alto = np.round((alto+r.uniform(-.12, .12, 49))/.32)*.32
    t = np.minimum(W/np.maximum(np.abs(cs), 1e-3), np.where(sn > 0, (alto-yc)/np.maximum(sn, 1e-3), 9)); ex = np.clip(cs*t, -W, W); ey = np.maximum(yc+sn*t, 0); ix = R0*cs; iy = np.maximum(yc+R0*sn, 0)
    q = np.linspace(0, 1, 5)[:, None]; X = ix+(ex-ix)*q; Y = iy+(ey-iy)*q; UV = np.stack([X*.5, -Y*.5], -1)
    m.rete(np.stack([X, Y, np.full(X.shape, sp)], -1), UV, 'pietra', .46, gira=True); m.rete(np.stack([X, Y, np.full(X.shape, -sp)], -1), UV, 'pietra', .44)
    for a, b, g in ((ix, iy, True), (ex, ey, False)):
        z = np.array([-sp, sp])[:, None]*np.ones((1, 49)); m.rete(np.stack([np.stack([a, a]), np.stack([b, b]), z], -1), np.stack([np.stack([an, an])*.8, z*.5], -1), 'sasso', .46, gira=g)
    for zz in (sp, -sp):                                                              # ghiera rilevata
        for i in range(0, 48, 3):
            a0, a1 = an[i]+.01, an[min(i+3, 48)]-.01; c = A3(np.cos((a0+a1)/2)*(R0+.17), yc+np.sin((a0+a1)/2)*(R0+.17), zz); d = A3(-np.sin((a0+a1)/2), np.cos((a0+a1)/2), 0)
            if c[1] < .1 or r.random() < .10: continue
            m.trave(c-d*(R0+.17)*(a1-a0)*.5, c+d*(R0+.17)*(a1-a0)*.5, .16, .36, su=unit(c-A3(0, yc, zz)), strato='sasso', smusso=.15, tinta=m.var(.08))
    m.blocco(-W-.3, 0, -.75, -1.0, .30, .75, 'pietra', tinta=.44, smusso=.06); m.blocco(1.0, 0, -.75, W+.3, .30, .75, 'pietra', tinta=.44, smusso=.06); return m

def _colonna_rotta(m, h, seme):
    m.blocco(-.62, 0, -.62, .62, .28, .62, 'pietra', tinta=.45, smusso=.06); y = .27; i = 0
    m.tornio([(.55, y), (.57, y+.08), (.46, y+.18), (.42, y+.24)], 14, 'sasso', tinta=.48, uvs=(2, .5), tappo=False); y += .22
    while y < h: k = min(.95, h-y+.25); a = m.r.uniform(-.02, .02, 2); m.tornio([(.405, y), (.42, y+.04), (.41, y+k-.05), (.39, y+k)], 14, 'sasso', (a[0], 0, a[1]), m.var(.07), (2, .5)); y += k; i += 1
    pietrone(m, .05, y, 0, .37, seme, .46, .42)
def rovina_colonna(): m = nuova(33); _colonna_rotta(m, 3.1, 5); return m
def rovina_moncone(): m = nuova(34); _colonna_rotta(m, .8, 8); return m
def rovina_blocchi():
    """Conci e rocchi caduti."""
    m = nuova(35)
    for x, z, a, b, h, g in ((0, 0, .9, .55, .5, 12), (1.1, .5, .7, .5, .42, -35), (.5, -.9, .6, .45, .4, 70), (-1.0, .7, .5, .45, .36, 40), (.35, .05, .6, .45, .38, -20)):
        y = .46 if (x, z) == (.35, .05) else -.06; m.spingi(x, y, z, g); m.blocco(-a/2, 0, -b/2, a/2, h, b/2, 'pietra', tinta=m.var(.08), smusso=.07); m.togli()
    c = np.linspace(0, 2*np.pi, 13)[:-1]; m.spazza([(-1.7, .36, -.6), (-1.3, .36, -.9), (-.85, .36, -1.25)], np.stack([.40*np.cos(c), .40*np.sin(c)], -1), 'sasso', tinta=.47, uvs=(.5, .8)); return m

def segnavia():
    m = nuova(36); m.trave((0, 0, 0), (.04, 2.3, 0), .15, .15, tinta=.48, smusso=.2)
    for y, a, l in ((1.95, 8, 1.05), (1.60, 172, .95)):
        m.spingi(.02, y, 0, a); m.riquadro((-.15, 0, .10), (l, 0, .10), (l, .27, .10), (-.15, .27, .10), strato='assi', uv=(0, .1, .13, .6), doppio=True, tinta=.6); m.trave((-.18, .135, .07), (l, .135, .07), .05, .27, tinta=.55); m.togli()
    pietrone(m, .1, .05, .12, .22, 3); pietrone(m, -.16, .04, -.08, .2, 4); return m

def rastrelliera():
    """Rastrelliera d'armi: lance, alabarde e uno scudo tondo col sole."""
    m = nuova(40)
    for x in (-.95, .95): m.trave((x, 0, 0), (x, 1.35, 0), .13, .13, tinta=.46, smusso=.2); m.trave((x, .05, -.42), (x, .05, .42), .12, .12, tinta=.42)
    for y in (.45, 1.18): m.trave((-1.15, y, 0), (1.15, y, 0), .09, .11, tinta=.5)
    for i, x in enumerate((-.7, -.35, 0, .35, .7)):
        h = 2.25+.12*(i % 2); m.trave((x, .08, .22), (x+.02, h, -.10), .042, .042, tinta=.56, smusso=.25)
        if i % 2: m.spazza([(x+.02, h-.05, -.10), (x+.02, h+.18, -.13), (x+.02, h+.42, -.16)], [(.05, 0), (0, .012), (-.05, 0), (0, -.012)], 'dettagli', scala=[.7, 1, .05], tinta=.85, uvs=(.1, .1), uv0=(.30, .55), su=(0, 0, 1))
        else: P = np.array([(0, 0), (.20, .05), (.27, .24), (.16, .40), (.04, .44)]); m.grezzo(np.stack([x+.02+P[:, 0], h-.12+P[:, 1], np.full(5, -.09)], -1), np.stack([.30+P[:, 0]*.3, .55+P[:, 1]*.3], -1), [[0, i_, i_+1] for i_ in range(1, 4)]+[[0, i_+1, i_] for i_ in range(1, 4)], 'dettagli', .85)
    c = np.linspace(0, 2*np.pi, 17)[:-1]; m.grezzo(np.stack([-.42+.40*np.cos(c), .62+.40*np.sin(c), np.full(16, .30)], -1), np.stack([(.5+.47*np.cos(c))/4, (2.5-.47*np.sin(c))/4], -1), [[0, k, k+1] for k in range(1, 15)]+[[0, k+1, k] for k in range(1, 15)], 'dettagli', .62)
    return m

def pagoda():
    """Pagoda di pietra e legno a tre ordini, si vede da lontano sui pendii e in cima ai pinnacoli."""
    m = nuova(20); m.leggero = True; m.blocco(-2.6, -2.5, -2.6, 2.6, .5, 2.6, 'pietra', tinta=.45); y = .5
    for i, w in enumerate((2.3, 1.75, 1.2)):
        for g in range(4): m.spingi(0, 0, 0, g*90); m.riquadro((-w, y, w), (w, y, w), (w, y+1.75, w), (-w, y+1.75, w), cella=(0, 0), tinta=.40); [m.trave((x*w, y, w), (x*w, y+1.8, w), .2, .2, tinta=.45) for x in (-1, 0)]; m.togli()
        q = w+1.05; Tetto(q, q, y+1.65, 1.25+.6*(i == 2), g=q, prof=1.45 if i < 2 else None, k=.7, alza=.55, spinta=.3, c=1.3, passo=.62, corso=.9, ricco=False).costruisci(m, False, False, colmo=False, tinta=.42); y += 2.35
    m.tornio([(.25, y+.7), (.32, y+1.0), (.12, y+1.2), (.22, y+1.6), (.05, y+2.2), (0, y+3.0)], 6, 'pietra', tinta=.35, tappo=False); return m
def muretto():
    m = nuova(21); m.blocco(-2, 0, -.22, 2, .95, .22, 'pietra', tinta=.48, seg=1.0); m.blocco(-2.02, .94, -.32, 2.02, 1.08, .32, 'pietra', tinta=.44, seg=1.3); return m

TUTTI = dict(catasta=catasta, ceppo=ceppo, cesti=cesti, mola=mola, secchi=secchi, portale=portale, casa_alta=casa_alta, padiglione=padiglione, casa_bassa=casa_bassa, forgia=forgia, tettoia=tettoia, cavalletto=cavalletto, stendardo=stendardo, lanterna=lanterna, staccionata=staccionata, paletto=paletto, bancarella=bancarella, tavolo=tavolo, casse=casse, giare=giare, botti=botti, sacchi=sacchi, pozzo=pozzo, carretto=carretto, pagoda=pagoda, muretto=muretto, staccionata_rotta=staccionata_rotta, ponte=ponte, rovina_arco=rovina_arco, rovina_colonna=rovina_colonna, rovina_moncone=rovina_moncone, rovina_blocchi=rovina_blocchi, segnavia=segnavia, rastrelliera=rastrelliera)
if __name__ == '__main__':
    pulisci(); fatti = []
    for n, f in TUTTI.items():
        if SOLO and n not in SOLO: continue
        mm = f()
        if not mm.P: continue
        grande = n in ('casa_alta', 'padiglione', 'casa_bassa', 'forgia', 'portale', 'bancarella', 'tettoia')   # sotto gronde e tende il buio e vero
        fatti.append(in_blender(mm, n, campioni=32 if L1 else 64, ao_dist=2.2 if n == 'bancarella' else 4.5 if grande else 1.8, minimo=.30 if n == 'bancarella' else .04 if grande else .15))
    esporta(fatti, sys.argv[1])
