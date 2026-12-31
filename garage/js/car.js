// โมเดลรถ ล้อ และอาวุธทุกชิ้น ปั้นด้วยโค้ดจาก kit.js
import * as THREE from 'three';
import { G, Kit, skinTexture } from './kit.js';
import { PAINTS, SLOTS, partOf, frameOf, layoutOf } from './data.js';

const PI = Math.PI, DARK = '#1b1d26', RUB = '#17181d', STEEL = '#aeb6c2', GUN = '#3b404d', CHROME = '#e9eef4', RED = '#e3172e', AMB = '#ffb000';
export const MATS = {
  paint: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .34, metalness: .12, clearcoat: 1, clearcoatRoughness: .05 }),
  mech: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .85 }),
  plast: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .04 }),
  glass: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .04, metalness: .35, clearcoat: 1, clearcoatRoughness: .02 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
};
const GLASS = '#101c2b';

// ---------- ตัวถังสามท่อน ----------
// ทุกท่อนต่อกันด้วยหน้าตัดเดียวกันที่ z = J1 (หัว-เก๋ง) และ J2 (เก๋ง-ท้าย) จึงสลับผสมกันได้อิสระ
const J1 = .72, J2 = -.78, JW = .9, JB = .36, JT = .98, joint = z => [z, JW, JB, JT, .94, 6];
const lamp = (k, x, y, z, r, mir = 1) => k.add('mech', G.torus(r * 1.12, r * .2), CHROME, { p: [x, y, z], mir }).add('glow', G.cyl(r, .05, 18), '#fff6dc', { p: [x, y, z + .01], r: [PI / 2, 0, 0], mir, k: 2 });
const pod = (k, z, r, front) => k.add('paint', G.loft([[z - .98, .22, .42, r + .24, .8, 4], [z - .6, .33, .5, r + .5, .8, 4], [z, .36, .58, r + .64, .78, 4], [z + .55, .34, .5, r + .48, .8, 4], [z + .88, .2, .4, r + .1, .84, 4]], 20), 'main', { p: [1.14, 0, 0], mir: 1 });
const HEAD = {
  needle(k) {
    k.add('skin', G.loft([joint(J1), [1.05, .85, .32, .88, .88, 5], [1.5, .76, .25, .72, .84, 4], [2.1, .64, .24, .54, .84, 4], [2.5, .44, .28, .42, .9, 4]], 32)); pod(k, 1.52, .5);
    k.add('plast', G.box(2.5, .05, .7, .02), DARK, { p: [0, .2, 2.15] }).add('paint', G.box(.05, .26, .62, .02), 'trim', { p: [1.22, .32, 2.18], mir: 1 }).add('glow', G.box(.36, .07, .05, .02), '#eaf6ff', { p: [1.12, .74, 2.33], r: [-.35, .25, 0], mir: 1, k: 2.2 });
  },
  pickup(k) {
    k.add('skin', G.loft([joint(J1), [.9, 1, .32, 1.04, .95, 7], [1.7, 1, .34, 1.03, .92, 7], [2.3, .96, .38, .94, .9, 6], [2.46, .88, .46, .82, .9, 6]], 32, 3));
    k.add('paint', G.arch(.6, .1, .34, .06, PI - .06), 'trim', { p: [1.05, .52, 1.55], mir: 1 }).add('plast', G.arch(.3, .31, .3, .05, PI - .05, .01), '#0a0b0f', { p: [1.0, .52, 1.55], mir: 1 });
    k.add('plast', G.box(1.5, .26, .1, .03), '#0a0b0f', { p: [0, .72, 2.44] }); for (let i = 0; i < 4; i++) k.add('mech', G.box(1.42, .025, .05, .01), CHROME, { p: [0, .63 + i * .06, 2.49] }); lamp(k, .74, .74, 2.46, .13);
    k.add('paint', G.box(2.1, .16, .3, .05), 'trim', { p: [0, .4, 2.44] }).add('plast', G.box(2.2, .05, .4, .02), DARK, { p: [0, .28, 2.48] }).add('plast', G.box(.6, .08, .5, .04), DARK, { p: [0, 1.04, 1.5] });
  },
  tuk(k) {
    k.add('skin', G.loft([joint(J1), [.88, .78, .38, 1.16, .82, 4], [1.1, .6, .4, 1.22, .74, 3.2], [1.42, .42, .56, 1.18, .72, 3], [1.66, .2, .74, 1.0, .8, 3]], 30, 4));
    k.add('paint', G.loft([[1.11, .16, .84, 1.0, .8, 3], [1.46, .25, .84, 1.08, .8, 3], [1.86, .25, .82, 1.04, .8, 3], [2.18, .18, .7, .84, .85, 3]], 18), 'trim').add('mech', G.tube([[.22, .46, 1.68], [.26, .8, 1.56], [.22, 1.15, 1.34]], .045, 14, .5), CHROME, { mir: 1 });
    lamp(k, 0, .92, 1.72, .15, 0); k.add('glow', G.cyl(.07, .05, 12), AMB, { p: [.36, .86, 1.56], r: [PI / 2, 0, 0], mir: 1, k: 1.7 }).add('mech', G.box(.5, .08, .26, .03), GUN, { p: [.6, .94, 1.0], mir: 1 });
  },
  buggy(k) {
    k.add('skin', G.loft([joint(J1), [1.0, .66, .46, .98, .86, 5], [1.5, .46, .54, .92, .86, 4], [1.95, .36, .6, .84, .86, 4], [2.18, .26, .64, .78, .9, 4]], 28)); susp(k, 1.5, .64);
    k.add('mech', G.tube([[-.42, .55, 2.06], [-.5, .7, 2.36], [.5, .7, 2.36], [.42, .55, 2.06]], .055, 28, .12), CHROME).add('mech', G.tube([[-.42, .95, 1.96], [-.46, .98, 2.26], [.46, .98, 2.26], [.42, .95, 1.96]], .045, 28, .12), CHROME);
    k.add('paint', G.arch(.72, .06, .44, .5, PI - .4), 'main', { p: [1.26, .66, 1.5], mir: 1 }); lamp(k, .2, .74, 2.19, .085);
  },
  truck(k) {
    k.add('skin', G.loft([joint(J1), [.86, 1.02, .48, 1.26, .94, 8], [1.6, 1.0, .5, 1.28, .92, 8], [2.4, .96, .52, 1.22, .92, 8], [2.58, .88, .58, 1.12, .94, 8]], 32, 3)).add('mech', G.box(2.36, .34, .3, .08), CHROME, { p: [0, .5, 2.62] }).add('mech', G.box(1.4, .62, .08, .03), CHROME, { p: [0, .9, 2.58] });
    for (let i = 0; i < 9; i++) k.add('plast', G.box(.04, .54, .04, .01), '#0b0c10', { p: [-.56 + i * .14, .9, 2.63] }); k.add('glow', G.box(.24, .2, .05, .03), '#fff6dc', { p: [.86, .52, 2.78], mir: 1, k: 2 }).add('glow', G.box(.1, .2, .05, .03), AMB, { p: [1.08, .52, 2.76], mir: 1, k: 1.6 });
    k.add('paint', G.arch(.64, .09, .42, .05, PI - .05), 'trim', { p: [1.14, .56, 1.72], mir: 1 }).add('mech', G.lathe([[.04, 0], [.05, .3], [.13, .5], [.11, .5]], 14), '#ffcf5a', { p: [.5, 1.36, 1.7], r: [PI / 2, 0, 0], mir: 1 }).add('mech', G.box(.08, .3, .1, .03), '#ffcf5a', { p: [0, 1.34, 2.44] });
  },
  plow(k) {
    k.add('skin', G.loft([joint(J1), [.9, .98, .36, 1.06, .92, 6], [1.6, .94, .38, 1.02, .9, 6], [2.1, .84, .42, .9, .9, 6]], 30, 3)); k.add('paint', G.arch(.62, .1, .36, .06, PI - .06), 'trim', { p: [1.08, .54, 1.45], mir: 1 });
    k.add('mech', G.plate([[2.2, .2], [2.62, .14], [2.44, .34], [2.38, .6], [2.42, .92], [2.52, 1.08], [2.3, 1.04], [2.2, .8]], 2.5, .03), '#8d949f').add('paint', G.box(2.4, .1, .06, .02), '#ffc400', { p: [0, .98, 2.52], r: [-.4, 0, 0] });
    for (let i = 0; i < 6; i++) k.add('mech', new THREE.ConeGeometry(.09, .42, 8), CHROME, { p: [-1.0 + i * .4, .44, 2.58], r: [PI / 2, 0, 0] }); for (const x of [-.5, .5]) k.add('mech', G.tube([[x, .5, 2.0], [x * 1.1, .56, 2.34]], .08), GUN); lamp(k, .62, .98, 2.02, .1);
  },
};
function susp(k, z, y) { const o = z > 0 ? 1 : -1; for (const d of [.25, -.25]) k.add('mech', G.tube([[.4, .62, z + d], [1.12, .6, z]], .045), GUN, { mir: 1 }); const P = []; for (let i = 0; i <= 44; i++) { const t = i / 44, a = t * PI * 12; P.push([.9 - .28 * t + Math.cos(a) * .085, .72 + .4 * t, z - o * .2 * t + Math.sin(a) * .085]); } k.add('paint', G.tube(P, .022, 90, .5), 'trim', { mir: 1 }).add('mech', G.tube([[.92, .66, z], [.6, 1.18, z - o * .22]], .035), CHROME, { mir: 1 }); }
const CAB = {
  jet(k) {
    k.add('skin', G.loft([joint(J2), [-.4, .98, .28, .96, .88, 5], [.3, .98, .28, .94, .88, 5], joint(J1)], 32)); k.add('glass', G.loft([[-1.0, .2, .86, 1.04, .5, 3], [-.62, .44, .84, 1.28, .6, 3], [-.05, .54, .82, 1.37, .6, 3], [.5, .5, .8, 1.2, .62, 3], [.96, .28, .76, .92, .7, 3]], 24), GLASS);
    k.add('paint', G.plate([[-.3, 1.32], [-.7, 1.3], [-1.0, 1.36], [-1.0, .92], [-.5, .94]], .07), 'trim').add('plast', G.box(.3, .3, .7, .08), '#0c0d12', { p: [.88, .62, -.1], mir: 1 }).add('plast', G.box(2.1, .05, 1.5, .02), DARK, { p: [0, .24, 0] });
  },
  pickup(k) {
    k.add('skin', G.loft([joint(J2), [-.5, 1.0, .32, 1.05, .95, 7], [.5, 1.0, .32, 1.05, .95, 7], joint(J1)], 32, 3)); k.add('glass', G.loft([[-.72, .84, 1.0, 1.66, .84, 6], [-.6, .9, 1.0, 1.74, .84, 6], [.24, .9, 1.0, 1.74, .84, 6], [.92, .86, 1.0, 1.1, .92, 6]], 28, 3), GLASS);
    k.add('paint', G.loft([[-.72, .7, 1.66, 1.78, .94, 5], [-.55, .79, 1.66, 1.85, .92, 5], [.12, .79, 1.66, 1.85, .92, 5], [.32, .7, 1.66, 1.75, .94, 5]], 24, 3), 'main').add('paint', G.tube([[.9, 1.02, -.62], [.76, 1.74, -.66]], .055), 'main', { mir: 1 }).add('paint', G.tube([[.9, 1.02, -.02], [.76, 1.74, -.08]], .05), 'main', { mir: 1 }).add('paint', G.tube([[.86, 1.04, .86], [.73, 1.74, .22]], .05), 'main', { mir: 1 });
    k.add('paint', G.box(.12, .16, 1.4, .04), 'trim', { p: [1.0, .34, 0], mir: 1 }).add('mech', G.box(.1, .12, .2, .03), CHROME, { p: [.96, 1.14, .6], mir: 1 });
  },
  tuk(k) {
    k.add('skin', G.loft([joint(J2), [-.62, .92, .36, .96, .96, 6], [-.42, .92, .34, .6, 1, 6], [.4, .92, .34, .58, 1, 6], [.62, .9, .36, .92, .95, 6], joint(J1)], 30, 3));
    k.add('glass', G.loft([[.62, .74, 1.0, 1.04, 1, 5], [.66, .76, 1.0, 1.96, .92, 8], [.7, .76, 1.0, 1.96, .92, 8], [.73, .74, 1.0, 1.04, 1, 5]], 24, 1), '#24465e');
    for (const [a, b] of [[[.8, .98, .7], [.78, 1.98, .56]], [[.88, .92, -.7], [.82, 1.98, -.72]]]) k.add('mech', G.tube([a, b], .038), CHROME, { mir: 1 }); k.add('paint', G.loft([[-1.05, .74, 1.93, 1.98, .96, 5], [-.9, .96, 1.94, 2.07, .86, 5], [0, 1.0, 1.94, 2.15, .8, 5], [.8, .94, 1.94, 2.09, .84, 5], [1.08, .7, 1.92, 1.98, .96, 5]], 28), 'main').add('paint', G.box(1.96, .07, 1.86, .03), 'trim', { p: [0, 1.95, 0] });
    k.add('plast', G.box(1.3, .18, .5, .08), '#7c1420', { p: [0, .72, -.34] }).add('plast', G.box(1.3, .56, .14, .07), '#7c1420', { p: [0, 1.06, -.62], r: [-.12, 0, 0] }).add('mech', G.tube([[.42, 1.2, .3], [.16, 1.14, .5], [-.16, 1.14, .5], [-.42, 1.2, .3]], .03, 16, .5), DARK); driver(k, 0, .74, -.24);
    for (let i = 0; i < 9; i++) k.add('glow', G.ball(.035, 8, 6), ['#ff4f9a', '#ffd23c', '#48e0ff'][i % 3], { p: [-.8 + i * .2, 1.9, .94], k: 1.6 });
  },
  cage(k) {
    k.add('skin', G.loft([joint(J2), [-.5, .84, .4, .92, .94, 5], [.4, .84, .4, .92, .94, 5], joint(J1)], 28)); const T = (pts, m, r = .055, sm = .12) => k.add('paint', G.tube(pts, r, pts.length * 7, sm), 'trim', { mir: m });
    T([[.72, .92, .84], [.7, 1.4, .5], [.64, 1.9, .06], [.64, 1.92, -.46], [.7, 1.4, -.8], [.72, .94, -.94]], 1); T([[-.64, 1.91, .04], [.64, 1.91, .04]]); T([[-.64, 1.92, -.46], [.64, 1.92, -.46]]); T([[-.7, 1.4, .52], [.7, 1.4, .52]]); T([[.88, .8, .7], [.96, .74, 0], [.88, .8, -.76]], 1); T([[.86, .9, -.7], [.66, 1.9, -.1]], 1, .045); T([[-.68, 1.0, -.84], [.64, 1.86, -.5]], 0, .04);
    k.add('plast', G.box(.5, .72, .16, .07), '#23252e', { p: [0, 1.12, -.5], r: [-.14, 0, 0] }); driver(k, 0, .84, -.2); k.add('paint', G.loft([[-.5, .48, 1.9, 1.95, 1, 5], [-.26, .58, 1.9, 2.02, .9, 5], [.08, .56, 1.9, 2.0, .9, 5]], 20, 2), 'main');
    for (const x of [-.42, -.14, .14, .42]) k.add('mech', G.cyl(.12, .1, 16), DARK, { p: [x, 2.06, .12], r: [PI / 2, 0, 0] }).add('glow', G.cyl(.095, .03, 14), '#fff3cf', { p: [x, 2.06, .18], r: [PI / 2, 0, 0], k: 2 });
  },
  truck(k) {
    k.add('skin', G.loft([[J2, JW, JB, JT, .94, 6], [-.72, 1.0, .5, 2.24, .95, 8], [-.58, 1.06, .5, 2.34, .94, 8], [.34, 1.06, .5, 2.3, .94, 8], [.66, 1.04, .5, 1.5, .98, 8], [.74, .94, .4, 1.36, .98, 7]], 32, 3)); k.add('glass', G.loft([[.24, .9, 1.52, 2.16, .96, 8], [.52, .92, 1.5, 2.06, .96, 8], [.7, .9, 1.48, 1.6, 1, 8]], 26, 2), GLASS).add('glass', G.box(2.1, .52, .72, .1), GLASS, { p: [0, 1.8, -.2] });
    k.add('paint', G.box(2.16, .1, .46, .04), 'trim', { p: [0, 2.32, .56], r: [.24, 0, 0] }).add('mech', G.box(.1, .5, .24, .04), CHROME, { p: [1.24, 1.72, .5], mir: 1 }); for (let i = -3; i <= 3; i++) k.add('glow', G.box(.13, .07, .1, .02), i % 2 ? '#ff7a1a' : '#ffd23c', { p: [i * .28, 2.42, .34], k: 1.8 });
    k.add('mech', G.tube([[1.0, .7, -.86], [1.0, 2.6, -.88], [1.02, 2.8, -1.04]], .085, 16, .3), CHROME, { mir: 1 }).add('mech', G.box(.3, .34, .8, .06), STEEL, { p: [1.02, .5, .1], mir: 1 });
  },
};
const TAIL = {
  racer(k) {
    k.add('skin', G.loft([[-2.44, .62, .42, .8, .9, 5], [-2.24, .8, .34, .94, .9, 5], [-1.5, .9, .28, 1.0, .86, 5], joint(J2)], 32)); pod(k, -1.55, .6); k.add('glow', G.box(1.5, .06, .05, .02), '#ff1a2a', { p: [0, .76, -2.42], k: 2.4 });
    k.add('mech', G.lathe([[.1, 0], [.15, .02], [.17, .38], [.13, .4], [.11, .1]], 16), STEEL, { p: [.42, .58, -2.26], r: [-PI / 2, 0, 0], mir: 1 }); for (let i = -2; i < 3; i++) k.add('plast', G.box(.04, .2, .5, .01), DARK, { p: [i * .3, .3, -2.44] });
  },
  bed(k) {
    k.add('skin', G.loft([[-2.56, .9, .5, .98, .95, 7], [-2.44, 1, .36, 1.05, .95, 7], [-1.0, 1.0, .32, 1.05, .95, 7], joint(J2)], 32, 3)); k.add('plast', G.box(1.7, .5, 1.5, .05), '#14151b', { p: [0, .98, -1.68] }).add('paint', G.box(.13, .3, 1.7, .05), 'main', { p: [.94, 1.13, -1.68], mir: 1 }).add('paint', G.box(1.98, .3, .13, .05), 'main', { p: [0, 1.13, -2.47] });
    for (const x of [-.45, .45]) k.add('plast', G.box(.74, .6, .46, .05), '#22242d', { p: [x, 1.4, -1.12] }).add('mech', G.torus(.23, .03), CHROME, { p: [x, 1.42, -1.36] }).add('plast', G.lathe([[0, .02], [.07, .04], [.09, 0], [.2, .06], [.21, 0]], 20), 'trim', { p: [x, 1.42, -1.36], r: [-PI / 2, 0, 0] });
    k.add('paint', G.arch(.6, .1, .34, .06, PI - .06), 'trim', { p: [1.05, .52, -1.55], mir: 1 }).add('plast', G.arch(.3, .31, .3, .05, PI - .05, .01), '#0a0b0f', { p: [1.0, .52, -1.55], mir: 1 }).add('mech', G.box(.5, .12, .4, .03), GUN, { p: [0, 1.12, -2.12] });
    k.add('glow', G.box(.1, .26, .05, .02), '#ff1a2a', { p: [.88, .86, -2.57], mir: 1, k: 2.2 }).add('plast', G.box(.62, .2, .03, .01), '#ffffff', { p: [0, .82, -2.59] }).add('mech', G.lathe([[.07, 0], [.1, .02], [.11, .34], [.08, .34]], 14), CHROME, { p: [.6, .42, -2.42], r: [-PI / 2, 0, 0], mir: 1 });
  },
  rocket(k) {
    k.add('skin', G.loft([[-2.0, .8, .5, 1.02, .94, 6], [-1.78, .94, .4, 1.1, .94, 6], [-1.1, .95, .36, 1.08, .94, 6], joint(J2)], 30, 4)).add('paint', G.arch(.57, .09, .36, .02, PI - .02), 'trim', { p: [1.0, .5, -1.45], mir: 1 }).add('mech', G.tube([[.92, 1.1, -.95], [.98, 1.22, -1.4], [.94, 1.14, -1.9]], .03, 14, .5), CHROME, { mir: 1 });
    k.add('mech', G.lathe([[.12, 0], [.25, .05], [.27, .5], [.36, .82], [.3, .84], [.2, .55]], 22), STEEL, { p: [0, .74, -1.84], r: [-PI / 2, 0, 0] }).add('paint', G.torus(.28, .055), 'trim', { p: [0, .74, -2.24] }).add('glow', G.cyl(.2, .03, 18), '#ff7a1a', { p: [0, .74, -2.34], r: [PI / 2, 0, 0], k: 1.7 }).add('glow', G.box(.12, .16, .04, .02), '#ff1a2a', { p: [.76, .84, -2.0], mir: 1, k: 2.2 }); for (const x of [-.6, .6]) k.add('mech', G.lathe([[.06, 0], [.1, .04], [.12, .3], [.09, .3]], 14), STEEL, { p: [x, .62, -1.92], r: [-PI / 2, 0, 0] });
  },
  engine(k) {
    k.add('skin', G.loft([[-1.2, .56, .5, .82, .92, 5], [-1.0, .74, .42, .9, .92, 5], joint(J2)], 28)); susp(k, -1.52, .7); k.add('mech', G.box(.78, .52, .9, .08), GUN, { p: [0, .86, -1.5] }).add('mech', G.box(.9, .1, 1.3, .03), DARK, { p: [0, .54, -1.5] });
    for (const z of [-1.76, -1.5, -1.24]) k.add('mech', G.cyl(.075, .22, 12, .1), CHROME, { p: [.3, 1.2, z], mir: 1 }); k.add('paint', G.box(.36, .12, .8, .04), 'trim', { p: [0, 1.16, -1.5] }).add('mech', G.box(.4, .24, .24, .05), DARK, { p: [0, 1.28, -1.4] }).add('mech', G.tube([[.36, .9, -1.3], [.56, 1.0, -1.6], [.5, 1.22, -2.1], [.5, 1.5, -2.38]], .07, 20, .5), CHROME, { mir: 1 }).add('mech', G.torus(.17, .03), CHROME, { p: [0, .9, -1.97] });
    k.add('mech', G.tube([[-.5, .56, -2.0], [-.56, .8, -2.26], [.56, .8, -2.26], [.5, .56, -2.0]], .05, 28, .12), 'trim').add('mech', G.box(.4, .1, .4, .03), GUN, { p: [0, .94, -2.12] }).add('glow', G.box(.14, .1, .05, .02), '#ff1a2a', { p: [.5, .8, -2.32], mir: 1, k: 2.2 }).add('paint', G.arch(.8, .06, .5, .5, PI - .4), 'main', { p: [1.28, .72, -1.52], mir: 1 });
  },
  flat(k) {
    k.add('mech', G.box(1.4, .22, 2.4, .05), '#2a2d37', { p: [0, .6, -1.9] }).add('skin', G.loft([[-3.05, 1.04, .92, 1.42, 1, 9], [-2.95, 1.12, .88, 1.46, 1, 9], [-1.0, 1.12, .88, 1.46, 1, 9], [-.84, .96, .5, 1.1, 1, 8], joint(J2)], 32, 2)); for (let i = 0; i < 4; i++) k.add('paint', G.box(.07, .7, .09, .02), 'trim', { p: [1.14, 1.2, -2.84 + i * .56], mir: 1 }); k.add('mech', G.box(2.34, .07, 2.14, .03), STEEL, { p: [0, 1.46, -1.98] });
    k.add('plast', G.box(.5, .4, 1.5, .05), '#474d3a', { p: [.82, 1.68, -2.0], mir: 1 }); for (const z of [-2.5, -2.0, -1.5]) k.add('plast', G.box(.54, .43, .07, .02), '#2d3126', { p: [.82, 1.69, z], mir: 1 }); for (const z of [-1.32, -2.5]) k.add('paint', G.arch(.62, .07, .4, .05, PI - .05), 'trim', { p: [1.14, .56, z], mir: 1 });
    k.add('glow', G.box(.3, .1, .04, .02), '#ff1a2a', { p: [.84, 1.0, -3.07], mir: 1, k: 2.2 }).add('plast', G.box(.42, .5, .04, .01), '#121318', { p: [1.02, .5, -3.06], mir: 1 }).add('plast', G.box(.62, .2, .03, .01), '#ffffff', { p: [0, .7, -3.08] }).add('mech', G.tube([[.94, 1.0, -.94], [.94, 1.9, -.94], [.94, 2.1, -1.0]], .07, 14, .3), CHROME, { mir: 1 });
  },
};
// ข้อต่อระหว่างท่อน: แหวนเหล็กกับสลัก เห็นชัดว่ารถคันนี้ประกอบขึ้นมา
const coupler = (k, z) => { k.add('mech', G.loft([[z - .045, JW + .03, JB - .03, JT + .03, .94, 6], [z + .045, JW + .03, JB - .03, JT + .03, .94, 6]], 32, 1), '#c3cad4'); for (const y of [.5, .84]) k.add('mech', G.cyl(.045, .05, 8), '#ffcf5a', { p: [JW + .02, y, z], r: [0, 0, PI / 2], mir: 1 }); };
function driver(k, x, y, z) { k.add('plast', G.box(.5, .56, .3, .12), 'trim', { p: [x, y + .22, z] }).add('paint', G.ball(.21, 20, 14), 'main', { p: [x, y + .66, z + .02] }).add('glass', G.ball(.19, 18, 10), GLASS, { p: [x, y + .66, z + .07], s: [1, .58, 1] }).add('plast', G.box(.13, .13, .5, .06), 'trim', { p: [x + .26, y + .32, z + .22], r: [.3, -.25, 0], mir: 1 }); }
// แผงที่กางออกตอนแปลงร่าง: [x, y, z, ยาว, สูง]
const PANEL = { jet: [1.0, .5, 0, 1.1, .28], pickup: [1.02, .58, 0, 1.1, .24], tuk: [.95, .46, 0, .8, .2], cage: [.9, .6, 0, 1.0, .26], truck: [1.08, 1.0, -.05, 1.0, .5] };

