"""Il Ninja riusa la catena del Guerriero senza toccarla: chi ha bisogno di numeri diversi eredita il modulo e ne cambia solo alcune righe.
Se il Guerriero cambia una riga da cui dipendiamo, qui ci si ferma con un errore chiaro invece di costruire una cosa storta."""
import os, sys, importlib.util
QUI = os.path.dirname(os.path.abspath(__file__)); G = os.path.abspath(os.path.join(QUI, '../guerriero'))
for p in (G, QUI):
    if p in sys.path: sys.path.remove(p)
    sys.path.insert(0, p)
def eredita(nome, spazio, *cambi):
    """Esegue il modulo del Guerriero dentro 'spazio' dopo aver cambiato alcuni pezzi di testo (vecchio, nuovo)."""
    t = open(os.path.join(G, nome), encoding='utf-8').read()
    for a, b in cambi:
        if t.count(a) != 1: raise RuntimeError(f'{nome} del Guerriero è cambiato: "{a[:60]}" trovato {t.count(a)} volte')
        t = t.replace(a, b)
    exec(compile(t, 'guerriero/' + nome, 'exec'), spazio)
def carica(nome, alias):
    s = importlib.util.spec_from_file_location(alias, os.path.join(G, nome)); m = importlib.util.module_from_spec(s); sys.modules[alias] = m; s.loader.exec_module(m); return m
