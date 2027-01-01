// ทำให้การแข่งของทุกเครื่องตรงกัน ไม่ยุ่งกับการวาดภาพหรือเครือข่าย จึงทดสอบใน Node ได้
// หลักคิด: เจ้าของรถตัดสินเรื่องรถตัวเองทั้งหมด (ตำแหน่ง พลังชีวิต โดนอะไร) เครื่องอื่นแค่แสดงตาม
// รถคอมและรถของคนที่หลุดไป มีเครื่องเดียวที่คุมเรียกว่า "คนขับแทน" ถ้าเครื่องนั้นหลุด คนถัดไปรับช่วงต่อ
import { TIMERS } from './sim.js';

const R = Math.round, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), o1 = {}, o2 = {};
const STALE = 3000, KEEP = 3000, STEP = 1 / 60;

// รถหนึ่งคันเป็นรายการตัวเลขสั้น ๆ
export function encode(S, c) {
  const T = S.T, dt = .1; T.locate(c.x + c.vx * dt, c.z + c.vz * dt, c.i, o1); let ds = o1.s - c.s; if (ds > T.L / 2) ds -= T.L; else if (ds < -T.L / 2) ds += T.L; T.at(c.s, 0, o2);
  const still = S.state !== 'race' || c.dead > 0, air = !c.ground, tm = []; TIMERS.forEach((k, i) => { if (c[k] > .02) tm.push(i, R(c[k] * 100)); });
  return [c.id, R(c.prog * 100), R(c.d * 100), still ? 0 : R(ds / dt * 10), still ? 0 : R((o1.d - c.d) / dt * 10), air ? R((c.y - T.height(c.s, c.d)) * 50) : 0, air ? R(c.vy * 10) : 0, R(wrap(c.yaw - o2.yaw) * 1000), R(c.vf * 10), R(c.vl * 10), R(c.steer * 50), R(c.hp * 10), R(c.gauge * 100), (air ? 1 : 0) + (c.slam ? 2 : 0) + (c.drift > 0 ? 4 : c.drift < 0 ? 8 : 0), R(c.charge * 10), R(c.done * 1000), R(c.best * 1000), c.kills, c.wrecks, tm, c.w.map(w => w.f), c.tk.some(v => v >= 1) ? c.tk.map(v => Math.floor(v)) : []];
}
const isNum = v => typeof v === 'number' && Number.isFinite(v);
export function decode(a, t) {
  if (!Array.isArray(a) || a.length !== 22 || !a.slice(0, 19).every(isNum) || !a.slice(19).every(l => Array.isArray(l) && l.length <= 40 && l.every(isNum))) return null;
  const n = { t, prog: a[1] / 100, d: clamp(a[2] / 100, -30, 30), vs: clamp(a[3] / 10, -140, 140), vd: clamp(a[4] / 10, -90, 90), h: clamp(a[5] / 50, 0, 40), vy: clamp(a[6] / 10, -60, 60), da: a[7] / 1000, vf: clamp(a[8] / 10, -140, 140), vl: clamp(a[9] / 10, -90, 90), steer: clamp(a[10] / 50, -1, 1), hp: a[11] / 10, gauge: clamp(a[12] / 100, 0, 1), air: a[13] & 1, slam: a[13] >> 1 & 1, drift: a[13] & 4 ? 1 : a[13] & 8 ? -1 : 0, charge: a[14] / 10, done: a[15] / 1000, best: a[16] / 1000, kills: a[17], wrecks: a[18], guns: a[20], tk: a[21] };
  for (let i = 0; i + 1 < a[19].length; i += 2) if (TIMERS[a[19][i]]) n[TIMERS[a[19][i]]] = clamp(a[19][i + 1] / 100, 0, 12); return n;
}

export class RaceSync {
  // grid[k] = ป้ายเครื่องของคนที่ขับคันที่ k หรือ '#n' ถ้าเป็นคอม, get(ป้าย) = ข้อมูลล่าสุดของเครื่องนั้น
  constructor({ S, id, grid, me, first, get, linked = () => true }) {
    Object.assign(this, { S, id, grid, me, get, linked, my: grid.indexOf(me), epoch: first === me ? 1 : 0, top: 1, seq: 0, evs: [], evn: 0, seen: new Map(), host: null, mask: 0, lone: 0, notes: [] });
    grid.forEach((g, k) => { const c = S.cars[k]; c.bot = g[0] === '#'; });
  }
  fresh(g, now) { if (g === this.me) return true; const q = this.seen.get(g); return !!q && !q.gone && !q.away && now - q.at < STALE; }
  owner(k) { return this.mask >> k & 1 ? this.host : this.grid[k]; }

