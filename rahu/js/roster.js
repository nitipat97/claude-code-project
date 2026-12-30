// ข้อมูลนักสู้: รูปร่าง ค่าพลัง ท่า และบทพูด
'use strict';

// ท่าพื้นฐานใช้ร่วมกันทุกตัว แล้วปรับระยะ ความแรง ความเร็วตามนักสู้
// su=ก่อนออก ac=ช่วงโดน re=หลังออก box=[x,y,กว้าง,สูง] lv: m กลาง l ล่าง h บน g ทุ่ม
const NORMALS = {
  A:  { rank: 1, su: 4, ac: 4, re: 8,  dmg: 34, box: [14, -156, 72, 34], lv: 'm', hs: 15, bs: 11, kb: 4.2, pose: ['jab0', 'jab1'], snd: 'light' },
  B:  { rank: 2, su: 9, ac: 5, re: 17, dmg: 78, box: [16, -150, 100, 66], lv: 'm', hs: 21, bs: 15, kb: 7.5, pose: ['kick0', 'kick1'], snd: 'heavy' },
  cA: { rank: 1, su: 5, ac: 4, re: 9,  dmg: 30, box: [14, -104, 74, 40], lv: 'l', hs: 14, bs: 11, kb: 4.4, pose: ['cjab0', 'cjab1'], snd: 'light', low: 1 },
  cB: { rank: 2, su: 9, ac: 5, re: 20, dmg: 70, box: [10, -40, 112, 40], lv: 'l', hs: 22, bs: 14, kb: 5, kd: 1, launch: -7, pose: ['sweep0', 'sweep1'], snd: 'heavy', low: 1 },
  jA: { rank: 1, su: 4, ac: 12, re: 6, dmg: 38, box: [4, -122, 66, 62], lv: 'h', hs: 17, bs: 12, kb: 4, pose: ['jp0', 'jp1'], snd: 'light', airOnly: 1 },
  jB: { rank: 2, su: 7, ac: 12, re: 8, dmg: 74, box: [0, -100, 88, 66], lv: 'h', hs: 21, bs: 15, kb: 5.5, pose: ['jk0', 'jk1'], snd: 'heavy', airOnly: 1 },
  E:  { rank: 5, su: 4, ac: 3, re: 20, dmg: 120, box: [0, -150, 66, 120], lv: 'g', hs: 0, bs: 0, kb: 0, pose: ['grab', 'grab'], snd: 'whoosh', throw: 1 },
};

const ROSTER = {};
const ORDER = ['phloeng', 'mali', 'thong', 'tuk', 'nam', 'ngao'];

