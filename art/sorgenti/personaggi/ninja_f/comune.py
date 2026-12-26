"""La Ninja mette insieme tre catene senza toccarle: il corpo e la testa della Guerriera, gli abiti e i colori del Ninja, i pezzi di base del Guerriero. Ognuna si eredita e se ne cambiano solo alcune righe.
Se una riga da cui dipendiamo cambia, qui ci si ferma con un errore chiaro."""
import os, sys, importlib.util
QUI = os.path.dirname(os.path.abspath(__file__)); G = os.path.abspath(os.path.join(QUI, '../guerriero'))
for p in (G, os.path.abspath(os.path.join(QUI, '../ninja')), os.path.abspath(os.path.join(QUI, '../guerriera')), QUI):      # l'ultima vince: i suoi moduli, poi adatta (Guerriera), poi abiti e rilievi (Ninja)
    if p in sys.path: sys.path.remove(p)
    sys.path.insert(0, p)
BELLA = True      # il ritocco del volto del 26/12 (guerriera/volto.py): occhi più grandi, viso più corto e morbido
def eredita(nome, spazio, *cambi, da=''):
    """Esegue un modulo (della cartella 'da', di base il Guerriero) dentro 'spazio' dopo aver cambiato alcuni pezzi di testo: (vecchio, nuovo) oppure (inizio, fine esclusa, nuovo)."""
    t = open(os.path.join(G, da, nome), encoding='utf-8').read()
    for a, *m, b in cambi:
        if m: i = t.index(a); a = t[i:t.index(m[0], i)]
        if t.count(a) != 1: raise RuntimeError(f'{da or "guerriero"}/{nome} è cambiato: "{a[:60]}" trovato {t.count(a)} volte')
        t = t.replace(a, b)
    exec(compile(t, (da or 'guerriero') + '/' + nome, 'exec'), spazio)
def carica(nome, alias, da=''):
    s = importlib.util.spec_from_file_location(alias, os.path.join(G, da, nome)); m = importlib.util.module_from_spec(s); sys.modules[alias] = m; s.loader.exec_module(m); return m
