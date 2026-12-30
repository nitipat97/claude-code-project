// วาดนักสู้ด้วยโครงกระดูก: ท่า = มุมของแต่ละท่อน (0 ชี้ลง, 90 ชี้ไปข้างหน้า, 180 ชี้ขึ้น)
'use strict';
const INK = '#1a0a12', RAD = Math.PI / 180;
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

const BASE = { lean: 6, head: 2, bu: 12, bl: 138, fu: 48, fl: 116, bt: -12, bs: -38, ft: 35, fs: -8, dx: 0, dy: 0, rot: 0, air: 0, lie: 0, whip: 0 };
const PS = o => Object.assign({}, BASE, o);
const CR = { lean: 24, head: -12, ft: 88, fs: -18, bt: 42, bs: -70 };
const POSE = {
  idle: PS({}),
  crouch: PS(Object.assign({}, CR, { fu: 52, fl: 118 })),
  up: PS({ air: 1, lean: 8, ft: 72, fs: -30, bt: 14, bs: -58, fu: 70, fl: 120, bu: -30, bl: 40 }),
  fall: PS({ air: 1, lean: 12, ft: 44, fs: -22, bt: -8, bs: -56, fu: 100, fl: 130, bu: -70, bl: -20 }),
  dash: PS({ lean: 30, ft: 58, fs: -14, bt: -40, bs: -70, fu: 40, fl: 100, bu: -40, bl: 30 }),
  bdash: PS({ lean: -14, ft: 46, fs: 30, bt: 10, bs: -40, fu: 60, fl: 120 }),
  block: PS({ lean: -8, head: 8, fu: 62, fl: 168, bu: 50, bl: 162, ft: 28, fs: -4, bt: -22, bs: -40 }),
  cblock: PS(Object.assign({}, CR, { lean: 12, fu: 64, fl: 168, bu: 52, bl: 160 })),
  hit: PS({ lean: -24, head: -26, fu: 10, fl: 50, bu: -46, bl: -10, ft: 34, fs: 10, bt: -8, bs: -34, dx: -6 }),
  hit2: PS({ lean: 36, head: 22, fu: 34, fl: 70, bu: 10, bl: 50, ft: 30, fs: -20, bt: -16, bs: -40, dx: -6 }),
  tumble: PS({ air: 1, lean: -20, head: -20, rot: -58, fu: 120, fl: 140, bu: -90, bl: -60, ft: 40, fs: 10, bt: 0, bs: -40 }),
  down: PS({ lie: 1, lean: 0, head: -6, rot: -90, fu: 30, fl: 60, bu: -40, bl: -70, ft: 14, fs: -14, bt: -3, bs: -8 }),
  lose: PS(Object.assign({}, CR, { lean: 40, head: 30, fu: 10, fl: 20, bu: 0, bl: 10 })),
  dizzy: PS({ lean: 14, head: 20, fu: 14, fl: 24, bu: -10, bl: 6 }),
  jab0: PS({ lean: 2, fu: 14, fl: 134, bu: 20, bl: 130 }), jab1: PS({ lean: 18, fu: 90, fl: 92, bu: -14, bl: 112, dx: 6, ft: 42 }),
  kick0: PS({ lean: -4, ft: 82, fs: 6, bt: -4, bs: -14, fu: 30, fl: 120 }), kick1: PS({ lean: -26, head: 12, ft: 104, fs: 99, bt: -4, bs: -12, fu: 20, fl: 70, bu: -56, bl: -10, dx: 6 }),
  cjab0: PS(Object.assign({}, CR, { fu: 20, fl: 130 })), cjab1: PS(Object.assign({}, CR, { lean: 32, fu: 88, fl: 90, bu: 0, bl: 110 })),
  sweep0: PS(Object.assign({}, CR, { lean: 30, bu: -40, bl: 10 })), sweep1: PS({ lean: -14, head: 10, ft: 84, fs: 87, bt: 64, bs: -84, bu: -50, bl: -10, fu: 60, fl: 110, dx: 4 }),
  slide: PS({ lean: -46, head: 34, ft: 84, fs: 86, bt: 74, bs: 10, bu: -40, bl: -10, fu: 70, fl: 100 }),
  jp0: PS({ air: 1, lean: 6, fu: 150, fl: 170, ft: 60, fs: -40, bt: 10, bs: -60 }), jp1: PS({ air: 1, lean: 24, fu: 58, fl: 58, bu: -40, bl: 10, ft: 50, fs: -46, bt: 0, bs: -70 }),
  jk0: PS({ air: 1, lean: 0, ft: 90, fs: 0, bt: 40, bs: -60 }), jk1: PS({ air: 1, lean: -14, ft: 68, fs: 62, bt: 74, bs: -52, fu: 20, fl: 80, bu: -60, bl: -20 }),
  cast0: PS({ lean: -14, fu: -34, fl: 30, bu: -64, bl: -10, ft: 26, fs: -6, bt: -14, bs: -26 }), cast1: PS({ lean: 22, fu: 88, fl: 94, bu: 78, bl: 98, ft: 52, fs: -6, bt: -34, bs: -48, dx: 8 }),
  upper0: PS(Object.assign({}, CR, { lean: 34, fu: -10, fl: 50 })), upper1: PS({ air: 1, lean: -6, head: -20, fu: 172, fl: 180, bu: -24, bl: 20, ft: 58, fs: -40, bt: -8, bs: -22 }),
  spin: PS({ air: 1, lean: 0, fu: 98, fl: 92, bu: -98, bl: -92, ft: 40, fs: -70, bt: -4, bs: -8, whip: .55 }),
  flip: PS({ air: 1, lean: -30, ft: 150, fs: 160, bt: 20, bs: -30, fu: -20, fl: 10, bu: -70, bl: -50 }),
  head: PS({ air: 1, lean: 40, head: 24, fu: -50, fl: -30, bu: -60, bl: -40, ft: 10, fs: -40, bt: -20, bs: -50 }),
  rush0: PS({ lean: 26, fu: -20, fl: 60, bu: -50, bl: 0, ft: 50, fs: -26, bt: -20, bs: -60 }), rush1: PS({ lean: 34, fu: 92, fl: 90, bu: -56, bl: -10, ft: 62, fs: -12, bt: -48, bs: -66, dx: 8 }),
  rush2: PS({ lean: 30, fu: 20, fl: 128, bu: 84, bl: 92, ft: 40, fs: -30, bt: -34, bs: -60, dx: 8 }),
  slam0: PS({ lean: -20, head: -10, fu: 160, fl: 190, bu: 150, bl: 186, ft: 30, fs: 4, bt: -14, bs: -26 }), slam1: PS(Object.assign({}, CR, { lean: 42, fu: 56, fl: 34, bu: 44, bl: 28 })),
  grab: PS({ lean: 26, fu: 84, fl: 102, bu: 76, bl: 104, ft: 54, fs: -6, bt: -30, bs: -48 }), toss: PS({ lean: -26, head: -10, fu: 150, fl: 178, bu: 140, bl: 172, ft: 26, fs: 6, bt: -16, bs: -24 }),
  whip0: PS({ lean: -16, fu: 150, fl: 210, bu: -20, bl: 60, whip: .1 }), whip1: PS({ lean: 20, fu: 92, fl: 90, bu: -50, bl: -20, ft: 50, fs: -6, bt: -30, bs: -46, whip: 1 }),
  win_phloeng: PS({ lean: -4, fu: 60, fl: 160, bu: -30, bl: 40, ft: 14, fs: 2, bt: -14, bs: -10 }),
  win_mali: PS({ lean: -6, head: 8, fu: 120, fl: 170, bu: -70, bl: -150, ft: 60, fs: -40, bt: -2, bs: -6, whip: .2 }),
  win_thong: PS({ lean: -8, fu: 26, fl: 128, bu: -26, bl: 60, ft: 20, fs: 6, bt: -20, bs: -10 }),
  win_tuk: PS({ lean: -10, fu: 160, fl: 176, bu: 150, bl: 184, ft: 40, fs: -30, bt: -8, bs: -12 }),
  win_nam: PS({ lean: 0, fu: 20, fl: 100, bu: -14, bl: -4, ft: 10, fs: 0, bt: -10, bs: -8 }),
  win_ngao: PS({ lean: 16, head: 10, fu: 80, fl: 150, bu: -30, bl: -60, ft: 16, fs: 0, bt: -10, bs: -20 }),
  win_rahu: PS({ lean: -14, head: -14, fu: 110, fl: 160, bu: -80, bl: -140 }),
};
// ท่ายืนเฉพาะตัว
const STANCE = { phloeng: {}, mali: { lean: 2, fu: 62, fl: 128, bu: -50, bl: -110, ft: 26, fs: -10, bt: -10, bs: -30 }, thong: { lean: 8, fu: 14, fl: 96, bu: -20, bl: 70 }, tuk: { lean: 16, fu: 34, fl: 108, bu: -40, bl: 40, ft: 46, fs: -16 }, nam: { lean: 2, fu: 34, fl: 104, bu: -14, bl: 20, ft: 24, fs: -4, bt: -12, bs: -26 }, ngao: { lean: 18, fu: 50, fl: 118, bu: -30, bl: -70 }, rahu: { lean: 10, fu: 26, fl: 112, bu: -50, bl: 30 } };
const PK = Object.keys(BASE);
const mixPose = (a, b, k) => { const o = {}; for (const i of PK) o[i] = lerp(a[i], b[i], k); return o; };