ROSTER.phloeng = {
  id: 'phloeng', name: 'เพลิง', role: 'กุ๊กตลาดโต้รุ่ง', stage: 'market',
  bio: 'ผัดข้าวอยู่ดี ๆ เสี้ยวตะวันก็หล่นลงกระทะ ตั้งแต่นั้นไฟเตาก็ฟังคำสั่ง',
  stat: [4, 3, 3], hp: 1.04, pw: 1.07, spd: 4.1, jump: 17.4, reach: 1, sc: 1.06,
  pal: { main: '#e2452b', sub: '#fff4e2', dark: '#27304f', skin: '#d9935f', hair: '#2a1512', acc: '#ffc02e' },
  alt: { main: '#0f7f78', sub: '#fff4e2', dark: '#4a2136', skin: '#d9935f', hair: '#3b2a1a', acc: '#ff7a4a' },
  s1: { n: 'ไฟกระทะ', d: 'ซัดลูกไฟจากกระทะไปข้างหน้า' }, s2: { n: 'สะบัดกระทะ', d: 'เสยขึ้นฟ้า สวนคนกระโดด' }, s3: { n: 'ผัดไฟแดง', d: 'พุ่งรัวตะหลิวสามที' },
  su: { n: 'โหมไฟทั้งตลาด', d: 'เสาไฟไล่ลุกข้ามจอ' }, ai: { far: 's1', mid: 's3', keep: 170 },
};
ROSTER.mali = {
  id: 'mali', name: 'มะลิ', role: 'นางรำร้อยมาลัย', stage: 'pier',
  bio: 'ร้อยพวงมาลัยขายที่ท่าน้ำ รำแก้บนตอนเย็น เสี้ยวตะวันทำให้มาลัยยาวได้ตามใจ',
  stat: [2, 4, 5], hp: .92, pw: .9, spd: 4.4, jump: 18.2, reach: 1.24, sc: 1.0,
  pal: { main: '#e0357a', sub: '#fff1de', dark: '#0f7a5c', skin: '#e3a878', hair: '#25131c', acc: '#ffcf3f' },
  alt: { main: '#f08a1d', sub: '#fff1de', dark: '#7a1f4a', skin: '#e3a878', hair: '#3a1a10', acc: '#8fe3c4' },
  s1: { n: 'มาลัยเวียน', d: 'ขว้างมาลัยไปแล้ววนกลับมือ' }, s2: { n: 'บุปผาหมุน', d: 'หมุนตัวลอย โดนรอบทิศ' }, s3: { n: 'แส้อุบะ', d: 'ตวัดมาลัยยาว ดึงศัตรูเข้าหา' },
  su: { n: 'พายุดอกรัก', d: 'กลีบดอกไม้เชือดทั้งจอ' }, ai: { far: 's1', mid: 's3', keep: 240 },
};
ROSTER.thong = {
  id: 'thong', name: 'ทองก้อน', role: 'คนแบกระฆังวัด', stage: 'temple',
  bio: 'แบกระฆังขึ้นเขามาสามสิบปีไม่เคยวาง เสี้ยวตะวันฝังอยู่ในเนื้อทองของระฆังพอดี',
  stat: [5, 1, 2], hp: 1.13, pw: 1.13, spd: 2.7, jump: 15.6, reach: 1.05, sc: 1.2,
  pal: { main: '#c98a2b', sub: '#f3d9a4', dark: '#6b1f2a', skin: '#b87444', hair: '#efe6d8', acc: '#ffd76a' },
  alt: { main: '#5f8f86', sub: '#d7ebe0', dark: '#2c3a63', skin: '#b87444', hair: '#2a1a14', acc: '#bff0dc' },
  s1: { n: 'คลื่นระฆัง', d: 'คลื่นเสียงก้อนใหญ่ ช้าแต่แรง' }, s2: { n: 'โขกระฆัง', d: 'พุ่งโขก ทนรับได้หนึ่งที' }, s3: { n: 'อุ้มฟาดธรณี', d: 'วิ่งจับทุ่ม กันไม่ได้' },
  su: { n: 'เหง่งหง่างสะท้านฟ้า', d: 'ระฆังยักษ์หล่นทับศัตรู' }, ai: { far: 's1', mid: 's3', keep: 90 },
};
ROSTER.tuk = {
  id: 'tuk', name: 'ตุ๊ก', role: 'ช่างซิ่งสามล้อ', stage: 'express',
  bio: 'แต่งรถสามล้อจนลมแพ้ เอาท่อไอเสียมาสวมแขน เสี้ยวตะวันอยู่ในหัวเทียน',
  stat: [3, 5, 2], hp: 1, pw: 1.08, spd: 5.3, jump: 18.4, reach: 1.02, sc: .98,
  pal: { main: '#ffcb1f', sub: '#1f6fd6', dark: '#1d3f8f', skin: '#c98556', hair: '#ff5a3c', acc: '#ff5a3c' },
  alt: { main: '#ff6f91', sub: '#1f8f7a', dark: '#175a52', skin: '#c98556', hair: '#2a6fd6', acc: '#ffe27a' },
  s1: { n: 'ปล่อยล้อ', d: 'ยางกลิ้งเลียดพื้น ต้องกันล่าง' }, s2: { n: 'ดริฟต์เสยฟ้า', d: 'เตะเสยพร้อมควันล้อ' }, s3: { n: 'บิดมิดไมล์', d: 'พุ่งชนเร็วที่สุดในเกม' },
  su: { n: 'สามล้อซิ่งนรก', d: 'เรียกรถสามล้อพุ่งชนข้ามจอ' }, ai: { far: 's3', mid: 's1', keep: 80 },
};
ROSTER.nam = {
  id: 'nam', name: 'น้ำค้าง', role: 'เจ้าของโรงน้ำแข็ง', stage: 'ice',
  bio: 'คุมโรงน้ำแข็งเก่าริมคลองคนเดียว เสี้ยวตะวันกลับทำให้มือเย็นกว่าเดิม',
  stat: [3, 2, 4], hp: 1.08, pw: 1.09, spd: 3.6, jump: 16.8, reach: 1.16, sc: 1.07,
  pal: { main: '#1f86b8', sub: '#f2fbff', dark: '#14405f', skin: '#dba071', hair: '#1b1420', acc: '#9fe8ff' },
  alt: { main: '#b8324a', sub: '#fff2ea', dark: '#4a1530', skin: '#dba071', hair: '#1b1420', acc: '#ffc9b0' },
  s1: { n: 'โยนน้ำแข็งมือ', d: 'ก้อนน้ำแข็งลอยโค้ง โดนแล้วค้าง' }, s2: { n: 'หนามน้ำแข็ง', d: 'แท่งน้ำแข็งแทงขึ้นจากพื้น' }, s3: { n: 'สไลด์ลานเย็น', d: 'ไถลเตะล่างล้มศัตรู' },
  su: { n: 'หิมะตกพระนคร', d: 'กำแพงน้ำแข็งถล่มเป็นแนว' }, ai: { far: 's1', mid: 's2', keep: 220 },
};
ROSTER.ngao = {
  id: 'ngao', name: 'ครูเงา', role: 'นายหนังเร่', stage: 'theatre',
  bio: 'เชิดหนังมาหกสิบปี ตาไม่ค่อยเห็นแล้ว แต่เงาทุกตัวในเมืองยังจำเสียงครูได้',
  stat: [3, 3, 4], hp: .92, pw: 1.04, spd: 3.6, jump: 17.6, reach: 1.1, sc: 1.02,
  pal: { main: '#3f5a2c', sub: '#e8c98a', dark: '#241a20', skin: '#a9693f', hair: '#f4efe6', acc: '#ffdf8a' },
  alt: { main: '#8a3a22', sub: '#f0e2c4', dark: '#1c2a3a', skin: '#a9693f', hair: '#cfd6dc', acc: '#9fe0d0' },
  s1: { n: 'หนังเชิด', d: 'ตัวหนังบินตามหาศัตรู' }, s2: { n: 'เงาสลับ', d: 'มุดเงาไปโผล่ข้างหลัง' }, s3: { n: 'มือใต้เงา', d: 'มือดำผุดใต้เท้าศัตรู' },
  su: { n: 'รอบดึกโรงหนัง', d: 'ขึงจอทั้งฉาก ให้เงารุม' }, ai: { far: 's3', mid: 's2', keep: 230 },
};
ROSTER.rahu = {
  id: 'rahu', name: 'กาฬราหู', role: 'เงาที่กลืนตะวัน', stage: 'belly', boss: 1,
  bio: 'ถูกล่ามไว้ก้นแม่น้ำพันปี หิวแสงจนกลืนตะวันลงไปทั้งดวง',
  stat: [5, 3, 5], hp: 1.2, pw: 1.08, spd: 3.3, jump: 16.4, reach: 1.22, sc: 1.24,
  pal: { main: '#5a1638', sub: '#ff7a2e', dark: '#1c0a18', skin: '#3c1532', hair: '#12060e', acc: '#ffb52e' },
  alt: { main: '#16485a', sub: '#5fe0ff', dark: '#08161c', skin: '#143240', hair: '#040c10', acc: '#d8fbff' },
  s1: { n: 'ลูกคราส', d: 'ลูกมืดลอยช้า โดนหลายที' }, s2: { n: 'กรงเล็บคว้าฟ้า', d: 'ตะปบเสยขึ้น' }, s3: { n: 'เขมือบ', d: 'พุ่งงับ กันไม่ได้' },
  su: { n: 'กลืนตะวัน', d: 'ดูดทุกอย่างแล้วระเบิดแสง' }, ai: { far: 's1', mid: 's3', keep: 160 },
};

