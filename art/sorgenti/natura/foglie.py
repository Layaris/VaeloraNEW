"""Uso: python foglie.py <uscita.png> [cedro]. Atlante delle foglie (4 caselle 512: mazzo fitto di foglie piccole per le chiome, rametto a foglie fini per vicino, felce, cespuglio) con trasparenza a ritaglio."""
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
def mazzo(quante=1150, lung=62, larg=30, seme=17):
    """Mazzo fitto di foglie piccole, tondo e sfrangiato: riempie i gruppi della chioma. Dietro scure, davanti chiare; sull'orlo ogni foglia si vede da sola."""
    q = np.random.default_rng(seme); im = Image.new('RGBA', (Q, Q), (0, 0, 0, 0)); d = ImageDraw.Draw(im); C = [hexa(c) for c in V+['#7e8d44']]; c0 = np.array([Q*.5, Q*.5]); fz = q.uniform(0, 6.28, 3); orlo = lambda a: Q*(.345+.045*np.sin(3*a+fz[0])+.035*np.sin(5*a+fz[1])+.025*np.sin(9*a+fz[2])); punte = []
    for i in range(15):
        a = i/15*6.283+q.uniform(-.2, .2); e = c0+np.array([np.cos(a), np.sin(a)])*orlo(a)*1.02; ramo(d, c0, e, 6)
        for t in (.35, .5, .65, .8, .92):
            for lato in (-1, 1): b = a+lato*q.uniform(.45, .95); f = c0+(e-c0)*t; g = f+np.array([np.cos(b), np.sin(b)])*Q*.085*q.uniform(.6, 1.25); ramo(d, f, g, 3); punte.append((g, b))
        punte.append((e, a))
    for s in range(quante):
        t = s/quante; e, a = punte[q.integers(len(punte))]; p = e+q.normal(0, Q*.016, 2)
        if t < .45: a = q.uniform(0, 6.283); p = c0+np.array([np.cos(a), np.sin(a)])*orlo(a)*q.uniform(0, 1)**.55*.93          # il fondo del mazzo, in ombra
        an = a+q.normal(0, .70); L = lung*q.uniform(.72, 1.2); fine = p+np.array([np.cos(an), np.sin(an)])*L
        if fine.min() < 12 or fine.max() > Q-12: continue
        foglia(d, *p, an, L, larg*q.uniform(.8, 1.15)*.5, C[q.integers(len(C))], .50+.60*t+q.uniform(-.12, .12))
    return im
def foglia_vera(d, x, y, a, l, w, c, k, q):
    """Foglia grande che si legge da sola: punta lunga, orlo a denti larghi, mezza in luce e mezza in ombra, nervatura chiara."""
    t = np.linspace(0, 1, 13); f = np.sin(np.pi*t**.72)**.9*w*(1-.30*t)*(1+.13*np.where(np.arange(13) % 2, 1, -1)*(t > .1)*(t < .95)); u = np.array([np.cos(a), np.sin(a)]); n = np.array([-u[1], u[0]]); b = q.normal(0, .14); pr = q.uniform(.45, 1.)
    m = np.array([x, y])+np.outer(t*l, u)+np.outer(np.sin(t*np.pi)*l*b, n); A = m+np.outer(f*pr, n); B = m-np.outer(f, n); s = q.random() < .5
    d.polygon([tuple(p) for p in np.vstack([m, A[::-1]])], fill=col(c, k*(1.16 if s else .74))); d.polygon([tuple(p) for p in np.vstack([m, B[::-1]])], fill=col(c, k*(.74 if s else 1.16))); d.line([tuple(p) for p in m], fill=col(c, k*1.30), width=3)