// ---------- เครื่องมือวาด ----------
const p2 = {}, P2 = d => p2[d] || (p2[d] = new Path2D(d));
const part = (c, d, col, lw = 5) => { const p = P2(d); c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(p); c.fillStyle = col; c.fill(p); };
const fil = (c, d, col) => { c.fillStyle = col; c.fill(P2(d)); };
const lin = (c, d, col = INK, lw = 2) => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(P2(d)); };
const within = (c, d, fn) => { c.save(); c.clip(P2(d)); fn(); c.restore(); };
const dot = (c, x, y, r, col, lw = 0) => { c.beginPath(); c.arc(x, y, r, 0, 7); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } c.fillStyle = col; c.fill(); };
const SH = 'rgba(38,4,44,.3)', LI = 'rgba(255,244,214,.36)';

function seg(c, x1, y1, x2, y2, w1, w2, bul) { // ท่อนแขนขาเรียว ๆ มีกล้าม
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1), m = Math.max(w1, w2) + bul;
  c.beginPath(); const s = Math.sin(a), k = Math.cos(a), X = (u, v) => x1 + u * k - v * s, Y = (u, v) => y1 + u * s + v * k;
  c.arc(x1, y1, w1, a + Math.PI / 2, a + Math.PI * 1.5); c.quadraticCurveTo(X(L * .38, -m), Y(L * .38, -m), X(L, -w2), Y(L, -w2));
  c.arc(x2, y2, w2, a - Math.PI / 2, a + Math.PI / 2); c.quadraticCurveTo(X(L * .38, m), Y(L * .38, m), X(0, w1), Y(0, w1)); c.closePath(); return a;
}
function limb(c, j, w, cols, bul = [2, 2]) { // j = 3 ข้อต่อ, w = ความกว้าง 3 จุด
  c.lineWidth = 5; c.strokeStyle = INK; c.lineJoin = 'round';
  for (let i = 0; i < 2; i++) { seg(c, j[i][0], j[i][1], j[i + 1][0], j[i + 1][1], w[i], w[i + 1], bul[i]); c.stroke(); }
  for (let i = 0; i < 2; i++) {
    const [x1, y1] = j[i], [x2, y2] = j[i + 1], a = seg(c, x1, y1, x2, y2, w[i], w[i + 1], bul[i]);
    c.fillStyle = cols[i]; c.fill(); c.save(); c.clip(); c.translate(x1, y1); c.rotate(a); const L = Math.hypot(x2 - x1, y2 - y1), up = Math.sin(a) < -.6 ? -1 : 1;
    c.fillStyle = SH; c.beginPath(); c.ellipse(L * .5, up * w[i] * 1.12, L * .8, w[i] * .95, 0, 0, 7); c.fill();
    c.fillStyle = LI; c.beginPath(); c.ellipse(L * .42, -up * w[i] * .62, L * .26, w[i] * .15, 0, 0, 7); c.fill(); c.restore();
  }
}
const fist = (c, x, y, a, r, col) => { c.save(); c.translate(x, y); c.rotate(-a * RAD + Math.PI / 2); c.scale(r / 8, r / 8); part(c, 'M-6,-6 C-1,-9 8,-9 10,-4 C12,1 10,7 4,8 C-2,9 -7,7 -7,1Z', col); lin(c, 'M9,-3 L4,-2 M10,1 L4,2 M9,5 L4,5', 'rgba(26,10,18,.55)', 1.4); lin(c, 'M-3,-6 C1,-4 4,-5 6,-7', 'rgba(26,10,18,.55)', 1.4); c.restore(); };
const shoe = 'M-7,-7 L6,-8 C10,-3 21,-1 21,6 L21,9 L-9,9 C-11,3 -9,-2 -7,-7Z';

