"""Le sculture della Cripta di Lumeria: guardiani, sarcofagi, trono, teschi, urne. Si scolpiscono per volumi (scolpire.py), si alleggeriscono e il dettaglio perso finisce in un rilievo solo per tutte.
Uso: python ricetta_cripta_scolpite.py <cartella> [nomi...]. Ogni scultura finita resta nella cartella (nome.npz), così si rifà solo quella che cambia."""
import sys, os; sys.dont_write_bytecode = True
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(QUI, '../comune'), QUI]
from scolpire import *
PI = np.pi; M = np.maximum; m = np.minimum; ab = np.abs; sq = np.sqrt; sen, cos = np.sin, np.cos
seno = lambda a: .5+.5*np.sin(a)

def vissuta(b, seme, forte=1., crepe=2):
    """Il tempo: superficie mossa, spigoli mangiati, schegge saltate, qualche crepa."""
    k = max(3, int(round(.07/b.h))); forte = forte*(.12+.88*liscio(.018, .050, -nd.minimum_filter(b.D, k)))                                             # le parti sottili non si bucano
    n1, n2, n3 = b.rumore(.17, seme), b.rumore(.045, seme+1), b.rumore(.07, seme+2); b.D += ((n1-.5)*.018+(n2-.5)*.008)*forte
    c = np.clip(b.D, -.05, .05); spig = np.clip(nd.gaussian_filter(c, .022/b.h, mode='nearest')-c, 0, .02); b.D += forte*(spig*.75*liscio(.40, .66, n1*.6+n3*.4)+.026*liscio(.66, .74, n3*.7+n1*.3)*liscio(.003, .010, spig)).astype('f4')  # dove sporge si scheggia
    for k in range(crepe): a = b.rumore(.5, seme+10+k); c = ab(a-.5+(n3-.5)*.10); b.D += (forte*.016*liscio(.012, .003, c)*liscio(.45, .6, b.rumore(.6, seme+20+k))).astype('f4')
    return b

def lamelle(u, v, su=.105, giu=.075, fondo=.017):
    """Armatura a lamelle: file di piastrine che si coprono dall'alto. u di traverso, v in alto (metri). Quanto sporge."""
    r = np.floor(v/su); q = v/su-r; p = u/giu+.5*(r % 2); p = p-np.floor(p)-.5; bordo = liscio(.50, .40, ab(p)); sotto = liscio(.0, .16, q-.55*p*p); foro = liscio(.17, .09, sq((p*giu/su)**2+(q-.74)**2)*1.0)
    return fondo*(bordo*sotto*(1.25-.55*q)-.55*foro)+.002

def raggi_sole(x, y, r, n=12):
    """Il sole antico: anello, mozzo e raggi incisi. Altezza 0..1 in funzione della distanza dal centro."""
    d = sq(x*x+y*y)/r; a = np.arctan2(x, y); ra = liscio(.35, .75, cos(a*n)+.35-.5*(d-.6)); return np.where(d > 1.02, 0, M(M(liscio(.10, .06, ab(d-.92)), liscio(.24, .19, d)), M(liscio(.06, .03, ab(d-.33)), ra*liscio(.38, .44, d)*liscio(.84, .78, d))))

def capo(b, dove, g, R=None, elmo=True, corona=False):
    """Testa del guardiano (o del re): volto severo con gli occhi chiusi, baffi e barba lunga, elmo a falda, paranuca a lamelle, sole a ventaglio. Origine alla base del collo."""
    c = np.array(dove, float); T = np.eye(3) if R is None else R
    def V(f, lo=(-.16, -.05, -.16), hi=(.16, .36, .26), k=.0, modo=unisci):
        an = np.array([[lo[0], lo[1], lo[2]], [hi[0], hi[1], hi[2]]]); q = np.array([[an[i, 0], an[j, 1], an[l, 2]] for i in (0, 1) for j in (0, 1) for l in (0, 1)])@T.T*g+c; b.metti(posa(f, c, T, g), q.min(0)-.02, q.max(0)+.02, k*g, modo)
    V(cono((0, -.06, -.02), (0, .16, .0), .112, .100), k=.02)
    V(posa(uovo(.128, .178, .150), (0, .205, .02)), k=.02); V(posa(cassa(.066, .05, .05, .035), (0, .085, .105)), k=.05)
    for s in (-1, 1): V(posa(uovo(.043, .030, .030), (s*.054, .222, .150)), k=.012, modo=togli)                                                               # orbite
    for s in (-1, 1): V(filo([(s*.108, .238, .105), (s*.060, .262, .152), (s*.018, .246, .168)], [.017, .021, .016]), k=.012); V(posa(uovo(.034, .020, .024), (s*.054, .218, .135)), k=.004); V(posa(uovo(.044, .030, .030), (s*.080, .165, .112)), k=.03)
    for s in (-1, 1): V(filo([(s*.026, .210, .158), (s*.054, .203, .163), (s*.082, .211, .148)], [.0045]*3), k=.003, modo=togli)                                 # palpebre chiuse
    V(filo([(0, .252, .158), (0, .205, .184), (0, .168, .204)], [.014, .017, .023]), k=.012); [V(posa(uovo(.017, .014, .018), (s*.020, .164, .184)), k=.008) for s in (-1, 1)]
    def barba(x, y, z): t = np.clip((.115-y)/.40, 0, 1); w = .100*(1-.72*t**1.5)+.004; zc = .112+.10*t; q = sq((x/w)**2+((z-zc)/(.060*(1-.45*t)+.008))**2); on = x*(1+.9*t); return M((q-1)*.055, M(y-.125, -.285-y))-.0085*sen(on*165+1.6*sen(y*26+x*9))*liscio(0, .12, t+.05)-.004*sen(on*330+y*19)
    V(barba, (-.14, -.32, .0), (.14, .14, .30), k=.012)
    for s in (-1, 1): V(filo([(0, .138, .188), (s*.044, .128, .180), (s*.084, .088, .158), (s*.098, .025, .150), (s*.092, -.04, .165)], [.013, .018, .016, .011, .005]), (-.14, -.1, .0), (.14, .2, .27), k=.004)
    V(posa(uovo(.030, .010, .014), (0, .100, .178)), k=.006)
    if corona:                                                                                        # il re: capelli lunghi e corona bassa a raggi
        V(lambda x, y, z: posa(uovo(.150, .165, .165), (0, .235, -.015))(x, y, z)-.008*sen(np.arctan2(x, y-.2)*34), (-.3, .1, -.3), (.3, .5, .07), .02); [V(filo([(s*.125, .25, .04), (s*.150, .12, .05), (s*.150, -.03, .09), (s*.165, -.14, .10)], [.036, .042, .036, .014]), (-.3, -.25, -.1), (.3, .4, .25), .02) for s in (-1, 1)]
        def cor(x, y, z): a = np.arctan2(x, z); q = sq((x/.98)**2+(z*.92)**2); p = ab(np.mod(a*9/(2*PI)+.5, 1)-.5); return M(ab(q-.158-.10*(y-.29))-.017-.006*liscio(.2, .1, p)*(y < .36), M(.285-y, y-.36-.10*np.clip(1-p*3.2, 0, 1)))
        V(cor, (-.3, .2, -.3), (.3, .5, .3), .006)
    if not elmo: return
    lo, hi = (-.40, -.02, -.34), (.40, .84, .36); cal = posa(uovo(.170, .175, .192), (0, .285, .005))
    V(lambda x, y, z: M(cal(x, y, z), .262-y)-.009*liscio(.80, .96, cos(np.arctan2(x, z)*8)), lo, hi)
    V(lambda x, y, z: M(ab(y-.270+.20*M(sq(x*x+z*z)-.16, 0)-.10*M(z-.12, 0))-.014, sq((x/.235)**2+((z-.015)/.255)**2)*.23-.23)-.004, lo, hi, .006); V(lambda x, y, z: M(ab(y-.300)-.020, sq((x/.182)**2+(z/.204)**2)*.18-.18)-.004*liscio(.3, .7, seno(np.arctan2(x, z)*30)), lo, hi, .004)
    def nuca(x, y, z): a = np.arctan2(x, z); q = sq((x*1.02)**2+(z*.92)**2); f = (.27-y)/.082; return M(M(ab(q-(.186+.24*(.27-y)+.012*(f-np.floor(f))))-.013-lamelle(a*.22, .27-y, .082, .056, .008), M(-.055-y, y-.27)), (cos(a)-.12)*.30)
    V(nuca, (-.4, -.1, -.4), hi, .004)
    for s in (-1, 1): V(posa(cassa(.013, .095, .052, .012), (s*.146, .165, .055), gira(0, -s*14, s*5)), lo, hi, .006); V(lambda x, y, z, s=s: posa(rullo(.028, .016, .006), (s*.178, .272, .06), gira(0, 0, 90))(x, y, z), lo, hi, .003)
    def ventaglio(x, y, z): Y = y-.395; q = sq(x*x+Y*Y); a = np.arctan2(x, Y); n = 9; p = a/(PI*.90/n); e = p-np.round(p); lung = .37+.05*cos(PI*e)-.075*a*a*.6; d = M(q-lung, ab(a)-1.42); sp = .017+.013*liscio(.46, .10, ab(e))*liscio(.13, .2, q)+.014*liscio(.028, .014, ab(q-.15))-.012*liscio(.03, .0, ab(e))*liscio(.17, .22, q)*liscio(.9, .7, q/lung); return M(d*.8, ab(z-(.075-.13*q))-sp)
    V(ventaglio, lo, hi, .008); V(lambda x, y, z: posa(rullo(.078, .022, .008), (0, .372, .158), gira(66))(x, y, z)-.013*raggi_sole(x, (y-.372)*1.09, .075, 8), lo, hi, .006)