// ---------- ล้อ ----------
export function buildWheel(kind, r, w, colors) {
  const k = new Kit(colors), R = [0, 0, PI / 2];
  if (kind === 'hover') {
    k.add('mech', G.torus(r * .82, r * .2, 12, 30), GUN, { r: [PI / 2, 0, 0] }).add('paint', G.lathe([[0, .16], [r * .5, .14], [r * .72, .02], [r * .5, -.06], [0, -.08]], 24), 'trim').add('glow', G.torus(r * .82, r * .07, 8, 30), '#48e0ff', { p: [0, -r * .17, 0], r: [PI / 2, 0, 0], k: 2.4 });
    for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; k.add('mech', G.box(.1, .07, r * .5, .02), CHROME, { p: [Math.sin(a) * r * .62, .06, Math.cos(a) * r * .62], r: [0, a, 0] }); }
    return k.build(MATS);
  }
  const mud = kind === 'mud', sp = kind === 'spike', W = w * (mud ? 1.12 : 1), rr = r * (mud ? .5 : .68), h = W / 2;
  k.add('plast', G.lathe([[rr, -h * .8], [r * .9, -h], [r * .985, -h * .8], [r, -h * .45], [r, h * .45], [r * .985, h * .8], [r * .9, h], [rr, h * .8]], 32), RUB, { r: R });
  if (mud) for (let i = 0; i < 14; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? .5 : 0)) / 14 * PI * 2; k.add('plast', G.box(h * .95, .11, r * .3, .025), '#22242a', { p: [s * h * .52, Math.cos(a) * r, Math.sin(a) * r], r: [a, s * .3, 0] }); }
  if (sp) for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? .5 : 0)) / 12 * PI * 2; k.add('mech', new THREE.ConeGeometry(.045, .13, 6), CHROME, { p: [s * h * .5, Math.cos(a) * (r + .04), Math.sin(a) * (r + .04)], r: [a, 0, 0] }); }
  k.add('mech', G.lathe([[rr * .98, -h * .86], [rr * 1.05, -h * .8], [rr * .92, -h * .3], [rr * .92, h * .3], [rr * 1.05, h * .8], [rr * .98, h * .86]], 28), mud ? '#c9a23a' : CHROME, { r: R }).add('mech', G.cyl(rr * .62, W * .3, 20), '#6b7079', { r: R });
  for (const s of [-1, 1]) {
    const n = mud ? 6 : sp ? 4 : 5; for (let i = 0; i < n; i++) { const a = i / n * PI * 2; k.add(mud ? 'mech' : 'paint', G.box(.05, rr * .98, mud ? .12 : .1, .02), mud ? '#c9a23a' : 'trim', { p: [s * h * .7, Math.cos(a) * rr * .5, Math.sin(a) * rr * .5], r: [a, 0, 0] }); }
    k.add('mech', G.cyl(rr * .26, .08, 14), CHROME, { p: [s * h * .74, 0, 0], r: R }); if (sp) k.add('mech', new THREE.ConeGeometry(.1, .3, 8), CHROME, { p: [s * (h * .74 + .15), 0, 0], r: [0, 0, -s * PI / 2] });
    if (!mud) k.add('plast', G.torus(r * .84, .012, 4, 32), sp ? RED : '#f2f2f2', { p: [s * h * .985, 0, 0], r: [0, PI / 2, 0] });
  }
  return k.build(MATS);
}

