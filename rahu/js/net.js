// เล่นออนไลน์: สองเครื่องจำลองเกมเดียวกัน ส่งหากันแค่ปุ่มที่กด
// ถ้าปุ่มของอีกฝั่งยังมาไม่ถึงจะเดาไปก่อน พอของจริงมาแล้วไม่ตรงก็ย้อนเวลากลับไปคำนวณใหม่ (rollback)
'use strict';
const Net = (() => {
  const VER = 1, DELAY = 3, AHEAD = 14, RING = 64; // หน่วงปุ่ม 3 เฟรม เดาล่วงหน้าได้ไม่เกิน 14 เฟรม
  const enc = o => ((o.x + 1) + (o.y + 1) * 3 + 9 * BT.reduce((n, b, i) => n + (o[b] ? 1 << i : 0), 0)).toString(36).padStart(2, '0');
  const dec = s => { const n = parseInt(s, 36), o = NOIN(); if (!(n >= 0 && n < 288)) return o; o.x = n % 3 - 1; o.y = (n / 3 | 0) % 3 - 1; BT.forEach((b, i) => { o[b] = (n / 9 | 0) >> i & 1; }); return o; };
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
  const digest = s => hash(JSON.stringify([s.phase, s.pt, s.time, s.round, s.stop, s.freeze, s.slow, s.ents.map(e => [e.kind, e.x, e.y, e.n, e.life]), s.F.map(f => [f.x, f.y, f.vx, f.vy, f.hp, f.meter, f.st, f.f, f.face, f.combo, f.wins, f.stun])]));

  class Session {
    constructor(fight, me, m, send) {
      Object.assign(this, { fight, me, m, send, f: 0, rc: DELAY - 1, ack: DELAY - 1, L: [], R: [], used: [], ring: [], bad: Infinity, radv: 0, k: 0, wait: 0, skip: 0, rtt: 0, echo: 0, rolls: 0, ckAt: 60, ck: {}, rck: {}, desync: 0, log: {} });
      for (let i = 0; i < DELAY; i++) this.L[i] = this.R[i] = enc(NOIN());
    }
    // เสียงเดิมที่เล่นไปแล้วในช่วงใกล้กันจะไม่ดังซ้ำตอนย้อนเวลา
    heard(n) { const a = this.log[n] || (this.log[n] = []), at = this.at; if (this.redo && a.some(x => Math.abs(x - at) < 10)) return false; a.push(at); if (a.length > 24) a.shift(); this.fresh = 1; return true; }
    guess() { const s = dec(this.R[this.rc]); for (const b of BT) s[b] = 0; return enc(s); }
    sim(fr) {
      const g = this.fight, r = this.R[fr] || this.guess(), ins = []; this.ring[fr % RING] = g.save(); this.used[fr] = r; ins[this.me] = dec(this.L[fr]); ins[1 - this.me] = dec(r); this.at = fr; this.fresh = 0;
      const keep = g.parts; if (this.redo) g.parts = []; Snd.tap = n => this.heard(n); try { g.update(ins); } finally { Snd.tap = null; } if (this.redo) g.parts = this.fresh ? keep.concat(g.parts) : keep;
    }
    receive(d) { // d = [รอบ, เฟรมสุดท้าย, ปุ่ม, นำอยู่กี่เฟรม, ได้รับถึงเฟรม, เวลา, เวลาสะท้อน, เฟรมตรวจ, ค่าตรวจ]
      if (!Array.isArray(d) || d[0] !== this.m || typeof d[2] !== 'string' || d[2].length > 600) return; const [, last, str, adv, ack, t, echo, cf, cs] = d, n = str.length >> 1; if (!Number.isInteger(last)) return;
      for (let i = 0; i < n; i++) { const fr = last - n + 1 + i; if (fr !== this.rc + 1) continue; const s = enc(dec(str.substr(i * 2, 2))); this.R[fr] = s; this.rc = fr; if (fr < this.f && this.used[fr] !== s) this.bad = Math.min(this.bad, fr); }
      if (Number.isFinite(adv)) this.radv = clamp(adv, -60, 60); if (Number.isInteger(ack) && ack > this.ack && ack < this.L.length) this.ack = ack; if (t > this.echo) this.echo = t; if (echo > 0) { const q = performance.now() - echo; if (q >= 0 && q < 5000) this.rtt = this.rtt ? this.rtt * .9 + q * .1 : q; } if (Number.isInteger(cf) && cf > 0) { this.rck[cf] = cs; this.verify(cf); }
    }
    verify(fr) { if (this.ck[fr] && this.rck[fr] && this.ck[fr] !== this.rck[fr]) this.desync = fr; }
    fix() { if (this.bad >= this.f) { this.bad = Infinity; return; } const g = this.fight, from = this.bad; this.bad = Infinity; g.load(this.ring[from % RING]); this.redo = 1; for (let fr = from; fr < this.f; fr++) this.sim(fr); this.redo = 0; this.rolls++; }
    tick(input) {
      this.fix(); const adv = this.f - this.rc; if (this.rc >= this.ckAt - 1 && this.f > this.ckAt) { this.ck[this.ckAt] = digest(this.ring[this.ckAt % RING]); this.lastCk = this.ckAt; this.verify(this.ckAt); this.ckAt += 60; }
      this.k = this.k * .95 + (adv - this.radv) / 2 * .05; if (adv > AHEAD) { this.wait++; this.push(adv); return false; } this.wait = 0;
      if (this.skip > 0) this.skip--; else if (this.k > .9) { this.skip = 10; this.push(adv); return false; } // เครื่องที่เดินนำอยู่หยุดรอทีละเฟรม
      if (this.fight.phase !== 'over') { this.L[this.f + DELAY] = enc(input()); this.sim(this.f); this.f++; } this.push(adv); return true;
    }
    push(adv) { const last = this.L.length - 1, from = Math.max(0, this.ack + 1, last - 119); this.send([this.m, last, this.L.slice(from).join(''), adv, this.rc, Math.round(performance.now()), this.echo, this.lastCk || 0, this.ck[this.lastCk] || '']); }
  }
  return { VER, Session, enc, dec, digest };
})();