def guerriero(h=.0095, rotto=False):
    """Guardiano di Lumeria: elmo col sole a ventaglio, corazza a lamelle, barba, veste a pieghe, mani una sull'altra sul pomo della spada piantata a terra."""
    b = Blocco((-.80, -.04, -.52), (.80, 3.50, .66), h)
    # mantello e veste
    def ondeggia(x, y, z, n, f): a = np.arctan2(x, z); g = liscio(1.75, .3, y); return (.030*sen(a*n+f+1.2*sen(y*2.1))+.014*sen(a*n*2.3+f*2+y*1.3))*(.25+.75*g)
    veste = lama([(.10, .47, .37, 0, .02), (.35, .445, .345, 0, .02), (.9, .395, .30, 0, .02), (1.35, .35, .265, 0, .01), (1.62, .315, .235, 0, .0)]); b.metti(lambda x, y, z: veste(x, y, z)-ondeggia(x, y, z, 11, .6), (-.62, .05, -.5), (.62, 1.7, .5))
    mant = lama([(.0, .56, .25, 0, -.22), (.5, .53, .22, 0, -.22), (1.2, .47, .17, 0, -.21), (1.9, .44, .155, 0, -.16), (2.28, .36, .13, 0, -.10), (2.40, .22, .10, 0, -.06)])
    def pieghe(x, y, z): return (.034*sen(x*21+1.1*sen(y*1.7)+.5)+.014*sen(x*47+y*2))*liscio(2.35, .8, y)*(.4+.6*liscio(2.0, .2, y))*liscio(.56, .40, ab(x))
    b.metti(lambda x, y, z: mant(x, y, z)-pieghe(x, y, z), (-.78, 0, -.52), (.78, 2.45, .05), .03)
    # stivali
    for s in (-1, 1): b.metti(posa(uovo(.125, .115, .19), (s*.20, .05, .32), gira(0, s*9)), (-.45, 0, .1), (.45, .2, .6), .03); b.metti(posa(cassa(.125, .022, .215, .02), (s*.20, .012, .33), gira(0, s*9)), (-.5, -.04, .05), (.5, .1, .62))
    # busto
    busto = lama([(1.42, .315, .235, 0, .01), (1.60, .30, .225, 0, .01), (1.85, .355, .262, 0, .02), (2.08, .385, .268, 0, .02), (2.24, .345, .235, 0, .01), (2.36, .21, .165, 0, .0), (2.42, .17, .15, 0, .0)])
    b.metti(lambda x, y, z: busto(x, y, z)-lamelle(np.arctan2(x, z)*.32, y+.02)*liscio(-.05, .02, z+.10), (-.5, 1.4, -.35), (.5, 2.46, .4), .02)
    # quattro falde a lamelle sulle cosce e una davanti
    for a, w, y0 in ((-.62, .36, .94), (.62, .36, .94), (-1.62, .40, 1.0), (1.62, .40, 1.0)):
        def falda(x, y, z, a=a, w=w, y0=y0): t = (1.60-y)/.66; rx, rz = .335+.115*t, .252+.115*t; an = np.arctan2(x/rx, (z-.01)/rz); d = (sq((x/rx)**2+((z-.01)/rz)**2)-1)*rz; u = (an-a)*.36; L = lamelle(u, y-y0, .11, .08, .014); return M(M(ab(d)-.020-L, ab(u)-w*.40), M(y0+.03*cos(u*9)-y, y-1.60))
        b.metti(falda, (-.6, .85, -.5), (.6, 1.65, .5), .008)
    # fascia davanti, cintura, fibbia col sole
    b.metti(lambda x, y, z: M(M(ab(z-.315-.075*(1.5-y)-.012*sen(x*38+y))-.018, ab(x)-.095-.02*(1.5-y)), M(.42+.05*ab(x)*10*.3-y, y-1.55)), (-.2, .35, .2), (.2, 1.6, .5), .01)
    b.metti(lambda x, y, z: lama([(1.50, .345, .268, 0, .01), (1.545, .358, .280, 0, .01), (1.60, .358, .280, 0, .01), (1.645, .335, .260, 0, .01)])(x, y, z)-.006*liscio(.3, .7, seno(np.arctan2(x, z)*34)), (-.42, 1.46, -.33), (.42, 1.68, .36), .006)
    b.metti(lambda x, y, z: posa(rullo(.105, .035, .012), (0, 1.575, .295), gira(90))(x, y, z)-.014*raggi_sole(x, y-1.575, .10, 8)*(z > .28), (-.14, 1.44, .2), (.14, 1.7, .4))
    b.metti(lambda x, y, z: posa(rullo(.150, .04, .015), (0, 2.02, .275), gira(96))(x, y, z)-.018*raggi_sole(x, y-2.02, .145, 10)*(z > .25), (-.2, 1.85, .15), (.2, 2.2, .4), .008)   # il sole sul petto
    # spallacci: tre scaglioni
    for s in (-1, 1):
        def spallaccio(x, y, z, s=s): v = np.clip((2.27-y)/.50, 0, 1); cx = s*(.41+.075*v); an = np.arctan2(z-.02, (x-cx)*s); rr = sq((x-cx)**2+((z-.02)*.86)**2); f = (2.27-y)/.118; R = .170+.030*v+.017*(f-np.floor(f)); u = an*.19; return M(M(ab(rr-R)-.017-lamelle(u, 2.27-y+.005, .118, .072, .010), ab(an)-1.75), M(1.775+.025*cos(an*2)-y, y-2.27))
        b.metti(spallaccio, (min(0, s*.78), 1.7, -.28), (max(0, s*.78), 2.32, .34), .006); b.metti(posa(uovo(.205, .085, .215), (s*.40, 2.265, .015), gira(0, 0, -s*14)), (min(0, s*.75), 2.1, -.3), (max(0, s*.75), 2.42, .32), .012)
        b.metti(lambda x, y, z, s=s: posa(rullo(.058, .03, .012), (s*.425, 2.315, .12), gira(35, 0, -s*12))(x, y, z), (min(0, s*.75), 2.2, -.1), (max(0, s*.75), 2.42, .32), .006)
        # braccia: gomito fuori, avambraccio in avanti
        go = (s*.60, 1.62, .13); po = (s*.115, 1.525, .455); b.metti(cono((s*.46, 2.12, .02), go, .125, .108), (min(0, s*.8), 1.45, -.2), (max(0, s*.8), 2.3, .35), .03)
        def avam(x, y, z, go=go, po=po): d = A3(*po)-A3(*go); t = np.clip(((x-go[0])*d[0]+(y-go[1])*d[1]+(z-go[2])*d[2])/(d@d), 0, 1); return cono(go, po, .112, .070)(x, y, z)-.007*liscio(.25, .6, seno(t*44))*(t > .12)*(t < .86)-.020*liscio(.05, .02, ab(t-.90))-.016*liscio(.05, .02, ab(t-.10))
        b.metti(avam, (min(0, s*.8), 1.35, .0), (max(0, s*.8), 1.8, .6), .015)
        b.metti(filo([(s*.55, 1.60, .10), (s*.605, 1.47, .08), (s*.60, 1.37, .07)], [.115, .108, .085]), (min(0, s*.8), 1.05, -.1), (max(0, s*.8), 1.7, .3), .05)           # la manica che cade
    # spada
    b.metti(lambda x, y, z: (lambda w: M(M(ab(z-.50)+.42*M(ab(x)-w*.45, 0)-.040, ab(x)-w), M(-y-.03, y-1.24))+.010*liscio(.030, .012, ab(x))*(y > .3)*(y < 1.15))(.095+.012*liscio(.9, 1.2, y)-.0*y), (-.16, -.04, .4), (.16, 1.3, .6))
    b.metti(lambda x, y, z: M(M(ab(y-1.255-.035*(x/.26)**2)-.030, ab(x)-.265), ab(z-.50)-.045)-.006, (-.32, 1.18, .4), (.32, 1.36, .6), .01); b.metti(lambda x, y, z: posa(rullo(.062, .032, .01), (0, 1.262, .5), gira(90))(x, y, z)-.012*raggi_sole(x, y-1.262, .06, 6), (-.1, 1.15, .4), (.1, 1.36, .6))
    b.metti(lambda x, y, z: sq(x*x+(z-.5)**2)-.034-.005*seno(y*150), (-.08, 1.26, .4), (.08, 1.50, .6)); b.metti(posa(uovo(.070, .060, .070), (0, 1.535, .50)), (-.1, 1.4, .4), (.1, 1.64, .62), .01)
    # mani: la destra sopra la sinistra, dita chiuse sul pomo
    for s, y, g in ((-1, 1.560, 14), (1, 1.500, -10)):
        b.metti(posa(cassa(.082, .036, .060, .03), (s*.045, y+.010, .478), gira(8, s*22, s*g*.6)), (-.2, 1.4, .34), (.2, 1.68, .64), .015)
        for k in range(4): x0 = s*(.028-.034*k+.02); b.metti(filo([(x0+s*.03, y+.030, .505), (x0, y+.026, .562), (x0-s*.004, y-.012, .582), (x0-s*.002, y-.040, .560)], [.0205, .0205, .019, .017]), (-.2, 1.4, .4), (.2, 1.68, .64), .005)
        b.metti(filo([(s*.095, y+.02, .47), (s*.085, y-.015, .535), (s*.045, y-.02, .565)], [.022, .021, .018]), (-.2, 1.4, .4), (.2, 1.68, .64), .008)
    b.metti(posa(ciambella(.195, .062), (0, 2.335, .0), gira(8)), (-.3, 2.2, -.3), (.3, 2.5, .3), .02); capo(b, (0, 2.365, .0), 1.22)
    if rotto:                                                                                         # spezzato in diagonale sotto il petto: restano le gambe, una mano e la spada
        n = b.rumore(.22, 77); n2 = b.rumore(.06, 78); x, y, z = b.punti(b.zona()); b.D = M(b.D, (y-(2.06+.42*x-.30*z)+(n-.5)*.34+(n2-.5)*.09)*.8).astype('f4')
    return vissuta(b, 31+7*rotto, 1., 3)
