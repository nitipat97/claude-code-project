// ข้อมูลทั้งหมดของเกม: ท่อนตัวถัง ล้อ อาวุธ กับดัก พลังพิเศษ คู่แข่ง
// อยากเพิ่มของใหม่ เริ่มที่ไฟล์นี้ แล้วค่อยเพิ่มโมเดลชื่อเดียวกันใน car.js
// พิกัดในรถ: +z คือหน้ารถ, +x คือซ้าย, +y คือบน

// จุดติดตั้งอาวุธ aim = ทิศที่ปืนหัน (เรเดียน), turret = ป้อมหมุนเล็งเอง
const P = Math.PI;
export const SLOTS = [
  { id: 'nose', name: 'กลางหน้ารถ', aim: 0, cone: .15, hint: 'ปืนยิงตรงไปข้างหน้า กับดักถูกโยนไปดักหน้าคู่แข่ง' },
  { id: 'fl', name: 'หน้าซ้าย', aim: 0, cone: .15, hint: 'ปืนยิงตรงไปข้างหน้า ติดคู่กับหน้าขวาได้' },
  { id: 'fr', name: 'หน้าขวา', aim: 0, cone: .15, hint: 'ปืนยิงตรงไปข้างหน้า ติดคู่กับหน้าซ้ายได้' },
  { id: 'roof', name: 'หลังคา', aim: 0, cone: P, turret: true, hint: 'ป้อมหมุนเล็งเองรอบตัว แต่แรงลดลง 25%' },
  { id: 'left', name: 'ข้างซ้าย', aim: P / 2, cone: .75, hint: 'ปืนยิงออกซ้าย ใช้ตอนวิ่งขนาบกัน' },
  { id: 'right', name: 'ข้างขวา', aim: -P / 2, cone: .75, hint: 'ปืนยิงออกขวา ใช้ตอนวิ่งขนาบกัน' },
  { id: 'deck', name: 'หลังรถ', aim: 0, cone: P, turret: true, hint: 'ป้อมหมุนเล็งเองรอบตัว แต่แรงลดลง 25%' },
  { id: 'tail', name: 'ท้ายรถ', aim: P, cone: .24, hint: 'ปืนยิงสวนคนที่ตามหลัง กับดักวางไว้หลังรถ' },
];
export const slotOf = id => SLOTS.find(s => s.id === id);

