// ฉากอู่: แท่นหมุน รถที่กำลังแต่ง และรูปชิ้นส่วนสำหรับแผงพลาสติก
import * as THREE from 'three';
import { HEADS, CABS, TAILS, WHEELS, LIFTS, PARTS, PRESETS, POWERS, byId, frameOf, layoutOf } from './data.js';
import { G, Kit } from './kit.js';
import { MATS, buildCar, buildWheel, buildPart, assemble, poseCar } from './car.js';
import { canvasTex } from './world.js';
import { FX, shieldMat } from './fx.js';
import { Spectacle } from './spectacle.js';

const PI = Math.PI;
const studio = (bg, k = 1) => { const s = new THREE.Scene(); s.background = new THREE.Color(bg); const box = (x, y, z, w, h, d, c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); s.add(m); }; box(0, 9, 0, 9, .2, 5, '#fff', 7 * k); box(-9, 4, 3, .2, 5, 9, '#fff', 3.4 * k); box(9, 4, -2, .2, 5, 7, '#ffeec0', 2.6 * k); box(0, 3, 10, 12, 3, .2, '#fff', 2.2 * k); box(0, -3, 0, 40, .2, 40, '#e8c46a', .7); return s; };

export function makeGarage(V) {
  const sc = new THREE.Scene(), pm = new THREE.PMREMGenerator(V.r), env = pm.fromScene(studio('#b9a888', .82), .03).texture; sc.environment = env; sc.environmentIntensity = .62; sc.background = new THREE.Color('#ffc400');
  const sun = new THREE.DirectionalLight('#fffaf0', 1.75); sun.position.set(5, 11, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 5; sc.add(sun);
  // พื้นแผ่นรองตัดสีเหลือง
  const mat = canvasTex(2048, 2048, (x, w, h) => { x.fillStyle = '#ffc400'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i <= 32; i++) { x.lineWidth = i % 4 ? 1.5 : 4; const p = i * 64; x.beginPath(); x.moveTo(p, 0); x.lineTo(p, h); x.moveTo(0, p); x.lineTo(w, p); x.stroke(); } const g = x.createRadialGradient(w / 2, h / 2, w * .16, w / 2, h / 2, w * .5); g.addColorStop(0, 'rgba(255,196,0,0)'); g.addColorStop(1, 'rgba(255,196,0,1)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), new THREE.MeshBasicMaterial({ map: mat, toneMapped: false })); fl.rotation.x = -PI / 2; fl.position.y = -.17; sc.add(fl); const sh = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), new THREE.ShadowMaterial({ opacity: .22, color: '#7a4a00' })); sh.rotation.x = -PI / 2; sh.position.y = -.166; sh.receiveShadow = true; sc.add(sh);
  const table = new THREE.Group(); sc.add(table);
  const top = canvasTex(1024, 1024, (x, w) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, w); x.translate(w / 2, w / 2); x.strokeStyle = x.fillStyle = '#1b1f3b'; for (let i = 0; i < 72; i++) { x.save(); x.rotate(i / 72 * PI * 2); x.fillRect(-(i % 6 ? 1.5 : 4), -500, i % 6 ? 3 : 8, i % 6 ? 16 : 30); x.restore(); } x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 440, 0, 7); x.stroke(); x.font = 'italic 800 46px K2D, sans-serif'; x.textAlign = 'center'; const t = 'อู่ซิ่งยิงแหลก'; for (let q = 0; q < 4; q++) { x.save(); x.rotate(q * PI / 2 + PI / 4); x.translate(0, -384); x.rotate(PI); x.fillText(t, 0, 0); x.restore(); } x.fillStyle = '#f0324b'; x.beginPath(); x.moveTo(0, 350); x.lineTo(-24, 312); x.lineTo(24, 312); x.fill(); });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.95, 3.95, .16, 72), [new THREE.MeshStandardMaterial({ color: '#1b1f3b', roughness: .4 }), new THREE.MeshStandardMaterial({ map: top, roughness: .35 }), new THREE.MeshStandardMaterial({ color: '#1b1f3b' })]); disc.position.y = -.085; disc.receiveShadow = disc.castShadow = true; table.add(disc); top.center.set(.5, .5); top.rotation = 0;
  const O = { sc, rig: null, yaw: .62, pitch: .24, tyaw: .62, tp: .24, drag: false, idle: 0, anim: null, open: 0, dist: 1 }, v = new THREE.Vector3();
  let holder = new THREE.Group(); table.add(holder);
  // อะไรเปลี่ยนก็ให้ชิ้นนั้นลอยเข้ามาล็อก
  O.set = (d, changed) => {
    if (O.rig) { holder.remove(O.rig.root); O.rig.dispose(); } const rig = O.rig = buildCar(d); holder.add(rig.root); O.design = d; let set = null;
    if (changed !== 'all') { set = new Set(); const f = frameOf(d); for (const k of changed || []) { if (rig.mods[k]) set.add(rig.mods[k]); if (rig.slots[k]) set.add(rig.slots[k].g); if (k === 'wf' || k === 'head') rig.wheels.filter(w => w.front).forEach(w => set.add(w.g)); if (k === 'wr' || k === 'tail') rig.wheels.filter(w => !w.front).forEach(w => set.add(w.g)); if (k === 'tail' && rig.wing) set.add(rig.wing.g); if (k === 'cab') rig.panels.forEach(p => set.add(p.g)); if (k === 'lift') rig.wheels.forEach(w => set.add(w.g)); void f; } }
    O.anim = changed === 'all' || set.size ? { t: 0, set, n: 0, dur: changed === 'all' ? 1.9 : .5 } : null; if (O.anim) step(0);
  };
  const back = t => 1 + 2.6 * (t - 1) ** 3 + 1.6 * (t - 1) ** 2;
  function step(dt) { const a = O.anim, r = O.rig; if (!a) return; a.t += dt / a.dur; if (!a.set) { const n = assemble(r, Math.min(1, a.t)); if (n > a.n) { a.n = n; O.onSnap?.(); } } else { const k = Math.min(1, a.t), e = back(k); for (const p of r.pieces) if (a.set.has(p.o)) { p.o.position.copy(p.home).addScaledVector(p.from, (1 - e) * .6); p.o.scale.setScalar(.4 + .6 * Math.min(1, k * 2)); } if (k > .72 && !a.n) { a.n = 1; O.onSnap?.(); } } if (a.t >= 1) { if (a.set) for (const p of r.pieces) { p.o.position.copy(p.home); p.o.scale.setScalar(1); } else assemble(r, 2); O.anim = null; } }
  O.look = (yaw, pitch = .24) => { let d = yaw - O.tyaw; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; O.tyaw += d; O.tp = pitch; O.idle = 0; };
  O.update = (dt, free, still) => {
    O.idle += dt; if (!O.drag && O.idle > 7 && !still) O.tyaw += dt * .16; const e = 1 - Math.exp(-dt * (O.drag ? 22 : 6)); O.yaw += (O.tyaw - O.yaw) * e; O.pitch += (O.tp - O.pitch) * e; step(dt);
    const c = V.cam, asp = free.w / free.h, D = Math.max(2.35, 4.15 / asp) / Math.tan(.33) * V.H / free.h * O.dist * (O.zoom || 1); c.fov = 37.8; c.aspect = V.W / V.H; c.near = .5; c.far = 200; const p = O.pitch; c.position.set(Math.sin(O.yaw) * Math.cos(p) * D, .5 + Math.sin(p) * D, Math.cos(O.yaw) * Math.cos(p) * D); c.lookAt(0, V.W > V.H ? .36 : .8, 0); c.setViewOffset(V.W, V.H, V.W / 2 - (free.x + free.w / 2), V.H / 2 - (free.y + free.h / 2), V.W, V.H); c.updateMatrixWorld();
    stage(dt); O.zoom = (O.zoom || 1) + ((st && st.on && st.t < st.dur ? { naga: 1.75, storm: 1.85, hole: 1.75, meteor: 1.45, slam: 1.4, yak: 1.55, train: 1.4, emp: 1.4, time: 1.4, lotus: 1.35, wings: 1.45 }[st.id] || 1.25 : 1) - (O.zoom || 1)) * (1 - Math.exp(-dt * 5));
    if (O.open > 0) O.open -= dt; if (O.rig) poseCar(O.rig, { spin: O.anim && !O.anim.set ? 0 : 1.6, steer: Math.sin(performance.now() / 1700) * .35, open: O.open > 0 ? 1 : 0, bounce: O.open > 0 ? .08 : 0 }, dt);
  };
  // ลองท่าบนแท่น: หรี่ไฟทั้งอู่แล้วปล่อยท่าจริงแบบย่อส่วน
  let st = null, night = 0; const Y0 = new THREE.Color('#ffc400'), N0 = new THREE.Color('#0d1030'), W0 = new THREE.Color('#fff'), D0 = new THREE.Color('#1a1c4e');
  const DUR = { over: 3, slam: 1.05, meteor: 2.6, naga: 3.2, nitro: 2.4, warp: 1.5, train: 2.8, wings: 3.2, shield: 2.8, yak: 3.4, drone: 3.4, lotus: 2.8, emp: 1.4, hole: 3.2, storm: 3.4, time: 2.3 };
  O.demo = id => {
    if (!st) { const time = { value: 0 }, T = { at: (s, d, o) => { if (st.id === 'naga') { const a = s / 6.4, r = 6.4 - d; return Object.assign(o, { x: Math.sin(a) * r, y: 0, z: Math.cos(a) * r, yaw: a + PI / 2 }); } return Object.assign(o, { x: -d, y: 0, z: s - st.c.s, yaw: 0 }); } }; st = { time, cars: {}, fields: [], T }; st.fx = new FX(sc, T, { cars: [] }); st.sp = new Spectacle(sc, T, st.fx, time, { small: true }); st.sh = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 4), shieldMat(time)); st.sh.scale.set(2.5, 1.9, 3.5); st.sh.position.y = 1; st.sh.visible = false; sc.add(st.sh); }
    st.sp.clear(); st.fx.P.length = 0; const p = byId(POWERS, id), c = st.cars[id] || { id: 0, power: p, x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, d: 0, gauge: 0 }; Object.assign(st, { id, c, t: 0, dur: DUR[id], hit: 0, n: 0, fields: [], w: { c, X: 0, Y: 0, Z: 0, yaw: 0, quiet: 1, dead: 0 }, on: 1 }); Object.assign(c, { s: 0, y: 0, z: 0 }); if (!st.cars[id]) { st.cars[id] = c; st.sp.prep([c]); }
    const k = { over: 'over', nitro: 'ram', train: 'train', wings: 'wings', shield: 'shield', yak: 'yak', drone: 'drone', lotus: 'heal' }[id]; if (k) c[k] = st.dur; if (id === 'over') O.open = st.dur; const F = o => { st.fields.push({ id: ++st.n + performance.now(), age: 0, s: 0, d: 0, v: 0, x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, yaw: 0, ...o }); }; st.F = F;
    if (id === 'naga') F({ type: 'naga', s: 0, v: 17, life: st.dur }); if (id === 'hole') F({ type: 'hole', r: 24, life: st.dur, x: -Math.sin(O.yaw) * 3.4 - Math.cos(O.yaw) * 3.6, z: -Math.cos(O.yaw) * 3.4 + Math.sin(O.yaw) * 3.6 }); if (id === 'storm') F({ type: 'storm', life: st.dur }); if (id === 'warp') st.sp.warp([0, 0, 4], [0, 0, -4], 0); st.sp.cast(c, id); O.idle = 0;
  };
  function stage(dt) {
    const on = st && st.on && st.t < st.dur; night = Math.min(1, Math.max(0, night + (on ? dt * 5 : -dt * 2.2))); if (!st || (!on && night <= 0 && !st.on)) return; if (!on && night <= 0) { st.on = 0; st.sp.clear(); }
    st.t += dt; st.time.value += dt; const c = st.c, t = st.t, id = st.id; for (const k of ['over', 'ram', 'train', 'wings', 'shield', 'yak', 'drone', 'heal']) if (c[k] > 0) c[k] -= dt; c.s += dt * 34; const h = holder.position; let y = 0, z = 0, sc1 = 1;
    if (id === 'slam') { y = Math.max(0, 4.6 * t - 5.2 * t * t) * 1.9; if (y <= 0 && t > .5 && !st.hit) { st.hit = 1; st.sp.slam(0, 0, 0); st.fx.sparks(0, .3, 0, 40, '#ffcf7a', 11); } } if (id === 'wings') y = .95 * Math.min(1, t * 2.4) * Math.min(1, Math.max(0, (st.dur - t) * 2)) + Math.sin(t * 3) * .1 * (t < st.dur ? 1 : 0); if (id === 'warp') { if (t < .35) { z = 4 * (t / .35) ** 2; sc1 = 1 - (t / .35) ** 3; } else if (t < .75) { const u = (t - .35) / .4; z = -4 * (1 - u) ** 2; sc1 = Math.min(1, u * 2.4); } }
    if (id === 'meteor' && t < 1.9 && t > st.n * .24) { const a = st.n * 2.4 + O.yaw, r = 2.7 + (st.n % 3) * .9; st.F({ type: 'meteor', r: 6.4, life: .8, x: Math.sin(a) * r, px: Math.sin(a) * r, z: Math.cos(a) * r, pz: Math.cos(a) * r }); } if (id === 'yak' && t > .7 + st.hit * 1.05 && st.hit < 3) { st.hit++; const a = O.yaw + (st.hit - 2) * .9; st.sp.yakHit(c, { x: Math.sin(a) * 5, z: Math.cos(a) * 5 }); } if (id === 'drone' && t > .5 + st.hit * .3 && t < st.dur - .3) { st.hit++; const a = st.hit * 2.1; st.sp.droneFire(c, Math.sin(a) * 5, .3, Math.cos(a) * 5); } if (id === 'emp' && t > .15 + st.hit * .2 && st.hit < 5) { const a = O.yaw + PI + (st.hit++ - 2) * .7; st.sp.strike(Math.sin(a) * 4.6, 0, Math.cos(a) * 4.6, '#9fe8ff', 9); }
    for (const f of st.fields) { f.age += dt; f.life -= dt; if (f.type === 'naga') f.s += f.v * dt; if (f.type === 'storm') { const a = O.yaw + PI + Math.sin(t * 1.3) * 1.1; f.x = f.px = Math.sin(a) * 4.4; f.z = f.pz = Math.cos(a) * 4.4; } if (f.type === 'hole') { f.px = f.x; f.pz = f.z; } if (f.life <= 0 && f.type === 'meteor') st.fx.boom(f.x, .1, f.z, 2.3); } st.fields = st.fields.filter(f => f.life > 0);
    h.set(0, y, z); holder.scale.setScalar(Math.max(.01, sc1)); st.w.Y = y; st.w.Z = z; c.y = y; st.sh.visible = id === 'shield' && c.shield > 0; st.sp.update(dt, st.time.value, [st.w], st.fields, V.cam, 1); st.fx.update(dt, V.cam);
    const e = night * night * (3 - 2 * night); sc.background.copy(Y0).lerp(N0, e); fl.material.color.copy(W0).lerp(D0, e); sun.intensity = 1.75 - 1.1 * e; sc.environmentIntensity = .62 - .32 * e; V.bloom(.12 + .4 * e, .3 + .25 * e, 1.6 - .7 * e); document.body.classList.toggle('night', night > .5);
  }
  O.calm = () => { if (st) st.t = Math.max(st.t, st.dur); };
  // ตำแหน่งบนจอของจุดติดตั้งหรือข้อต่อ
  O.spots = () => { const d = O.design, lay = layoutOf(d), y = lay.y, f = lay.wheels.find(w => w.front && w.x >= 0), b = lay.wheels.find(w => !w.front && w.x >= 0); const P = { ...lay.slots, head: [0, .8 + y, 1.9], cab: [0, (lay.slots.roof[1] - .1), .1], tail_: [0, .9 + y, -1.7], wf: [f.x + (f.x ? .3 : 0), f.r, f.z], wr: [b.x + .3, b.r, b.z], lift: [1, .5 + y, 0] }; const o = {}; for (const k in P) { v.set(P[k][0], P[k][1] + (k === 'roof' || k === 'deck' ? .35 : .12), P[k][2]).project(V.cam); o[k] = [(v.x * .5 + .5) * V.W, (.5 - v.y * .5) * V.H, v.z]; } return o; };
  O.snapshot = null; return O;
}

