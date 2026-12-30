// ระบบต่อสู้: 60 เฟรมต่อวินาที นักสู้ กระสุน การชน คอมพิวเตอร์ และแถบพลัง
'use strict';
const GRAV = .95, BT = ['A', 'B', 'C', 'D', 'E'];
const NOIN = () => ({ x: 0, y: 0, A: 0, B: 0, C: 0, D: 0, E: 0 });
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let UID = 1;

class Fighter {
  constructor(ch, side, alt) { this.ch = ch; this.side = side; this.alt = alt; this.wins = 0; this.meter = 0; this.max = 1000 * ch.hp; this.hurt = 172 * ch.sc / 1.05; this.start(); }
  start() { Object.assign(this, { x: WORLD / 2 + this.side * 190, y: 0, vx: 0, vy: 0, face: -this.side, hp: this.max, lag: this.max, st: 'idle', f: 0, mv: null, stun: 0, inv: 0, combo: 0, comboDmg: 0, jug: 0, buf: {}, hist: [], hold: { x: 0, y: 0 }, ice: 0, flash: 0, trailC: 0, wob: Math.random() * 99, jumps: 0, chain: 0, tap: 0, tapD: 0, lastHurt: 0, grabbed: null, saved: 0 }); this.cur = Object.assign({}, this.stance()); }
  stance() { return Object.assign({}, BASE, STANCE[this.ch.id]); }
  save() { const s = Object.assign({}, this); s.buf = Object.assign({}, this.buf); s.hist = this.hist.slice(); s.cur = Object.assign({}, this.cur); for (const k of ['call', 'cmb']) if (s[k]) s[k] = Object.assign({}, s[k]); return s; }
  load(s) { for (const k of Object.keys(this)) if (!(k in s)) delete this[k]; Object.assign(this, s); }
  get free() { return this.st === 'idle' || this.st === 'walk' || this.st === 'crouch'; }
  get air() { return this.y < 0; }
  set(st) { this.st = st; this.f = 0; if (st !== 'atk') this.mv = null; }

  read(inp, op) { // เก็บคำสั่ง
    for (const b of BT) this.buf[b] = inp[b] ? 13 : Math.max(0, (this.buf[b] || 0) - 1);
    this.hold = { x: inp.x * this.face, y: inp.y }; const d = 5 + Math.sign(this.hold.x) + (inp.y > 0 ? -3 : inp.y < 0 ? 3 : 0), h = this.hist, l = h[h.length - 1];
    if (!l || l.d !== d) { h.push({ d, t: this.g.t }); if (h.length > 14) h.shift(); if (d === 6 || d === 4) { if (this.tapD === d && this.g.t - this.tap < 15 && l && l.d === 5) this.dbl = d; this.tap = this.g.t; this.tapD = d; } }
  }
  motion(seq, win) { const h = this.hist; let i = seq.length - 1, t = this.g.t; for (let k = h.length - 1; k >= 0 && i >= 0; k--) { if (t - h[k].t > win && k < h.length - 1) return false; if (h[k].d === seq[i]) i--; } return i < 0; }
  want() { // ปุ่มไหนถูกกด แปลเป็นท่า
    const b = this.buf, h = this.hold; if (b.D && this.meter >= 100) return 'su'; if (this.air) return b.B ? 'jB' : b.A ? 'jA' : null;
    if (b.E || (b.A > 9 && b.B > 9)) return 'E';
    if (b.A || b.B) { if (this.meter >= 100 && this.motion([2, 3, 6, 2, 3, 6], 44)) return 'su'; if (this.motion([6, 2, 3], 18)) return 's2'; if (this.motion([2, 3, 6], 18)) return 's1'; if (this.motion([2, 1, 4], 18)) return 's3'; }
    if (b.C) return h.y > 0 ? 's2' : h.x > 0 ? 's3' : 's1'; if (b.B) return h.y > 0 ? 'cB' : 'B'; if (b.A) return h.y > 0 ? 'cA' : 'A'; return null;
  }
  act() { // เริ่มท่าใหม่หรือยกเลิกท่าต่อคอมโบ
    const k = this.want(); if (!k) return false; const m = this.ch.moves[k]; if (!m) return false;
    if (this.st === 'atk') { const c = this.mv; if (!this.linked || this.f < c.su || this.f > c.su + c.ac + 9 || m.throw && !m.special) return false; if (c.airOnly || c.isSuper) return false; if (m.rank < c.rank) return false; if (m.rank === c.rank && !(m.rank === 1 && this.chain < 3)) return false; this.chain = m.rank === 1 ? this.chain + 1 : 0; }
    else { if (this.air ? !(this.st === 'jump') || !m.airOnly && !m.isSuper : !(this.free || this.st === 'dash' && this.f > 5 || this.st === 'land')) return false; this.chain = 1; }
    if (m.isSuper && this.air) return false; if (m.special && !m.isSuper && !m.box && this.g.ents.some(e => e.own === this && e.kind !== 'pillar' && !e.fxOnly && e.key === k)) return false;
    this.buf = {}; this.hist = []; if (!this.air) this.turn(); this.st = 'atk'; this.f = 0; this.mv = m; this.hitN = 0; this.lastHit = -99; this.linked = 0; this.atkId = UID++; this.armorN = m.armor ? 1 : 0; this.vx = this.air ? this.vx : 0; if (m.inv) this.inv = m.inv;
    if (m.isSuper) { this.meter = 0; this.g.superFlash(this); } else if (m.special) { this.gain(4); this.g.callout(this, m.n); } Snd.fx(m.snd === 'super' ? 'super' : m.snd); return true;
  }
  gain(v) { this.meter = Math.min(100, this.meter + v * (this.boost || 1)); }
  turn() { const o = this.g.foe(this); if (Math.abs(o.x - this.x) > 4) this.face = o.x > this.x ? 1 : -1; }

