// Le immagini della Cripta, da PNG a quelle che il gioco scarica solo entrando nella Cripta.   node prepara_cripta.mjs <cartella con cripta_n.png> <sculture.png> <apps/client/public/texture/cripta>
// Giro intero, dalla radice del progetto (D = una cartella di lavoro, py = python con bpy, numpy, scipy, xatlas, fast-simplification):
//   py art/sorgenti/comune/texture_cripta.py D/tex                                    la pietra
//   node art/sorgenti/comune/prepara_mondo.mjs tex D/tex D/ktx cripta                 -> D/ktx/cripta_bc.ktx2 va in texture/cripta/pietra_bc.ktx2
//   py art/sorgenti/edifici/ricetta_cripta_scolpite.py D/sc [nomi]                    scolpisce (nome.npz; con --foto fa anche una foto)
//   py art/sorgenti/edifici/ricetta_cripta_scolpite.py D/sc D/sculture --cuoci        alleggerisce e cuoce -> sculture.glb, sculture.png
//   node art/sorgenti/comune/prepara_mondo.mjs glb D/sculture.glb apps/client/public/modelli/edifici/sculture_cripta.glb
//   node art/sorgenti/edifici/prepara_cripta.mjs D/tex D/sculture.png apps/client/public/texture/cripta
//   py art/sorgenti/edifici/ricetta_cripta.py D/l0.glb (e D/l1.glb l1), poi prepara_mondo glb -> cripta_l0.glb, cripta_l1.glb; scrive anche cripta-posti.json
import sharp from 'sharp';
const [tex, sculture, a] = process.argv.slice(2), { data: d, info: i } = await sharp(`${tex}/cripta_n.png`).raw().toBuffer({ resolveWithObject: true }), o = Buffer.alloc(i.width * i.height * 3);
for (let k = 0; k < i.width * i.height; k++) { o[k * 3] = d[k * 4]; o[k * 3 + 1] = d[k * 4 + 1]; o[k * 3 + 2] = d[k * 4 + 3]; } // rg rilievo, b ombra: la ruvidità la ricava il materiale
const scrivi = (s, n, quality) => s.webp({ quality, effort: 6, smartSubsample: true }).toFile(`${a}/${n}.webp`).then((r) => console.log(n, r.size));
await scrivi(sharp(o, { raw: { width: i.width, height: i.height, channels: 3 } }), 'pietra_n', 82); await scrivi(sharp(sculture), 'sculture_n', 64); await scrivi(sharp(sculture).resize(1024, 1024, { kernel: 'cubic' }), 'sculture_n1', 72);
