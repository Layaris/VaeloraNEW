"""La pietra della Cripta: calcare grigio lavorato a punta e consumato, 2 metri per lato, si ripete senza cuciture. Si scarica solo entrando nella Cripta.
Uso: python texture_cripta.py <cartella>  ->  cripta_bc.png (colore) e cripta_n.png (rg rilievo, b ruvidità, a ombra)."""
import sys, os; sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rumori import *; from PIL import Image
N = 1024; u, v = griglia(N); f = lambda k, s, o=5, r=.5, **q: fbm(u, v, k, k, o, s, r, **q)
# piani: la pietra a spacco ha facce larghe leggermente inclinate, non è una crosta uniforme
d, i = celle(N, 90, 3, k=3); r = np.random.default_rng(4); inc = r.uniform(-1, 1, (90, 2)); alt = r.random(90); w = np.exp(-((d-d[..., :1])/.012)**2); w /= w.sum(-1, keepdims=True); piani = (alt[i]*w).sum(-1)
onda = f(3, 11, 4); mosso = f(9, 12, 5, .55); grana = f(64, 13, 4, .62); fine = np.random.default_rng(5).normal(0, 1, (N, N)); fine = sfoca(fine, .8)*2
# colpi di punta: tratti corti, quasi paralleli dentro ogni zona, consumati a chiazze
colpi = np.zeros((N, N)); q = np.random.default_rng(6); L = 46
for k in range(1500):
    x, y = q.integers(0, N, 2); zona = perlin(np.array([[x/N]]), np.array([[y/N]]), 4, 4, 9)[0, 0]; a = .9+1.5*zona+q.normal(0, .16); l = q.uniform(9, 24); t = np.arange(-L//2, L//2); X, Y = np.meshgrid(t, t); p = X*np.cos(a)+Y*np.sin(a); s = -X*np.sin(a)+Y*np.cos(a); m = np.exp(-(s/1.9)**2)*liscio(l*.5+3, l*.5-3, np.abs(p))*(.55+.45*p/l)*q.uniform(.3, 1); np.minimum.at(colpi, (np.add.outer((t+y) % N, 0*t), np.add.outer(0*t, (t+x) % N)), -m)
colpi *= liscio(-.10, .22, f(4, 21, 3))
# buchi del calcare e crepe sottili
bu = np.zeros((N, N))
for n, g, s in ((260, .0085, 31), (1300, .0036, 32)): dd, ii = celle(N, n, s, k=1); rg = np.random.default_rng(s+1).random(n)**2; dd = dd[..., 0]+.002*mosso; R = g*(.3+rg[ii[..., 0]]); bu = np.minimum(bu, -liscio(R, R*.35, dd)*(.4+.6*rg[ii[..., 0]]))
bu *= liscio(-.05, .25, f(5, 35, 3)+.05)*.8
cu, cv = (u+.045*f(6, 41, 4)) % 1, (v+.045*f(6, 42, 4)) % 1; from scipy.spatial import cKDTree
P = np.random.default_rng(43).random((9, 2)); dd, _ = cKDTree(P, boxsize=[1, 1]).query(np.stack([cu.ravel(), cv.ravel()], 1), k=2); cr = (dd[:, 1]-dd[:, 0]).reshape(N, N); vive = liscio(.10, .30, f(3, 44, 3)); crepa = -liscio(.0052, .0008, cr)*vive
h = 9*onda+8.0*piani+7.5*mosso+1.6*grana+.34*fine+4.2*colpi+6.0*bu+5.0*crepa; h = h-sfoca(h, 90)*.6
n = normale(h, .62); cav = norma(cavita(h, 3, 9, 22)); ao = np.clip(1.06-.62*cav**1.3-.35*(-crepa)-.35*(-bu), 0, 1)
t = norma(onda*.5+mosso*.6+.35*f(2, 51, 3)); col = rampa(t, (0, '#6f6d68'), (.35, '#85827b'), (.65, '#98958d'), (1, '#aeaaa0'))
col *= (1+.16*(norma(f(5, 52, 4))-.5))[..., None]; fr = liscio(.55, .85, norma(f(4, 53, 5, .6))); col = mescola(col, col*np.array([1.08, .98, .86]), fr*.6); fo = liscio(.6, .9, norma(f(3, 54, 5, .6))); col = mescola(col, col*np.array([.80, .84, .88]), fo*.8)
col *= (1-.42*cav-.30*(-crepa)-.12*(-bu)+.10*norma(-colpi)*0+.05*fine*.5+.10*(norma(grana)-.5))[..., None]; al = liscio(.45, .9, norma(sfoca(h, 1)-sfoca(h, 7))); col *= (1+.16*al)[..., None]
ru = np.clip(.80+.10*cav-.16*al*liscio(.4, .7, t)+.05*fine*.3, .45, 1)
os.makedirs(sys.argv[1], exist_ok=True); im = lambda a, f: Image.fromarray((np.clip(a, 0, 1)*255+.5).astype('u1')).save(f'{sys.argv[1]}/{f}')
im(col, 'cripta_bc.png'); im(np.dstack([n[..., 0]*.5+.5, n[..., 1]*.5+.5, ru, ao]), 'cripta_n.png'); print('fatto', col.mean((0, 1)))