// ใบหน้าเฉียงขวา ใช้ร่วมกัน จุดกำเนิด = คอ
const FACE = 'M-13,-22 C-15,-40 15,-43 18.5,-26 C19.5,-22 18.5,-20 19,-17 C20,-10 17,-5 11,0 C7,3 3,2 -1,-2 C-8,-6 -12,-12 -13,-22Z';
function face(c, skin, e, o = {}) {
  part(c, FACE, skin); within(c, FACE, () => { fil(c, 'M-16,-40 L-2,-40 C-9,-26 -8,-10 6,4 L-16,6Z', SH); });
  part(c, 'M-10,-22 C-15,-24 -16,-15 -11,-13Z', skin, 3.4);
  const br = o.brow || INK, w = o.bw || 2.6;
  if (e.hurt) { lin(c, 'M1,-20 L7,-17 L1,-15 M17,-20 L12.5,-17.5 L17,-15', INK, 2); lin(c, 'M6,-5 Q10,-8 13,-5', INK, 2.2); }
  else {
    if (!o.noeye) {
      fil(c, 'M.5,-18.5 Q4,-22.5 8.6,-18.2 Q5,-14.6 1.5,-16.4Z', '#fffaf0'); fil(c, 'M12,-18.2 Q14.6,-22 17.4,-18.6 Q15,-14.8 12.4,-16.4Z', '#fffaf0');
      dot(c, 5.4, -18.1, 2.1, o.iris || '#3a1a10'); dot(c, 14.9, -18.2, 1.9, o.iris || '#3a1a10'); dot(c, 6, -18.8, .7, '#fff'); dot(c, 15.4, -18.9, .6, '#fff');
      lin(c, o.lash ? 'M-1,-19.5 Q4,-23.4 9,-18.6 M11.6,-18.8 Q14.8,-23 18,-18.8' : 'M.4,-19 Q4,-22.6 8.8,-18.6 M11.8,-18.6 Q14.6,-22 17.6,-18.8', INK, o.lash ? 2.2 : 1.6);
    }
    if (!o.nobrow) lin(c, e.shout ? 'M-1,-26 L8.4,-21.6 M12,-21.8 L18,-25' : 'M-1,-24.6 L8.4,-22.6 M12,-22.8 L18,-24.2', br, w);
    if (e.shout) { part(c, 'M5,-8 Q10,-9 14.4,-8 Q13,-1.4 9,-1.6 Q6,-2 5,-8Z', '#7a1526', 2); fil(c, 'M6,-7.6 L13.6,-7.6 L13,-6 L6.6,-6Z', '#fff'); }
    else if (o.lips) { fil(c, 'M6,-6.4 Q9.6,-8.6 13,-6.4 Q9.8,-3 6,-6.4Z', o.lips); }
    else lin(c, e.smile ? 'M5.4,-7 Q9,-3 13.6,-7' : 'M6,-5.6 L12.8,-6.2', INK, 1.9);
  }
  lin(c, 'M11.4,-16.6 L13.4,-11.4 L10.6,-10.6', 'rgba(90,30,20,.7)', 1.6);
}
const sway = (e, k = 1, p = 0) => Math.sin(e.t * .07 + p) * 2.4 * k - clamp(e.vx, -12, 12) * 1.5 * k;

