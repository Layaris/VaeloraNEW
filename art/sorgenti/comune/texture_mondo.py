"""Texture ripetibili del Borgo, tutte generate da noi. Uso: python texture_mondo.py <cartella uscita> [nomi...]
Ogni materiale dà <nome>_bc.png (colore, 1024) e <nome>_n.png (normale xy, ruvidità in B, occlusione in A, 512)."""
import sys, os
import numpy as np
from PIL import Image
from rumori import *
N = 1024
U, V = griglia(N)

def salva(cart, nome, col, h, forza, ruv, occ=None, sat=1.):
    col = np.clip(col, .012, .9)
    g = col.mean(-1, keepdims=True); col = np.clip(g+(col-g)*sat, 0, 1)
    n = normale(h, forza)
    if occ is None: occ = np.clip(1 - 2.2*cavita(norma(h), 3, 10), .25, 1)
    a = np.dstack([n[..., 0]*.5+.5, n[..., 1]*.5+.5, np.clip(ruv, .05, 1), occ])
    a = a.reshape(N//2, 2, N//2, 2, 4).mean((1, 3))
    Image.fromarray((col*255+.5).astype('u1')).save(f'{cart}/{nome}_bc.png')
    Image.fromarray((np.clip(a, 0, 1)*255+.5).astype('u1'), 'RGBA').save(f'{cart}/{nome}_n.png')

def venatura(u, v, seme, fitte=48):
    """Legno: fibra lungo u. Restituisce altezza 0..1."""
    w = v + .030*fbm(u, v, 2, 3, 3, seme) + .006*fbm(u, v, 6, 12, 3, seme+5)
    anelli = .5+.5*np.sin(2*np.pi*(w*fitte/4 + 1.6*fbm(u, w % 1, 1, 6, 3, seme+9)))
    fibra = fbm(u, w % 1, 3, fitte*2, 3, seme+20, .7)
    crepe = fbm(u, w % 1, 2, fitte//2, 3, seme+33, .6, True)
    crepa = liscio(.60, .80, crepe) * liscio(-.10, .30, fbm(u, v, 3, 7, 2, seme+40))
    return norma(.35*anelli + .9*fibra) , crepa

def legno(c):
    """Travi grandi e pulite, lavorate ad ascia e oliate: fibra lungo u, rossiccio caldo."""
    w = V + .012*fbm(U, V, 2, 3, 3, 3); grana = fbm(U, w % 1, 4, 90, 4, 23, .62); fascia = fbm(U, w % 1, 2, 11, 4, 29, .5); vena = .5+.5*np.sin(2*np.pi*(w*22+1.2*fbm(U, w % 1, 1, 5, 3, 9)))
    crepa = liscio(.80, .93, fbm(U, w % 1, 2, 16, 4, 33, .55, True))*liscio(.05, .3, fbm(U, V, 3, 6, 2, 40)); ascia = perlin(U, V, 7, 9, 71)
    tono = np.clip(.5+.42*fascia+.30*grana+.10*(vena-.5)+.16*fbm(U, V, 2, 3, 4, 90), 0, 1)
    col = rampa(tono, (0, '#3b2a1c'), (.35, '#57402d'), (.65, '#6d5039'), (1, '#8f6d4e'))
    col = mescola(col, hexa('#6b5a4a'), .35*liscio(.12, .5, fbm(U, V, 3, 4, 4, 95))); col = mescola(col, hexa('#1c0f08'), .75*crepa)
    salva(c, 'legno', col, sfoca(.55*grana+.8*fascia+.5*ascia-1.2*crepa, .8), 3.2, .74-.14*tono+.12*crepa)

def colmo(c):
    """Creste dei tetti: tegole sottili impilate lungo u, fascia di rosette, cappello liscio. v copre tutto il giro del profilo."""
    v2 = np.abs(V-.5)*2; r = np.random.default_rng(5); n = 9; k = np.floor(v2*n).astype(int); f = v2*n-k; x = (U*6+(k % 2)*.5+.2*np.where(V > .5, 1, 0)) % 6; j = np.floor(x).astype(int); g = x-j; s = r.random((n+1, 6))[k, j]
    fuga = np.maximum(1-liscio(.05, .16, np.minimum(f, 1-f)), 1-liscio(.012, .03, np.minimum(g, 1-g))); capp = 1-liscio(.16, .20, v2); fuga = fuga*(1-capp); gr = fbm(U, V, 24, 24, 4, 6); m = fbm(U, V, 5, 5, 5, 16)
    ban = liscio(.40, .42, v2)*(1-liscio(.62, .64, v2)); px = (U*8 % 1-.5)*2; py = (v2-.52)/.10; d = np.hypot(px*1.25, py); ros = ban*(liscio(.95, .80, d)*(.5+.5*liscio(.30, .42, np.abs(d-.45)+.12*np.cos(8*np.arctan2(py, px)))))
    h = .5*(1-(2*f-1)**2)*(1-ban)+.8*capp+.9*ros-.9*fuga*(1-ban)+.12*gr; tono = np.clip(.40+.35*(s-.5)*(1-ban)+.5*gr+.35*m+.22*capp+.25*ros, 0, 1)
    col = rampa(tono, (0, '#22221f'), (.4, '#3d3b37'), (.7, '#57544d'), (1, '#7f7a6c')); col = mescola(col, hexa('#4a4a2c'), .45*liscio(.08, .4, m)); col = mescola(col, hexa('#0e0d0c'), np.clip(.75*fuga*(1-ban)+.6*ban*(1-liscio(0, .3, ros)), 0, .85))
    salva(c, 'colmo', col, sfoca(h, .8), 7., .72-.1*tono)

def sasso(c):
    """Pietra calda di un solo blocco, scalpellata a faccette basse e consumata: niente puntini né striature, solo piani larghi e macchie morbide."""
    gr = fbm(U, V, 13, 11, 5, 141, .55); gd = fbm(U, V, 3, 3, 4, 142); fine = np.random.default_rng(6).normal(0, 1, (N, N)); fine = norma(sfoca(fine, 1.1))-.5
    ox, oy = .02*fbm(U, V, 7, 7, 4, 3), .02*fbm(U, V, 7, 7, 4, 4); ix = ((U+ox) % 1*N).astype(int) % N; iy = ((V+oy) % 1*N).astype(int) % N
    n = 520; d, i = celle(N, n, 143); i0 = i[..., 0][iy, ix]; r = np.random.default_rng(143); C = np.random.default_rng(143).random((n, 2)); t = r.normal(0, 5.5, (n, 2)); du = ((U+ox)-C[i0, 0]+.5) % 1-.5; dv = ((V+oy)-C[i0, 1]+.5) % 1-.5; f = du*t[i0, 0]+dv*t[i0, 1]; sp = 1-liscio(0, .010, (d[..., 1]-d[..., 0])[iy, ix])
    h = .34*sfoca(f, 3.)+.30*gr+.3*gd; tono = np.clip(.50+.24*gr+.34*gd+.16*sfoca(f, 2.)+.08*fine, 0, 1); col = rampa(tono, (0, '#8a745b'), (.4, '#a68d70'), (.7, '#b79f80'), (1, '#cab594'))
    col = mescola(col, hexa('#d2c0a1'), .16*sp); col = mescola(col, hexa('#7f7856'), .26*liscio(.14, .44, fbm(U, V, 5, 5, 5, 149))); col = mescola(col, hexa('#978c7d'), .36*liscio(.05, .4, fbm(U, V, 3, 4, 4, 150)))
    salva(c, 'sasso', col, sfoca(h, .8), 6., .88-.1*tono)

def assi(c, nome='assi', quante=8, seme=5, scuro=1.):
    """Tavole verticali una accanto all'altra (fibra lungo v), chiodi e fughe."""
    k = np.floor(U*quante).astype(int); fu = U*quante-k
    r = np.random.default_rng(seme); s = r.random((quante, 6))
    f = np.zeros((N, N)); cr = np.zeros((N, N))
    F, C = venatura(V, U, seme+3, 56)
    for i in range(quante):
        m = k == i; o = int(s[i, 0]*N); a = np.roll(F, o, 0); b = np.roll(C, o, 0); f[m] = a[m]; cr[m] = b[m]
    bordo = np.minimum(fu, 1-fu); fuga = 1-liscio(.012, .035, bordo + .010*fbm(U, V, 8, 12, 3, seme))
    liv = s[k, 1]; tono = np.clip(.25+.5*s[k, 2] + .35*(f-.5) + .35*fbm(U, V, 4, 3, 4, seme+8), 0, 1)
    col = rampa(tono, (0, '#3a2518'), (.4, '#593b28'), (.75, '#704e36'), (1, '#8d694b'))*scuro
    col = mescola(col, col.mean(-1, keepdims=True)*np.array([1.1, 1, .9]), .5*s[k, 3])
    sporco = liscio(.55, 1, V + .22*fbm(U, V, 10, 3, 4, seme+31))                       # terra che sale dal basso
    col = mescola(col, hexa('#4a3a28')*.8, sporco*.45)
    chiodi = np.zeros((N, N))
    for vy in (.06, .5, .94): chiodi = np.maximum(chiodi, 1-liscio(.045, .075, np.hypot(fu-.5, (V-vy)*quante)))
    col = mescola(col, hexa('#0c0806'), np.clip(fuga*.9+cr*.5+chiodi*.7, 0, 1))
    h = .35*f + .5*liv + .25*(1-(2*fu-1)**4) - 1.4*fuga - .9*cr + .35*chiodi
    salva(c, nome, col, sfoca(h, .8), 6., .84 - .12*tono)

def tegola(c):
    """8 file di coppi in u e 8 corsi in v. Il coppo sta tra 0 e .58 del passo, il canale nel resto (la curva la dà il modello)."""
    P = 8; r = np.random.default_rng(8); s = r.random((P, P, 6))
    k = np.floor(U*P).astype(int); fu = U*P-k
    y = V*P + .06*(s[0, k, 0]-.5)                                                       # corsi non allineati al millimetro
    j = np.floor(y).astype(int) % P; fv = y-np.floor(y)                                  # fv 0 = in alto (sotto la tegola sopra), 1 = bordo basso
    coppo = fu < .58; a = s[j, k]
    larg = np.where(coppo, np.abs(fu-.29)/.29, np.abs(fu-.79)/.21)
    grana = fbm(U, V, 32, 32, 4, 4); macchie = fbm(U, V, 6, 6, 5, 14); fine = fbm(U, V, 90, 90, 2, 24)
    orlo = liscio(.80, .97, fv + .03*grana)                                              # labbro spesso
    ombra = 1-liscio(.0, .17, fv + .03*grana)
    rotto = (a[..., 3] > .93) & coppo
    morso = np.where(rotto, liscio(.55, .80, fv+.25*fbm(U, V, 24, 24, 2, 55)+.15*(larg)), 0)
    h = .75*fv + .35*orlo + .10*grana + .06*fine - 1.2*morso - np.where(coppo, 0, .3) - .5*liscio(.86, 1, larg)
    tono = np.clip(.42 + .55*(a[..., 1]-.5) + .30*macchie + .22*grana, 0, 1)
    col = rampa(tono, (0, '#312f2e'), (.4, '#4a4845'), (.7, '#605d59'), (1, '#7f7b74'))
    col = mescola(col, hexa('#5b4f42'), .18*liscio(.55, .9, a[..., 2]))                    # qualche tegola più bruna
    col = mescola(col, hexa('#8d8a80'), .35*orlo*np.where(coppo, 1, .3))
    musco = liscio(.05, .35, fbm(U, V, 5, 5, 5, 44))*np.where(coppo, .25, .9)
    col = mescola(col, hexa('#3e421f'), .6*musco)
    lich = liscio(.33, .42, fbm(U, V, 26, 26, 3, 61))*liscio(0, .3, fbm(U, V, 4, 4, 2, 62))
    col = mescola(col, hexa('#8f8c73'), .5*lich)
    buio = np.clip(.75*ombra + np.where(coppo, 0, .30) + .55*liscio(.75, 1, larg) + .8*morso, 0, 1)
    col = mescola(col, hexa('#0b0a0a'), buio*.85)
    salva(c, 'tegola', col, sfoca(h, 1.), 9., .66 + .22*musco - .12*tono, np.clip(1-buio*.8, .2, 1))

def pietra(c):
    """Blocchi squadrati a mano, 4 corsi, spigoli consumati."""
    corsi = 4; d_ = np.ones((N, N)); r = np.random.default_rng(31); h = np.zeros((N, N)); ident = np.zeros((N, N)); fuga = np.zeros((N, N))
    w1, w2 = .010*fbm(U, V, 5, 5, 4, 1), .010*fbm(U, V, 5, 5, 4, 2)
    y = ((V+w1) % 1)*corsi; j = np.floor(y).astype(int) % corsi; fy = y-np.floor(y)
    for cc in range(corsi):
        n = 3 + cc % 2; t = np.sort((np.arange(n)+r.uniform(-.18, .18, n))/n + r.random()/n) % 1; t = np.sort(t)
        m = j == cc; x = (U+w2)[m] % 1; i = np.searchsorted(t, x) % n; a = t[i-1]; b = t[i]; L = (b-a) % 1; q = ((x-a) % 1)
        d = np.minimum(np.minimum(q, L-q)*1., np.minimum(fy[m], 1-fy[m])/corsi)
        fuga[m] = 1-liscio(.002, .010, d + .004*fbm(U, V, 30, 30, 3, 8)[m]); h[m] = liscio(.0, .045, d); d_[m] = d; ident[m] = (cc*7+i)*.137 % 1
    gr = fbm(U, V, 14, 14, 6, 41, .62); cons = 1-liscio(.004, .030, d_); crepe = .0*liscio(.84, .95, fbm(U, V, 5, 5, 5, 47, .55, True))
    tono = np.clip(.45 + .45*(ident-.5) + .6*gr, 0, 1)
    col = rampa(tono, (0, '#77634d'), (.4, '#9b8267'), (.7, '#b29878'), (1, '#cbb594')); col = mescola(col, hexa('#d3c0a0'), .42*cons*liscio(-.2, .3, gr))   # spigoli consumati e più chiari
    col = mescola(col, hexa('#93897b'), .5*liscio(.55, .9, ident))
    col = mescola(col, hexa('#6b6a48'), .34*liscio(.12, .5, fbm(U, V, 4, 4, 5, 49)))
    col = mescola(col, hexa('#2a2119'), np.clip(fuga*.72 + crepe*.4, 0, 1))
    salva(c, 'pietra', col, sfoca(1.1*h + .55*gr - .5*fuga - .4*crepe, .8), 7., .88-.1*tono)

def intonaco(c):
    """Calce chiara stesa a mano: ondate larghe, pochi capelli di crepa, polvere che sale piano dal basso (v = 1 è il piede del muro)."""
    a = fbm(U, V, 3, 3, 5, 7, .5); b = fbm(U, V, 18, 18, 4, 9); mano = fbm((U+.3*V) % 1, V, 9, 4, 3, 21)
    crepe = liscio(.93, .98, fbm(U, V, 3, 3, 5, 15, .55, True)); colate = liscio(.05, .5, fbm(U, V, 22, 2, 4, 11))
    col = rampa(np.clip(.55+.28*b+.30*a+.18*mano, 0, 1), (0, '#a5947a'), (.5, '#c0ae8e'), (1, '#d3c4a6'))
    piede = liscio(.62, 1.0, V+.16*fbm(U, V, 7, 3, 4, 31))*(1-liscio(.985, 1., V)); col = mescola(col, hexa('#7d6547'), .55*piede); col = mescola(col, hexa('#94805f'), .16*colate)
    col = mescola(col, hexa('#4a3a28'), .2*crepe)
    salva(c, 'intonaco', col, sfoca(.22*b+.35*a+.30*mano-.25*crepe, 1.2), 6., .93+0*a)

def corteccia(c):
    """Corteccia di quercia: placche lunghe a incastro (cellule stirate), divise da solchi stretti di larghezza regolare. Niente macchie scure larghe."""
    fine = np.random.default_rng(8).normal(0, 1, (N, N)); fine = norma(sfoca(fine, .8))-.5
    ox = .030*fbm(U, V, 4, 3, 5, 3, .6)+.010*fbm(U, V, 14, 8, 4, 4); oy = .05*fbm(U, V, 7, 3, 4, 5, .6); ix = ((U+ox) % 1*N).astype(int) % N; iy = ((V+oy) % 1*N).astype(int) % N
    d, i = celle(N, 210, 31, 6.); b1 = (d[..., 1]-d[..., 0])[iy, ix]; z1 = np.random.default_rng(31).random(210)[i[..., 0]][iy, ix]
    d, i = celle(N, 1500, 37, 5.); b2 = (d[..., 1]-d[..., 0])[iy, ix]; z2 = np.random.default_rng(37).random(1500)[i[..., 0]][iy, ix]
    grana = fbm((U+ox) % 1, V, 70, 14, 4, 12, .68); scaglia = fbm(U, V, 24, 12, 4, 107, .6); largo = fbm(U, V, 3, 3, 4, 70)
    s1 = 1-liscio(.0, .055, b1+.012*grana); s2 = (1-liscio(0, .018, b2+.006*grana))*liscio(-.2, .2, fbm(U, V, 6, 4, 3, 104)); dosso = liscio(0, .15, b1)
    h = .95*dosso+.16*z1+.16*z2-.55*s1-.22*s2+.20*grana+.20*scaglia+.10*fine; hn = np.clip((h+.5)/1.9, 0, 1)
    tono = np.clip(.30+.36*hn+.16*(z1-.5)+.12*(z2-.5)+.16*grana+.14*scaglia+.20*fine+.24*largo, 0, 1); col = rampa(tono, (0, '#3b2f25'), (.32, '#5a4c3c'), (.62, '#7a6a57'), (1, '#a09280'))
    col = mescola(col, hexa('#8b8874'), .38*liscio(.12, .40, fbm(U, V, 5, 4, 5, 77))*liscio(.45, .8, hn)); col = mescola(col, hexa('#2a2018'), np.clip(.62*s1+.28*s2, 0, .7))
    salva(c, 'corteccia', col, sfoca(h, .9), 15., .95-.06*hn, np.clip(1-.50*s1-.22*s2, .45, 1))

def roccia(c):
    """Roccia spaccata: piani inclinati di tre misure, fratture spezzate, grana fitta e licheni. Niente muschio: lo mette il motore dove serve."""
    grana = fbm(U, V, 60, 60, 4, 12, .75); medio = fbm(U, V, 9, 9, 6, 14, .58); fine = np.random.default_rng(2).normal(0, 1, (N, N)); fine = norma(sfoca(fine, .7))-.5
    ox, oy = .075*fbm(U, V, 4, 4, 6, 3, .62), .075*fbm(U, V, 4, 4, 6, 6, .62); ix = ((U+ox) % 1*N).astype(int) % N; iy = ((V+oy) % 1*N).astype(int) % N
    def piani(n, seme, sx, forza):
        d, i = celle(N, n, seme, sx); i0 = i[..., 0][iy, ix]; r = np.random.default_rng(seme); P = np.random.default_rng(seme).random((n, 2)); t = r.normal(0, forza, (n, 2)); q = r.random(n)
        du = ((U+ox)-P[i0, 0]+.5) % 1-.5; dv = ((V+oy)-P[i0, 1]+.5) % 1-.5; bordo = (d[..., 1]-d[..., 0])[iy, ix]; return q[i0]+du*t[i0, 0]+dv*t[i0, 1], bordo
    h1, b1 = piani(26, 5, 1.5, 3.2); h2, b2 = piani(170, 9, 1.3, 7.); h3, b3 = piani(900, 15, 1.2, 14.)
    dove = liscio(-.12, .25, fbm(U, V, 5, 5, 4, 60)); fr = (1-liscio(0, .010, b1+.010*grana))*liscio(.0, .22, fbm(U, V, 3, 3, 3, 61)); fr2 = (1-liscio(0, .009, b2+.008*grana))*dove
    vene = liscio(.80, .93, fbm((U+ox) % 1, (V+oy) % 1, 5, 3, 5, 70, .5, True))*liscio(0, .2, fbm(U, V, 4, 4, 3, 71))
    h = .62*h1+.40*h2+.16*h3+.55*medio+.20*grana+.05*fine-.50*fr-.14*fr2-.22*vene
    lis = sfoca(h, 1.0); cur = lis-sfoca(h, 7); tono = np.clip(.46+.30*(norma(.5*h1+.4*h2)-.5)+.42*medio+.13*grana+.10*fine+.38*np.clip(cur, -.6, .6), 0, 1)
    col = rampa(tono, (0, '#453f37'), (.35, '#777063'), (.65, '#9c9484'), (1, '#c8c0ae')); col = mescola(col, hexa('#8d7450'), .42*liscio(.05, .40, fbm(U, V, 5, 4, 5, 33)))
    col = mescola(col, hexa('#2c2720'), np.clip(.36*fr+.10*fr2+.16*vene, 0, .45)); lic = liscio(.30, .42, fbm(U, V, 16, 16, 5, 80, .65))*liscio(.02, .22, fbm(U, V, 3, 3, 3, 81)); col = mescola(col, hexa('#b9b698'), .45*lic)
    salva(c, 'roccia', col, lis, 7., .93-.05*tono, np.clip(1-.6*fr-.2*fr2-.2*vene-1.1*np.clip(-cur, 0, .5), .3, 1))

def sassi(n, quanti, seme, rmin, rmax):
    """Sassolini sparsi: altezza e colore, ripetibili."""
    r = np.random.default_rng(seme); h = np.zeros((n, n)); t = np.zeros((n, n)); ys, xs = np.mgrid[0:n, 0:n]
    for _ in range(quanti):
        x, y = r.integers(0, n, 2); R = rmin*(rmax/rmin)**(r.random()**2.2); a = r.uniform(0, 3.14); e = r.uniform(.55, .95); m = int(R)+2
        yy, xx = np.mgrid[-m:m+1, -m:m+1]; p = xx*np.cos(a)+yy*np.sin(a); q = (-xx*np.sin(a)+yy*np.cos(a))/e
        ang = np.arctan2(q, p); d = np.hypot(p, q)/(R*(1+.10*np.sin(3*ang+a)+.07*np.sin(5*ang+2*a)))
        z = np.sqrt(np.clip(1-d*d, 0, 1))*R; iy, ix = (y+yy) % n, (x+xx) % n; su = z > h[iy, ix]
        H, T = h[iy, ix], t[iy, ix]; H[su] = z[su]; T[su] = r.uniform(.2, 1); h[iy, ix] = H; t[iy, ix] = T
    return h, t

def terra(c):
    """Terra battuta ocra: croste e zolle spezzate, ghiaia chiara di tre misure, polvere. Copre 4 m."""
    onde = fbm(U, V, 7, 7, 6, 3, .60); grana = fbm(U, V, 50, 50, 4, 5, .75); fine = np.random.default_rng(1).normal(0, 1, (N, N)); fine = norma(sfoca(fine, .75))-.5
    ox, oy = .05*fbm(U, V, 6, 6, 5, 21, .6), .05*fbm(U, V, 6, 6, 5, 22, .6); ix = ((U+ox) % 1*N).astype(int) % N; iy = ((V+oy) % 1*N).astype(int) % N
    d, i = celle(N, 420, 17); bordo = (d[..., 1]-d[..., 0])[iy, ix]; zq = np.random.default_rng(17).random(420)[i[..., 0]][iy, ix]; crosta = liscio(-.02, .22, fbm(U, V, 4, 5, 4, 25))   # dove la terra è seccata in croste
    cre = (1-liscio(0, .010, bordo+.006*grana))*crosta*liscio(-.2, .15, fbm(U, V, 9, 9, 3, 26)); gradino = zq*crosta
    sh, st = sassi(N, 6500, 4, .9, 4.2); gh, gt = sassi(N, 420, 41, 4., 8.5); dove = liscio(.02, .26, fbm(U, V, 4, 4, 5, 90)); gh = gh*(dove > .55); sh = sh*(dove+.35*np.random.default_rng(91).random((N, N)).mean() > .42); s1 = liscio(.2, 1.0, sh); s2 = liscio(.4, 1.6, gh); sh = np.maximum(sh, gh*1.0); st = np.where(gh > 0, gt, st); s = np.maximum(s1, s2)
    tono = np.clip(.52+.30*onde+.30*grana+.46*fine+.20*(gradino-.5*crosta)+.10*fbm(U, V, 3, 14, 4, 52), 0, 1); col = rampa(tono, (0, '#594733'), (.3, '#7d664c'), (.6, '#9a8262'), (1, '#c0a986'))
    col = mescola(col, hexa('#77694f'), .34*liscio(.0, .4, fbm(U, V, 3, 3, 4, 50))); col = mescola(col, hexa('#5a4631'), .30*cre)
    cs = rampa(st, (0, '#5b4b38'), (.5, '#7b684f'), (1, '#9a8566')); alone = np.clip(sfoca(s, 3)-s, 0, 1); om = np.clip(np.roll(np.roll(s, 3, 1), 3, 0)-s, 0, 1)
    col = mescola(col, hexa('#4e3b26'), np.clip(.7*alone+.45*om, 0, .8)); col = mescola(col, cs*(.72+.5*norma(sh))[..., None], s)
    h = 2.0*onde+1.2*grana+.9*fine+1.2*gradino-.9*cre+.42*sh
    salva(c, 'terra', col, sfoca(h, .6), 1.7, .95-.12*s, np.clip(1-.7*alone-.2*cre-.3*np.clip(-onde, 0, 1), .3, 1))

def fili(n, quanti, seme, lung, larg, colori, piega=.5):
    """Fili d'erba disegnati uno sopra l'altro (vista dall'alto), ripetibili."""
    r = np.random.default_rng(seme); col = np.zeros((n, n, 3)); h = np.zeros((n, n)); C = np.array([hexa(x) for x in colori])
    passi = np.linspace(0, 1, 40)
    for k in range(quanti):
        x, y = r.random(2)*n; a = r.uniform(0, 6.283); L = lung*r.uniform(.5, 1.2); b = r.normal(0, piega); w = larg*r.uniform(.7, 1.3)
        c0 = C[r.integers(len(C))]*r.uniform(.8, 1.2); zz = .3+.7*k/quanti
        ang = a+b*passi; px = x+np.cumsum(np.cos(ang))*L/40; py = y+np.cumsum(np.sin(ang))*L/40; ww = w*(1-passi**1.6)
        for o in np.arange(-w, w+.1, .7):
            m = np.abs(o) <= ww; ix = (px-np.sin(ang)*o)[m].astype(int) % n; iy = (py+np.cos(ang)*o)[m].astype(int) % n
            luce = (.40+.75*passi[m])*(1-.30*(o > 0)); col[iy, ix] = c0*luce[:, None]; h[iy, ix] = zz*(.4+.6*passi[m]) + .15*(1-abs(o)/(w+.01))
    return col, h

def erba(c):
    col, h = fili(N, 26000, 6, 46, 1.7, ['#646b2a', '#777c33', '#8b8c40', '#9b994d', '#6c722c', '#ada362', '#5b6426'])
    b = h <= 0; col[b] = hexa('#2d2a14'); v = fbm(U, V, 3, 3, 4, 8); col *= (1+.35*v)[..., None]
    col = mescola(col, hexa('#8a7748')*(.5+h)[..., None], .4*liscio(.1, .4, fbm(U, V, 5, 5, 4, 18)))
    salva(c, 'erba', col, sfoca(h, .8), 5., .9+0*h, np.clip(.35+.75*h, .3, 1))

def lastre(c):
    """Lastricato irregolare per la soglia della forgia e il portale. Copre 3 m."""
    w = .012*fbm(U, V, 5, 5, 4, 2); d, i = celle(N, 34, 66); q = d[..., 1]-d[..., 0]+w; f = 1-liscio(.008, .024, q); r = np.random.default_rng(6).random((34, 3))
    gr = fbm(U, V, 14, 14, 6, 41, .62); tono = np.clip(.45+.5*(r[i[..., 0], 0]-.5)+.6*gr, 0, 1)
    col = rampa(tono, (0, '#5d5346'), (.4, '#837563'), (.7, '#a0917b'), (1, '#bcae97')); col = mescola(col, hexa('#7c5c3e'), .3*liscio(.5, 1, r[i[..., 0], 1]))
    col = mescola(col, hexa('#54452e')*(.8+.5*norma(gr))[..., None], f)
    salva(c, 'lastre', col, sfoca(liscio(0, .06, q)+.5*gr+.35*r[i[..., 0], 2]-.7*f, .8), 9., .85+.1*f)

def rett(x0, y0, x1, y1): return (U >= x0) & (U < x1) & (V >= y0) & (V < y1)

def dettagli(c):
    """Atlante non ripetuto, 4 x 4 caselle: finestre a grata, porta, pannelli intagliati, gronde, ferro, carbone..."""
    Q = 256; H = np.zeros((N, N)); C = np.zeros((N, N, 3)); R = np.full((N, N), .8); u, v = griglia(Q)
    f, cr = venatura(u, v, 3, 14); f2, cr2 = venatura(v, u, 9, 14)
    def met(i, j, h, col, r=.8, w=1, a=1):
        s = np.s_[j*Q:(j+a)*Q, i*Q:(i+w)*Q]; H[s] = h; C[s] = np.clip(col, 0, 1); R[s] = r
    leg = lambda t: rampa(np.clip(t, 0, 1), (0, '#241810'), (.4, '#4e3826'), (.75, '#6e5139'), (1, '#8f6f50'))
    carta = rampa(norma(fbm(u, v, 4, 4, 5, 7)), (0, '#94836a'), (.5, '#b9a88a'), (1, '#d0c1a3'))
    def grata(nx, ny, sx, sy, corn=.06):
        gx = np.abs(((u-corn)/(1-2*corn)*nx) % 1-.5)*2; gy = np.abs(((v-corn)/(1-2*corn)*ny) % 1-.5)*2
        b = np.maximum(liscio(1-sx, 1-sx+.08, gx), liscio(1-sy, 1-sy+.08, gy)*.92)
        c0 = np.minimum(np.minimum(u, 1-u), np.minimum(v, 1-v)); return np.maximum(b, 1.15*(1-liscio(corn, corn+.012, c0)))
    def finestra(i, j, g, lume=0):
        t = np.where(g > .5, .35+.5*f, 0); k = liscio(.25, .6, g); om = np.clip(np.roll(sfoca(k, 3), (4, -4), (0, 1))-k, 0, 1)
        cc = carta*(.95-.55*om+.45*lume)[..., None] if np.ndim(om) else carta
        met(i, j, g*1.1+.08*f*k, mescola(cc, leg(t), k), .85)
    def grata2(): # aste sottili fitte sopra, tre traverse, luce di carta
        g = grata(7, 1, .17, .02, .05); tr = 0
        for y0 in (.30, .36, .66, .72): tr = np.maximum(tr, 1-liscio(.010, .018, np.abs(v-y0)))
        return np.maximum(g, .95*tr)
    finestra(0, 0, grata(5, 1, .16, .03)); finestra(1, 0, grata(4, 5, .20, .16)); finestra(2, 0, grata2())
    # rombi intrecciati
    a = np.abs(((u+v)*5) % 1-.5)*2; b = np.abs(((u-v)*5) % 1-.5)*2; c0 = np.minimum(np.minimum(u, 1-u), np.minimum(v, 1-v))
    finestra(3, 0, np.maximum(np.maximum(liscio(.76, .84, a), liscio(.76, .84, b)), 1.15*(1-liscio(.07, .085, c0))))
    # porta doppia con borchie
    p = np.abs(u-.5); g = 1-liscio(.004, .012, p); pan = np.maximum(1-liscio(.03, .045, np.minimum(np.minimum(u, 1-u), np.minimum(v, 1-v))), 0)
    bx = (u*10) % 1-.5; by = (v*10) % 1-.5; bor = np.sqrt(np.clip(1-(np.hypot(bx, by)/.27)**2, 0, 1))
    lc = mescola(leg(.25+.5*f2)*np.array([1.05, .62, .54]), hexa('#7a5a30')*(.6+.6*bor)[..., None], (bor > .05)*1.); met(0, 1, .4*bor+.3*pan+.12*f2-g, mescola(lc, hexa('#0a0605'), g), .62)
    # pannello intagliato: nuvole e raggi di sole (motivo nostro)
    x, y = (u-.5)*2, (v-.5)*2; rr = np.hypot(x, y); an = np.arctan2(y, x)
    sole = liscio(.02, -.02, rr-.24) + liscio(.02, -.02, np.abs(rr-.34)-.025)
    raggi = liscio(.0, .25, np.cos(an*12))*liscio(.40, .43, rr)*(1-liscio(.62, .68, rr+.08*np.cos(an*12)))
    nuv = 0
    for cx, cy, q, s in ((-.68, .55, .24, 1), (.68, .55, .24, -1), (-.68, -.55, .24, 1), (.68, -.55, .24, -1)):
        d = np.hypot(x-cx, y-cy); t = np.arctan2(y-cy, (x-cx)*s); nuv = np.maximum(nuv, liscio(.25, .6, np.cos(2*np.pi*(d/.095)-t))*(1-liscio(q-.02, q+.02, d)))
    corn = 1-liscio(.05, .07, c0); g = np.clip(sole+raggi+nuv+corn, 0, 1.1); g = sfoca(g, 1.2)
    met(1, 1, g+.1*f, leg(.12+.50*g+.25*f)*np.array([.86, .82, .80]), .7)
    # fascia intagliata (meandro a onde) e fascia dipinta
    on = liscio(-.1, .25, np.sin(2*np.pi*(u*4+.30*np.sin(2*np.pi*v*2)+.18*np.cos(4*np.pi*v)))); bb = 1-liscio(.08, .10, np.minimum(v, 1-v)); g = np.clip(on*(1-bb)+bb, 0, 1); met(2, 1, sfoca(g, 1.2)+.1*f, leg(.1+.6*g+.2*f), .75)
    q0 = np.minimum(np.minimum(u, 1-u), np.minimum(v, 1-v)); sp = liscio(.09, .13, q0); g = 1-sp+.7*liscio(.17, .23, q0); met(3, 1, sfoca(g, 1)+.12*f, leg(.30+.22*g+.30*f)*np.array([.98, .90, .84])*(1-.45*np.exp(-((q0-.125)/.02)**2))[..., None], .72)
    # dischetto di gronda: sole con criniera
    sc = liscio(1.0, .94, rr); g = sc*(.4+.5*liscio(.72, .80, rr)+.55*liscio(.34, .30, rr)+.35*liscio(.1, .5, np.cos(an*12))*liscio(.38, .44, rr)*(1-liscio(.62, .68, rr)))
    met(0, 2, g*1.4, rampa(np.clip(.2+.45*g+.2*norma(fbm(u, v, 8, 8, 4, 3)), 0, 1), (0, '#1d1c1c'), (.5, '#4a4846'), (1, '#827d74')), .75)
    # ferro battuto, ferro caldo, carbone, ceramica, corda, vimini, testa di trave
    fe = fbm(u, v, 22, 22, 3, 3); mr = fbm(u, v, 9, 9, 2, 13); met(1, 2, .22*fe+.45*mr, rampa(norma(.35*fe+.35*mr+.5*fbm(u, v, 3, 3, 3, 5)), (0, '#232122'), (.5, '#343132'), (.85, '#454142'), (1, '#5a5554')), .46)
    sg = .5+.5*np.cos(2*np.pi*(rr*7.5-an/(2*np.pi)+.12*fbm(u, v, 4, 4, 3, 5))); sg = np.where(rr < .10, 0, sg); met(2, 2, .8*sg, rampa(np.clip(.15+.75*sg+.15*f, 0, 1), (0, '#4a4036'), (.4, '#8f8474'), (1, '#d8cdb8')), .9)
    ce = fbm(u, v, 3, 12, 4, 6); co = liscio(.1, .5, fbm(u, v, 14, 2, 4, 9)+1.1*(.42-v)); met(3, 2, .12*ce+.1*np.sin(v*90), mescola(rampa(norma(ce), (0, '#4a3122'), (.5, '#75533a'), (1, '#9b7552')), rampa(norma(ce), (0, '#1e120d'), (1, '#46281c')), co), .42-.12*co+.0)
    st = np.abs(((v*9+u*3) % 1)-.5)*2; met(0, 3, .8*(1-st**2), rampa(np.clip((1-st**2)*.7+.3*f, 0, 1), (0, '#3a2a18'), (.5, '#80653f'), (1, '#b0925f')), .95)
    a, b = np.floor(u*12), np.floor(v*24); su = ((a+b) % 2 == 0); gx = 1-(2*((u*12) % 1)-1)**2; gy = 1-(2*((v*24) % 1)-1)**2; g = np.where(su, gx**.5*.6+.4, .35*gy**.5); met(1, 3, g, rampa(np.clip(g*.8+.2*f, 0, 1), (0, '#2f2114'), (.5, '#7d5f38'), (1, '#ad8c58')), .9)
    dd = np.hypot(x*1.0+.15, y+.1); an2 = .5+.5*np.sin(dd*42+2*fbm(u, v, 3, 3, 3, 4)); ra = liscio(.86, .97, np.cos(an*7+3*fbm(u, v, 3, 3, 3, 8)))*liscio(.1, .5, rr); met(2, 3, .3*an2-.8*ra, mescola(leg(.25+.4*an2), hexa('#120b07'), ra*.8), .85)
    # paglia/scandole di legno per la tettoia
    k = np.floor(u*6+.0); o = np.random.default_rng(4).random((8, 6)); jj = (np.floor(v*4)).astype(int); w = (v*4) % 1; uu = (u*6) % 1; t = o[jj, k.astype(int)]; g = w*.8+.3*f2-1.*(1-liscio(.02, .08, np.minimum(uu, 1-uu))); met(3, 3, g, rampa(np.clip(.2+.5*t+.3*f2, 0, 1), (0, '#3f3124'), (.5, '#75604a'), (1, '#a08a6d'))*(.35+.65*liscio(0, .25, w))[..., None], .9)
    salva(c, 'dettagli', C, sfoca(H, .7), 5., R, np.clip(1-.9*cavita(norma(H), 3, 8), .6, 1))

def stoffe(c):
    """Atlante stoffe. Colonna sinistra (meta larghezza): stendardo. Destra in alto: tenda a righe. Sotto: sei tessuti ricamati."""
    Q = 512; C = np.zeros((N, N, 3)); H = np.zeros((N, N)); R = np.full((N, N), .9)
    trama = .5+.30*fbm(U, V, 300, 26, 2, 71)+.30*fbm(U, V, 26, 300, 2, 72)      # fili veri, irregolari: a distanza non fanno la retina
    pieghe = fbm(U, V, 26, 2, 3, 61, .5); sp = fbm(U, V, 5, 5, 5, 4)
    # stendardo: 512 x 1024
    x = (U*2-.5)*2; y = V; m = U < .5; base = mescola(np.ones((N, N, 1))*hexa('#642019'), hexa('#401310'), np.clip(.5+.7*sp+.35*(y-.5)+.9*pieghe, 0, 1))
    oro = np.zeros((N, N)); bordo = np.minimum(1-np.abs(x), np.minimum(y, 9)*2.0); oro = np.maximum(oro, liscio(.016, .010, np.abs(bordo-.09)-.012)); oro = np.maximum(oro, .8*liscio(.014, .008, np.abs(bordo-.15)-.004))
    # emblema: sole con criniera di leone, disegnato con archi e punte (y 0.44, raggio .5)
    ex, ey = x*1., (y-.40)*4.; r = np.hypot(ex, ey); a = np.arctan2(ex, -ey)
    L = lambda d, w: liscio(w+.014, w-.004, np.abs(d))
    oro = np.maximum(oro, L(r-.60, .030)); oro = np.maximum(oro, L(r-.52, .010))
    for q in range(16):
        aa = (a-(q+.5)*2*np.pi/16+np.pi) % (2*np.pi)-np.pi; lung = .44 if q % 2 else .36
        t = np.clip((r-.22)/(lung-.22), 0, 1); curva = aa*r+.05*np.sin(t*3.14)*(1 if q < 8 else -1); oro = np.maximum(oro, liscio(.012, -.004, np.abs(curva)-.040*(1-t)**.7*(1+.6*t))*(r > .22)*(r < lung))
    oro = np.maximum(oro, L(r-.20, .014))
    ax = np.abs(ex)                                                                      # muso: fronte, occhi, naso, bocca
    oro = np.maximum(oro, L(ey+.045-.55*ax, .012)*(ax > .03)*(ax < .13)); oro = np.maximum(oro, liscio(.012, -.004, ax-.020-.10*np.clip(ey-.0, 0, 1))*(ey > -.13)*(ey < .06)); oro = np.maximum(oro, L(ey-.10+.6*ax*0-.5*np.maximum(ax-.02, 0)*-1, .010)*(ax < .08))
    oro = np.maximum(oro, L(r-.72, .008)*(np.abs(np.sin(a*8)) > .35))
    for yy in (.74,):                                                                     # onda sotto l'emblema
        oro = np.maximum(oro, L((y-yy)*4-.07*np.sin(x*9.42), .014)*(ax < .72)); oro = np.maximum(oro, L((y-yy-.025)*4-.07*np.sin(x*9.42), .008)*(ax < .72))
    usura = liscio(-.25, .15, fbm(U, V, 60, 60, 3, 9)); oro = oro*(.55+.45*usura)
    col = mescola(base, hexa('#b98439')*(.75+.5*trama)[..., None], oro*.92); C[m] = col[m]; H[m] = (.35*trama+.8*oro)[m]; R[m] = (.88-.35*oro)[m]
    # tenda a righe: destra in alto, 512 x 512, u = lungo il bordo
    m = (U >= .5) & (V < .5); k = (U*2 % 1)*14; riga = liscio(.27, .37, np.abs((k+.10*fbm(U, V, 8, 6, 3, 92)) % 1-.5))*(.45+.55*norma(fbm(U, V, 6, 4, 4, 93))); t = np.clip(.5+.8*sp, 0, 1)
    col = mescola(mescola(np.ones((N, N, 1))*hexa('#c49a66'), hexa('#a98150'), t), mescola(np.ones((N, N, 1))*hexa('#a87244'), hexa('#8f6039'), t), riga); macchia = liscio(-.05, .4, fbm(U, V, 8, 8, 5, 12)); col = mescola(col, hexa('#8a643c'), .45*macchia); col = mescola(col, hexa('#d9b98c'), .30*liscio(.1, .4, fbm(U, V, 14, 5, 4, 94))); vv = V*2 % 1; col = mescola(col, hexa('#5b4129'), .45*liscio(.80, 1., vv+.12*fbm(U, V, 30, 4, 3, 95))); px, py = np.abs((U*2 % 1)-.30)/.055, np.abs(vv-.52)/.085; top = (np.maximum(px, py)+.06*fbm(U, V, 40, 40, 2, 96) < 1); col = np.where(top[..., None], mescola(hexa('#a37a4a')*np.ones((N, N, 1)), hexa('#8d673c'), t), col); cuc = (np.abs(np.maximum(px, py)-.90) < .04)*(((U*2+V*2)*60 % 1) < .55); col = mescola(col, hexa('#4a3524'), .9*cuc); col *= (.86+.28*norma(fbm(U, V, 40, 6, 3, 88)))[..., None]
    C[m] = col[m]; H[m] = (.22*trama)[m]
    # sei tessuti 170 x 512: rosso, blu, turchese, porpora, ocra, verde
    tinte = [('#8c3a2e', '#c9a05a'), ('#354a6c', '#a8a48e'), ('#446962', '#c0ae78'), ('#7c3a56', '#c29a72'), ('#a07f3e', '#5c3524'), ('#a3967a', '#7a4034')]
    for i, (a1, a2) in enumerate(tinte):
        m = (U >= .5+i/12) & (U < .5+(i+1)/12) & (V >= .5); p = ((U-.5)*12) % 1; q = (V-.5)*2
        # rombi piccoli e fitti nel campo, due fasce tessute in fondo: niente disegni spezzati
        px, py = (p*4+.5*(np.floor(q*13) % 2)) % 1-.5, (q*13) % 1-.5; rb = np.abs(px)+np.abs(py); fio = np.maximum(L(rb-.30, .035)*.55, liscio(.13, .08, rb)*.8)*liscio(.80, .76, np.abs(2*q-1)); z = np.abs(2*q-1)
        fio = np.maximum(fio, liscio(.022, .010, np.abs(z-.84))); fio = np.maximum(fio, liscio(.010, .003, np.abs(z-.79))); fio = np.maximum(fio, liscio(.18, .10, np.abs((p*7) % 1-.5)+np.abs(z-.92)*9)*.9)*(.42 if i % 2 == 0 else .55)/.55
        col = mescola(hexa(a1)*(.80+.30*trama+.22*sp+.16*fbm(U, V, 60, 5, 3, 91)+.55*pieghe)[..., None], hexa(a2)*(.8+.25*trama)[..., None], .62*fio); C[m] = col[m]; H[m] = (.22*trama+.3*fio+1.6*pieghe)[m]; R[m] = .72
    salva(c, 'stoffe', C, sfoca(H, .6), 2.2, R, np.ones((N, N)))

TUTTE = dict(legno=legno, assi=assi, tegola=tegola, pietra=pietra, intonaco=intonaco, dettagli=dettagli, stoffe=stoffe, corteccia=corteccia, roccia=roccia, terra=terra, erba=erba, lastre=lastre, colmo=colmo, sasso=sasso)
if __name__ == '__main__':
    cart = sys.argv[1]; os.makedirs(cart, exist_ok=True)
    for n in (sys.argv[2:] or TUTTE): TUTTE[n](cart); print(n, flush=True)