// ---------- อาวุธ (หันไป +z) คืนกลุ่มพร้อมชิ้นที่หมุนได้ ----------
export function buildPart(id, colors) {
  const g = new THREE.Group(), k = new Kit(colors), out = { g, spin: null, axis: 'z', spinV: 0, muzzle: [0, .3, 1] };
  const base = () => k.add('mech', G.cyl(.3, .1, 20, .24), GUN, { p: [0, .05, 0] }).add('mech', G.box(.24, .18, .3, .04), DARK, { p: [0, .16, 0] });
  const sub = (fn, axis, v, p = [0, 0, 0]) => { const s = new Kit(colors); fn(s); const m = s.build(MATS); m.position.set(...p); g.add(m); out.spin = m; out.axis = axis; out.spinV = v; };
  switch (id) {
    case 'mg': base(); k.add('paint', G.box(.36, .32, .62, .06), 'trim', { p: [0, .38, -.12] }).add('mech', G.cyl(.2, .26, 18), GUN, { p: [-.28, .34, -.14], r: [0, 0, PI / 2] }).add('plast', G.box(.1, .06, .3, .02), DARK, { p: [0, .57, -.1] });
      sub(s => { for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; s.add('mech', G.cyl(.036, .92, 10), STEEL, { p: [Math.cos(a) * .1, Math.sin(a) * .1, .46], r: [PI / 2, 0, 0] }); } for (const z of [.2, .62, .86]) s.add('mech', G.cyl(.155, .06, 18), DARK, { p: [0, 0, z], r: [PI / 2, 0, 0] }); }, 'z', 30, [0, .38, .18]); out.muzzle = [0, .38, 1.15]; break;
    case 'shotgun': base(); k.add('paint', G.box(.42, .3, .6, .06), 'trim', { p: [0, .38, -.16] }).add('plast', G.box(.3, .12, .4, .04), '#7a4a22', { p: [0, .26, .3] }); for (const x of [-.1, .1]) k.add('mech', G.lathe([[.07, 0], [.095, 0], [.095, .9], [.12, .92], [.12, 1.02], [.075, 1.02], [.07, .3]], 16), GUN, { p: [x, .4, .1], r: [PI / 2, 0, 0] }); k.add('mech', G.box(.34, .06, .1, .02), CHROME, { p: [0, .4, .84] }); for (let i = 0; i < 4; i++) k.add('plast', G.cyl(.05, .16, 12), RED, { p: [.25, .5, -.36 + i * .12], r: [0, 0, PI / 2] }); out.muzzle = [0, .4, 1.18]; break;
    case 'disc': base(); k.add('paint', G.box(.7, .1, .8, .04), 'trim', { p: [0, .3, 0] }).add('paint', G.box(.7, .1, .8, .04), 'trim', { p: [0, .56, 0] }).add('mech', G.box(.08, .3, .7, .03), GUN, { p: [.33, .43, -.04], mir: 1 }).add('mech', G.box(.5, .24, .2, .04), GUN, { p: [0, .43, -.36] });
      sub(s => { s.add('mech', G.cyl(.34, .05, 24, .34, .01), CHROME); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; s.add('mech', new THREE.ConeGeometry(.08, .16, 4), CHROME, { p: [Math.cos(a) * .38, 0, Math.sin(a) * .38], r: [0, -a, -PI / 2 - .5], s: [1, 1, .4] }); } s.add('glow', G.torus(.2, .025, 6, 24), '#ffd23c', { r: [PI / 2, 0, 0], p: [0, .03, 0], k: 2 }); }, 'y', 14, [0, .43, .22]); out.muzzle = [0, .43, .8]; break;
    case 'ice': base(); k.add('plast', G.box(.32, .28, .5, .07), '#e9f6ff', { p: [0, .38, -.2] }).add('glass', G.ball(.23, 18, 14), '#58c8ff', { p: [0, .64, -.18] }).add('mech', G.torus(.15, .03), CHROME, { p: [0, .5, -.18], r: [PI / 2, 0, 0] }).add('mech', G.lathe([[.06, 0], [.11, 0], [.09, .5], [.17, .82], [.13, .82], [.06, .5]], 18), '#bfe9ff', { p: [0, .38, .05], r: [PI / 2, 0, 0] }).add('glow', G.ball(.07), '#8fe4ff', { p: [0, .38, .78], k: 2.4 }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .4; k.add('glass', new THREE.ConeGeometry(.05, .3, 5), '#9fe4ff', { p: [Math.cos(a) * .16, .38 + Math.sin(a) * .16, .62], r: [PI / 2 - Math.sin(a) * .5, 0, -Math.cos(a) * .5] }); } out.muzzle = [0, .38, .95]; break;
    case 'cannon': base(); k.add('paint', G.loft([[-.55, .24, .14, .5, .8, 4], [-.3, .32, .1, .64, .8, 4], [.2, .32, .1, .62, .8, 4], [.36, .22, .2, .54, .85, 4]], 20), 'trim').add('mech', G.lathe([[.1, 0], [.17, 0], [.15, .1], [.13, .75], [.13, .84], [.2, .86], [.2, 1.08], [.13, 1.1], [.1, 1.02]], 20), GUN, { p: [0, .38, .3], r: [PI / 2, 0, 0] }).add('mech', G.torus(.155, .03), '#ffcf5a', { p: [0, .38, .56] }); for (const x of [-.3, .3]) k.add('mech', G.cyl(.09, .08, 14), CHROME, { p: [x, .38, 0], r: [0, 0, PI / 2] }); out.muzzle = [0, .38, 1.42]; break;
    case 'laser': base(); k.add('plast', G.box(.34, .3, .6, .08), '#e9edf3', { p: [0, .38, -.18] }).add('paint', G.box(.36, .07, .5, .03), 'trim', { p: [0, .5, -.18] }); for (const s of [-1, 1]) k.add('mech', G.plate([[.05, -.07], [1.05, -.03], [1.15, .03], [.05, .1]], .06), STEEL, { p: [s * .13, .38, 0] }); k.add('glow', G.cyl(.05, 1.0, 12), '#ff3b6b', { p: [0, .38, .55], r: [PI / 2, 0, 0], k: 2.6 }); for (const z of [.3, .55, .8]) k.add('mech', G.torus(.15, .028), GUN, { p: [0, .38, z] }); k.add('glow', G.ball(.075), '#ff8fb0', { p: [0, .38, 1.08], k: 2.6 }); out.muzzle = [0, .38, 1.18]; break;
    case 'missile': base(); k.add('paint', G.box(.74, .5, .82, .07), 'main', { p: [0, .5, .02] }).add('mech', G.box(.78, .08, .5, .03), GUN, { p: [0, .5, .02] }); for (const x of [-.18, .18]) for (const y of [.39, .62]) k.add('plast', G.cyl(.105, .06, 16), '#0c0d12', { p: [x, y, .42], r: [PI / 2, 0, 0] }).add('plast', G.cyl(.075, .26, 14), '#f4f4f2', { p: [x, y, .4], r: [PI / 2, 0, 0] }).add('paint', G.lathe([[.075, 0], [.06, .1], [0, .18]], 14), RED, { p: [x, y, .52], r: [PI / 2, 0, 0] }); out.muzzle = [0, .5, .8]; break;
    case 'flame': base(); for (const x of [-.2, .2]) k.add('paint', G.lathe([[0, -.36], [.1, -.33], [.15, -.22], [.15, .22], [.1, .33], [0, .36]], 16), '#ff6a13', { p: [x, .4, -.3], r: [PI / 2, 0, 0] }).add('mech', G.torus(.155, .018), DARK, { p: [x, .4, -.3] }); k.add('mech', G.cyl(.1, .7, 16), GUN, { p: [0, .4, .3], r: [PI / 2, 0, 0] }).add('mech', G.lathe([[.1, 0], [.12, .02], [.2, .3], [.17, .3], [.08, .04]], 18), STEEL, { p: [0, .4, .62], r: [PI / 2, 0, 0] }).add('glow', G.cyl(.07, .06, 12), '#ff9a2a', { p: [0, .4, .72], r: [PI / 2, 0, 0], k: 2.6 }).add('mech', G.tube([[.2, .45, .05], [.22, .62, .25], [0, .52, .45]], .03, 12, .5), CHROME); out.muzzle = [0, .4, .98]; break;
    case 'tesla': k.add('mech', G.cyl(.34, .14, 22, .28), GUN, { p: [0, .07, 0] }).add('plast', G.cyl(.09, .8, 14), '#e9edf3', { p: [0, .5, 0] }); for (let i = 0; i < 6; i++) k.add('mech', G.torus(.24 - i * .022, .032, 8, 24), '#d98a3d', { p: [0, .2 + i * .1, 0], r: [PI / 2, 0, 0] }); k.add('mech', G.torus(.2, .07, 12, 26), CHROME, { p: [0, .9, 0], r: [PI / 2, 0, 0] }).add('glow', G.ball(.13), '#8fd8ff', { p: [0, .94, 0], k: 2.4 }); out.muzzle = [0, .95, 0]; break;
    case 'mine': k.add('plast', G.box(.92, .1, .8, .03), DARK, { p: [0, .06, 0] }).add('paint', G.box(.07, .4, .8, .03), 'trim', { p: [.46, .22, 0], mir: 1 }); for (let i = 0; i < 3; i++) k.add('mech', G.cyl(.3, .12, 22, .24), '#4a4f3b', { p: [0, .18 + i * .15, 0] }); mineTop(k, 0, .56, 0, 1); break;
    case 'oil': k.add('mech', G.box(.8, .1, .7, .03), GUN, { p: [0, .06, 0] }).add('paint', G.lathe([[0, -.42], [.27, -.42], [.29, -.38], [.27, -.34], [.27, -.13], [.29, -.1], [.27, -.07], [.27, .2], [.29, .23], [.27, .26], [.27, .38], [.29, .42], [0, .42]], 24), 'trim', { p: [0, .4, 0], r: [0, 0, PI / 2] }).add('mech', G.tube([[0, .3, .2], [0, .24, .42], [0, .1, .52]], .06, 10, .5), DARK).add('plast', G.lathe([[.1, 0], [.11, .02], [0, .03]], 14), '#0d0b12', { p: [0, .62, .2], r: [.9, 0, 0] }); break;
    case 'nail': k.add('mech', G.plate([[-.36, .08], [.3, .08], [.44, .24], [.36, .62], [-.36, .62]], .8), '#707783').add('paint', G.box(.84, .07, .8, .03), 'trim', { p: [0, .63, 0] }).add('plast', G.box(.68, .1, .62, .03), '#101116', { p: [0, .66, 0] }); for (let i = 0; i < 7; i++) nailAt(k, ((i * 37) % 60) / 100 - .3, .74, ((i * 53) % 50) / 100 - .25, .85, i); break;
    case 'glue': k.add('paint', G.lathe([[0, 0], [.34, 0], [.38, .06], [.36, .5], [.4, .54], [.38, .58], [.32, .58]], 24), 'trim', { p: [0, .02, 0] }).add('paint', G.lathe([[0, .1], [.2, .09], [.33, .02], [.33, -.04]], 24), '#fff0a8', { p: [0, .56, 0] }).add('paint', G.lathe([[0, 0], [.07, -.02], [.08, -.2], [.05, -.27], [0, -.29]], 12), '#fff0a8', { p: [.3, .6, .2] }).add('mech', G.cyl(.08, .3, 14), GUN, { p: [0, .26, .42], r: [PI / 2, 0, 0] }); break;
    case 'blade': k.add('mech', G.cyl(.2, .18, 18), GUN, { p: [0, .09, 0] }).add('mech', G.box(.2, .12, 1.0, .04), GUN, { p: [0, .14, .5] }).add('paint', G.cyl(.17, .2, 18), 'trim', { p: [0, .24, 1.0] });
      sub(s => { for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2, b = new THREE.Matrix4().makeRotationY(a); const p = G.plate([[.1, -.06], [1.1, -.1], [1.55, .02], [1.1, .1], [.1, .07]], .035, .012); p.rotateZ(PI / 2); p.applyMatrix4(b); s.add('mech', p, CHROME); const q = G.box(.2, .07, .16, .03); q.translate(0, 0, .3); q.applyMatrix4(b); s.add('paint', q, 'main'); } s.add('mech', G.cyl(.18, .12, 18, .1), '#ffcf5a'); }, 'y', 17, [0, .4, 1.0]); out.muzzle = [0, .4, 1]; break;
    case 'armor': k.add('mech', G.plate([[.12, -.32], [.3, -.38], [.42, -.1], [.42, .32], [.3, .56], [.12, .5]], 1.62, .04), '#8d949f').add('paint', G.box(1.3, .14, .05, .02), '#ffc400', { p: [0, .18, .45] }); for (let i = 0; i < 6; i++) k.add('plast', G.box(.1, .145, .055, .01), DARK, { p: [-.55 + i * .22, .18, .455], r: [0, 0, -.5] }); for (const x of [-.7, .7]) for (const y of [-.12, .34]) k.add('mech', G.cyl(.05, .06, 10), CHROME, { p: [x, y, .45], r: [PI / 2, 0, 0] }); k.add('mech', G.box(.3, .2, .3, .04), GUN, { p: [0, .1, .02] }); break;
    case 'jet': k.add('mech', G.box(.16, .2, .4, .04), GUN, { p: [0, .08, 0] }).add('paint', G.lathe([[.2, -.62], [.28, -.6], [.31, -.3], [.29, .3], [.22, .52]], 24), 'trim', { p: [0, .38, 0], r: [-PI / 2, 0, 0] }).add('mech', G.lathe([[.18, .4], [.23, .48], [.26, .78], [.2, .78], [.15, .5]], 22), STEEL, { p: [0, .38, 0], r: [-PI / 2, 0, 0] }).add('mech', G.torus(.24, .035), CHROME, { p: [0, .38, .6] }).add('glow', G.cyl(.15, .04, 16), '#ff8a2a', { p: [0, .38, -.55], r: [PI / 2, 0, 0], k: 2.2 });
      sub(s => { for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; s.add('mech', G.box(.05, .2, .02, .005), STEEL, { p: [-Math.sin(a) * .11, Math.cos(a) * .11, 0], r: [0, .5, a] }); } s.add('mech', G.lathe([[.06, 0], [.04, .08], [0, .1]], 12), CHROME, { r: [PI / 2, 0, 0] }); }, 'z', 22, [0, .38, .55]); out.muzzle = [0, .38, -.8]; break;
  }
  g.add(k.build(MATS)); return out;
}
function mineTop(k, x, y, z, s) { k.add('mech', G.cyl(.1 * s, .08 * s, 14), DARK, { p: [x, y + .06 * s, z] }).add('glow', G.cyl(.06 * s, .05 * s, 12), '#ff2a2a', { p: [x, y + .11 * s, z], k: 2.6 }); }
function nailAt(k, x, y, z, s, i) { const D = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]], e = new THREE.Euler(i, i * 2.3, i * .7); for (const d of D) { const v = new THREE.Vector3(...d).normalize().applyEuler(e), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v), c = new THREE.ConeGeometry(.032 * s, .2 * s, 5); c.translate(0, .1 * s, 0); c.applyQuaternion(q); c.translate(x, y, z); k.add('mech', c, CHROME); } }