// ---------- ท่าพิเศษ ----------
// at = { เฟรม: f(นักสู้, สนาม) } สร้างกระสุนหรือเอฟเฟกต์
const SP = { rank: 3, special: 1, chip: .14, hs: 24, bs: 17 };
const mv = (base, o) => Object.assign({}, SP, base, o);
const SUPER = { rank: 4, special: 1, su: 14, ac: 1, re: 40, dmg: 0, box: null, chip: .18, isSuper: 1, inv: 34, pose: ['cast0', 'cast1'], snd: 'super' };

Object.assign(ROSTER.phloeng.s1, mv({ su: 12, ac: 1, re: 24, box: null, pose: ['cast0', 'cast1'], snd: 'fire' }, { at: { 13: (f, g) => g.shot(f, { kind: 'fire', x: 62, y: -112, vx: 8.2, w: 50, h: 46, dmg: 82, kb: 7 }) } }));
Object.assign(ROSTER.phloeng.s2, mv({ su: 5, ac: 14, re: 26, dmg: 118, box: [-6, -226, 82, 190], pose: ['upper0', 'upper1'], snd: 'fire', inv: 11, up: -15.5, vx: 3.2, launch: -13, kb: 4, kd: 1 }, { trail: 'fire' }));
Object.assign(ROSTER.phloeng.s3, mv({ su: 9, ac: 26, re: 16, dmg: 40, box: [6, -150, 86, 90], pose: ['rush0', 'rush1', 'rush2'], snd: 'whoosh', vx: 7.4, hits: 3, gap: 8, kb: 5, hs: 22 }, { trail: 'fire', lastKd: 1 }));
Object.assign(ROSTER.phloeng.su, SUPER, { at: { 15: (f, g) => { for (let i = 0; i < 7; i++) g.shot(f, { kind: 'pillar', x: 70 + i * 118, y: -120, w: 96, h: 240, dmg: 62, hits: 1, delay: i * 7, life: 26, kb: 6, launch: -8, kd: i > 4, ground: 1, grp: 'p' + g.uid + (i >> 1), unblock: 0 }); } } });

