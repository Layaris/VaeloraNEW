"""Rifa' solo i movimenti di una bestia gia' finita, senza riscolpire il corpo (due minuti invece di un'ora).
1) node varianti.mjs estrai <cartella> lupo      la forma pubblicata
2) python3 mosse.py <cartella> lupo              cuoce le mosse sulla pelle vera
3) node mosse.mjs <cartella> lupo                le mette nel .glb al posto di quelle di prima
   SOLO=trotta,morte davanti a 2): cuoce e scrive solo quelle, le altre restano com'erano
4) di nuovo 'estrai', poi python3 varianti.py <cartella> lupo e node varianti.mjs unisci <cartella> lupo: collari, catene e fili seguono le mosse nuove"""
import os, sys, json, importlib
import numpy as np
import quadrupedi as Q, movimento as M

def corpo(m, sk, f):
    """Punti (a misura del lupo) e pesi del corpo pubblicato."""
    d = json.load(open(f)); P, W = [], []
    for k in ('corpo', 'occhi'):
        p = d['parti'][k]; J = np.array(p['J']); q = np.array(p['W'], float); q /= q.sum(1, keepdims=True); w = np.zeros((len(q), len(sk.ossa))); no = np.array([sk.ix.get(x, -1) for x in d['ossa']])
        for i in range(4): ok = q[:, i] > 0; assert (no[J[ok, i]] >= 0).all(); np.add.at(w, (np.arange(len(q))[ok], no[J[ok, i]]), q[ok, i])
        P.append(np.array(p['P']) / getattr(m, 'SCALA_FINALE', 1.)); W.append(w)
    return np.concatenate(P), np.concatenate(W)

if __name__ == '__main__':
    solo = [x for x in os.environ.get('SOLO', '').split(',') if x]   # un corpo per volta: l'orso cambia lo scheletro comune
    for nome in sys.argv[2:]:
        m = importlib.import_module(nome); tutte = M.animazioni; M.animazioni = (lambda m, f=tutte: {n: v for n, v in f(m).items() if n in solo}) if solo else tutte; sk = M.Scheletro(m, *Q.telaio_testa(m)); P, W = corpo(m, sk, f'{sys.argv[1]}/{nome}.json'); sk.suole(P, W); print(nome); R = M.cuoci(m, sk, corpo=(P, W)); SF = getattr(m, 'SCALA_FINALE', 1.); f = lambda a: [round(float(x), 6) for x in np.asarray(a).ravel()]
        A = getattr(m, 'ANDATURE', {}); json.dump(dict(extra=dict(velocitaPasso=A.get('passo', 1.25) * SF, velocitaCorsa=A.get('corsa', 6.2) * SF, **({'velocitaTrotto': __import__('azioni_bestie').TROTTO[nome][0]} if nome in __import__('azioni_bestie').TROTTO else {}), colpo=m.COLPI, **({'avanza': m.AVANZA} if hasattr(m, 'AVANZA') else {})), ossa=[o[0] for o in sk.ossa], appoggi=sk.appoggi, mosse={n: dict(t=f(t), pos=f(p * SF), q=[f(q[:, i]) for i in range(len(sk.ossa))], scorre={sk.ossa[i][0]: f(z[:, i] * SF) for i in range(len(sk.ossa)) if np.ptp(z[:, i], axis=0).max() > .0004}) for n, (t, p, q, z) in R.items()}), open(f'{sys.argv[1]}/{nome}_mosse.json', 'w'))
