// Tavola dei volti: una riga per corpo, una colonna per aspetto. ?corpi=guerriero,ninja&che=volti|colori|pelle&giro=0.4&intero=1&livello=l0
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { preparaCaricatore, caricaModello } from '../src/grafica/carica.ts';
import { rifinisci } from '../src/personaggi/corredi.ts';
import type { Fattezze } from '@vaelora/protocol';
import { CARNAGIONI, conFattezze, TINTE_CAPELLI, VOLTI } from '../src/personaggi/fattezze.ts';
const par = new URLSearchParams(location.search), corpi = (par.get('corpi') ?? 'guerriero,guerriera,ninja').split(','), che = par.get('che') ?? 'volti', giro = +(par.get('giro') ?? 0.35), intero = par.has('intero');
const aspetti: Fattezze[] = che === 'volti' ? VOLTI.map((_, volto) => ({ volto })) : che === 'colori' ? TINTE_CAPELLI.map((_, tinta) => ({ tinta })) : CARNAGIONI.map((_, pelle) => ({ pelle }));
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.ACESFilmicToneMapping; r.setScissorTest(true); document.body.append(r.domElement); preparaCaricatore(r, 8);
const scena = new THREE.Scene(); scena.background = new THREE.Color('#5a6570'); scena.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; scena.environmentIntensity = 0.55;
const sole = new THREE.DirectionalLight('#ffe9c8', 2.6); sole.position.set(2, 3.2, 3); scena.add(sole);
const L = innerWidth / aspetti.length, A = innerHeight / corpi.length, cam = new THREE.PerspectiveCamera(intero ? 24 : 13, L / A, 0.05, 50);
for (const [i, c] of corpi.entries()) {
  const m = (await caricaModello(`/modelli/personaggi/${c}_${par.get('livello') ?? 'l0'}.glb`)).scene; rifinisci(m); const alto = c === 'guerriera' || c === 'ninja_f' ? 1.635 : 1.735;
  for (const [j, f] of aspetti.entries()) { const o = conFattezze({ livelli: [m] } as never, f).livelli[0]; o.rotation.y = giro; scena.add(o); if (intero) { cam.position.set(0, 1, 5); cam.lookAt(0, 0.95, 0); } else { cam.position.set(0, alto, 1.95); cam.lookAt(0, alto, 0); }
    r.setViewport(j * L, innerHeight - (i + 1) * A, L, A); r.setScissor(j * L, innerHeight - (i + 1) * A, L, A); r.render(scena, cam); scena.remove(o); }
}
(window as unknown as { PRONTO: boolean }).PRONTO = true;
