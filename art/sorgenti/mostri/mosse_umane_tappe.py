"""Le tappe di ogni mossa dei nemici umani (che cosa vuol dire ogni voce: mosse_umane.py). Per ogni mossa: (secondi, istante del colpo, tappe).
Il gioco porta il colpo a 0,42 s su 0,9 nei colpi normali; attacca2 serve anche per quelli annunciati a terra (0,8-1,4 s): per questo e' piu' lungo, con una raccolta che regge anche rallentata."""
ARMI = {      # arma = (quanto sporge dal pugno, raggio della punta); presa = come la mano sinistra tiene quello che ha
 'predone': dict(arma=(.80, .03)), 'predone_b': dict(arma=(.95, .03), presa=dict(tiene_s=False)), 'predona': dict(arma=(.42, .02), presa=dict(tiene_s=True)),
 'bruto': dict(arma=(.95, .14)), 'bruto_b': dict(arma=(1.0, .14)), 'gobbo': dict(arma=(1.0, .19))}
G = None      # None = torna al valore della guardia
FERMI = dict(b=(0, 0, 0), r=(0, 0, 0), t=(0, 0, 0), h=(0, 0, 0))
MOSSE_UMANE = {}
# ------------------------------------------------------------------ Predone: sciabola larga, colpi di braccio e di anca
MOSSE_UMANE['predone'] = {
 # dall'alto a destra in giu' a sinistra, con un passo del piede davanti
 'attacca1': (.90, .42, [
  (.14, dict(b=(-.02, -.02, -.07), r=(-14, -2, 2), t=(-16, -3, 3), d=(-62, 20, .74), l=(-70, 80), s=(2, -8, .78), gd=(-.7, -.6, -.3))),
  (.29, dict(b=(-.04, -.05, -.15), r=(-30, -4, 5), t=(-34, -9, 7), h=(4, 0, 3), d=(-95, 62, .78), l=(-40, 142), s=(22, 6, .90), gd=(-.8, .1, -.6), gs=(.7, -.6, -.1))),
  (.24, dict(ps=(0, .0, 0, 0, 8))), (.33, dict(ps=(.02, .085, .16, 0, 4))), (.41, dict(ps=(.03, 0, .30, 0, 0))),
  (.36, dict(d=(-62, 58, .84), l=(-60, 108))),
  (.42, dict(b=(.02, -.17, .20), r=(10, 6, -3), t=(18, 14, -6), h=(0, 4, -2), d=(-14, 2, .97), l=(-8, 14), s=(60, -40, .80), pd=(0, 0, .02, 10, 18), gd=(-.6, -.7, -.2))),
  (.50, dict(b=(.04, -.20, .25), r=(22, 9, -5), t=(38, 20, -9), h=(-2, 6, -3), d=(38, -38, .90), l=(62, -28), s=(80, -48, .72), pd=(0, 0, .04, 16, 26))),
  (.60, dict(b=(.04, -.19, .23), r=(23, 9, -5), t=(41, 20, -9), h=(-2, 5, -3), d=(46, -44, .84), l=(84, -34), pd=(0, 0, .04, 16, 24))),
  (.62, dict(ps=(.03, 0, .30, 0, 0))), (.72, dict(ps=(.02, .06, .15, 0, 6), b=(.02, -.08, .08), r=(8, 3, -2), t=(16, 8, -4), d=(10, -30, .78), l=(20, 30))), (.82, dict(ps=(0, 0, 0, 0, 0)))]),
 # si avvita a sinistra, lama nascosta dietro il fianco, poi rovescio piatto con il passo del piede destro
 'attacca2': (1.15, .60, [
  (.22, dict(b=(.02, -.06, -.05), r=(18, 3, -3), t=(22, 6, -5), h=(-4, 2, 0), d=(30, -30, .70), l=(60, 20), s=(48, -20, .70), gd=(-.5, -.7, .1))),
  (.42, dict(b=(.05, -.14, -.10), r=(36, 5, -6), t=(44, 12, -9), h=(-6, 4, -2), d=(62, -22, .74), l=(150, -8), s=(66, -30, .66), gd=(-.2, -.6, .6), ps=(0, 0, 0, 6, 0))),
  (.40, dict(pd=(0, 0, 0, 0, 16))), (.50, dict(pd=(.04, .10, .34, 14, 8))), (.585, dict(pd=(.02, 0, .56, 24, 0))),
  (.53, dict(d=(40, -6, .82), l=(110, 0))),
  (.60, dict(b=(-.02, -.16, .26), r=(-14, 5, 3), t=(-14, 8, 4), h=(2, 3, 0), d=(-10, 2, .97), l=(4, 4), s=(70, -30, .80), gd=(-.6, -.7, -.2), ps=(0, 0, 0, 10, 26))),
  (.69, dict(b=(-.05, -.15, .30), r=(-34, 4, 6), t=(-40, 4, 8), h=(4, 2, 2), d=(-64, 14, .97), l=(-86, 14), s=(88, -20, .88), ps=(0, 0, .02, 4, 34))),
  (.80, dict(b=(-.05, -.14, .29), r=(-36, 4, 6), t=(-44, 3, 8), h=(4, 2, 2), d=(-72, 16, .92), l=(-108, 18), s=(86, -22, .84), pd=(.02, 0, .56, 24, 0), ps=(0, 0, .02, 4, 30))),
  (.93, dict(b=(-.02, -.07, .12), r=(-16, 1, 2), t=(-18, 1, 3), d=(-46, -20, .74), l=(-70, 40), pd=(.02, .08, .26, 12, 10), ps=(0, 0, 0, 0, 8))), (1.05, dict(pd=(0, 0, 0, 0, 0), ps=(0, 0, 0, 0, 0)))]),
 # affondo: la mano si carica all'anca, poi tutto il corpo dietro la punta
 'attacca3': (.90, .42, [
  (.26, dict(b=(-.03, -.08, -.15), r=(-28, 0, 3), t=(-26, 2, 2), h=(4, 0, 0), d=(-120, -34, .62), l=(4, 6), s=(4, 4, .92), gd=(-.6, .1, -.9))),
  (.22, dict(ps=(0, 0, 0, 0, 6))), (.32, dict(ps=(.0, .08, .20, 0, 2))), (.40, dict(ps=(0, 0, .40, 0, 0))),
  (.42, dict(b=(.02, -.22, .32), r=(18, 8, 0), t=(26, 10, -2), h=(0, 2, 0), d=(-12, 4, .99), l=(2, 2), s=(100, -30, .84), pd=(0, 0, .04, 6, 30))),
  (.54, dict(b=(.02, -.23, .34), r=(19, 9, 0), t=(28, 11, -2), d=(-11, 3, .98), l=(2, 0), s=(104, -34, .80), pd=(0, 0, .05, 6, 30))),
  (.60, dict(ps=(0, 0, .40, 0, 0))), (.72, dict(ps=(0, .06, .18, 0, 6), b=(0, -.08, .10), r=(4, 2, 0), t=(6, 4, 0), d=(-40, -30, .68), l=(-10, 40))), (.83, dict(ps=(0, 0, 0, 0, 0)))])}
