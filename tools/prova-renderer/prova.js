// Tappa 0: stessa scena con i tre modi di disegnare. ?r=webgl | webgpu | webgpu-gl
import * as THREE from 'three';
const r = new URLSearchParams(location.search).get('r') || 'webgl';
const W = 640, H = 360;
let T = THREE, renderer;
if (r === 'webgl') renderer = new THREE.WebGLRenderer({ antialias: false });
else { T = await import('three/webgpu'); renderer = new T.WebGPURenderer({ antialias: false, forceWebGL: r === 'webgpu-gl' }); await renderer.init(); }
renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
document.body.append(renderer.domElement);
const scena = new T.Scene(); scena.background = new T.Color(0x5b93d3);
const cam = new T.PerspectiveCamera(55, W / H, 0.1, 400); cam.position.set(0, 9, 26); cam.lookAt(0, 1, 0);
const sole = new T.DirectionalLight(0xffeedd, 3); sole.position.set(20, 40, 10); sole.castShadow = true;
Object.assign(sole.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30 }); scena.add(sole, new T.HemisphereLight(0x88aaff, 0x554433, 1));
const suolo = new T.Mesh(new T.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0xa9814f })); suolo.receiveShadow = true; scena.add(suolo);
// 100 personaggi con 53 ossa
const mix = []; const mat = new T.MeshStandardMaterial({ color: 0x884422 });
for (let i = 0; i < 100; i++) {
  const g = new T.CapsuleGeometry(0.4, 1.2, 24, 48); const n = g.attributes.position.count; const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let v = 0; v < n; v++) { const b = Math.max(0, Math.min(51, ((g.attributes.position.getY(v) + 1) / 2 * 52) | 0)); si[v * 4] = b; si[v * 4 + 1] = b + 1; sw[v * 4] = sw[v * 4 + 1] = .5; }
  g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
  const ossa = []; for (let b = 0; b < 53; b++) { const o = new T.Bone(); o.position.y = b ? 0.038 : -1; if (b) ossa[b - 1].add(o); ossa.push(o); }
  const m = new T.SkinnedMesh(g, mat); m.add(ossa[0]); m.bind(new T.Skeleton(ossa)); m.castShadow = true; m.position.set((i % 10 - 4.5) * 2, 1, ((i / 10 | 0) - 5) * 2); scena.add(m); mix.push(ossa);
}
// 3000 oggetti: 200 mesh separate + 2800 a istanze
const dummy = new T.Object3D(); const box = new T.BoxGeometry(.6, .6, .6);
const inst = new T.InstancedMesh(box, mat, 2800); inst.castShadow = true;
for (let i = 0; i < 2800; i++) { dummy.position.set(Math.sin(i * 7.1) * 40, .3, Math.cos(i * 3.3) * 40 - 10); dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix); } scena.add(inst);
for (let i = 0; i < 200; i++) { const m = new T.Mesh(box, mat.clone()); m.position.set(Math.sin(i * 2.1) * 30, .3, Math.cos(i * 1.3) * 30 - 5); m.castShadow = true; scena.add(m); }
const t0 = performance.now(); if (r === 'webgl') renderer.render(scena, cam); else await renderer.renderAsync?.(scena, cam) ?? renderer.render(scena, cam);
const primo = performance.now() - t0; const cpu = []; let f = 0;
function giro() { const t = f / 30; for (const o of mix) for (let b = 1; b < 53; b++) o[b].rotation.z = Math.sin(t * 3 + b) * .03;
  const a = performance.now(); renderer.render(scena, cam); cpu.push(performance.now() - a); if (++f < 90) requestAnimationFrame(giro); else { cpu.sort((a, b) => a - b);
    window.ESITO = { r, backend: r === 'webgl' ? 'WebGL2' : renderer.backend.constructor.name, primoMs: +primo.toFixed(0), cpuMediana: +cpu[45].toFixed(1), cpu95: +cpu[85].toFixed(1), disegni: renderer.info.render.calls }; } }
requestAnimationFrame(giro);