// ---------- หน้าตาของแต่ละคน ----------
const LOOK = {
  phloeng: {
    b: { th: 46, sh: 46, to: 57, ua: 31, la: 31, sw: 17, lw: [13, 10, 7], aw: [10, 8, 6.5], fr: 9, neck: 7 },
    legs: p => [p.dark, p.dark], arms: p => [p.sub, p.skin], shoeCol: () => '#241318',
    back(c, p, e) { const s = sway(e); lin(c, `M-14,-14 C-22,-8 -26,${2 + s * .3} ${-34 - s},${8 + s} M-14,-13 C-20,-2 -24,6 ${-28 - s},${18 + s}`, INK, 7); lin(c, `M-14,-14 C-22,-8 -26,${2 + s * .3} ${-34 - s},${8 + s} M-14,-13 C-20,-2 -24,6 ${-28 - s},${18 + s}`, p.main, 4); },
    torso(c, p) {
      const t = 'M-15,4 C-19,-18 -25,-34 -22,-52 C-18,-61 -8,-62 0,-62 C10,-62 19,-60 22,-51 C24,-34 17,-18 14,4Z'; part(c, t, p.sub);
      const a = 'M-9,-44 C-2,-40 10,-41 17,-46 C20,-30 17,-14 16,6 L-14,6 C-17,-10 -15,-30 -9,-44Z'; part(c, a, p.main, 3);
      within(c, t, () => { fil(c, 'M-30,-70 L-10,-70 C-18,-40 -12,-14 -6,8 L-30,8Z', SH); }); lin(c, 'M-9,-44 L-6,-61 M17,-46 L10,-61', p.main, 4); part(c, 'M-4,-24 L12,-25 L11,-11 C7,-8 0,-8 -3,-11Z', p.main, 2.4); lin(c, 'M-4,-21 L12,-22', p.acc, 2);
    },
    pelvis(c, p, e, J) { const s = sway(e, .6), k = clamp((J.fk[0] + J.bk[0]) * .3, -14, 22); part(c, `M-14,-4 L16,-4 C20,10 ${20 + k + s},24 ${18 + k + s},38 L${-10 + k + s},40 C-14,24 -17,10 -14,-4Z`, p.main); part(c, 'M-17,-6 L17,-7 L18,2 L-17,3Z', p.sub, 3); for (let i = -14; i < 16; i += 8) fil(c, `M${i},-6 h4 v8 h-4Z`, '#c22a35'); },
    head(c, p, e) {
      part(c, 'M-14,-20 C-20,-30 -14,-44 0,-44 C12,-46 21,-38 19,-28 L8,-32 L-8,-26 L-11,-14Z', p.hair); face(c, p.skin, e, { bw: 3.6, brow: p.hair });
      part(c, 'M-15,-24 C-20,-34 -20,-42 -10,-44 L-14,-52 L-2,-46 L4,-56 L8,-46 L18,-50 L17,-42 L25,-38 L19,-33 C10,-36 0,-34 -9,-28Z', p.hair, 4); lin(c, 'M-6,-42 L2,-40 M6,-43 L12,-40', p.main, 2);
      const b = 'M-15,-27 C-4,-35 10,-36 20,-31 L19.4,-25 C8,-29 -4,-28 -14,-20Z'; part(c, b, '#fff4e2', 3); within(c, b, () => { for (let i = -16; i < 22; i += 7) fil(c, `M${i},-40 h3.4 v24 h-3.4Z`, '#d3303c'); }); lin(c, 'M-2,-12 L2,-8', 'rgba(150,40,30,.8)', 2); lin(c, 'M7,-1.6 L11,-2', p.hair, 2.6);
    },
    fprop(c, p) { lin(c, 'M-10,0 L26,0', INK, 7); lin(c, 'M-10,0 L26,0', '#a8683a', 3.6); part(c, 'M25,-5 L42,-10 C47,-4 47,4 42,10 L25,5Z', '#dfe5ea', 4); lin(c, 'M31,-5 L38,-7', '#fff', 2); },
    bprop(c, p, e) { part(c, 'M-4,-3 L16,-4 L16,4 L-4,3Z', '#a8683a', 4); dot(c, 36, 0, 23, '#3a3038', 5); dot(c, 36, 0, 18, '#201820'); c.save(); c.beginPath(); c.arc(36, 0, 23, 0, 7); c.clip(); dot(c, 45, 10, 22, 'rgba(255,140,60,.22)'); c.restore(); if (e.glow) flameAt(c, 38, -6, 22, e.t); },
  },
  mali: {
    b: { th: 46, sh: 47, to: 52, ua: 30, la: 30, sw: 13, lw: [15, 11, 5.5], aw: [6.6, 5.6, 4.4], fr: 7, neck: 5 },
    legs: p => [p.dark, p.skin], arms: p => [p.skin, p.skin], shoeCol: p => p.skin, bul: [4, 1],
    back(c, p, e) { const s = sway(e, 1.5); part(c, `M-12,-46 C-22,-30 ${-32 - s * 1.5},-16 ${-44 - s * 2},${12 + s} L${-28 - s * 2},${18 + s} C-22,-8 -12,-22 -4,-36Z`, p.main, 4); },
    torso(c, p) {
      const t = 'M-14,4 C-12,-8 -13,-18 -17,-30 C-20,-44 -16,-54 -6,-56 L8,-56 C17,-54 20,-44 18,-32 C15,-20 12,-8 14,4Z'; part(c, t, p.sub);
      within(c, t, () => { fil(c, 'M-24,-62 L4,-62 C12,-46 18,-30 20,-14 L10,0 C-4,-14 -14,-28 -24,-40Z', p.main); lin(c, 'M2,-60 C10,-46 16,-30 19,-14', p.acc, 3); fil(c, 'M-30,-70 L-9,-70 C-18,-40 -8,-14 -8,8 L-30,8Z', SH); lin(c, 'M0,-32 Q8,-26 17,-33', 'rgba(90,20,60,.45)', 2); });
      lin(c, 'M-6,-55 Q2,-49 9,-55', p.acc, 3.4);
    },
    pelvis(c, p) { part(c, 'M-15,-6 C-22,2 -22,14 -16,20 L17,20 C23,12 21,0 14,-6Z', p.dark); part(c, 'M-15,-7 L15,-8 L16,1 L-16,2Z', p.acc, 3); part(c, 'M4,0 C10,8 10,18 6,28 C1,20 0,8 0,0Z', p.main, 3); },
    head(c, p, e) {
      part(c, 'M-13,-16 C-20,-32 -10,-46 2,-45 C14,-46 21,-36 19,-26 L10,-31 L-6,-26 L-9,-12Z', p.hair); dot(c, -11, -46, 11, p.hair, 5); lin(c, 'M-17,-50 Q-12,-54 -6,-51', '#6a3a50', 2);
      for (let i = 0; i < 7; i++) { const a = 2.5 + i * .5; dot(c, -10 + Math.cos(a) * 12, -42 - Math.sin(a) * 6 + 4, 3.4, '#fffdf4', 2.4); } dot(c, -1, -44, 4.6, p.acc, 2.6); dot(c, -1, -44, 1.8, '#e0802a');
      face(c, p.skin, e, { lash: 1, lips: '#c92a4e', bw: 1.8, brow: p.hair }); fil(c, 'M-12,-20 C-14,-36 2,-42 18,-30 C8,-32 -2,-30 -8,-14Z', p.hair); lin(c, 'M-6,-34 Q2,-39 10,-36', '#6a3a50', 2); dot(c, -11, -10, 2.6, p.acc, 2);
    },
    fprop(c, p, e, po) { // มาลัยยาวที่ใช้แทนแส้
      const n = 15, w = po.whip, L = 60 + w * 190, pts = []; for (let i = 0; i <= n; i++) { const u = i / n; pts.push([6 + u * L * lerp(.3, 1, w), lerp(Math.sin(u * 3 + e.t * .06) * 8 + u * 52, Math.sin(u * 9 + e.t * .5) * 7 * u, clamp(w * 1.3, 0, 1))]); }
      const a = e.ang; pts.forEach((q, i) => { let [x, y] = q; if (w < .7) { const s = Math.sin(a), k = Math.cos(a), f = 1 - w / .7; const X = x * k + y * s, Y = -x * s + y * k; x = lerp(x, X, f); y = lerp(y, Y, f); } dot(c, x, y, i === n ? 8 : 4.6, i === n ? p.main : i % 4 === 3 ? p.acc : '#fffdf4', 3); });
    },
  },
  thong: {
    b: { th: 38, sh: 38, to: 60, ua: 34, la: 32, sw: 25, lw: [21, 15, 11], aw: [17, 14, 11], fr: 14, neck: 9, sx: .62 },
    legs: p => [p.dark, p.dark], arms: p => [p.skin, p.skin], shoeCol: p => p.skin, bul: [3, 3],
    back(c, p, e) { c.save(); c.translate(-30, -46); c.rotate(-.22 + sway(e, .01)); bell(c, 0, 0, .62, p.main, p.sub); c.restore(); },
    torso(c, p) {
      const t = 'M-26,6 C-34,-12 -36,-34 -32,-54 C-26,-66 -12,-68 0,-68 C14,-68 28,-64 32,-52 C37,-34 38,-12 28,6Z'; part(c, t, p.skin);
      within(c, t, () => { fil(c, 'M-44,-74 L-14,-74 C-26,-40 -22,-10 -8,10 L-44,10Z', SH); lin(c, 'M-10,-38 Q4,-30 14,-38 Q22,-32 30,-38 M10,-24 L11,-4', 'rgba(70,20,20,.5)', 2.6); dot(c, 11, -8, 2.4, 'rgba(70,20,20,.6)'); fil(c, 'M4,-20 Q22,-26 32,-14 Q24,-18 8,-14Z', LI); lin(c, 'M-34,-58 L30,-8 M30,-60 L-28,-6', INK, 10); lin(c, 'M-34,-58 L30,-8 M30,-60 L-28,-6', '#e6cf9a', 6); lin(c, 'M-30,-52 l4,-4 M-18,-44 l4,-4 M-6,-35 l4,-4 M8,-26 l4,-4 M20,-17 l4,-4', '#9a7a48', 1.6); });
      dot(c, 1, -32, 8, p.main, 4); dot(c, -1, -34, 3, p.acc);
    },
    pelvis(c, p) { part(c, 'M-27,-6 C-32,6 -28,18 -20,22 L22,22 C32,14 33,2 28,-6Z', p.dark); part(c, 'M-28,-8 L29,-9 L30,3 L-29,4Z', p.acc, 4); part(c, 'M8,2 L22,2 L25,30 L12,28Z', p.acc, 3.4); },
    head(c, p, e) {
      c.save(); c.scale(1.12, 1.1); face(c, p.skin, e, { bw: 5, brow: p.hair }); fil(c, 'M-11,-30 C-6,-41 8,-42 14,-36 C6,-38 -4,-36 -11,-30Z', LI);
      part(c, 'M9.6,-10 C2,-12 -4,-8 -6,0 C-2,-3 2,-3 9.6,-5.6 C14,-3.6 18,-4 22,-1 C22,-8 16,-12 9.6,-10Z', p.hair, 3); dot(c, -4, -43, 6, p.hair, 4); part(c, 'M-10,-39 L3,-42 L3,-38 L-9,-35Z', p.main, 2.4); c.restore();
    },
    cuff: p => p.main,
  },
  tuk: {
    b: { th: 43, sh: 42, to: 49, ua: 28, la: 29, sw: 14, lw: [13, 10, 8], aw: [8, 6.6, 5.4], fr: 8, neck: 5.5, foot: 7 },
    legs: p => [p.sub, p.sub], arms: p => [p.main, p.skin], shoeCol: () => '#fff6e4', bul: [3, 1],
    torso(c, p) {
      const t = 'M-13,4 C-13,-8 -14,-18 -18,-30 C-21,-42 -18,-51 -8,-53 L9,-53 C18,-51 21,-42 19,-31 C15,-18 13,-8 13,4Z'; part(c, t, '#2a2430');
      const j = 'M-19,-20 C-22,-36 -20,-50 -8,-54 L0,-54 C-5,-42 -5,-30 -3,-18Z', k = 'M20,-20 C22,-36 20,-50 9,-54 L6,-54 C11,-42 12,-30 11,-18Z'; part(c, j, p.main, 4); part(c, k, p.main, 4); lin(c, 'M-20,-31 L-5,-30 M12,-30 L20,-31', p.sub, 4);
      within(c, j, () => fil(c, 'M-30,-60 L-12,-60 L-13,-10 L-30,-10Z', SH)); fil(c, 'M-13,-14 C-6,-11 6,-11 14,-14 L13,2 L-13,2Z', p.skin); fil(c, 'M-14,-15 L-6,-13 L-6,4 L-14,4Z', SH);
    },
    pelvis(c, p, e) { const s = sway(e, .7); part(c, 'M-15,-5 C-18,4 -17,14 -13,18 L15,18 C19,12 18,2 14,-5Z', p.sub); part(c, `M-12,-4 C-20,4 ${-22 - s},14 ${-20 - s},30 L${-12 - s},30 C-10,16 -6,6 -4,-2Z`, p.sub, 3.4); part(c, 'M-15,-7 L15,-8 L15,0 L-15,1Z', p.acc, 3); },
    head(c, p, e) {
      const s = sway(e, .5); part(c, `M-14,-10 C-${24 + s},-14 -24,-44 0,-46 C16,-47 22,-36 19,-25 L4,-30 L-4,-10 C${-8 - s},-4 ${-18 - s},-2 ${-20 - s},-6Z`, p.hair); face(c, p.skin, e, { bw: 2.8, brow: '#7a2416', lash: 1, iris: '#1f6fd6' });
      part(c, 'M-12,-20 C-14,-38 4,-46 20,-32 L15,-24 L10,-32 L4,-24 L0,-32 L-7,-14Z', p.hair, 3); lin(c, 'M-8,-36 Q0,-42 9,-39', '#ffd0a0', 2.2);
      part(c, 'M-15,-35 C-4,-41 10,-42 20,-36 L20,-31 C10,-36 -4,-35 -15,-29Z', '#2a2430', 2.6); part(c, 'M-1,-41 C6,-44 11,-41 11,-37 C10,-32 0,-31 -2,-35Z M12,-41 C18,-41 22,-37 21,-34 C18,-31 13,-33 12,-37Z', '#8fe0f2', 3); lin(c, 'M2,-39 L6,-40', '#fff', 1.8); fil(c, 'M3,-13 l4,-1 l0,3 l-4,1Z', '#fff4e2');
    },
    fprop(c, p, e) { part(c, 'M-28,-9 L8,-11 L10,11 L-28,8Z', '#cfd8de', 4); lin(c, 'M-18,-9 L-18,8 M-6,-10 L-6,9', '#76838c', 3); lin(c, 'M-24,-5 L4,-7', '#fff', 2.4); part(c, 'M8,-13 L18,-14 L18,14 L8,13Z', '#8c98a0', 4); if (e.glow) flameAt(c, 20, 0, 18, e.t, -Math.PI / 2); },
    foot(c, p, e) { for (const x of [-4, 14]) { dot(c, x, 12, 6.4, '#2a2430', 3); dot(c, x, 12, 2.6, p.acc); } },
  },
  nam: {
    b: { th: 48, sh: 48, to: 55, ua: 31, la: 32, sw: 14, lw: [13, 11, 9], aw: [9, 8, 5], fr: 7.4, neck: 5.5 },
    legs: p => [p.dark, p.sub], arms: p => [p.sub, p.sub], shoeCol: p => p.sub, bul: [3, 0],
    back(c, p, e) { const s = sway(e, 1.2); lin(c, `M-10,-62 C-24,-48 ${-24 - s},-26 ${-30 - s * 2},${4 + s}`, INK, 14); lin(c, `M-10,-62 C-24,-48 ${-24 - s},-26 ${-30 - s * 2},${4 + s}`, p.hair, 9); for (let i = 0; i < 4; i++) dot(c, -21 - i * 2 - s * i * .5, -44 + i * 13, 5.4, '#3a2c44'); dot(c, -30 - s * 2, 4 + s, 5, p.main, 3); },
    torso(c, p) {
      const t = 'M-15,4 C-14,-10 -15,-20 -18,-32 C-21,-46 -17,-57 -7,-59 L9,-59 C18,-57 21,-46 19,-34 C16,-20 14,-10 15,4Z'; part(c, t, p.sub);
      const a = 'M-8,-46 L15,-47 C20,-32 16,-14 18,6 L-15,6 C-15,-12 -15,-30 -8,-46Z'; part(c, a, p.main, 3); within(c, a, () => { fil(c, 'M-30,-60 L-6,-60 C-12,-30 -8,-10 -4,10 L-30,10Z', SH); fil(c, 'M10,-50 L16,-50 L17,6 L12,6Z', LI); }); lin(c, 'M-8,-46 L-4,-59 M15,-47 L10,-59', p.main, 4); lin(c, 'M-2,-34 Q7,-28 15,-35', 'rgba(10,30,60,.4)', 2);
    },
    pelvis(c, p, e, J) { const s = sway(e, .5), k = clamp((J.fk[0] + J.bk[0]) * .34, -16, 24); part(c, `M-15,-6 L18,-6 C24,16 ${24 + k + s},36 ${22 + k + s},58 L${-18 + k + s},60 C-20,34 -20,14 -15,-6Z`, p.main); fil(c, `M-14,-4 L-4,-4 C-8,20 ${-8 + k + s},40 ${-6 + k + s},58 L${-17 + k + s},58 C-19,34 -19,14 -14,-4Z`, SH); part(c, 'M-16,-7 L18,-8 L18,0 L-16,1Z', p.dark, 3); },
    head(c, p, e) {
      part(c, 'M-13,-6 C-19,-22 -12,-40 2,-41 C14,-42 20,-34 18,-24 L6,-28 L-5,-8Z', p.hair); face(c, p.skin, e, { lash: 1, bw: 2.2, brow: p.hair, iris: '#1a6f96', lips: '#b04a52' }); fil(c, 'M-12,-18 C-12,-32 4,-36 18,-27 L15,-23 C8,-28 -2,-26 -8,-10Z', p.hair);
      const h = 'M-40,-22 C-26,-32 -12,-46 2,-59 C16,-48 30,-38 44,-30 C30,-24 -20,-18 -40,-22Z'; part(c, h, '#ecc777'); within(c, h, () => { fil(c, 'M-44,-20 L2,-60 L-8,-18Z', 'rgba(120,60,20,.32)'); lin(c, 'M2,-59 L-24,-20 M2,-59 L-8,-20 M2,-59 L10,-20 M2,-59 L26,-22 M-28,-31 Q4,-40 32,-36 M-16,-43 Q2,-49 18,-46', 'rgba(130,74,24,.6)', 1.6); }); lin(c, 'M-10,-16 C-8,-4 0,3 5,4 M18,-22 C18,-8 12,2 6,4', p.main, 2);
    },
    fprop(c, p) { lin(c, 'M-8,0 L20,0', INK, 9); lin(c, 'M-8,0 L20,0', '#a8683a', 5); lin(c, 'M20,0 C34,-2 48,-10 46,-24 C44,-32 36,-33 33,-28', INK, 8); lin(c, 'M20,0 C34,-2 48,-10 46,-24 C44,-32 36,-33 33,-28', '#e6f2f7', 4); },
  },
  ngao: {
    b: { th: 43, sh: 44, to: 55, ua: 32, la: 33, sw: 14, lw: [10, 8, 5.5], aw: [7, 6, 4.6], fr: 7.6, neck: 5 },
    legs: p => [p.skin, p.skin], arms: p => [p.dark, p.skin], shoeCol: p => p.skin, bul: [1, 3],
    back(c, p, e) { const s = sway(e, 1.3); part(c, `M-14,-52 C-20,-24 ${-28 - s},-6 ${-34 - s * 2},${22 + s} L${-10 - s},${14 + s * .5} C-8,-8 -6,-28 0,-46Z`, p.dark, 4); },
    torso(c, p) {
      const t = 'M-13,4 C-13,-10 -15,-22 -18,-34 C-20,-48 -15,-57 -5,-59 L8,-59 C17,-57 20,-47 18,-34 C15,-20 13,-8 14,4Z'; part(c, t, p.skin); within(c, t, () => { lin(c, 'M0,-34 L8,-32 L16,-35 M2,-25 L14,-26 M3,-18 L13,-19 M8,-50 L8,-4', 'rgba(70,20,20,.4)', 1.8); });
      const a = 'M-14,6 C-14,-10 -16,-22 -19,-34 C-21,-48 -16,-58 -5,-60 C0,-44 1,-18 -2,6Z'; part(c, a, p.dark, 4); part(c, 'M8,-60 C18,-58 21,-47 19,-34 C16,-20 15,-8 16,5 L11,5 C12,-18 13,-40 8,-60Z', p.dark, 4); lin(c, 'M-5,-57 C2,-40 3,-34 5,-30 C8,-38 9,-48 8,-57', p.acc, 2.4); dot(c, 5, -27, 4.4, p.acc, 2.6);
    },
    pelvis(c, p, e, J) {
      const s = sway(e, .5), x1 = Math.min(J.fk[0], J.bk[0]) - 11, x2 = Math.max(J.fk[0], J.bk[0]) + 12, y = Math.max(J.fk[1], J.bk[1]) + 9; const d = `M-14,-6 L15,-6 C20,4 ${x2 + 3},${y * .5} ${x2 + s},${y} L${x1 + s},${y + 3} C${x1 - 2},${y * .5} -19,4 -14,-6Z`;
      const q = new Path2D(d); c.lineWidth = 5; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(q); c.fillStyle = p.main; c.fill(q); c.save(); c.clip(q); c.globalAlpha = .55; c.strokeStyle = p.acc; c.lineWidth = 2.4; for (let i = -70; i < 100; i += 13) { c.beginPath(); c.moveTo(i, -10); c.lineTo(i + 4, 90); c.moveTo(-80, i); c.lineTo(100, i + 3); c.stroke(); } c.restore(); part(c, 'M-15,-8 L16,-9 L17,0 L-16,1Z', '#c4392e', 3);
    },
    head(c, p, e) {
      const s = sway(e, .8); part(c, `M-10,-34 C-22,-38 ${-30 - s},-30 ${-32 - s * 1.4},-14 C-24,-22 -18,-20 -10,-22Z`, p.hair, 4); part(c, 'M-14,-16 C-19,-32 -10,-43 2,-43 C14,-44 20,-36 19,-28 L4,-34 L-8,-24 L-10,-14Z', p.hair); face(c, p.skin, e, { noeye: 1, bw: 4, brow: p.hair }); lin(c, 'M-4,-28 Q4,-31 12,-29', 'rgba(70,20,20,.4)', 1.6);
      lin(c, 'M-11,-19 L0,-19', INK, 2.4); dot(c, 4.6, -17.6, 6, '#120a10', 3); dot(c, 15.6, -17.8, 5, '#120a10', 3); lin(c, 'M1.6,-19.6 L5,-21 M13.6,-19.8 L16,-21', '#ff8a5a', 1.8);
      part(c, `M4,-9 C9,-12 14,-11 17,-8 C18,0 ${15 - s * .5},14 ${8 - s},28 C4,14 -1,4 -3,-4 C0,-4 2,-6 4,-9Z`, p.hair, 4); lin(c, 'M7,-5 Q10,-3 13,-5.6', INK, 2); lin(c, `M7,2 Q9,12 ${7 - s},22`, 'rgba(120,110,120,.5)', 1.6);
    },
    fprop(c, p, e) { c.save(); c.rotate(-Math.PI / 2 + e.ang * -1 + Math.PI / 2 + Math.sin(e.t * .05) * .08); lin(c, 'M0,14 L0,-34', INK, 5); lin(c, 'M0,14 L0,-34', '#d8b070', 2.4); c.translate(0, -52); puppet(c, .62, p.acc, e.t); c.restore(); },
  },
  rahu: {
    b: { th: 40, sh: 46, to: 66, ua: 38, la: 38, sw: 26, lw: [16, 12, 8], aw: [15, 13, 10], fr: 13, neck: 9, sx: .7 }, noLegs: 1,
    legs: p => [p.skin, p.skin], arms: p => [p.skin, p.main], shoeCol: p => p.skin, bul: [4, 4],
    tail(c, p, e, h) { // ครึ่งล่างเป็นควันเงา
      const s = sway(e, 2), a = e.t * .06; const d = new Path2D(`M-26,-8 C-38,${h * .3} ${-50 - s},${h * .6} ${-86 - s * 2},${h - 4 + Math.sin(a) * 3} C${-52 - s},${h + 3} -30,${h - 10} -14,${h + 2} C6,${h - 12} 26,${h + 4} ${58 - s},${h - 2} C36,${h * .74} 34,${h * .4} 28,-8Z`);
      c.lineWidth = 5; c.strokeStyle = INK; c.stroke(d); c.fillStyle = p.skin; c.fill(d); c.save(); c.clip(d); c.strokeStyle = p.main; c.lineWidth = 7; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-16 + i * 13, -6); c.bezierCurveTo(-26 + i * 14, h * .4, -44 + i * 22 - s, h * .7, -70 + i * 36 - s, h + 6); c.stroke(); } c.restore();
    },
    back(c, p, e) { c.save(); c.translate(-4, -70); for (let i = -3; i <= 3; i++) { c.save(); c.rotate(i * .34 - .2 + Math.sin(e.t * .04 + i) * .03); part(c, 'M-7,-10 C-10,-40 -6,-62 0,-84 C6,-62 10,-40 7,-10Z', i % 2 ? p.main : p.dark, 4); c.restore(); } c.restore(); },
    torso(c, p, e) {
      const t = 'M-22,6 C-22,-14 -36,-34 -34,-56 C-28,-72 -12,-74 0,-74 C14,-74 30,-70 34,-54 C36,-34 24,-14 24,6Z'; part(c, t, p.skin);
      within(c, t, () => { fil(c, 'M-44,-80 L-14,-80 C-26,-46 -18,-14 -10,10 L-44,10Z', SH); lin(c, 'M-14,-44 Q4,-34 14,-44 Q24,-38 32,-46', '#7a2a4a', 3); const r = 15 + Math.sin(e.t * .08) * 1.5; dot(c, 5, -18, r + 9, p.main); dot(c, 5, -18, r + 4, p.sub); dot(c, 5, -18, r, p.acc); dot(c, 3, -21, r * .55, '#fff4cf'); lin(c, 'M-10,-28 L-24,-40 M18,-30 L28,-46 M-8,-6 L-18,4 M18,-6 L24,4', p.sub, 2.6); });
      part(c, 'M-34,-58 C-20,-50 20,-50 34,-57 L32,-68 C16,-74 -16,-74 -32,-68Z', p.acc, 4); lin(c, 'M-26,-62 L-20,-58 L-14,-63 L-8,-58 L-2,-63 L4,-58 L10,-63 L16,-58 L22,-63', '#8a4a10', 2.4);
    },
    head(c, p, e) {
      c.save(); c.translate(0, -2); c.scale(1.2, 1.2); part(c, 'M-15,-20 C-20,-44 20,-48 22,-26 C24,-12 20,0 10,5 C-2,8 -14,-2 -15,-20Z', p.skin); fil(c, 'M-15,-22 C-16,-38 -4,-42 0,-41 C-10,-30 -8,-8 6,5 C-6,6 -14,-4 -15,-22Z', SH);
      part(c, 'M-18,-28 C-10,-36 10,-38 24,-31 L27,-46 L18,-40 L15,-56 L8,-43 L2,-64 L-4,-43 L-12,-54 L-12,-40 L-23,-44Z', p.acc, 4); dot(c, 3, -40, 3.4, p.main, 2);
      for (const [x, r] of [[3, 6.6], [16, 5.6]]) { dot(c, x, -20, r, '#fff4d8', 3); dot(c, x + 1.4, -20, r * .46, e.hurt ? '#6a2030' : '#d8261c'); dot(c, x + 1.6, -20, r * .2, '#1a0a12'); } lin(c, 'M-5,-30 L9,-25 M12,-25 L23,-30', INK, 4.4);
      part(c, e.shout ? 'M-4,-9 C4,-13 16,-13 22,-10 C21,4 14,8 8,8 C0,7 -4,0 -4,-9Z' : 'M-4,-8 C4,-11 16,-11 22,-9 C20,-1 14,1 9,1 C2,1 -3,-3 -4,-8Z', '#5a0a1a', 3); fil(c, e.shout ? 'M-2,-9.6 l4,7 l3,-8Z M14,-11.6 l3,8 l4,-7.6Z M4,7 l3,-7 l4,7.4Z' : 'M-2,-8.6 l3,7 l3,-8Z M15,-10 l3,7 l3,-6.6Z', '#fff4d8'); c.restore();
    },
    cuff: p => p.acc, claw: 1,
  },
};