def testa_caduta(h=.0075):
    """La testa della statua rotta: si taglia dal guerriero intero."""
    b = guerriero(h); x, y, z = b.punti(b.zona()); n = b.rumore(.12, 91); taglio = 2.50+(n-.5)*.16+.25*z; b.D = M(M(b.D, taglio-y), (x*.8+(y-3.18)*.8+(n-.5)*.2)).astype('f4'); lo = int(2.3/h); c = Blocco((-.42, 2.3, -.4), (.42, 3.42, .4), h); s = [int(round((c.lo[i]-b.lo[i])/h)) for i in range(3)]; c.D = b.D[s[0]:s[0]+c.n[0], s[1]:s[1]+c.n[1], s[2]:s[2]+c.n[2]].copy(); c.n = np.array(c.D.shape); return c

DIST = PI/2
SDRAIO = gira(-90)                                                                                    # in piedi -> disteso, faccia in alto, testa verso -z
def cassa_sarcofago(h=.0095):
    """La cassa: zoccolo, colonnine agli angoli, archetti con il sole e i veglianti incappucciati, e dentro è vuota."""
    b = Blocco((-.86, -.06, -1.44), (.86, .90, 1.44), h); b.metti(cassa(.76, .10, 1.36, .02)); b.metti(posa(cassa(.70, .035, 1.30, .02), (0, .135, 0))); b.metti(posa(cassa(.60, .34, 1.20, .015), (0, .46, 0))); b.metti(posa(cassa(.665, .045, 1.265, .015), (0, .775, 0))); b.metti(posa(cassa(.63, .022, 1.23, .01), (0, .715, 0)))
    def lato(u, y, d, n, L, seme):                                                                    # d = quanto si è fuori dalla faccia; archetti lungo u
        P = 2*L/n; q = u/P+n/2; i = np.floor(q); e = (q-i-.5)*P; hh = y-.17; w = P*.36; arco = np.where(hh > .33, sq(e*e+(hh-.33)**2)-w, ab(e)-w); f = M(arco, -hh); buca = -.045*liscio(.004, -.010, f)+.012*liscio(.022, .012, ab(f-.018))
        so = raggi_sole(e, hh-.27, .125, 8)*.030; ve = np.clip(1-sq((e/(.085+.05*np.clip(.35-hh, 0, .4)))**2+((hh-.20)/.23)**2), 0, 1)**.5*.05+np.clip(1-sq((e/.045)**2+((hh-.43)/.055)**2), 0, 1)**.5*.035-.010*liscio(.018, .0, ab(e))*(hh < .3); return buca+np.where(i % 2 == seme, so, ve)
    b.gonfia(lambda x, y, z: lato(z, y, x, 5, 1.12, 0)*liscio(.50, .56, ab(x))*(y > .165)*(y < .70)*(ab(z) < 1.13), (-.75, .15, -1.2), (.75, .72, 1.2)); b.gonfia(lambda x, y, z: lato(x, y, z, 1, .54, 0)*liscio(1.10, 1.16, ab(z))*(y > .165)*(y < .70)*(ab(x) < .5), (-.6, .15, -1.3), (.6, .72, 1.3))
    for sx in (-1, 1):
        for sz in (-1, 1): b.metti(lambda x, y, z: sq((x-sx*.60)**2+(z-sz*1.20)**2)-.058-.008*seno(np.arctan2(x-sx*.6, z-sz*1.2)*8)-.022*liscio(.06, .02, ab(y-.18))-.022*liscio(.06, .02, ab(y-.70)), (sx*.6-.12, .14, sz*1.2-.12), (sx*.6+.12, .75, sz*1.2+.12), .004)
    b.scava(posa(cassa(.48, .60, 1.08, .03), (0, .92, 0)), k=.01); b.D[:, b.ax[1] < -.03] = .05; return vissuta(b, 201, .9, 3)