Object.assign(ROSTER.mali.s1, mv({ su: 12, ac: 1, re: 20, box: null, pose: ['cast0', 'cast1'], snd: 'whoosh' }, { at: { 13: (f, g) => g.shot(f, { kind: 'garland', x: 56, y: -116, vx: 12.5, ax: -.34, w: 54, h: 40, dmg: 46, hits: 2, gap: 20, life: 76, kb: 4 }) } }));
Object.assign(ROSTER.mali.s2, mv({ su: 5, ac: 20, re: 20, dmg: 40, box: [-74, -200, 148, 160], pose: ['upper0', 'spin'], snd: 'whoosh', inv: 9, up: -13, vx: 2, hits: 3, gap: 6, launch: -9, kb: 3, kd: 1 }, { trail: 'petal', spin: 1 }));
Object.assign(ROSTER.mali.s3, mv({ su: 13, ac: 6, re: 22, dmg: 86, box: [30, -148, 232, 44], pose: ['whip0', 'whip1'], snd: 'whip', kb: -15, hs: 27 }, { whip: 1 }));
Object.assign(ROSTER.mali.su, SUPER, { at: { 15: (f, g) => g.shot(f, { kind: 'petals', x: 0, y: -170, w: 1500, h: 400, dmg: 42, hits: 8, gap: 8, life: 86, kb: 1.5, hs: 26, screen: 1, lastKd: 1, solid: 1 }) } });

Object.assign(ROSTER.thong.s1, mv({ su: 16, ac: 1, re: 26, box: null, pose: ['slam0', 'cast1'], snd: 'bell' }, { at: { 17: (f, g) => g.shot(f, { kind: 'ring', x: 70, y: -110, vx: 5.2, w: 74, h: 128, dmg: 96, hits: 1, life: 62, kb: 10, tough: 2 }) } }));
Object.assign(ROSTER.thong.s2, mv({ su: 8, ac: 13, re: 24, dmg: 126, box: [0, -210, 84, 160], pose: ['upper0', 'head'], snd: 'bell', armor: 20, up: -11.5, vx: 5, launch: -12, kb: 6, kd: 1 }, {}));
Object.assign(ROSTER.thong.s3, mv({ su: 9, ac: 16, re: 26, dmg: 150, box: [0, -170, 72, 150], lv: 'g', pose: ['rush0', 'grab'], snd: 'whoosh', vx: 6.4, throw: 1, armor: 14 }, {}));
Object.assign(ROSTER.thong.su, SUPER, { re: 52, at: { 15: (f, g) => { const o = g.foe(f); g.shot(f, { kind: 'bigbell', abs: 1, x: Math.max(90, Math.min(1310, o.x + o.vx * 14)), y: -760, vy: 0, g: 1.25, w: 210, h: 220, dmg: 330, hits: 1, life: 100, kb: 3, launch: -10, kd: 1, ground: 1, solid: 1 }); } } });