def fronda(seme, rami=9, lung=150, larg=46, gambo=False, passo=62):
    """Fronda aperta di foglie grandi: rametti veri con le foglie alterne lungo il gambo e una in punta. Tra una foglia e l'altra passa il cielo, sull'orlo ogni foglia sporge da sola."""
    q = np.random.default_rng(seme); im = Image.new('RGBA', (Q, Q), (0, 0, 0, 0)); d = ImageDraw.Draw(im); C = [hexa(c) for c in V+['#7e8d44']]; via = []
    if gambo:
        g = [np.array([Q*(.5+.05*np.sin(t*4.2)), Q*(1-.84*t)]) for t in np.linspace(0, 1, 14)]; via.append(g)
        for i in range(rami): t = .24+.66*i/(rami-1); p = g[int(t*13)]; a = -np.pi/2+(1 if i % 2 else -1)*q.uniform(.6, 1.05); l = Q*(.40*np.sin(np.pi*(.20+.68*t))+.02)*q.uniform(.8, 1.1); via.append([p+np.array([np.cos(a+.25*s*(1 if i % 2 else -1)), np.sin(a+.25*s)])*l*s for s in np.linspace(0, 1, 6)])
    else:
        c0 = np.array([Q*.5, Q*.5])
        for i in range(rami):
            a = i/rami*6.283+q.uniform(-.28, .28); l = Q*q.uniform(.26, .43); st = q.uniform(-.5, .5); e = [c0+np.array([np.cos(a+st*s), np.sin(a+st*s)])*l*s for s in np.linspace(0, 1, 7)]; via.append(e)
            if q.random() < .75: b = a+q.choice([-1, 1])*q.uniform(.5, .9); f = e[3]; via.append([f+np.array([np.cos(b), np.sin(b)])*l*.55*s for s in np.linspace(0, 1, 4)])
    fo = []
    for e in via:
        for u, v in zip(e[:-1], e[1:]): ramo(d, u, v, 6)
        e = np.array(e); se = np.linalg.norm(np.diff(e, axis=0), axis=1); tot = se.sum(); cu = np.r_[0, np.cumsum(se)]; k = max(1, int(tot/passo)); dirz = e[-1]-e[-2]; fo.append((e[-1]-dirz*.2, np.arctan2(dirz[1], dirz[0]), 1.))
        for j in range(k):
            s = tot*(j+.7)/k; m = np.array([np.interp(s, cu, e[:, 0]), np.interp(s, cu, e[:, 1])]); i = min(len(se)-1, np.searchsorted(cu, s)-1); w = e[i+1]-e[i]; an = np.arctan2(w[1], w[0])
            for la in (-1, 1): fo.append((m, an+la*q.uniform(.55, 1.15), s/tot))
    q.shuffle(fo)
    for giro in (0, 1):                                                 # prima quelle dietro, scure, poi quelle davanti
        for i, (p, an, t) in enumerate(fo):
            if (i % 5 < 2) != (giro == 0): continue
            L = lung*q.uniform(.72, 1.18)*(1-.12*t); an = an+q.normal(0, .22); fine = p+np.array([np.cos(an), np.sin(an)])*L
            if fine.min() < 10 or fine.max() > Q-10: continue
            foglia_vera(d, *p, an, L, larg*q.uniform(.8, 1.15)*L/lung, C[q.integers(len(C))], (.62 if giro == 0 else 1.0)+.10*t+q.uniform(-.12, .14), q)
    return im
