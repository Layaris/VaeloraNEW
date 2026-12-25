// Prova del confine del mondo: dai piedi delle pareti più lontane, un posto ogni 24 m, in tre direzioni verso l'esterno.
//   node tools/confine.mjs [qualita] [cartella per gli scatti sospetti]
// Si disegnano solo terreno, cornice e rocce, in bianco su nero e solo dal lato giusto, come nel gioco: una faccia girata al contrario conta come buco. Esce con errore se si vede cielo sotto la linea dell'orizzonte
// (il mondo finisce di taglio) o un buco di cielo chiuso dentro il terreno più grande di 120 punti. I ritagli piccoli tra due rocce sono solo elencati.
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const [qualita = 'alta', cartella = ''] = process.argv.slice(2), radice = fileURLToPath(new URL('..', import.meta.url)), LIMITE = 120;
const server = await createServer({ root: path.join(radice, 'apps/client'), server: { port: 5200 + (process.pid % 700), hmr: false, watch: null }, logLevel: 'error', cacheDir: `/tmp/vite-scatta-${process.pid % 700}` }); await server.listen();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}) });
try {
  const p = await b.newPage({ viewport: { width: 400, height: 225 } }); p.on('pageerror', (e) => console.log('ERRORE', e.message));
  await p.goto(`http://localhost:${server.config.server.port}/?partita=0&interfaccia=0&pos=0,-30&ferma=1&manuale=1&qualita=${qualita}`); await p.waitForFunction('window.PRONTO', null, { timeout: 240000 });
  const viste = await p.evaluate(async (mappeUrl) => {
    const { motore, mondo } = window.VAELORA, { scena, renderer } = motore, mappe = await import(mappeUrl), three = await import('/@id/three');
    const W = 320, H = 180, rt = new three.WebGLRenderTarget(W, H), px = new Uint8Array(W * H * 4), esito = [], tela = document.createElement('canvas'); tela.width = W; tela.height = H; const cx = tela.getContext('2d');
    const cam = new three.PerspectiveCamera(60, W / H, 0.1, 2000), bianco = new three.ShaderMaterial({ vertexShader: 'attribute vec4 color; varying float s; void main(){ s=color.a*255.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float s; void main(){ if(abs(s-7.)<.5) discard; gl_FragColor=vec4(1.); }' }) /* i tronchi (strato 7) non contano: tra i rami il cielo si deve vedere */;
    scena.traverse((o) => { if (!(o.isMesh || o.isPoints || o.isSprite || o.isLine)) return; let ok = o.name === 'pinnacolo'; for (let a = o; a; a = a.parent) if (a.name === 'terreno') ok = true; o.layers.set(ok ? 5 : 6); }); cam.layers.set(5); const suolo = scena.getObjectByName('terreno');
    // si guarda verso fuori da dove si può arrivare davvero: ai piedi delle pareti che chiudono le conche, un posto ogni 24 m
    const punti = [], f = mappe.fuoriConca; for (let x = -504; x <= 504; x += 4) for (let z = -504; z <= 504; z += 4) { if (Math.max(Math.abs(x), Math.abs(z)) < 300) continue; const d = f(x, z); if (d < -5 || d > -2 || punti.some((q) => Math.hypot(q[0] - x, q[1] - z) < 24)) continue; punti.push([x, z, Math.atan2(f(x - 3, z) - f(x + 3, z), f(x, z - 3) - f(x, z + 3)) * 180 / Math.PI]); }
    // dentro una guglia non si arriva mai (la sua base ferma chi cammina): da lì si vedrebbe l'interno vuoto della roccia
    for (let i = punti.length - 1; i >= 0; i--) if (mappe.PIEDI_GUGLIE.some(([x, z, r]) => Math.hypot(x - punti[i][0], z - punti[i][1]) < r + 1)) punti.splice(i, 1);
    scena.background = null; renderer.setClearColor(0, 1); renderer.shadowMap.enabled = false;
    for (const [x, z, g] of punti) for (const dg of [-50, 0, 50]) {
      const a = (g + dg) * Math.PI / 180, y = mappe.altezzaTerreno(x, z) + 1.7; cam.position.set(x, y, z); cam.lookAt(x - Math.sin(a), y, z - Math.cos(a)); cam.updateMatrixWorld(); mondo.aggiorna(0, 0, cam, { x, y: y - 1.7, z }); if (dg < 0) await mondo.pronto(); mondo.aggiorna(0, 0, cam, { x, y: y - 1.7, z });
      suolo.traverse((o) => o.layers.set(5)); // i pezzi vicini nascono mentre si cammina
      scena.overrideMaterial = bianco; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scena, cam); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px); renderer.setRenderTarget(null); scena.overrideMaterial = null;
      const cielo = new Uint8Array(W * H), pila = [], vuoto = (i, j) => px[(j * W + i) * 4] < 60, segna = (i, j) => { if (vuoto(i, j) && !cielo[j * W + i]) { cielo[j * W + i] = 1; pila.push(i, j); } };
      for (let i = 0; i < W; i++) segna(i, H - 1); for (let j = H >> 1; j < H; j++) { segna(0, j); segna(W - 1, j); }
      while (pila.length) { const j = pila.pop(), i = pila.pop(); if (i > 0) segna(i - 1, j); if (i < W - 1) segna(i + 1, j); if (j > 0) segna(i, j - 1); if (j < H - 1) segna(i, j + 1); }
      let sotto = 0, buchi = 0; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (vuoto(i, j)) { if (j < H / 2 - 2) sotto++; else if (!cielo[j * W + i]) buchi++; }
      let foto = null; if (sotto || buchi > 3) { const im = cx.createImageData(W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W * 4; i++) im.data[(H - 1 - j) * W * 4 + i] = i % 4 === 3 ? 255 : px[j * W * 4 + i]; cx.putImageData(im, 0, 0); foto = tela.toDataURL('image/png'); }
      esito.push({ x: Math.round(x), z: Math.round(z), dir: Math.round(g + dg), sotto, buchi, foto });
    }
    return esito;
  }, '/@fs' + path.join(radice, 'packages/mappe/src/index.ts'));
  const sospette = viste.filter((v) => v.foto).sort((u, v) => v.sotto * 9 + v.buchi - u.sotto * 9 - u.buchi), rotte = sospette.filter((v) => v.sotto > 2 || v.buchi > LIMITE);
  if (cartella) fs.mkdirSync(cartella, { recursive: true });
  for (const [k, v] of sospette.slice(0, 24).entries()) { console.log(`x ${v.x} z ${v.z} verso ${v.dir}°: ${v.sotto} punti di cielo sotto l'orizzonte, ${v.buchi} chiusi tra le rocce`); if (cartella) fs.writeFileSync(path.join(cartella, `confine_${k}.png`), Buffer.from(v.foto.split(',')[1], 'base64')); }
  console.log(`${viste.length} viste, ${rotte.length} rotte, ${sospette.length - rotte.length} con ritagli piccoli tra due rocce`); process.exitCode = rotte.length ? 1 : 0;
} finally { await b.close(); await server.close(); }