function flameAt(c, x, y, r, t, a = 0) { c.save(); c.translate(x, y); c.rotate(a); for (const [k, col] of [[1, '#ff5a1f'], [.68, '#ffb52e'], [.36, '#fff3c4']]) { const w = Math.sin(t * .4 + k * 4) * r * .16, q = r * k; c.fillStyle = col; c.beginPath(); c.moveTo(-q * .7, 0); c.quadraticCurveTo(-q * .9, -q, w - q * .2, -q * 1.1); c.quadraticCurveTo(w, -q * 1.4, w + q * .1, -q * 2); c.quadraticCurveTo(q * .9, -q * 1.1, q * .7, 0); c.quadraticCurveTo(0, q * .6, -q * .7, 0); c.fill(); } c.restore(); }
function bell(c, x, y, s, col, hi) { c.save(); c.translate(x, y); c.scale(s, s); const d = 'M-14,-62 C-34,-58 -40,-30 -44,14 C-46,28 -56,34 -58,46 L58,46 C56,34 46,28 44,14 C40,-30 34,-58 14,-62Z'; part(c, 'M-10,-60 C-14,-84 14,-84 10,-60 L4,-60 C6,-74 -6,-74 -4,-60Z', col, 7); part(c, d, col, 8); within(c, d, () => { fil(c, 'M-70,-70 L-18,-70 C-34,-30 -30,10 -40,50 L-70,50Z', SH); fil(c, 'M12,-56 C24,-40 26,0 34,40 L24,40 C20,0 18,-34 8,-56Z', hi); lin(c, 'M-50,-26 L50,-26 M-54,-18 L54,-18 M-60,26 L60,26', 'rgba(70,30,10,.6)', 4); for (let i = -3; i < 4; i++) dot(c, i * 14, 4, 4, 'rgba(70,30,10,.55)'); }); c.restore(); }
function puppet(c, s, col, t) { // ตัวหนังฉลุลาย
  c.save(); c.scale(s, s); const d = 'M-4,-46 L2,-60 L8,-46 C18,-44 20,-34 26,-32 L18,-28 C18,-20 12,-18 10,-14 C20,-8 24,4 22,16 L34,20 L22,26 C20,38 24,46 30,52 L6,52 L2,36 L-4,52 L-26,50 C-18,40 -18,28 -18,18 L-34,8 L-18,4 C-16,-8 -10,-12 -4,-16 C-12,-22 -14,-38 -4,-46Z'; part(c, d, col, 5); for (const [x, y, r] of [[4, -36, 3], [0, -2, 4], [10, 4, 3], [-8, 8, 3], [2, 14, 4], [-10, 24, 3.4], [12, 22, 3.4], [-12, 40, 3], [14, 42, 3]]) dot(c, x, y, r, INK); lin(c, 'M10,-30 L16,-30', INK, 2.6); c.save(); c.translate(14, -4); c.rotate(Math.sin(t * .12) * .4 - .4); part(c, 'M0,-4 C14,-8 24,-10 36,-18 L38,-10 C28,0 14,6 0,5Z', col, 4); c.restore(); c.restore();
}