Object.assign(ROSTER.tuk.s1, mv({ su: 10, ac: 1, re: 17, box: null, pose: ['sweep0', 'cast1'], snd: 'engine' }, { at: { 12: (f, g) => g.shot(f, { kind: 'tire', x: 50, y: -28, vx: 9.8, w: 50, h: 54, dmg: 80, lv: 'l', kb: 6, launch: -7 }) } }));
Object.assign(ROSTER.tuk.s2, mv({ su: 4, ac: 13, re: 24, dmg: 54, box: [-8, -214, 90, 180], pose: ['upper0', 'flip'], snd: 'engine', inv: 9, up: -16, vx: 3.6, hits: 2, gap: 6, launch: -12, kb: 4, kd: 1 }, { trail: 'smoke', spin: -1 }));
Object.assign(ROSTER.tuk.s3, mv({ su: 7, ac: 17, re: 15, dmg: 92, box: [0, -150, 78, 110], pose: ['rush0', 'rush1'], snd: 'engine', vx: 14, kb: 9, hs: 25 }, { trail: 'smoke' }));
Object.assign(ROSTER.tuk.su, SUPER, { at: { 15: (f, g) => g.shot(f, { kind: 'tuktuk', abs: 1, x: f.x - f.face * 520, y: -92, vx: 21, w: 230, h: 176, dmg: 76, hits: 4, gap: 4, life: 90, kb: 13, launch: -9, kd: 1, solid: 1 }) } });

Object.assign(ROSTER.nam.s1, mv({ su: 13, ac: 1, re: 22, box: null, pose: ['slam0', 'cast1'], snd: 'ice' }, { at: { 14: (f, g) => g.shot(f, { kind: 'cube', x: 54, y: -150, vx: 8.6, vy: -6, g: .36, w: 52, h: 52, dmg: 74, kb: 3, hs: 34, freeze: 1 }) } }));
Object.assign(ROSTER.nam.s2, mv({ su: 8, ac: 1, re: 26, box: null, inv: 7, pose: ['slam0', 'slam1'], snd: 'ice' }, { at: { 9: (f, g) => { g.shot(f, { kind: 'spike', x: 74, y: -92, w: 92, h: 184, dmg: 108, life: 24, launch: -12, kd: 1, kb: 3, ground: 1 }); } } }));
Object.assign(ROSTER.nam.s3, mv({ su: 9, ac: 20, re: 17, dmg: 84, box: [0, -44, 100, 44], lv: 'l', pose: ['sweep0', 'slide'], snd: 'whoosh', vx: 9.6, kb: 5, launch: -7, kd: 1, low: 1 }, { trail: 'ice' }));
Object.assign(ROSTER.nam.su, SUPER, { at: { 15: (f, g) => { for (let i = 0; i < 6; i++) g.shot(f, { kind: 'spike', big: 1, x: 84 + i * 132, y: -150, w: 130, h: 300, dmg: 88, delay: i * 8, life: 34, launch: -10, kd: 1, kb: 7, ground: 1, freeze: 1, grp: 'i' + g.uid + (i >> 1) }); } } });

Object.assign(ROSTER.ngao.s1, mv({ su: 13, ac: 1, re: 23, box: null, pose: ['cast0', 'cast1'], snd: 'whoosh' }, { at: { 14: (f, g) => g.shot(f, { kind: 'puppet', x: 58, y: -128, vx: 5.6, w: 48, h: 62, dmg: 76, life: 130, kb: 6, home: 1 }) } }));
Object.assign(ROSTER.ngao.s2, mv({ su: 21, ac: 5, re: 23, dmg: 82, box: [0, -154, 92, 90], pose: ['cast0', 'kick1'], snd: 'shadow', inv: 17, kb: 8, hs: 25 }, { fade: [4, 18], at: { 12: (f, g) => { const o = g.foe(f); f.x = o.x - (f.face * -1) * 74; f.x = Math.max(40, Math.min(1360, f.x)); f.face = o.x > f.x ? 1 : -1; } } }));
Object.assign(ROSTER.ngao.s3, mv({ su: 15, ac: 1, re: 26, box: null, pose: ['slam0', 'slam1'], snd: 'shadow' }, { at: { 16: (f, g) => g.shot(f, { kind: 'hands', abs: 1, x: g.foe(f).x, y: -62, w: 84, h: 124, dmg: 82, delay: 13, life: 26, lv: 'l', launch: -9, kd: 1, kb: 1, ground: 1 }) } }));
Object.assign(ROSTER.ngao.su, SUPER, { at: { 15: (f, g) => g.shot(f, { kind: 'cinema', x: 0, y: -170, w: 1500, h: 400, dmg: 48, hits: 7, gap: 10, life: 100, kb: 1, hs: 30, screen: 1, lastKd: 1, solid: 1 }) } });

