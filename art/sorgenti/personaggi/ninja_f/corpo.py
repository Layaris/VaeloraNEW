"""Corpo della Ninja: quello della Guerriera, più asciutto. Spalle e braccia leggere, torace stretto, gambe da chi corre sui tetti. Stesse ossa e stessa altezza."""
import comune
comune.eredita('corpo.py', globals(), ("'torso/torso-muscle-dorsi-incr': .35, 'torso/torso-vshape-incr': .10, 'stomach/stomach-tone-incr': .8,", "'stomach/stomach-tone-incr': .6,"),
    ("**due('arms/*-upperarm-muscle-incr', .45), **due('arms/*-upperarm-shoulder-muscle-incr', .25), **due('arms/*-lowerarm-muscle-incr', .30), **due('legs/*-upperleg-muscle-incr', .35), **due('legs/*-lowerleg-muscle-incr', .35),", "**due('arms/*-upperarm-muscle-incr', .15), **due('arms/*-lowerarm-muscle-incr', .20), **due('legs/*-upperleg-muscle-incr', .20), **due('legs/*-lowerleg-muscle-incr', .25),"), da='../guerriera')
_spalle = spalle
def spalle(P):
    """Come la Guerriera, con la gabbia più stretta, il fianco più asciutto e la vita segnata."""
    x, y, z = _spalle(P).T; m = liscio(.86, 1.02, z) * liscio(1.56, 1.46, z) * liscio(.28, .19, np.abs(x)); vi = np.exp(-((z - 1.115) / .085) ** 2) * liscio(.28, .19, np.abs(x)); return np.stack([x * (1 - .045 * m - .075 * vi), np.where(y < 0, y * (1 - .04 * m), y * (1 - .05 * m)), z], 1)
