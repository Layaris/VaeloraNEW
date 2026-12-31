"""Stare fermi in piedi (31/12, diciassettesimo giro). Si parte dalla posa di Daniele (riferimenti/daniele/dettagli/personaggio-di-spalle.png): dritto, gambe tese. Ogni gesto nasce dal bacino:
il peso va davvero sopra una gamba, che si tende; dall'altra parte l'anca scende e il ginocchio si ammorbidisce; le spalle compensano. In mezzo c'è quiete: un gesto solo per giro, con un motivo."""
import math
import numpy as np
import movimenti as mv
from scheletro import V, liscio, eul, rz
GIRO = 9.0            # secondi: due pesi, un gesto, due respiri
def finestra(u, a, b, c, d): return float(liscio(a, b, u) * (1 - liscio(c, d, u)))
def anche(p, tesa=.993, k='lr', sk=None):
    """quanto può stare alto il bacino perché la gamba più tirata arrivi a `tesa` della sua lunghezza (1 = dritta come un palo), col piede piatto"""
    sk = sk or mv.SK; H = sk.H; b = np.array(p['bac'], float); Rb = eul(p['bacr']); z = []
    for l in k:
        n3, n4 = 'foot_' + l, 'ball_' + l; av = H(n4) - H(n3); g = float(p['p' + l + 'a'][1]); an = np.array(p['p' + l], float) * V(1, 1, 0) + rz(math.radians(g) - math.atan2(av[0], -av[1])) @ (H(n3) - H(n4) * V(1, 1, 0)); a = H('pelvis') + b * V(1, 1, 0) + Rb @ (H('thigh_' + l) - H('pelvis'))
        d = (tesa * sk.gamba) ** 2 - float(((an - a)[:2] ** 2).sum()); z.append(an[2] + math.sqrt(max(d, .01)) - a[2])
    return min(z)
def peso(u, primo=1., altro=-1., via=(.13, .27), torna=(.66, .80)):
    """su quale gamba sta: 1 tutto sulla destra, -1 tutto sulla sinistra. Comincia e finisce su `primo`, in mezzo va su `altro`"""
    return primo + (altro - primo) * finestra(u, *via, *torna)
def sta(p, u, w, sposta=.070, anca=5.5, gira=5., petto=-4.5, avanti=(0., 0.), tesa=.993, respiro=1.5, fermo=(0, 0, 0), guarda=.4):
    """w: il peso (vedi sopra). sposta: metri del bacino verso la gamba che porta; anca, petto: gradi di lato di bacino e petto; avanti: gradi (bacino, petto); fermo: gradi con cui guarda il petto quando il peso è a metà; guarda: quanto lo segue la testa"""
    o = 2 * math.pi * u; s = math.sin(2 * o); e = math.sin(2 * o - .9); m = (np.array(p['pl'], float) + np.array(p['pr'], float)) / 2; d = math.sin(3 * o + .6) - math.sin(.6)
    p['bac'] = V(m[0] - sposta * w + .004 * d, m[1] + .012 + .003 * math.sin(o), 0.); p['bacr'] = V(avanti[0], anca * w, -gira * w); f = V(*fermo)
    p['pet'] = V(avanti[1] - respiro * s, petto * w + .3 * d, 1.6 * w + .5 * d) + f; p['tes'] = V(2.5 + .7 * e, .8 * w, 2.0 * w + 1.2 * d) + f * guarda
    p['bac'][2] = anche(p, tesa) + .002 * s; p['tesa'] = (tesa + .002, .9985); p['sr'] = p['sr'] * 0 + V(1.6 * e, 0); p['sl'] = p['sl'] * 0 + V(1.6 * e, 0); return s, e
def giro(p, u, k): return sta(p, u, peso(u, k['primo'], k['altro']), **{x: v for x, v in k.items() if x not in ('primo', 'altro')})
def inizio(F, PF, **k):
    """la posa da cui il giro comincia e dove finiscono le fermate: la stessa di sta() a tempo zero"""
    q = {c: np.atleast_1d(np.array(F.get(c, mv.CANALI[c]), float)) for c in mv.CANALI}
    for l in 'lr': q['p' + l] = V(PF[l][0], PF[l][1], 0); q['p' + l + 'a'] = (0., PF[l][2])
    sta(q, 0., k.get('primo', 1.), **{x: v for x, v in k.items() if x not in ('primo', 'altro')}); return {**F, **{c: tuple(q[c]) for c in ('bac', 'bacr', 'pet', 'tes')}}
