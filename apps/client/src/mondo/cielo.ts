// Cielo: gradiente pieno, cumuli preparati con volume vero (art/sorgenti/natura/nuvole.py), sole. Da qui nasce anche la luce d'ambiente.
import * as THREE from 'three';
import { DIR_SOLE, uniformi } from './materiali.ts';

export const COL_CIELO = { alto: new THREE.Color(0.066, 0.175, 0.53), mezzo: new THREE.Color(0.122, 0.275, 0.66), basso: new THREE.Color(0.40, 0.56, 0.80) };

export function creaCielo(nuvole: THREE.Texture) {
  nuvole.wrapS = THREE.RepeatWrapping; nuvole.wrapT = THREE.ClampToEdgeWrapping; nuvole.generateMipmaps = false; nuvole.minFilter = THREE.LinearFilter;
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: true, toneMapped: true,
    uniforms: { n: { value: nuvole }, sole: { value: DIR_SOLE }, alto: { value: COL_CIELO.alto }, mezzo: { value: COL_CIELO.mezzo }, basso: { value: COL_CIELO.basso }, uTempo: uniformi.uTempo, uVelo: uniformi.uVelo },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: /* glsl */`varying vec3 d; uniform sampler2D n; uniform vec3 sole,alto,mezzo,basso; uniform float uTempo, uVelo;
void main(){ vec3 r=normalize(d); float el=max(r.y,0.); vec3 c=mix(basso,mezzo,smoothstep(0.,.20,el)); c=mix(c,alto,smoothstep(.16,.62,el));
 float s=max(0.,dot(r,sole)); c+=vec3(1.,.82,.55)*(pow(s,9.)*.10+pow(s,90.)*.35)+vec3(30.,26.,20.)*smoothstep(.99985,.99995,s);
 float a=atan(r.x,-r.z)/6.2831853+uTempo*.00006, v=1.-asin(clamp(r.y,0.,1.))/1.0821; vec3 q=textureGrad(n,vec2(a,1.-v),vec2(0.),vec2(0.)).rgb; vec3 q2=textureGrad(n,vec2(a+.292,1.-v-.012),vec2(0.),vec2(0.)).rgb; q2.g*=.62; q=mix(q2,q,smoothstep(.1,.7,q.g)); // seconda mano di nubi, piu sottili
 float k=smoothstep(.02,.95,q.g)*smoothstep(.0,.05,el); vec3 luce=mix(vec3(.17,.28,.52),vec3(.50,.60,.86),smoothstep(.12,.90,q.r)); luce=mix(luce,vec3(.20,.31,.55),q.b*q.b*.45); luce=mix(luce,basso*1.1,.40*exp(-el*5.));
 c=mix(c,luce,k*.80); if(r.y<0.) c=mix(basso*vec3(.46,.52,.58),vec3(.13,.15,.11),smoothstep(0.,-.10,r.y)); // sotto l'orizzonte aria di monti lontani: finché un pezzo di terra non è arrivato non si vede un buco bianco
 c=mix(c,mix(vec3(.36,.42,.50),vec3(.23,.29,.38),smoothstep(.0,.55,el))*(.86+.30*k),uVelo*.62*(1.-.35*el)); // sopra i Tumuli il cielo è velato
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
  });
  const g = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 24), m); g.frustumCulled = false; g.renderOrder = 10; g.name = 'cielo'; g.matrixAutoUpdate = false; return g;
}

/** Luce d'ambiente presa dal nostro cielo, con sotto il colore caldo della terra. */
export function luceAmbiente(renderer: THREE.WebGLRenderer, cielo: THREE.Mesh): THREE.Texture {
  const mc = (cielo.material as THREE.ShaderMaterial).clone(); mc.fragmentShader = mc.fragmentShader.replace('gl_FragColor=vec4(c,1.);', 'c=mix(c,vec3(dot(c,vec3(.25,.6,.15)))*vec3(1.10,1.,.86),.62); gl_FragColor=vec4(min(c,vec3(3.)),1.);'); // luce riempitiva quasi neutra: le ombre restano calde
  const s = new THREE.Scene(), c = new THREE.Mesh(cielo.geometry, mc); c.frustumCulled = false; s.add(c);
  const suolo = new THREE.Mesh(new THREE.CircleGeometry(400, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.50, 0.335, 0.185) })); suolo.position.y = -6; s.add(suolo);
  const p = new THREE.PMREMGenerator(renderer), tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; const t = p.fromScene(s, 0.02, 0.1, 1000).texture; renderer.toneMapping = tm; p.dispose(); suolo.geometry.dispose(); (suolo.material as THREE.Material).dispose(); return t;
}