// ท่อนตัวถัง: top ความเร็ว, acc อัตราเร่ง, turn ความไวพวงมาลัย, hp ความทน, load น้ำหนักที่แบกได้, mass น้ำหนักตัว
// wheels = [x, z, รัศมี, กว้าง]  slots = ตำแหน่งจุดติดตั้งบนท่อนนั้น
export const HEADS = [
  { id: 'needle', name: 'หัวเข็ม', desc: 'แหวกลมดี วิ่งเร็วขึ้น แต่บาง', top: .9, hp: 18, load: 3, mass: .25, wheels: [[1.18, 1.52, .5, .44]], slots: { nose: [0, .74, 1.62], f: [1.14, 1.16, 1.42] } },
  { id: 'pickup', name: 'หัวกระบะ', desc: 'กลาง ๆ ทุกอย่าง ไฟหน้ากลมคู่', hp: 28, load: 4, mass: .35, wheels: [[1.1, 1.55, .54, .46]], slots: { nose: [0, 1.0, 1.5], f: [1.06, 1.2, 1.55] } },
  { id: 'tuk', name: 'หัวตุ๊ก', desc: 'ล้อหน้าล้อเดียว เลี้ยวไวที่สุด', top: -.4, acc: 1.5, turn: .1, hp: 18, load: 3, mass: .2, wheels: [[0, 1.68, .46, .36]], slots: { nose: [0, 1.14, 1.32], f: [.74, 1.0, 1.0] } },
  { id: 'buggy', name: 'หัวลุยโคลน', desc: 'โช้กโผล่ ลงข้างทางแล้วไม่ค่อยอืด', top: -.2, rough: .15, hp: 22, load: 4, mass: .28, wheels: [[1.28, 1.5, .64, .54]], slots: { nose: [0, .98, 1.55], f: [1.26, 1.46, 1.5] } },
  { id: 'truck', name: 'หัวสิบล้อ', desc: 'หน้าโครเมียมหนา อึดมาก แบกได้เยอะ', top: -.6, acc: -1, turn: -.06, hp: 42, load: 6, mass: .5, wheels: [[1.18, 1.72, .58, .5]], slots: { nose: [0, 1.34, 1.62], f: [1.16, 1.3, 1.74] } },
  { id: 'plow', name: 'หัวพุ่งชน', desc: 'ใบดันติดหนาม ชนใครคนนั้นเจ็บและกระเด็น', top: -.7, hp: 34, load: 4, mass: .48, ram: 15, wheels: [[1.14, 1.45, .56, .48]], slots: { nose: [0, 1.02, 1.42], f: [1.08, 1.24, 1.45] } },
];
export const CABS = [
  { id: 'jet', name: 'ค็อกพิตเจ็ต', desc: 'ครอบแก้วเตี้ย ลู่ลม', top: .7, hp: 16, load: 2, mass: .25, slots: { roof: [0, 1.36, -.3], side: [.96, .74, .0] } },
  { id: 'pickup', name: 'เก๋งกระบะ', desc: 'แข็งแรง แบกของได้ดี', hp: 28, load: 4, mass: .35, slots: { roof: [0, 1.9, -.05], side: [.98, .88, .0] } },
  { id: 'tuk', name: 'หลังคาผ้าใบ', desc: 'เปิดโล่งเบาหวิว ออกตัวไว', acc: 1.2, turn: .05, hp: 14, load: 3, mass: .2, slots: { roof: [0, 2.13, -.05], side: [.96, .78, .0] } },
  { id: 'cage', name: 'โครงเหล็กถัก', desc: 'กระแทกแล้วไม่ยุบ ลงข้างทางดีขึ้น', turn: .02, rough: .12, hp: 26, load: 3, mass: .28, slots: { roof: [0, 2.03, -.1], side: [.94, .86, .05] } },
  { id: 'truck', name: 'เก๋งสิบล้อ', desc: 'สูงใหญ่ เกราะหนา แบกได้มากสุด', top: -.4, turn: -.05, hp: 42, load: 6, mass: .5, slots: { roof: [0, 2.44, .0], side: [1.1, 1.18, .0] } },
];
export const TAILS = [
  { id: 'racer', name: 'ท้ายรถแข่ง', desc: 'หางปลากับปีกใหญ่ วิ่งเร็วขึ้น', top: .6, hp: 16, load: 3, mass: .27, wheels: [[1.2, -1.55, .56, .56]], slots: { deck: [0, 1.02, -1.25], tail: [0, .92, -2.05] }, jets: [[.42, .58, -2.62]], wing: [1.78, -2.24, 2.2, .52, .8] },
  { id: 'bed', name: 'กระบะเครื่องเสียง', desc: 'ตู้ลำโพงคู่ แบกอาวุธได้เยอะ', hp: 26, load: 5, mass: .35, wheels: [[1.1, -1.55, .54, .5]], slots: { deck: [0, 1.74, -1.08], tail: [0, 1.2, -2.1] }, jets: [[.6, .44, -2.66]], wing: null },
  { id: 'rocket', name: 'ท้ายจรวด', desc: 'ท่อไอพ่นใหญ่ ออกตัวพุ่ง', acc: 1.7, hp: 16, load: 3, mass: .25, wheels: [[1.02, -1.45, .5, .44]], slots: { deck: [0, 1.16, -1.2], tail: [0, 1.14, -1.78] }, jets: [[0, .74, -2.72]], wing: null },
  { id: 'engine', name: 'เครื่องเปลือย', desc: 'เครื่องวีหกโชว์ท่อ อัตราเร่งดี', acc: 1.1, rough: .08, hp: 22, load: 4, mass: .3, wheels: [[1.28, -1.52, .7, .62]], slots: { deck: [0, 1.4, -1.4], tail: [0, 1.0, -2.12] }, jets: [[.5, 1.5, -2.42]], wing: null },
  { id: 'flat', name: 'พื้นเรียบสี่ล้อ', desc: 'เพลาคู่ แบกหนักสุด แต่อืด', top: -.3, acc: -1, turn: -.05, hp: 38, load: 7, mass: .55, wheels: [[1.18, -1.32, .56, .48], [1.18, -2.5, .56, .48]], slots: { deck: [0, 1.5, -1.5], tail: [0, 1.4, -2.72] }, jets: [[.94, 2.2, -1.0]], wing: null },
];

