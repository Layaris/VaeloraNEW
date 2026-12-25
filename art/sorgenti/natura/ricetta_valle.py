"""Cedri di Cedrombra. Uso: python ricetta_valle.py <uscita.glb> [nomi...]
Stessa macchina degli alberi del Borgo: qui le nuvole sono palchi piatti che si stringono verso la cima e i rametti pendono."""
import sys, os; sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ricetta_natura import *

def palchi(seme, alto, basso, largo, quanti, schiaccia=.30, giu=.35):
    """Palchi di rami: larghi e radi in basso, stretti in cima; ogni palco è fatto di ventagli separati, così tra l'uno e l'altro passa il cielo."""
    r = np.random.default_rng(seme); N = []
    for i in range(quanti):
        k = i/(quanti-1); y = basso+(alto-basso)*k**.92; w = largo*(1-k)**.72*r.uniform(.82, 1.12)+.35; n = max(1, round(5*(1-k)+1)); a0 = r.uniform(0, 6.28)
        for j in range(n):
            a = a0+j/n*6.283+r.uniform(-.35, .35); d = w*r.uniform(.45, .72) if n > 1 else 0; q = w*r.uniform(.34, .50)
            N.append((np.cos(a)*d, y-giu*d/largo*1.6+r.uniform(-.2, .2), np.sin(a)*d, q, max(.22, q*schiaccia), q))
    return N

def fusto(h, seme, storto=.15, passi=6):
    r = np.random.default_rng(seme+3); T = [(0, -.3, 0)]
    for i in range(1, passi+1): k = i/passi; T.append((r.normal(0, storto)*k, h*k, r.normal(0, storto)*k))
    return T

def scuri(fatti):
    """Legno di cedro: più buio di quello degli alberi del Borgo, così i rami tra gli aghi non sembrano stecche chiare."""
    for ob in fatti:
        if '_legno' not in ob.name: continue
        a = ob.data.color_attributes['_dati']; c = np.empty(len(a.data)*4, 'f4'); a.data.foreach_get('color', c); c[1::4] *= .56; a.data.foreach_set('color', c)
    return fatti

CEDRO = dict(fine=.012, l1=.17, interno=.34, scarto=.16, ucci=.60, sopra=.20, cade=-.16)
def cedro_a(): return albero('cedro_a', palchi(5, 15.4, 6.0, 3.9, 8), fusto(14.6, 5), 45, .40, 1.05, 1650, 1700, .42, lontani=(95, 32), tagli=(1.3, 2.4, 4.6, 8.), **CEDRO)
def cedro_b(): return albero('cedro_b', palchi(9, 12.8, 5.2, 4.3, 6, giu=.5), fusto(11.9, 9, .4), 47, .44, 1.10, 1650, 1700, .42, lontani=(95, 32), tagli=(1.3, 2.4, 4.6, 8.), **CEDRO)
def cedro_nero(): return albero('cedro_nero', palchi(21, 29.5, 8.5, 10.5, 10, .16, .30), fusto(27.5, 21, .7, 12), 49, 1.9, 1.75, 4200, 5200, .70, lontani=(620, 200), taglio=.05, tagli=(3.6, 6., 9., 16.), **CEDRO)

if __name__ == '__main__':
    TUTTI = dict(cedro_a=cedro_a, cedro_b=cedro_b, cedro_nero=cedro_nero); pulisci(); f = []
    for n in sys.argv[2:] or TUTTI: f += scuri(TUTTI[n]())
    esporta(f, sys.argv[1])