Object.assign(ROSTER.rahu.s1, mv({ su: 17, ac: 1, re: 25, box: null, pose: ['cast0', 'cast1'], snd: 'shadow' }, { at: { 18: (f, g) => g.shot(f, { kind: 'orb', x: 80, y: -130, vx: 4.6, w: 70, h: 70, dmg: 40, hits: 3, gap: 7, life: 170, kb: 4, tough: 3 }) } }));
Object.assign(ROSTER.rahu.s2, mv({ su: 7, ac: 13, re: 28, dmg: 116, box: [0, -230, 92, 190], pose: ['upper0', 'upper1'], snd: 'roar', inv: 8, up: -13, vx: 3, launch: -13, kd: 1, kb: 5 }, { trail: 'dark' }));
Object.assign(ROSTER.rahu.s3, mv({ su: 17, ac: 13, re: 28, dmg: 160, box: [0, -180, 80, 150], lv: 'g', pose: ['rush0', 'grab'], snd: 'roar', vx: 8.4, throw: 1 }, { trail: 'dark' }));
Object.assign(ROSTER.rahu.su, SUPER, { su: 18, at: { 19: (f, g) => g.shot(f, { kind: 'devour', x: 0, y: -170, w: 1500, h: 400, dmg: 270, hits: 1, startHit: 64, life: 92, kb: 14, launch: -12, kd: 1, screen: 1, pull: 1.7, solid: 1 }) } });

for (const id in ROSTER) {
  const c = ROSTER[id]; c.moves = {};
  for (const k in NORMALS) {
    const m = Object.assign({}, NORMALS[k]); m.dmg = Math.round(m.dmg * c.pw); m.key = k;
    if (k !== 'E') { m.box = m.box.slice(); m.box[2] = Math.round(m.box[2] * c.reach); }
    if (id === 'thong' || id === 'rahu') { m.su += 1; m.re += 2; } if (id === 'tuk') m.re -= 2;
    c.moves[k] = m;
  }
  for (const k of ['s1', 's2', 's3', 'su']) { c[k].key = k; c.moves[k] = c[k]; }
}
// ท่าเฉพาะตัวของมะลิ: เตะเป็นตวัดมาลัย
Object.assign(ROSTER.mali.moves.B, { pose: ['whip0', 'whip1'], whip: .5, box: [16, -150, 150, 44], snd: 'whip' });

