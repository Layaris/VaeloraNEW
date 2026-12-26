"""La Guerriera riusa la catena del Guerriero senza toccarla (stesso metodo del Ninja): si eredita un modulo e se ne cambiano solo alcune righe.
Se il Guerriero cambia una riga da cui dipendiamo, qui ci si ferma con un errore chiaro."""
import os, sys, importlib.util
QUI = os.path.dirname(os.path.abspath(__file__)); G = os.path.abspath(os.path.join(QUI, '../guerriero'))
for p in (G, QUI):
    if p in sys.path: sys.path.remove(p)
    sys.path.insert(0, p)
BELLA = True      # il ritocco del volto in volto.py vale solo per lei: Ninja, Sciamana ed Eclissario partono dal suo volto ma hanno i loro
def eredita(nome, spazio, *cambi, da=''):
    """Esegue il modulo del Guerriero dentro 'spazio' dopo aver cambiato alcuni pezzi di testo (vecchio, nuovo) oppure (inizio, fine esclusa, nuovo)."""
    t = open(os.path.join(G, da, nome), encoding='utf-8').read()
    for a, *m, b in cambi:
        if m: i, f = t.index(a), t.index(m[0]); a = t[i:f]      # (inizio, fine, nuovo): si cambia tutto il tratto
        if t.count(a) != 1: raise RuntimeError(f'{nome} del Guerriero è cambiato: "{a[:60]}" trovato {t.count(a)} volte')
        t = t.replace(a, b)
    exec(compile(t, 'guerriero/' + nome, 'exec'), spazio)
def carica(nome, alias):
    s = importlib.util.spec_from_file_location(alias, os.path.join(G, nome)); m = importlib.util.module_from_spec(s); sys.modules[alias] = m; s.loader.exec_module(m); return m
