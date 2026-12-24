import { createServer } from 'vite'; import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const s = await createServer({ root: new URL('.', import.meta.url).pathname, server: { port: 5199 }, logLevel: 'error' }); await s.listen();
const b = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-webgpu-adapter=swiftshader', '--ignore-gpu-blocklist'] });
for (const r of ['webgl', 'webgpu', 'webgpu-gl', 'webgl']) { const p = await b.newPage(); p.on('pageerror', e => console.log(r, 'ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log(r, m.text().slice(0, 200)));
  await p.goto('http://localhost:5199/?r=' + r); try { await p.waitForFunction('window.ESITO', null, { timeout: 150000 }); console.log(JSON.stringify(await p.evaluate('window.ESITO'))); } catch (e) { console.log(r, 'timeout'); } await p.close(); }
await b.close(); await s.close();