// กับดักบนพื้น
export function buildTrap(type, r) {
  const k = new Kit(), g = new THREE.Group();
  if (type === 'mine') { k.add('mech', G.cyl(.95, .3, 28, .7), '#4d5340', { p: [0, .18, 0] }).add('mech', G.torus(.72, .07), '#ffc400', { p: [0, .3, 0], r: [PI / 2, 0, 0] }); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; k.add('mech', new THREE.ConeGeometry(.08, .3, 8), CHROME, { p: [Math.cos(a) * .85, .42, Math.sin(a) * .85], r: [Math.sin(a) * .6, 0, -Math.cos(a) * .6] }); } mineTop(k, 0, .32, 0, 2.6); }
  else if (type === 'nail') { for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26) * r; nailAt(k, Math.cos(a) * q, .12, Math.sin(a) * q * .62, 2.3, i); } }
  else { const col = type === 'oil' ? '#07060b' : '#ffe27a', pts = [], N = 40; for (let i = 0; i < N; i++) { const a = i / N * PI * 2; pts.push(1 + .13 * Math.sin(a * 3 + 1) + .09 * Math.sin(a * 5) + .05 * Math.sin(a * 9 + 2)); } const pos = [0, type === 'oil' ? .07 : .2, 0], idx = []; for (const [f, y] of [[.55, type === 'oil' ? .07 : .22], [.86, type === 'oil' ? .06 : .16], [1, .02]]) for (let i = 0; i < N; i++) { const a = i / N * PI * 2, q = pts[i] * r * f; pos.push(Math.cos(a) * q, y, Math.sin(a) * q); } for (let i = 0; i < N; i++) { const j = (i + 1) % N; idx.push(0, 1 + j, 1 + i); for (let s = 0; s < 2; s++) { const a = 1 + s * N + i, b = 1 + s * N + j; idx.push(a, b, a + N, b, b + N, a + N); } } const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setIndex(idx); m.computeVertexNormals(); k.add(type === 'oil' ? 'glass' : 'paint', m, col); if (type === 'glue') for (let i = 0; i < 7; i++) { const a = i * 2.1, q = r * (.25 + (i % 3) * .2); k.add('paint', G.ball(.3 + (i % 2) * .16, 12, 8), '#fff0a8', { p: [Math.cos(a) * q, .16, Math.sin(a) * q], s: [1, .5, 1] }); } }
  g.add(k.build(MATS)); return g;
}

