// Il personaggio vero dentro la finestra Personaggio: gira con il dito o con il mouse. Usa lo stesso renderer del gioco, 30 volte al secondo, e solo finché la finestra è aperta.
import * as THREE from 'three';

interface Modello { radice: THREE.Object3D; stato(a: 'fermo', v: number): void; aggiorna(dt: number, distanza: number): void; libera?(): void; impugna?(id?: string): unknown; indossa?(id?: string, tinta?: string): void; copri?(si: boolean): void; /** a che altezza ha gli occhi, metri */ occhi?: number }
/** dietro il viso: bruno caldo, o i capelli neri si perdono nel buio */ const DIETRO = new THREE.Color(0x6b4a2c);
/** secondi dopo cui si rifà il viso nel tondo */ const RIFAI = [0.4, 2.5, 7];
export class Ritratti {
  private aperti = new Set<{ tela: HTMLCanvasElement; g: CanvasRenderingContext2D; chi: Modello; giro: number; voglio: number; resto: number; /** 0 = figura intera, 1 = il viso */ viso: number; vaViso: number }>();
  /** solo lo specchio della nascita: che cosa si vede dietro */ fondo: THREE.Texture | null = null;
  private scena: THREE.Scene | null = null; private camera = new THREE.PerspectiveCamera(24, 0.6, 0.1, 30); private dove = new THREE.Vector4(); private dim = new THREE.Vector2();
  constructor(private renderer: THREE.WebGLRenderer, private ambiente: () => THREE.Texture | null, public crea: () => Modello) {}

