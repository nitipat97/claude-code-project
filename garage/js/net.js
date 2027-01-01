// ห้องออนไลน์: หาห้อง ตั้งห้อง หัวหน้าห้อง นาฬิกากลาง และสั่งเริ่มแข่ง
// ใช้ห้องสดของ Claude (claude.use('room')) ทุกเครื่องประกาศสถานะตัวเองผ่าน presence อย่างเดียว ไม่มีเซิร์ฟเวอร์ของเกม
// ข้อมูลจากเครื่องอื่นถือว่าเชื่อไม่ได้ ต้องผ่าน clean ทุกครั้งก่อนใช้
import { HEADS, CABS, TAILS, WHEELS, LIFTS, POWERS, DECALS, PARTS, SLOTS, PAINTS, RIVALS, LEVELS, byId, cleanDesign, specOf, PRESETS } from './data.js';
import { TRACKS } from './track.js';

export const MAX = 6, INTRO = 2700, COUNT = 3800; const LOAD_WAIT = 30000, isNum = v => typeof v === 'number' && Number.isFinite(v), int = (v, a, b, d) => Number.isInteger(v) && v >= a && v <= b ? v : d, ROOM = /^g-[a-z0-9]{5}$/;
export const cleanName = v => typeof v === 'string' ? [...v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim()].slice(0, 14).join('') : '';

// แบบรถเป็นตัวเลขสั้น ๆ เพราะประกาศได้ครั้งละไม่เกิน 4 KB
const LISTS = [[HEADS, 'head'], [CABS, 'cab'], [TAILS, 'tail'], [WHEELS, 'wf'], [WHEELS, 'wr'], [LIFTS, 'lift'], [POWERS, 'power'], [DECALS, 'decal']], at = (l, id) => l.findIndex(x => x.id === id);
export const packCar = d => [...LISTS.map(([l, k]) => at(l, d[k])), d.paint, d.trim, d.num, ...SLOTS.map(s => at(PARTS, d.slots[s.id]))];
export function openCar(a, name = '') { if (!Array.isArray(a) || !a.every(Number.isInteger)) return cleanDesign({ ...PRESETS[0], name }); const d = { name, slots: {} }; LISTS.forEach(([l, k], i) => { d[k] = l[a[i]]?.id; }); d.paint = a[8]; d.trim = a[9]; d.num = a[10]; SLOTS.forEach((s, i) => { d.slots[s.id] = PARTS[a[11 + i]]?.id || ''; }); const c = cleanDesign(d); return specOf(c).over ? cleanDesign({ ...PRESETS[0], name }) : c; }

// นาฬิกากลาง: วัดเวลาไปกลับกับเครื่องอ้างอิง ใช้ครั้งที่เร็วที่สุดในช่วงหลัง
class Clock {
  constructor(now) { this.now = now; this.off = 0; this.ok = false; this.s = []; this.goal = 0; this.last = now(); }
  time() { return this.now() + this.off; }
  sample(t, l, hold, at) { const rtt = at - l - hold; if (!(rtt >= -5 && rtt < 4000)) return; this.s.push([Math.max(0, rtt), t + rtt / 2 - at, at]); this.s = this.s.filter(q => at - q[2] < 25000).slice(-24); const b = this.s.reduce((a, q) => q[0] < a[0] ? q : a); this.goal = b[1]; this.rtt = b[0]; if (!this.ok && this.s.length >= 3 || Math.abs(this.goal - this.off) > 250 && this.s.length >= 3) { this.off = this.goal; this.ok = true; } }
  slew() { const t = this.now(), dt = t - this.last; this.last = t; if (this.ok && this.s.length) { const e = this.goal - this.off, m = dt * .03; this.off += Math.max(-m, Math.min(m, e)); } }
}

