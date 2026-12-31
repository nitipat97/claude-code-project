// จำลองการแข่งทั้งหมด (ฟิสิกส์ อาวุธ กับดัก AI) ไม่ยุ่งกับการวาดภาพ จึงทดสอบใน Node ได้
// ส่งเหตุการณ์ออกทาง S.events ให้ภาพและเสียงไปแสดงต่อ
// เล่นออนไลน์: รถที่เครื่องอื่นคุมมี c.net = true ตำแหน่งมาจาก S.put() และเครื่องนี้จะไม่ตัดสินว่ามันโดนอะไร
import { specOf, partOf, byId, POWERS, SLOTS } from './data.js';

const AIM = {}, CONE = {}, TURRET = {}; for (const s of SLOTS) { AIM[s.id] = s.aim; CONE[s.id] = s.cone; TURRET[s.id] = !!s.turret; }

const G = 34, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrapA = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };

export const TIMERS = ['dead', 'boost', 'ram', 'spin', 'slow', 'stick', 'emp', 'burn', 'shield', 'over', 'inv', 'ice', 'train', 'wings', 'yak', 'drone', 'heal', 'tstop'];

export function createRace({ track: T, entries, laps = 3, level, seed = 1, online = false }) {
  let r = seed >>> 0 || 1; const rnd = () => { r = (r + 0x6D2B79F5) | 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let uid = 1; const tmp = {}, tmp2 = {}, tmp3 = {};
  const S = { T, laps, level, time: 0, count: 3.8, state: 'count', cars: [], shots: [], traps: [], fields: [], tstop: 0, tby: null, events: [], log: [], crates: T.crates.map(c => ({ ...c, ...pick3(T.at(c.s, c.d, tmp)), off: 0 })), order: [], finished: 0 };
  function pick3(o) { return { x: o.x, y: o.y, z: o.z }; }
  const ev = (t, o) => S.events.push(Object.assign({ t }, o)), note = online ? (...a) => S.log.push(a) : () => { };

  entries.forEach((e, k) => {
    const sp = specOf(e.design), s = -7 - k * 6.2, d = k % 2 ? 4.4 : -4.4, p = T.at(s, d, tmp);
    const c = { id: k, name: e.name, ai: !!e.ai, human: !e.ai, net: !!e.net, auto: false, snap: null, tk: entries.map(() => 0), trapN: 0, da: 0, skill: e.skill || 1, aggro: e.aggro || 1, lineOff: e.line || 0, design: e.design, sp, x: p.x, y: p.y, z: p.z, yaw: p.yaw, vx: 0, vz: 0, vy: 0, vf: 0, vl: 0, i: p.i, s: T.wrapS(s), d, prog: s, ground: true, air: 0,
      steer: 0, drift: 0, charge: 0, boost: 0, boostMul: 1.3, ram: 0, spin: 0, slow: 0, stick: 0, emp: 0, burn: 0, burnBy: null, shield: 0, over: 0, slam: 0, train: 0, wings: 0, yak: 0, yakT: 0, drone: 0, droneT: 0, heal: 0, tstop: 0, rain: 0, rainT: 0, inv: 0, dead: 0, hp: sp.hp, power: byId(POWERS, e.design.power), gauge: .45, kills: 0, wrecks: 0, dealt: 0, lap: 0, lapT: 0, best: 0, done: 0, rank: k + 1, wrong: 0, roll: 0, pitch: 0, rough: false, lock: 0, stuck: 0, blade: {}, start: -1,
      w: SLOTS.map(q => ({ slot: q.id, part: partOf(e.design.slots[q.id]), cd: 0, re: 0, idle: 0, n: 0, f: 0, q: 0, ang: AIM[q.id] })).filter(w => w.part), sides: {}, ai_: { off: 0, t: rnd() * 2, trap: 1 + rnd() * 3, fire: 0, pow: 2 + rnd() * 4, blind: new Set(), seen: new Set() }, px: p.x, py: p.y, pz: p.z, pyaw: p.yaw };
    for (const w of c.w) { c.sides[w.slot] = w.part.id; w.n = w.part.mag || 0; }
    S.cars.push(c); S.order.push(c);
  });
  S.me = S.cars.find(c => c.human && !c.net) || S.cars[0];

  const pace = () => online ? S.cars.reduce((m, c) => c.human ? Math.max(m, c.prog) : m, -1e9) : S.me.prog; // คู่แข่งคอมเกาะระยะตามคนที่นำอยู่
  const bare = o => !o.dead && !o.done && o.inv <= 0 && o.shield <= 0; // ไม่มีอะไรกันอยู่
  const mount = (c, slot, fwd = 0) => { const m = c.sp.slots[slot], sy = Math.sin(c.yaw), cy = Math.cos(c.yaw); return { x: c.x + m[0] * cy + (m[2] + fwd) * sy, y: c.y + m[1] + .35, z: c.z - m[0] * sy + (m[2] + fwd) * cy }; };

  function findTarget(c, base, cone, range) {
    let best = null, bs = 1e9;
    for (const o of S.cars) {
      if (o === c || o.dead || o.done) continue;
      const dx = o.x - c.x, dz = o.z - c.z, q = Math.hypot(dx, dz); if (q > range || q < .5 || Math.abs(o.y - c.y) > 7) continue;
      let ds = Math.abs(o.s - c.s); if (ds > T.L / 2) ds = T.L - ds; if (ds > range * 1.35 + 10) continue;
      const a = Math.abs(wrapA(Math.atan2(dx, dz) - c.yaw - base)); if (a > cone) continue;
      const sc = q * (1 + a * 1.4); if (sc < bs) { bs = sc; best = o; }
    }
    return best;
  }

  function armored(c, fx, fz) { const a = wrapA(Math.atan2(fx - c.x, fz - c.z) - c.yaw), b = Math.abs(a), S = c.sides, A = k => S[k] === 'armor'; return A('roof') || A('deck') ? .75 : (b < .85 ? A('nose') || A('fl') || A('fr') : b > 2.3 ? A('tail') : a > 0 ? A('left') : A('right')) ? .5 : 1; }
  // ใช้กระสุนหนึ่งนัด หมดแม็กแล้วเริ่มรีโหลด
  function spend(c, w) { const p = w.part, over = c.over > 0; w.cd = p.cd * (over ? .5 : 1); w.kick = 1; w.idle = 0; w.re = 0; w.f = (w.f + 1) % 1000; if (!over && --w.n <= 0) { w.n = 0; w.re = p.reload; ev('empty', { c, w }); } }
  const loaded = w => w.n > 0;

  function hurt(c, dmg, from, fx, fz, kind) {
    if (c.dead || c.done || c.inv > 0 || S.state !== 'race') return 0;
    if (c.shield > 0) { ev('block', { c }); return 0; }
    if (c.net) { if (kind !== 'burn') ev('hit', { c, dmg, from, kind, x: c.x, y: c.y + .9, z: c.z }); return 0; } // เห็นประกายได้ แต่เจ้าของรถเป็นคนหักพลังชีวิต
    dmg *= armored(c, fx, fz) * (c.yak > 0 ? .4 : 1);
    if (from && from.ai && c.human) dmg *= .55 + level.aim * .35;
    c.hp -= dmg;
    if (from && from !== c) { if (from.net) c.tk[from.id] += dmg; else { from.dealt += dmg; from.gauge = Math.min(1, from.gauge + dmg * .005); } }
    if (kind !== 'burn') ev('hit', { c, dmg, from, kind, x: c.x, y: c.y + .9, z: c.z });
    if (c.hp <= 0) wreck(c, from !== c ? from : null);
    return dmg;
  }
  function wreck(c, from) {
    c.hp = 0; c.dead = 2.5; c.wrecks++; c.drift = c.charge = c.boost = c.spin = c.burn = c.over = c.slow = c.stick = c.emp = 0; c.slam = c.train = c.wings = c.yak = c.drone = c.heal = c.tstop = c.rain = 0;
    if (from) { from.kills++; if (!from.net) from.gauge = Math.min(1, from.gauge + .25); } if (!c.net) note('w', c.id, from ? from.id : -1);
    ev('wreck', { c, from, x: c.x, y: c.y, z: c.z });
  }
  function respawn(c) {
    const p = T.at(c.s, clamp(c.d, -5, 5), tmp); Object.assign(c, { x: p.x, y: p.y + .1, z: p.z, yaw: p.yaw, vy: 0, i: p.i, dead: 0, hp: c.sp.hp, inv: 2.4, ground: true, stuck: 0 });
    const v = c.sp.top * .45; c.vx = p.tx * v; c.vz = p.tz * v; c.px = c.x; c.py = c.y; c.pz = c.z; c.pyaw = c.yaw; ev('respawn', { c });
  }
  S.usePower = usePower;
  S.reset = c => { if (!c.dead && !c.done && S.state === 'race') { const h = c.hp; respawn(c); c.hp = h; c.inv = 1; c.vx *= .3; c.vz *= .3; } };

  function knock(c, x, z, power, up) { if (c.net) return; const dx = c.x - x, dz = c.z - z, q = Math.hypot(dx, dz) || 1, k = power / c.sp.mass; c.vx += dx / q * k; c.vz += dz / q * k; if (up) { c.vy = Math.max(c.vy, up / Math.sqrt(c.sp.mass)); c.ground = false; } }
  function spinOut(c, t) { if (c.net || c.shield > 0 || c.yak > 0 || c.inv > 0 || c.dead || c.done) return; c.spin = Math.max(c.spin, t); c.drift = 0; c.charge = 0; c.boost = 0; ev('spin', { c }); }
  function explode(x, y, z, R, dmg, from, o = {}) {
    ev('boom', { x, y, z, r: R, kind: o.kind });
    for (const c of S.cars) { if (c.dead || (c === from && !o.self)) continue; const q = Math.hypot(c.x - x, c.z - z); if (q > R + 1.2 || Math.abs(c.y - y) > 6) continue; const f = 1 - .5 * clamp(q / R, 0, 1); if (c.inv <= 0 && c.shield <= 0 && !c.done) { knock(c, x, z, (o.knock || 6) * f, o.up || 0); if (o.spin && f > .55) spinOut(c, o.spin); } hurt(c, dmg * f, from, x, z, o.kind); }
  }

  // ---------- อาวุธ ----------
  function fireGun(c, w) {
    const p = w.part, over = c.over > 0; if (!c.net && (w.cd > 0 || !loaded(w) && !over)) return;
    const base = AIM[w.slot], roof = TURRET[w.slot], near = p.id === 'flame' || p.id === 'tesla', mul = (roof ? .75 : 1) * (over ? 1.15 : 1);
    let tgt = findTarget(c, base, p.id === 'tesla' ? PI : p.id === 'flame' && !roof ? p.cone : CONE[w.slot], p.range);
    if (near && !tgt && c.ai) return;
    if (p.id === 'tesla' && !tgt) return;
    if (c.net) w.kick = 1; else spend(c, w);
    let a = c.yaw + base;
    if (tgt && p.id !== 'missile') { const dx = tgt.x - c.x, dz = tgt.z - c.z, q = Math.hypot(dx, dz), lead = p.speed ? q / p.speed : 0, err = c.ai ? (1.1 - level.aim) * .14 * (rnd() - .5) : 0; a = Math.atan2(dx + (tgt.vx) * lead, dz + (tgt.vz) * lead) + err; }
    if (roof) w.ang = wrapA(a - c.yaw);
    const m = mount(c, w.slot); m.x += Math.sin(a) * 1.1; m.z += Math.cos(a) * 1.1;
    if (p.id === 'mg') { const b = a + (rnd() - .5) * p.spread * 2; shot(c, 'mg', m, b, p.speed, p.range / p.speed, p.dmg * mul, p); ev('mg', { c, w, ...m, a: b }); }
    else if (p.id === 'shotgun') { for (let i = 0; i < p.pellets; i++) shot(c, 'mg', m, a + ((i + .5) / p.pellets - .5) * p.spread * 2 + (rnd() - .5) * .04, p.speed * (.92 + rnd() * .16), p.range / p.speed, p.dmg * mul, p); ev('shotgun', { c, w, ...m, a }); }
    else if (p.id === 'disc') { const b = shot(c, 'disc', m, a, p.speed, 5, p.dmg * mul, p); b.left = p.bounce; b.age = 0; ev('disc', { c, w, ...m, a }); }
    else if (p.id === 'ice') { shot(c, 'ice', m, a, p.speed, p.range / p.speed, p.dmg * mul, p); ev('ice', { c, w, ...m, a }); }
    else if (p.id === 'cannon') { shot(c, 'cannon', m, a, p.speed, p.range / p.speed, p.dmg * mul, p); ev('cannon', { c, w, ...m, a }); if (w.slot === 'left' || w.slot === 'right') { c.vx -= Math.sin(a) * 3; c.vz -= Math.cos(a) * 3; } }
    else if (p.id === 'missile') {
      const back = w.slot === 'tail'; let best = null, bq = 1e9;
      for (const o of S.cars) { if (o === c || o.dead || o.done) continue; let q = (o.prog - c.prog) * (back ? -1 : 1); if (q < 1) q = back || roof ? 400 - q * 3 : 1e8; if (q < bq && q < 170) { bq = q; best = o; } }
      const b = shot(c, 'missile', m, a, p.speed, 3.4, p.dmg * mul, p); b.tgt = best; b.back = back; if (best) best.lock = 2; ev('missile', { c, w, ...m, a, tgt: best });
    }
    else if (p.id === 'laser') {
      let len = p.range, hi = c.i; const sx = Math.sin(a), cz = Math.cos(a); for (let q = 6; q <= p.range; q += 5) { T.locate(m.x + sx * q, m.z + cz * q, hi, tmp); hi = tmp.i; if (Math.abs(tmp.d) > tmp.hw + tmp.sh + 2) { len = q; break; } }
      const hits = []; for (const o of S.cars) { if (o === c || o.dead) continue; const dx = o.x - m.x, dz = o.z - m.z, al = dx * sx + dz * cz; if (al < 0 || al > len + 2) continue; if (Math.abs(dx * cz - dz * sx) < o.sp.radius + .4 && Math.abs(o.y - c.y) < 7) hits.push([al, o]); }
      hits.sort((A, B) => A[0] - B[0]); let ty = c.y; if (hits.length) ty = hits[hits.length - 1][1].y; else { T.locate(m.x + sx * len, m.z + cz * len, hi, tmp); ty = T.height(tmp.s, tmp.d); }
      ev('laser', { c, w, ...m, x2: m.x + sx * len, y2: ty + 1, z2: m.z + cz * len }); for (const h of hits) { hurt(h[1], p.dmg * mul, c, m.x, m.z, 'laser'); if (h[1].shield > 0) break; }
    }
    else if (p.id === 'flame') { ev('flame', { c, w, ...m, a }); for (const o of S.cars) { if (o === c || o.dead) continue; const dx = o.x - m.x, dz = o.z - m.z, q = Math.hypot(dx, dz); if (q < p.range && Math.abs(o.y - c.y) < 4 && Math.abs(wrapA(Math.atan2(dx, dz) - a)) < p.cone * (q < 5 ? 2 : 1)) { hurt(o, p.dmg * mul, c, m.x, m.z, 'flame'); if (o.shield <= 0) { o.burn = p.burn; o.burnBy = c; } } } }
    else if (p.id === 'tesla') { const l = S.cars.filter(o => o !== c && !o.dead && !o.done && Math.hypot(o.x - c.x, o.z - c.z) < p.range && Math.abs(o.y - c.y) < 6).sort((A, B) => Math.hypot(A.x - c.x, A.z - c.z) - Math.hypot(B.x - c.x, B.z - c.z)).slice(0, 2); ev('tesla', { c, w, ...m, to: l }); for (const o of l) { hurt(o, p.dmg * mul, c, c.x, c.z, 'tesla'); if (o.shield <= 0) o.slow = Math.max(o.slow, p.slow); } }
  }
  function shot(c, type, m, a, speed, life, dmg, p) { const vv = c.vf * Math.cos(a - c.yaw), sp = speed + Math.max(0, vv) * (type === 'mg' ? .35 : .3), b = { id: uid++, type, x: m.x, y: m.y, z: m.z, a, v: sp, life, dmg, p, from: c, i: c.i }; S.shots.push(b); return b; }

  function dropTrap(c, w) {
    const p = w.part, over = c.over > 0; if (w.cd > 0 || (!loaded(w) && !over)) return false; spend(c, w); const front = w.slot === 'nose' || w.slot === 'fl' || w.slot === 'fr';
    let s = c.s, d = c.d, fly = .5;
    if (w.slot === 'tail') { s -= 4.6; fly = .22; } else if (front) { s += 26 + c.vf * .75; fly = .62; } else if (TURRET[w.slot]) { s += 44 + c.vf * .9; fly = .8; } else { d += (w.slot === 'left' ? -1 : 1) * 7.5; s += c.vf * .28; fly = .35; }
    const q = T.at(s, 0, tmp), W = q.hw - 1.5; d = clamp(d, -W, W); if (front || TURRET[w.slot]) { const o = S.cars.filter(o => o !== c && !o.dead).map(o => [o, o.prog - c.prog]).filter(x => x[1] > 6 && x[1] < 90).sort((A, B) => A[1] - B[1])[0]; if (o) d = clamp(o[0].d, -W, W); }
    note('t', c.id, w.slot, ++c.trapN, Math.round(s * 10), Math.round(d * 10), over ? 1 : 0); layTrap(c, w, s, d, fly, c.trapN, over); return true;
  }
  function layTrap(c, w, s, d, fly, n, over) {
    const p = w.part, e = T.at(s, d, tmp), m = mount(c, w.slot), mine = S.traps.filter(t => t.from === c); if (mine.length >= 5) mine[0].life = 0;
    const t = { id: uid++, n, type: p.id, p, from: c, x: e.x, y: e.y, z: e.z, yaw: e.yaw, s: T.wrapS(s), d, sx: m.x, sy: m.y, sz: m.z, fly, fly0: fly, life: p.life, r: p.r, age: 0, uses: p.id === 'mine' ? 1 : 3, bank: T.bank[e.i], over };
    S.traps.push(t); ev('trap', { c, w, trap: t });
  }

  function usePower(c) {
    if (c.gauge < 1 || c.dead || c.done || c.spin > 0) return; const id = c.power.id; let x = null; c.gauge = 0;
    if (id === 'hole') { const o = ahead(c, 130); x = [o ? o.s + 20 + o.vf * .55 : c.s - 20, o ? clamp(o.d * .5, -5, 5) : 0, 0]; }
    if (id === 'storm') x = [c.s + (ahead(c, 130) ? 12 : -9), c.d, ahead(c, 130) ? Math.max(c.vf, 20) + 8 : 6];
    note('p', c.id, ...(x || []).map(v => Math.round(v * 10))); cast(c, x);
  }
  function cast(c, x) {
    const id = c.power.id; ev('power', { c, id });
    if (id === 'over') { c.over = 6; for (const w of c.w) { w.n = w.part.mag || 0; w.re = 0; w.cd = 0; } }
    if (id === 'nitro') { c.boost = 2.8; c.boostMul = 1.52; c.ram = 2.8; }
    if (id === 'shield') c.shield = 5;
    if (id === 'slam') { c.vy = 16.5; c.ground = false; c.slam = 1; c.inv = Math.max(c.inv, .5); }
    if (id === 'warp' && c.net) c.jump = [c.x, c.y, c.z]; // จุดหมายมากับข้อมูลชุดถัดไป
    if (id === 'warp' && !c.net) { const p = T.at(c.s + 55, clamp(c.d, -T.hw[c.i] + 2, T.hw[c.i] - 2), tmp), da = p.yaw - Math.atan2(T.tx[c.i], T.tz[c.i]), v = Math.max(c.vf, c.sp.top * .9), ox = c.x, oy = c.y, oz = c.z; c.x = p.x; c.y = p.y + .2; c.z = p.z; c.yaw = wrapA(c.yaw + da) * .3 + p.yaw * .7; if (Math.abs(wrapA(c.yaw - p.yaw)) > .5) c.yaw = p.yaw; c.vx = Math.sin(c.yaw) * v; c.vz = Math.cos(c.yaw) * v; c.i = p.i; c.prog += 55; c.s = T.wrapS(c.s + 55); c.boost = Math.max(c.boost, .7); c.boostMul = 1.3; c.inv = Math.max(c.inv, .6); c.px = c.x; c.py = c.y; c.pz = c.z; c.pyaw = c.yaw; ev('warp', { c, ox, oy, oz }); }
    if (id === 'emp') { ev('emp', { c }); for (const o of S.cars) if (o !== c && !o.dead && !o.done && o.shield <= 0 && o.inv <= 0 && Math.abs(o.prog - c.prog) < 60) { o.emp = 3; o.boost = 0; o.over = 0; ev('zap', { c, o }); hurt(o, 6, c, c.x, c.z, 'emp'); } }
    if (id === 'meteor') { c.rain = 8; c.rainT = .25; }
    if (id === 'naga') { c.boost = Math.max(c.boost, 1.1); c.boostMul = Math.max(1.25, c.boostMul); field(c, { type: 'naga', s: c.s + 5, s0: c.s + 2, d: c.d, v0: Math.max(c.vf, 34) + 16, v: 0, life: 3.4 }); }
    if (id === 'train') { c.train = 3; c.ram = 3; c.inv = Math.max(c.inv, 3.3); c.slow = c.stick = c.burn = 0; }
    if (id === 'wings') { c.wings = 4.5; c.vy = 13; c.ground = false; c.slow = c.stick = 0; }
    if (id === 'yak') { c.yak = 5.5; c.yakT = .55; }
    if (id === 'drone') { c.drone = 8; c.droneT = .5; }
    if (id === 'lotus') { c.heal = 2.5; c.boost = Math.max(c.boost, 1.3); c.boostMul = Math.max(1.28, c.boostMul); for (const w of c.w) { w.n = w.part.mag || 0; w.re = 0; } }
    if (id === 'hole') field(c, { type: 'hole', s: x[0], d: x[1], v: 0, life: 4.2, r: 24 });
    if (id === 'storm') field(c, { type: 'storm', s: x[0], d: x[1], v: x[2], life: 6, r: 5.6 });
    if (id === 'time') { S.tstop = 2.2; S.tby = c; c.boost = Math.max(c.boost, 1.4); c.boostMul = Math.max(1.2, c.boostMul); for (const o of S.cars) if (o !== c && bare(o) && Math.abs(o.prog - c.prog) < 110) { o.tstop = 2.2; ev('frozen', { c: o, from: c }); } }
  }
  const ahead = (c, range) => { let best = null, bq = range; for (const o of S.cars) { const q = o.prog - c.prog; if (o !== c && !o.dead && !o.done && q > 3 && q < bq) { bq = q; best = o; } } return best; };
  // ---------- ท่าที่ปล่อยออกไปวิ่งเองในสนาม ----------
  function field(c, o) { const q = T.at(o.s, o.d, tmp), f = { id: uid++, from: c, age: 0, hit: new Map(), x: q.x, y: q.y, z: q.z, yaw: q.yaw, ...o, s: T.wrapS(o.s) }; f.px = f.x; f.py = f.y; f.pz = f.z; S.fields.push(f); ev('field', { f, c }); return f; }
  const gap = (a, b) => { let q = a - b; if (q > T.L / 2) q -= T.L; else if (q < -T.L / 2) q += T.L; return q; };
  function stepFields(dt) {
    if (S.tstop > 0) S.tstop = Math.max(0, S.tstop - dt);
    for (const c of S.cars) {
      if (c.dead || c.done) continue;
      if (c.rain > 0 && (c.rainT -= dt) <= 0) { // อุกกาบาตเล็งตำแหน่งที่คันเป้าหมายกำลังจะไปถึง
        c.rainT = .27; const L = S.cars.filter(o => o !== c && !o.dead && !o.done && Math.abs(o.prog - c.prog) < 130).sort((a, b) => (a.prog > c.prog ? a.prog - c.prog : 200 + c.prog - a.prog) - (b.prog > c.prog ? b.prog - c.prog : 200 + c.prog - b.prog)), o = L.length ? L[c.rain % Math.min(3, L.length)] : null, s = o ? o.s + o.vf * .95 : c.s + 40 + rnd() * 50, d = (o ? o.d : 0) + (rnd() - .5) * 7;
        c.rain--; field(c, { type: 'meteor', s, d: clamp(d, -9, 9), v: 0, life: .95, r: 6.4 });
      }
      if (c.yak > 0 && (c.yakT -= dt) <= 0) { let o = null, bq = 13.5; for (const e of S.cars) { const q = Math.hypot(e.x - c.x, e.z - c.z); if (e !== c && bare(e) && q < bq && Math.abs(e.y - c.y) < 6) { bq = q; o = e; } } c.yakT = o ? .85 : .12; if (o) { ev('yakHit', { c, o }); hurt(o, 17, c, c.x, c.z, 'yak'); if (!o.dead) { knock(o, c.x, c.z, 12, 7); spinOut(o, .6); } } }
      if (c.drone > 0 && (c.droneT -= dt) <= 0) {
        c.droneT = .3; const b = S.shots.find(b => b.from !== c && b.type !== 'mg' && b.life > 0 && Math.hypot(b.x - c.x, b.z - c.z) < 13);
        if (b) { b.life = 0; ev('drone', { c, x: b.x, y: b.y, z: b.z, kill: 1 }); } else { const o = findTarget(c, 0, PI, 42); if (o) { c.droneT = .5; ev('drone', { c, x: o.x, y: o.y + 1, z: o.z }); hurt(o, 6, c, c.x, c.z, 'drone'); } }
      }
    }
    for (const f of S.fields) {
      f.age += dt; f.life -= dt; f.px = f.x; f.py = f.y; f.pz = f.z; const once = (o, again = 99) => { const t = f.hit.get(o.id); if (t !== undefined && f.age - t < again) return false; f.hit.set(o.id, f.age); return true; };
      if (f.type === 'naga' || f.type === 'storm') {
        let o = null, bq = f.type === 'naga' ? 60 : 150; for (const e of S.cars) { const q = gap(e.s, f.s); if (e !== f.from && !e.dead && !e.done && q > -4 && q < bq && !f.hit.has(e.id)) { bq = q; o = e; } }
        if (f.type === 'naga') f.v = f.v0 + 38 * clamp(f.age * 1.1 - .3, 0, 1);
        if (f.type === 'storm') { const want = o ? Math.max(o.vf, 20) + 15 : 6; f.v += (want - f.v) * Math.min(1, dt * 2); }
        const i = T.at(f.s, 0, tmp).i, W = T.hw[i] - 1; f.d += clamp((o ? o.d : T.line[i] * .6) - f.d, -dt * 13, dt * 13); f.d = clamp(f.d, -W, W); f.s = T.wrapS(f.s + f.v * dt); const q = T.at(f.s, f.d + (f.type === 'storm' ? Math.sin(f.age * 3.1) * 2 : 0), tmp); f.x = q.x; f.y = q.y; f.z = q.z; f.yaw = q.yaw;
        for (const e of S.cars) { if (e === f.from || !bare(e) || e.y - f.y > (f.type === 'naga' ? 3 : 9)) continue;
          if (f.type === 'naga') { const g = gap(e.s, f.s); if (g > 3.5 || g < -7 || Math.abs(e.d - f.d) > 3.7 || !once(e)) continue; hurt(e, 25, f.from, f.x, f.z, 'naga'); ev('fieldHit', { f, c: e }); if (!e.dead) { knock(e, f.x - Math.sin(f.yaw) * 3, f.z - Math.cos(f.yaw) * 3, 10, 10); spinOut(e, .9); } }
          else if (Math.hypot(e.x - f.x, e.z - f.z) < f.r && once(e, 2.6)) { hurt(e, 14, f.from, f.x, f.z, 'storm'); ev('fieldHit', { f, c: e }); if (!e.dead) { knock(e, f.x, f.z, 5, 15); spinOut(e, 1.15); } } }
      } else if (f.type === 'hole') {
        for (const e of S.cars) { if (e === f.from || !bare(e) || f.hit.has(e.id)) continue; const dx = f.x - e.x, dz = f.z - e.z, q = Math.hypot(dx, dz) || .1; if (q > f.r || Math.abs(e.y - f.y) > 7) continue; const k = (18 + 50 * (1 - q / f.r)) * Math.min(1, f.age * 3) * dt; e.vx += dx / q * k; e.vz += dz / q * k; if (q < 4.6 && once(e)) { hurt(e, 20, f.from, f.x, f.z, 'hole'); ev('fieldHit', { f, c: e }); if (!e.dead) { e.vx *= .35; e.vz *= .35; knock(e, f.x - Math.sin(f.yaw) * 4, f.z - Math.cos(f.yaw) * 4, 9, 11); spinOut(e, 1.1); } } }
      } else if (f.type === 'meteor' && f.life <= 0) explode(f.x, f.y + .4, f.z, f.r, 19, f.from, { knock: 7, up: 8, spin: .7, kind: 'meteor' });
      if (f.life <= 0) ev('fieldEnd', { f });
    }
    S.fields = S.fields.filter(f => f.life > 0);
  }
  // รถไฟแสง: ตรึงรถไว้กับรางกลางไลน์แข่ง
  function rail(c, dt) {
    const v = c.sp.top * 1.2 * (c.ai ? Math.min(1, level.speed * c.skill) : 1), s = c.s + v * dt, i = T.at(s, 0, tmp).i, W = T.hw[i] - 2.5; c.d += clamp(clamp(T.line[i] * .8, -W, W) - c.d, -dt * 9, dt * 9); const p = T.at(s, c.d, tmp);
    Object.assign(c, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, vx: p.tx * v, vz: p.tz * v, vy: 0, vf: v, vl: 0, s: T.wrapS(s), i: p.i, prog: c.prog + v * dt, ground: true, air: 0, rough: false, wall: 0, wrong: 0, drift: 0, charge: 0, spin: 0, steer: c.steer * .9 });
  }

  // ---------- AI ----------
  const IN = { steer: 0, gas: 0, brake: 0, drift: false, fire: false, trap: false, power: false };
  function think(c, dt) {
    const A = c.ai_, I = IN; I.gas = 1; I.brake = 0; I.drift = false; I.fire = false; I.trap = false; I.power = false;
    const look = 9 + c.vf * .4, q = T.at(c.s + look, 0, tmp2), lim = q.hw - 2.2; A.t -= dt; if (A.t < 0) { A.t = 1.5 + rnd() * 2.5; A.off = (rnd() - .5) * 5 + c.lineOff * 5; }
    let want = T.line[q.i] * .9 + A.off, avoid = 0;
    for (const t of S.traps) { let ds = t.s - c.s; if (ds < -T.L / 2) ds += T.L; if (ds < 1 || ds > 34) continue; if (!A.seen.has(t.id)) { A.seen.add(t.id); if (rnd() > .5 + level.aim * .42 || t.from === c) A.blind.add(t.id); } if (A.blind.has(t.id) && t.from !== c) continue; const dd = want - t.d, need = t.r + 2.4; if (Math.abs(dd) < need) { want = t.d + (dd >= 0 ? need : -need); if (Math.abs(want) > lim) want = t.d - Math.sign(want) * need; } }
    for (const f of S.fields) { if (f.from === c || f.type === 'naga') continue; const q = gap(f.s, c.s), need = f.type === 'meteor' ? 5.5 : 8; if (q < 1 || q > 40 || (c.id + f.id) % 5 > 1 + level.aim * 2.5) continue; const dd = want - f.d; if (Math.abs(dd) < need) { want = f.d + (dd >= 0 ? need : -need); if (Math.abs(want) > lim) want = f.d - Math.sign(want) * need; } }
    if (c.hp < c.sp.hp * .6 || c.w.some(w => w.re > 1.5)) { let bb = 1e9, bd = null; for (const k of S.crates) { if (k.off > 0) continue; let ds = k.s - c.s; if (ds < -T.L / 2) ds += T.L; if (ds < 4 || ds > 42) continue; if (c.hp < c.sp.hp * .6 !== (k.kind === 'fix')) continue; const v = Math.abs(k.d - c.d); if (v < bb && v < ds * .4) { bb = v; bd = k.d; } } if (bd !== null) want = bd; }
    for (const o of S.cars) { if (o === c || o.dead) continue; let ds = o.prog - c.prog; if (ds > 1 && ds < 16 && Math.abs(o.d - c.d) < 3.2 && c.vf > o.vf - 1 && c.w.every(w => w.part.id !== 'blade')) want = o.d + (c.d >= o.d ? 4.4 : -4.4); }
    want = clamp(want, -lim, lim);
    const p = T.at(c.s + look, want, tmp2), err = wrapA(Math.atan2(p.x - c.x, p.z - c.z) - c.yaw); I.steer = clamp(-err * 2.7, -1, 1);
    let k = 0; for (let j = 4; j < 10 + c.vf * .55; j += 4) { const i = T.at(c.s + j, 0, tmp3).i; if (Math.abs(T.curv[i]) > Math.abs(k)) k = T.curv[i]; }
    const vmax = 1.72 * c.sp.turn * c.sp.grip ** .35 / Math.max(.004, Math.abs(k)) * 1.02; if (c.vf > vmax) { I.gas = 0; if (c.vf > vmax * 1.12) I.brake = 1; }
    const here = T.curv[c.i]; if (Math.abs(k) > .0165 && Math.abs(here) > .012 && c.vf > 28 && Math.sign(here) === -Math.sign(I.steer) && Math.abs(I.steer) > .22) I.drift = true; if (c.drift && Math.abs(here) > .008) I.drift = true;
    // ยิงเมื่อมีเป้า และเว้นจังหวะตามระดับความยาก
    A.fire -= dt; if (A.fire < -(.5 + level.aim * 1.4) * c.aggro) A.fire = (1.7 - level.aim) * (.5 + rnd() * .9);
    if (S.time > level.wait && A.fire < 0) for (const w of c.w) if (w.part.type === 'gun' && loaded(w) && findTarget(c, AIM[w.slot], w.part.id === 'missile' ? PI : CONE[w.slot] * 1.4, w.part.range * .85)) { if (w.part.id === 'missile' && !TURRET[w.slot] && c.rank === 1) continue; I.fire = true; break; }
    A.trap -= dt; if (A.trap < 0 && S.time > 6) { const hasT = c.w.find(w => w.part.type === 'trap' && loaded(w)); if (hasT) { const f = hasT.slot === 'tail'; if (S.cars.some(o => o !== c && !o.dead && (f ? c.prog - o.prog > 5 && c.prog - o.prog < 45 : AIM[hasT.slot] === 0 ? o.prog - c.prog > 12 && o.prog - c.prog < 95 : Math.abs(o.prog - c.prog) < 7))) { I.trap = true; A.trap = (2.6 + rnd() * 4.5) / (.5 + level.aim * .6) / c.aggro; } } }
    A.pow -= dt; if (c.gauge >= 1 && A.pow < 0 && S.time > 6) { const near = S.cars.filter(o => o !== c && !o.dead && Math.abs(o.prog - c.prog) < 30).length, id = c.power.id, straight = Math.abs(k) < .012; const inR = (a, b) => S.cars.some(o => o !== c && !o.dead && !o.done && o.prog - c.prog > a && o.prog - c.prog < b); if (id === 'nitro' || id === 'warp' || id === 'wings' ? straight : id === 'train' ? c.rank > 1 || S.time > 25 : id === 'naga' ? inR(8, 110) : id === 'meteor' ? inR(5, 120) || inR(-60, 0) : id === 'hole' || id === 'storm' ? inR(8, 110) || inR(-45, -6) : id === 'time' ? inR(3, 100) || inR(-60, 0) : id === 'yak' ? inR(-16, 16) : id === 'lotus' ? c.hp < c.sp.hp * .5 : id === 'slam' ? S.cars.some(o => o !== c && !o.dead && Math.hypot(o.x - c.x, o.z - c.z) < 13) : near) { I.power = true; A.pow = 3 + rnd() * 6; } }
    return I;
  }

  function slamHit(c, gy) { ev('slam', { c, x: c.x, y: gy, z: c.z }); for (const o of S.cars) if (o !== c && !o.dead && Math.hypot(o.x - c.x, o.z - c.z) < 18 && Math.abs(o.y - gy) < 5 && o.shield <= 0 && o.inv <= 0 && !o.done) { knock(o, c.x, c.z, 13, 9); hurt(o, 30, c, c.x, c.z, 'slam'); spinOut(o, .7); } }
  const aim = (c, w, dt) => { const t = findTarget(c, 0, PI, w.part.range), a = t ? wrapA(Math.atan2(t.x - c.x, t.z - c.z) - c.yaw) : 0; w.ang = wrapA(w.ang + clamp(wrapA(a - w.ang), -dt * 9, dt * 9)); w.tgt = t; };

  // ---------- รถหนึ่งคันต่อหนึ่งก้าวเวลา ----------
  const OFF = { steer: 0, gas: 0, brake: 0, drift: false, fire: false, trap: false, power: false };
  function stepCar(c, I, dt) {
    c.px = c.x; c.py = c.y; c.pz = c.z; c.pyaw = c.yaw; if (c.net) return puppet(c, dt);
    if (c.dead > 0) { c.dead -= dt; if (c.dead <= 0) respawn(c); return; }
    if (c.tstop > 0) { c.tstop = Math.max(0, c.tstop - dt); dt *= .42; }
    const sp = c.sp; for (const k of ['train', 'wings', 'yak', 'drone', 'heal', 'boost', 'ram', 'spin', 'slow', 'stick', 'emp', 'burn', 'shield', 'over', 'inv', 'lock', 'ice']) if (c[k] > 0) c[k] = Math.max(0, c[k] - dt);
    if (c.burn > 0) hurt(c, 4.5 * dt, c.burnBy, c.x, c.z, 'burn'); if (c.dead) return;
    if (S.state === 'race' && !c.done) { c.gauge = Math.min(1, c.gauge + dt / c.power.cd); }
    if (c.heal > 0) { c.hp = Math.min(sp.hp, c.hp + sp.hp * .24 * dt); c.slow = c.stick = c.emp = c.burn = c.ice = 0; }
    if (c.spin > 0) I = OFF;
    if (c.train > 0) rail(c, dt); else {
    c.steer += (I.steer - c.steer) * Math.min(1, dt * 11);
    const sy = Math.sin(c.yaw), cy = Math.cos(c.yaw); let vf = c.vx * sy + c.vz * cy, vl = c.vx * cy - c.vz * sy; // vl + = ซ้าย
    // ดริฟต์
    if (c.ground && I.drift && !c.drift && Math.abs(I.steer) > .2 && vf > 18) { c.drift = Math.sign(I.steer); c.charge = 0; ev('drift', { c }); }
    if (c.drift && (!I.drift || vf < 14 || (c.charge > .3 && I.steer * c.drift < -.95))) { const lv = c.charge > 2.5 ? 3 : c.charge > 1.45 ? 2 : c.charge > .65 ? 1 : 0; if (lv && !(vf < 14)) { c.boost = Math.max(c.boost, [0, .5, .95, 1.5][lv]); c.boostMul = Math.max(c.boost > 0 ? c.boostMul : 1, 1.24 + lv * .03); ev('mini', { c, lv }); c.gauge = Math.min(1, c.gauge + .04 * lv); } c.drift = 0; c.charge = 0; }
    if (c.drift && c.ground) { c.charge += dt * (.75 + .55 * Math.max(0, I.steer * c.drift)); c.gauge = Math.min(1, c.gauge + dt * .025); }
    const f = Math.min(1, Math.abs(vf) / 13) * Math.sign(vf || 1), hi = 1 - .16 * clamp((vf - 30) / 30, 0, 1);
    let yr = c.drift ? -(c.drift * 1.28 + c.steer * .82) * sp.turn : -c.steer * 1.92 * sp.turn * hi; if (!c.ground && c.wings <= 0) yr *= .45; if (c.stick > 0) yr *= .6; c.yaw = wrapA(c.yaw + yr * f * dt);
    // แรงขับ
    let mul = 1; c.rough = Math.abs(c.d) > T.hw[c.i] + .4 && c.ground; if (c.rough) mul *= 1 - .46 * sp.rough; if (c.slow > 0) mul *= .7; if (c.stick > 0) mul *= .3; if (c.emp > 0) mul *= .74; if (c.over > 0) mul *= 1.06; if (c.wings > 0) mul *= 1.36; if (c.drift) mul *= .965; if (c.boost > 0) mul *= c.stick > 0 ? 1.1 : c.boostMul; else c.boostMul = 1;
    if (c.ai && !c.done) mul *= level.speed * c.skill * (1 + clamp((pace() - c.prog) / 220, -1, 1) * level.rubber); if (c.done) mul *= .72;
    const top = sp.top * mul;
    if (c.ground || c.boost > 0 || c.wings > 0) {
      if (c.boost > 0) vf += (vf < top ? 78 : 0) * dt; else if (I.gas > 0 && vf < top) vf += sp.acc * 1.65 * (1 - vf / top) * I.gas * dt + 2.5 * dt;
      if (vf > top) vf += (top - vf) * Math.min(1, dt * (c.stick > 0 ? 6 : 1.7)); if (I.brake) vf -= (vf > 0 ? 58 : 16) * dt * (vf < -11 ? 0 : 1); if (!I.gas && !I.brake && c.boost <= 0) vf *= Math.exp(-dt * .75); if (c.spin > 0) vf *= Math.exp(-dt * 1.5);
    }
    const grip = c.ground ? (c.drift ? 4.4 : c.spin > 0 ? 1.2 : 7.6) * sp.grip * (c.rough ? .8 : 1) : c.wings > 0 ? 5 : .25, keep = Math.exp(-grip * dt), lost = Math.abs(vl) * (1 - keep); vl *= keep; if (c.ground && vf > 5 && I.gas) vf += lost * .42 * Math.min(1, Math.abs(vl) / (vf + 1) * 2.5);
    c.vf = vf; c.vl = vl; const s2 = Math.sin(c.yaw), c2 = Math.cos(c.yaw); // หมุนเฉพาะหน้ารถ ความเร็วเดิมยังอยู่ จึงไถลได้
    const ox = sy * vf + cy * vl, oz = cy * vf - sy * vl; c.vx = ox; c.vz = oz; c.x += c.vx * dt; c.z += c.vz * dt; void s2; void c2;
    // สนาม กำแพง
    T.locate(c.x, c.z, c.i, tmp); let lim = tmp.hw + tmp.sh - sp.radius * .62; c.wall = 0;
    if (Math.abs(tmp.d) > lim) {
      const sd = Math.sign(tmp.d), over = Math.abs(tmp.d) - lim, nx = -tmp.tz * sd, nz = tmp.tx * sd, vn = c.vx * nx + c.vz * nz; c.x -= nx * over; c.z -= nz * over; c.wall = sd;
      if (vn > 0) { c.vx -= nx * vn * 1.28; c.vz -= nz * vn * 1.28; const hit = Math.min(1, vn / 30); c.vx *= 1 - hit * .3; c.vz *= 1 - hit * .3; if (vn > 5) { ev('bump', { c, v: vn, x: c.x + nx * 1.6, y: c.y + .6, z: c.z + nz * 1.6 }); const ta = Math.atan2(tmp.tx, tmp.tz), da = wrapA(ta - c.yaw); if (Math.abs(da) < 1.5) c.yaw = wrapA(c.yaw + da * .35 * hit); } else if (vf > 12 && rnd() < .5) ev('scrape', { c, x: c.x + nx * 1.5, y: c.y + .4, z: c.z + nz * 1.5 }); }
      tmp.d = sd * lim;
    }
    let ds = tmp.s - c.s; if (ds > T.L / 2) ds -= T.L; else if (ds < -T.L / 2) ds += T.L; c.prog += ds; c.s = tmp.s; c.d = tmp.d; c.i = tmp.i;
    const dot = c.vx * tmp.tx + c.vz * tmp.tz; c.wrong = dot < -4 ? c.wrong + dt : 0;
    // พื้นและการลอยตัว
    const gy = T.height(c.s, c.d), oy = c.y; const fly = c.wings > .25; if (fly) c.vy = clamp((gy + 3.7 - c.y) * 4.5, -20, 16); else c.vy -= G * dt; const ny = c.y + c.vy * dt;
    if (!fly && (ny <= gy || (c.ground && ny - gy < .42 && c.vy < 9))) {
      if (!c.ground && c.air > .28) { ev('land', { c, v: -c.vy }); }
      if (c.slam && c.air > .3) { c.slam = 0; c.boost = Math.max(c.boost, 1.2); c.boostMul = Math.max(1.28, c.boostMul); slamHit(c, gy); }
      c.y = gy; c.vy = c.ground ? clamp((gy - oy) / dt, -18, 14) : 0; c.ground = true; c.air = 0;
    } else { c.y = ny; if (ny - gy > .3) { c.ground = false; c.air += dt; } }
    if (c.ground) for (const b of T.boosts) { const q = c.s - b.s; if (q > 0 && q < b.len && Math.abs(c.d - b.lat) < b.hw + .8 && c.boost < .7) { c.boost = .95; c.boostMul = Math.max(1.32, c.boostMul); ev('boost', { c }); } }
    }
    // อาวุธ
    for (const w of c.w) { if (w.cd > 0) w.cd -= dt; w.kick = Math.max(0, (w.kick || 0) - dt * 7); if (w.part.mag) { w.idle += dt; if (w.re > 0) { w.re -= dt; if (w.re <= 0) { w.re = 0; w.n = w.part.mag; ev('reloaded', { c, w }); } } else if (w.n < w.part.mag && w.idle > 2.6) { w.n = Math.min(w.part.mag, w.n + w.part.mag * dt / w.part.reload); } } if (TURRET[w.slot] && w.part.type === 'gun') aim(c, w, dt); }
    if (S.state === 'race' && !c.done) {
      if (c.emp <= 0) { if (I.fire) for (const w of c.w) if (w.part.type === 'gun') { if (c.ai && !TURRET[w.slot] && w.part.id !== 'missile' && !findTarget(c, AIM[w.slot], CONE[w.slot] * 1.5, w.part.range)) continue; fireGun(c, w); } if (I.trap && !c.trapHeld) for (const w of c.w) if (w.part.type === 'trap') dropTrap(c, w); }
      c.trapHeld = I.trap && !c.ai; if (I.power) usePower(c);
      for (const k of S.crates) if (k.off <= 0 && Math.abs(k.x - c.x) < 2.5 && Math.abs(k.z - c.z) < 2.5 && Math.abs(k.y - c.y) < (c.wings > 0 ? 5 : 3)) { k.off = 5; note('c', S.crates.indexOf(k)); if (k.kind === 'fix') c.hp = Math.min(sp.hp, c.hp + sp.hp * .3); else { for (const w of c.w) if (w.part.mag) { w.n = w.part.mag; w.re = 0; } c.gauge = Math.min(1, c.gauge + .2); } ev('crate', { c, kind: k.kind, x: k.x, y: k.y + 1, z: k.z }); }
      const lap = Math.floor(c.prog / T.L); c.lapT += dt;
      if (lap > c.lap) { const t = c.lapT; c.lapT = 0; if (!c.best || t < c.best) c.best = t; c.lap = lap; if (lap >= laps) { c.done = S.time; c.rank = ++S.finished; if (online) c.done = Math.round(c.done * 1000) / 1000, c.rank = 1 + S.cars.filter(o => o !== c && o.done && o.done < c.done).length; c.shield = c.over = c.boost = c.train = c.wings = c.yak = c.drone = c.rain = 0; ev('finish', { c }); } else ev('lap', { c, lap, time: t }); }
    }
    // AI ติดขัดให้วางใหม่
    if ((c.ai || c.auto) && S.state === 'race') { c.stuck = Math.abs(c.vf) < 4 && c.spin <= 0 && c.stick <= 0 ? c.stuck + dt : 0; if (c.stuck > 2.2 || c.wrong > 2.5) { c.wrong = 0; S.reset(c); } }
  }

  function collide(dt) {
    const C = S.cars;
    for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) {
      const a = C[i], b = C[j]; if (a.dead || b.dead || a.net && b.net) continue; const dx = b.x - a.x, dz = b.z - a.z, dy = b.y - a.y; if (Math.abs(dy) > 2.2) continue;
      const q = Math.hypot(dx, dz) || .01;
      for (const [u, v, sx] of [[a, b, 1], [b, a, -1]]) for (const w of u.w) if (w.part.id === 'blade' && S.state === 'race') { const m = mount(u, w.slot, 0), base = u.yaw + AIM[w.slot], mx = m.x + Math.sin(base) * (TURRET[w.slot] ? 0 : 1.1), mz = m.z + Math.cos(base) * (TURRET[w.slot] ? 0 : 1.1), R = (w.part.reach + (TURRET[w.slot] ? 1 : 0)) * (u.over > 0 ? 1.4 : 1); if (Math.hypot(v.x - mx, v.z - mz) < R + v.sp.radius * .55 && u.emp <= 0) { hurt(v, w.part.dmg * dt * (u.over > 0 ? 1.5 : 1), u, u.x, u.z, 'blade'); w.cut = .12; } void sx; }
      const R = (a.sp.radius + b.sp.radius) * .92; if (q >= R) continue;
      const nx = dx / q, nz = dz / q, ma = a.sp.mass * (a.ram > 0 ? 3 : 1), mb = b.sp.mass * (b.ram > 0 ? 3 : 1), M = ma + mb, pen = R - q, ka = a.net ? 0 : b.net ? Math.max(.7, mb / M) : mb / M, kb = b.net ? 0 : a.net ? Math.max(.7, ma / M) : ma / M; a.x -= nx * pen * ka; a.z -= nz * pen * ka; b.x += nx * pen * kb; b.z += nz * pen * kb;
      const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (rv < 0) { const J = -rv * 1.45 * ma * mb / M; if (!a.net) { a.vx -= nx * J / ma; a.vz -= nz * J / ma; } if (!b.net) { b.vx += nx * J / mb; b.vz += nz * J / mb; } if (rv < -4) ev('bump', { c: a, o: b, v: -rv, x: a.x + nx * 1.6, y: a.y + .8, z: a.z + nz * 1.6 }); }
      for (const [u, v] of [[a, b], [b, a]]) { if (u.ram > 0 && v.inv <= 0 && !(v.spin > 0) && !(v.net && v.rammed > S.time)) { v.rammed = S.time + .8; hurt(v, 16, u, u.x, u.z, 'ram'); knock(v, u.x, u.z, 14, 7); spinOut(v, .8); } if (u.sp.ram && rv < -5 && u.vf > v.vf && Math.abs(wrapA(Math.atan2(v.x - u.x, v.z - u.z) - u.yaw)) < .8 && !(v.plowed > S.time)) { v.plowed = S.time + .8; hurt(v, u.sp.ram, u, u.x, u.z, 'ram'); knock(v, u.x, u.z, 9, 4); } if (u.sp.scrape) hurt(v, u.sp.scrape * dt, u, u.x, u.z, 'burn'); }
    }
  }

  function stepShots(dt0) {
    for (const b of S.shots) {
      const dt = S.tstop > 0 && b.from !== S.tby ? dt0 * .3 : dt0;
      b.life -= dt; b.px = b.x; b.py = b.y; b.pz = b.z;
      if (b.type === 'missile') {
        T.locate(b.x, b.z, b.i, tmp3); let ax = null, az; const t = b.tgt;
        if (t && !t.dead && !t.done) { t.lock = Math.max(t.lock, .25); b.v = Math.max(b.v, Math.abs(t.vf) + 24); let ds = Math.abs(t.s - tmp3.s); if (ds > T.L / 2) ds = T.L - ds; if (ds < 34) { ax = t.x + t.vx * .08; az = t.z + t.vz * .08; } }
        if (ax === null) { const e = T.at(tmp3.s + (b.back ? -15 : 15), clamp(tmp3.d * .8, -6, 6), tmp2); ax = e.x; az = e.z; }
        const e = wrapA(Math.atan2(ax - b.x, az - b.z) - b.a); b.a += clamp(e, -dt * 5.2, dt * 5.2);
      }
      const sx = Math.sin(b.a), cz = Math.cos(b.a), n = b.v > 110 ? 2 : 1; let hit = null; if (b.type === 'disc') b.age += dt;
      for (let k = 0; k < n && !hit; k++) {
        b.x += sx * b.v * dt / n; b.z += cz * b.v * dt / n;
        for (const o of S.cars) if ((o !== b.from || b.age > 1.2) && !o.dead && Math.abs(o.y + .8 - b.y) < 3 && (o.x - b.x) ** 2 + (o.z - b.z) ** 2 < (o.sp.radius + .25) ** 2) { hit = o; break; }
      }
      T.locate(b.x, b.z, b.i, tmp3, 6); b.i = tmp3.i; const gy = T.height(tmp3.s, tmp3.d) + 1.05; b.y += (gy - b.y) * Math.min(1, dt * 9); if (b.y < gy - .5) b.y = gy - .5;
      const wall = Math.abs(tmp3.d) > tmp3.hw + tmp3.sh + 1;
      if (hit) {
        if (hit.shield > 0) { b.a = wrapA(Math.atan2(b.x - hit.x, b.z - hit.z)); b.tgt = b.from; b.from = hit; b.life = 1.4; b.x += Math.sin(b.a) * 2; b.z += Math.cos(b.a) * 2; ev('block', { c: hit }); continue; }
        b.life = 0; if (b.type === 'mg') hurt(hit, b.dmg, b.from, b.x - sx * 3, b.z - cz * 3, 'mg'); else if (b.type === 'ice') { hurt(hit, b.dmg, b.from, b.x - sx * 3, b.z - cz * 3, 'ice'); if (hit.inv <= 0) { hit.slow = Math.max(hit.slow, b.p.slow); hit.ice = b.p.slow; } ev('shatter', { x: b.x, y: b.y, z: b.z }); } else if (b.type === 'disc') { hurt(hit, b.dmg, b.from, b.x - sx * 3, b.z - cz * 3, 'disc'); spinOut(hit, b.p.spin); } else explode(b.x, b.y, b.z, b.p.splash, b.dmg, b.from, { knock: b.p.knock || 6, spin: b.p.spin, up: b.type === 'missile' ? 6 : 4, kind: b.type });
      } else if (wall && b.type === 'disc' && b.left-- > 0) { const sd = Math.sign(tmp3.d), nx = -tmp3.tz * sd, nz = tmp3.tx * sd, vn = sx * nx + cz * nz; if (vn > 0) b.a = Math.atan2(sx - 2 * vn * nx, cz - 2 * vn * nz); b.x -= nx * 1.4; b.z -= nz * 1.4; ev('ping', { x: b.x, y: b.y, z: b.z, big: 1 }); }
      else if (wall) { b.life = 0; if (b.type === 'mg' || b.type === 'ice' || b.type === 'disc') ev('ping', { x: b.x, y: b.y, z: b.z }); else explode(b.x, b.y, b.z, b.p.splash, b.dmg, b.from, { knock: 6, kind: b.type }); }
      else if (b.life <= 0 && (b.type === 'cannon' || b.type === 'missile')) explode(b.x, b.y, b.z, b.p.splash, b.dmg, b.from, { knock: 6, kind: b.type });
    }
    S.shots = S.shots.filter(b => b.life > 0);
  }

  function stepTraps(dt) {
    for (const t of S.traps) {
      if (t.fly > 0) { t.fly -= dt; if (t.fly <= 0) ev('trapLand', { trap: t }); continue; }
      t.age += dt; t.life -= dt;
      for (const c of S.cars) {
        if (t.life <= 0) break; if (c.net || c.dead || c.done || c.inv > 0 || c.y - t.y > 1.3 || (c === t.from && t.age < 2)) continue; if (t.last === c && t.age - t.lastT < 2) continue;
        const q = Math.hypot(c.x - t.x, c.z - t.z); if (q > t.r + (t.type === 'mine' ? .8 : 0)) continue; const W = c.sp;
        if (t.type === 'mine') { t.life = 0; note('u', c.id, t.from.id, t.n); explode(t.x, t.y + .5, t.z, 6, t.p.dmg, t.from, { knock: 7, up: 11, spin: .8, kind: 'mine', self: c === t.from }); break; }
        if (c.shield > 0 || W.floats) continue; if (t.type === 'oil' && W.noOil) continue;
        t.last = c; t.lastT = t.age; note('u', c.id, t.from.id, t.n); if (--t.uses <= 0) t.life = Math.min(t.life, .4);
        if (t.type === 'oil') spinOut(c, t.p.spin); if (t.type === 'nail') { c.slow = Math.max(c.slow, t.p.slow); hurt(c, t.p.dmg, t.from, t.x, t.z, 'nail'); } if (t.type === 'glue') c.stick = t.p.stick; if (!t.from.net) t.from.gauge = Math.min(1, t.from.gauge + .08); ev('trapHit', { c, trap: t });
      }
    }
    S.traps = S.traps.filter(t => t.life > 0);
  }

  S.step = (dt, input) => {
    const me = S.me;
    if (S.state === 'count') {
      const a = Math.ceil(S.count); S.count -= dt; const b = Math.ceil(S.count); if (b < a && b > 0 && b <= 3) ev('count', { n: b });
      if (input && !me.ai) { if (input.gas && me.start < 0) me.start = S.count; if (!input.gas) me.start = -1; }
      for (const c of S.cars) { c.px = c.x; c.pz = c.z; c.py = c.y; c.pyaw = c.yaw; }
      if (S.count <= 0) { S.state = 'race'; ev('go', {}); if (me.start > .05 && me.start < .75) { me.boost = 1.2; me.boostMul = 1.35; ev('mini', { c: me, lv: 3, start: 1 }); } for (const c of S.cars) if (c.ai && !c.net && rnd() < level.aim * .5) { c.boost = .7; c.boostMul = 1.25; } }
      return;
    }
    S.time += dt;
    for (const c of S.cars) stepCar(c, c.net ? OFF : c.ai || c.auto || c.done ? think(c, dt) : input || OFF, dt);
    collide(dt); stepShots(dt); stepTraps(dt); stepFields(dt); for (const k of S.crates) if (k.off > 0) k.off -= dt;
    S.order.sort((a, b) => (a.done && b.done ? a.done - b.done : a.done ? -1 : b.done ? 1 : b.prog - a.prog)); S.order.forEach((c, k) => { c.rank = k + 1; });
    if (S.state === 'race' && S.cars.every(c => c.done)) S.state = 'done';
  };
  // ---------- รถที่เครื่องอื่นคุม ----------
  const place = (c, prog, d, h) => { const p = T.at(prog, d, tmp); c.prog = prog; c.d = d; c.s = T.wrapS(prog); c.i = p.i; c.x = p.x; c.z = p.z; c.y = p.y + h; c.yaw = wrapA(p.yaw + c.da); };
  // เดาตำแหน่งตอนนี้จากข้อมูลล่าสุดตามแนวโค้งของสนาม แล้วค่อย ๆ ดึงเข้าหาค่าจริง
  function guess(c) { const n = c.snap, late = S.time - n.t, age = clamp(late, 0, .7), fall = n.air && !(c.wings > 0); return { late, prog: n.prog + n.vs * age, d: n.d + n.vd * Math.min(age, .25), h: n.air ? Math.max(0, n.h + n.vy * Math.min(age, fall ? .7 : .15) - (fall ? G / 2 * age * age : 0)) : 0 }; }
  function puppet(c, dt) {
    const n = c.snap; for (const k of TIMERS) if (c[k] > 0) c[k] = Math.max(k === 'dead' ? .01 : 0, c[k] - dt); if (c.lock > 0) c.lock -= dt;
    if (!n || c.dead > 0) return; const g = guess(c), k = 1 - Math.exp(-dt * 9), lap = Math.floor(c.prog / T.L);
    c.h = (c.h || 0) + (g.h - (c.h || 0)) * Math.min(1, dt * 16); c.da = wrapA(c.da + wrapA(n.da - c.da) * k); const run = g.late < .7 ? n.vs * dt : 0, e = g.prog - c.prog - run;
    if (Math.abs(e) > 24) place(c, g.prog, g.d, c.h); else place(c, c.prog + run + e * k, c.d + (g.d - c.d) * k, c.h);
    const live = g.late < .7 ? 1 : 0, sy = Math.sin(c.yaw), cy = Math.cos(c.yaw); c.vf = n.vf * live; c.vl = n.vl * live; c.vx = sy * c.vf + cy * c.vl; c.vz = cy * c.vf - sy * c.vl; c.ground = !n.air; c.air = n.air ? c.air + dt : 0; c.vy = n.air ? n.vy : 0; c.steer += (n.steer - c.steer) * Math.min(1, dt * 11);
    if (c.drift) c.charge += dt * .9; c.rough = c.ground && Math.abs(c.d) > T.hw[c.i] + .4; c.gauge = Math.min(1, c.gauge + (c.done ? 0 : dt / c.power.cd)); const l2 = Math.floor(c.prog / T.L); c.lapT = l2 > lap ? 0 : c.lapT + dt; c.lap = Math.max(c.lap, l2);
    for (const w of c.w) { w.kick = Math.max(0, (w.kick || 0) - dt * 7); if (w.part.type !== 'gun') continue; if (TURRET[w.slot]) aim(c, w, dt); w.cd = Math.max(0, w.cd - dt); if (w.q > 0 && w.cd <= 0) { w.q--; w.cd = w.q ? .02 : w.part.cd * .4; fireGun(c, w); } }
  }
  // ข้อมูลชุดใหม่ของรถหนึ่งคันจากเจ้าของ (n.t คือเวลาแข่งตอนที่ส่ง)
  S.put = (c, n) => {
    if (!c.net || c.snap && n.t <= c.snap.t) return; const first = !c.snap, dead = c.dead > 0, age = clamp(S.time - n.t, 0, 1); c.snap = n;
    for (const k of TIMERS) c[k] = n[k] ? Math.max(.01, n[k] - age) : 0; c.hp = n.hp; c.gauge = n.gauge; c.best = n.best; c.kills = Math.max(c.kills, n.kills); c.wrecks = Math.max(c.wrecks, n.wrecks);
    if (n.drift !== c.drift) { c.drift = n.drift; c.charge = 0; } if (n.drift) c.charge = Math.max(c.charge, n.charge);
    n.guns.forEach((f, i) => { const w = c.w[i]; if (!w) return; const q = (f - w.f + 1000) % 1000; w.f = f; if (!first && q < 500) w.q = Math.min(4, w.q + q); });
    n.tk.forEach((v, i) => { const o = S.cars[i], q = v - c.tk[i]; if (!o || !(q > 0)) return; c.tk[i] = v; if (!o.net && !first) { o.dealt += q; if (!o.done) o.gauge = Math.min(1, o.gauge + q * .005); } });
    if (n.dead) { if (!dead) ev('wreck', { c, from: null, x: c.x, y: c.y, z: c.z }); }
    else if (first || dead || c.jump) { const g = guess(c), j = c.jump; c.da = n.da; c.h = g.h; place(c, g.prog, g.d, g.h); c.px = c.x; c.py = c.y; c.pz = c.z; c.pyaw = c.yaw; c.jump = null; if (dead) ev('respawn', { c }); if (j) ev('warp', { c, ox: j[0], oy: j[1], oz: j[2] }); }
    if (c.slam && !n.slam && !n.dead) slamHit(c, T.height(c.s, c.d)); c.slam = n.slam;
    if (n.done && !c.done) { c.done = n.done; ev('finish', { c }); }
  };
  // เหตุการณ์จากเครื่องอื่น: p ใช้พลัง, t วางกับดัก, u กับดักถูกเหยียบ, w รถพัง, c เก็บกล่อง
  S.hear = (a, ok) => {
    const c = S.cars[a[1]]; if (a[0] === 'c') { const k = S.crates[a[1]]; if (k) k.off = 5; return; } if (!c || !c.net || !ok(c)) return;
    if (a[0] === 'w') { const f = S.cars[a[2]]; if (!c.dead) wreck(c, f && f !== c ? f : null); }
    if (a[0] === 'p' && !c.dead) { const x = a.slice(2, 5).map(v => v / 10); if ((c.power.id === 'hole' || c.power.id === 'storm') && !(x.length === 3 && x.every(Number.isFinite))) return; cast(c, x); }
    if (a[0] === 't') { const w = c.w.find(w => w.slot === a[2]); if (w && w.part.type === 'trap' && Number.isFinite(a[3] + a[4] + a[5])) { c.trapN = Math.max(c.trapN, a[3]); w.kick = 1; layTrap(c, w, a[4] / 10, clamp(a[5] / 10, -14, 14), .3, a[3], !!a[6]); } }
    if (a[0] === 'u') { const t = S.traps.find(t => t.from.id === a[2] && t.n === a[3]); if (!t) return; if (t.fly > 0) t.fly = 0; if (t.type === 'mine') { t.life = 0; explode(t.x, t.y + .5, t.z, 6, t.p.dmg, t.from, { knock: 7, up: 11, spin: .8, kind: 'mine', self: c === t.from }); return; } t.last = c; t.lastT = t.age; if (--t.uses <= 0) t.life = Math.min(t.life, .4); if (!t.from.net) t.from.gauge = Math.min(1, t.from.gauge + .08); ev('trapHit', { c, trap: t }); }
  };
  // รับหรือคืนการคุมรถ (auto = ให้คอมขับแทนคนที่หลุดไป)
  S.own = (c, mine, auto) => { if (mine) { if (c.net) { c.net = false; c.snap = null; c.jump = null; c.boostMul = 1.3; if (c.ground) c.vy = 0; for (const w of c.w) { w.q = 0; w.cd = 0; w.n = w.part.mag || 0; w.re = 0; } } c.auto = !!auto; } else { if (!c.net) { c.net = true; c.snap = null; for (const w of c.w) w.q = 0; } c.auto = false; } };
  // กระโดดตามเวลากลาง ใช้ตอนกลับมาจากแอปอื่น
  S.skip = t => { if (t > S.time) { S.time = t; S.shots.length = 0; } };
  S.results = () => S.order.map(c => { const left = laps * T.L - c.prog; return { c, rank: c.rank, time: c.done || S.time + left / (c.sp.top * .88), est: !c.done, best: c.best, kills: c.kills, wrecks: c.wrecks, dealt: c.dealt }; });
  return S;
}