  /** mette il modello nel quadro e restituisce come toglierlo */
  apri(quadro: HTMLElement): (() => void) & { tinge(id?: string): void } {
    const tela = document.createElement('canvas'); tela.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab'; quadro.replaceChildren(tela);
    const q = { tela, g: tela.getContext('2d')!, chi: this.crea(), giro: 0.35, voglio: 0.35, resto: 1, viso: 0, vaViso: 0 }; this.aperti.add(q); let x0: number | null = null;
    tela.addEventListener('pointerdown', (e) => { x0 = e.clientX; tela.setPointerCapture(e.pointerId); }); tela.addEventListener('pointermove', (e) => { if (x0 === null) return; q.voglio += (e.clientX - x0) * 0.011; x0 = e.clientX; }); for (const n of ['pointerup', 'pointercancel']) tela.addEventListener(n, () => { x0 = null; });
    return Object.assign(() => { this.aperti.delete(q); this.scena?.remove(q.chi.radice); q.chi.libera?.(); tela.remove(); }, { /** una tintura provata allo specchio, prima di comprarla: vale finché non si cambia davvero qualcosa addosso */ tinge: (id?: string) => { q.chi.indossa?.(this.armatura, id); } });
  }
  /** lo specchio di chi nasce: una figura che cambia mentre si sceglie, e che si guarda da vicino */
  specchio(quadro: HTMLElement) {
    const via = this.apri(quadro), q = [...this.aperti].at(-1)!;
    return { via, cambia: (chi: Modello) => { this.scena?.remove(q.chi.radice); q.chi.libera?.(); q.chi = chi; q.resto = 1; }, viso: (si: boolean) => { q.vaViso = si ? 1 : 0; if (si) q.voglio = Math.round(q.voglio / 6.283) * 6.283 + 0.3; } };
  }
  /** il viso nel tondo in alto a sinistra: la persona vera, con i capelli e l'armatura che porta. Non è viva: si disegna una volta quando nasce e quando si cambia armatura, e ancora poco dopo, perché i pezzi pesanti arrivano dalla rete */
  private tondo: { tela: HTMLCanvasElement; chi: Modello | null; conto: number; volte: number[]; /** i programmi della scheda video sono pronti: si preparano di lato, senza fermare il gioco */ pronto: boolean } | null = null;
  medaglione(tela: HTMLCanvasElement) { this.tondo?.chi?.libera?.(); this.tondo = { tela, chi: null, conto: 0, volte: [...RIFAI], pronto: false }; }
  private viso(dt: number) {
    const o = this.tondo; if (!o || !o.volte.length) return; o.conto += dt; if (o.conto < o.volte[0]!) return; const s = (this.scena ??= this.palco()), n = o.tela.width;
    if (!o.chi) { const r = this.renderer, tm = r.toneMapping, chi = (o.chi = this.crea()); chi.radice.visible = true; s.environment = this.ambiente(); r.toneMapping = THREE.ACESFilmicToneMapping; o.pronto = false; r.compileAsync(chi.radice, this.camera, s).then(() => { if (o.chi === chi) o.pronto = true; }, () => { o.volte = []; }); r.toneMapping = tm; }
    if (!o.pronto) return; o.volte.shift(); const chi = o.chi;
    chi.radice.position.set(0, 0, 0); chi.radice.rotation.y = 0.32; chi.radice.visible = true; s.add(chi.radice); chi.stato('fermo', 0); chi.aggiorna(0.05, 4); chi.radice.updateMatrixWorld(true);
    /* in guardia qualcuno gira o abbassa la testa: il corpo ruota finché il viso guarda sempre dalla stessa parte */ chi.radice.traverse((c) => { const k = (c as THREE.SkinnedMesh).skeleton, i = k?.bones.findIndex((b) => b.name === 'head') ?? -1; if (!k || i < 0) return; this.m.multiplyMatrices(k.bones[i]!.matrixWorld, k.boneInverses[i]!); });
    { const e = this.m.elements, y = Math.atan2(e[8]!, e[10]!); if (Math.abs(y - 0.36) < 1.6) { chi.radice.rotation.y += 0.36 - y; chi.radice.updateMatrixWorld(true); } }
    const t = chi.radice.getObjectByName('head'); if (t) t.getWorldPosition(this.capo); else this.capo.set(0, (chi.occhi ?? 1.72) - 0.06, 0);
    this.camera.aspect = 1; this.camera.position.set(this.capo.x, this.capo.y + 0.1, this.capo.z + 0.88); this.camera.lookAt(this.capo.x, this.capo.y + 0.06, this.capo.z); this.camera.updateProjectionMatrix(); const dietro = s.background, luce = this.renderer.toneMappingExposure; s.background = DIETRO; this.renderer.toneMappingExposure = luce * 1.3; this.scatta(s, n, n); s.background = dietro; this.renderer.toneMappingExposure = luce; const g = o.tela.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.shadowColor = 'transparent'; g.drawImage(this.renderer.domElement, 0, this.renderer.domElement.height - n, n, n, 0, 0, n, n);
    /* il bordo si perde nel buio, come nei medaglioni */ const b = g.createRadialGradient(n * 0.5, n * 0.46, n * 0.24, n * 0.5, n * 0.5, n * 0.54); b.addColorStop(0, '#00000000'); b.addColorStop(1, '#000000d8'); g.fillStyle = b; g.fillRect(0, 0, n, n); o.tela.dataset.vero = '1'; s.remove(chi.radice); if (!o.volte.length) { chi.libera?.(); o.chi = null; }
  }
  private capo = new THREE.Vector3(); private m = new THREE.Matrix4();
  /** disegna il palco in basso a sinistra della tela del gioco, e rimette tutto com'era */
  private scatta(s: THREE.Scene, w: number, h: number) {
    const r = this.renderer, tm = r.toneMapping, ombre = r.shadowMap.autoUpdate, taglio = r.getScissorTest(); r.getViewport(this.dove); const pix = r.getPixelRatio();
    r.setRenderTarget(null); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.autoUpdate = false; r.setViewport(0, 0, w / pix, h / pix); r.setScissor(0, 0, w / pix, h / pix); r.setScissorTest(true); s.environment = this.ambiente(); r.clear(); r.render(s, this.camera);
    r.toneMapping = tm; r.shadowMap.autoUpdate = ombre; r.setScissorTest(taglio); r.setViewport(this.dove);
  }
  /** si è cambiata arma o armatura con la finestra aperta */
  veste(arma?: string, armatura?: string, coperto = false, tinta?: string) { this.armatura = armatura; const o = this.tondo, ora = `${armatura}|${tinta}|${coperto}`; if (o && ora !== this.vestito) { this.vestito = ora; o.chi?.libera?.(); o.chi = null; o.conto = 0; o.volte = [...RIFAI]; } for (const q of this.aperti) { q.chi.impugna?.(arma); q.chi.indossa?.(armatura, tinta); q.chi.copri?.(coperto); } }
  private vestito = ''; private armatura: string | undefined;
  /** da chiamare prima di disegnare il mondo: la tela del gioco viene poi ridipinta */
  aggiorna(dt: number) {
    this.viso(dt); if (!this.aperti.size) return; const r = this.renderer, s = (this.scena ??= this.palco());
    for (const q of this.aperti) {
      q.resto += dt; if (q.resto < 1 / 30) continue; const passo = Math.min(0.1, q.resto); q.resto = 0;
      const pr = Math.min(2, devicePixelRatio || 1); let w = Math.round(q.tela.clientWidth * pr), h = Math.round(q.tela.clientHeight * pr); if (w < 8 || h < 8) continue; r.getDrawingBufferSize(this.dim); const k = Math.min(1, this.dim.x / w, this.dim.y / h); w = Math.floor(w * k); h = Math.floor(h * k);
      if (q.tela.width !== w || q.tela.height !== h) { q.tela.width = w; q.tela.height = h; }
      q.giro += (q.voglio - q.giro) * (1 - Math.exp(-12 * passo)); q.chi.radice.position.set(0, 0, 0); q.chi.radice.rotation.y = q.giro; q.chi.radice.visible = true; s.add(q.chi.radice); q.chi.stato('fermo', 0); q.chi.aggiorna(passo, 4); q.chi.radice.updateMatrixWorld(true);
      this.camera.aspect = w / h; const largo = Math.max(1, 0.56 / this.camera.aspect); q.viso += (q.vaViso - q.viso) * (1 - Math.exp(-7 * passo)); const v = q.viso, occhi = (q.chi.occhi ?? 1.72); this.camera.position.set(-0.045 * v, 1.18 + (occhi + 0.01 - 1.18) * v, (5.1 + (1.6 - 5.1) * v) * largo); this.camera.lookAt(-0.045 * v, 0.98 + (occhi - 0.02 - 0.98) * v, 0); this.camera.updateProjectionMatrix();
      this.scatta(s, w, h);
      q.g.drawImage(r.domElement, 0, r.domElement.height - h, w, h, 0, 0, w, h);
      s.remove(q.chi.radice);
    }
  }
  /** tre luci da pittore: calda davanti, fredda di taglio, e un pavimento scuro che si perde nel buio */
  private palco() {
    const s = new THREE.Scene(); s.background = this.fondo ?? new THREE.Color(0x140e09); s.environmentIntensity = 0.55; const luce = (c: number, f: number, x: number, y: number, z: number) => { const l = new THREE.DirectionalLight(c, f); l.position.set(x, y, z); s.add(l); };
    luce(0xffdfb4, 3.1, -2.2, 3.4, 4); luce(0x86b4ff, 2.4, 3, 2.6, -3.5); luce(0xff9a4a, 1.3, -3.4, 1.4, -2.4);
    const fondo = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vUv; void main(){ float r=length(vUv*2.-1.); gl_FragColor=vec4(mix(vec3(.0,.0,.0),vec3(.20,.13,.07),smoothstep(.12,.6,r)),smoothstep(1.,.3,r)*.85); }' })); fondo.position.y = 0.002; s.add(fondo);
    return s;
  }
}
