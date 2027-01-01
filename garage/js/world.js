// ถนน กำแพง เนิน ป้ายเริ่ม ท้องฟ้า และฟังก์ชันกลางที่ทุกสนามใช้ ฉากเฉพาะสนามอยู่ใน scenery.js
import * as THREE from 'three';
import { Kit, G } from './kit.js';
import { MATS } from './car.js';
import { SCENES } from './scenery.js';
import { safe } from './glsl.js';

export const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; };
export const fbm = (x, y, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s; };

export function canvasTex(w, h, draw, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = o.aniso ?? 8; if (!o.linear) t.colorSpace = THREE.SRGBColorSpace; return t; }

// กลุ่มจุดซ้ำ ๆ: รับกลุ่มเมชจาก Kit กับรายการ [x,y,z,หมุนy,ขนาด,(สีคูณ)]
export function scatter(proto, list, o = {}) {
  const g = new THREE.Group(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  if (!list.length) return g;
  // แบ่งเป็นโซน ของที่อยู่นอกจอจะได้ไม่ต้องวาด
  if (list.length > 24 && !o.whole) { const Z = new Map(); for (const a of list) { const k = Math.floor(a[0] / 210) + ',' + Math.floor(a[2] / 210); if (!Z.has(k)) Z.set(k, []); Z.get(k).push(a); } for (const L of Z.values()) g.add(scatter(proto, L, { ...o, whole: true })); return g; }
  proto.traverse(ch => {
    if (!ch.isMesh) return; const im = new THREE.InstancedMesh(ch.geometry, ch.material, list.length); im.castShadow = o.shadow !== false && ch.castShadow; im.receiveShadow = o.receive !== false && ch.receiveShadow;
    list.forEach((a, i) => { const k = a[4] ?? 1; e.set(a[6] || 0, a[3] || 0, a[7] || 0); q.setFromEuler(e); if (Array.isArray(k)) s.set(...k); else s.setScalar(k); m.compose(p.set(a[0], a[1], a[2]), q, s); im.setMatrixAt(i, m); if (a[5]) im.setColorAt(i, new THREE.Color(a[5])); }); im.computeBoundingSphere(); g.add(im);
  }); return g;
}
export const proto = (fn, colors) => { const k = new Kit(colors); fn(k); return k.build(MATS); };

// จุดบนหน้าตัดถนนที่ตัวอย่าง i เยื้อง d สูงจากผิว h
export function cross(T, i, d, h, out, up = false) { const n = T.n; i = (i % n + n) % n; const b = T.bank[i]; out[0] = T.px[i] - T.tz[i] * d; out[1] = T.py[i] - d * b + h; out[2] = T.pz[i] + T.tx[i] * d; return out; }
// แถบยาวตลอดสนาม lines(i) คืน [[d,h],[d,h],...] uvs = ค่า u ของแต่ละเส้น
export function ribbon(T, lines, us, vScale, o = {}) {
  const pos = [], uv = [], idx = [], n = T.n, k = us.length, p = [0, 0, 0], from = o.from ?? 0, to = o.to ?? n, step = o.step ?? 1; let r = 0;
  for (let i = from; i <= to; i += step) { const L = lines(i % n, i), ok = !!L; for (let j = 0; j < k; j++) { const q = L ? L[j] : [0, -50]; cross(T, i, q[0], q[1], p); pos.push(p[0], p[1], p[2]); uv.push(us[j], i * T.ds * vScale); } if (r > 0 && ok && o.prev !== false) for (let j = 0; j < k - 1; j++) { const a = (r - 1) * k + j, b = a + 1, c = a + k, d = b + k; idx.push(a, b, c, b, d, c); } r++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (to - from === n) { const N = g.attributes.normal, last = (r - 1) * k; for (let j = 0; j < k; j++) { const x = N.getX(j) + N.getX(last + j), y = N.getY(j) + N.getY(last + j), z = N.getZ(j) + N.getZ(last + j), l = Math.hypot(x, y, z) || 1; N.setXYZ(j, x / l, y / l, z / l); N.setXYZ(last + j, x / l, y / l, z / l); } }
  return g;
}

export const SKY = `
varying vec3 vD; uniform vec3 top, mid, low, sunC, cloudC; uniform vec3 sunD; uniform float sunS, stars, cloud, cloudH, time;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
void main(){ vec3 d=normalize(vD); float y=d.y; vec3 c=mix(low,mid,smoothstep(-.02,.22,y)); c=mix(c,top,smoothstep(.12,.75,y)); float s=max(0.,dot(d,normalize(sunD)));
 c+=sunC*(pow(s,8.)*.18+pow(s,64.)*.35)*min(1.,sunS); c+=sunC*smoothstep(1.-.0009*sunS-.0004,1.-.0007*sunS,s)*(sunS>3.?1.7:9.);
 if(stars>0.&&y>0.){vec2 q=d.xz/(y+.35)*90.;vec2 i=floor(q);float r=h(i);vec2 f=fract(q)-.5;c+=stars*step(.985,r)*smoothstep(.22,.0,length(f))*(.5+.5*sin(time*2.+r*900.))*smoothstep(.05,.4,y);}
 if(cloud>0.&&y>.01){vec2 q=d.xz/(y+.16)*cloudH;float k=fb(q+time*.004);k=smoothstep(1.-cloud,1.25-cloud*.6,k+.25*fb(q*3.));float l=fb(q+normalize(sunD).xz*.22);c=mix(c,cloudC*(1.12-.42*l)+sunC*pow(s,6.)*.35,k*smoothstep(.01,.16,y)*.92);}
 gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export function makeSky(u) {
  const c = x => new THREE.Color(x), U = { top: { value: c(u.top) }, mid: { value: c(u.mid) }, low: { value: c(u.low) }, sunC: { value: c(u.sunC).multiplyScalar(u.sunK ?? 1) }, cloudC: { value: c(u.cloudC || '#fff') }, sunD: { value: new THREE.Vector3(...u.sun) }, sunS: { value: u.sunS ?? 1 }, stars: { value: u.stars || 0 }, cloud: { value: u.cloud || 0 }, cloudH: { value: u.cloudH || 1.3 }, time: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 32), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vD; void main(){vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: safe(SKY), side: THREE.BackSide, depthWrite: false, fog: false }));
  m.renderOrder = -10; m.frustumCulled = false; m.userData.sky = U; return m;
}

// พื้นดินที่ปรับระดับเข้าหาถนนเอง base(x,z) = ความสูงปกติ
export function terrain(T, base, o) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < T.n; i++) { x0 = Math.min(x0, T.px[i]); x1 = Math.max(x1, T.px[i]); z0 = Math.min(z0, T.pz[i]); z1 = Math.max(z1, T.pz[i]); }
  const M = o.margin ?? 170, C = o.cell ?? 6; x0 -= M; x1 += M; z0 -= M; z1 += M; const nx = Math.ceil((x1 - x0) / C), nz = Math.ceil((z1 - z0) / C), pos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array(pos.length), D = new Float32Array((nx + 1) * (nz + 1)), uv = new Float32Array((nx + 1) * (nz + 1) * 2), idx = [], c = new THREE.Color();
  const H = (x, z) => {
    let b = 1e9, bi = 0, bb = 1e9, bj = 0; for (let i = 0; i < T.n; i += 2) { const q = (T.px[i] - x) ** 2 + (T.pz[i] - z) ** 2; if (T.br[i]) { if (q < bb) { bb = q; bj = i; } } else if (q < b) { b = q; bi = i; } }
    b = Math.sqrt(b); bb = Math.sqrt(bb); const W = T.hw[bi] + T.sh[bi] + 1.2, d = (x - T.px[bi]) * -T.tz[bi] + (z - T.pz[bi]) * T.tx[bi], road = T.py[bi] - Math.max(-W, Math.min(W, d)) * T.bank[bi] - .38 - (b < W ? .25 : 0), far = base(x, z, b);
    let y = b < W ? road : road + (far - road) * smooth(0, o.blend ?? 34, b - W); if (bb < T.hw[bj] + 9) y = Math.min(y, T.py[bj] - (o.under ?? 5)); return [y, Math.min(b - W, bb)];
  };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const k = j * (nx + 1) + i, x = x0 + i * C, z = z0 + j * C, [y, d] = H(x, z); pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9; D[k] = d; }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, q = a + nx + 1, d = q + 1; if ((i + j) % 2) idx.push(a, q, b, b, q, d); else idx.push(a, q, d, a, d, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const N = g.attributes.normal;
  for (let k = 0; k < D.length; k++) { o.color(c, pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2], N.getY(k), D[k]); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? .95, metalness: 0, map: grain(), flatShading: !!o.flat })); m.receiveShadow = true;
  m.userData.at = (x, z) => { const fx = (x - x0) / C, fz = (z - z0) / C, i = Math.max(0, Math.min(nx - 1, Math.floor(fx))), j = Math.max(0, Math.min(nz - 1, Math.floor(fz))), u = fx - i, v = fz - j, k = j * (nx + 1) + i, y = a => pos[a * 3 + 1]; return (y(k) * (1 - u) + y(k + 1) * u) * (1 - v) + (y(k + nx + 1) * (1 - u) + y(k + nx + 2) * u) * v; };
  m.userData.box = [x0, x1, z0, z1]; return m;
}
let _g; const grain = () => _g ||= canvasTex(256, 256, (x, w, h) => { const d = x.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = 205 + Math.random() * 50; d.data.set([v, v, v, 255], i * 4); } x.putImageData(d, 0, 0); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? 0 : 255},${Math.random() < .5 ? 0 : 255},0,.03)`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 18, 0, 7); x.fill(); } });

