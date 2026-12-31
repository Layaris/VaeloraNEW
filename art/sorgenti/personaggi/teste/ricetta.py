"""Le teste degli altri sei (diciannovesimo giro, 31/12/2026): gli uomini nascono dalla testa scolpita del Guerriero, le donne da quella della Guerriera (corpo.py e fisionomia.py), poi ognuno cambia davvero in poche misure.
Le teste composte da capo con le forme MPFB2 (giri 14-18) erano anatomiche ma lunghe, gonfie e tutte parenti: sono nella storia di git."""
NASCE = dict(eclissario='guerriero', sciamana='guerriero', ninja='guerriero', eclissario_f='guerriera', sciamana_f='guerriera', ninja_f='guerriera', guerriero='guerriero', guerriera='guerriera')
# In distanze fra le pupille, quanto si cambia rispetto alla testa da cui nasce. Larghezze a metà; naso_z, bocca_z e mento_z più grandi = più in basso; sopracciglia: di quanto salgono dentro, in mezzo e fuori; occhi: larghezza, apertura, gradi dell'angolo di fuori
DIVERSI = {
  'eclissario': dict(naso=-.030, naso_z=.055, dorso_largo=-.010, bocca_z=.050, mento_z=.115, mandibola=-.055, fondo=-.030, zigomi=.010, zig_su=.040, zig_fuori=.018, conca=.022, occhi=(1.02, .92, 3)),
  'sciamana': dict(pupille=.0005, naso=-.018, naso_z=-.020, dorso=-.010, mento_z=-.020, mandibola=-.020, fondo=.015, conca=-.022, zigomi=-.010, angoli_su=.012, sopracciglia=(.045, .012, -.025), occhi=(1.05, 1.30, -2)),
  'ninja': dict(naso=-.015, naso_z=-.010, mento_z=-.030, mandibola=-.050, fondo=-.040, conca=.012, zig_su=.02, sopracciglia=(-.010, .0, .030), occhi=(1.05, .86, 6)),
  'eclissario_f': dict(naso=-.012, naso_z=.020, dorso_largo=-.006, bocca_z=.012, mento_z=.030, mandibola=-.018, zig_su=.030, zig_fuori=.015, conca=.016, sopracciglia=(-.004, .012, .020), occhi=(1.03, .88, 4)),
  'ninja_f': dict(pupille=.0006, naso=.006, naso_z=-.010, mento_z=-.030, mandibola=.015, fondo=.012, zigomi=.012, sopracciglia=(.030, -.004, -.022), occhi=(1.05, .84, 6)),
  'sciamana_f': dict(naso_z=-.020, bocca_z=-.022, mento_z=-.022, mandibola=-.032, fondo=-.004, conca=-.008, mento_avanti=-.006, zigomi=-.014, angoli_su=.045, sopracciglia=(.100, .020, -.040), occhi=(1.045, .97, -1)),
}
# La carnagione e le labbra, in luce vera (lineare). tinta: quanto resta delle variazioni di colore dipinte (il resto è solo chiaroscuro); forza: quanto si vede il chiaroscuro; guancia: quanto si toglie della conca dipinta; peli: la tinta di sopracciglia e ciglia (chi ha i capelli d'argento non le ha brune)
TINTE = {
  'eclissario': dict(pelle=(.640, .460, .385), labbra=(.360, .190, .165), tinta=.12, forza=.95, guancia=.9, peli=(1.16, .97, .90)),
  'sciamana': dict(pelle=(.600, .355, .245), labbra=(.400, .180, .135), tinta=.7, forza=.9),
  'ninja': dict(pelle=(.400, .215, .135), labbra=(.300, .130, .095), tinta=.8, forza=1.0),
  'eclissario_f': dict(pelle=(.600, .400, .320), labbra=(.260, .060, .075), tinta=.12, guancia=.9, peli=(1.16, .97, .90)),
  'sciamana_f': dict(pelle=(.640, .405, .295), labbra=(.520, .215, .180), tinta=.12, guancia=.9),
  'ninja_f': dict(pelle=(.460, .255, .165), labbra=(.360, .140, .110), tinta=.8),
}