// grip = การเกาะถนน, rough = ส่วนที่ช่วยลดแรงต้านข้างทาง (0-1) น้ำหนักคิดต่อเพลา
export const WHEELS = [
  { id: 'street', name: 'ล้อถนน', desc: 'วิ่งทางเรียบเร็วสุด แต่ลงข้างทางแล้วอืด', top: .7, acc: 0, grip: 1, rough: 0, weight: 0 },
  { id: 'mud', name: 'ล้อลุย', desc: 'ดอกยางใหญ่ ลงข้างทางแทบไม่เสียความเร็ว', top: 0, acc: .7, grip: 1, rough: .75, weight: 1 },
  { id: 'spike', name: 'ล้อหนาม', desc: 'เกาะหนึบ กันลื่น เบียดใครคนนั้นเจ็บ', top: -.35, acc: .3, grip: 1.3, rough: .35, weight: 1, noOil: true, scrape: 6 },
  { id: 'hover', name: 'จานลอย', desc: 'ใส่ครบหน้าหลังแล้วลอยข้ามน้ำมัน กาว ตะปู แต่เข้าโค้งลื่น', top: 0, acc: .4, grip: .7, rough: .9, weight: 1, floats: true },
];
export const LIFTS = [
  { id: 0, name: 'โหลดเตี้ย', top: .5, turn: .02, rough: 0, y: -.07, k: .94 },
  { id: 1, name: 'ปกติ', top: 0, turn: 0, rough: .05, y: 0, k: 1 },
  { id: 2, name: 'ยกสูง', top: -.5, turn: -.02, rough: .28, y: .2, k: 1.2 },
];