  update(now) {
    const { S, grid, me } = this, fresh = []; const people = grid.filter(g => g[0] !== '#');
    for (const g of people) { if (g === me) continue; const q = this.get(g), had = this.seen.get(g); if (!q) { if (had) had.gone = true; continue; } const p = q.p, ok = p && p.i === this.id && isNum(p.n) && isNum(p.t) && Array.isArray(p.c) && Array.isArray(p.v); if (!ok) { if (had) had.gone = true; continue; } const h = had || { n: -1, ev: -1, at: 0 }; h.gone = false; h.away = !!q.away; if (p.n !== h.n) { h.n = p.n; h.at = q.at; h.p = p; h.e = isNum(p.e) ? p.e : 0; h.m = isNum(p.m) ? p.m : 0; fresh.push([g, h]); this.top = Math.max(this.top, h.e); } this.seen.set(g, h); }
    // ใครเป็นคนขับแทน: รอบมากสุดชนะ เสมอกันดูลำดับกริด
    let best = null, be = 0; for (const g of people) { const e = g === me ? this.epoch : this.fresh(g, now) ? this.seen.get(g).e : 0; if (e > be) { be = e; best = g; } }
    if (!best) { this.lone ||= now; if (now - this.lone > 700 && this.linked() && people.find(g => this.fresh(g, now)) === me) { this.epoch = ++this.top; best = me; } } else this.lone = 0;
    if (best !== me && best) this.epoch = 0; this.host = best;
    if (best === me) { let m = 0; grid.forEach((g, k) => { if (g !== me && (g[0] === '#' || !this.fresh(g, now))) m |= 1 << k; }); this.mask = m; } else if (best) this.mask = this.seen.get(best).m;
    grid.forEach((g, k) => { const c = S.cars[k], mine = best === me && this.mask >> k & 1 ? true : k === this.my && !(this.mask >> k & 1), out = !c.bot && !!(this.mask >> k & 1), last = !mine && !c.net ? decode(encode(S, c), S.time) : null; S.own(c, mine, mine && out); if (last) c.snap = last; if (out !== !!c.out) { c.out = out; if (S.time > 1.5 && !c.done) S.events.push({ t: out ? 'left' : 'back', c }); } });
    for (const [g, h] of fresh) this.apply(g, h);
  }
  apply(g, h) {
    const { S } = this, p = h.p, first = h.ev < 0, mineOf = c => this.owner(c.id) === g; let top = h.ev;
    for (const e of p.v) { if (!Array.isArray(e) || !isNum(e[0]) || e[0] <= h.ev) continue; top = Math.max(top, e[0]); if (first && S.time > 2) continue; S.hear(e.slice(1), mineOf); } h.ev = Math.max(top, 0);
    for (const a of p.c) { const c = Array.isArray(a) && S.cars[a[0]]; if (!c || !c.net || this.owner(a[0]) !== g) continue; const n = decode(a, p.t / 1000); if (n) S.put(c, n); }
  }
  pack(now) {
    const { S } = this; for (const a of S.log) this.evs.push([now, [++this.evn, ...a]]); S.log.length = 0; this.evs = this.evs.filter(e => now - e[0] < KEEP).slice(-16);
    return { i: this.id, n: ++this.seq, e: this.epoch, m: this.host === this.me ? this.mask : 0, t: R((S.state === 'count' ? -S.count : S.time) * 1000), c: S.cars.filter(c => !c.net).map(c => encode(S, c)), v: this.evs.map(e => e[1]) };
  }
  // เดินการจำลองให้ทันเวลากลาง t (วินาทีนับจากไฟเขียว) คืนเศษก้าวไว้เกลี่ยภาพ
  advance(t, input, flush = () => { }) {
    const { S } = this; if (S.state === 'count') { while (S.state === 'count' && S.count > -t) { S.step(STEP, input); flush(); } if (S.state === 'count') return 1; }
    if (t - S.time > .6) S.skip(t - STEP); let n = 0; while (S.time + STEP <= t && n++ < 40) { S.step(STEP, input); flush(); } return clamp((t - S.time) / STEP, 0, 1);
  }
}
