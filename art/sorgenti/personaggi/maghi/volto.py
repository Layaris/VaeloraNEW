"""Volti dei due maghi. L'Eclissario viene dalla testa del Ninja (o della Ninja): ovale lungo, sguardo freddo. La Sciamana viene dalla testa più dolce (Guerriera; per lui il Ninja ammorbidito): viso a cuore, naso corto, occhi grandi, labbra piene.
Ogni punto si può spostare: la pittura (palpebre, sopracciglia, labbra) segue da sola, perché 'allarga' disfa gli stessi spostamenti."""
import functools
import numpy as np
import comune
# punto di partenza (x, z): quanto si sposta (dx, dz), in metri
_OCCHI = lambda su, giu, fuori=0.: {(.0332, 1.7485): (0, su), (.0332, 1.7413): (0, -giu), (.0457, 1.7449): (fuori, su * .3)}
_TOCCHI = {'eclissario': {**_OCCHI(.0009, .0003), (0, 1.6946): (0, .0012), (.0138, 1.7017): (-.0010, .0014), (0, 1.703): (0, .0008), (.0406, 1.6297): (.0006, 0), (.0675, 1.667): (-.0012, 0), (0, 1.6550): (0, -.0005), (.0229, 1.6670): (-.0008, -.0008)},
           'sciamana': {**_OCCHI(.0014, .0006), (0, 1.6946): (0, .0030), (0, 1.703): (0, .0024), (.0138, 1.7017): (-.0014, .0030), (0, 1.6678): (0, .0014), (.0229, 1.6670): (-.0014, .0014), (0, 1.6735): (0, .0020), (.0120, 1.6728): (0, .0020), (0, 1.6550): (0, .0004), (0, 1.6176): (0, .0040), (.021, 1.6200): (.0030, .0040), (.0406, 1.6297): (.0038, .0026), (.056, 1.640): (.0040, .0010), (.0675, 1.667): (.0016, 0), (.0723, 1.695): (-.0022, 0)},
           'eclissario_f': {**_OCCHI(.0010, .0003), (0, 1.6946): (0, .0014), (0, 1.703): (0, .0010), (.0138, 1.7017): (-.0010, .0014), (0, 1.6735): (0, .0004), (0, 1.6550): (0, -.0005), (.0406, 1.6297): (-.0008, .0006), (.056, 1.640): (-.0010, .0004)},
           'sciamana_f': {**_OCCHI(.0016, .0007, .0006), (0, 1.6946): (0, .0034), (0, 1.703): (0, .0028), (.0138, 1.7017): (-.0014, .0032), (0, 1.6678): (0, .0020), (.0229, 1.6670): (-.0012, .0020), (0, 1.6735): (0, .0028), (.0120, 1.6728): (.0002, .0028), (0, 1.6550): (0, .0008), (0, 1.6176): (0, .0044), (.021, 1.6200): (-.0030, .0048), (.0406, 1.6297): (-.0044, .0040), (.056, 1.640): (-.0054, .0024), (.0675, 1.667): (-.0044, .0004), (.0723, 1.695): (-.0022, 0)}}[comune.CHI]
# 26/12/2026: viso più giovane e più bello per le donne. Fra occhi e mento c'era troppa strada: naso, bocca e mento salgono, il mento è piccolo, gli occhi si aprono di un terzo e gli zigomi restano la parte più larga
_BELLA = {(.0332, 1.7485): (.0004, .0030), (.0332, 1.7413): (.0004, -.0016), (.0457, 1.7449): (.0014, .0012), (.0214, 1.7446): (-.0002, -.0006), (0, 1.6946): (0, .0060), (.0138, 1.7017): (-.0020, .0062), (0, 1.703): (0, .0060), (.0100, 1.7200): (-.0004, .0030),
          (0, 1.6678): (0, .0088), (.0229, 1.6670): (-.0026, .0084), (0, 1.6735): (0, .0082), (.0120, 1.6728): (-.0006, .0082), (0, 1.6550): (0, .0104), (0, 1.6176): (0, .0140), (.021, 1.6200): (-.0040, .0140), (.0406, 1.6297): (-.0062, .0130), (.056, 1.640): (-.0072, .0105), (.0675, 1.667): (-.0048, .0060), (.0723, 1.695): (-.0014, .0020),
          (.055, 1.600): (0, .0070), (0, 1.585): (0, .0080), (.063, 1.565): (0, .0020)}
if comune.DONNA:
    for _s, (_x, _z) in _BELLA.items(): _k = 1. if comune.CLASSE == 'sciamana' else .85; _a = _TOCCHI.get(_s, (0, 0)); _q = .35 if _z > 0 and _s[1] < 1.71 else .6; _TOCCHI[_s] = (_a[0] * _q + _x * _k, _a[1] * _q + _z * _k)
