"""Le tinte dei due regni per la serie "della Capitale" (docs/06): Solenne bianco, oro e cremisi; Umbrar ardesia, viola e argento.
Le stesse forme si rifanno cambiando le materie per la durata di un disegno. In più, la maschera di belva propria di ogni fascia."""
import contextlib, sys
import materie as m
LACCA = m.cuoio('#ffffff', '#f2ecdf', '#a08c74', .27, 1.)
SETA_BIANCA = m.stoffa('#ffffff', '#eee6d6', '#94846f', .55)
CUOIO_CREMISI = m.cuoio('#d06a50', '#6a1c18', '#240806', .4)
ARDESIA = m.metallo('#c4d0de', '#606d84', '#1c2230', .37, 1.2, 1., met=.8)
ARGENTO = m.metallo('#ffffff', '#a6acb8', '#3a3e4a', .27, .7, .8, met=.74)
ORLO_ARGENTO = m.metallo('#eef2fa', '#848b98', '#22252e', .34, 1.1, .5, met=.84)
CUOIO_VIOLA = m.cuoio('#9a80c8', '#43306a', '#160e28', .42)
SOLENNE = {'BRUNITO': LACCA, 'BLU': SETA_BIANCA, 'CUOIO_NERO': CUOIO_CREMISI}
UMBRAR = {'BRUNITO': ARDESIA, 'ORO': ARGENTO, 'ORO_TONDO': ARGENTO, 'ORLO_ORO': ORLO_ARGENTO, 'ROSSO': m.VIOLA, 'BLU': m.stoffa('#98a6ba', '#4c5870', '#181e2a', .62), 'CUOIO_ROSSO': CUOIO_VIOLA, 'gem': '#9a4cff', 'crine': ('#a890e0', '#4a3480', '#140c28')}
CAPITALE = ('corazza', 'tenuta', 'elmo', 'scudo', 'stivali')
@contextlib.contextmanager
def tinte(mappa):
    vecchi = {id(getattr(m, k)): v for k, v in mappa.items() if hasattr(m, k)}; fatti = []
    for n in ('materie', 'figure', 'armi', 'armature', 'accessori', 'oggetti'):
        M = sys.modules.get(n)
        for k, v in list(vars(M).items()) if M else ():
            if id(v) in vecchi: fatti.append((M, k, v)); setattr(M, k, vecchi[id(v)])
    s = m.FASCE[32]
    for k, v in list(vars(s).items()):
        if id(v) in vecchi or k in mappa: fatti.append((s, k, v)); setattr(s, k, vecchi.get(id(v), mappa.get(k)))
    if 'crine' in mappa: s.crine = mappa['crine']
    try: yield
    finally:
        for o, k, v in fatti: setattr(o, k, v)
        vars(s).pop('crine', None)
def vesti(forma, n): return UMBRAR if forma.endswith('_umbrar') else SOLENNE if n == 32 and forma in CAPITALE else {}
def belva(n): return {10: 'lupo', 20: 'ariete'}.get(n, 'belva')