def coperchio(h=.0088):
    """Il coperchio con il re disteso: mani giunte sulla spada, veste a pieghe, cuscino, piedi sul bordo. Origine al centro, piano d'appoggio a y=0."""
    b = Blocco((-.80, -.04, -1.42), (.80, .62, 1.42), h); b.metti(posa(cassa(.71, .055, 1.31, .02), (0, .055, 0))); b.metti(posa(cassa(.64, .04, 1.24, .02), (0, .125, 0)), k=.01); b.gonfia(lambda x, y, z: .010*liscio(.3, .7, seno((ab(x)*(ab(z) > ab(x)+.6)+ab(z)*(ab(z) <= ab(x)+.6))*34))*(y < .10)*(y > .02))
    b.metti(posa(cassa(.27, .07, .19, .06), (0, .19, -.98)), k=.01)                                      # cuscino
    corpo = lama([(-.72, .27, .13, 0, .0), (-.60, .33, .155, 0, .0), (-.35, .29, .165, 0, .01), (0, .245, .150, 0, .0), (.35, .27, .155, 0, .0), (.80, .30, .165, 0, .0), (1.06, .315, .17, 0, .0)])
    def veste(x, y, z): return corpo(x, z, y-.17)-(.020*sen(x*44+1.3*sen(z*3.1))+.009*sen(x*90+z*5))*liscio(-.05, .5, z)
    b.metti(veste, (-.45, .1, -.8), (.45, .5, 1.1), .02); b.gonfia(lambda x, y, z: lamelle(x, -z, .095, .070, .012)*liscio(-.02, -.10, z)*liscio(-.74, -.66, z)*(y > .24)*liscio(.30, .24, ab(x)), (-.4, .2, -.8), (.4, .5, .05))
    for s in (-1, 1):
        b.metti(posa(uovo(.135, .10, .15), (s*.31, .21, -.57)), k=.03); b.metti(filo([(s*.36, .20, -.52), (s*.40, .21, -.14), (s*.24, .29, .02), (s*.05, .335, -.02)], [.088, .078, .066, .050]), k=.02); b.metti(posa(uovo(.080, .085, .13), (s*.13, .25, 1.10), gira(-30, s*14)), k=.02)
        for k in range(4): b.metti(filo([(s*(.075-.0*k), .345, -.055+.030*k), (s*.01, .382, -.05+.030*k), (-s*.045, .355, -.045+.030*k)], [.016, .017, .013]) if s > 0 else filo([(s*.075, .345, .06+.028*k), (s*.01, .380, .06+.028*k), (-s*.045, .355, .062+.028*k)], [.016, .017, .013]), (-.15, .25, -.15), (.15, .45, .25), .004)
    b.metti(lambda x, y, z: M(M(ab(y-.352)+.35*ab(x)-.026, ab(x)-.052), M(.10-z, z-.98)), (-.1, .28, .05), (.1, .42, 1.0), .004); b.metti(posa(cassa(.17, .026, .032, .012), (0, .350, .15)), k=.006); b.metti(filo([(0, .35, -.16), (0, .35, .15)], [.024, .024])); b.metti(posa(uovo(.045, .04, .04), (0, .352, -.19)))
    capo(b, (0, .215, -.74), 1.10, SDRAIO@gira(8), elmo=False, corona=True); b.D[:, b.ax[1] < .0] = .05; return vissuta(b, 231, .8, 2)

def teschio(h=.0036, mascella=True):
    """Teschio: volta, tempie, orbite, naso a cuore, zigomi, denti. Origine in basso al centro, alto circa 23 cm."""
    b = Blocco((-.115, -.012, -.15), (.115, .25, .13), h); b.metti(posa(uovo(.083, .083, .104), (0, .150, -.026))); b.metti(posa(uovo(.066, .056, .055), (0, .155, .045)), k=.03); b.metti(posa(cassa(.044, .040, .030, .02), (0, .070, .052)), k=.035); b.metti(posa(uovo(.050, .035, .05), (0, .075, -.03)), k=.02)
    for s in (-1, 1):
        b.metti(filo([(s*.022, .148, .094), (s*.052, .150, .080), (s*.070, .132, .060)], [.012, .013, .010]), k=.014); b.metti(filo([(s*.036, .090, .078), (s*.060, .097, .054), (s*.072, .104, .010)], [.010, .009, .005]), k=.010); b.scava(posa(uovo(.030, .100, .050), (s*.098, .150, .030)), k=.02)
        b.scava(posa(uovo(.0245, .0225, .046), (s*.0325, .120, .085), gira(0, s*10)), k=.008)
    b.scava(filo([(0, .100, .10), (-.007, .080, .10), (.007, .080, .10), (0, .100, .10)], [.006, .008, .008, .006]), k=.004); b.scava(posa(cassa(.05, .06, .05, .02), (0, .02, -.02)), k=.01)
    de = lambda x, y0, a: a*(liscio(.0, .30, ab(np.mod(x/.0125, 1)-.5)*1.0)); b.metti(lambda x, y, z: sq(x*x+((z-.030)*.92)**2)*.9-.043+.0+M(ab(y-.045)-.012, 0)+(1-de(x, 0, 1))*.003+(z < .03)*.03, (-.07, .02, .02), (.07, .07, .11), .004)
    if mascella: b.metti(filo([(-.064, .070, -.004), (-.058, .020, .012), (-.030, .006, .066), (0, .004, .078), (.030, .006, .066), (.058, .020, .012), (.064, .070, -.004)], [.009, .013, .013, .014, .013, .013, .009]), k=.006); b.metti(lambda x, y, z: sq(x*x+((z-.026)*.92)**2)*.9-.042+M(ab(y-.023)-.009, 0)+(1-de(x, 0, 1))*.003+(z < .03)*.03, (-.07, .0, .02), (.07, .04, .11), .004)
    n = b.rumore(.03, 5); b.D += (.004*(n-.5)).astype('f4'); return b
