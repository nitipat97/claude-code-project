// กติกาเกมล้วน ๆ ไม่ยุ่งกับหน้าจอ ใช้ได้ทั้งในเบราว์เซอร์และ Node
(function (root) {
  'use strict';
  const N = 8, WRAP = 8; // ค่าในช่อง: 0 ว่าง, 1-7 ชนิดขนม, +8 = ห่อใบตองอยู่

  const raw = [
    // [ชื่อ, น้ำหนักตอนง่าย, น้ำหนักตอนยาก, แบบ...]
    ['dot', 1.5, .8, 'x'],
    ['i2', 3, 1.6, 'xx', 'x/x'],
    ['i3', 5, 3.2, 'xxx', 'x/x/x'],
    ['i4', 4, 4, 'xxxx', 'x/x/x/x'],
    ['i5', 2, 3.6, 'xxxxx', 'x/x/x/x/x'],
    ['o2', 6, 4, 'xx/xx'],
    ['r6', 4, 4.4, 'xxx/xxx', 'xx/xx/xx'],
    ['o3', 2.2, 4, 'xxx/xxx/xxx'],
    ['c3', 5, 3.4, 'xx/x.', 'xx/.x', 'x./xx', '.x/xx'],
    ['l4', 5, 5.4, 'x../xxx', '..x/xxx', 'xxx/x..', 'xxx/..x', 'xx/x./x.', 'xx/.x/.x', 'x./x./xx', '.x/.x/xx'],
    ['t4', 3, 3.8, 'xxx/.x.', '.x./xxx', 'x./xx/x.', '.x/xx/.x'],
    ['s4', 1.6, 3.4, '.xx/xx.', 'xx./.xx', 'x./xx/.x', '.x/xx/x.'],
    ['v5', 1.8, 3.6, 'xxx/x../x..', 'xxx/..x/..x', 'x../x../xxx', '..x/..x/xxx'],
  ];
  const SHAPES = [];
  for (const [name, w0, w1, ...forms] of raw) for (const f of forms) {
    const rows = f.split('/'), cells = [];
    rows.forEach((row, r) => [...row].forEach((ch, c) => ch === 'x' && cells.push([r, c])));
    SHAPES.push({ name, w0: w0 / forms.length, w1: w1 / forms.length, cells, h: rows.length, w: rows[0].length, n: cells.length });
  }

  // บิตบอร์ด: แถว 0-3 อยู่ lo, แถว 4-7 อยู่ hi
  const bit = (r, c) => r < 4 ? [1 << (r * 8 + c), 0] : [0, 1 << ((r - 4) * 8 + c)];
  const LINES = [];
  for (let k = 0; k < N; k++) {
    let a = [0, 0], b = [0, 0];
    for (let j = 0; j < N; j++) {
      const p = bit(k, j), q = bit(j, k);
      a = [a[0] | p[0], a[1] | p[1]]; b = [b[0] | q[0], b[1] | q[1]];
    }
    LINES.push(a, b);
  }
  SHAPES.forEach(s => {
    s.spots = [];
    for (let r = 0; r <= N - s.h; r++) for (let c = 0; c <= N - s.w; c++) {
      let lo = 0, hi = 0;
      for (const [y, x] of s.cells) { const p = bit(r + y, c + x); lo |= p[0]; hi |= p[1]; }
      s.spots.push([lo, hi, r, c]);
    }
  });
  const pop = v => { v -= v >>> 1 & 0x55555555; v = (v & 0x33333333) + (v >>> 2 & 0x33333333); return (v + (v >>> 4) & 0xf0f0f0f) * 0x1010101 >>> 24; };

  function bits(board) {
    let lo = 0, hi = 0, wl = 0, wh = 0;
    for (let i = 0; i < 64; i++) if (board[i]) {
      const m = 1 << (i & 31);
      if (i < 32) { lo |= m; if (board[i] & WRAP) wl |= m; } else { hi |= m; if (board[i] & WRAP) wh |= m; }
    }
    return [lo, hi, wl, wh];
  }
  function drop(b, sp) { // คืน [lo,hi,wl,wh,จำนวนแถว]
    let lo = b[0] | sp[0], hi = b[1] | sp[1], ml = 0, mh = 0, n = 0;
    for (const L of LINES) if ((lo & L[0]) === L[0] && (hi & L[1]) === L[1]) { ml |= L[0]; mh |= L[1]; n++; }
    return n ? [lo & ~(ml & ~b[2]), hi & ~(mh & ~b[3]), b[2] & ~ml, b[3] & ~mh, n] : [lo, hi, b[2], b[3], 0];
  }

  function rng(seed) { // mulberry32 เก็บสถานะได้ จึงเซฟเกมกลางคันได้
    const f = () => { f.s = f.s + 0x6D2B79F5 | 0; let t = Math.imul(f.s ^ f.s >>> 15, 1 | f.s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    f.s = seed | 0; return f;
  }
  const hash = str => { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h | 0; };

  const canPlace = (board, si, r, c) => {
    const s = SHAPES[si];
    return r >= 0 && c >= 0 && r + s.h <= N && c + s.w <= N && s.cells.every(([y, x]) => !board[(r + y) * N + c + x]);
  };
  const fits = (board, si) => { const b = bits(board); return SHAPES[si].spots.some(p => !(p[0] & b[0]) && !(p[1] & b[1])); };

  function linesAfter(board, si, r, c) {
    const on = new Set(SHAPES[si].cells.map(([y, x]) => (r + y) * N + c + x)), out = [];
    for (let k = 0; k < N; k++) {
      const row = [], col = [];
      for (let j = 0; j < N; j++) { row.push(k * N + j); col.push(j * N + k); }
      for (const cells of [row, col]) if (cells.every(i => board[i] || on.has(i))) out.push(cells);
    }
    return out;
  }

  // วางชิ้นลงบนกระดาน (แก้ board ตรง ๆ) แล้วบอกว่าเกิดอะไรขึ้น
  function place(board, si, type, r, c) {
    const lines = linesAfter(board, si, r, c);
    const placed = SHAPES[si].cells.map(([y, x]) => (r + y) * N + c + x);
    placed.forEach(i => board[i] = type);
    const cleared = [], unwrapped = [];
    for (const i of new Set(lines.flat())) {
      if (board[i] & WRAP) { board[i] &= 7; unwrapped.push(i); }
      else { cleared.push({ i, t: board[i] }); board[i] = 0; }
    }
    return { placed, lines, cleared, unwrapped, perfect: lines.length > 0 && board.every(v => !v) };
  }

  // มีลำดับการวางที่ลงได้ครบทั้งชุดไหม; best = จำนวนแถวที่เคลียร์ได้ในทางที่เจอ
  function solve(board, set, wantClear) {
    let nodes = 0, any = false;
    const go = (b, left, got) => {
      if (!left.length) { any = true; return !wantClear || got > 0; }
      const seen = new Set();
      for (let k = 0; k < left.length; k++) {
        if (seen.has(left[k])) continue; seen.add(left[k]);
        const rest = left.filter((_, j) => j !== k);
        for (const p of SHAPES[left[k]].spots) {
          if (p[0] & b[0] || p[1] & b[1]) continue;
          if (++nodes > 6000) return false;
          const nb = drop(b, p);
          if (go(nb, rest, got + nb[4])) return true;
        }
      }
      return false;
    };
    const ok = go(bits(board), set, 0);
    return { ok: ok || any, clear: ok && wantClear };
  }

  // แจกขนมชุดละ 3 ชิ้น: รับประกันว่ามีวิธีวางได้ครบเสมอ
  function deal(board, rand, o) {
    const d = Math.min(1, o.d || 0), fill = board.reduce((a, v) => a + (v ? 1 : 0), 0) / 64;
    const pick = list => {
      let sum = 0; const w = list.map(i => { const s = SHAPES[i]; let v = s.w0 + (s.w1 - s.w0) * d; if (fill > .5 && s.n > 5) v *= .5; sum += v; return v; });
      let x = rand() * sum; for (let k = 0; k < list.length; k++) if ((x -= w[k]) <= 0) return list[k];
      return list[list.length - 1];
    };
    const all = SHAPES.map((_, i) => i), fit = all.filter(i => fits(board, i));
    const want = fill > .12 && rand() < .85 - .4 * d;
    let backup = null, set = null;
    for (let k = 0; k < 28 && !set; k++) {
      const t = [pick(fit.length ? fit : all), pick(fill > .45 && fit.length ? fit : all), pick(all)];
      if (t[0] === t[1] && t[1] === t[2]) continue;
      const res = solve(board, t, want);
      if (res.ok) { if (!want || res.clear) set = t; else backup = backup || t; }
    }
    set = set || backup;
    if (!set) { // กระดานแน่นมาก ลดขนาดลงจนกว่าจะลงได้
      const small = fit.filter(i => SHAPES[i].n <= 4).sort((a, b) => SHAPES[b].n - SHAPES[a].n);
      for (const a of small) { const t = [a, 0, rand() < .5 ? 1 : 2]; if (solve(board, t).ok) { set = t; break; } }
      set = set || [0, 0, 0];
    }
    for (let k = 2; k > 0; k--) { const j = Math.floor(rand() * (k + 1));[set[k], set[j]] = [set[j], set[k]]; }
    const types = o.types.slice(), used = [];
    return set.map(s => {
      let pool = types.filter(t => !used.includes(t)); if (!pool.length) pool = types;
      const need = (o.need || []).filter(t => pool.includes(t));
      const t = need.length && rand() < .62 ? need[Math.floor(rand() * need.length)] : pool[Math.floor(rand() * pool.length)];
      used.push(t); return { s, t };
    });
  }

  function rough(b) { // ยิ่งขรุขระ/มีรูมาก ยิ่งวางยาก
    let e = 0;
    const at = (r, c) => r < 0 || c < 0 || r > 7 || c > 7 ? 1 : (r < 4 ? b[0] >>> (r * 8 + c) : b[1] >>> ((r - 4) * 8 + c)) & 1;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const v = at(r, c); if (v !== at(r, c + 1)) e++; if (v !== at(r + 1, c)) e++; if (!r && !v) e++; if (!c && !v) e++;
      if (!v && at(r - 1, c) && at(r + 1, c) && at(r, c - 1) && at(r, c + 1)) e += 4;
    }
    return e;
  }
  function suggest(board, pieces, need) {
    const b = bits(board); let best = null;
    pieces.forEach((p, k) => {
      if (!p) return;
      for (const sp of SHAPES[p.s].spots) {
        if (sp[0] & b[0] || sp[1] & b[1]) continue;
        const nb = drop(b, sp);
        let v = nb[4] * 14 - rough(nb) - (pop(nb[0]) + pop(nb[1])) * .55 + SHAPES[p.s].n * .8;
        const others = pieces.filter((q, j) => q && j !== k);
        for (const q of others) if (!SHAPES[q.s].spots.some(s => !(s[0] & nb[0]) && !(s[1] & nb[1]))) v -= 45;
        if (need && nb[4]) for (const x of linesAfter(board, p.s, sp[2], sp[3]).flat()) if (need.includes(board[x] || p.t)) v += 1.6;
        if (!best || v > best.v) best = { v, k, r: sp[2], c: sp[3] };
      }
    });
    return best;
  }

  const LINE_PTS = [0, 100, 260, 480, 800, 1200, 1700];
  const clearScore = (n, combo) => Math.round(LINE_PTS[Math.min(n, 6)] * (1 + .5 * (combo - 1)));

  function bestBite(board) { // มุม 3x3 ที่ขนมแน่นที่สุด
    let b = { r: 2, c: 2, n: -1 };
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
      let n = 0; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) if (board[(r + y) * 8 + c + x]) n++;
      n -= (Math.abs(r - 2.5) + Math.abs(c - 2.5)) * .01; if (n > b.n) b = { r, c, n };
    }
    return b;
  }

  const api = { N, WRAP, SHAPES, rng, hash, canPlace, fits, linesAfter, place, solve, deal, suggest, clearScore, bestBite };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Core = api;
})(typeof self !== 'undefined' ? self : this);