def fogliolina(d, x, y, a, l, w, c, k, q):
    """Foglia ovale con la punta, lunga 6-9 cm veri: due metà di chiaro diverso, orlo più scuro, nervatura centrale e tre coppie di nervature sottili. Mai piatta: la mezza foglia lontana dal gambo schiarisce."""
    t = np.linspace(0, 1, 11); f = np.sin(np.pi*t**.80)**.85*w*(1-.22*t); u = np.array([np.cos(a), np.sin(a)]); n = np.array([-u[1], u[0]]); b = q.normal(0, .16); pr = q.uniform(.55, 1.)
    m = np.array([x, y])+np.outer(t*l, u)+np.outer(np.sin(t*np.pi)*l*b, n); A = m+np.outer(f*pr, n); B = m-np.outer(f, n); s = 1.12 if q.random() < .5 else .80
    P = lambda L: [tuple(p) for p in L]
    d.polygon(P(np.vstack([A, B[::-1]])), fill=col(c, k*.70))                                            # l'orlo
    for L, g, ch in ((A, .88, s), (B, .88, 1.92-s)):
        I = m+(L-m)*g; d.polygon(P(np.vstack([m, I[::-1]])), fill=col(c, k*ch)); J = m[4:]+(L[4:]-m[4:])*g*.80; d.polygon(P(np.vstack([m[4:], J[::-1]])), fill=col(c, k*ch*1.10))
        for j in (3, 5, 7): d.line([tuple(m[j]), tuple(m[j+1]+(L[j+1]-m[j+1])*.80)], fill=col(c, k*ch*1.20), width=1)
    d.line(P(m), fill=col(c, k*1.42), width=2); e = np.array([x, y])-u*l*.16; d.line([tuple(e), (x, y)], fill=col(c, k*.8), width=2)
def rametti(seme, l, larg, rami=9, gambo=False, foglie=6, vuoto=.0, passo=1.):
    """Rametti veri: da un gambo sottile partono ramoscelli, ognuno finisce in un mazzetto di foglie della stessa misura. Tra un mazzetto e l'altro resta il cielo."""
    q = np.random.default_rng(seme); im = Image.new('RGBA', (Q, Q), (0, 0, 0, 0)); d = ImageDraw.Draw(im); C = [hexa(c) for c in V+['#7e8d44', '#6b7f3a']]; vie = []; maz = []
    if gambo:
        g = [np.array([Q*(.5+.05*np.sin(t*4.2)), Q*(1-.86*t)]) for t in np.linspace(0, 1, 16)]; vie.append((g, 7))
        for i in range(rami): z = 1 if i % 2 else -1; t = .16+.76*i/(rami-1); p = g[int(t*15)]; a = -np.pi/2+z*q.uniform(.75, 1.25); L = Q*(.50*np.sin(np.pi*(.20+.62*t))+.02)*q.uniform(.70, 1.08); vie.append(([p+np.array([np.cos(a-.35*s*z), np.sin(a-.35*s*z)])*L*s for s in np.linspace(0, 1, 7)], 4))
    else:
        c0 = np.array([Q*.5, Q*.5])
        for i in range(rami): a = i/rami*6.283+q.uniform(-.25, .25); L = Q*(q.uniform(.30, .46) if i % 3 else q.uniform(.12, .22)); st = q.uniform(-.6, .6); vie.append(([c0+np.array([np.cos(a+st*s), np.sin(a+st*s)])*L*s for s in np.linspace(0, 1, 7)], 5))
    base = len(vie)
    for e, w in list(vie)[1 if gambo else 0:]:
        for s, z in ((2, 1), (3, -1), (4, 1), (5, -1)):
            if q.random() < .30: continue
            v = e[s]-e[s-1]; a = np.arctan2(v[1], v[0])+z*q.uniform(.5, 1.0); L = l*q.uniform(.9, 1.9); vie.append(([e[s]+np.array([np.cos(a), np.sin(a)])*L*k for k in np.linspace(0, 1, 4)], 3))
    for e, w in vie:
        for k, (a, b) in enumerate(zip(e[:-1], e[1:])): ramo(d, a, b, max(2, int(round(w*(1-.55*k/len(e))))))
        v = e[-1]-e[-2]; maz.append((e[-1], np.arctan2(v[1], v[0]), 1.))
        for s in range(1 if len(e) < 5 else 2, len(e)-1): v = e[s+1]-e[s]; maz.append((e[s], np.arctan2(v[1], v[0]), .5))
    fo = []
    for p, a, t in maz:
        if t < 1 and q.random() < vuoto: continue
        k = foglie if t == 1 else max(2, foglie-3)
        for j in range(k): fo.append((p+q.normal(0, l*.10, 2), a+(j-(k-1)/2)*q.uniform(.48, .72)*(1 if t == 1 else 1.5)+q.normal(0, .16), t))
    q.shuffle(fo); n = len(fo)
    for i, (p, a, t) in enumerate(fo):
        L = l*q.uniform(.80, 1.14); fine = np.array(p)+np.array([np.cos(a), np.sin(a)])*L
        if fine.min() < 10 or fine.max() > Q-10: continue
        fogliolina(d, *p, a, L, larg*q.uniform(.85, 1.12)*L/l, C[q.integers(len(C))], (.58 if i < n*.42 else .98)+.08*t+q.uniform(-.10, .14), q)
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
def aghi(quanti, lung, larg, rami, spessi=1.):
    """Rametto di cedro: un gambo, rami in fuori quasi paralleli e ciuffi di aghi corti a ventaglio, scuri sotto e chiari in punta."""
    im = Image.new('RGBA', (Q, Q), (0, 0, 0, 0)); d = ImageDraw.Draw(im); C = [hexa(c) for c in ('#2c4a37', '#355741', '#3f6549', '#25402f', '#4d7556', '#31523f')]; via = lambda t: np.array([Q*(.5+.03*np.sin(t*5)), Q*(1-.88*t)]); punte = []
    for a, b in zip(np.linspace(0, 1, 20)[:-1], np.linspace(0, 1, 20)[1:]): ramo(d, via(a), via(b), int(14-10*a))
    for i in range(rami):
        t = .10+.86*i/(rami-1); lato = 1 if i % 2 else -1; p = via(t); a = -np.pi/2+lato*r.uniform(.80, 1.10); l = Q*(.46*np.sin(np.pi*(.16+.80*t))**.8+.03)*r.uniform(.8, 1.08); e = p+np.array([np.cos(a), np.sin(a)])*l; ramo(d, p, e, 5); n = max(4, int(l/(Q*.034)))
        for k in range(n+1): punte.append((p+(e-p)*(k/n), a, k/n))
    punte += [(via(t), -np.pi/2, t) for t in np.linspace(.3, 1, 18)]; r.shuffle(punte)
    for giro in range(quanti):
        for (q, a, t) in punte:
            q = np.array(q); k = .55+.30*giro/quanti+.28*t
            for s in range(5):
                an = a+(s-2)*.52+r.normal(0, .16); L = lung*r.uniform(.7, 1.12); f = q+r.normal(0, 5, 2); fine = f+np.array([np.cos(an), np.sin(an)])*L
                if fine.min() < 12 or fine.max() > Q-12: continue
                foglia(d, *f, an, L, larg*r.uniform(.8, 1.2)*spessi, C[r.integers(len(C))], k+r.uniform(-.10, .12))
    return im