// ---------- ประกอบทั้งคัน ----------
export function buildCar(d) {
  const f = frameOf(d), lay = layoutOf(d), main = PAINTS[d.paint], trim = PAINTS[d.trim], colors = { main, trim }, root = new THREE.Group(), body = new THREE.Group(), lift = new THREE.Group(), skin = new THREE.MeshPhysicalMaterial({ map: skinTexture(d, main, trim), roughness: .32, metalness: .12, clearcoat: 1, clearcoatRoughness: .05 });
  const rig = { root, body, lift, frame: f, wheels: [], slots: {}, panels: [], wing: null, jets: f.tail.jets.flatMap(j => (j[0] ? [1, -1] : [1]).map(s => [j[0] * s, j[1] + lay.y, j[2]])), pieces: [], mods: {}, skin, design: d }; root.add(body); body.add(lift); lift.position.y = lay.y;
  const mats = { ...MATS, skin }, piece = (o, from, t) => rig.pieces.push({ o, home: o.position.clone(), from: new THREE.Vector3(...from), t });
  const mod = (name, fn, from, t, jz) => { const k = new Kit(colors); fn(k); if (jz) coupler(k, jz); const g = k.build(mats); lift.add(g); rig.mods[name] = g; piece(g, from, t); };
  mod('cab', CAB[f.cab.id], [0, 4.4, 0], 0); mod('head', HEAD[f.head.id], [0, 1.6, 4.6], .14, J1); mod('tail', TAIL[f.tail.id], [0, 1.6, -4.6], .26, J2);
  for (const w of lay.wheels) { const s = new THREE.Group(), hover = w.kind === 'hover', m = buildWheel(w.kind, w.r, w.w, colors); s.position.set(w.x, w.r * (hover ? .72 : 1), w.z); s.add(m); root.add(s); rig.wheels.push({ g: s, m, r: w.r, front: w.front, x: w.x, y: s.position.y, hover }); piece(s, [w.x * 2.6 || 0, .4, w.z * 1.3], .4 + rig.wheels.length * .03); }
  const pn = PANEL[f.cab.id]; for (const s of [1, -1]) { const h = new THREE.Group(), k = new Kit(colors); h.position.set(s * pn[0], pn[1] - pn[4] / 2, pn[2]); k.add('paint', G.box(.07, pn[4], pn[3], .03), 'trim', { p: [0, pn[4] / 2, 0] }).add('mech', G.cyl(.05, pn[3] * .9, 10), GUN, { r: [PI / 2, 0, 0] }); for (const z of [-.3, 0, .3]) k.add('glow', G.box(.02, pn[4] * .62, .08, .01), '#ffb53c', { p: [-s * .045, pn[4] / 2, z * pn[3]], k: 2.6 }); h.add(k.build(MATS)); lift.add(h); rig.panels.push({ g: h, s }); piece(h, [s * 2.4, .6, 0], .56); }
  if (f.tail.wing) { const [y, z, w, dpt, L] = f.tail.wing, h = new THREE.Group(), k = new Kit(colors); h.position.set(0, y, z); k.add('paint', G.plate([[-dpt / 2, .02], [-dpt * .2, 0], [dpt / 2, .02], [dpt * .42, .08], [0, .1], [-dpt / 2, .05]], w, .012), 'trim').add('paint', G.box(.05, .34, dpt * 1.15, .02), 'main', { p: [w / 2, .02, 0], mir: 1 }).add('mech', G.box(.05, L, .16, .02), GUN, { p: [w * .28, -L / 2, .04], mir: 1 }); h.add(k.build(MATS)); lift.add(h); rig.wing = { g: h, y, z }; piece(h, [0, 2.2, -1.6], .6); }
  // อาวุธแต่ละจุด
  SLOTS.forEach((s, i) => {
    const id = d.slots[s.id], m = new THREE.Group(), p = lay.slots[s.id]; m.position.set(p[0], p[1] - lay.y, p[2]); lift.add(m); rig.slots[s.id] = { g: m, part: null }; if (!partOf(id)) return;
    const q = buildPart(id, colors), side = s.id === 'left' || s.id === 'right', sg = p[0] >= 0 ? 1 : -1, yaw = new THREE.Group(), small = s.id === 'fl' || s.id === 'fr'; m.add(yaw); yaw.add(q.g); if (small) yaw.scale.setScalar(.86);
    if (id === 'jet') { if (side) q.g.position.set(sg * .34, -.32, -.15); } else { yaw.rotation.y = s.aim; if (side) q.g.position.set(0, id === 'armor' ? -.1 : -.12, id === 'armor' ? -.1 : id === 'blade' ? .05 : .32); if (id === 'armor' && s.turret) { q.g.rotation.x = -PI / 2; q.g.position.set(0, -.15, .1); } }
    if (side && id !== 'armor') { const k = new Kit(colors); k.add('mech', G.box(id === 'blade' ? .3 : .62, .1, .34, .03), GUN, { p: [sg * (id === 'blade' ? .1 : .22), -.16, id === 'jet' ? -.15 : 0] }); m.add(k.build(MATS)); }
    Object.assign(rig.slots[s.id], { part: id, yaw, turret: s.turret, art: q }); piece(m, side || small ? [sg * 3.2, .8, 0] : s.turret ? [0, 3.4, 0] : [0, 1.2, p[2] > 0 ? 2.6 : -2.6], .66 + i * .04);
  });
  rig.dispose = () => { skin.map.dispose(); skin.dispose(); root.traverse(o => o.geometry && o.geometry.dispose()); };
  return rig;
}

