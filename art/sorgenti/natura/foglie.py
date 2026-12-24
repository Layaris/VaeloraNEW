"""Atlante delle foglie (4 caselle 512: rametto a foglie larghe per lontano, rametto a foglie fini per vicino, felce, cespuglio) con trasparenza a ritaglio."""
import sys, os; sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'comune'))
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from rumori import hexa
Q = 1024                                                              # si disegna al doppio e si riduce
r = np.random.default_rng(3)
def col(c, k): return tuple(int(np.clip(v*k*255, 0, 255)) for v in c)+(255,)
def foglia(d, x, y, a, l, w, c, k):
    """Foglia a due metà: una in luce e una in ombra, nervatura chiara."""
    t = np.linspace(0, 1, 9); f = np.sin(np.pi*t**.8)*w*(1-.25*t); u = np.array([np.cos(a), np.sin(a)]); n = np.array([-u[1], u[0]]); b = r.normal(0, .12)
    m = np.array([x, y])+np.outer(t*l, u)+np.outer(np.sin(t*np.pi)*l*b, n); A = m+np.outer(f, n); B = m-np.outer(f, n)
    d.polygon([tuple(p) for p in np.vstack([m, A[::-1]])], fill=col(c, k*1.10)); d.polygon([tuple(p) for p in np.vstack([m, B[::-1]])], fill=col(c, k*.80)); d.line([tuple(p) for p in m], fill=col(c, k*1.22), width=2)
def ramo(d, p0, p1, w): d.line([tuple(p0), tuple(p1)], fill=(58, 44, 30, 255), width=w)
def grappolo(quante, lung, larg, colori, raggio=.40, schiac=1.):
    im = Image.new('RGBA', (Q, Q), (0, 0, 0, 0)); d = ImageDraw.Draw(im); C = [hexa(c) for c in colori]; c0 = np.array([Q/2, Q*.52]); punte = []
    for i in range(9):
        a = i/9*6.283+r.uniform(-.3, .3); e = c0+np.array([np.cos(a), np.sin(a)*schiac])*Q*raggio*r.uniform(.65, 1.0); ramo(d, c0+(e-c0)*.05, e, 5); punte.append((e, a))
        for q in (.45, .72): b = a+r.choice([-1, 1])*r.uniform(.4, .8); f = c0+(e-c0)*q; g = f+np.array([np.cos(b), np.sin(b)])*Q*.14; ramo(d, f, g, 3); punte.append((g, b))
    for s in range(quante):
        q = s/quante; e, a = punte[r.integers(len(punte))]; t = r.uniform(.35, 1.02); p = c0+(e-c0)*t+r.normal(0, Q*.035, 2); an = a+r.normal(0, .75)
        L = lung*r.uniform(.7, 1.15); fine = p+np.array([np.cos(an), np.sin(an)])*L
        if fine.min() < 14 or fine.max() > Q-14: continue
        foglia(d, *p, an, L, larg*r.uniform(.75, 1.1), C[r.integers(len(C))], .60+.46*q+r.uniform(-.12, .12))
    return im
def rametto(quante, lung, larg, colori):
    """Rametto con il gambo in basso al centro: la scheda si attacca al ramo vero da quel punto."""
    im = Image.new('RGBA', (Q, Q), (0, 0, 0, 0)); d = ImageDraw.Draw(im); C = [hexa(c) for c in colori]; via = lambda t: np.array([Q*(.5+.05*np.sin(t*4.2)), Q*(1-.80*t)]); punte = []
    for a, b in zip(np.linspace(0, .95, 20)[:-1], np.linspace(0, .95, 20)[1:]): ramo(d, via(a), via(b), int(15-11*a))
    for i in range(11):
        t = .20+.72*i/10; lato = 1 if i % 2 else -1; p = via(t); a = -np.pi/2+lato*r.uniform(.65, 1.05); l = Q*(.42*np.sin(np.pi*(.20+.70*t))+.03)*r.uniform(.8, 1.1); e = p+np.array([np.cos(a), np.sin(a)])*l; ramo(d, p, e, 6); punte += [(p+(e-p)*q, a) for q in (.45, .62, .78, .92, 1.)]
        for q in (.5, .78): b = a+r.choice([-1, 1])*r.uniform(.5, .9); f = p+(e-p)*q; g = f+np.array([np.cos(b), np.sin(b)])*l*.38; ramo(d, f, g, 4); punte += [(g, b), (f+(g-f)*.5, b)]
    punte += [(via(t), -np.pi/2) for t in (.72, .82, .9, .95)]
    for s in range(quante):
        q = s/quante; e, a = punte[r.integers(len(punte))]; p = e+r.normal(0, Q*.018, 2); an = a+r.normal(0, .8); L = lung*r.uniform(.7, 1.15); fine = p+np.array([np.cos(an), np.sin(an)])*L
        if fine.min() < 14 or fine.max() > Q-14: continue
        foglia(d, *p, an, L, larg*r.uniform(.8, 1.15), C[r.integers(len(C))], .60+.46*q+r.uniform(-.12, .12))
    return im
def felce():
    """Fronda di felce con il gambo in basso al centro: foglioline a coppie che si accorciano verso la punta."""
    im = Image.new('RGBA', (Q, Q), (0, 0, 0, 0)); d = ImageDraw.Draw(im); C = [hexa(c) for c in ('#56602b', '#686f34', '#474f26', '#7c803f')]; d.line([(Q*.5, Q*.995), (Q*.5, Q*.04)], fill=(92, 78, 40, 255), width=9)
    for i in range(27):
        t = i/26; y = Q*(.95-.90*t); l = Q*.46*np.sin(np.pi*min(1, (.16+t*.84)))**.75*(1.05-.55*t)
        for lato in (-1, 1): foglia(d, Q*.5, y, -np.pi/2+lato*(1.15-.35*t), l*r.uniform(.9, 1.08), 26-12*t, C[r.integers(4)], .62+.5*r.random())
    return im
def finisci(im):
    a = np.asarray(im).astype(float)/255; al = a[..., 3]; rgb = a[..., :3]*al[..., None]
    al = al.reshape(Q//2, 2, Q//2, 2).mean((1, 3)); rgb = rgb.reshape(Q//2, 2, Q//2, 2, 3).mean((1, 3))/np.maximum(al, 1e-4)[..., None]
    i = nd.distance_transform_edt(al < .5, return_distances=False, return_indices=True); return np.dstack([rgb[i[0], i[1]], al])
V = ['#47592a', '#536830', '#617637', '#3c4d24', '#75863f', '#4d602b']
c = [finisci(rametto(84, 168, 60, V+['#7e8d44'])), finisci(rametto(300, 74, 27, V+['#7e8d44'])), finisci(felce()), finisci(grappolo(330, 92, 30, ['#5d6528', '#6d722b', '#7b7f36', '#4c5423'], .42))]
o = np.vstack([np.hstack(c[:2]), np.hstack(c[2:])]); Image.fromarray((np.clip(o, 0, 1)*255+.5).astype('u1'), 'RGBA').save(sys.argv[1])
