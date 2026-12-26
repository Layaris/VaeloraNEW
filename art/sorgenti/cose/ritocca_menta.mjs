// La menta scolpita era chiara e grande come un cespuglio: qui diventa più scura e più bassa, senza rifare immagini né forma. Si può rilanciare: i valori sono assoluti.
// Uso: node ritocca_menta.mjs
import { readFileSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const GRANDE = 0.76;      // tre quarti: arriva sotto il ginocchio di chi si inginocchia
// la versione da lontano segue quella vicina, altrimenti la pianta cresce allontanandosi. `intera` è la scala con cui il file esce dalla ricetta
for (const [nome, intera] of [['erba_menta_di_fiume', 0.2923259895760566], ['erba_menta_di_fiume_lontano', 0.29143891925923526]]) {
  const F = fileURLToPath(new URL(`../../../apps/client/public/modelli/cose/${nome}.glb`, import.meta.url)), b = readFileSync(F), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), m = j.materials[0], o = j.nodes[0], k = (intera * GRANDE) / o.scale[0];
  o.scale = o.scale.map((x) => x * k); o.translation = o.translation.map((x) => x * k); m.pbrMetallicRoughness.baseColorFactor = [0.34, 0.27, 0.24, 1]; m.emissiveFactor = [0.10, 0.09, 0.08];
  let t = Buffer.from(JSON.stringify(j)); t = Buffer.concat([t, Buffer.alloc((4 - (t.length % 4)) % 4, 32)]); const testa = Buffer.from(b.subarray(0, 20)), resto = b.subarray(20 + n); testa.writeUInt32LE(t.length, 12); testa.writeUInt32LE(20 + t.length + resto.length, 8); writeFileSync(F, Buffer.concat([testa, t, resto])); console.log(nome, GRANDE, (20 + t.length + resto.length) / 1000, 'KB');
}
