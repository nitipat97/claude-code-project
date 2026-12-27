// ภาพทั้งหมดวาดด้วยโค้ด: ขนม ถาด จาน แมว ลูกค้า และฉากร้าน
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const rr = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
  const grad = (c, x0, y0, x1, y1, ...st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach((s, i) => g.addColorStop(st.length > 1 ? i / (st.length - 1) : 0, s)); return g; };
  const rad = (c, x, y, r, ...st) => { const g = c.createRadialGradient(x - r * .3, y - r * .35, r * .05, x, y, r); st.forEach((s, i) => g.addColorStop(i / (st.length - 1), s)); return g; };
  const ell = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); };
  const canvas = (w, h) => { const k = document.createElement('canvas'); k.width = Math.max(1, Math.ceil(w)); k.height = Math.max(1, Math.ceil(h)); return k; };
  const seeded = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9E3779B9 | 0, (s >>> 0) / 4294967296);

  const NAMES = ['', 'ขนมชั้น', 'วุ้นอัญชัน', 'ทองหยิบ', 'ตะโก้', 'ถ้วยฟู', 'หม้อแกง', 'ลูกชุบ'];
  const CRUMB = ['', ['#5fd07a', '#c9f0bd'], ['#7d86ff', '#e9e6ff'], ['#ffc93c', '#e88a0c'], ['#fffaf0', '#ffc928'], ['#ff8fb2', '#ffd9e5'], ['#b8682a', '#f6c765'], ['#9a45b8', '#6fc65f']];

  const flower = (c, x, y, r, petal, mid, n = 5, rot = 0) => {
    c.fillStyle = petal;
    for (let i = 0; i < n; i++) { const a = rot + i * TAU / n; ell(c, x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, r * .52, r * .34, a); c.fill(); }
    c.fillStyle = mid; ell(c, x, y, r * .26, r * .26); c.fill();
  };

  // ---------- ขนม (พื้นที่ 100x100 แสงมาจากซ้ายบน) ----------
  const SWEET = [null,
    c => { // ขนมชั้น
      c.save(); rr(c, 5, 12, 90, 84, 15); c.clip();
      c.fillStyle = '#1c8a4b'; c.fillRect(0, 0, 100, 100);
      c.fillStyle = '#d6f5c6'; for (const y of [67, 80.5]) c.fillRect(0, y, 100, 7);
      c.fillStyle = 'rgba(0,50,30,.16)'; c.fillRect(0, 88, 100, 12); c.restore();
      rr(c, 5, 4, 90, 61, 15); c.fillStyle = grad(c, 10, 4, 80, 66, '#a4ee9c', '#58cd77', '#38b264'); c.fill();
      rr(c, 8.5, 7.5, 83, 54, 12); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2.5; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(19, 27); c.quadraticCurveTo(20, 16, 34, 15.5); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.7)'; ell(c, 46, 15.5, 3.4, 2.8); c.fill();
    },
    c => { // วุ้นอัญชัน
      rr(c, 5, 5, 90, 91, 25); c.fillStyle = grad(c, 10, 5, 70, 96, '#9ba6ff', '#5f63ea', '#3732ad'); c.fill();
      rr(c, 14, 63, 72, 26, 13); c.fillStyle = 'rgba(170,190,255,.42)'; c.fill();
      rr(c, 9, 9, 82, 83, 21); c.strokeStyle = 'rgba(215,222,255,.4)'; c.lineWidth = 3; c.stroke();
      flower(c, 51, 53, 25, '#e6e4ff', '#ffd34d', 5, -TAU / 4);
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(17, 37); c.quadraticCurveTo(17, 18, 36, 16.5); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.85)'; ell(c, 49, 16.5, 4, 3.3); c.fill();
    },
    c => { // ทองหยิบ
      const scal = (R, k) => { c.beginPath(); for (let i = 0; i <= 96; i++) { const a = i / 96 * TAU, q = R + k * Math.cos(a * 8); c.lineTo(50 + Math.cos(a) * q, 50 + Math.sin(a) * q); } c.closePath(); };
      c.save(); c.translate(0, 3); scal(44, 3.5); c.fillStyle = '#b55a00'; c.fill(); c.restore();
      scal(44, 3.5); c.fillStyle = rad(c, 50, 50, 50, '#fff0a0', '#ffcf3a', '#f59d14'); c.fill();
      c.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a = (i + .5) * TAU / 8, u = Math.cos(a), v = Math.sin(a);
        c.strokeStyle = 'rgba(190,92,0,.62)'; c.lineWidth = 4; c.beginPath(); c.moveTo(50 + u * 15, 50 + v * 15); c.lineTo(50 + u * 38, 50 + v * 38); c.stroke();
        const b = a + .2; c.strokeStyle = 'rgba(255,250,200,.7)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(50 + Math.cos(b) * 17, 50 + Math.sin(b) * 17); c.lineTo(50 + Math.cos(b) * 39, 50 + Math.sin(b) * 39); c.stroke();
      }
      ell(c, 50, 50, 15, 15); c.fillStyle = rad(c, 50, 53, 16, '#b85400', '#dd7a06', '#ffb52a'); c.fill();
      c.fillStyle = 'rgba(255,255,255,.75)'; ell(c, 31, 26, 7, 3.6, -.7); c.fill();
    },
    c => { // ตะโก้ในกระทงใบเตย
      rr(c, 4, 4, 92, 93, 12); c.fillStyle = grad(c, 5, 5, 90, 95, '#57b54e', '#2f8a3f', '#1d6230'); c.fill();
      c.strokeStyle = 'rgba(210,245,170,.4)'; c.lineWidth = 1.6;
      for (const o of [21, 50, 79]) { c.beginPath(); c.moveTo(o, 5); c.lineTo(o, 14); c.moveTo(o, 87); c.lineTo(o, 96); c.moveTo(5, o); c.lineTo(14, o); c.moveTo(87, o); c.lineTo(96, o); c.stroke(); }
      rr(c, 14, 14, 72, 73, 11); c.fillStyle = '#cbbd9c'; c.fill();
      rr(c, 14, 17, 72, 70, 11); c.fillStyle = grad(c, 20, 15, 80, 90, '#ffffff', '#fffaf0', '#f0e5cd'); c.fill();
      for (const [x, y, a] of [[39, 45, -.5], [59, 42, .6], [51, 63, .1]]) {
        c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = 'rgba(150,110,30,.28)'; ell(c, 1, 3, 10, 8.5); c.fill();
        c.fillStyle = grad(c, 0, -9, 0, 9, '#ffe169', '#ffc21a', '#f09c00'); c.beginPath(); c.moveTo(-9, -4); c.quadraticCurveTo(-8, -10, 0, -9.5); c.quadraticCurveTo(8, -10, 9, -4); c.quadraticCurveTo(9, 8, 0, 9.5); c.quadraticCurveTo(-9, 8, -9, -4); c.fill();
        c.fillStyle = 'rgba(255,255,255,.75)'; ell(c, -3.5, -4.5, 2.8, 1.8); c.fill(); c.restore();
      }
    },
    c => { // ขนมถ้วยฟู
      const cup = (R, k) => { c.beginPath(); for (let i = 0; i <= 128; i++) { const a = i / 128 * TAU, q = R + k * Math.cos(a * 16); c.lineTo(50 + Math.cos(a) * q, 50 + Math.sin(a) * q); } c.closePath(); };
      c.save(); c.translate(0, 3); cup(44.5, 2); c.fillStyle = '#c98298'; c.fill(); c.restore();
      cup(44.5, 2); c.fillStyle = grad(c, 10, 5, 90, 95, '#ffffff', '#ffe4ec', '#f3bccc'); c.fill();
      ell(c, 50, 50, 37, 37); c.fillStyle = rad(c, 50, 50, 40, '#ffb7cd', '#ff7fa6', '#e8487d'); c.fill();
      c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 - TAU / 4, b = a + TAU / 8, d = b + TAU / 8; if (!i) c.moveTo(50 + Math.cos(a) * 31, 50 + Math.sin(a) * 31); c.quadraticCurveTo(50 + Math.cos(b) * 7, 50 + Math.sin(b) * 7, 50 + Math.cos(d) * 31, 50 + Math.sin(d) * 31); }
      c.closePath(); c.fillStyle = '#d93a6f'; c.fill();
      c.save(); c.translate(50, 50); c.scale(.78, .78); c.translate(-50, -48); c.fillStyle = '#ffe6ee'; c.fill(); c.restore();
      c.fillStyle = 'rgba(255,255,255,.8)'; ell(c, 27, 30, 6.5, 3.6, -.8); c.fill();
    },
    c => { // หม้อแกง
      rr(c, 5, 12, 90, 84, 13); c.fillStyle = grad(c, 0, 60, 0, 96, '#ffd678', '#eba43c'); c.fill();
      c.fillStyle = 'rgba(160,80,10,.35)'; for (const [x, y] of [[22, 78], [44, 86], [63, 76], [82, 84]]) { ell(c, x, y, 2.6, 1.9); c.fill(); }
      rr(c, 5, 4, 90, 63, 13); c.fillStyle = grad(c, 10, 4, 85, 68, '#d98235', '#ab571b', '#87400f'); c.fill();
      c.fillStyle = 'rgba(82,32,4,.42)'; ell(c, 66, 45, 19, 11, .2); c.fill(); ell(c, 28, 50, 12, 6.5, -.3); c.fill();
      c.lineCap = 'round'; c.lineWidth = 4.6;
      for (const [x, y, r, a, k] of [[35, 32, 8, .3, '#ffc76a'], [60, 26, 7, 2.6, '#f3a83f'], [71, 45, 7, 4.2, '#ffc76a'], [45, 51, 6, 5.2, '#f3a83f']]) { c.strokeStyle = 'rgba(70,25,0,.45)'; c.beginPath(); c.arc(x, y + 2, r, a, a + 3.6); c.stroke(); c.strokeStyle = k; c.beginPath(); c.arc(x, y, r, a, a + 3.6); c.stroke(); }
      c.strokeStyle = 'rgba(255,236,200,.6)'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(15, 22); c.quadraticCurveTo(16, 12.5, 28, 12); c.stroke();
    },
    c => { // ลูกชุบมังคุด
      ell(c, 50, 57, 42, 40); c.fillStyle = '#34083f'; c.fill();
      ell(c, 50, 54, 42, 40); c.fillStyle = rad(c, 50, 54, 46, '#d58aec', '#9237b0', '#56136e'); c.fill();
      c.strokeStyle = 'rgba(240,190,255,.35)'; c.lineWidth = 4; c.beginPath(); c.arc(50, 52, 35, .35, 1.9); c.stroke();
      for (const [a, k] of [[-2.55, '#4f9d47'], [-.6, '#4f9d47'], [-1.95, '#79ce66'], [-1.2, '#79ce66']]) { c.save(); c.translate(50, 25); c.rotate(a + TAU / 4 + Math.PI); c.fillStyle = 'rgba(40,0,55,.35)'; ell(c, 1, 13, 10, 14); c.fill(); c.fillStyle = k; ell(c, 0, 10, 10, 14); c.fill(); c.restore(); }
      c.strokeStyle = '#3c7d35'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(50, 22); c.quadraticCurveTo(50, 13, 55, 8.5); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.88)'; ell(c, 26, 53, 5, 10, .45); c.fill(); ell(c, 31, 70, 2.8, 3.4); c.fill();
    },
  ];
  function wrapped(c, t) { // ห่อใบตอง แง้มให้เห็นขนมข้างใน
    rr(c, 4, 7, 92, 90, 12); c.fillStyle = '#174a22'; c.fill();
    rr(c, 4, 4, 92, 90, 12); c.fillStyle = grad(c, 5, 5, 90, 95, '#8bcf5b', '#4fa043', '#2d7733'); c.fill();
    c.save(); rr(c, 4, 4, 92, 90, 12); c.clip(); c.strokeStyle = 'rgba(225,255,180,.34)'; c.lineWidth = 2;
    for (let i = -8; i < 20; i++) { c.beginPath(); c.moveTo(i * 10, 0); c.lineTo(i * 10 + 40, 100); c.stroke(); }
    c.fillStyle = 'rgba(15,65,25,.3)'; c.beginPath(); c.moveTo(4, 94); c.lineTo(50, 50); c.lineTo(96, 94); c.fill();
    c.fillStyle = 'rgba(235,255,190,.2)'; c.beginPath(); c.moveTo(4, 4); c.lineTo(50, 50); c.lineTo(96, 4); c.fill(); c.restore();
    c.fillStyle = '#e6d28d'; c.fillRect(4, 43, 92, 12); c.fillStyle = 'rgba(120,85,20,.4)'; c.fillRect(4, 52, 92, 3);
    ell(c, 50, 50, 28, 28); c.fillStyle = '#1b5627'; c.fill();
    c.save(); ell(c, 50, 50, 24.5, 24.5); c.fillStyle = '#f5efdc'; c.fill(); c.clip(); c.translate(25, 25); c.scale(.5, .5); SWEET[t](c); c.restore();
  }
  function sweetSprites(px) { // คืนอาร์เรย์ 1-7 ขนม, 9-15 ห่อใบตอง
    const out = [];
    for (let v = 1; v < 16; v++) { if (v === 8) continue; const k = canvas(px, px), c = k.getContext('2d'); c.scale(px / 100, px / 100); v > 8 ? wrapped(c, v - 8) : SWEET[v](c); out[v] = k; }
    return out;
  }

  // ---------- ถาดเคลือบกับจาน ----------
  const rose = (c, x, y, r) => {
    c.fillStyle = '#3f9a57'; for (const a of [.5, 2.4, 4.4]) { ell(c, x + Math.cos(a) * r, y + Math.sin(a) * r, r * .62, r * .3, a); c.fill(); }
    c.fillStyle = '#f0527f'; ell(c, x, y, r * .82, r * .82); c.fill(); c.fillStyle = '#ff93b1'; ell(c, x - r * .1, y - r * .12, r * .56, r * .56); c.fill();
    c.strokeStyle = '#d02c60'; c.lineWidth = r * .15; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r * .34, .4, 4.4); c.stroke();
  };
  function tray(u, dpr) { // เต็มถาด 9u, ช่องเริ่มที่ .5u
    const p = .5 * u, S = 9 * u, k = canvas((S + 2 * p) * dpr, (S + 2 * p) * dpr), c = k.getContext('2d'); c.scale(dpr, dpr); c.translate(p, p);
    c.fillStyle = 'rgba(60,5,20,.28)'; rr(c, -.03 * u, .2 * u, S + .06 * u, S + .06 * u, .75 * u); c.fill();
    rr(c, 0, 0, S, S, .72 * u); c.fillStyle = '#143f8c'; c.fill();
    rr(c, .02 * u, .01 * u, S - .04 * u, S - .07 * u, .7 * u); c.fillStyle = grad(c, 0, 0, S, S, '#3f77d6', '#2457b0'); c.fill();
    rr(c, .11 * u, .1 * u, S - .22 * u, S - .23 * u, .62 * u); c.fillStyle = grad(c, 0, 0, S, S, '#ffffff', '#f4f3ea'); c.fill();
    rr(c, .39 * u, .39 * u, S - .78 * u, S - .78 * u, .3 * u); c.fillStyle = '#c4d3d8'; c.fill();
    rr(c, .41 * u, .43 * u, S - .82 * u, S - .84 * u, .28 * u); c.fillStyle = '#eef4f2'; c.fill();
    for (let r = 0; r < 8; r++) for (let q = 0; q < 8; q++) { const x = (.5 + q) * u, y = (.5 + r) * u; rr(c, x + .035 * u, y + .035 * u, .93 * u, .93 * u, .16 * u); c.fillStyle = '#c9dadc'; c.fill(); rr(c, x + .035 * u, y + .075 * u, .93 * u, .89 * u, .15 * u); c.fillStyle = (r + q) % 2 ? '#dde9e9' : '#e4eeed'; c.fill(); }
    for (const [x, y] of [[.36, .36], [8.64, .36], [.36, 8.62], [8.64, 8.62]]) rose(c, x * u, y * u, .23 * u);
    return { img: k, pad: p, size: S + 2 * p };
  }
  function plate(r, dpr) {
    const p = r * .16, k = canvas((r + p) * 2 * dpr, (r + p) * 2 * dpr), c = k.getContext('2d'); c.scale(dpr, dpr); c.translate(r + p, r + p);
    c.fillStyle = 'rgba(60,5,20,.26)'; ell(c, 0, r * .09, r * 1.01, r * 1.01); c.fill();
    ell(c, 0, 0, r, r); c.fillStyle = '#2a5fbb'; c.fill();
    ell(c, 0, -r * .008, r * .955, r * .95); c.fillStyle = grad(c, -r, -r, r, r, '#ffffff', '#efeee4'); c.fill();
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .5; rose(c, Math.cos(a) * r * .855, Math.sin(a) * r * .855, r * .062); }
    ell(c, 0, 0, r * .75, r * .75); c.fillStyle = '#cbd8da'; c.fill(); ell(c, 0, r * .02, r * .74, r * .73); c.fillStyle = '#f1f5f2'; c.fill();
    return { img: k, pad: p, size: (r + p) * 2 };
  }

  // ---------- น้องเหมียววิเชียรมาศ: (0,0) = ขอบถาด, หัวกว้างราว 100 ----------
  function cat(c, o) {
    const { t, mood, lx, ly, blink, bob } = o, brown = '#5a3a31', deep = '#3f2620', cream = '#fbeed6';
    const worry = mood === 'worry', joy = mood === 'happy' || mood === 'eat', nap = mood === 'sleep';
    c.save(); c.translate(0, bob);
    c.fillStyle = grad(c, 0, -20, 0, 40, '#f2dfc0', '#d9bd96'); c.beginPath(); c.moveTo(-50, 44); c.quadraticCurveTo(-47, -8, 0, -10); c.quadraticCurveTo(47, -8, 50, 44); c.fill();
    c.save(); c.translate(44, 30); c.rotate(Math.sin(t * (joy ? 7 : 1.7)) * .1 + .1); c.strokeStyle = deep; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(-14, 8); c.bezierCurveTo(34, 2, -2, -46, 20, -68); c.bezierCurveTo(26, -74, 34, -70, 33, -62); c.stroke(); c.restore();
    const tilt = Math.sin(t * .9) * .025 + lx * .05; c.translate(0, -4); c.rotate(tilt);
    for (const s of [-1, 1]) { // หู
      c.save(); c.translate(s * 31, -64); c.rotate(s * (worry ? .62 : nap ? .34 : .1) + (mood === 'ready' ? Math.sin(t * 9 + s) * .05 : 0));
      c.fillStyle = deep; c.beginPath(); c.moveTo(-17, 15); c.quadraticCurveTo(-9 + s * 4, -23, s * 9, -30); c.quadraticCurveTo(15 + s * 5, -14, 18, 15); c.fill();
      c.fillStyle = '#c98274'; c.beginPath(); c.moveTo(-9, 11); c.quadraticCurveTo(-4 + s * 3, -13, s * 6, -19); c.quadraticCurveTo(8 + s * 3, -8, 10, 11); c.fill(); c.restore();
    }
    c.beginPath(); c.moveTo(-50, -36); c.bezierCurveTo(-51, -72, -24, -80, 0, -80); c.bezierCurveTo(24, -80, 51, -72, 50, -36); c.bezierCurveTo(48, -8, 24, 2, 0, 2); c.bezierCurveTo(-24, 2, -48, -8, -50, -36); c.closePath();
    c.fillStyle = grad(c, -30, -80, 30, 4, '#fffaf0', cream, '#ecd5b1'); c.fill();
    c.save(); c.clip(); const m = c.createRadialGradient(0, -22, 5, 0, -30, 40); m.addColorStop(0, brown); m.addColorStop(.5, '#7a5547'); m.addColorStop(1, 'rgba(190,150,120,0)'); c.fillStyle = m; c.save(); c.scale(1.12, 1); c.fillRect(-60, -80, 120, 90); c.restore(); c.restore();
    c.fillStyle = 'rgba(255,120,130,.38)'; ell(c, -36, -17, 8, 5); c.fill(); ell(c, 36, -17, 8, 5); c.fill();
    for (const s of [-1, 1]) { // ตา
      const x = s * 21, y = -38;
      if (joy || nap || blink > .85) {
        c.strokeStyle = deep; c.lineWidth = 4.6; c.lineCap = 'round'; c.beginPath();
        if (joy) c.arc(x, y + 4, 10, Math.PI * 1.12, Math.PI * 1.88); else c.arc(x, y - 5, 10, Math.PI * .15, Math.PI * .85); c.stroke();
      } else {
        const h = (worry ? 14.5 : 13) * (1 - blink); c.save(); ell(c, x, y, 13, h); c.fillStyle = '#fff'; c.fill(); c.clip();
        const px = x + lx * 3.6, py = y + ly * 3.4; ell(c, px, py, 11.2, 11.8); c.fillStyle = rad(c, px, py + 2, 13, '#9be4ff', '#3aa6ea', '#1b63b8'); c.fill();
        ell(c, px, py, worry ? 4 : 6.4, worry ? 5.5 : 8); c.fillStyle = '#16202e'; c.fill();
        c.fillStyle = '#fff'; ell(c, px - 3.6, py - 4.4, 3.2, 3.4); c.fill(); ell(c, px + 3.4, py + 3.6, 1.5, 1.6); c.fill(); c.restore();
        c.strokeStyle = deep; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, 13, h, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
      }
    }
    if (worry) { c.strokeStyle = deep; c.lineWidth = 3; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 29, -57); c.lineTo(s * 14, -61); c.stroke(); } c.fillStyle = '#7fd0f2'; c.beginPath(); c.moveTo(45, -66); c.quadraticCurveTo(53, -53, 45, -51); c.quadraticCurveTo(38, -53, 45, -66); c.fill(); }
    c.fillStyle = '#2b1613'; c.beginPath(); c.moveTo(-5.5, -24); c.quadraticCurveTo(0, -27, 5.5, -24); c.quadraticCurveTo(3, -18, 0, -17.5); c.quadraticCurveTo(-3, -18, -5.5, -24); c.fill();
    c.strokeStyle = '#2b1613'; c.lineWidth = 2.6; c.lineCap = 'round';
    if (mood === 'eat') { const g = 5 + Math.abs(Math.sin(t * 14)) * 6; ell(c, 0, -9, 8, g); c.fillStyle = '#7c1f2b'; c.fill(); c.fillStyle = '#ff8a98'; ell(c, 0, -9 + g * .45, 5, g * .4); c.fill(); }
    else if (joy || mood === 'ready') { c.beginPath(); c.moveTo(-10, -15); c.quadraticCurveTo(0, 5, 10, -15); c.quadraticCurveTo(0, -11, -10, -15); c.fillStyle = '#7c1f2b'; c.fill(); c.stroke(); c.fillStyle = '#ff8a98'; ell(c, 0, -8.6, 4.4, 3); c.fill(); }
    else if (worry) { c.beginPath(); c.arc(0, -7, 5.5, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
    else { c.beginPath(); c.arc(-5, -16, 5, .1, Math.PI * .85); c.stroke(); c.beginPath(); c.arc(5, -16, 5, Math.PI * .15, Math.PI * .95); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.5; for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { c.beginPath(); c.moveTo(s * 25, -17 + k * 4); c.quadraticCurveTo(s * 42, -19 + k * 7, s * 62, -16 + k * 10); c.stroke(); }
    c.save(); c.translate(-39, -70); c.rotate(-.35); for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * TAU / 5); c.fillStyle = grad(c, 0, 0, 0, -17, '#ffc62e', '#fffdf4', '#ffffff'); ell(c, 1, -9.5, 5.6, 9.2, .3); c.fill(); c.strokeStyle = 'rgba(200,140,60,.35)'; c.lineWidth = 1; c.stroke(); c.restore(); } c.restore();
    c.restore();
    c.fillStyle = '#e8455a'; c.beginPath(); c.moveTo(-29, 0); c.quadraticCurveTo(0, 13, 29, 0); c.lineTo(28, 8); c.quadraticCurveTo(0, 22, -28, 8); c.fill();
    c.fillStyle = grad(c, 0, 6, 0, 22, '#ffe27a', '#e79a12'); ell(c, 0, 14 + bob * .5, 7, 7); c.fill(); c.fillStyle = '#7a4a00'; ell(c, 0, 16 + bob * .5, 1.8, 1.8); c.fill();
  }
  function paw(c, x, y, s, rot = 0) { // อุ้งเท้าวางบนขอบถาด
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.fillStyle = 'rgba(30,20,40,.22)'; ell(c, 0, 5, 14, 11); c.fill();
    c.fillStyle = grad(c, 0, -14, 0, 12, '#77503f', '#4d2f27'); rr(c, -13, -16, 26, 28, 13); c.fill();
    c.strokeStyle = '#33201b'; c.lineWidth = 2; c.lineCap = 'round'; for (const q of [-4.4, 4.4]) { c.beginPath(); c.moveTo(q, 4); c.lineTo(q, 10); c.stroke(); } c.restore();
  }
  function arm(c, x0, y0, x1, y1, s) { // แขนเอื้อมลงมาหยิบขนม
    const a = Math.atan2(y1 - y0, x1 - x0); c.lineCap = 'round'; c.strokeStyle = 'rgba(30,20,40,.18)'; c.lineWidth = s * 1.05; c.beginPath(); c.moveTo(x0, y0 + s * .2); c.lineTo(x1, y1 + s * .2); c.stroke();
    c.strokeStyle = grad(c, x0, y0, x1, y1, '#f2dfc0', '#d6b48c', '#5a3a31'); c.lineWidth = s; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.save(); c.translate(x1, y1); c.rotate(a - TAU / 4); c.scale(s / 100, s / 100); c.fillStyle = '#5a3a31'; ell(c, 0, 0, 76, 70); c.fill();
    c.fillStyle = '#f29aa0'; ell(c, 0, 12, 30, 25); c.fill(); for (const [x, y] of [[-43, -14], [-17, -39], [17, -39], [43, -14]]) { ell(c, x, -y * .9, 13, 16); c.fill(); } c.restore();
  }

  // ---------- ลูกค้า ----------
  const eye = (c, x, y, r, joy) => { if (joy) { c.strokeStyle = '#2a1c1a'; c.lineWidth = r * .75; c.lineCap = 'round'; c.beginPath(); c.arc(x, y + r * .5, r * 1.15, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } else { c.fillStyle = '#2a1c1a'; ell(c, x, y, r, r * 1.15); c.fill(); c.fillStyle = '#fff'; ell(c, x - r * .3, y - r * .4, r * .36, r * .36); c.fill(); } };
  const ANIMAL = {
    elephant(c, joy) {
      for (const s of [-1, 1]) { c.fillStyle = '#7f99b4'; ell(c, 50 + s * 31, 47, 18, 24, s * .15); c.fill(); c.fillStyle = '#f0b6bf'; ell(c, 50 + s * 31, 49, 11, 16, s * .15); c.fill(); }
      c.fillStyle = grad(c, 30, 15, 70, 90, '#b3c8dc', '#86a1bb'); ell(c, 50, 47, 27, 29); c.fill();
      c.strokeStyle = '#94aec7'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(50, 58); c.bezierCurveTo(50, 80, 46, 92, joy ? 70 : 62, joy ? 76 : 86); c.stroke();
      c.strokeStyle = 'rgba(70,95,120,.4)'; c.lineWidth = 2; for (const y of [66, 73, 80]) { c.beginPath(); c.moveTo(43.5, y); c.lineTo(55, y + 1); c.stroke(); }
      c.fillStyle = '#fffbe9'; for (const s of [-1, 1]) { ell(c, 50 + s * 14, 68, 3.6, 8, -s * .35); c.fill(); }
      eye(c, 38, 45, 4, joy); eye(c, 62, 45, 4, joy);
    },
    dog(c, joy) {
      c.fillStyle = grad(c, 30, 15, 70, 90, '#f0b877', '#d08c45'); ell(c, 50, 52, 31, 32); c.fill();
      for (const s of [-1, 1]) { c.fillStyle = '#8a5229'; ell(c, 50 + s * 29, 42, 10, 22, -s * .3); c.fill(); }
      c.fillStyle = '#fff4e2'; ell(c, 50, 66, 19, 16); c.fill(); ell(c, 50, 38, 6, 16); c.fill();
      eye(c, 38, 48, 4.3, joy); eye(c, 62, 48, 4.3, joy); c.fillStyle = '#2a1c1a'; ell(c, 50, 58, 6.5, 4.6); c.fill();
      c.fillStyle = '#ff7f8e'; if (joy) { ell(c, 50, 76, 6, 9); c.fill(); } c.strokeStyle = '#2a1c1a'; c.lineWidth = 2.4; c.beginPath(); c.arc(44, 65, 6, .1, 2.6); c.stroke(); c.beginPath(); c.arc(56, 65, 6, .5, 3); c.stroke();
    },
    monkey(c, joy) {
      for (const s of [-1, 1]) { c.fillStyle = '#7d4d30'; ell(c, 50 + s * 32, 50, 12, 13); c.fill(); c.fillStyle = '#f4c9a0'; ell(c, 50 + s * 32, 50, 7, 8); c.fill(); }
      c.fillStyle = grad(c, 30, 15, 70, 90, '#a4683f', '#774527'); ell(c, 50, 50, 31, 33); c.fill(); c.beginPath(); c.moveTo(42, 20); c.quadraticCurveTo(47, 5, 58, 9); c.quadraticCurveTo(52, 13, 58, 21); c.fill();
      c.fillStyle = '#ffdcb8'; ell(c, 40, 47, 13, 14); c.fill(); ell(c, 60, 47, 13, 14); c.fill(); ell(c, 50, 67, 22, 15.5); c.fill();
      eye(c, 40, 48, 4.2, joy); eye(c, 60, 48, 4.2, joy); c.fillStyle = '#8c5236'; ell(c, 46.5, 60, 1.8, 2.2); c.fill(); ell(c, 53.5, 60, 1.8, 2.2); c.fill();
      c.strokeStyle = '#6b3320'; c.lineWidth = 3; c.beginPath(); c.arc(50, 63, 10, .35, Math.PI - .35); c.stroke();
    },
    chicken(c, joy) {
      c.fillStyle = '#ea3a47'; for (const [x, y] of [[38, 20], [50, 14], [62, 20]]) { ell(c, x, y, 8.5, 11); c.fill(); }
      c.fillStyle = grad(c, 30, 20, 70, 90, '#ffffff', '#f1e6d6'); ell(c, 50, 53, 32, 34); c.fill();
      c.fillStyle = 'rgba(255,130,140,.45)'; ell(c, 28, 60, 6, 4); c.fill(); ell(c, 72, 60, 6, 4); c.fill();
      c.fillStyle = '#ea3a47'; ell(c, 50, 77, 6.5, 10); c.fill(); eye(c, 36, 48, 4.4, joy); eye(c, 64, 48, 4.4, joy);
      c.fillStyle = '#ffb01f'; c.beginPath(); c.moveTo(38, 58); c.quadraticCurveTo(50, 47, 62, 58); c.quadraticCurveTo(50, 63, 38, 58); c.fill(); c.fillStyle = '#e08600'; c.beginPath(); c.moveTo(40, 59.5); c.quadraticCurveTo(50, 64, 60, 59.5); c.quadraticCurveTo(50, joy ? 76 : 70, 40, 59.5); c.fill();
    },
    buffalo(c, joy) {
      c.lineCap = 'round'; for (const s of [-1, 1]) { c.strokeStyle = '#e9dcc0'; c.lineWidth = 9; c.beginPath(); c.moveTo(50 + s * 19, 29); c.quadraticCurveTo(50 + s * 44, 30, 50 + s * 40, 9); c.stroke(); c.fillStyle = '#55505f'; ell(c, 50 + s * 35, 45, 12, 7, s * .25); c.fill(); }
      c.fillStyle = grad(c, 30, 20, 70, 90, '#827b91', '#57515f'); ell(c, 50, 48, 26, 27); c.fill(); ell(c, 50, 68, 22, 20); c.fill();
      c.fillStyle = '#e9b3b0'; ell(c, 50, 73, 21, 14); c.fill(); c.fillStyle = '#8a4f55'; ell(c, 42, 70, 3, 4); c.fill(); ell(c, 58, 70, 3, 4); c.fill();
      c.strokeStyle = '#8a4f55'; c.lineWidth = 2.6; c.beginPath(); c.arc(50, 73, 8, .35, Math.PI - .35); c.stroke(); c.fillStyle = '#3b3644'; ell(c, 50, 25, 11, 7); c.fill(); eye(c, 38, 48, 4.2, joy); eye(c, 62, 48, 4.2, joy);
    },
  };
  const WHO_BG = { elephant: '#ffd45e', dog: '#6fd0c4', monkey: '#ffb3c4', chicken: '#8fc7f2', buffalo: '#ffc58a' };
  const WHO_NAME = { elephant: 'พี่ช้าง', dog: 'เจ้าตูบ', monkey: 'ลิงจ๋อ', chicken: 'แม่ไก่', buffalo: 'ลุงควาย' };
  function customer(cv, kind, joy) {
    const px = cv.clientWidth * Math.min(3, devicePixelRatio || 1) || 160; cv.width = cv.height = px; const c = cv.getContext('2d'); c.scale(px / 100, px / 100);
    ell(c, 50, 50, 50, 50); c.fillStyle = WHO_BG[kind]; c.fill(); c.clip(); c.fillStyle = 'rgba(255,255,255,.35)'; ell(c, 50, 108, 46, 30); c.fill(); c.translate(6, 7); c.scale(.88, .88); ANIMAL[kind](c, joy);
  }

  // ---------- ฉากร้านขนม ----------
  function jar(c, x, y, s, t, spr) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(0,45,50,.22)'; ell(c, 6, 0, 46, 7); c.fill();
    rr(c, -40, -98, 80, 98, 18); c.fillStyle = 'rgba(235,255,252,.36)'; c.fill();
    c.save(); rr(c, -36, -94, 72, 90, 15); c.clip(); const R = seeded(t * 77 + 3); for (let k = 0; k < 15; k++) { c.save(); c.translate(-26 + (k % 3) * 26 + R() * 6 - 3, -16 - Math.floor(k / 3) * 17); c.rotate(R() * 1.6 - .8); c.drawImage(spr[t], -14.5, -14.5, 29, 29); c.restore(); } c.restore();
    rr(c, -40, -98, 80, 98, 18); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 3; c.stroke(); rr(c, -31, -88, 8, 66, 4); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
    rr(c, -34, -115, 68, 20, 8); c.fillStyle = grad(c, -34, 0, 34, 0, '#ffe08a', '#f2ae2b', '#c97f12'); c.fill(); ell(c, 0, -118, 9, 6); c.fillStyle = '#d8901a'; c.fill(); c.restore();
  }
  function scene(c, W, H, tableY, u, dark, spr, side, low) {
    const R = seeded(11), wall = dark ? ['#0f4f55', '#0b3d43'] : ['#35b5aa', '#219a92'];
    c.fillStyle = grad(c, 0, 0, 0, tableY, ...wall); c.fillRect(0, 0, W, tableY + 2);
    const pw = Math.max(54, Math.min(92, W / 9)); // ไม้กระดาน
    for (let x = W / 2 % pw - pw, i = 0; x < W; x += pw, i++) {
      c.fillStyle = `rgba(${R() > .5 ? '255,255,255' : '0,40,50'},${.02 + R() * .05})`; c.fillRect(x, 0, pw, tableY);
      c.fillStyle = dark ? 'rgba(0,20,25,.5)' : 'rgba(0,75,80,.34)'; c.fillRect(x, 0, 2.5, tableY); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x + 2.5, 0, 1.5, tableY);
      c.strokeStyle = 'rgba(0,60,65,.1)'; c.lineWidth = 1.3; for (let k = 0; k < 3; k++) { const gx = x + pw * (.2 + R() * .6), gy = R() * tableY; c.beginPath(); c.moveTo(gx, gy); c.quadraticCurveTo(gx + 5, gy + 40, gx, gy + 90); c.stroke(); }
    }
    if (side > 120) for (const s of [0, 1]) { // ชั้นวางโหลขนมสองข้าง
      const w = Math.min(side - 24, 330), x0 = s ? W - w - 12 : 12, sy = tableY - 12, k = Math.min(1, w / 280), n = Math.max(1, Math.floor(w / (96 * k)));
      for (const lift of low ? [0] : [0, 178 * k]) { const y = sy - lift; if (y < 200 * k) continue; if (lift) { c.fillStyle = 'rgba(0,50,55,.25)'; c.fillRect(x0, y + 12, w, 10); c.fillStyle = grad(c, 0, y, 0, y + 14, '#c98343', '#97562a'); rr(c, x0 - 6, y, w + 12, 14, 4); c.fill(); } for (let i = 0; i < n; i++) jar(c, x0 + w * (i + .5) / n, y + 1, k, (i + s * 3 + (lift ? 2 : 0)) % 7 + 1, spr); }
    }
    // กันสาดลายทาง
    const aw = Math.max(30, W / Math.round(W / 36)), ah = Math.max(14, Math.min(26, H * .024)); for (let x = 0, i = 0; x < W; x += aw, i++) { const col = i % 2 ? (dark ? '#d9c9b4' : '#fff6e6') : (dark ? '#a92f4d' : '#ee4a6d'); c.fillStyle = 'rgba(0,50,60,.2)'; c.beginPath(); c.rect(x, 0, aw, ah + 5); c.arc(x + aw / 2, ah + 5, aw / 2, 0, Math.PI); c.fill(); c.fillStyle = col; c.beginPath(); c.rect(x, 0, aw + .6, ah); c.arc(x + aw / 2, ah, aw / 2, 0, Math.PI); c.fill(); c.fillStyle = 'rgba(0,0,0,.07)'; c.fillRect(x, 0, aw + .6, 5); }
    // โต๊ะปูผ้าขาวม้า
    c.fillStyle = dark ? '#8c2338' : '#ec5263'; c.fillRect(0, tableY, W, H - tableY);
    c.save(); c.beginPath(); c.rect(0, tableY, W, H); c.clip(); const g = Math.max(44, u * 1.5), ox = (W / 2) % g;
    for (const [off, w, col] of [[0, .34, 'rgba(120,8,45,.2)'], [.44, .07, 'rgba(255,245,225,.4)'], [.56, .07, 'rgba(255,245,225,.4)'], [.72, .12, 'rgba(255,190,70,.24)']]) { c.fillStyle = col; for (let x = ox - g; x < W + g; x += g) c.fillRect(x + off * g, tableY, w * g, H); for (let y = tableY; y < H + g; y += g) c.fillRect(0, y + off * g, W, w * g); }
    c.restore(); c.fillStyle = grad(c, 0, tableY, 0, tableY + 26, 'rgba(70,0,25,.3)', 'rgba(70,0,25,0)'); c.fillRect(0, tableY, W, 26); c.fillStyle = dark ? '#d9c9b4' : '#fff3df'; c.fillRect(0, tableY - 3, W, 5);
    const v = c.createRadialGradient(W / 2, H * .48, Math.min(W, H) * .3, W / 2, H * .5, Math.max(W, H) * .78); v.addColorStop(0, dark ? 'rgba(255,196,110,.13)' : 'rgba(255,240,190,.17)'); v.addColorStop(1, dark ? 'rgba(5,8,25,.5)' : 'rgba(90,0,50,.16)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  }

  root.Art = { NAMES, CRUMB, WHO_NAME, sweetSprites, tray, plate, cat, paw, arm, customer, scene, canvas };
})(self);