// type: gun ยิงด้วยปุ่มยิง, trap วางด้วยปุ่มกับดัก, passive ทำงานเอง
// mag = กระสุนต่อแม็ก, cd = เว้นระหว่างนัด, reload = วินาทีที่ต้องรอเมื่อหมดแม็ก
export const PARTS = [
  { id: 'mg', type: 'gun', name: 'ปืนกล', desc: 'ยิงรัว ตอดเลือดได้เรื่อย ๆ', weight: 2, dmg: 3.4, mag: 45, cd: .1, reload: 3, speed: 150, range: 85, spread: .018 },
  { id: 'shotgun', type: 'gun', name: 'ลูกซองแฝด', desc: 'ยิงแผ่ 7 เม็ด ยิ่งใกล้ยิ่งเจ็บ', weight: 2, dmg: 5.2, mag: 4, cd: .62, reload: 3.4, speed: 135, range: 34, pellets: 7, spread: .15 },
  { id: 'cannon', type: 'gun', name: 'ปืนใหญ่', desc: 'ระเบิดเป็นวง โดนแล้วรถเสียหลัก', weight: 4, dmg: 25, mag: 3, cd: .95, reload: 5, speed: 95, range: 95, splash: 6.5, knock: 11 },
  { id: 'laser', type: 'gun', name: 'เลเซอร์', desc: 'ถึงเป้าทันที ทะลุได้หลายคัน', weight: 4, dmg: 17, mag: 3, cd: .8, reload: 4.6, range: 80 },
  { id: 'missile', type: 'gun', name: 'จรวดติดตาม', desc: 'เลี้ยวตามคันข้างหน้า โดนแล้วรถหมุน', weight: 4, dmg: 19, mag: 2, cd: .7, reload: 6.5, speed: 78, range: 150, splash: 4, spin: .9, homing: true },
  { id: 'disc', type: 'gun', name: 'จักรเด้ง', desc: 'ใบเลื่อยบินเด้งกำแพงได้ 5 ครั้ง ระวังย้อนมาหาตัวเอง', weight: 3, dmg: 17, mag: 3, cd: .55, reload: 4.4, speed: 88, range: 400, bounce: 5, spin: .6 },
  { id: 'ice', type: 'gun', name: 'ปืนน้ำแข็ง', desc: 'โดนแล้วแข็งช้าลง 1.4 วินาที', weight: 3, dmg: 6, mag: 5, cd: .42, reload: 4.6, speed: 105, range: 80, slow: 1.4 },
  { id: 'flame', type: 'gun', name: 'ปืนพ่นไฟ', desc: 'ระยะประชิดแต่แรงมาก ไฟติดต่อเนื่อง', weight: 3, dmg: 2.7, mag: 38, cd: .09, reload: 3.8, range: 15, cone: .42, burn: 2 },
  { id: 'tesla', type: 'gun', name: 'ขดลวดสายฟ้า', desc: 'ช็อตคันใกล้ตัวได้ทุกทิศ 2 คันพร้อมกัน', weight: 3, dmg: 12, mag: 3, cd: .75, reload: 4.8, range: 21, slow: .7 },
  { id: 'mine', type: 'trap', name: 'ทุ่นระเบิด', desc: 'ใครเหยียบคนนั้นลอย', weight: 2, dmg: 26, mag: 2, cd: .7, reload: 7, life: 40, r: 2.6 },
  { id: 'oil', type: 'trap', name: 'คราบน้ำมัน', desc: 'กว้างครึ่งถนน เหยียบแล้วหมุนคว้าง', weight: 1, dmg: 0, mag: 2, cd: .7, reload: 7, life: 22, r: 4.2, spin: 1.05 },
  { id: 'nail', type: 'trap', name: 'ตะปูเรือใบ', desc: 'ยางแตกแล้ววิ่งช้า 2 วินาที', weight: 1, dmg: 9, mag: 2, cd: .7, reload: 6.5, life: 26, r: 3.8, slow: 2 },
  { id: 'glue', type: 'trap', name: 'กาวดักหนู', desc: 'เหยียบแล้วหนืด แทบไม่ขยับ', weight: 1, dmg: 0, mag: 2, cd: .7, reload: 7, life: 20, r: 4, stick: 1.5 },
  { id: 'blade', type: 'passive', name: 'ดาบหมุน', desc: 'หมุนตลอดเวลา ฟันทุกคันที่เข้าใกล้ด้านนั้น', weight: 3, dmg: 46, reach: 2.7 },
  { id: 'armor', type: 'passive', name: 'แผ่นเกราะ', desc: 'เพิ่มความทน 14 ลดดาเมจด้านนั้นครึ่งหนึ่ง', weight: 2, hp: 14 },
  { id: 'jet', type: 'passive', name: 'ไอพ่นเสริม', desc: 'เพิ่มความเร็วสูงสุดและอัตราเร่ง', weight: 2, top: .9, acc: 1.2 },
];