# 26/12/2026: anche gli uomini. Stesso principio con mano più leggera: occhi più aperti, naso e labbro più corti, mento su di mezzo centimetro; la mandibola però resta larga e il mento squadrato
_BELLO = {(.0332, 1.7485): (.0002, .0034), (.0332, 1.7413): (.0002, -.0010), (.0457, 1.7449): (.0014, .0010), (.0214, 1.7446): (-.0002, -.0004), (0, 1.6946): (0, .0036), (.0138, 1.7017): (-.0018, .0038), (0, 1.703): (0, .0036), (.0100, 1.7200): (-.0006, .0018),
          (0, 1.6678): (0, .0052), (.0229, 1.6670): (.0008, .0052), (0, 1.6735): (0, .0050), (.0120, 1.6728): (0, .0050), (0, 1.6550): (0, .0060), (0, 1.6176): (0, .0085), (.021, 1.6200): (.0010, .0084), (.0406, 1.6297): (.0010, .0076), (.056, 1.640): (.0014, .0062), (.0675, 1.667): (-.0030, .0036), (.0723, 1.695): (-.0044, .0014), (.0745, 1.745): (-.0026, 0),
          (.055, 1.600): (0, .0040), (0, 1.585): (0, .0045), (.063, 1.565): (0, .0010)}
if not comune.DONNA:
    for _s, (_x, _z) in _BELLO.items(): _a = _TOCCHI.get(_s, (0, 0)); _q = .4 if comune.CLASSE == 'sciamana' and _s[1] < 1.71 else .7; _TOCCHI[_s] = (_a[0] * _q + _x, _a[1] * _q + _z)
_t = lambda s, d: (d[0] + _TOCCHI.get(s, (0, 0))[0], d[1] + _TOCCHI.get(s, (0, 0))[1])
def _ritocca(base):
    """allarga, ma prima toglie gli spostamenti di questo volto."""
    @functools.lru_cache(None)
    def pesi():
        a = [(d, _TOCCHI.get(s, (0, 0))) for s, (_, d) in zip(_SEGNI, MIRE)]; a += [((-d[0], d[1]), (-t[0], t[1])) for d, t in a if d[0] > 0]; S, D = np.array([x[0] for x in a]), np.array([x[1] for x in a]); n = len(S); P = np.c_[np.ones(n), S]; return S, np.linalg.solve(np.block([[_ur(S, S) + np.eye(n) * 1e-7, P], [P.T, np.zeros((3, 3))]]), np.r_[D, np.zeros((3, 2))])
    def f(x, y, z):
        x0, z0 = base(x, y, z); S, w = pesi(); s = np.shape(x0); P = np.stack([np.ravel(x0), np.ravel(z0)], 1); D = np.zeros_like(P); k = (liscio(.035, -.045, np.ravel(y)) * liscio(1.555, 1.60, P[:, 1]))[:, None]
        for i in range(0, len(P), 40000): q = P[i:i + 40000]; D[i:i + 40000] = np.c_[_ur(q, S), np.ones(len(q)), q] @ w
        P = P - D * k; return P[:, 0].reshape(s), P[:, 1].reshape(s)
    return f
def _ur(a, b): r = ((a[:, None] - b[None]) ** 2).sum(-1); return np.where(r > 1e-12, r * np.log(np.maximum(r, 1e-12)), 0)
comune.RITOCCHI += [('MIRE = [(_BASE.pop(s, s), _NUOVE.pop(s, d)) for s, d in MIRE]', '_SEGNI = [s for s, d in MIRE]; MIRE = [(_BASE.pop(s, s), _t(s, _NUOVE.pop(s, d))) for s, d in MIRE]'), ('_allarga = allarga', '_allarga = _ritocca(allarga)')]
if not comune.DONNA: comune.RITOCCHI += [('.0082 * g(0, .0052, 1.725, .026)', '.0046 * g(0, .0068, 1.724, .024)' if comune.CLASSE == 'eclissario' else '.0034 * g(0, .0090, 1.723, .022)'), ('.0058 * g(0, .0105, 1.6990, .014)', '.0036 * g(0, .0100, 1.6995, .013)'), ('.0085 * g(.024, .030, 1.7585, .0080)', '.0055 * g(.025, .028, 1.7592, .0085)' if comune.CLASSE == 'eclissario' else '.0036 * g(.026, .026, 1.7600, .0090)')]      # naso e arcate: meno spigolo
if not comune.DONNA: comune.RITOCCHI += [('.0058 * g(0, .012, 1.750, .013)', '.0026 * g(0, .016, 1.752, .016)'), ('+ .0024 * piano', '- .0002 * piano' if comune.CLASSE == 'sciamana' else '+ .0006 * piano'), ('.0040 * g(.055, .014, 1.721, .010)', '.0022 * g(.054, .018, 1.719, .013)')]      # lo zigomo si posa sulla guancia, senza incavo
comune.eredita('volto.py', globals(), da={'eclissario_f': '../ninja_f', 'sciamana_f': '../guerriera'}.get(comune.CHI, '../ninja'))
if not comune.DONNA: allarga = _ritocca(allarga)