_T = {}
def _tes(m=True):
    if m not in _T: _T[m] = copia(teschio(.005, m))
    return _T[m]
def femore(b, a, z, r=.019):
    a, z = np.array(a, float), np.array(z, float); d = unit3(z-a); b.metti(filo([a, a+d*.05, a+(z-a)*.5, z-d*.05, z], [r*1.35, r*.85, r*.75, r*.85, r*1.35]), np.minimum(a, z)-.06, np.maximum(a, z)+.06, .004); k = np.cross(d, [.3, 1, .2]); k = unit3(k)*r*.9
    for e in (a, z): [b.metti(posa(uovo(r*1.25, r*1.25, r*1.25), e+k*s), e-.07, e+.07, .004) for s in (-1, 1)]
unit3 = lambda v: v/np.linalg.norm(v)
def mucchio(tipo, h=.0085, sagoma=False):
    """Ossa accatastate da loculo (1,75 x 0,9, profondo mezzo metro): il davanti è a z=0, dietro è muro. Una scultura sola, non cento pezzi."""
    r = np.random.default_rng(dict(teschi=3, ossa=4, resti=6)[tipo]); b = Blocco((-.02, -.03, -.56), (1.77, .93, .06), h); W = 1.75
    b.metti(lambda x, y, z: y+.0*x+z*0-.012-.03*seno(x*9)*seno(z*11)-dict(teschi=.56, ossa=.42, resti=.03)[tipo]*liscio(-.20, -.36, z)); L = (-.13, -.012, -.15), (.13, .25, .13)
    def tes(x, y, z, s=1.05, m=True, R=None): R = gira(r.uniform(-10, 10), r.uniform(-24, 24), r.uniform(-12, 12)) if R is None else R; b.metti(posa(_tes(m), (x, y, z), R, s), *scatola(*L, (x, y, z), R, s), .004)
    if tipo == 'teschi':
        for j in range(3):
            for i in range(8-(j % 2)):
                if j == 2 and r.random() < .35: continue
                tes(.115+(i+.5*(j % 2))*.215+r.uniform(-.015, .015), .015+j*.190, -.16-j*.045+r.uniform(-.02, .02), r.uniform(1.0, 1.12), r.random() < .4)
        for i in range(5): x = .2+i*.33; femore(b, (x-.2, .62+r.uniform(0, .05), -.40), (x+.2, .60+r.uniform(0, .06), -.34+r.uniform(-.1, .1)))
    elif tipo == 'ossa':
        for j in range(5):
            for i in range(17): x = .07+i*.10+.05*(j % 2)+r.uniform(-.012, .012); y = .045+j*.080; r.random() < .94 and (femore if not sagoma else lambda *a: 0)(b, (x, y, -.07+r.uniform(-.05, .05)), (x+r.uniform(-.04, .04), y+.02, -.50), r.uniform(.022, .029))
        if sagoma: b.metti(posa(cassa(.868, .222, .250, .03), (.875, .215, -.295)), k=.012)
        for i in range(6): x = .18+i*.27+r.uniform(-.05, .05); r.random() < .85 and tes(x, .455, -.17+r.uniform(-.05, .02), r.uniform(1.02, 1.14), False)
    else:
        femore(b, (.2, .05, -.12), (.62, .06, -.22)); femore(b, (.35, .05, -.35), (.7, .05, -.07)); femore(b, (1.2, .05, -.10), (1.6, .05, -.16)); tes(.95, .02, -.22, 1.15, True, gira(-6, 12, 0)); tes(1.32, .02, -.30, 1.05, False, gira(-20, -40, 14)); tes(.42, .04, -.36, 1.05, False, gira(10, 60, 0))
        for i in range(7): x, z = .3+.16*i, -.40; a = r.uniform(-.5, .5); b.metti(lambda X, Y, Z: M(ab(sq((X-x)**2+(Y-.02)**2)-.13)-.011, ab(Z-z-a*(X-x)*.3)-.012), (x-.2, 0, z-.2), (x+.2, .2, z+.2), .003)
    x, y, z = b.punti(b.zona()); b.D = M(b.D, M(M(-x, x-W), M(-.54-z, -y-.005))).astype('f4'); return b

def urna(rotta=False, h=.0062):
    """Urna di terracotta funeraria, alta 75 cm: piede, pancia con fascia a denti e soli, due anse, coperchio."""
    b = Blocco((-.36, -.02, -.36), (.36, .84, .36), h); pr = np.array([(0, .135), (.03, .14), (.06, .10), (.12, .13), (.25, .235), (.38, .275), (.48, .255), (.56, .185), (.61, .135), (.66, .130), (.70, .165), (.72, .168)])
    f = lambda y: np.interp(y, *np.array([(q, np.interp(q, pr[:, 0], pr[:, 1])) for q in np.linspace(0, .72, 60)]).T)
    def pancia(x, y, z): q = sq(x*x+z*z); a = np.arctan2(x, z); return (q-f(y)-.006*liscio(.35, .65, seno(a*22))*(ab(y-.475) < .028)-.007*liscio(.012, .006, ab(ab(y-.475)-.038))-.012*raggi_sole(np.mod(a/(PI/2)+.5, 1)*.40-.20, y-.345, .085, 8))*.85
    b.metti(lambda x, y, z: M(pancia(x, y, z), M(-y, y-.72)))
    for s in (-1, 1): b.metti(filo([(s*.13, .635, 0), (s*.22, .665, 0), (s*.275, .60, 0), (s*.255, .50, 0)], [.018, .020, .020, .018]), k=.012)
    if rotta:
        n = b.rumore(.10, 41); b.scava(lambda x, y, z: M(M(sq(x*x+z*z)-f(y)+.022, y-.74), .05-y)); x, y, z = b.punti(b.zona()); b.D = M(b.D, (y-.40-.55*x-.35*z+(n-.5)*.22)*.7).astype('f4'); g = copia(urna(False, .008))
        guscio = lambda X, Y, Z: M(M(g(X, Y, Z), -(sq(X*X+Z*Z)-f(np.clip(Y, 0, .72))+.022)), 0*X-1)
        r = np.random.default_rng(8)
        for k, (px, pz, gx, gy, gz) in enumerate(((.24, .20, 95, 20, 0), (-.18, .26, 84, 150, 8), (.05, .30, 100, 250, -6))):
            A = r.uniform(0, 6.28); cx, cz = np.sin(A)*.25, np.cos(A)*.25; R = gira(0, gy)@gira(gx)@gira(0, -np.degrees(A)); w = R@np.array([cx, .38, cz]); sh = lambda X, Y, Z: M(guscio(X, Y, Z), sq((X-cx)**2+(Y-.38)**2+(Z-cz)**2)-.13+.03*sen(np.arctan2(Y-.38, X*cz-Z*cx)*5)); p = np.array([px, .035, pz])-w; b.metti(posa(sh, p, R), (px-.17, -.02, pz-.17), (min(px+.17, .36), .12, min(pz+.17, .36)))
    else: b.metti(lambda x, y, z: (sq(x*x+z*z)-np.interp(y, [.71, .735, .76, .79, .805, .83], [.175, .170, .10, .035, .045, .0]))*.8+.0+M(.71-y, 0)*2, (-.2, .70, -.2), (.2, .84, .2))
    b.D[:, b.ax[1] < 0] = .05; return vissuta(b, 61, .35, 1)
