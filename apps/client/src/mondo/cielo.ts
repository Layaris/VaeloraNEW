// Cielo: gradiente pieno, cumuli preparati con volume vero (art/sorgenti/natura/nuvole.py), sole. Da qui nasce anche la luce d'ambiente.
import * as THREE from 'three';
import { DIR_SOLE, GLSL_RUMORE, uniformi } from './materiali.ts';

export const COL_CIELO = { alto: new THREE.Color(0.066, 0.175, 0.53), mezzo: new THREE.Color(0.122, 0.275, 0.66), basso: new THREE.Color(0.40, 0.56, 0.80) };

export function creaCielo(nuvole: THREE.Texture) {
  nuvole.wrapS = THREE.RepeatWrapping; nuvole.wrapT = THREE.ClampToEdgeWrapping; nuvole.generateMipmaps = false; nuvole.minFilter = THREE.LinearFilter;
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: true, toneMapped: true,
    uniforms: { n: { value: nuvole }, sole: { value: DIR_SOLE }, alto: { value: COL_CIELO.alto.clone() }, mezzo: { value: COL_CIELO.mezzo.clone() }, basso: { value: COL_CIELO.basso.clone() }, uTempo: uniformi.uTempo, uVelo: uniformi.uVelo, uLuce: uniformi.uLuce, uNotte: uniformi.uNotte, uCrep: uniformi.uCrep, uCoperto: uniformi.uCoperto, uNebbia: uniformi.uNebbia },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: /* glsl */`varying vec3 d; uniform sampler2D n; uniform vec3 sole,alto,mezzo,basso; uniform float uTempo, uVelo, uNotte, uCrep, uCoperto; uniform vec4 uNebbia; uniform vec3 uLuce; ${GLSL_RUMORE}
void main(){ vec3 r=normalize(d); float el=max(r.y,0.); vec3 c=mix(basso,mezzo,smoothstep(0.,.20,el)); c=mix(c,alto,smoothstep(.16,.62,el));
 float s=max(0.,dot(r,sole)), lu=step(.5,uNotte), vis=1.-uCoperto*.97;
 if(uCrep>.001){ float os=max(0.,dot(normalize(r.xz+1e-4),normalize(sole.xz+1e-4))), ba=exp(-el*4.2); c=mix(c,mix(vec3(.40,.245,.28),vec3(1.05,.40,.13),os*os)*mix(.55,1.,os),uCrep*ba*(.45+.50*os*os)*(1.-.6*uNotte)); c=mix(c,vec3(.27,.20,.31),uCrep*.40*exp(-pow((el-.42)/.22,2.))*(1.-uNotte)); }
 if(lu<.5) c+=mix(vec3(1.,.82,.55),vec3(1.5,.55,.18),uCrep)*(pow(s,9.)*.10+pow(s,90.)*.35)*vis+mix(vec3(30.,26.,20.),vec3(9.,3.4,1.),uCrep)*smoothstep(.99985,.99995,s)*vis;
 else { float ch=smoothstep(.45,1.,uNotte)*vis; c+=vec3(.10,.15,.26)*(pow(s,60.)*.55+pow(s,900.)*.9)*ch; // luna: alone largo, disco con le sue macchie
  if(s>.9985){ vec3 tx=normalize(cross(vec3(0.,1.,0.),sole)), ty=cross(sole,tx); vec2 m=vec2(dot(r,tx),dot(r,ty))/.034; float lm=length(m), bordo=smoothstep(1.,.93,lm), mac=smoothstep(.42,.66,rum(m*1.7+4.)*.62+rum(m*4.1+9.)*.38), ombra=smoothstep(-.35,.75,dot(m,vec2(-.55,.35))+.62); c=mix(c,vec3(1.05,1.12,1.22)*mix(1.,.62,mac)*mix(.10,1.,ombra)*(1.-.25*lm*lm),bordo*ch); } }
 if(uNotte>.02){ vec3 g=r*150., ce=floor(g+.5), f=g-ce; float h=cas(ce.xy+ce.z*17.3), h2=cas(ce.zx+ce.y*7.1); if(h>.983){ float st=smoothstep(.30+.22*h2,.0,length(f)); c+=mix(vec3(.62,.76,1.),vec3(1.,.86,.66),step(.72,h2))*st*(.25+1.6*pow(h2,5.))*(.75+.25*sin(uTempo*(1.5+3.*h2)+h*90.))*uNotte*vis*smoothstep(.02,.28,el); } float via=abs(dot(r,normalize(vec3(.62,.38,.55)))); c+=vec3(.035,.045,.085)*exp(-via*via*26.)*(.35+rum(r.xz*7.+r.y*5.)*rum(r.zx*17.)*1.8)*uNotte*vis*smoothstep(.05,.4,el); }
 float a=atan(r.x,-r.z)/6.2831853+uTempo*.00006, v=1.-asin(clamp(r.y,0.,1.))/1.0821; vec3 q=textureGrad(n,vec2(a,1.-v),vec2(0.),vec2(0.)).rgb; vec3 q2=textureGrad(n,vec2(a+.292,1.-v-.012),vec2(0.),vec2(0.)).rgb; q2.g*=.62; q=mix(q2,q,smoothstep(.1,.7,q.g)); // seconda mano di nubi, piu sottili
 float k=q.g*(.55+.45*q.g)*smoothstep(.0,.05,el); vec3 luce=mix(vec3(.115,.17,.28),vec3(.72,.75,.81),smoothstep(.18,.84,q.r)); luce=mix(luce,vec3(.15,.22,.36),q.b*q.b*.45); luce=mix(luce,vec3(dot(luce,vec3(.3,.5,.2)))*vec3(.40,.50,.72)*(.40+.9*q.r),uNotte)*uLuce; // di notte quasi grigie, non azzurre: è vapore al buio
  luce+=uCrep*(1.-uNotte)*mix(vec3(.16,.05,.10),vec3(.95,.34,.10),pow(max(0.,dot(normalize(r.xz+1e-4),normalize(sole.xz+1e-4)))*.5+.5,2.))*mix(.35,1.,q.r)*exp(-el*1.6); luce=mix(luce,basso*1.1,.40*exp(-el*5.));
 c=mix(c,luce,k*.92); if(uCoperto>.001){ vec2 pn=r.xz/(el+.22)*1.5+uTempo*vec2(.012,.006); float n1=rum(pn)*.5+rum(pn*2.3+5.)*.3+rum(pn*5.1+uTempo*.02)*.2; vec3 gr=mix(vec3(.52,.56,.62),vec3(.20,.235,.285),smoothstep(.0,.55,el))*(.62+.76*smoothstep(.25,.75,n1))*uLuce*mix(1.,1.9,uNotte)+uCrep*(1.-uNotte)*vec3(.16,.06,.05)*exp(-el*3.); c=mix(c,gr,smoothstep(0.,1.,uCoperto*1.5-.5*n1)*smoothstep(0.,.55,uCoperto)*.96); } if(r.y<0.) c=mix(basso*vec3(.46,.52,.58),vec3(.13,.15,.11)*uLuce,smoothstep(0.,-.10,r.y)); // sotto l'orizzonte aria di monti lontani: finché un pezzo di terra non è arrivato non si vede un buco bianco
 c=mix(c,mix(vec3(.36,.42,.50),vec3(.23,.29,.38),smoothstep(.0,.55,el))*(.86+.30*k)*uLuce,uVelo*.62*(1.-.35*el)); // sopra i Tumuli il cielo è velato
 if(uNebbia.a>.0001) c=mix(c,uNebbia.rgb,smoothstep(0.,.016,uNebbia.a)*(1.-.62*smoothstep(.02,.75,el)));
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