function rig(ch, po) {
  const L = LOOK[ch.id], b = L.b, v = (a, l) => [Math.sin(a * RAD) * l, Math.cos(a * RAD) * l], add = (p, q) => [p[0] + q[0], p[1] + q[1]];
  const fh = [5, 0], bh = [-6, 0], fk = add(fh, v(po.ft, b.th)), bk = add(bh, v(po.bt, b.th)), ff = add(fk, v(po.fs, b.sh)), bf = add(bk, v(po.bs, b.sh));
  const foot = 9 + (b.foot || 0) * 1.4, low = Math.max(ff[1], bf[1]) + foot, stand = (b.th + b.sh) * .93 + foot; let hy = -lerp(low, stand, po.air); hy = lerp(hy, -(b.sw + 3), po.lie);
  const tl = po.lean * RAD, up = (x, y) => [x * Math.cos(tl) - y * Math.sin(tl), x * Math.sin(tl) + y * Math.cos(tl)];
  const neck = up(2, -b.to - 2), fs = up(b.sw * (b.sx || .86), -b.to + 7), bs = up(-b.sw * .9, -b.to + 7), fe = add(fs, v(po.fu, b.ua)), be = add(bs, v(po.bu, b.ua)), fw = add(fe, v(po.fl, b.la)), bw = add(be, v(po.bl, b.la));
  return { fh, bh, fk, bk, ff, bf, hy, low: low - foot, neck, fs, bs, fe, be, fw, bw, tl };
}

