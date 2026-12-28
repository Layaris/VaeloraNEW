"""python3 art/sorgenti/icone/fai.py <forma[-fascia]>... [--prova] [--uscita cartella]   una forma alla volta, 2 fili."""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
import importlib, indice, regni, figure
RADICE = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
FINALE = os.path.join(RADICE, 'apps/client/public/icone/oggetti')
def tutte():
    r = {}
    for m in ('armi', 'rito', 'armature', 'accessori', 'oggetti', 'ricerche', 'protezioni', 'mestieri', 'uova', 'baule', *(['cripta'] if 'CRIPTA_GREZZI' in os.environ else [])):
        if not os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), m + '.py')): continue
        M = importlib.import_module(m); r.update(getattr(M, 'FORME', {}))
    return r
if __name__ == '__main__':
    a = sys.argv[1:]; prova = '--prova' in a; us = a[a.index('--uscita') + 1] if '--uscita' in a else FINALE; os.makedirs(us, exist_ok=True); T = tutte()
    voglio = [x for x in a if not x.startswith('--') and x != us] or list(T)
    for v in voglio:
        forma, _, fa = v.partition('-'); f, fasce, opz = T[forma]
        for n in ([int(fa)] if fa else fasce):
            t = time.time(); pulisci(); figure.STILE = regni.belva(n, forma)
            with regni.tinte(regni.vesti(forma, n)): l, h = f(n) if n else f()
            luci(opz.get('luce', 1.), max(l, h) / 2 if max(l, h) > 2 else 1.)
            im = ritocca(rendi(l, h, 200 if prova else 288, 24 if prova else 72), l, h, alone=opz.get('alone', 0.), esposizione=opz.get('esp', .72), fuoco=n in opz.get('fuoco', ())); nome = f'{forma}-{n}' if n and (len(fasce) > 1 or forma.endswith('_umbrar')) else forma
            im.save(os.path.join(us, nome + ('.png' if prova else '.webp')), **({} if prova else dict(quality=86, method=6, alpha_quality=92))); prova or us != FINALE or indice.scrivi(us); print(nome, im.size, round(time.time() - t, 1), 's', flush=True)