CANDELE = ((0, 0, .30, .042), (.10, .035, .20, .036), (-.085, .05, .235, .038), (.03, -.095, .15, .034), (-.07, -.07, .10, .040), (.055, .115, .085, .036), (-.15, -.01, .06, .034), (.155, -.05, .11, .030))
def candele(h=.0042):
    """Candele a grappolo, sciolte una sull'altra."""
    b = Blocco((-.25, -.02, -.22), (.25, .34, .24), h); r = np.random.default_rng(12); b.metti(lambda x, y, z: (y-.012-.030*np.exp(-((x/.13)**2+(z/.11)**2)))*.8 + M(sq((x/.21)**2+(z/.18)**2)+.10*sen(np.arctan2(x, z)*5+1)-1, 0)*.15)
    for x0, z0, a, q in CANDELE:
        b.metti(lambda x, y, z: M(sq((x-x0)**2+(z-z0)**2)-q-.004*sen(np.arctan2(x-x0, z-z0)*5+y*18)-.012*liscio(.05, 0, y), ab(y-a/2)-a/2)-.003, (x0-.07, 0, z0-.07), (x0+.07, a+.02, z0+.07), .010); b.scava(posa(uovo(q*.72, .016, q*.72), (x0, a+.004, z0)), (x0-.06, a-.03, z0-.06), (x0+.06, a+.02, z0+.06), .006); b.metti(filo([(x0, a-.02, z0), (x0+.003, a+.012, z0)], [.004, .003]))
        for k in range(4): A = r.uniform(0, 6.28); l = r.uniform(.3, .85)*a; X, Z = x0+np.sin(A)*q, z0+np.cos(A)*q; b.metti(filo([(X, a-.005, Z), (X, a-l, Z)], [.006, .010]), (X-.03, 0, Z-.03), (X+.03, a+.02, Z+.03), .008)
    b.D[:, b.ax[1] < 0] = .05; return b

def trono(h=.0165):
    """Il trono del Re Sepolto: un ventaglio di spade di pietra dietro il sole nero, due guardiani in piedi ai lati, seduta incassata, braccioli con i teschi. Sta sopra il rialzo; origine a terra sotto la seduta, fronte +z."""
    b = Blocco((-3.05, -.06, -1.42), (3.05, 7.05, 1.62), h)
    b.metti(posa(cassa(1.93, .16, 1.30, .03), (0, .12, .12))); b.metti(posa(cassa(1.78, .14, 1.12, .03), (0, .38, .06)))                                                   # due gradini
    b.gonfia(lambda x, y, z: .022*liscio(.35, .65, seno(np.where(ab(x) > 1.70, z, x)*17))*liscio(.10, .06, ab(y-.38)), (-1.9, .25, -1.2), (1.9, .5, 1.3))
    # le spade a ventaglio, dalle piu lunghe in mezzo
    for k in range(-5, 6):
        a = np.radians(k*17.5); L = 3.15-.16*abs(k)+(.12 if k % 2 == 0 else -.12); R = gira(0, 0, -np.degrees(a)); c = (0, 3.72, -.72-.05*(k % 2)); w = .185
        def spada(x, y, z, L=L): t = y/L; pu = np.clip((L-y)/.55, 0, 1); W = w*(1-.20*t)*pu**.8; return M(M(ab(z)+.40*M(ab(x)-W*.30, 0)-.082, (ab(x)-W)*.9), M(.6-y, y-L))+.022*liscio(.045, .02, ab(x))*(t < .82)
        b.metti(posa(spada, c, R), *scatola((-.25, .5, -.12), (.25, L+.03, .12), c, R), .012)
    # schienale: lastra ad arco acuto con cornice, nicchia e sole nero
    def ogiva(x, y, w, y0): Y = M(y-y0, 0); return M(sq((ab(x)+w*.55)**2+Y*Y)-w*1.55, 0*x-9)*np.where(y > y0, 1, 0)+np.where(y > y0, 0, 1)*(ab(x)-w)
    b.metti(lambda x, y, z: M(M(ogiva(x, y, 1.18, 3.4), .3-y), ab(z+.66)-.24)-.02, (-1.4, .2, -1), (1.4, 5.6, -.2)); b.scava(lambda x, y, z: M(M(ogiva(x, y, .92, 3.1), 1.0-y), ab(z+.36)-.12), (-1.1, .9, -.6), (1.1, 5., -.2), .02)
    b.gonfia(lambda x, y, z: .030*liscio(.3, .7, seno(sq(x*x+(y-3.0)**2)*24))*liscio(.09, .05, ab(ogiva(x, y, 1.05, 3.27)))*(z > -.55), (-1.3, .9, -.6), (1.3, 5.6, -.2))
    b.metti(lambda x, y, z: posa(rullo(1.02, .12, .04), (0, 3.72, -.36), gira(90))(x, y, z)-.085*raggi_sole(x, y-3.72, 1.0, 12)*(z > -.35)-.03*liscio(.07, .03, ab(sq(x*x+(y-3.72)**2)-.96)), (-1.2, 2.6, -.6), (1.2, 4.9, -.05), .01); b.scava(posa(uovo(.24, .24, .14), (0, 3.72, -.16)), (-.4, 3.3, -.4), (.4, 4.1, .1), .02)
    b.gonfia(lambda x, y, z: .035*liscio(.35, .65, seno(x*22))*liscio(1.05, 1.2, y)*liscio(2.62, 2.45, y)*liscio(.8, .7, ab(x))*(z > -.6), (-.9, 1., -.62), (.9, 2.7, -.3))                    # pannello a canne
    # seduta, cuscino di pietra, braccioli
    b.metti(posa(cassa(.88, .34, .78, .03), (0, .80, .02))); b.metti(posa(cassa(.80, .07, .72, .06), (0, 1.17, .04)), k=.01); b.gonfia(lambda x, y, z: .05*raggi_sole(x, (y-.80), .26, 8)*(z > .7), (-.4, .5, .7), (.4, 1.1, .9))
    tes = copia(teschio(.006, True))
    for s in (-1, 1):
        b.metti(posa(cassa(.235, .60, .86, .04), (s*1.10, .98, .08))); b.metti(posa(cassa(.285, .075, .95, .045), (s*1.10, 1.62, .10)), k=.02); b.metti(posa(rullo(.17, .27, .03), (s*1.10, 1.56, 1.00), gira(0, 0, 90)), (min(0, s*1.5), 1.2, .7), (max(0, s*1.5), 1.9, 1.25), .02)
        b.scava(lambda x, y, z: M(M(ab(y-.94)-.42, ab(z-.06)-.62), ab(ab(x-s*1.10)-.235)-.045), (min(0, s*1.45), .4, -.8), (max(0, s*1.45), 1.5, .85), .01); b.gonfia(lambda x, y, z: .055*raggi_sole(z-.06, y-.94, .36, 10)*(ab(x) > 1.2), (min(s*1.2, s*1.5), .5, -.6), (max(s*1.2, s*1.5), 1.4, .7))
        p = (s*1.10, 1.70, .72); b.metti(posa(tes, p, None, 2.25), *scatola((-.13, -.012, -.15), (.13, .25, .13), p, None, 2.25), .015)
        [b.metti(posa(cassa(.05, .30, .05, .02), (s*1.10+q, .98, .98)), k=.01) for q in (-.16, 0, .16)]
    # i due guardiani in piedi ai fianchi dello schienale, su mensole
    gu = copia(guerriero(.022))
    for s in (-1, 1): p = (s*1.78, .92, -.62); b.metti(posa(cassa(.34, .30, .36, .03), (s*1.78, .66, -.62)), k=.01); b.metti(posa(gu, p, gira(0, s*10), .80), *scatola((-.80, -.04, -.52), (.80, 3.50, .66), p, gira(0, s*10), .80), .015)
    b.D[:, b.ax[1] < -.01] = .05; return vissuta(b, 301, 1.5, 4)

