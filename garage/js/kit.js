// กล่องเครื่องมือปั้นโมเดล: กล่องมุมมน ตัวถังไล่หน้าตัด ท่อ แผ่นตัด แล้วรวมเป็นเมชตามชนิดวัสดุ
import * as THREE from 'three';
import { mergeGeometries } from '../lib/jsm/utils/BufferGeometryUtils.js';

const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();

export const G = {
  box(w, h, d, r = .04) {
    if (r === 0) return new THREE.BoxGeometry(w, h, d);
    r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    const g = new THREE.BoxGeometry(3, 3, 3, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2];
    const map = (v, H) => { const a = Math.round(Math.abs(v) * 2) / 2; return Math.sign(v) * (a > 1 ? H : H - r); };
    for (let i = 0; i < p.count; i++) {
      const c = [map(p.getX(i), H[0]), map(p.getY(i), H[1]), map(p.getZ(i), H[2])], q = c.map((v, k) => Math.max(-(H[k] - r), Math.min(H[k] - r, v))), d = c.map((v, k) => v - q[k]), l = Math.hypot(...d) || 1;
      p.setXYZ(i, q[0] + d[0] / l * r, q[1] + d[1] / l * r, q[2] + d[2] / l * r); n.setXYZ(i, d[0] / l, d[1] / l, d[2] / l);
    }
    return g;
  },
  // ตัวถัง: หน้าตัดซูเปอร์วงรีไล่ตามแกน z  station = [z, ครึ่งกว้าง, ล่าง, บน, สอบบน(0-1), ความเหลี่ยม]
  loft(st, seg = 28, sub = 4) {
    const S = st.map(s => [s[0], s[1], s[2], s[3], s[4] ?? 1, s[5] ?? 4]), rows = [];
    const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < S.length - 1; i++) for (let k = 0; k < sub; k++) { const a = S[Math.max(0, i - 1)], b = S[i], c = S[i + 1], d = S[Math.min(S.length - 1, i + 2)], t = k / sub; rows.push(b.map((_, j) => { const v = cr(a[j], b[j], c[j], d[j], t); return j === 0 ? b[0] + (c[0] - b[0]) * t : Math.max(Math.min(b[j], c[j]) - .06, Math.min(Math.max(b[j], c[j]) + .06, v)); })); }
    rows.push(S[S.length - 1]);
    const pos = [], idx = [], n = rows.length;
    for (const [z, w, y0, y1, tp, e] of rows) for (let j = 0; j < seg; j++) { const a = (j + .5) / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), x = Math.sign(c) * Math.abs(c) ** (2 / e), y = Math.sign(s) * Math.abs(s) ** (2 / e), u = (y + 1) / 2; pos.push(x * w * (1 + (tp - 1) * u), y0 + (y1 - y0) * u, z); }
    const flip = rows[0][0] > rows[n - 1][0];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
    for (const [i, f] of [[0, !flip], [n - 1, flip]]) { const c = pos.length / 3, r = rows[i]; pos.push(0, (r[2] + r[3]) / 2, r[0]); for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; if (f) idx.push(c, b, a); else idx.push(c, a, b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  },
  // กลึงรอบแกน y : จุด [รัศมี, y]
  lathe(pts, seg = 20) { return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); },
  cyl(r, h, seg = 18, r2 = r, b = Math.min(.03, h * .2, r * .3)) { return G.lathe([[0, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [r2, h / 2 - b], [Math.max(0, r2 - b), h / 2], [0, h / 2]], seg); },
  ball(r, a = 16, b = 12) { return new THREE.SphereGeometry(r, a, b); },
  torus(R, r, a = 10, b = 28, arc = Math.PI * 2) { return new THREE.TorusGeometry(R, r, a, b, arc); },
  tube(pts, r, seg, smooth = .001) { const c = pts.length === 2 ? new THREE.LineCurve3(V(pts[0]), V(pts[1])) : new THREE.CatmullRomCurve3(pts.map(V), false, 'catmullrom', smooth || .001); return new THREE.TubeGeometry(c, seg || (pts.length === 2 ? 1 : pts.length * 5), r, 8, false); },
  // แผ่นตัดตามรูปด้านข้าง (z, y) หนาตามแกน x
  plate(pts, w, bevel = .02, hole) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); if (hole) s.holes.push(new THREE.Path(hole.map(p => new THREE.Vector2(p[0], p[1])))); const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, w - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 8 }); g.translate(0, 0, -w / 2 + bevel); g.rotateY(-Math.PI / 2); g.scale(-1, 1, 1); flipWind(g); return g; },
  // ซุ้มล้อ
  arch(r, th, w, a0 = 0, a1 = Math.PI, bevel = .025) { const P = [], N = 14; for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N; P.push([Math.cos(a) * (r + th), Math.sin(a) * (r + th)]); } for (let i = N; i >= 0; i--) { const a = a0 + (a1 - a0) * i / N; P.push([Math.cos(a) * r, Math.sin(a) * r]); } return G.plate(P, w, bevel); },
};
function flipWind(g) { if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } } else for (const k of Object.keys(g.attributes)) { const A = g.attributes[k], s = A.itemSize, a = A.array; for (let i = 0; i < A.count; i += 3) for (let j = 0; j < s; j++) { const t = a[i * s + j]; a[i * s + j] = a[(i + 1) * s + j]; a[(i + 1) * s + j] = t; } } }
export function mirrorX(g) { const h = g.clone(), p = h.attributes.position, n = h.attributes.normal; for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); } flipWind(h); return h; }