// สายของสกิล และสกิลทั้งหมด: col/col2 = สีประจำท่า ใช้ทั้งออร่า ปุ่ม และป้ายชื่อท่า
export const CATS = [
  { id: 'atk', name: 'สายบุก', desc: 'ถล่มคันอื่นให้กระจุย' },
  { id: 'run', name: 'สายซิ่ง', desc: 'พุ่งแซงแบบไม่มีใครขวางได้' },
  { id: 'def', name: 'สายรับ', desc: 'โดนรุมก็ยังรอด' },
  { id: 'wild', name: 'สายป่วน', desc: 'ทำให้ทั้งสนามวุ่น' },
];
export const POWERS = [
  { id: 'over', cat: 'atk', name: 'แปลงร่าง', cd: 24, col: '#ff8a1e', col2: '#ffe08a', desc: 'กางเกราะ อาวุธขยายใหญ่ ยิงรัวเท่าตัวและกระสุนไม่หมด 6 วินาที' },
  { id: 'slam', cat: 'atk', name: 'กระโดดทุ่ม', cd: 12, col: '#ffb13b', col2: '#fff0c4', desc: 'ลอยข้ามกับดัก ทุ่มลงมาจนถนนแตกเป็นหนามหิน แล้วพุ่งต่อทันที' },
  { id: 'meteor', cat: 'atk', name: 'ฝนดาวตก', cd: 22, col: '#ff4a1c', col2: '#ffc24a', desc: 'เรียกอุกกาบาต 8 ลูกถล่มใส่คันที่อยู่ใกล้ที่สุด หลบได้ถ้าเห็นวงแดงบนถนน' },
  { id: 'naga', cat: 'atk', name: 'พญานาคไฟ', cd: 22, col: '#12c98a', col2: '#ffd24a', desc: 'พญานาคยักษ์พุ่งเลื้อยไปตามถนน กัดทุกคันที่ขวางข้างหน้าจนกระเด็น' },
  { id: 'nitro', cat: 'run', name: 'ไนโตรคลั่ง', cd: 17, col: '#ff5a1e', col2: '#ffd06a', desc: 'พุ่งสุดแรง 2.8 วินาที ทิ้งทางเพลิงไว้ข้างหลัง ชนใครคนนั้นกระเด็น' },
  { id: 'warp', cat: 'run', name: 'วาร์ป', cd: 23, col: '#a05aff', col2: '#ecd6ff', desc: 'เปิดประตูมิติ หายตัวไปโผล่ข้างหน้า 55 เมตรทันที' },
  { id: 'train', cat: 'run', name: 'รถไฟแสง', cd: 28, col: '#28b8ff', col2: '#e8fbff', desc: 'กลายเป็นขบวนรถไฟ วิ่งตามรางเองด้วยความเร็วสูง 3 วินาที ไม่มีอะไรทำร้ายได้' },
  { id: 'wings', cat: 'run', name: 'ปีกครุฑ', cd: 21, col: '#ffbe2e', col2: '#ff5a3c', desc: 'กางปีกทองบินเหนือถนน 4.5 วินาที เร็วขึ้น ข้ามกับดัก กระสุน และหัวคนอื่น' },
  { id: 'shield', cat: 'def', name: 'โล่สะท้อน', cd: 22, col: '#38c8ff', col2: '#e2faff', desc: 'กันทุกอย่าง 5 วินาที กระสุนที่โดนจะเด้งกลับไปหาคนยิง' },
  { id: 'yak', cat: 'def', name: 'ยักษ์คุ้มกัน', cd: 25, col: '#1fd07a', col2: '#ffd75a', desc: 'ยักษ์ทวารบาลลอยคุ้มกัน 5.5 วินาที เจ็บน้อยลง 60% และฟาดกระบองใส่ทุกคันที่เข้าใกล้' },
  { id: 'drone', cat: 'def', name: 'ฝูงโดรน', cd: 22, col: '#5aff9a', col2: '#eafff2', desc: 'โดรน 4 ลำบินวน 8 วินาที ยิงคันใกล้ ๆ และสอยจรวดกับกระสุนใหญ่ที่พุ่งเข้ามา' },
  { id: 'lotus', cat: 'def', name: 'บัวทอง', cd: 24, col: '#ffc83c', col2: '#ffb0cf', desc: 'ดอกบัวทองบานรอบรถ ซ่อม 60% ล้างทุกสถานะ เติมกระสุนเต็มทุกกระบอก แล้วส่งรถพุ่งไปข้างหน้า' },
  { id: 'emp', cat: 'wild', name: 'คลื่นตัดไฟ', cd: 22, col: '#2fb4ff', col2: '#b8ecff', desc: 'ฟ้าผ่าทุกคันในระยะ 60 เมตร ยิงไม่ได้และช้าลง 3 วินาที' },
  { id: 'hole', cat: 'wild', name: 'หลุมดำ', cd: 22, col: '#8a3cff', col2: '#ff9a3c', desc: 'เปิดหลุมดำกลางถนน 4 วินาที ดูดทุกคันที่ผ่านเข้าไปบดแล้วคายออกมา' },
  { id: 'storm', cat: 'wild', name: 'พายุหมุน', cd: 23, col: '#7fd8c8', col2: '#e8fff8', desc: 'พายุงวงช้างวิ่งไล่ล่าคันข้างหน้า 6 วินาที โดนแล้วลอยคว้างขึ้นฟ้า' },
  { id: 'time', cat: 'wild', name: 'หยุดเวลา', cd: 27, col: '#5c86ff', col2: '#ffe9a8', desc: 'ทุกคันในระยะ 110 เมตรและกระสุนของเขาช้าลงเกินครึ่ง 2.2 วินาที คุณวิ่งปกติ' },
];

