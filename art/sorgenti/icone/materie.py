"""Le materie delle fasce di livello. Ogni fascia ha metalli, cuoi, stoffe e gemme suoi (dati/oggetti.json, "aspetto")."""
from base import *
FERRO = metallo('#d9d2c6', '#77716a', '#322d29', .36, 1.3, 1.)
BRUNITO = metallo('#c9b9a4', '#4a443e', '#1a1614', .36, 1.2, 1.)
FILO = metallo('#f4eee2', '#9a958d', '#4a4540', .27, 1.8, 1., ang=80)
OTTONE = metallo('#ffe3a0', '#b47e34', '#4a2a0c', .32, .7, 1.1, met=.8)
OTTONE_VECCHIO = metallo('#f0cf90', '#946a34', '#34200c', .36, .9, 1., met=.82)
ORO = metallo('#ffe3a2', '#b27c2e', '#3e210b', .31, .8, .72, met=.68, patina='#3a1f0e', quanta=.05)   # oro antico: bruno nel fondo, chiaro solo sugli spigoli
ORLO_ORO = metallo('#f2cd86', '#8c5e28', '#2a1508', .36, 1.1, .5, met=.8, patina='#2c170b', quanta=.12)   # orli: oro spento e consumato, mai una riga chiara uguale
ORO_TONDO = metallo('#fff0b8', '#d29a3c', '#6a3e14', .28, .3, 1., met=.66)   # per catene e anelli sottili, che col bruno si spengono
RAME = metallo('#ffcfa4', '#a45c34', '#35160a', .34, .8, 1.)
BRONZO = metallo('#f2cf8c', '#86602e', '#2c1c0c', .40, .8, 1., patina='#3c6e5e', quanta=-.16, met=.8)
BRONZO_LAMA = metallo('#d0b886', '#564a32', '#1a160e', .44, .9, 1., patina='#3e7e6c', quanta=.08, met=.8)
ACCIAIO = metallo('#ffffff', '#a4a5a8', '#4a4a50', .25, 1.2, 1.)
OSSIDIANA = metallo('#8474ac', '#1c1826', '#07060b', .33, 1.1, .8, met=.35)
OSSO = cuoio('#fff4d6', '#c9b48a', '#6e5636', .42, .9)
CUOIO_CHIARO = cuoio('#b48e62', '#66452d', '#2a1a10')
CUOIO = cuoio('#a87446', '#482c1a', '#1a0f08')
CUOIO_NERO = cuoio('#a07e62', '#352a25', '#120d0b', .42)
CUOIO_ROSSO = cuoio('#d8744e', '#7a2a1c', '#2c0c08', .42)
TELA = stoffa('#e6d3ae', '#a68c66', '#4a3a28')
ROSSO = stoffa('#bb4030', '#701a18', '#240608', .62)
BLU = stoffa('#7a96cc', '#34508c', '#101a36', .62)
NERO = stoffa('#7a6c64', '#2e2826', '#0e0b0b', .7)
VERDE = stoffa('#9c9c64', '#52573a', '#1f2114', .7)
AVORIO = stoffa('#fff6e2', '#cdbb9a', '#6a5a44', .6)
VIOLA = stoffa('#8470b4', '#33265a', '#110a20', .55)
LEGNO = legno('#b57f4e', '#5a3820', '#22130a')
LEGNO_NERO = legno('#8a6444', '#2e1f16', '#0f0906', .36)
BRACE = rovente(BRUNITO)
import types
def S(**k): return types.SimpleNamespace(**k)
#        lama        cuore (fondo inciso)  orlo (metallo nobile)  cuoio  stoffa  seconda stoffa  luce delle gemme
FASCE = {
    1:  S(n=1, lama=FERRO, fil=FILO, cuore=BRUNITO, orlo=OTTONE_VECCHIO, orn=BRUNITO, piastra=FERRO, cuoio=CUOIO_CHIARO, cuoio2=CUOIO, st=TELA, st2=CUOIO_CHIARO, gem='#c8792a', legno=LEGNO),
    10: S(n=2, lama=BRUNITO, fil=FILO, cuore=CUOIO_NERO, orlo=RAME, orn=RAME, piastra=BRUNITO, cuoio=CUOIO, cuoio2=CUOIO_NERO, st=ROSSO, st2=VERDE, gem='#e8a838', legno=LEGNO),
    20: S(n=3, lama=BRONZO_LAMA, fil=metallo('#f4ecd4', '#a39674', '#453e2c', .3, 1.4, ang=80), cuore=BRUNITO, orlo=OSSO, orn=OTTONE, piastra=BRONZO, cuoio=CUOIO_NERO, cuoio2=CUOIO, st=VERDE, st2=AVORIO, gem='#3fd6a0', legno=LEGNO_NERO),
    32: S(n=4, lama=ACCIAIO, fil=FILO, cuore=BRUNITO, orlo=ORO, orn=ORO, piastra=BRUNITO, cuoio=CUOIO_NERO, cuoio2=CUOIO_ROSSO, st=ROSSO, st2=BLU, gem='#e0281c', legno=LEGNO_NERO),
    52: S(n=5, lama=OSSIDIANA, fil=metallo('#c0aee6', '#352a4e', '#0e0a18', .2, .5, .8), cuore=OSSIDIANA, orlo=ORO, orn=ORO, piastra=OSSIDIANA, cuoio=CUOIO_NERO, cuoio2=CUOIO_NERO, st=VIOLA, st2=NERO, gem='#8a34f0', legno=LEGNO_NERO),
}

TEAL = stoffa('#7cb0a4', '#2c5c58', '#0c2222', .6)
SABBIA = stoffa('#d8bc8c', '#8c6c44', '#3a2816')
CATENA = metallo('#d8d0c4', '#5c564e', '#1c1816', .34, .2, 1.)
