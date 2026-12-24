// Impronta della folla: dice se un'ottimizzazione ha cambiato qualcosa. node tools/b/impronta-folla.mjs [secondi] [--quanti=300] [--scene=mischia,caccia,sparsi]
// mondo = posizioni, vita, effetti, mana, ricariche di tutti a ogni passo; byte = tutto quello che arriva a ognuno.
import { createHash } from 'node:crypto';
import { creaFolla } from '../../packages/sim/src/prove/folla.ts';
const opz = (n, d) => (process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1] ?? d).split(','), secondi = +(process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 6);
for (const scena of opz('scene', 'mischia,caccia,sparsi')) for (const q of opz('quanti', '300')) {
  const f = creaFolla({ quanti: +q, scena, cerchio: +opz('cerchio', '12')[0] }), mondo = createHash('sha1'), byte = createHash('sha1'), n = new Float64Array(16);
  for (let k = 0; k < secondi * 10; k++) {
    f.giro(undefined, (id, b) => { byte.update(id + ':' + b.length + ';'); byte.update(b); });
    for (const e of f.m.entita.values()) {
      const st = e.g?.stato; n.set([e.id, e.x, e.z, e.dir, e.vita, e.vitaMax, e.attacco, e.difesa, e.critico, e.velocita, e.azioneFinoA, e.ultimoScontro, st?.mana ?? 0, st?.esperienza ?? 0, e.effetti.length, st?.aurei ?? 0]);
      mondo.update(n); for (const x of e.effetti) mondo.update(`${x.id},${x.finoA},${x.da},${x.valore}`); if (st) mondo.update(st.abilita.map((a) => a.prontaA).join()); mondo.update(e.azione);
    }
  }
  console.log(scena, q, 'mondo', mondo.digest('hex').slice(0, 16), 'byte', byte.digest('hex').slice(0, 16));
}