export class Online {
  constructor({ use = () => globalThis.claude?.use?.('room'), now = () => performance.now(), wall = () => Date.now(), rand = Math.random, changed = () => { }, race = () => { }, go = () => { } } = {}) {
    Object.assign(this, { use, now, wall, rand, changed, race, onGo: go, state: 'idle', why: '', lobby: null, room: null, code: null, raw: new Map(), me: null, mine: {}, clock: new Clock(now), cfg: { tr: 0, lv: 'mid', bots: true }, raced: 0, g: null, goAt: 0, name: '', car: null, st: 'room', ready: false, hostId: null, sent: 0, link: true, busy: false, lobbyMine: '' });
  }
  // ---------- ต่อเข้าระบบ ----------
  async open() {
    if (this.state !== 'idle' && this.state !== 'none') return; this.state = 'wait'; this.changed(); let done = false; const fail = why => { if (this.state === 'lobby' || this.state === 'wait') { this.state = 'none'; this.why = why; this.lobby = null; this.changed(); } };
    const p = Promise.resolve().then(() => this.use()).catch(() => null), late = setTimeout(() => { if (!done) fail('slow'); }, 15000), r = await p; done = true; clearTimeout(late); if (this.lobby) return;
    if (!r) return fail('off'); this.lobby = r; const bad = e => { this.lost(e?.code || ''); };
    this.off = [r.onPeers(() => this.changed(), bad), r.onConnection(v => { this.link = v; if (v && this.state === 'wait') this.state = 'lobby'; this.changed(); }, bad)];
    if (r.connected()) { this.state = 'lobby'; } else setTimeout(() => { if (this.state === 'wait') { this.off.forEach(f => f()); fail('off'); } }, 12000); this.changed();
  }
  lost(code) { this.lobby = null; this.room = null; this.state = 'none'; this.why = code === 'revoked' ? 'revoked' : 'off'; this.changed(); }
  // ห้องที่เปิดอยู่ตอนนี้ และจำนวนคนที่เปิดหน้าเกมไว้
  rooms() { const L = new Map(); for (const p of this.lobby?.peers() || []) { const q = p.presence || {}, r = q.r; if (p.sameTab || typeof r !== 'string' || !ROOM.test(r) || !q.hs) continue; L.set(r, { id: r, host: cleanName(q.n) || 'เพื่อน', n: int(q.k, 1, 99, 1), tr: int(q.tr, 0, TRACKS.length - 1, 0), busy: !!q.b }); } return [...L.values()]; }
  around() { return (this.lobby?.peers() || []).filter(p => !p.sameTab && p.kind !== 'agent').length; }
  // ---------- ห้อง ----------
  create() { const id = 'g-' + Array.from({ length: 5 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(this.rand() * 31)]).join(''); return this.enter(id, true); }
  async enter(id, own) {
    if (!this.lobby || this.busy || !ROOM.test(id)) return false; this.busy = true; this.changed();
    try { const r = await this.lobby.join(id); this.room = r; this.code = id; this.raw = new Map(); this.me = null; this.clock = new Clock(this.now); if (own) this.clock.ok = true; this.mine = {}; this.epoch = own ? 1 : 0; this.top = 1; this.lone = 0; this.at = this.now(); this.ready = false; this.st = 'room'; this.raced = 0; this.g = null; this.goAt = 0; this.saw = null; this.state = 'room'; const gone = () => { if (this.room === r) { this.room = null; this.state = this.lobby ? 'lobby' : 'none'; this.why = 'cut'; this.changed(); } }; r.onPeers(c => this.heard(c.peers), gone); this.set({ v: 1, j: this.wall(), n: this.name, d: this.car, st: 'room', rd: 0, h: this.epoch, ...(own ? { cfg: this.cfg } : {}) }); this.heard(r.peers()); this.err = ''; return true; } catch (e) { this.err = e?.code === 'limit_reached' ? 'ห้องออนไลน์เต็มชั่วคราว รอสักครู่แล้วลองใหม่' : 'เข้าห้องไม่ได้ ลองใหม่อีกครั้ง'; return false; } finally { this.busy = false; this.tell(); this.changed(); }
  }
  leave() { const r = this.room; this.room = null; this.code = null; this.g = null; this.goAt = 0; if (this.state === 'room') this.state = 'lobby'; r?.leave?.()?.catch?.(() => { }); this.tell(); this.changed(); }
  set(o) { if (!this.room) return; Object.assign(this.mine, o); this.room.presence(o)?.catch?.(e => { if (e?.code === 'invalid_argument') console.error(e.message); }); }
  // บอกคนนอกห้องว่าห้องนี้เปิดอยู่ (เฉพาะหัวหน้าห้องประกาศ)
  tell() { if (!this.lobby) return; const h = this.room && this.isHost(), o = h ? { r: this.code, hs: 1, n: this.name, k: Math.max(1, this.raw.size), tr: this.cfg.tr, b: this.racing() ? 1 : null } : { r: null, hs: null, n: null, k: null, tr: null, b: null }, s = JSON.stringify(o), t = this.now(); if (s === this.lobbyMine && !(h && t - this.told > 4000)) return; this.lobbyMine = s; this.told = t; this.lobby.presence(o)?.catch?.(() => { }); }
  heard(peers) {
    const t = this.now(), on = new Set(); for (const p of peers) { if (p.kind === 'agent') continue; on.add(p.peer); if (p.sameTab) this.me = p.peer; const q = this.raw.get(p.peer); if (q?.pr === p.presence) continue; const pr = p.presence || {}; this.raw.set(p.peer, { pr, at: t, me: p.sameTab }); if (p.peer === this.ref() && Array.isArray(pr.e) && isNum(pr.t)) for (const e of pr.e) if (Array.isArray(e) && e[0] === this.me && isNum(e[1]) && isNum(e[2])) this.clock.sample(pr.t, e[1], e[2], t); }
    for (const k of this.raw.keys()) if (!on.has(k)) this.raw.delete(k); this.tick(); this.changed();
  }
  ref() { return this.driver?.() || this.hostId; } // ใครเป็นเครื่องอ้างอิงเวลา
  peer(k) { const q = this.raw.get(k); return q ? { p: q.pr.p, at: q.at, away: q.pr.aw } : null; }
  isHost() { return !!this.me && this.hostId === this.me; }
  players() { return [...this.raw].map(([k, q]) => { const p = q.pr; return { id: k, me: k === this.me, j: isNum(p.j) ? p.j : 9e15, name: cleanName(p.n) || 'เพื่อน', d: p.d, ready: !!p.rd, st: ['room', 'garage', 'load', 'race'].includes(p.st) ? p.st : 'room', away: !!p.aw, host: k === this.hostId, joined: isNum(p.v) }; }).filter(p => p.joined).sort((a, b) => a.j - b.j || (a.id < b.id ? -1 : 1)); }
  racing() { return this.players().some(p => !p.me && (p.st === 'race' || p.st === 'load')); }