// รูปชิ้นส่วนสองแบบ: พลาสติกสีเดียวบนแผง กับสีจริงตอนเลือกแล้ว
export async function makeThumbs(pause) {
  const W = 260, H = 200, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.toneMapping = THREE.NeutralToneMapping; r.setClearColor(0, 0);
  const sc = new THREE.Scene(), pm = new THREE.PMREMGenerator(r), env = pm.fromScene(studio('#9aa3b5', .9), .03).texture; sc.environment = env; const l = new THREE.DirectionalLight('#fff', 1.7); l.position.set(3, 6, 5); sc.add(l); const cam = new THREE.PerspectiveCamera(24, W / H, .1, 80), out = {}, plastic = new THREE.MeshStandardMaterial({ color: '#7f8dbb', roughness: .42, metalness: 0 }), col = { main: '#f0324b', trim: '#ffffff' }, box = new THREE.Box3(), c = new THREE.Vector3(), s = new THREE.Vector3(), base = { ...PRESETS[0], slots: {}, paint: 0, trim: 3, decal: 'plain', num: 7, wf: 'street', wr: 'street', lift: 1 };
  const shot = (key, obj, yaw, pitch, fit = 1, mono = true) => { sc.add(obj); obj.updateMatrixWorld(true); box.setFromObject(obj); box.getCenter(c); box.getSize(s); const R = Math.hypot(s.x * .72, s.y, s.z * .82) * .5 * fit, D = R / Math.sin(12 * PI / 180) * .92; cam.position.set(c.x + Math.sin(yaw) * Math.cos(pitch) * D, c.y + Math.sin(pitch) * D, c.z + Math.cos(yaw) * Math.cos(pitch) * D); cam.lookAt(c); r.render(sc, cam); out[key] = r.domElement.toDataURL('image/png'); if (mono) { const keep = []; obj.traverse(o => { if (o.isMesh) { keep.push([o, o.material]); o.material = plastic; } }); r.render(sc, cam); out[key + '_'] = r.domElement.toDataURL('image/png'); for (const [o, m] of keep) o.material = m; } sc.remove(obj); };
  const only = (d, keep) => { const rig = buildCar({ ...base, ...d }); const g = new THREE.Group(); for (const o of keep(rig)) { o.updateMatrix(); g.add(o); } return g; };
  for (const p of PARTS) { const q = buildPart(p.id, col).g, g = new THREE.Group(); g.add(q); shot(p.id, g, p.id === 'armor' ? .5 : .85, .36, p.id === 'blade' ? .74 : .95); await pause(); }
  for (const h of HEADS) { shot('head:' + h.id, only({ head: h.id }, r => [r.mods.head, ...r.wheels.filter(w => w.front).map(w => w.g)]), .75, .22, .98); await pause(); }
  for (const h of CABS) { shot('cab:' + h.id, only({ cab: h.id }, r => [r.mods.cab, ...r.panels.map(p => p.g)]), .75, .2, 1); await pause(); }
  for (const h of TAILS) { shot('tail:' + h.id, only({ tail: h.id }, r => [r.mods.tail, ...(r.wing ? [r.wing.g] : []), ...r.wheels.filter(w => !w.front).map(w => w.g)]), PI - .75, .28, .98); await pause(); }
  for (const h of WHEELS) { const g = new THREE.Group(); g.add(buildWheel(h.id, .56, .48, col)); shot('wheel:' + h.id, g, 1.1, .2, 1.05); }
  for (const h of LIFTS) shot('lift:' + h.id, buildCar({ ...base, lift: h.id }).root, PI / 2 - .08, .06, .74);
  await pause(); for (const [i, d] of PRESETS.entries()) { shot('preset:' + i, buildCar(d).root, .75, .26, .82, false); await pause(); }
  out.car = d => { const rig = buildCar(d); shot('tmp', rig.root, .75, .26, .82, false); rig.dispose(); return out.tmp; };
  return out;
}
export { G, Kit, MATS };