if len(sys.argv) > 2:
    o = [finisci(aghi(2, 92, 8, 9, 1.2)), finisci(aghi(2, 74, 6, 11)), finisci(felce()), finisci(aghi(2, 80, 7, 10))]
    o = np.vstack([np.hstack(o[:2]), np.hstack(o[2:])]); Image.fromarray((np.clip(o, 0, 1)*255+.5).astype('u1'), 'RGBA').save(sys.argv[1]); sys.exit()
c = [finisci(rametto(84, 168, 60, V+['#7e8d44'])), finisci(rametto(300, 74, 27, V+['#7e8d44'])), finisci(felce()), finisci(grappolo(330, 92, 30, ['#5d6528', '#6d722b', '#7b7f36', '#4c5423'], .42))]
# una misura sola di foglia, 6-9 cm veri: la casella 0 copre 0,8-1 m (schede vicine), la 1 un metro e mezzo (schede lontane e rami lunghi)
c[0] = finisci(rametti(18, 92, 25, 13, foglie=5, vuoto=.45)); c[1] = finisci(rametti(29, 60, 17, 13, gambo=True, foglie=6, vuoto=.25))
o = np.vstack([np.hstack(c[:2]), np.hstack(c[2:])]); Image.fromarray((np.clip(o, 0, 1)*255+.5).astype('u1'), 'RGBA').save(sys.argv[1])
