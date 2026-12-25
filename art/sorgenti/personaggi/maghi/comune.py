"""Eclissario e Sciamana, uomo e donna: quattro figure con una ricetta sola. Il corpo, la testa e la tecnica vengono da Ninja e Ninja donna; abiti, colori, simboli e capelli sono loro.
--chi eclissario | eclissario_f | sciamana | sciamana_f. Se una riga da cui dipendiamo cambia, qui ci si ferma con un errore chiaro."""
import os, sys, importlib.util
QUI = os.path.dirname(os.path.abspath(__file__)); G = os.path.abspath(os.path.join(QUI, '../guerriero'))
CHI = os.environ.get('CHI') or (sys.argv[sys.argv.index('--chi') + 1] if '--chi' in sys.argv else 'eclissario')
DONNA, CLASSE = CHI.endswith('_f'), CHI.removesuffix('_f')
for p in (G, *(os.path.abspath(os.path.join(QUI, q)) for q in (('../ninja', '../guerriera', '../ninja_f') if DONNA else ('../ninja',))), QUI):      # l'ultima vince
    if p in sys.path: sys.path.remove(p)
    sys.path.insert(0, p)
RITOCCHI = []      # (vecchio, nuovo) da applicare ovunque compaiano, anche nei moduli che ne ereditano altri
def eredita(nome, spazio, *cambi, da=''):
    """Esegue un modulo (della cartella 'da', di base il Guerriero) dentro 'spazio' dopo aver cambiato alcuni pezzi di testo: (vecchio, nuovo) oppure (inizio, fine esclusa, nuovo)."""
    t = open(os.path.join(G, da, nome), encoding='utf-8').read()
    for a, *m, b in cambi:
        if m: i = t.index(a); a = t[i:t.index(m[0], i)]
        if t.count(a) != 1: raise RuntimeError(f'{da or "guerriero"}/{nome} è cambiato: "{a[:60]}" trovato {t.count(a)} volte')
        t = t.replace(a, b)
    for a, b in RITOCCHI: t = t.replace(a, b)
    exec(compile(t, (da or 'guerriero') + '/' + nome, 'exec'), spazio)
def carica(nome, alias, da=''):
    s = importlib.util.spec_from_file_location(alias, os.path.join(G, da, nome)); m = importlib.util.module_from_spec(s); sys.modules[alias] = m; s.loader.exec_module(m); return m