SCOLPITE = {'guardiano_a': (guerriero, {}), 'guardiano_b': (guerriero, dict(rotto=True)), 'testa_caduta': (testa_caduta, {}), 'cassa': (cassa_sarcofago, {}), 'coperchio': (coperchio, {}), 'teschio': (teschio, {}), 'mucchio_teschi': (mucchio, dict(tipo='teschi')), 'mucchio_ossa': (mucchio, dict(tipo='ossa')), 'mucchio_resti': (mucchio, dict(tipo='resti')),
    'urna': (urna, {}), 'urna_rotta': (urna, dict(rotta=True)), 'candele': (candele, {}), 'trono': (trono, {})}

# ---------------------------------------------------------------- blender
def oggetto(nome, P, F):
    import bpy
    Pb = np.stack([P[:, 0], -P[:, 2], P[:, 1]], -1); me = bpy.data.meshes.new(nome); me.from_pydata([], [], []); k = F.shape[1]; me.vertices.add(len(Pb)); me.vertices.foreach_set('co', Pb.astype('f4').ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.astype('i4').ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(len(F), dtype='i4')*k); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.update(calc_edges=True); me.validate(); o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o); return o
def prova(o, file, giri=(20,), alto=3.4, w=560, h=600, luce=1., mira=.49, zoom=1.):
    """Foto veloce in blender, per giudicare la scultura prima di metterla in gioco."""
    import bpy, math
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 10; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = w, h; sc.view_settings.view_transform = 'Standard'
    if not sc.world: sc.world = bpy.data.worlds.new('w')
    sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.10, .14, .22, 1); ma = bpy.data.materials.new('pietra'); ma.use_nodes = True; bs = ma.node_tree.nodes['Principled BSDF']; bs.inputs['Base Color'].default_value = (.42, .41, .40, 1); bs.inputs['Roughness'].default_value = .85; o.data.materials.clear(); o.data.materials.append(ma)
    for p, e, c in (((2.2, -3.4, 1.6), 260, (1, .62, .32)), ((-3, -1.5, 4.5), 160, (.55, .72, 1))): l = bpy.data.lights.new('l', 'AREA'); l.energy = e*luce*(alto/3.4)**2; l.size = .8; l.color = c; q = bpy.data.objects.new('l', l); q.location = [v*alto/3.4 for v in p]; sc.collection.objects.link(q); q.rotation_euler = (__import__('mathutils').Vector((0, 0, alto*.45))-q.location).to_track_quat('-Z', 'Y').to_euler()
    ca = bpy.data.cameras.new('c'); ca.lens = 50; co = bpy.data.objects.new('c', ca); sc.collection.objects.link(co); sc.camera = co
    V = np.array([v[:] for v in o.bound_box]); cen = (V.min(0)+V.max(0))/2; cen[2] = V[:, 2].min()+np.ptp(V[:, 2])*mira; su = math.radians(float(os.environ.get('SU', 8)))
    for i, g in enumerate(giri): a = math.radians(g); d = alto*1.75/zoom; co.location = cen+d*np.array([math.sin(a)*math.cos(su), -math.cos(a)*math.cos(su), math.sin(su)]); co.rotation_euler = (__import__('mathutils').Vector(cen)-co.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{file}_{i}.png'; bpy.ops.render.render(write_still=True)
# triangoli da tenere, e quanto spazio (rispetto al vero) prende nell'immagine comune
LEGGERE = {'guardiano_a': (6200, 1.15), 'guardiano_b': (4600, 1.0), 'testa_caduta': (1100, 1.0), 'cassa': (1700, .85), 'coperchio': (3000, 1.05), 'teschio': (240, 1.5), 'mucchio_teschi': (1050, .85), 'mucchio_ossa': (640, .85), 'mucchio_resti': (620, .75), 'urna': (420, .9), 'urna_rotta': (620, .85), 'candele': (340, 1.3), 'trono': (11500, .82)}
def leggera(P, F, tri):
    """Da centinaia di migliaia di facce a poche migliaia, tenendo le forme. Prima via le schegge staccate."""
    import fast_simplification as fs; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    F = np.vstack([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]).astype('i4')
    def pulita(P, F, minimo):
        P, inv = np.unique(np.round(P, 6), axis=0, return_inverse=True); F = inv.ravel()[F]; F = F[(F[:, 0] != F[:, 1])*(F[:, 1] != F[:, 2])*(F[:, 0] != F[:, 2])]; F = F[np.unique(np.sort(F, 1), axis=0, return_index=True)[1]]; n = len(P); _, l = connected_components(coo_matrix((np.ones(len(F)*2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), (n, n)), False); q = np.bincount(l[F[:, 0]], minlength=l.max()+1); F = F[q[l[F[:, 0]]] >= minimo]; u, i = np.unique(F, return_inverse=True); return P[u].astype('f4'), i.reshape(-1, 3).astype('i4')
    P, F = pulita(P, F, 400); P, F = fs.simplify(P, F, target_count=int(tri), agg=4.)[:2]; P, F = pulita(P, F, 8)
    for _ in range(6):                                                                                # quando si pianta si ripulisce e si riparte, un poco più decisi
        if len(F) > tri*1.12: P, F = pulita(*fs.simplify(P, F, target_count=int(tri), agg=8.)[:2], 8)
    return P, F
def cuoci(cart, uscita, lato=2048):
    """Alleggerisce, stende le facce in un'immagine sola, ci cuoce il rilievo e le ombre della scultura intera. Escono sculture.glb e sculture.png (rg rilievo, b ombra). Le versioni da lontano le fa il gioco caricando."""
    import bpy, xatlas; from kit import pulisci, esporta; from PIL import Image
    pulisci(); sc = bpy.context.scene; vl = bpy.context.view_layer; at = xatlas.Atlas(); pezzi = {}
    for n, (tri, den) in LEGGERE.items():
        z = np.load(f'{cart}/{n}.npz'); P, F = z['P'], z['F']; ce = P[F].mean(1); no = np.cross(P[F[:, 1]]-P[F[:, 0]], P[F[:, 2]]-P[F[:, 0]]); no /= np.linalg.norm(no, axis=1, keepdims=True)+1e-9; via = (no[:, 1] < -.9)*(ce[:, 1] < P[:, 1].min()+.04)         # quello che poggia a terra o sta contro il muro non si vede mai
        if n.startswith('mucchio'): via |= (ce[:, 2] < -.51) | (no[:, 0] < -.9)*(ce[:, 0] < .02) | (no[:, 0] > .9)*(ce[:, 0] > 1.73)
        if n == 'mucchio_ossa': g = mucchio('ossa', sagoma=True); P, F = pelle(g); P = P.astype('f4'); via = P[F].mean(1)[:, 2] < -.51                                   # tante teste d'osso su poche facce: sotto una forma morbida, il resto lo fa il rilievo
        p, f = leggera(P, F[~via], tri); a, b, c = p[f[:, 0]], p[f[:, 1]], p[f[:, 2]]; w = np.cross(b-a, c-a); N = np.zeros_like(p); [np.add.at(N, f[:, k], w) for k in range(3)]; N /= np.linalg.norm(N, axis=1, keepdims=True)+1e-9; pezzi[n] = (p, f, N, den); at.add_mesh(p*den, f.astype('u4'), N); print(n, len(f), flush=True)
    co, pa = xatlas.ChartOptions(), xatlas.PackOptions(); co.max_iterations = 3; co.max_cost = 3.2; co.normal_deviation_weight = 1.6; co.normal_seam_weight = 0.; pa.resolution = lato; pa.padding = 3; pa.bilinear = True; pa.bruteForce = False; pa.create_image = False; lo, hi = 20., 400.
    for _ in range(9):                                                                                # la densita piu alta che entra in un'immagine sola
        pa.texels_per_unit = (lo+hi)/2; at.generate(co, pa) if _ == 0 else at.generate(co, pa); (lo, hi) = ((lo+hi)/2, hi) if at.atlas_count == 1 and max(at.width, at.height) <= lato else (lo, (lo+hi)/2)
    pa.texels_per_unit = lo; at.generate(co, pa); print('immagine', at.width, at.height, 'isole', at.chart_count, 'punti al metro', round(lo), 'usata', round(float(at.utilization), 2), flush=True)
    im = {k: bpy.data.images.new(k, lato, lato, float_buffer=True, is_data=True) for k in ('ril', 'omb')}; ma = bpy.data.materials.new('forno'); ma.use_nodes = True; nt = ma.node_tree; no = {k: nt.nodes.new('ShaderNodeTexImage') for k in im}; [setattr(no[k], 'image', im[k]) for k in im]
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 3; sc.world = bpy.data.worlds.new('m'); sc.world.light_settings.distance = .5; im['ril'].pixels.foreach_set(np.tile(np.array([.5, .5, 1, 1], 'f4'), lato*lato)); im['omb'].pixels.foreach_set(np.ones(lato*lato*4, 'f4')); fine = []
    for k, (n, (p, f, N, den)) in enumerate(pezzi.items()):
        vm, ix, uv = at[k]; uv = uv*(np.array([at.width, at.height])/lato if uv.max() <= 1.0001 else 1/lato); b = oggetto(n, p, f); me = b.data; assert len(me.polygons) == len(ix), n; ul = me.uv_layers.new(name='UVMap'); q = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', q); chi = np.empty(len(ix)*3, 'i4'); chi[:] = ix.ravel()
        assert (vm[chi] == q).all(), n; u = uv[chi].astype('f4'); ul.data.foreach_set('uv', u.ravel()); b.data.materials.append(ma); z = np.load(f'{cart}/{n}.npz'); a = oggetto(n+'_alto', z['P'], z['F']); d = np.ptp(z['P'], axis=0).max()
        for o in sc.objects: o.hide_render = o not in (a, b); o.select_set(o in (a, b))
        vl.objects.active = b
        for tipo, kk, camp in (('NORMAL', 'ril', 1), ('AO', 'omb', 24)): nt.nodes.active = no[kk]; sc.cycles.samples = camp; bpy.ops.object.bake(type=tipo, use_selected_to_active=True, cage_extrusion=.075 if n == 'mucchio_ossa' else max(.012, d*.010), max_ray_distance=.16 if n == 'mucchio_ossa' else max(.03, d*.028), use_clear=False, margin=5)
        bpy.data.objects.remove(a); u = u.copy(); u[:, 0] *= 32; u[:, 1] = 1-(1-u[:, 1])*32; ul.data.foreach_set('uv', u.ravel()); nv = len(me.vertices); c = me.color_attributes.new('_dati', 'FLOAT_COLOR', 'POINT'); buf = np.tile(np.array([1, TINTE.get(n, .5), 0, 14/255], 'f4'), (nv, 1)); c.data.foreach_set('color', buf.ravel()); fine.append(b); print('cotto', n, len(vm), 'punti', flush=True)
    A = {k: np.empty(lato*lato*4, 'f4') for k in im}; [im[k].pixels.foreach_get(A[k]) for k in im]; R, O = (A[k].reshape(lato, lato, 4)[::-1] for k in ('ril', 'omb')); Image.fromarray((np.clip(np.dstack([R[..., 0], R[..., 1], O[..., 0]]), 0, 1)*255+.5).astype('u1')).save(uscita+'.png'); esporta(fine, uscita+'.glb')
TINTE = {'trono': .42, 'teschio': .80, 'mucchio_teschi': .80, 'mucchio_ossa': .80, 'mucchio_resti': .80, 'urna': .20, 'urna_rotta': .20, 'candele': .95}   # il materiale: sotto .3 terracotta, .5 pietra, .8 osso, .95 cera
if __name__ == '__main__':
    import time; from kit import pulisci
    cart = sys.argv[1]; os.makedirs(cart, exist_ok=True); nomi = [a for a in sys.argv[2:] if not a.startswith('-')] or list(SCOLPITE)
    if '--cuoci' in sys.argv: cuoci(cart, nomi[0]); sys.exit()
    for n in nomi:
        t = time.time(); f, k = SCOLPITE[n]; b = f(**k); t1 = time.time(); P, F = pelle(b); print(n, b.n, 'punti', len(P), 'facce', len(F), round(t1-t, 1), round(time.time()-t1, 1), flush=True); np.savez(f'{cart}/{n}.npz', P=P.astype('f4'), F=F.astype('i4'))
        if '--foto' in sys.argv: pulisci(); prova(oggetto(n, P, F), f'{cart}/{n}', (22, -60), max(np.ptp(P[:, 1]), .55*np.ptp(P[:, 0]), .55*np.ptp(P[:, 2])), mira=float(os.environ.get('MIRA', .49)), zoom=float(os.environ.get('ZOOM', 1))); print('foto', round(time.time()-t1, 1), flush=True)
