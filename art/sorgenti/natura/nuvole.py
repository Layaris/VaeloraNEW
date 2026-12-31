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
def nuvola(W=460, H=300, D=230, torri=9):
    """Un cumulo: palle grandi con sopra palle piccole, corrose dal rumore. Il bordo si dirada invece di finire di colpo: è quello che lo fa sembrare vapore e non un ritaglio."""
    y, z, x = np.mgrid[0:H, 0:D, 0:W].astype('f4'); d = np.full((H, D, W), -9., 'f4'); base = H*.20
    def palla(cx, cy, cz, R):
        a, b = [max(0, int(c-R*1.9)) for c in (cy, cz, cx)], [int(c+R*1.9)+1 for c in (cy, cz, cx)]; q = tuple(slice(u, v) for u, v in zip(a, b))
        d[q] = np.maximum(d[q], 1-np.sqrt((x[q]-cx)**2+((y[q]-cy)*1.08)**2+(z[q]-cz)**2)/R)
    for i in range(torri*4):
        cx = W/2+r.normal(0, W*.19); al = np.exp(-((cx-W/2)/(W*.22))**2); R = r.uniform(14, 34)*1.45*(.55+.6*al); cy = base+R*.35+r.random()**1.5*al*H*.42; cz = D/2+r.normal(0, D*.10); lib = min(cx-26, W-cx-26, H-cy-30, cz-22, D-cz-22); R = max(6, min(R, lib)); palla(cx, cy, cz, R)
        for _ in range(5):                                                                    # cavolfiore: palle piccole a cavallo della superficie, più in alto che in basso
            v = r.normal(0, 1, 3); v[0] = abs(v[0])*.9; v /= np.linalg.norm(v); palla(cx+v[2]*R*.86, cy+v[0]*R*.86, cz+v[1]*R*.86, R*r.uniform(.26, .46))
    n = rumore3((H, D, W), 58, 6); f = rumore3((H, D, W), 15, 4); d = d+(n-.5)*2.1+(f-.5)*1.15+.06; piatto = np.clip((y-base+34*(n-.5)+12*(f-.5))/20, 0, 1)
    den = np.clip(d*1.75, 0, 1)**1.35*piatto; den *= np.clip(np.minimum.reduce([x, W-x, H-y, z, D-z])/14, 0, 1)
    s = np.array([.72, -.42, .50]); L = np.zeros_like(den); p = 4.8                      # il sole: alto, da destra, davanti a noi. y su, z via da chi guarda, x a destra
    for k in range(1, 16): L += nd.shift(den, -s*p*k, order=0, mode='constant')
    T = .66*np.exp(-L*.55)+.34*np.exp(-L*.12); amb = np.clip((y-base)/(H*.62), 0, 1); T = T*.86+.17*amb*np.exp(-L*.02)
    tr = np.ones((H, W), 'f4'); luce = np.zeros((H, W), 'f4'); pan = np.zeros((H, W), 'f4')
    for k in range(D): a = 1-np.exp(-den[:, k]*.105); q = tr*a; luce += q*T[:, k]; pan += q*(1-amb[:, k]); tr *= 1-a
    co = 1-tr; return (luce/np.maximum(co, 1e-3))[::-1], co[::-1], (pan/np.maximum(co, 1e-3))[::-1]
N = [nuvola(torri=t) for t in (8, 11, 7, 10, 6, 9)]
P, Q = 4096, 1280; luce, cop, pan = (np.zeros((Q, P), 'f4') for _ in range(3))            # Q: 0 in alto = 62 gradi, fondo = 0 gradi (orizzonte)
def posa(i, az, el, sc, spec):
    """az in gradi (0 = nord, davanti alla bozza), el = altezza della base in gradi."""
    sc *= .62*2*300/460*1.0; a, b, c = N[i]; w = int(460*sc); h = int(300*sc); im = [np.asarray(Image.fromarray(q[:, ::-1] if spec else q).resize((w, h), 3)) for q in (a, b, c)]; x0 = int((az % 360)/360*P-w/2); y0 = int(Q-(el/62)*Q-h*.82)
    for y in range(h):
        Y = y0+y
        if not 0 <= Y < Q: continue
        X = (x0+np.arange(w)) % P; k = np.clip(im[1][y], 0, 1); sf = min(1., (Q-Y)/80); k = k*sf
        luce[Y, X] = luce[Y, X]*(1-k)+im[0][y]*k; pan[Y, X] = pan[Y, X]*(1-k)+im[2][y]*k; cop[Y, X] = 1-(1-cop[Y, X])*(1-k)
# davanti: come nella bozza, una a sinistra del centro, una grande tra i due pinnacoli, una a destra
for i, az, el, sc, sp in ((3, 338, 6, .62, 0), (0, -7, 8.5, .70, 1), (2, 3.5, 13, .42, 0), (5, 5.0, 8, .40, 1), (1, 19, 11, 1.15, 0), (4, 33, 18, .9, 1), (5, 48, 10, 1.1, 0), (2, -32, 15, .9, 1), (1, 72, 13, 1.2, 1), (3, 97, 22, 1.0, 0), (0, 122, 11, 1.2, 0), (4, 165, 9, 1.1, 0), (1, 192, 19, 1.0, 0), (3, 222, 12, 1.2, 1), (2, 244, 24, .9, 0), (5, 266, 10, 1.1, 1), (4, 305, 10, .9, 0), (2, 24, 40, .8, 1), (5, 205, 42, .8, 0), (3, 290, 38, .8, 1)): posa(i, az, el, sc, sp)
# via i batuffoli staccati e le code sottili: nel cielo sembravano ritagli e pillole
m3 = np.concatenate([cop > .04]*3, 1); RR = 22; vic = nd.distance_transform_edt(nd.distance_transform_edt(m3) <= RR); kk = nd.gaussian_filter(np.clip(1-(vic-RR*.95)/(RR*.75), 0, 1), 3)[:, P:2*P]
L2, nn2 = nd.label(m3, np.ones((3, 3))); quanti = nd.sum(m3, L2, range(1, nn2+1)); cop = cop*kk*~nd.binary_dilation(np.isin(L2, 1+np.where(quanti < P*Q*.0009)[0]) & (L2 > 0), iterations=6)[:, P:2*P]
u = np.stack([luce, cop, pan], -1); im = Image.fromarray((np.clip(u, 0, 1)*255+.5).astype('u1')); im.save(sys.argv[1], quality=82, method=6); im.resize((2048, 640), 3).save(sys.argv[1].replace('.webp', '_piccole.webp'), quality=88, method=6)