export const PAINTS = ['#e3172e', '#ff6a13', '#ffc400', '#f4f4f2', '#19b8c9', '#1657e0', '#6a2bd9', '#ff4f9a', '#1d1f2b', '#8fa3b0'];
export const DECALS = [{ id: 'plain', name: 'เรียบ' }, { id: 'stripe', name: 'คาดคู่' }, { id: 'flame', name: 'เปลวไฟ' }, { id: 'check', name: 'หมากรุก' }];

export const byId = (list, id) => list.find(x => x.id === id) || list[0];
export const partOf = id => PARTS.find(p => p.id === id) || null;

const D = (body, wheels, lift, power, paint, trim, decal, num, slots) => { const [head, cab, tail] = body.split(' '), [wf, wr = wf] = wheels.split(' '); return { head, cab, tail, wf, wr, lift, power, paint, trim, decal, num, slots }; };
export const PRESETS = [
  { name: 'ครบเครื่อง', ...D('pickup pickup bed', 'street', 1, 'over', 0, 3, 'stripe', 9, { nose: 'mg', roof: 'missile', deck: 'disc', tail: 'oil' }) },
  { name: 'สายซิ่ง', ...D('needle jet racer', 'street', 0, 'train', 5, 2, 'flame', 7, { nose: 'mg', left: 'jet', right: 'jet', tail: 'nail' }) },
  { name: 'รถถังดาบ', ...D('truck truck flat', 'spike', 1, 'slam', 8, 1, 'check', 88, { nose: 'cannon', deck: 'cannon', left: 'blade', right: 'blade', tail: 'mine' }) },
  { name: 'ตุ๊กกวน', ...D('tuk tuk rocket', 'hover', 1, 'storm', 4, 7, 'stripe', 24, { nose: 'glue', roof: 'tesla', tail: 'oil' }) },
  { name: 'ลูกผสมสายเผา', ...D('plow cage engine', 'mud', 2, 'naga', 1, 8, 'flame', 3, { fl: 'flame', fr: 'flame', tail: 'mine' }) },
];
export const RIVALS = [
  { name: 'เจ๊ดาว', skill: .98, aggro: .8, line: 0, design: D('needle jet racer', 'street', 0, 'wings', 7, 3, 'flame', 8, { nose: 'laser', deck: 'ice', tail: 'nail' }) },
  { name: 'ช่างโอ๋', skill: 1.015, aggro: 1, line: -.25, design: D('truck truck flat', 'street mud', 1, 'yak', 6, 2, 'check', 10, { nose: 'cannon', roof: 'mg', left: 'armor', right: 'armor', deck: 'shotgun', tail: 'mine' }) },
  { name: 'น้องมินต์', skill: .955, aggro: .9, line: .2, design: D('tuk tuk rocket', 'hover', 1, 'hole', 4, 7, 'stripe', 24, { nose: 'disc', roof: 'tesla', tail: 'glue' }) },
  { name: 'ป๋าเดช', skill: .985, aggro: 1.1, line: .35, design: D('buggy cage engine', 'mud', 2, 'meteor', 1, 8, 'flame', 66, { fl: 'flame', deck: 'missile', tail: 'mine' }) },
  { name: 'โบ๊ทคลองเตย', skill: 1.01, aggro: 1, line: -.4, design: D('plow pickup bed', 'spike street', 1, 'drone', 2, 8, 'stripe', 44, { nose: 'shotgun', roof: 'mg', left: 'blade', right: 'blade', tail: 'oil' }) },
];

export const LEVELS = [
  { id: 'easy', name: 'ชิล', speed: .9, wait: 9, aim: .4, rubber: .05 },
  { id: 'mid', name: 'จริงจัง', speed: .965, wait: 7, aim: .75, rubber: .045 },
  { id: 'hard', name: 'โหด', speed: 1.015, wait: 5, aim: 1, rubber: .035 },
];