  step() {
    const g = this.g, h = this.hold; this.f++; if (this.inv) this.inv--; if (this.flash) this.flash--; if (this.ice) this.ice--; if (this.lag > this.hp && g.t - this.lastHurt > 26) this.lag = Math.max(this.hp, this.lag - 9);
    const c = this.ch;
    switch (this.st) {
      case 'idle': case 'walk': case 'crouch': {
        this.turn(); if (g.phase !== 'fight') { this.st = 'idle'; this.vx = 0; break; } if (this.act()) break;
        if (this.dbl) { const d = this.dbl; this.dbl = 0; this.set(d === 6 ? 'dash' : 'bdash'); this.vx = this.face * (d === 6 ? c.spd * 2.5 : -c.spd * 2.4); Snd.fx('whoosh'); g.dust(this.x, 4); break; }
        if (h.y < 0) { this.set('pre'); this.jx = h.x; break; } if (h.y > 0) { if (this.st !== 'crouch') this.set('crouch'); this.vx = 0; break; }
        if (h.x) { if (this.st !== 'walk') this.set('walk'); this.vx = this.face * c.spd * (h.x > 0 ? 1 : -.78); } else { if (this.st !== 'idle') this.set('idle'); this.vx = 0; } break;
      }
      case 'pre': this.vx = 0; if (this.f >= 4) { this.set('jump'); this.vy = -c.jump; this.y = -1; this.vx = this.face * this.jx * c.spd * 1.32; Snd.fx('jump'); g.dust(this.x, 3); } break;
      case 'jump': this.act(); break;
      case 'land': this.vx *= .6; if (this.act()) break; if (this.f > 4) this.set('idle'); break;
      case 'dash': if (this.act()) break; if (this.f > 13) this.set('idle'); break;
      case 'bdash': this.vx *= .93; if (this.f < 7) this.inv = Math.max(this.inv, 1); if (this.f > 16) this.set('idle'); break;
      case 'block': this.vx *= .86; if (--this.stun <= 0) this.set(h.y > 0 ? 'crouch' : 'idle'); break;
      case 'hit': this.vx *= .88; if (--this.stun <= 0) { this.endCombo(); this.set('idle'); } break;
      case 'thrown': if (g.foe(this).st !== 'toss' || this.f > 40) this.set('idle'); break;
      case 'down': this.vx *= .84; this.inv = 2; if (this.f > 26 && this.hp > 0) { this.set('rise'); } break;
      case 'rise': this.vx = 0; this.inv = 10; if (this.f > 13) { this.endCombo(); this.set('idle'); this.turn(); } break;
      case 'atk': this.stepAtk(); break;
      case 'toss': this.vx = 0; if (this.f === 11 && this.grabbed) { const o = this.grabbed, m = this.gm; o.x = this.x + this.face * 40; o.y = -70; g.hurt(this, o, { dmg: m.dmg, hs: 0, kb: 9, launch: -9, kd: 1, lv: 'x', raw: 1 }, o.x, FLOOR - 90); this.grabbed = null; Snd.fx('throw'); g.shake = 12; } if (this.f > 30) this.set('idle'); break;
    }
    if (this.air || this.vy < 0) { this.vy += GRAV * (this.st === 'atk' && this.mv && this.mv.isSuper ? .4 : 1); this.y += this.vy; if (this.y >= 0) this.landed(); }
    this.x += this.vx; this.x = clamp(this.x, 34, WORLD - 34); this.dbl = 0; this.pose();
  }
  landed() {
    this.y = 0; const v = this.vy; this.vy = 0; if (this.st === 'fly') { if (this.bounce) { this.bounce = 0; this.vy = -6; this.y = -1; this.vx *= .5; this.g.dust(this.x, 8); this.g.shake = 6; Snd.fx('land'); return; } this.set('down'); this.g.dust(this.x, 6); Snd.fx('land'); return; }
    if (this.st === 'jump' || (this.st === 'atk' && this.mv.airOnly)) { this.vx *= .4; this.set('land'); Snd.fx('land'); this.g.dust(this.x, 3); } else if (this.st === 'atk') { this.vx *= .3; if (v > 4) this.g.dust(this.x, 4); }
  }
  stepAtk() {
    const m = this.mv, g = this.g, f = this.f; if (f <= 4 && !this.air && (m.key === 'A' && this.buf.B || m.key === 'B' && this.buf.A)) { this.buf = {}; this.f = 0; this.mv = this.ch.moves.E; return; }
    if (m.at && m.at[f]) m.at[f](this, g); if (this.st !== 'atk') return;
    if (m.vx) { if (f > m.su * .6 && f <= m.su + m.ac) this.vx = this.face * m.vx; else if (!this.air) this.vx *= .78; } else if (!m.airOnly) this.vx *= .8; if (m.up && f === m.su) { this.vy = m.up; this.y = -1; }
    if (m.trail && f > m.su - 3 && f <= m.su + m.ac + 4 && f % 2 === 0) g.trailFx(this, m.trail); if (this.linked && this.act()) return;
    const end = m.su + m.ac + m.re; if (f >= end && !(m.airOnly && this.air)) { if (this.air) { if (f > end + 40) this.set('jump'); } else this.set('idle'); }
  }
  active() { const m = this.mv; if (this.st !== 'atk' || !m || !m.box) return null; const f = this.f; if (f <= m.su || f > m.su + m.ac || this.hitN >= (m.hits || 1) || f < this.lastHit + (m.gap || 0)) return null; const [x, y, w, h] = m.box, s = this.ch.sc; return [this.face > 0 ? this.x + x * s : this.x - (x + w) * s, FLOOR + this.y + y * s, w * s, h * s]; }
  body() { if (this.st === 'down' || this.st === 'rise') return null; const low = this.st === 'crouch' || this.st === 'atk' && this.mv.low || this.st === 'block' && this.crBlock, h = low ? this.hurt * .66 : this.hurt, w = 54 * this.ch.sc, up = this.air ? 26 : 0; return [this.x - w / 2, FLOOR + this.y - h, w, h - up]; }
  endCombo() { if (this.combo > 2) this.g.comboEnd(this); this.combo = 0; this.comboDmg = 0; this.jug = 0; }

  target() {
    const t = this.g.t + this.wob, P = POSE, m = this.mv; switch (this.st) {
      case 'idle': { const s = Math.sin(t * .09), p = this.stance(); p.dy = 0; p.lean += s * 1.6; p.fu += s * 3; p.fl += s * 4; p.bu -= s * 3; p.ft += s * 1.4; p.bs -= s * 1.6; return p; }
      case 'walk': { const p = this.stance(), a = t * .055 * this.ch.spd * Math.sign(this.vx * this.face), s = Math.sin(a), k = Math.cos(a); p.ft = 8 + 27 * s; p.fs = p.ft - 14 - 26 * Math.max(0, k); p.bt = 4 - 27 * s; p.bs = p.bt - 14 - 26 * Math.max(0, -k); p.lean += this.vx * this.face > 0 ? 5 : -5; return p; }
      case 'crouch': case 'pre': case 'land': return P.crouch; case 'jump': return this.vy < 0 ? P.up : P.fall; case 'dash': return P.dash; case 'bdash': return P.bdash;
      case 'block': return this.crBlock ? P.cblock : P.block; case 'hit': return this.hitPose ? P.hit2 : P.hit; case 'thrown': return P.hit; case 'fly': return P.tumble; case 'down': return P.down; case 'rise': return this.f < 7 ? P.lose : P.crouch; case 'toss': return this.f < 9 ? P.grab : P.toss;
      case 'win': return P['win_' + this.ch.id]; case 'lose': return P.lose;
      case 'atk': { const q = m.pose, f = this.f; if (f <= m.su * .7) return P[q[0]]; if (f <= m.su + m.ac + Math.min(9, m.re * .45)) return P[q[1 + (m.hits > 1 && q[2] ? (f / m.gap | 0) % 2 : 0)]]; return this.air ? P.fall : m.low ? P.crouch : this.stance(); }
    } return this.stance();
  }
  pose() { const k = this.st === 'atk' ? (this.f > this.mv.su * .7 && this.f < this.mv.su + this.mv.ac + 3 ? .72 : .4) : this.st === 'hit' || this.st === 'fly' ? .55 : this.st === 'walk' ? .5 : .32; this.cur = mixPose(this.cur, this.target(), k); if (this.mv && this.mv.whip && this.f > this.mv.su && this.f < this.mv.su + this.mv.ac + 5) this.cur.whip = lerp(this.cur.whip, this.mv.whip, .8); }
  opts() { const m = this.mv, sp = m && m.spin && this.f > m.su && this.f < m.su + m.ac + 6; return { face: this.face, t: this.g.t + this.wob, vx: this.vx * this.face, alt: this.alt, glow: m && m.special && this.f < m.su + 6, shout: this.st === 'atk' && this.f < (m.su + m.ac + 8), hurt: this.st === 'hit' || this.st === 'fly' || this.st === 'down' || this.st === 'thrown' || this.st === 'lose', smile: this.st === 'win', lift: -this.y, spin: sp && m.spin > 0 ? (this.f - m.su) * .5 : 0, roll: sp && m.spin < 0 ? -(this.f - m.su) * .34 : 0 }; }
}

const hitBox = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];

