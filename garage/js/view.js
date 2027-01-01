// ตัววาดภาพกลาง: เรนเดอร์ แสงฟุ้ง ภาพเบลอตอนเร่ง และปรับความละเอียดให้เครื่องเล่นไหว
import * as THREE from 'three';
import { EffectComposer } from '../lib/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../lib/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../lib/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../lib/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from '../lib/jsm/postprocessing/ShaderPass.js';
import { CLEAN } from './glsl.js';

const FINAL = {
  uniforms: { tDiffuse: { value: null }, blur: { value: 0 }, hurt: { value: 0 }, emp: { value: 0 }, stop: { value: 0 }, flash: { value: 0 }, fc: { value: new THREE.Color('#fff') }, time: { value: 0 }, vig: { value: .28 } },
  vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: CLEAN + `varying vec2 v; uniform sampler2D tDiffuse; uniform float blur,hurt,emp,time,vig,stop,flash; uniform vec3 fc;
  void main(){ vec2 c=v-vec2(.5,.52); float r=length(c); vec2 u=v; if(emp>0.) u.x+=emp*.012*sin(v.y*90.+time*50.)*step(.6,fract(v.y*7.+time*3.)); vec3 q=clean(texture2D(tDiffuse,u).rgb,4.);
   if(blur>.01){ float k=blur*smoothstep(.12,.75,r)*.05; for(int i=1;i<7;i++) q+=clean(texture2D(tDiffuse,u-c*k*float(i)).rgb,4.); q/=7.; }
   if(emp>0.) q=mix(q,vec3(dot(q,vec3(.3,.6,.1)))*vec3(.8,1.,1.15),emp*.6);
   if(stop>0.){ float g=dot(q,vec3(.3,.6,.1)); vec3 z=mix(vec3(.04,.07,.2),vec3(1.,.95,.78),smoothstep(.0,1.,g))*(.35+g); float w=smoothstep(0.,.25,stop*1.35-r); q=mix(q,z,w*.8); q+=vec3(.5,.62,1.)*smoothstep(.05,0.,abs(stop*1.35-r-.06))*step(stop,.98)*.6; }
   q=mix(q,q*.35+fc*.85,flash*smoothstep(.26,.82,r)*.75);
   q*=1.-vig*smoothstep(.35,.95,r); q=mix(q,vec3(.85,.05,.1),hurt*smoothstep(.25,.85,r)*.75); gl_FragColor=vec4(q,1.); }`,
};

export function makeView(canvas, touch) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = false;
  const V = { r, scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(60, 1, .3, 3000), q: 'auto', scale: 1, W: 1, H: 1 };
  const Qs = { low: { pr: 1, msaa: 0, shadow: 1024, bloom: true, low: true }, mid: { pr: 1.5, msaa: 4, shadow: 2048, bloom: true, low: true }, high: { pr: 2, msaa: 4, shadow: 2048, bloom: true, low: false } };
  V.quality = () => Qs[V.q === 'auto' ? (touch ? 'mid' : 'high') : V.q];
  let comp, bloom, final, rp, msaa = -1;
  const make = () => { const q = V.quality(); if (comp) { comp.renderTarget1.dispose(); comp.renderTarget2.dispose(); bloom.dispose(); } msaa = q.msaa; comp = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.msaa })); comp.renderTarget1.samples = 0; /* ฉากวาดลงแผ่นที่สองแผ่นเดียว แผ่นแรกใช้ส่งต่อภาพ ไม่ต้องลบรอยหยัก */ rp = new RenderPass(V.scene, V.cam); bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .5, .5, 1); const hp = bloom.materialHighPassFilter, h0 = hp.fragmentShader; hp.fragmentShader = CLEAN + h0.replace('vec4 texel = texture2D( tDiffuse, vUv );', 'vec4 texel = texture2D( tDiffuse, vUv ); texel.rgb = clean( texel.rgb, 64. );'); if (!hp.fragmentShader.includes('texel.rgb = clean')) throw new Error('bloom guard'); final = new ShaderPass(FINAL); comp.addPass(rp); comp.addPass(bloom); comp.addPass(new OutputPass()); comp.addPass(final); V.final = final.uniforms; };
  V.resize = () => { const W = Math.max(1, innerWidth), H = Math.max(1, innerHeight), q = V.quality(); if (msaa !== q.msaa) make(); V.W = W; V.H = H; let pr = Math.min(devicePixelRatio || 1, q.pr) * V.scale; pr = Math.min(pr, Math.sqrt(3.4e6 / (W * H))); V.pr = pr; r.setPixelRatio(pr); r.setSize(W, H, false); comp.setPixelRatio(pr); comp.setSize(W, H); V.cam.aspect = W / H; V.cam.updateProjectionMatrix(); V.dirty = true; };
  V.show = (scene, o = {}) => { V.scene = scene; rp.scene = scene; r.toneMapping = o.flat ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; r.toneMappingExposure = o.exposure ?? 1; const [a, b, c] = o.bloom || [.2, .4, 1.2]; bloom.strength = a; bloom.radius = b; bloom.threshold = c; bloom.enabled = V.quality().bloom && !V.noBloom; V.final.vig.value = o.vig ?? .28; V.final.blur.value = V.final.hurt.value = V.final.emp.value = V.final.stop.value = V.final.flash.value = 0; };
  V.bloom = (a, b, c) => { bloom.strength = a; bloom.radius = b; bloom.threshold = c; };
  V.setQ = q => { V.q = q; V.scale = 1; V.noBloom = false; V.resize(); };
  // ถ้าภาพช้ากว่าราว 48 เฟรม ลดความละเอียดลงทีละขั้น ดูเฟรมที่ 70 จาก 100 จึงไม่หลงเพราะสะดุดครั้งเดียว
  // ต้องเรียกก่อน V.render เสมอ เพราะเปลี่ยนขนาดแล้วจอถูกล้างเป็นสีดำ
  let L = [], bad = 0;
  V.tune = dt => { if (dt > .25 || L.push(dt) < 50) return; const ms = L.sort((a, b) => a - b)[35] * 1000; L = []; V.ms = ms; if (V.q !== 'auto') return; if (ms > 21) bad++; else bad = 0; if (bad >= 2) { bad = 0; if (V.scale > .52) { V.scale = Math.max(.5, V.scale * (ms > 32 ? .74 : .86)); V.resize(); } else if (!V.noBloom && ms > 30) { V.noBloom = true; bloom.enabled = false; } } };
  V.render = () => { V.dirty = false; rp.camera = V.cam; r.info.reset(); comp.render(); };
  make(); V.resize(); return V;
}
