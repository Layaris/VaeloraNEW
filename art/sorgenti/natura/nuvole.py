"""Cumuli: 8 nuvole con volume vero (rumore 3D scavato, luce che si spegne attraversandole), composte in un cielo panoramico.
Uscita RGB: R = luce, G = copertura, B = pancia grigia. Il motore le colora secondo l'ora."""
import sys, os; sys.dont_write_bytecode = True
import numpy as np
from PIL import Image
from scipy import ndimage as nd
r = np.random.default_rng(12)
def rumore3(forma, celle, ott=5):
    t = np.zeros(forma, 'f4'); a = 1; tot = 0
    for o in range(ott):
        g = r.random([max(2, int(np.ceil(s/celle*2**o))+3) for s in forma]).astype('f4'); z = nd.zoom(g, [s/(q-3) for s, q in zip(forma, g.shape)], order=2 if o < 3 else 1)[tuple(slice(0, s) for s in forma)]
        t += a*z; tot += a; a *= .52
    return t/tot
def nuvola(W=300, H=200, D=130, torri=9):
    y, z, x = np.mgrid[0:H, 0:D, 0:W].astype('f4'); d = np.full((H, D, W), -9., 'f4'); base = H*.20
    for i in range(torri*4):
        cx = W/2+r.normal(0, W*.17); al = np.exp(-((cx-W/2)/(W*.22))**2); R = r.uniform(12, 34)*(.55+.6*al); cy = base+R*.35+r.random()**1.5*al*H*.48; cz = D/2+r.normal(0, D*.13); R = min(R, cx-6, W-cx-6, H-cy-9) if min(cx-6, W-cx-6, H-cy-9) > 6 else 6
        d = np.maximum(d, 1-np.sqrt((x-cx)**2+((y-cy)*1.08)**2+(z-cz)**2)/R)
    n = rumore3((H, D, W), 34, 5); f = rumore3((H, D, W), 11, 3); d = d*1.0+(n-.5)*2.3+(f-.5)*.75+.10; piatto = np.clip((y-base+5*(n-.5)*6)/9, 0, 1); den = np.clip(d*3.2, 0, 1)*piatto
    # luce dal sole: alto, da destra, davanti a noi (stiamo guardando con il sole alle spalle)
    s = np.array([.72, -.42, .50]); L = np.zeros_like(den); p = 3.2                      # y su, z via da chi guarda, x a destra
    for k in range(1, 16): L += nd.shift(den, -s*p*k, order=0, mode='constant')
    T = .80*np.exp(-L*.42)+.20*np.exp(-L*.09); amb = np.clip((y-base)/(H*.7), 0, 1)
    tr = np.ones((H, W), 'f4'); luce = np.zeros((H, W), 'f4'); pan = np.zeros((H, W), 'f4')
    for k in range(D): a = 1-np.exp(-den[:, k]*.30); q = tr*a; luce += q*T[:, k]; pan += q*(1-amb[:, k]); tr *= 1-a
    co = 1-tr; return (luce/np.maximum(co, 1e-3))[::-1], co[::-1], (pan/np.maximum(co, 1e-3))[::-1]
N = [nuvola(torri=t) for t in (8, 11, 7, 10, 6, 9)]
P, Q = 2048, 640; luce, cop, pan = (np.zeros((Q, P), 'f4') for _ in range(3))            # Q: 0 in alto = 62 gradi, fondo = 0 gradi (orizzonte)
def posa(i, az, el, sc, spec):
    """az in gradi (0 = nord, davanti alla bozza), el = altezza della base in gradi."""
    sc *= .62; a, b, c = N[i]; w = int(300*sc); h = int(200*sc); im = [np.asarray(Image.fromarray(q[:, ::-1] if spec else q).resize((w, h), 3)) for q in (a, b, c)]; x0 = int((az % 360)/360*P-w/2); y0 = int(Q-(el/62)*Q-h*.82)
    for y in range(h):
        Y = y0+y
        if not 0 <= Y < Q: continue
        X = (x0+np.arange(w)) % P; k = np.clip(im[1][y], 0, 1); sf = min(1., (Q-Y)/40); k = k*sf
        luce[Y, X] = luce[Y, X]*(1-k)+im[0][y]*k; pan[Y, X] = pan[Y, X]*(1-k)+im[2][y]*k; cop[Y, X] = 1-(1-cop[Y, X])*(1-k)
# davanti: come nella bozza, una a sinistra del centro, una grande tra i due pinnacoli, una a destra
for i, az, el, sc, sp in ((3, 340, 5, .8, 0), (0, -9, 11, .85, 1), (1, 16, 12, 1.25, 0), (2, 4, 9, .55, 0), (4, 31, 17, .9, 1), (5, 46, 10, 1.2, 0), (2, -30, 16, 1.0, 1), (1, 70, 13, 1.4, 1), (3, 95, 22, 1.2, 0), (0, 118, 11, 1.5, 0), (5, 145, 18, 1.1, 1), (4, 165, 9, 1.4, 0), (1, 190, 20, 1.2, 0), (3, 214, 12, 1.5, 1), (2, 238, 24, 1.1, 0), (5, 256, 10, 1.4, 1), (0, 280, 17, 1.3, 0), (4, 305, 10, 1.2, 0), (2, 20, 38, .9, 1), (5, 200, 42, 1.0, 0), (3, 290, 40, .9, 1), (4, 110, 45, 1., 0)): posa(i, az, el, sc, sp)
u = np.stack([luce/np.maximum(1e-3, 1), cop, pan], -1); Image.fromarray((np.clip(u, 0, 1)*255+.5).astype('u1')).save(sys.argv[1], quality=90, method=6)