// ค่าที่ไม่เกี่ยวกับผลการต่อสู้ ไม่ต้องย้อนตอนเล่นออนไลน์
const KEEP = new Set(['o', 'F', 'parts', 'ctrl', 'stage', 'W', 'link']);
class Fight {
  constructor(o) { // o: p1, p2, alt2, stage, ctrl:[f,f], rounds, time, mode, done
    Object.assign(this, { o, t: 0, ents: [], parts: [], pops: [], round: 1, shake: 0, stop: 0, freeze: 0, cam: WORLD / 2, uid: 1, slow: 0, banner: null, W: 960 }); this.F = [new Fighter(o.p1, -1, 0), new Fighter(o.p2, 1, o.alt2)]; this.F.forEach(f => { f.g = this; }); if (o.boost) this.F[0].boost = o.boost; this.begin();
  }
  foe(f) { return this.F[f === this.F[0] ? 1 : 0]; }
  save() { const s = {}; for (const k of Object.keys(this)) if (!KEEP.has(k)) s[k] = this[k]; s.F = this.F.map(f => f.save()); s.ents = this.ents.map(e => Object.assign({}, e)); s.pops = this.pops.map(p => Object.assign({}, p)); s.banner = this.banner && Object.assign({}, this.banner); return s; }
  load(s) { for (const k of Object.keys(this)) if (!KEEP.has(k) && !(k in s)) delete this[k]; for (const k in s) if (k !== 'F') this[k] = s[k]; this.F.forEach((f, i) => f.load(s.F[i])); }
  begin() { this.F.forEach(f => { f.start(); f.f = 0; }); this.ents = []; this.time = this.o.time * 60; this.phase = 'intro'; this.pt = 0; this.assist = 0; this.perfect = 1; this.say(this.o.mode === 'train' ? 'ฝึกซ้อม' : this.F[0].wins + this.F[1].wins === 2 ? 'ยกตัดสิน' : 'ยก ' + this.round, 58); this.cam = WORLD / 2; }
  say(s, life, col = '#fff4d6', sz = 92) { this.banner = { s, life, max: life, col, sz }; }
  callout(f, s) { f.call = { s, t: 56 }; }
  comboEnd(v) { }
  dust(x, n) { for (let i = 0; i < n; i++) this.parts.push({ k: 'dust', x: x + Math.random() * 40 - 20, y: FLOOR + 4, vx: Math.random() * 5 - 2.5, vy: -Math.random() * 1.6, life: 22, max: 22, r: 7 + Math.random() * 7, c: 'rgba(255,236,214,.6)' }); }
  spark(x, y, n, cols, pw = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = (3 + Math.random() * 9) * pw; this.parts.push({ k: 'line', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 13 + Math.random() * 8, max: 20, r: 3.6, c: cols[i % cols.length] }); } }
  trailFx(f, k) { const x = f.x - f.face * 10 + Math.random() * 40 - 20, y = FLOOR + f.y - 30 - Math.random() * 110, C = { fire: ['#ff5a1f', '#ffb52e', '#fff3c4'], smoke: ['#e8e2da', '#b9b2ac'], petal: ['#ff8fb0', '#fff0f4', '#ffcf3f'], ice: ['#dff8ff', '#8fdcf2'], dark: ['#5a1638', '#ff7a2e', '#1c0a18'] }[k]; for (let i = 0; i < 3; i++) this.parts.push({ k: k === 'petal' ? 'petal' : 'puff', x: x + Math.random() * 30 - 15, y: (k === 'smoke' || k === 'ice' ? FLOOR - Math.random() * 40 : y), vx: -f.face * Math.random() * 2, vy: -1 - Math.random() * 1.5, life: 20, max: 20, r: 8 + Math.random() * 9, c: C[Math.random() * C.length | 0], a: Math.random() * 7 }); if (this.t % 4 === 0) this.parts.push({ k: 'ghost', ch: f.ch, po: Object.assign({}, f.cur), o: f.opts(), x: f.x, y: FLOOR + f.y, vx: 0, vy: 0, life: 12, max: 12, c: C[0] }); }
  superFlash(f) { this.banner = null; this.freeze = 46; this.sup = f; this.freezeMax = 46; Snd.duck(.08); }
  shot(f, s) {
    const e = Object.assign({ own: f, key: f.mv && f.mv.key, t: 0, vx: 0, vy: 0, hits: 1, gap: 8, life: 110, hs: 24, bs: 17, chip: .14, lv: 'm', kb: 5, delay: 0, n: 0, last: -99, id: UID++, face: f.face }, s); e.x = s.abs ? s.x : f.x + f.face * s.x * (s.screen ? 0 : 1) * (s.ground ? 1 : f.ch.sc); e.y = FLOOR + (s.ground || s.abs || s.screen ? 0 : f.y) + s.y; e.vx *= f.face; e.ax = (s.ax || 0) * f.face; if (s.ground && s.kind !== 'bigbell') e.y = FLOOR + s.y; e.dmg = Math.round(e.dmg * f.ch.pw); this.uid++; this.ents.push(e); return e;
  }

  // ---------- โดนตี ----------
  hurt(a, d, s, px, py) { // คืนค่า 'hit' 'block' 'armor' หรือ null
    if (d.inv || d.st === 'down' || d.st === 'rise' || d.st === 'thrown' || this.phase !== 'fight' && this.phase !== 'train') { if (!s.raw) return null; }
    if (d.st === 'fly' && d.jug > 7 && !s.raw) return null;
    const away = Math.sign(d.x - (s.srcX === undefined ? a.x : s.srcX)) || -d.face, H = d.hold, back = H.x * d.face === away || (d.autoBlock && d.autoBlock(s)), low = H.y > 0; const can = !d.air && (d.free || d.st === 'block' || d.st === 'land') && s.lv !== 'g' && s.lv !== 'x';
    if (can && back && (s.lv === 'm' || s.lv === 'l' && (low || d.ai) || s.lv === 'h' && (!low || d.ai))) {
      d.set('block'); d.crBlock = low || s.lv === 'l'; d.stun = s.bs || 12; d.vx = away * Math.min(9, Math.abs(s.kb || 5) * .9); const chip = Math.round(s.dmg * (s.chip || 0)); if (chip) { d.hp = Math.max(1, d.hp - chip); d.lastHurt = this.t; } d.gain(3); a.gain(s.special ? 2 : 3); this.stop = 5; this.spark(px, py, 7, ['#bfeaff', '#ffffff'], .7); this.parts.push({ k: 'arc', x: d.x + d.face * 30, y: py, vx: 0, vy: 0, life: 12, max: 12, r: 46, a: d.face > 0 ? 0 : Math.PI, c: '#d8f4ff' }); Snd.fx('block'); return 'block';
    }
    if (d.armorN && d.st === 'atk' && d.f <= d.mv.armor && s.lv !== 'g' && s.lv !== 'x') { d.armorN--; d.flash = 6; const q = Math.round(s.dmg * .5); d.hp = Math.max(1, d.hp - q); d.lastHurt = this.t; this.stop = 8; this.spark(px, py, 10, ['#ffd76a', '#fff']); this.pop(px, py - 40, 'ทนไหว!', '#ffd76a'); Snd.fx('bell'); return 'armor'; }
    const counter = d.st === 'atk' && d.mv && d.f <= d.mv.su && !s.raw; const was = d.st === 'hit' || d.st === 'fly'; if (!was) { d.combo = 0; d.comboDmg = 0; d.jug = 0; } d.combo++; const sc = Math.max(.34, 1 - (d.combo - 1) * .09); let dmg = Math.max(1, Math.round(s.dmg * sc * (counter ? 1.2 : 1)));
    d.hp = Math.max(0, d.hp - dmg); d.comboDmg += dmg; d.lastHurt = this.t; d.flash = 5; if (d === this.F[0]) this.perfect1 = 0; else this.perfect2 = 0; a.gain(dmg * (s.isSuper || s.fromSuper ? .02 : .1)); d.gain(dmg * .075); d.ice = s.freeze ? 34 : 0; d.saved = 0;
    const big = s.dmg > 60; this.stop = s.quiet ? 2 : big ? 9 : 6; this.shake = Math.max(this.shake, big ? 8 : 3); this.spark(px, py, big ? 16 : 9, ['#fff6cf', '#ffb52e', '#ff5a1f'], big ? 1.15 : .8); this.parts.push({ k: 'star', x: px, y: py, vx: 0, vy: 0, life: big ? 11 : 8, max: big ? 11 : 8, r: big ? 62 : 38, a: Math.random() * 3, c: '#fff6cf' }); Snd.fx(big ? 'hitH' : 'hitL'); if (s.freeze) { Snd.fx('ice'); this.spark(px, py, 8, ['#dff8ff', '#8fdcf2']); }
    if (counter) this.pop(px, py - 46, 'สวนกลับ!', '#ffcf3f'); if (d.combo > 1) a.cmb = { n: d.combo, d: d.comboDmg, t: 80 };
    const dir = away; d.grabbed = null; d.hitPose = (d.combo + (s.lv === 'l' ? 1 : 0)) % 2; if (d.hp <= 0) return this.ko(a, d, dir, s), 'hit';
    if (s.launch !== undefined && (s.kd || d.air) || d.air) { d.set('fly'); d.vy = s.launch !== undefined ? s.launch : -7; d.y = Math.min(d.y, -2); d.vx = dir * Math.max(1.6, Math.abs(s.kb) * .62); d.jug++; d.bounce = big && s.launch < -9 ? 1 : 0; } else { d.set('hit'); d.stun = s.hs || 16; d.vx = dir * (s.kb || 4); }
    if (!d.air && a && !s.shot && (d.x < 50 || d.x > WORLD - 50)) a.vx = -dir * Math.abs(s.kb || 4) * .8; return 'hit';
  }
  ko(a, d, dir, s) {
    if (this.o.mode === 'train') { d.hp = 1; d.set('fly'); d.vy = -8; d.y = -2; d.vx = dir * 5; return; }
    d.set('fly'); d.vy = -11; d.y = Math.min(d.y, -2); d.vx = dir * 8; d.bounce = 1; this.phase = 'ko'; this.pt = 0; this.slow = 58; this.stop = 16; this.shake = 16; this.say('น็อก!', 100, '#ffcf3f', 128); Snd.fx('ko'); Snd.duck(.06); this.ents.forEach(e => { e.fxOnly = 1; });
  }
  pop(x, y, s, col) { this.pops.push({ x, y, s, col, t: 44 }); }
  melee(a, d) {
    const h = a.active(); if (!h) return; const m = a.mv, b = d.body(); if (!b || !hitBox(h, b)) return; if (m.lv === 'g') { // จับทุ่ม
      if (d.air || d.inv || ['hit', 'block', 'fly', 'down', 'rise', 'thrown', 'pre'].includes(d.st) && !(m.special && d.st === 'block') || this.phase !== 'fight') return; if (d.buf.E || d.ai && Math.random() < d.ai.tech) { a.set('bdash'); d.set('bdash'); a.vx = -a.face * 7; d.vx = -d.face * 7; this.pop((a.x + d.x) / 2, FLOOR - 200, 'หลุด!', '#bfeaff'); Snd.fx('block'); return; }
      if (m === a.ch.s3 && a.ch.id === 'rahu') { a.hitN = 1; this.hurt(a, d, { dmg: m.dmg, kb: 12, launch: -9, kd: 1, lv: 'x', raw: 1, special: 1 }, d.x, FLOOR - 120); a.hp = Math.min(a.max, a.hp + 45); this.shake = 12; return; } d.set('thrown'); d.vx = 0; d.y = 0; d.vy = 0; a.gm = m; a.set('toss'); a.inv = 24; a.grabbed = d; d.x = a.x + a.face * 58; this.stop = 5; Snd.fx('hitL'); return;
    }
    a.hitN++; a.lastHit = a.f; const last = a.hitN >= (m.hits || 1), s = Object.assign({}, m, m.hits > 1 && m.lastKd && last ? { launch: -9, kd: 1 } : m.hits > 1 && !last && m.launch ? { launch: -7 } : {}), px = clamp((Math.max(h[0], b[0]) + Math.min(h[0] + h[2], b[0] + b[2])) / 2, b[0], b[0] + b[2]), py = (Math.max(h[1], b[1]) + Math.min(h[1] + h[3], b[1] + b[3])) / 2;
    const r = this.hurt(a, d, s, px, py); if (r) a.linked = 1; else a.hitN--; if (r === 'hit' && m.kb < 0 && d.st === 'hit') { d.vx = -Math.sign(d.x - a.x) * Math.min(17, Math.abs(d.x - a.x) * .1); }
  }

  // ---------- กระสุนและไม้ตาย ----------
  stepEnts() {
    for (const e of this.ents) {
      if (e.delay > 0) { e.delay--; if (!e.delay) { if (e.kind === 'pillar') Snd.fx('fire'); if (e.kind === 'spike') Snd.fx('ice'); if (e.kind === 'hands') Snd.fx('shadow'); } continue; }
      e.t++; e.life--; if (e.own.hp <= 0 && !e.fxOnly) e.fxOnly = 1; const d = this.foe(e.own); if (e.home && !e.fxOnly) e.vy = clamp((FLOOR + d.y - 105 - e.y) * .05, -2.4, 2.4); e.vx += e.ax || 0; e.vy += e.g || 0; e.x += e.vx; e.y += e.vy;
      if (e.kind === 'bigbell' && e.y > FLOOR - 100) { if (e.vy > 0) { e.y = FLOOR - 100; e.vy = 0; e.g = 0; if (!e.boom) { e.boom = 1; this.shake = 20; Snd.fx('bell'); Snd.fx('hitH'); this.dust(e.x, 22); e.life = 46; e.late = 6; } } } if (e.boom && e.late > 0 && --e.late === 0) e.done = 1;
      if (e.kind === 'cube' && e.y > FLOOR - 20) { e.life = 0; this.spark(e.x, FLOOR - 20, 12, ['#dff8ff', '#8fdcf2']); } if (e.kind === 'garland' && e.t > 40 && Math.abs(e.x - e.own.x) < 40) e.life = 0; if (!e.solid && !e.ground && (e.x < -90 || e.x > WORLD + 90)) e.life = 0; if (e.kind === 'tuktuk') { if (e.t % 3 === 0) this.parts.push({ k: 'puff', x: e.x - e.face * 110, y: FLOOR - 24, vx: -e.face * 2, vy: -1.4, life: 24, max: 24, r: 15, c: '#e8e2da' }); if (e.t % 12 === 1) Snd.fx('engine'); this.shake = Math.max(this.shake, 3); }
      if (e.pull && e.t < e.startHit && d.st !== 'down') d.x += Math.sign(e.own.x + e.own.face * 120 - d.x) * e.pull * (d.st === 'block' ? .4 : 1); if (e.fxOnly || e.done || e.n >= e.hits || e.t < (e.startHit || (e.ground ? 3 : 1)) || e.t < e.last + e.gap) continue; if (e.kind === 'bigbell' && e.y < FLOOR - 330) continue; if (e.kind === 'spike' && e.t > 12 || e.kind === 'hands' && e.t > 14 || e.kind === 'pillar' && e.t > 14) continue;
      for (const q of this.ents) if (q !== e && q.own !== e.own && !q.delay && !q.fxOnly && !q.ground && !q.screen && !e.ground && !e.screen && q.life > 0 && e.life > 0 && !e.solid && !q.solid && Math.abs(q.x - e.x) < 46 && Math.abs(q.y - e.y) < 70) { this.spark((q.x + e.x) / 2, e.y, 16, ['#fff', '#ffcf3f']); Snd.fx('hitL'); const a = e.tough || 1, b = q.tough || 1; e.tough = a - b; q.tough = b - a; if (e.tough <= 0) e.life = 0; if (q.tough <= 0) q.life = 0; }
      if (e.life <= 0) continue; const b = d.body(); if (!b) continue; const hb = [e.x - e.w / 2, e.y - e.h / 2, e.w, e.h]; if (!hitBox(hb, b)) continue; if (e.grp && d.grp === e.grp) { e.done = 1; continue; } const last = e.n >= e.hits - 1; const px = e.screen ? d.x + Math.random() * 40 - 20 : clamp(e.x, b[0], b[0] + b[2]), py = e.screen ? FLOOR + d.y - 60 - Math.random() * 90 : clamp(e.y, b[1], b[1] + b[3]);
      const r = this.hurt(e.own, d, Object.assign({}, e, { launch: e.lastKd ? (last ? -11 : undefined) : e.launch, kd: e.lastKd ? last : e.kd, srcX: e.screen || e.ground ? e.own.x : e.x - e.face * 40, shot: 1, special: 1, quiet: e.hits > 3, kb: e.lastKd && last ? 9 : e.kb, fromSuper: e.key === 'su' }), px, py); if (r) { e.n++; e.last = e.t; if (e.grp) d.grp = e.grp; if (!e.screen && !e.solid && e.n >= e.hits && !e.ground && e.kind !== 'garland') { e.life = 0; } if (e.own.st === 'atk') e.own.linked = 1; }
    } this.ents = this.ents.filter(e => e.life > 0);
  }

  update(ins) {
    this.t++; const [a, b] = this.F; if (this.banner && --this.banner.life <= 0) this.banner = null; for (const f of this.F) { if (f.call && --f.call.t <= 0) f.call = null; if (f.cmb && --f.cmb.t <= 0) f.cmb = null; } this.pops = this.pops.filter(p => (p.y -= .9, --p.t > 0)); this.shake *= .84;
    a.read(ins[0], b); b.read(ins[1], a); if (this.stop > 0) for (const f of this.F) for (const k of BT) if (f.buf[k]) f.buf[k]++;
    if (this.freeze) { if (--this.freeze === 0) Snd.duck(.32); return; } this.stepParts(); if (this.stop > 0) { this.stop--; return; }
    if (this.slow > 0) { this.slow--; if (this.slow % 3) return; }
    this.pt++; this.phases(); a.step(); b.step(); // ผลักตัวไม่ให้ซ้อนกัน
    const min = 50 * (a.ch.sc + b.ch.sc) / 2; if (Math.abs(a.y - b.y) < 110 && !['down', 'fly'].includes(a.st) && !['down', 'fly'].includes(b.st) && !(a.mv && a.mv.fade && a.f < a.mv.su)) { const dx = b.x - a.x, o = min - Math.abs(dx); if (o > 0 && a.st !== 'toss' && b.st !== 'toss') { const s = Math.sign(dx) || 1; a.x = clamp(a.x - s * o / 2, 34, WORLD - 34); b.x = clamp(b.x + s * o / 2, 34, WORLD - 34); } }
    const lim = this.o.lim || this.W - 90, dx = b.x - a.x; if (Math.abs(dx) > lim) { const o = (Math.abs(dx) - lim) / 2, s = Math.sign(dx); a.x += s * o; b.x -= s * o; }
    this.melee(a, b); this.melee(b, a); this.stepEnts(); this.cam = lerp(this.cam, (a.x + b.x) / 2, .14);
  }
  stepParts() { for (const p of this.parts) { p.x += p.vx; p.y += p.vy; if (p.k === 'line') { p.vx *= .88; p.vy = p.vy * .88 + .2; } p.life--; } if (this.parts.length > 260) this.parts.splice(0, this.parts.length - 260); this.parts = this.parts.filter(p => p.life > 0); }
  phases() {
    const [a, b] = this.F, tr = this.o.mode === 'train'; if (this.phase === 'intro') { if (this.pt === 62) { this.say('สู้!', 40, '#ffcf3f', 120); Snd.fx('gong'); } if (this.pt >= 70) { this.phase = 'fight'; this.perfect1 = this.perfect2 = 1; } }
    else if (this.phase === 'fight') {
      if (tr) { for (const f of this.F) if (this.t - f.lastHurt > 70 && f.free) { f.hp = Math.min(f.max, f.hp + 30); f.lag = Math.max(f.lag, f.hp); } a.meter = 100; }
      else if (--this.time <= 0) { this.phase = 'ko'; this.pt = 0; this.say('หมดเวลา', 90); Snd.fx('gong'); }
      if (this.o.allies && !this.assist && b.hp < b.max * .5) { this.assist = 1; this.say('เพื่อน ๆ มาช่วยแล้ว!', 74, '#ffcf3f', 56); a.gain(100); a.hp = Math.min(a.max, a.hp + a.max * .14); this.o.allies.forEach((id, i) => this.shot(a, { kind: 'shard', abs: 1, col: ROSTER[id].pal.main, x: b.x - a.face * (480 + i * 70), y: -360 - i * 30, vx: 15, vy: 9 + i * .5, w: 60, h: 60, dmg: 22, hits: 1, life: 90, kb: 3, chip: .5, solid: 1 })); Snd.fx('super'); }
    }
    else if (this.phase === 'ko') { if (this.pt === 74) { const d = a.hp / a.max - b.hp / b.max; this.winner = d === 0 ? null : d > 0 ? a : b; if (this.winner) { this.winner.wins++; const w = this.winner, l = this.foe(w); if (w.air) { this.pt--; w.wins--; return; } w.set('win'); if (l.hp > 0) l.set('lose'); w.vx = 0; Snd.duck(.32); Snd.fx('win'); this.say((w === a ? this.perfect1 : this.perfect2) ? 'ไร้รอยขีดข่วน!' : w.ch.name + 'ชนะ', 110, '#ffcf3f', 76); } else { this.F.forEach(f => f.wins++); this.say('เสมอ', 90); } } if (this.pt === 200) { const n = this.o.rounds; if (a.wins >= n || b.wins >= n) { this.phase = 'over'; this.o.done(a.wins === b.wins ? null : a.wins > b.wins ? 0 : 1); } else { this.round++; this.begin(); } } }
  }

  // ---------- วาด ----------
  draw(c, W, still) {
    this.W = W; const [a, b] = this.F, sh = calm() ? 0 : this.shake; const cam = clamp(this.cam - W / 2, 0, WORLD - W); c.save(); c.beginPath(); c.rect(0, 0, W, VH); c.clip(); c.translate((Math.random() - .5) * sh, (Math.random() - .5) * sh); Stage.draw(c, cam, this.t);
    const cine = this.ents.find(e => e.kind === 'cinema' && !e.delay), dev = this.ents.find(e => e.kind === 'devour'); if (cine) { const k = Math.min(1, cine.t / 8, cine.life / 10); c.save(); c.globalAlpha = k; const g = c.createRadialGradient(W / 2, 240, 40, W / 2, 240, W * .7); g.addColorStop(0, '#fff8dc'); g.addColorStop(.6, '#ffdf8a'); g.addColorStop(1, '#d8842a'); c.fillStyle = g; c.fillRect(-20, -20, W + 40, VH + 40); box(c, '#3a1a1e', -20, FLOOR + 8, W + 40, 90); c.restore(); } if (dev) { c.fillStyle = `rgba(14,3,10,${Math.min(.82, dev.t / 20) * Math.min(1, dev.life / 12)})`; c.fillRect(-20, -20, W + 40, VH + 40); }
    if (this.freeze) { c.fillStyle = `rgba(20,4,14,${.72 * Math.min(1, (this.freezeMax - this.freeze) / 6)})`; c.fillRect(-20, -20, W + 40, VH + 40); this.rays(c, W, cam); }
    c.translate(-cam, 0); for (const f of this.F) { c.fillStyle = 'rgba(20,4,14,.34)'; c.beginPath(); c.ellipse(f.x, FLOOR + 6, 62 * f.ch.sc * Math.max(.4, 1 + f.y / 420), 10, 0, 0, 7); c.fill(); }
    this.ents.forEach(e => { if (!e.delay && e.back !== 0 && ['pillar', 'hands'].includes(e.kind)) drawEnt(c, e, this); }); const first = a.st === 'atk' || a.st === 'toss' ? b : a; for (const f of [first, this.foe(first)]) this.drawF(c, f, cine);
    for (const p of this.parts) drawPart(c, p); this.ents.forEach(e => { if (!e.delay && !['pillar', 'hands', 'cinema'].includes(e.kind)) drawEnt(c, e, this, W, cam); }); if (cine) drawEnt(c, cine, this, W, cam);
    for (const p of this.pops) { c.globalAlpha = Math.min(1, p.t / 14); label(c, p.s, p.x, p.y, 34, p.col); c.globalAlpha = 1; } c.restore(); if (!still) this.hud(c, W); if (this.freeze) this.cutin(c, W);
  }
  drawF(c, f, sil) { const m = f.mv; let x = f.x, y = FLOOR + f.y; const o = f.opts(); if ((f.st === 'hit' || f.st === 'thrown') && this.stop) x += (this.stop % 2 ? 4 : -4); if (m && m.fade && f.f > m.fade[0] && f.f < m.fade[1]) { drawSil(c, f.ch, f.cur, o, '#1a0a12', x, y, .5); return; } if (sil) { drawSil(c, f.ch, f.cur, o, '#2a1016', x, y); return; } c.save(); c.translate(x, y); drawFighter(c, f.ch, f.cur, o); c.restore(); if (f.flash > 2) drawSil(c, f.ch, f.cur, o, '#fff', x, y, .75); if (f.ice > 0) drawSil(c, f.ch, f.cur, o, '#8fe3ff', x, y, .55); if (f.meter >= 100 && this.phase === 'fight' && this.t % 6 === 0) this.parts.push({ k: 'puff', x: x + Math.random() * 60 - 30, y: y - Math.random() * 60, vx: 0, vy: -2.6, life: 18, max: 18, r: 6, c: '#ffcf3f' }); if (m && m.armor && f.armorN && f.f <= m.armor) drawSil(c, f.ch, f.cur, o, '#ffd76a', x, y, .4); }
  rays(c, W, cam) { const f = this.sup, x = f.x - cam, y = FLOOR + f.y - 100, t = this.freezeMax - this.freeze; c.save(); c.translate(x, y); c.rotate(t * .012); for (let i = 0; i < 16; i++) { c.rotate(Math.PI / 8); c.fillStyle = i % 2 ? f.ch.pal.main : f.ch.pal.acc; c.globalAlpha = .34; c.beginPath(); c.moveTo(0, 0); c.lineTo(1200, -70); c.lineTo(1200, 70); c.fill(); } c.restore(); }
  cutin(c, W) { // ภาพแทรกตอนใช้ไม้ตาย
    const f = this.sup, t = this.freezeMax - this.freeze, k = Math.min(1, t / 7, this.freeze / 7), l = f === this.F[0], s = l ? 1 : -1; c.save(); c.translate(l ? 0 : W, 0); c.scale(s, 1); const x = lerp(-420, 0, 1 - (1 - k) * (1 - k)); c.translate(x, 0); c.beginPath(); c.moveTo(-40, 150); c.lineTo(420, 126); c.lineTo(350, 384); c.lineTo(-40, 400); c.closePath(); c.fillStyle = INK; c.lineWidth = 12; c.strokeStyle = '#fff4d6'; c.stroke(); c.fillStyle = f.ch.pal.main; c.fill(); c.save(); c.clip(); c.fillStyle = f.ch.pal.acc; for (let i = 0; i < 9; i++) c.fillRect(-60 + ((i * 97 + t * 26) % 540), 150 + i * 29, 120, 5); c.translate(170, 830 + (f.ch.boss ? 90 : 0) + (f.ch.id === 'thong' ? 40 : 0)); c.scale(3.05, 3.05); drawFighter(c, f.ch, f.stance(), { t: this.t, shout: 1, face: 1, alt: f.alt, glow: 1 }); c.restore(); c.restore();
    c.save(); c.globalAlpha = k; label(c, f.ch.su.n, l ? 40 : W - 40, 452, 52, '#ffcf3f', l ? 'left' : 'right'); c.restore();
  }
  hud(c, W) {
    const [a, b] = this.F, cx = W / 2, bw = cx - 66, tr = this.o.mode === 'train'; c.save(); for (const [f, s] of [[a, -1], [b, 1]]) {
      const pl = (u0, u1, y, h) => { const X = u => cx + s * (46 + u * bw), sk = 9 * s; c.beginPath(); c.moveTo(X(u0) - sk, y); c.lineTo(X(u1) - sk, y); c.lineTo(X(u1) + sk, y + h); c.lineTo(X(u0) + sk, y + h); c.closePath(); }; const hp = f.hp / f.max, lg = f.lag / f.max;
      pl(0, .97, 22, 30); c.lineWidth = 9; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.fillStyle = '#4a1424'; c.fill(); if (lg > .001) { pl(0, lg * .97, 22, 30); c.fillStyle = '#fff4d6'; c.fill(); } if (hp > .001) { pl(0, hp * .97, 22, 30); c.fillStyle = hp > .28 ? '#ffb81f' : this.t % 14 < 7 ? '#ff4a2e' : '#ffb81f'; c.fill(); pl(0, hp * .97, 22, 9); c.fillStyle = 'rgba(255,255,255,.38)'; c.fill(); }
      const ex = s < 0 ? 22 : W - 22, al = s < 0 ? 'left' : 'right'; label(c, f.ch.name, ex, 86, 32, '#fff4d6', al); if (this.o.names) label(c, this.o.names[s < 0 ? 0 : 1], ex, 115, 23, '#ffcf3f', al); if (!tr) for (let i = 0; i < this.o.rounds; i++) { const px = cx + s * (72 + i * 30); c.beginPath(); c.arc(px, 74, 10, 0, 7); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.fillStyle = i < f.wins ? '#ffcf3f' : '#4a1424'; c.fill(); }
      const mw = Math.min(300, W * .32), full = f.meter >= 100, mx = s < 0 ? 22 : W - 22 - mw; c.beginPath(); c.moveTo(mx + 6, 502); c.lineTo(mx + mw + 6, 502); c.lineTo(mx + mw - 6, 524); c.lineTo(mx - 6, 524); c.closePath(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#4a1424'; c.fill(); c.save(); c.clip(); const q = mw * f.meter / 100 + 8; c.fillStyle = full ? (this.t % 10 < 5 ? '#fff4d6' : '#ff6a3a') : '#1fb3a0'; c.fillRect(s < 0 ? mx - 8 : mx + mw + 8 - q, 500, q, 26); c.restore(); if (full) label(c, 'ไม้ตายพร้อม', s < 0 ? mx + mw / 2 : mx + mw / 2, 522, 24, this.t % 10 < 5 ? '#d8321f' : '#fff4d6', 'center', this.t % 10 < 5 ? '#fff4d6' : INK);
      if (f.cmb) { const k = Math.min(1, f.cmb.t / 12), y = this.o.names ? 212 : 190, z = f.cmb.t > 74 ? 1.25 : 1; c.globalAlpha = k; label(c, f.cmb.n + ' ฮิต', ex, y, 58 * z, '#ffcf3f', al); label(c, 'แรงรวม ' + f.cmb.d, ex, y + 36, 26, '#fff4d6', al); c.globalAlpha = 1; } if (f.call) { c.globalAlpha = Math.min(1, f.call.t / 10); label(c, f.call.s, ex, this.o.names ? 146 : 122, 27, '#ffe2a0', al); c.globalAlpha = 1; }
    }
    // นาฬิกา = ตะวันที่ค่อย ๆ ถูกบัง
    const u = tr ? 1 : clamp(this.time / (this.o.time * 60), 0, 1), r = 38; c.save(); c.translate(cx, 44); c.beginPath(); c.arc(0, 0, r + 5, 0, 7); c.fillStyle = INK; c.fill(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = u < .17 && this.t % 20 < 10 ? '#ff4a2e' : '#ffcf3f'; c.fill(); c.clip(); c.fillStyle = '#7a1526'; c.beginPath(); c.arc(-r * 2.05 * u, 0, r * 1.02, 0, 7); c.fill(); c.restore(); label(c, tr ? '∞' : Math.ceil(this.time / 60), cx, 58, 40, '#fff', 'center'); c.restore();
    if (this.link) label(c, this.link.wait > 24 ? 'รอสัญญาณจากเพื่อน' : 'สัญญาณ ' + Math.round(this.link.rtt) + ' ms', cx, 520, 20, this.link.wait > 24 ? '#ffcf3f' : '#fff4d6');
    if (this.banner) { const n = this.banner, t = n.max - n.life, k = Math.min(1, t / 6), z = 1 + (1 - k) * 1.4; c.save(); c.globalAlpha = Math.min(1, k + .2, n.life / 10); c.translate(cx, 262); c.scale(z, z); let sz = n.sz; c.font = `italic 900 ${sz}px Kanit, sans-serif`; const mw = c.measureText(n.s).width; if (mw > W - 60) sz *= (W - 60) / mw; label(c, n.s, 0, 0, sz, n.col); c.restore(); }
  }
}
function label(c, s, x, y, sz, col, al = 'center', edge = INK) { c.font = `italic 900 ${sz}px Kanit, sans-serif`; c.textAlign = al; c.lineJoin = 'round'; c.lineWidth = Math.max(5, sz * .2); c.strokeStyle = edge; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }

function drawPart(c, p) {
  const u = p.life / p.max; c.save(); c.globalAlpha = Math.min(1, u * 1.6); switch (p.k) {
    case 'line': c.strokeStyle = p.c; c.lineWidth = p.r * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 2.6, p.y - p.vy * 2.6); c.stroke(); break; case 'dust': case 'puff': c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r * (p.k === 'dust' ? 1.5 - u * .7 : u), 0, 7); c.fill(); break;
    case 'petal': c.fillStyle = p.c; c.translate(p.x, p.y); c.rotate(p.a + p.life * .2); c.beginPath(); c.ellipse(0, 0, p.r, p.r * .5, 0, 0, 7); c.fill(); break; case 'arc': c.strokeStyle = p.c; c.lineWidth = 9 * u; c.beginPath(); c.arc(p.x, p.y, p.r + (1 - u) * 12, p.a - 1.1, p.a + 1.1); c.stroke(); break; case 'ghost': drawSil(c, p.ch, p.po, p.o, p.c, p.x, p.y, u * .4); break;
    case 'star': { c.translate(p.x, p.y); c.rotate(p.a); const r = p.r * (1.25 - u * .4); for (const [k, col] of [[1, '#ff6a1f'], [.72, '#ffcf3f'], [.42, '#fff']]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 16; i++) { const q = i / 16 * Math.PI * 2, l = (i % 2 ? .34 : i % 4 ? .72 : 1) * r * k; c.lineTo(Math.cos(q) * l, Math.sin(q) * l); } c.fill(); } break; }
  } c.restore();
}
function drawEnt(c, e, g, W, cam) {
  const p = e.own.alt ? e.own.ch.alt : e.own.ch.pal, t = e.t; c.save(); if (!e.screen) { c.translate(e.x, e.y); c.scale(e.face, 1); } const inn = Math.min(1, t / 5), out = Math.min(1, e.life / 7); switch (e.kind) {
    case 'fire': c.rotate(Math.PI / 2 * -1); c.scale(1, 1); c.rotate(Math.PI / 2); flameAt(c, 6, 0, 28, t, -Math.PI / 2); dot(c, 10, 0, 15, '#fff3c4'); if (t % 2) g.parts.push({ k: 'puff', x: e.x - e.face * 24, y: e.y + Math.random() * 24 - 12, vx: 0, vy: -1, life: 14, max: 14, r: 11, c: '#ff7a2e' }); break;
    case 'pillar': c.globalAlpha = out; c.translate(0, 126); c.scale(1, inn); flameAt(c, -20, 0, 56, t); flameAt(c, 22, 6, 66, t + 9); flameAt(c, 0, 10, 92, t + 4); break;
    case 'garland': c.rotate(t * .4); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; dot(c, Math.cos(a) * 23, Math.sin(a) * 23, 6.4, i % 4 === 0 ? p.acc : '#fffdf4', 4); } for (let i = 1; i < 4; i++) dot(c, 0, 23 + i * 9, i === 3 ? 8 : 5, i === 3 ? p.main : '#fffdf4', 4); break;
    case 'ring': for (let i = 0; i < 3; i++) { const r = 62 - i * 16 + Math.sin(t * .4 + i) * 4; c.strokeStyle = INK; c.lineWidth = 14 - i * 2; c.beginPath(); c.ellipse(-i * 18, 0, r * .36, r, 0, -1.4, 1.4); c.stroke(); c.strokeStyle = [p.acc, p.main, '#fff4d6'][i]; c.lineWidth = 8 - i; c.stroke(); } break;
    case 'tire': c.rotate(t * .5); dot(c, 0, 0, 25, '#2a2430', 6); dot(c, 0, 0, 13, '#dfe5ea'); lin(c, 'M-12,0 L12,0 M0,-12 L0,12', '#76838c', 4); for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); box(c, '#4a4450', 18, -3, 7, 6); } if (t % 3 === 0) g.parts.push({ k: 'puff', x: e.x - e.face * 22, y: FLOOR - 4, vx: 0, vy: -1.2, life: 16, max: 16, r: 10, c: '#e8e2da' }); break;
    case 'tuktuk': c.translate(0, 92 + Math.sin(t) * 2); tuktukArt(c, 0, 0, 1.35, p.main, p.sub, t); for (let i = 0; i < 5; i++) box(c, 'rgba(255,255,255,.7)', -300 - i * 30, -150 + i * 32, 120, 5); flameAt(c, -150, -34, 24, t, -Math.PI / 2 + Math.PI); break;
    case 'cube': c.rotate(t * .12); part(c, 'M-22,-20 L10,-26 L24,-12 L22,20 L-8,25 L-24,10Z', '#9fe4f6', 5); fil(c, 'M-22,-20 L10,-26 L24,-12 L-8,-6Z', '#e6fbff'); fil(c, 'M-8,-6 L-8,25 L-24,10 L-22,-20Z', '#c4f1fb'); break;
    case 'spike': { const s = (e.big ? 1.62 : 1) * lerp(.2, 1, inn); c.globalAlpha = out; c.translate(0, e.h / 2 + 4); c.scale(e.big ? 1.3 : 1, s); for (const [d, a] of [['M-46,0 L-34,-92 L-14,0Z', '#6cc6e2'], ['M14,0 L38,-112 L48,0Z', '#6cc6e2'], ['M-24,0 L2,-184 L26,0Z', '#a8e8f8']]) part(c, d, a, 5); fil(c, 'M-24,0 L2,-184 L0,0Z', '#e9fbff'); fil(c, 'M-46,0 L-34,-92 L-32,0Z M14,0 L38,-112 L32,0Z', '#c4f1fb'); break; }
    case 'puppet': c.translate(0, Math.sin(t * .2) * 6); c.rotate(.2); lin(c, 'M0,20 L-14,90', INK, 5); lin(c, 'M0,20 L-14,90', '#d8b070', 2.4); puppet(c, .74, p.acc, t * 3); break;
    case 'hands': { const k = Math.min(1, t / 6) * out; c.translate(0, 66); fil(c, 'M-70,0 C-60,-14 60,-14 70,0 C50,12 -50,12 -70,0Z', '#120a10'); c.save(); c.beginPath(); c.rect(-90, -260, 180, 262); c.clip(); for (const [x, s] of [[-26, 1], [28, -1]]) { c.save(); c.translate(x, (1 - k) * 130); c.scale(s, 1); part(c, 'M-12,20 C-16,-30 -10,-60 -14,-84 C-22,-104 -20,-122 -14,-120 C-8,-112 -8,-104 -4,-98 C-6,-118 -2,-136 4,-134 C8,-126 6,-108 8,-98 C12,-114 18,-126 22,-122 C24,-112 18,-98 16,-86 C24,-94 32,-96 32,-90 C28,-78 18,-66 14,-54 C12,-30 14,0 16,20Z', '#2a1420', 5); c.restore(); } c.restore(); break; }
    case 'orb': { const r = 34 + Math.sin(t * .3) * 3; c.save(); eclipse(c, 0, 0, r * .86, '#ffd27a', '#ff7a2e', '#1a0a12', t * 9); c.restore(); break; }
    case 'bigbell': bell(c, 0, 58, 2.05, p.main, p.sub); if (e.boom) for (let i = 0; i < 3; i++) { const r = (46 - e.life) * 14 + i * 40; c.strokeStyle = `rgba(255,232,150,${Math.max(0, e.life / 46 - i * .2)})`; c.lineWidth = 10; c.beginPath(); c.ellipse(0, 96, r, r * .16, 0, 0, 7); c.stroke(); } break;
    case 'shard': c.rotate(t * .2); part(c, 'M0,-34 L12,-8 L34,0 L12,8 L0,34 L-12,8 L-34,0 L-12,-8Z', '#ffe27a', 6); dot(c, 0, 0, 9, e.col); g.parts.push({ k: 'puff', x: e.x, y: e.y, vx: 0, vy: 0, life: 14, max: 14, r: 12, c: '#ffcf3f' }); break;
    case 'petals': c.translate(cam, 0); c.globalAlpha = inn * out; box(c, 'rgba(224,53,122,.26)', 0, 0, W, VH); for (let i = 0; i < 70; i++) { const v = 13 + (i * 7 % 11), x = ((i * 173 + t * v) % (W + 160)) - 80, y = 60 + (i * 97 % 420) + Math.sin(t * .1 + i) * 30; c.save(); c.translate(e.face > 0 ? x : W - x, y); c.rotate(t * .16 + i); c.fillStyle = ['#ff8fb0', '#fff6fa', '#e0357a', '#ffcf3f'][i % 4]; c.beginPath(); c.ellipse(0, 0, 13 + i % 9, 6 + i % 4, 0, 0, 7); c.fill(); c.restore(); } break;
    case 'cinema': { c.translate(cam, 0); const d = g.foe(e.own), k = Math.min(1, t / 8, e.life / 10); c.globalAlpha = k; for (let i = 0; i < 4; i++) { const a = t * .09 + i * Math.PI / 2, r = 170 - (t % 10) * 9; c.save(); c.translate(d.x - cam + Math.cos(a) * r, FLOOR - 120 + Math.sin(a) * r * .5); c.scale(Math.cos(a) > 0 ? -1.5 : 1.5, 1.5); puppet(c, 1, '#2a1016', t * 5); c.restore(); } break; }
    case 'devour': { c.translate(cam, 0); const x = e.own.x + e.own.face * 120 - cam, y = FLOOR - 170; if (t < e.startHit) { const k = t / e.startHit; for (let i = 0; i < 26; i++) { const a = i * 2.4 + t * .09, r = (1 - ((t * .03 + i / 26) % 1)) * 520; c.fillStyle = i % 3 ? '#ffb52e' : '#fff1c4'; c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * .6, 3 + r * .014, 0, 7); c.fill(); } eclipse(c, x, y, 30 + k * 76, '#fff1c4', '#ff7a2e', '#120308', t * 12); } else { const k = (t - e.startHit) / 20; c.globalAlpha = Math.max(0, 1 - (k - .5)); for (const [r, col] of [[760, '#d8321f'], [560, '#ff8a2e'], [380, '#ffd76a'], [220, '#fff8e0']]) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r * Math.min(1, k * 1.5), 0, 7); c.fill(); } if (t === e.startHit) g.shake = 24; } break; }
  } c.restore();
}

