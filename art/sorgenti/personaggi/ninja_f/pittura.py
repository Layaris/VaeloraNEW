"""Pittura della Ninja: stoffe, cuoio e argento del Ninja; il volto è dipinto come quello della Guerriera, con sopracciglia dritte che salgono verso la tempia e occhi verde grigio."""
import comune
from volto_dipinto import VOLTO
def suoi():
    """Il foglio del volto femminile con i suoi colori."""
    for a, *m, b in VOLTO:
        if a == "r.pieno('#7A5236')": continue
        if a.startswith('asse = cu('): b = "asse = cu([(.0138, 1.7552), (.0245, 1.7590), (.0390, 1.7650), (.0520, 1.7702), (.0640, 1.7722)], 80); sp = np.interp(np.linspace(0, 1, 80), [0, .10, .34, .68, 1], [.0006, .0019, .0025, .0017, .0002])"
        yield (a, *m, b)
    yield "r.pieno('#24150D'), r.pieno('#7A5236')", "r.pieno('#16231F'), r.pieno('#84B0A0')"
    yield "r.pieno('#5E544D'), r.pieno('#77544A')", "r.pieno('#988D83'), r.pieno('#8A6A5E')"
    yield 'c = c * (1 - .72 * liscio(-.12, .20, Z))', 'c = c * (1 - .50 * liscio(-.02, .24, Z))'
COPPIE = list(suoi())
comune.eredita('pittura.py', globals(), ("comune.eredita('pittura.py', globals(),", "import rilievi", "comune.eredita('pittura.py', globals(), *COPPIE)\n"),
    # lo scialle suo è più stretto: lo sprone nero col filo rosso spunterebbe dalla spalla
    ("sp = np.where(fr, liscio(1.452, 1.462, z - .22 * ax), liscio(1.452, 1.462, z - .10 * ax))", "sp = np.zeros_like(x)"), ("e = np.where(fr, z - .22 * ax, z - .10 * ax) - 1.457; d = punti(orlo_filo(", "e = 1 + 0 * x; d = punti(orlo_filo("), da='../ninja')
def d_spillone(r):
    """Argento brunito liscio: niente grana, su un filo di tre millimetri farebbe le strisce."""
    d = arg_(r, .52 + .10 * r.n(.02, 2), .0001, .60, 'argento', contr=.2, arg=.6); d['r'] = np.maximum(d['r'], .42); return d
MAT.update(spillone=d_spillone)