export const frameOf = d => ({ head: byId(HEADS, d.head), cab: byId(CABS, d.cab), tail: byId(TAILS, d.tail), wf: byId(WHEELS, d.wf), wr: byId(WHEELS, d.wr), lift: LIFTS[d.lift] || LIFTS[1] });
// ตำแหน่งจุดติดตั้งทั้ง 8 และล้อ ตามท่อนที่เลือก
export function layoutOf(d) {
  const f = frameOf(d), y = f.lift.y, up = (p, s = 1) => [p[0] * s, p[1] + y, p[2]], H = f.head.slots, C = f.cab.slots, T = f.tail.slots, W = [];
  for (const [src, kind, front] of [[f.head.wheels, f.wf, true], [f.tail.wheels, f.wr, false]]) for (const [x, z, r, w] of src) for (const s of x ? [1, -1] : [1]) W.push({ x: x * s, z, r: r * f.lift.k, w: w * (f.lift.k > 1 ? 1.08 : 1), kind: kind.id, front });
  return { slots: { nose: up(H.nose), fl: up(H.f), fr: up(H.f, -1), roof: up(C.roof), left: up(C.side), right: up(C.side, -1), deck: up(T.deck), tail: up(T.tail) }, wheels: W, y };
}
// รวมสเปกสุดท้ายของรถจากชิ้นส่วนที่เลือก
export function specOf(d) {
  const f = frameOf(d), all = [f.head, f.cab, f.tail, f.lift], sum = (k, b) => all.reduce((s, m) => s + (m[k] || 0), b), W = [f.wf, f.wr];
  let load = f.wf.weight + f.wr.weight, top = sum('top', 53.2) + W[0].top + W[1].top, acc = sum('acc', 23.6) + W[0].acc + W[1].acc, hp = sum('hp', 66), fire = 0;
  for (const s of SLOTS) {
    const p = partOf(d.slots[s.id]); if (!p) continue; load += p.weight; top += p.top || 0; acc += p.acc || 0; hp += p.hp || 0;
    const cyc = p.mag ? p.mag * p.cd + p.reload : 1, per = (p.dmg || 0) * (p.pellets ? p.pellets * .6 : 1) + (p.spin || p.stick || p.slow > 1 ? 14 : 0);
    fire += (p.type === 'passive' ? (p.dmg || 0) * .28 : per * p.mag / cyc) * (s.turret && p.type === 'gun' ? .75 : 1);
  }
  const cap = sum('load', 0), over = load > cap, grip = (W[0].grip + W[1].grip) / 2; top -= load * .1; acc -= load * .2;
  const mass = sum('mass', 0) + load * .035, turn = sum('turn', .98), rough = all.concat({ rough: (W[0].rough + W[1].rough) / 2 }).reduce((r, m) => r * (1 - (m.rough || 0)), 1), lay = layoutOf(d);
  return { top, acc, hp, load, cap, over, turn: turn * (.9 + grip * .1), grip, rough, mass, fire, radius: 1.72 + Math.min(.4, mass * .2), slots: lay.slots, ram: f.head.ram || 0, noOil: W.some(w => w.noOil), floats: W.every(w => w.floats), scrape: W.reduce((s, w) => s + (w.scrape || 0), 0),
    bars: { top: (top - 50) / 8, acc: (acc - 17) / 13, turn: (turn * (.8 + grip * .2) - .78) / .4, hp: (hp - 90) / 145, fire: fire / 58 } };
}

// แก้ค่าที่เสียหรือไม่รู้จัก (เช่นข้อมูลเก่าในเครื่อง) ให้เล่นได้เสมอ
export function cleanDesign(d) {
  const p = PRESETS[0], o = d && typeof d === 'object' ? d : p, has = (l, k) => l.some(x => x.id === o[k]) ? o[k] : p[k], idx = k => Number.isInteger(o[k]) && PAINTS[o[k]] ? o[k] : p[k];
  const r = { name: typeof o.name === 'string' ? o.name.slice(0, 16) : 'รถของฉัน', head: has(HEADS, 'head'), cab: has(CABS, 'cab'), tail: has(TAILS, 'tail'), wf: has(WHEELS, 'wf'), wr: has(WHEELS, 'wr'), lift: has(LIFTS, 'lift'), power: has(POWERS, 'power'), paint: idx('paint'), trim: idx('trim'), decal: has(DECALS, 'decal'), num: Math.min(99, Math.max(0, Math.round(+o.num || 0))), slots: {} };
  for (const s of SLOTS) { const v = o.slots && o.slots[s.id]; r.slots[s.id] = partOf(v) ? v : ''; } return r;
}