export class Kit {
  constructor(colors = {}) { this.colors = colors; this.b = {}; }
  // mat: paint skin mech plast glass glow | o: {p,r,s,mir}
  add(mat, g, color, o = {}) {
    if (o.s || o.r || o.p) { _e.set(...(o.r || [0, 0, 0])); _q.setFromEuler(_e); const s = o.s ?? 1; _m.compose(V(o.p || [0, 0, 0]), _q, typeof s === 'number' ? new THREE.Vector3(s, s, s) : V(s)); g.applyMatrix4(_m); }
    const c = new THREE.Color(this.colors[color] ?? color ?? '#ffffff'); if (o.k) c.multiplyScalar(o.k);
    for (const h of o.mir ? [g, mirrorX(g)] : [g]) { const n = h.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } h.setAttribute('color', new THREE.BufferAttribute(a, 3)); (this.b[mat] ||= []).push(h); }
    return this;
  }
  build(mats, shadow = true) {
    const out = new THREE.Group();
    for (const k in this.b) {
      let L = this.b[k].map(g => { const h = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(h.attributes)) if (!['position', 'normal', 'color'].includes(a)) h.deleteAttribute(a); return h; });
      const g = mergeGeometries(L); if (k === 'skin') skinUV(g); const m = new THREE.Mesh(g, mats[k]); m.castShadow = shadow && k !== 'glow'; m.receiveShadow = k !== 'glow'; m.userData.mat = k; out.add(m);
    }
    this.b = {}; return out;
  }
}
// ลายตัวถัง: ฉายภาพจากด้านบน ขวา ซ้าย ลงสามแถบของผ้าใบเดียว ตัวเลขข้างรถจึงไม่กลับด้าน
export const SKIN = { len: 5.6, wid: 2.8, tall: 1.4, y: .2 };
function skinUV(g) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), c = v => Math.max(0, Math.min(1, v));
  for (let i = 0; i < p.count; i += 3) {
    let nx = 0, ny = 0; for (let k = 0; k < 3; k++) { nx += n.getX(i + k); ny += n.getY(i + k); }
    for (let k = i; k < i + 3; k++) {
      const x = p.getX(k), y = p.getY(k), z = p.getZ(k), a = c(z / SKIN.len + .5), h = c((y - SKIN.y) / SKIN.tall); let u = a, v;
      if (Math.abs(ny) > Math.abs(nx) * 1.05 || Math.abs(nx) < .4) v = .5 + .5 * c(x / SKIN.wid + .5); else if (nx < 0) v = .25 + .25 * h; else { u = 1 - a; v = .25 * h; }
      uv[k * 2] = u; uv[k * 2 + 1] = v;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
export function skinTexture(d, main, trim) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.fillStyle = main; x.fillRect(0, 0, 1024, 1024); x.fillStyle = trim;
  const B = [[0, 512, 0], [512, 256, 1], [768, 256, 2]]; // [เริ่ม, สูง, ด้าน] แถวบนของผ้าใบ = v สูง
  for (const [y, h, side] of B) {
    x.save(); x.beginPath(); x.rect(0, y, 1024, h); x.clip(); x.translate(0, y); if (side === 2) { x.translate(1024, 0); x.scale(-1, 1); } // หน้ารถอยู่ขวาเสมอ
    if (d.decal === 'stripe') { if (!side) { x.fillRect(0, 196, 1024, 44); x.fillRect(0, 272, 1024, 44); } else { x.fillRect(0, h * .6, 1024, 22); x.fillRect(0, h * .6 + 32, 1024, 9); } }
    if (d.decal === 'flame') { const f = (y0, s, H) => { x.beginPath(); x.moveTo(1030, y0 - H * .6 * s); const T = [[560, -.5], [720, -.18], [430, -.02], [690, .16], [520, .42], [760, .5]]; x.lineTo(1030, y0 - H * .6); let py = -.6; for (const [tx, ty] of T) { x.quadraticCurveTo(820, y0 + (py + .02) * H, tx, y0 + ty * H); x.quadraticCurveTo(tx + 150, y0 + (ty + .06) * H, tx + 210, y0 + (ty + .1) * H); py = ty; } x.lineTo(1030, y0 + H * .7); x.closePath(); x.fill(); }; if (!side) { f(130, 1, 210); f(382, 1, 210); } else f(h * .5, 1, h * .8); }
    if (d.decal === 'check') { const q = 32; if (!side) for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { if ((i + j) % 2) x.fillRect(i * q, 192 + j * q, q, q); } else for (let i = 0; i < 40; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) x.fillRect(i * 26, h * .52 + j * 26, 26, 26); }
    x.restore();
    // วงกลมเบอร์รถ
    const cx = side === 2 ? 1024 - 512 : 512, cy = side ? y + h * .47 : 256, R = side ? 66 : 74; x.save(); x.translate(cx + (side ? (side === 2 ? 60 : -60) * 0 : 250), cy); if (!side) x.rotate(Math.PI / 2);
    x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill(); x.lineWidth = 5; x.strokeStyle = '#15151c'; x.stroke(); x.fillStyle = '#15151c'; x.font = `italic 800 ${R * 1.25}px K2D, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(d.num, -3, 5); x.restore(); x.fillStyle = trim;
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