// ---------- เนื้อเรื่อง ----------
const STORY = {
  prologue: [
    ['city', 'เจ็ดวันแล้วที่พระนครไม่มีเช้า'],
    ['rahu', 'กาฬราหู เงาที่ถูกล่ามไว้ก้นแม่น้ำมาพันปี หลุดจากโซ่ แล้วกลืนดวงตะวันลงท้องทั้งดวง'],
    ['shards', 'แต่ตะวันแตกก่อนจะลงคอหมด เศษแสงหกเสี้ยวร่วงใส่กลางเมือง แล้วเลือกคนธรรมดาหกคนเป็นเจ้าของ'],
    ['heroes', 'เขาว่ากันว่าใครรวมเสี้ยวตะวันครบหก จะเรียกเช้ากลับมาได้ ปัญหาคือทั้งหกคนคิดว่าคนนั้นควรเป็นตัวเอง'],
  ],
  open: { // พูดเมื่อเป็นคู่ต่อสู้
    phloeng: 'เตายังติดไฟอยู่ มีเวลาให้แค่ข้าวผัดจานเดียว อยากได้เสี้ยวตะวันก็รีบเข้ามา',
    mali: 'เสี้ยวนี้ฉันร้อยไว้กลางพวงมาลัยแล้ว อยากได้ก็ต้องรำให้ทันฉันก่อน',
    thong: 'ระฆังใบนี้ตีทีเดียวได้ยินทั้งเมือง เอ็งจะลองยืนข้างในดูไหมล่ะ',
    tuk: 'ไปไหนดี ไปแพ้ใช่ไหม เหมาจ่ายนะ คันนี้ไม่มีมิเตอร์',
    nam: 'น้ำแข็งทั้งโรงกำลังละลาย ฉันไม่ยกเสี้ยวนี้ให้ใคร จนกว่าจะรู้ว่าเอาไปทำอะไร',
    ngao: 'คนเชิดหนังเห็นเงาก่อนเห็นหน้าเสมอ แล้วเงาของเอ็งกำลังสั่นอยู่นะ',
    rahu: 'หอบแสงมาให้ถึงปากเชียวหรือ เด็กดี',
  },
  lose: {
    phloeng: 'ไฟหมดเตาแล้ว... เอาไปเถอะ แต่ถ้าเช้ากลับมาเมื่อไหร่ มากินข้าวร้านฉันด้วย',
    mali: 'รำสวยนี่ เสี้ยวนี้เป็นของเธอแล้ว อย่าทำช้ำล่ะ',
    thong: 'สามสิบปี... เพิ่งมีคนทำให้ข้าวางระฆังลงได้ เอาแสงไปซะ',
    tuk: 'โอเค ๆ ยอมแล้ว ค่าโดยสารเที่ยวนี้จ่ายเป็นเสี้ยวตะวันก็ได้',
    nam: 'มือเธอยังอุ่นอยู่ทั้งที่สู้กับฉัน... งั้นฉันเชื่อเธอ',
    ngao: 'ม่านปิดแล้ว ครูแพ้ แต่ระวังไว้ เงาตัวใหญ่ที่สุดยังไม่ได้ออกโรง',
  },
  reply: {
    phloeng: {
      mali: 'รำไม่เป็น แต่สะบัดกระทะเป็นทุกจังหวะ', thong: 'ลุงวางของหนักก่อนไหม เดี๋ยวผมทำข้าวต้มให้ แล้วค่อยสู้', tuk: 'ค้างค่าข้าวผัดเจ็ดจานยังกล้าคิดค่ารถอีกเหรอ',
      nam: 'เอาไปคืนฟ้า พรุ่งนี้ลูกค้าจะได้มีมื้อเช้ากิน', ngao: 'เงามันสั่นเพราะไฟเตาผมต่างหาก ครู', rahu: 'กินมูมมามทั้งดวงแบบนี้ เดี๋ยวเจอของร้อนกว่าตะวันแน่',
    },
    mali: {
      phloeng: 'กลิ่นไหม้แล้วพ่อครัว ห่วงกระทะก่อนห่วงฉันเถอะ', thong: 'ระฆังดังดี ขอยืมให้จังหวะรำหน่อยนะลุง', tuk: 'นั่งรถเธอทีไร ดอกไม้ช้ำหมดคันทุกที',
      nam: 'ดอกไม้ไม่บานมาเจ็ดวันแล้ว ฉันรอไม่ไหวแล้วเหมือนกัน', ngao: 'เงาฉันไม่ได้สั่นค่ะครู มันกำลังรำ', rahu: 'พวงนี้ร้อยไว้คล้องคอท่านโดยเฉพาะ คล้องแล้วรัดนะ',
    },
    thong: {
      phloeng: 'ข้าวผัดจานเดียวข้าไม่อิ่มหรอก ขอเสี้ยวตะวันแถมด้วย', mali: 'ข้ารำไม่เป็น เป็นแต่ยืนเฉย ๆ ให้คนมาชน', tuk: 'รถเอ็งแบกข้าไหวรึ ระฆังอย่างเดียวก็สองร้อยโลแล้ว',
      nam: 'ข้าแค่อยากตีระฆังเช้าอีกสักครั้ง เท่านั้นเอง', ngao: 'เงาข้าใหญ่กว่าจอครูนะ ระวังขาด', rahu: 'วัดข้าไม่ได้ย่ำรุ่งมาเจ็ดวัน วันนี้จะตีใส่หัวเอ็งแทน',
    },
    tuk: {
      phloeng: 'แปดจานต่างหาก ลงบัญชีไว้ก่อนนะเฮีย', mali: 'รำช้าไปป่ะพี่ หนูวนรอบคลองได้สองรอบแล้ว', thong: 'ลุงอย่าขยับนะ หนูจะลองว่าชนระฆังแล้วเสียงโน้ตอะไร',
      nam: 'เอาไปเติมรถ แล้วขับไปทวงตะวันไงเจ๊', ngao: 'เงาหนูสั่นเพราะเครื่องยังไม่ดับค่ะครู', rahu: 'ตัวใหญ่ขนาดนี้คิดสองที่นั่งนะ จ่ายมาเป็นตะวันดวงนึง',
    },
    nam: {
      phloeng: 'ไฟกับน้ำแข็ง... เดี๋ยวก็รู้ว่าใครละลายก่อน', mali: 'ฉันแช่ดอกไม้ให้เธอมาห้าปี อย่าให้ต้องแช่ตัวเธอด้วย', thong: 'ทองเหลืองเจอความเย็นจัดจะเปราะนะ รู้ไหมลุง',
      tuk: 'พื้นตรงนี้ลื่น ขับช้า ๆ หน่อย... เตือนแล้วนะ', ngao: 'ห้องเย็นมืดสนิททุกวัน ฉันเลิกกลัวเงาไปนานแล้ว', rahu: 'กลืนของร้อนมาทั้งดวง เอาน้ำแข็งสักก้อนไหม เอาแบบทั้งโรงนะ',
    },
    ngao: {
      phloeng: 'ไฟแรงดี เหมาะเอาไว้ส่องหลังจอของครู', mali: 'รำงามเหมือนแม่เอ็ง ครูเคยเชิดหนังให้แม่เอ็งรำ', thong: 'ทองก้อน เอ็งยังแบกของหนักแทนคนทั้งเมืองอยู่อีกรึ',
      tuk: 'นั่งรถเอ็งครั้งก่อน ตัวหนังครูปลิวตกคลองไปสามตัว', nam: 'เอาไปฉายหนังเรื่องสุดท้ายของครู เรื่องคนได้เห็นเช้า', rahu: 'ครูเชิดเอ็งบนจอมาหกสิบปี จำได้หมดว่าเอ็งแพ้ตรงไหน',
    },
  },
  whisper: ['รวมต่อไปสิ... ทีละเสี้ยว ทีละเสี้ยว', 'เราเองก็รอให้แสงมาอยู่ที่เดียวกันเหมือนกัน จะได้กลืนทีเดียวหมด'],
  share: ['ครบหกเสี้ยวแล้ว ฟ้ากลับยิ่งมืดลง', 'ที่แท้มันรอให้แสงอยู่กับคนเดียว... จะได้กลืนในคำเดียว', 'งั้นก็ไม่ต้องรวม เอาคืนไปคนละเสี้ยว แล้วไปด้วยกันหมดนี่แหละ!'],
  ending: {
    phloeng: ['ตะวันลอยขึ้นจากแม่น้ำตอนตีห้าครึ่ง ร้อนพอดีเหมือนเตาเพิ่งติด', 'เช้านั้นเพลิงทำข้าวต้มเลี้ยงทั้งเมืองฟรี ยกเว้นตุ๊กที่โดนเก็บย้อนหลังแปดจาน'],
    mali: ['แสงแรกแตะท่าน้ำ ดอกมะลิบานพร้อมกันทั้งคลอง', 'มะลิร้อยมาลัยหกพวงแจกเพื่อน พวงที่เจ็ดหย่อนลงแม่น้ำ ให้เงาที่หลับอยู่ข้างล่าง'],
    thong: ['เช้าวันที่แปด ทองก้อนแขวนระฆังกลับขึ้นหอ แล้วตีหนึ่งครั้งเต็มแรง', 'เสียงดังไปถึงก้นแม่น้ำ ส่วนคนตีหลับยาวสามวัน เป็นครั้งแรกในรอบสามสิบปี'],
    tuk: ['ตุ๊กขับสามล้อแข่งกับแสงแรก จากสะพานถึงปากคลอง และชนะไปครึ่งคันรถ', 'หลังรถมีป้ายใหม่ว่า เคยรับส่งดวงอาทิตย์ ราคาเดิม'],
    nam: ['น้ำแข็งก้อนแรกของเช้าวันใหม่ใสจนเห็นตะวันอยู่ข้างใน', 'น้ำค้างเปิดประตูโรงทิ้งไว้ทั้งวัน บอกว่าร้อนนิดหน่อยก็ดีเหมือนกัน'],
    ngao: ['คืนนั้นครูเงาขึงจอกลางลาน เล่นเรื่องคนหกคนกับเงาหนึ่งตัว', 'พอหนังจบไม่มีใครลุกกลับบ้าน ทุกคนนั่งรอดูฉากสุดท้ายด้วยกัน... คือตะวันขึ้น'],
  },
};
// ลำดับคู่ต่อสู้ของแต่ละคน ปิดท้ายด้วยคู่ปรับ แล้วจึงเจอบอส
const RIVAL = { phloeng: 'nam', nam: 'phloeng', mali: 'tuk', tuk: 'thong', thong: 'ngao', ngao: 'mali' };
const storyPath = id => { const r = RIVAL[id], o = ORDER.filter(x => x !== id && x !== r), k = ORDER.indexOf(id) % o.length; return [...o.slice(k), ...o.slice(0, k), r, 'rahu']; };
const WINQ = {
  phloeng: 'เสิร์ฟร้อน ๆ เลย!', mali: 'จบเพลงพอดีค่ะ', thong: 'เหง่ง... หง่าง...', tuk: 'ถึงที่หมายแล้วค่า!', nam: 'ใจเย็น ๆ นะ', ngao: 'ม่านปิด', rahu: 'ยังไม่อิ่ม',
};