// ระยะห่างจากถนนที่ใกล้สุด (ใช้วางของไม่ให้ทับทาง)
export function clearOf(T, x, z, r) { for (let i = 0; i < T.n; i += 2) if ((T.px[i] - x) ** 2 + (T.pz[i] - z) ** 2 < (T.hw[i] + T.sh[i] + r) ** 2) return false; return true; }

const CHEV = `varying vec2 vU; uniform float time; uniform vec3 a,b; void main(){ float x=abs(vU.x-.5)*2.; float s=fract(vU.y*3.+x*.55-time*1.6); float m=smoothstep(.42,.5,s)*smoothstep(.96,.88,s); float e=smoothstep(.9,.97,x); vec3 c=mix(a*.35,b,m); c=mix(c,b,e); gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export const glowMat = (frag, U, o = {}) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: safe('varying vec2 vU; varying vec3 vN, vV, vP; void main(){vU=uv; vP=position; vec4 w=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-w.xyz); gl_Position=projectionMatrix*w;}'), fragmentShader: safe(frag), ...o });

export function buildWorld(T, renderer, Q) {
  const id = T.def.id, S = SCENES[id], root = new THREE.Group(), tick = [], W = { root, tick, T, S, Q, time: { value: 0 } };
  const ctx = { T, root, tick, Q, time: W.time, W };
  // ถนน
  const R = S.road(ctx), hw = i => T.hw[i], add = (g, m, sh = true) => { const x = new THREE.Mesh(g, m); x.receiveShadow = true; x.castShadow = sh; root.add(x); return x; };
  const seg = [0, .125, .25, .375, .5, .625, .75, .875, 1];
  add(ribbon(T, i => seg.map(u => [-hw(i) + u * 2 * hw(i), .01]), seg, 1 / 24), R.surface, false);
  const cw = 1.0; // ขอบทาง
  add(ribbon(T, i => T.sh[i] > 1.4 ? [[hw(i), .015], [hw(i) + cw * .5, .1], [hw(i) + cw, .0]] : [[hw(i), .01], [hw(i) + T.sh[i] * .5, .01], [hw(i) + T.sh[i], .01]], [0, .5, 1], 1 / 6), R.curb, false);
  add(ribbon(T, i => T.sh[i] > 1.4 ? [[-hw(i) - cw, .0], [-hw(i) - cw * .5, .1], [-hw(i), .015]] : [[-hw(i) - T.sh[i], .01], [-hw(i) - T.sh[i] * .5, .01], [-hw(i), .01]], [0, .5, 1], 1 / 6), R.curb, false);
  if (R.shoulder) for (const s of [1, -1]) add(ribbon(T, i => { const a = [hw(i) + .9, -.02], b = [hw(i) + T.sh[i] + 1.6, -.14]; if (T.sh[i] <= 1.4) { a[0] = b[0] = hw(i) + T.sh[i]; } return s > 0 ? [a, b] : [[-b[0], b[1]], [-a[0], a[1]]]; }, s > 0 ? [0, 1] : [1, 0], 1 / 10), R.shoulder, false);
  // กำแพงสองข้าง
  const wh = R.wallH ?? .9, wt = R.wallT ?? .35, wd = i => hw(i) + T.sh[i];
  if (R.wall) { add(ribbon(T, i => [[wd(i), -.1], [wd(i) + .06, wh], [wd(i) + wt, wh], [wd(i) + wt + .05, R.skirt ? -R.skirt : -.6]], [0, .45, .55, 1], 1 / 8), R.wall); add(ribbon(T, i => [[-wd(i) - wt - .05, R.skirt ? -R.skirt : -.6], [-wd(i) - wt, wh], [-wd(i) - .06, wh], [-wd(i), -.1]], [1, .55, .45, 0], 1 / 8), R.wall); }
  // ใต้สะพาน
  if (R.under) { const g = ribbon(T, i => T.br[i] ? [[wd(i) + wt, -R.skirt], [wd(i) * .55, -R.skirt - 1.1], [-wd(i) * .55, -R.skirt - 1.1], [-wd(i) - wt, -R.skirt]] : null, [0, .3, .7, 1], 1 / 12); add(g, R.under); }
  // เนินกระโดด
  for (const r of T.ramps) { const pos = [], uv = [], idx = [], N = 10; for (let k = 0; k <= N; k++) { const s = r.s + r.len * k / N; for (const d of [-r.hw, r.hw]) { const p = T.at(s, r.lat + d); pos.push(p.x, T.height(s, r.lat + d, 1) + r.h * (k / N) ** 1.35 + .04, p.z); uv.push(d < 0 ? 0 : 1, k / N * 1.4); } if (k < N) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const b = pos.length / 3; for (let k = 0; k <= N; k++) { const s = r.s + r.len * k / N; for (const d of [-r.hw, r.hw]) { const p = T.at(s, r.lat + d); pos.push(p.x, T.height(s, r.lat + d, 1) - .2, p.z); uv.push(0, 0); } if (k < N) { const a = k * 2; idx.push(a, a + 2, b + a, a + 2, b + a + 2, b + a, a + 1, b + a + 1, a + 3, a + 3, b + a + 1, b + a + 3); } } const e = N * 2; idx.push(e, e + 1, b + e, e + 1, b + e + 1, b + e); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = add(g, R.ramp || rampMat()); m.material.side = THREE.DoubleSide; }
  // แผ่นเร่ง
  const bu = { time: W.time, a: { value: new THREE.Color(S.boost[0]) }, b: { value: new THREE.Color(S.boost[1]).multiplyScalar(2.4) } }, bm = glowMat(CHEV, bu);
  for (const b of T.boosts) { const pos = [], uv = [], idx = []; for (let k = 0; k <= 5; k++) { const s = b.s + b.len * k / 5; for (const d of [-b.hw, b.hw]) { const p = T.at(s, b.lat + d); pos.push(p.x, T.height(s, b.lat + d, 1) + .07, p.z); uv.push(d < 0 ? 0 : 1, k / 5); } if (k < 5) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); root.add(new THREE.Mesh(g, bm)); }
  // เส้นเริ่มและซุ้ม
  { const p0 = T.at(0, 0), hwi = T.hw[0], ck = canvasTex(256, 64, (x, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#0c0d14' : '#fff'; x.fillRect(i * 16, j * 16, 16, 16); } }); const m = new THREE.Mesh(new THREE.PlaneGeometry(hwi * 2, 4.4), new THREE.MeshStandardMaterial({ map: ck, roughness: .5 })); m.rotation.set(-Math.PI / 2, 0, p0.yaw, 'YXZ'); m.rotation.set(-Math.PI / 2, 0, 0); const h = new THREE.Group(); h.position.set(p0.x, p0.y + .05, p0.z); h.rotation.y = p0.yaw; m.receiveShadow = true; h.add(m);
    const sp = hwi + T.sh[0] + .9, gate = proto(k => { for (const s of [1, -1]) k.add('paint', G.box(1.1, 9.4, 1.1, .16), S.gate[0], { p: [s * sp, 4.4, 0] }).add('mech', G.box(1.5, .7, 1.5, .1), '#2a2d37', { p: [s * sp, .2, 0] }).add('glow', G.box(.12, 7.4, .12, .03), S.gate[2], { p: [s * (sp - .58), 4.4, -.5], k: 2 }).add('glow', G.box(.12, 7.4, .12, .03), S.gate[2], { p: [s * (sp - .58), 4.4, .5], k: 2 }); k.add('paint', G.box(sp * 2 + 2.2, 2.5, 1.2, .2), S.gate[1], { p: [0, 9.2, 0] }); }); h.add(gate);
    const tx = canvasTex(1024, 128, (x, w, hh) => { x.fillStyle = S.gate[1]; x.fillRect(0, 0, w, hh); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#0c0d14' : '#fff'; x.fillRect(i * 32, j * 32, 32, 32); x.fillRect(w - 32 - i * 32, j * 32, 32, 32); } x.fillStyle = S.gate[3]; x.font = 'italic 800 92px K2D, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('อู่ซิ่งยิงแหลก', w / 2, hh / 2 + 8); }); for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(sp * 2 - .8, (sp * 2 - .8) / 8 * .84), new THREE.MeshBasicMaterial({ map: tx })); b.position.set(0, 9.2, s * .63); if (s < 0) b.rotation.y = Math.PI; h.add(b); }
    const lamp = new THREE.Group(), L = []; for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(G.ball(.62, 20, 14), new THREE.MeshBasicMaterial({ color: '#2a0a0e' })); b.position.set((i - 1) * 1.9, 7.2, -.4); lamp.add(b); L.push(b); } lamp.add(proto(k => k.add('plast', G.box(6.2, 1.7, .5, .3), '#101219', { p: [0, 7.2, 0] }))); h.add(lamp); W.lamps = n => L.forEach((b, i) => b.material.color.set(n < 0 ? '#30ff7a' : i < n ? '#ff2030' : '#2a0a0e').multiplyScalar(n < 0 || i < n ? 2.4 : 1)); root.add(h); }
  // กล่องพลังงาน
  { const mk = (c1, icon) => { const tex = canvasTex(128, 128, (x) => { x.fillStyle = c1; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#fff'; x.lineWidth = 9; x.strokeRect(9, 9, 110, 110); x.fillStyle = '#fff'; x.beginPath(); if (icon === 'zap') { x.moveTo(74, 20); x.lineTo(34, 72); x.lineTo(60, 72); x.lineTo(52, 108); x.lineTo(94, 54); x.lineTo(67, 54); } else { x.rect(52, 28, 24, 72); x.rect(28, 52, 72, 24); } x.fill(); }); return new THREE.MeshStandardMaterial({ map: tex, emissive: '#fff', emissiveMap: tex, emissiveIntensity: S.night ? .85 : .35, roughness: .3 }); }; const g = G.box(1.7, 1.7, 1.7, .22); { const N = g.attributes.normal, P = g.attributes.position, U = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { const ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i)); const [a, b] = az >= ax && az >= ay ? [P.getX(i), P.getY(i)] : ax >= ay ? [P.getZ(i), P.getY(i)] : [P.getX(i), P.getZ(i)]; U[i * 2] = a / 1.7 + .5; U[i * 2 + 1] = b / 1.7 + .5; } g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); }
    W.crates = {}; for (const [k, c] of [['zap', '#ffb400'], ['fix', '#f0324b']]) { const im = new THREE.InstancedMesh(g, mk(c, k), 60); im.castShadow = true; im.frustumCulled = false; root.add(im); W.crates[k] = im; } const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(); W.syncCrates = (list, t) => { const n = { zap: 0, fix: 0 }; for (const c of list) { const k = c.off > 0 ? 0 : 1; e.set(.35, t * 1.7 + c.s, 0); q.setFromEuler(e); m.compose(p.set(c.x, c.y + 1.35 + Math.sin(t * 2.4 + c.d) * .16, c.z), q, s.setScalar(k || .0001)); W.crates[c.kind].setMatrixAt(n[c.kind]++, m); } for (const k in n) { W.crates[k].count = n[k]; W.crates[k].instanceMatrix.needsUpdate = true; } }; }
  // ท้องฟ้า แสง หมอก
  W.sky = makeSky(S.sky); root.add(W.sky); W.fog = new THREE.FogExp2(S.fog[0], S.fog[1]);
  const sun = new THREE.DirectionalLight(S.light[0], S.light[1]); W.sunDir = new THREE.Vector3(...(S.lightDir || S.sky.sun)).normalize(); sun.castShadow = Q.shadow > 0; if (Q.shadow) { sun.shadow.mapSize.set(Q.shadow, Q.shadow); const c = sun.shadow.camera; c.left = c.bottom = -52; c.right = c.top = 52; c.near = 1; c.far = 260; sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; } root.add(sun, sun.target); W.sun = sun; root.add(new THREE.HemisphereLight(S.hemi[0], S.hemi[1], S.hemi[2]));
  S.build(ctx);
  W.update = (dt, cam, focus) => { W.time.value += dt; const t = W.time.value; W.sky.position.copy(cam); W.sky.userData.sky.time.value = t; const f = focus || cam; const gs = 104 / (Q.shadow || 1024) * 4; sun.target.position.set(Math.round(f.x / gs) * gs, f.y, Math.round(f.z / gs) * gs); sun.position.copy(sun.target.position).addScaledVector(W.sunDir, 130); for (const k of tick) k(t, dt, cam); };
  W.makeEnv = scene => { const pm = new THREE.PMREMGenerator(renderer), p = T.at(S.envAt ?? 30, 0), f = scene.fog; scene.fog = null; W.sky.position.set(p.x, p.y, p.z); const rt = pm.fromScene(scene, .015, .5, 2500, { size: 256, position: new THREE.Vector3(p.x, p.y + 7, p.z) }); scene.fog = f; pm.dispose(); W.env = rt; return rt.texture; };
  W.dispose = () => { root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && !Object.values(MATS).includes(o.material)) { for (const k of ['map', 'emissiveMap', 'normalMap', 'roughnessMap']) o.material[k]?.dispose?.(); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); }); W.env?.dispose(); };
  return W;
}
const rampMat = () => new THREE.MeshStandardMaterial({ roughness: .5, map: canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#ffc400'; x.fillRect(0, 0, w, h); x.fillStyle = '#15161f'; for (let i = -1; i < 3; i++) { x.beginPath(); const y = i * 128 + 40; x.moveTo(0, y + 64); x.lineTo(128, y); x.lineTo(256, y + 64); x.lineTo(256, y + 118); x.lineTo(128, y + 54); x.lineTo(0, y + 118); x.fill(); } }) });