  // เรียกถี่ ๆ ทั้งในห้องและตอนแข่ง
  tick() {
    if (!this.room || !this.me) return; const t = this.now(), L = this.players(); let best = null, be = 0; for (const p of L) { const q = this.raw.get(p.id), h = p.me ? this.epoch : int(q.pr.h, 0, 1e6, 0); this.top = Math.max(this.top, h); if (!p.me && t - q.at > 45000) continue; if (h > be || h === be && h && p.id < best) { be = h; best = p.id; } }
    const alive = L.filter(p => p.me || t - this.raw.get(p.id).at < 45000);
    if (!best) { this.lone ||= t; if (t - this.at > 1800 && t - this.lone > 900 && alive[0]?.me) { this.epoch = ++this.top; best = this.me; if (this.saw) this.cfg = { ...this.cfg, ...this.saw.cfg }; this.clock.ok = true; this.set({ h: this.epoch, cfg: this.cfg, ...(this.saw?.g ? { g: this.saw.g, go: this.saw.go } : {}) }); } } else this.lone = 0;
    if (best && best !== this.me && this.epoch) { this.epoch = 0; this.set({ h: 0, cfg: null, g: null, go: null }); }
    if (best !== this.hostId) { this.hostId = best; this.changed(); }
    const hp = best && this.raw.get(best)?.pr; if (hp && best !== this.me) { this.cfg = cleanCfg(hp.cfg); if (hp.cfg) this.saw = { cfg: this.cfg, g: hp.g || null, go: hp.go || null }; }
    this.clock.slew(); const g = best === this.me ? this.mine.g : hp?.g, go = best === this.me ? this.mine.go : hp?.go;
    if (g && isNum(g.i) && g.i !== this.raced && this.clock.ok) { const q = this.openRace(g); if (q) { this.raced = g.i; this.g = q; this.goAt = 0; this.race(q); } }
    if (this.g && !this.goAt && Array.isArray(go) && go[0] === this.g.id && isNum(go[1])) { this.goAt = go[1]; this.onGo(this.goAt); }
    // หัวหน้าห้อง: ทุกคนโหลดเสร็จหรือรอนานเกินไป ให้นัดเวลาปล่อยตัว
    if (best === this.me && this.g && !this.goAt) { const w = L.filter(p => this.g.grid.includes(p.id)), wait = w.filter(p => p.me ? this.ld !== this.g.id : this.raw.get(p.id).pr.ld !== this.g.id && !p.away); if (!wait.length || t - this.g.at > LOAD_WAIT && this.ld === this.g.id) this.set({ go: [this.g.id, Math.round(this.clock.time() + INTRO + COUNT + 700)] }); }
    if (t - this.sent > (this.fast ? 66 : 300)) this.send(t);
  }
  send(t = this.now()) { this.sent = t; const e = this.ref() === this.me ? [...this.raw].filter(([k, q]) => k !== this.me && isNum(q.pr.l)).map(([k, q]) => [k, q.pr.l, Math.round(t - q.at)]) : null; this.set({ t: Math.round(this.clock.time()), l: Math.round(t), e, ...(this.packet ? { p: this.packet(t) } : this.mine.p ? { p: null } : {}) }); this.tell(); }
  waiting() { return this.players().filter(p => this.g?.grid.includes(p.id) && !p.me && !p.away && this.raw.get(p.id).pr.ld !== this.g.id).length; }