// ---------- คอมพิวเตอร์คู่ต่อสู้ ----------
class Brain { // lv 0 ถึง 1
  constructor(lv) { this.lv = lv; this.tech = lv * .45; this.next = 0; this.dir = 0; this.y = 0; this.plan = []; this.seen = 0; this.guard = 0; this.chain = 0; }
  think(me, op, g) {
    const o = NOIN(), lv = this.lv, d = Math.abs(op.x - me.x), F = op.x > me.x ? 1 : -1, r = Math.random; me.ai = this; if (g.phase !== 'fight') return o;
    // ป้องกัน: ตัดสินใจครั้งเดียวต่อการโจมตีหนึ่งครั้ง
    const shot = g.ents.find(e => e.own === op && !e.fxOnly && !e.done && (e.screen || Math.abs(e.x - me.x) < 210)), threat = op.st === 'atk' && d < 290 && op.f < (op.mv.su + op.mv.ac + 2) ? op.atkId : shot ? shot.id : 0;
    if (threat && threat !== this.seen) { this.seen = threat; this.guard = r() < .16 + lv * .66; this.hop = shot && !shot.screen && !shot.solid && !shot.ground && r() < lv * .4; } if (!threat) this.guard = 0; if (threat && this.hop && shot && me.free && Math.abs(shot.x - me.x) < 170) { o.y = -1; o.x = F; this.hop = 0; return o; }
    if ((threat || me.st === 'block') && this.guard) { o.x = -F; o.y = op.mv && op.mv.lv === 'l' ? 1 : 0; if (me.st === 'block' && op.mv && op.f > op.mv.su + op.mv.ac + 4 && d < 130 && r() < lv * .2) o.A = 1; return o; }
    // ต่อคอมโบเมื่อโดน
    if (me.st === 'atk') { if (me.linked && this.linkId !== me.atkId && me.f > me.mv.su) { this.linkId = me.atkId; if (r() < .25 + lv * .75) { const hit = op.st === 'hit' || op.st === 'fly', k = me.mv.rank; if (me.meter >= 100 && hit && k >= 2 && r() < .3 + lv * .5) o.D = 1; else if (k === 1) { if (r() < .55) o.B = 1; else o.A = 1; } else if (k === 2 && (hit || r() < .3)) { o.C = 1; if (op.st === 'fly') o.y = 1; else if (r() < .7) o.x = F; } } } if (o.D || o.A || o.B || o.C) return o; }
    if (me.air) { if (me.st === 'jump' && me.vy > 1 && d < 130) o[r() < .6 ? 'B' : 'A'] = 1; return o; } if (!me.free) return o;
    if (op.air && op.st === 'jump' && d < 190 && op.vy > -3 && !this.aa) { this.aa = 1; if (r() < .12 + lv * .62) { o.C = 1; o.y = 1; return o; } } if (!op.air) this.aa = 0;
    if (op.st === 'atk' && op.f > op.mv.su + op.mv.ac && d < 150 && r() < lv * .5) { o[r() < .5 ? 'A' : 'B'] = 1; return o; }
    if (me.meter >= 100 && r() < .004 + lv * .012 && d < 520 && !op.air) { o.D = 1; return o; }
    if (g.t < this.next) { o.x = this.dir * F; o.y = this.y; return o; } this.next = g.t + (26 - lv * 14) + r() * (26 - lv * 12); this.y = 0; const A = me.ch.ai, q = r(), sp = k => { o.C = 1; if (k === 's2') o.y = 1; else if (k === 's3') o.x = F; };
    if (op.st === 'down' || op.st === 'rise') { this.dir = d > 130 ? 1 : r() < .4 ? -1 : 0; return o; }
    if (d < 104) { this.dir = r() < .3 + (A.keep > 180 ? .3 : 0) ? -1 : 0; if (q < .34) o.A = 1; else if (q < .48) { o.A = 1; o.y = 1; } else if (q < .62) o.B = 1; else if (q < .72) { o.B = 1; o.y = 1; } else if (q < .84) o.E = 1; else if (q < .9 + lv * .05) sp(A.mid); }
    else if (d < 260) { this.dir = d > A.keep ? 1 : r() < .5 ? 1 : -1; if (q < .16) o.B = 1; else if (q < .26 + lv * .16) sp(A.mid); else if (q < .5) { o.y = -1; o.x = F; } else if (q < .6) this.dir = 0; }
    else { this.dir = r() < .72 ? 1 : 0; if (q < .24 + lv * .2) sp(A.far); else if (q < .4) { o.y = -1; o.x = F; } else if (q < .5 && lv > .4) me.dbl = 6; } return o;
  }
}