// o: face, t, vx, alt, glow, shout, hurt, smile, spin
function drawFighter(c, ch, po, o = {}) {
  const L = LOOK[ch.id], b = L.b, p = o.pal || (o.alt ? ch.alt : ch.pal), J = rig(ch, po), e = { t: o.t || 0, vx: o.vx || 0, glow: o.glow, shout: o.shout, hurt: o.hurt, smile: o.smile, ang: 0 };
  const lw = b.lw, aw = b.aw, bul = L.bul || [2, 2];
  c.save(); c.scale((o.face || 1) * ch.sc, ch.sc); c.translate(po.dx, po.dy + J.hy); c.rotate(po.rot * RAD); if (o.spin) { c.translate(0, -20); c.scale(Math.cos(o.spin), 1); c.translate(0, 20); }
  if (o.roll) { c.translate(0, -24); c.rotate(o.roll); c.translate(0, 24); }
  const arm = (s, el, w, a, prop, back) => {
    const [c1, c2] = L.arms(p); limb(c, [s, el, w], aw, [c1, c2], [1.6, 2.4]);
    if (L.cuff) { const m = [lerp(el[0], w[0], .72), lerp(el[1], w[1], .72)], m2 = [lerp(el[0], w[0], .94), lerp(el[1], w[1], .94)]; c.lineWidth = 5; c.strokeStyle = INK; seg(c, ...m, ...m2, aw[2] + 3, aw[2] + 3, 0); c.stroke(); c.fillStyle = L.cuff(p); c.fill(); }
    e.ang = Math.PI / 2 - a * RAD; const under = prop && back; if (prop && !under) { c.save(); c.translate(w[0], w[1]); c.rotate(e.ang); prop(c, p, e, po); c.restore(); }
    const k = b.la + b.fr * .5, hx = el[0] + Math.sin(a * RAD) * k, hy = el[1] + Math.cos(a * RAD) * k; if (under) { c.save(); c.translate(w[0], w[1]); c.rotate(e.ang); prop(c, p, e, po); c.restore(); }
    if (L.claw) { c.save(); c.translate(hx, hy); c.rotate(e.ang); part(c, 'M8,-10 L24,-12 L12,-4 L28,-1 L12,3 L25,9 L8,10Z', p.acc, 4); c.restore(); } fist(c, hx, hy, a, b.fr, L === LOOK.tuk && !back ? '#2a2430' : p.skin);
  };
  const leg = (h, k, f, sa) => {
    limb(c, [h, k, f], lw, L.legs(p), bul); const planted = !po.air && !po.lie && Math.abs(po.rot) < 20 && f[1] > J.low - 9; c.save(); c.translate(f[0], f[1]); c.rotate(planted ? 0 : -sa * RAD * .9); const s = Math.max(.8, lw[2] / 7.4); c.scale(s, Math.min(s, 1.15)); part(c, shoe, L.shoeCol(p), 5); fil(c, 'M-8,5 L21,6 L21,9 L-9,9Z', SH); if (L.foot) L.foot(c, p, e); c.restore();
  };
  const tor = fn => { c.save(); c.rotate(J.tl); fn(); c.restore(); };
  if (L.back) tor(() => L.back(c, p, e));
  arm(J.bs, J.be, J.bw, po.bl, L.bprop, 1);
  if (L.noLegs) L.tail(c, p, e, po.lie > .5 ? 40 : -J.hy - (o.lift || 0) * .2); else { leg(J.bh, J.bk, J.bf, po.bs); leg(J.fh, J.fk, J.ff, po.fs); L.pelvis(c, p, e, J); }
  tor(() => { L.torso(c, p, e); });
  c.save(); c.translate(J.neck[0], J.neck[1]); c.rotate(J.tl * .35 + po.head * RAD); part(c, `M${-b.neck},8 L${-b.neck},-8 L${b.neck},-8 L${b.neck},8Z`, p.skin, 4); fil(c, `M${-b.neck},8 L${-b.neck},-8 L${b.neck},-8 L${b.neck},-1Z`, SH); L.head(c, p, e); c.restore();
  arm(J.fs, J.fe, J.fw, po.fl, L.fprop, 0);
  c.restore(); return J;
}
// เงาทึบสีเดียว ใช้กับแสงวาบ ภาพติดตา และจอหนัง
let silC;
function drawSil(c, ch, po, o, col, x, y, a = 1) {
  if (!silC) { silC = document.createElement('canvas'); silC.width = 720; silC.height = 620; } const s = silC.getContext('2d'); s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, 720, 620);
  s.translate(360, 470); drawFighter(s, ch, po, o); s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = col; s.fillRect(0, 0, 720, 620); c.save(); c.globalAlpha *= a; c.drawImage(silC, x - 360, y - 470); c.restore();
}