  // ---------- หัวหน้าห้องสั่งแข่ง ----------
  setCfg(o) { if (!this.isHost()) return; this.cfg = cleanCfg({ ...this.cfg, ...o }); this.set({ cfg: this.cfg }); this.changed(); }
  start() {
    if (!this.isHost()) return; const P = this.players().filter(p => !p.away || p.me).slice(0, MAX), L = P.map(p => [p.id, p.name, p.d]); if (this.cfg.bots) for (let i = 0; L.length < MAX && i < RIVALS.length; i++) L.push('#' + i);
    for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } this.set({ g: { i: 1 + (this.wall() % 1e9), tr: this.cfg.tr, lv: this.cfg.lv, sd: 1 + Math.floor(this.rand() * 1e6), lp: this.cfg.lp || null, gr: L }, go: null }); this.tick();
  }
  openRace(g) {
    if (!Array.isArray(g.gr) || g.gr.length > MAX) return null; const E = [], grid = []; for (const q of g.gr) { if (typeof q === 'string') { const r = RIVALS[+q.slice(1)]; if (!r) return null; grid.push(q); E.push({ ...r, ai: true, net: true }); } else if (Array.isArray(q) && typeof q[0] === 'string' && q[0][0] !== '#') { const n = cleanName(q[1]) || 'เพื่อน', me = q[0] === this.me; grid.push(q[0]); E.push({ name: n, design: openCar(q[2], n), net: !me }); } else return null; }
    if (!grid.includes(this.me)) return null; return { id: g.i, track: int(g.tr, 0, TRACKS.length - 1, 0), level: byId(LEVELS, g.lv), seed: int(g.sd, 1, 1e7, 1), laps: int(g.lp, 1, 9, undefined), entries: E, grid, host: this.hostId, at: this.now() };
  }
  loaded() { this.ld = this.g?.id; this.st = 'race'; this.set({ ld: this.ld, st: 'race' }); this.tick(); }
  status(st, ready = this.ready) { this.st = st; this.ready = ready; this.set({ st, rd: ready ? 1 : 0 }); }
  profile(name, design) { this.name = cleanName(name); this.car = packCar(design); if (this.room && (this.mine.n !== this.name || JSON.stringify(this.mine.d) !== JSON.stringify(this.car))) this.set({ n: this.name, d: this.car }); this.tell(); }
  away(v) { if (this.room) this.set({ aw: v ? 1 : null }); }
  // เวลาแข่งเป็นวินาที ลบคือก่อนไฟเขียว
  raceTime() { return this.goAt ? (this.clock.time() - this.goAt) / 1000 : -99; }
}
const cleanCfg = c => ({ tr: int(c?.tr, 0, TRACKS.length - 1, 0), lv: LEVELS.some(l => l.id === c?.lv) ? c.lv : 'mid', bots: c?.bots !== false, ...(int(c?.lp, 1, 9, 0) ? { lp: c.lp } : {}) });
