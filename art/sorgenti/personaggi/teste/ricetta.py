"""Le teste degli altri sei (diciannovesimo giro, 31/12/2026): gli uomini nascono dalla testa scolpita del Guerriero, le donne da quella della Guerriera (corpo.py e fisionomia.py), poi ognuno cambia davvero in poche misure.
Le teste composte da capo con le forme MPFB2 (giri 14-18) erano anatomiche ma lunghe, gonfie e tutte parenti: sono nella storia di git."""
NASCE = dict(eclissario='guerriero', sciamana='guerriero', ninja='guerriero', eclissario_f='guerriera', sciamana_f='guerriera', ninja_f='guerriera', guerriero='guerriero', guerriera='guerriera')
# In distanze fra le pupille, quanto si cambia rispetto alla testa da cui nasce. Larghezze a metà; naso_z, bocca_z e mento_z più grandi = più in basso; sopracciglia: di quanto salgono dentro, in mezzo e fuori; occhi: larghezza, apertura, gradi dell'angolo di fuori; pari: quanto la bocca torna uguale sui due lati (la Guerriera ha un mezzo sorriso)
DIVERSI = {
  'eclissario': dict(naso=-.030, naso_z=.055, dorso_largo=-.010, bocca_z=.050, mento_z=.115, mandibola=-.055, fondo=-.030, zigomi=.010, zig_su=.040, zig_fuori=.012, conca=-.030, occhi=(1.02, .92, 3)),
  'sciamana': dict(pari=1., pupille=.0004, naso=.010, naso_z=-.020, dorso=-.012, bocca=.012, bocca_z=-.020, mento_z=-.035, mandibola=.012, fondo=.040, conca=-.045, zigomi=.012, zig_su=-.015, angoli_su=.020, arco=.012, labbro=-.016, sopracciglia=(.045, .012, -.018), occhi=(1.06, 1.12, -3)),
  'ninja': dict(naso=-.022, naso_z=-.030, dorso_largo=-.006, bocca_z=-.030, mento_z=-.075, mandibola=-.060, fondo=-.045, conca=-.010, zigomi=-.012, sopracciglia=(-.004, .004, .026), occhi=(1.07, .92, 7)),
  'eclissario_f': dict(pari=.8, naso=-.014, naso_z=.012, dorso_largo=-.008, bocca_z=.008, mento_z=.026, mandibola=-.026, fondo=-.016, zig_su=.035, zig_fuori=.010, zigomi=.006, conca=-.012, angoli_su=.040, sopracciglia=(.026, .012, .010), occhi=(1.03, .88, 5)),
  'ninja_f': dict(pari=.6, pupille=.0005, naso=.004, naso_z=-.025, dorso=-.008, bocca_z=-.020, mento_z=-.030, mandibola=-.020, fondo=-.050, zigomi=.016, conca=-.004, sopracciglia=(.034, -.002, -.026), occhi=(1.08, .82, 8)),
  'sciamana_f': dict(pari=1., naso_z=-.020, bocca_z=-.022, mento_z=-.022, mandibola=-.032, fondo=-.004, conca=-.008, mento_avanti=-.006, zigomi=-.014, angoli_su=.030, sopracciglia=(.072, .012, -.034), occhi=(1.045, .97, -1)),
}
# La carnagione e le labbra, in luce vera (lineare). tinta: quanto resta delle variazioni di colore dipinte (il resto è solo chiaroscuro); forza: quanto si vede il chiaroscuro; guancia: quanto si toglie della conca dipinta; peli: la tinta di sopracciglia e ciglia (chi ha i capelli d'argento non le ha brune)
TINTE = {
  'eclissario': dict(pelle=(.640, .460, .385), labbra=(.360, .190, .165), tinta=.12, forza=.95, guancia=.9, peli=(1.16, .97, .90)),
  'sciamana': dict(pelle=(.620, .385, .275), labbra=(.430, .190, .150), tinta=.2, forza=.68, guancia=.9),
  'ninja': dict(pelle=(.400, .215, .135), labbra=(.300, .130, .095), tinta=.3, forza=1.0, guancia=.8),
  'eclissario_f': dict(pelle=(.600, .400, .320), labbra=(.135, .030, .042), labbro=.45, tinta=.12, guancia=.9, peli=(1.16, .97, .90)),
  'sciamana_f': dict(pelle=(.640, .405, .295), labbra=(.560, .190, .180), tinta=.12, guancia=.9),
  'ninja_f': dict(pelle=(.460, .255, .165), labbra=(.360, .140, .110), tinta=.3, guancia=.9),
}