const back = t => { const c = 1.6; t = Math.min(1, Math.max(0, t)); return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
// t 0..1 = จังหวะประกอบร่าง ชิ้นส่วนลอยเข้ามาล็อกทีละชิ้น คืนจำนวนชิ้นที่เข้าที่แล้ว
export function assemble(rig, t) { let n = 0; for (const p of rig.pieces) { const k = Math.min(1, Math.max(0, (t - p.t * .72) / .3)), e = back(k); if (k >= 1) n++; p.o.position.copy(p.home).addScaledVector(p.from, 1 - e); p.o.scale.setScalar(k <= 0 ? .001 : Math.min(1, .3 + k)); } return n; }

// ท่าทางต่อเฟรม: หมุนล้อ เลี้ยว กางเกราะ หมุนป้อม
export function poseCar(rig, o, dt) {
  const { spin = 0, steer = 0, open = 0, roll = 0, pitch = 0, bounce = 0, slots } = o; rig.open = (rig.open ?? 0) + (open - (rig.open ?? 0)) * Math.min(1, dt * 9); const q = rig.open;
  rig.body.rotation.set(pitch, 0, roll); rig.body.position.y = bounce + q * .1;
  for (const w of rig.wheels) { if (w.hover) { w.m.rotation.y += dt * 5; w.g.rotation.z = roll * .6 - steer * .12; w.g.position.y = w.y + Math.sin(performance.now() / 260 + w.g.position.z) * .04; } else { w.m.rotation.x += spin / w.r * dt; if (w.front) w.g.rotation.y = -steer * .42; } }
  for (const p of rig.panels) p.g.rotation.z = -p.s * q * 1.15; if (rig.wing) { rig.wing.g.position.y = rig.wing.y + q * .3; rig.wing.g.rotation.x = -q * .35; }
  for (const id in rig.slots) { const s = rig.slots[id]; if (!s.part) continue; const w = slots && slots[id], a = s.art; const kick = w ? w.kick || 0 : 0; a.g.scale.setScalar(1 + q * .32); if (s.turret && w && partOf(s.part).type === 'gun') s.yaw.rotation.y = w.ang; if (a.spin) { const v = s.part === 'mg' ? (kick > 0 ? a.spinV : 1.2) : a.spinV * (o.emp ? .1 : 1) * (1 + q); a.spin.rotation[a.axis] += v * dt; } if (['mg', 'cannon', 'laser', 'missile', 'shotgun', 'disc', 'ice'].includes(s.part)) a.g.position.z = (a.z0 ??= a.g.position.z) - kick * (s.part === 'cannon' || s.part === 'shotgun' ? .3 : .07); }
}
