// ข้อความทุกภาษา เพิ่มภาษาใหม่ได้โดยคัดลอกชุด en แล้วแปลให้ครบทุกคีย์
(function (root) {
  'use strict';
  const th = {
    title: 'ขนมลงถาด', tagline: 'ลากขนมลงถาดให้เต็มแถว แล้วเก็บเกลี้ยง!', other: 'English', language: 'ภาษา',
    aCanvas: 'ถาดขนม 8 คูณ 8 กด 1 2 3 เพื่อเลือกขนม ลูกศรเพื่อเลื่อน Enter เพื่อวาง C เพื่อเรียกเหมียว', aHome: 'กลับหน้าแรก', aSet: 'ตั้งค่าและวิธีเล่น',
    play: 'เล่นเลย', resume: 'เล่นต่อ', playSub: 'เล่นได้เรื่อย ๆ ไม่จับเวลา', resumeSub: s => `ค้างไว้ที่ ${s} คะแนน`, best: s => `สูงสุด ${s}`,
    orders: 'ออเดอร์ลูกค้า', levelOf: n => `ด่าน ${n} จาก 40`, allDone: 'ครบ 40 ด่านแล้ว', daily: 'ถาดประจำวัน', dailySub: d => `${d} ใหม่ทุกวัน`, dailyBest: s => `วันนี้ ${s}`, help: 'วิธีเล่นและเสียง',
    dailyDay: d => `ถาดวันที่ ${d}`, left: 'ชิ้น', done: 'ครบ', cancel: 'ยกเลิก',
    praise: ['', '', 'อร่อย!', 'หวานเจี๊ยบ!', 'ฟินสุด ๆ!', 'เทพขนมไทย!'], combo: n => `คอมโบ ×${n}`, clean: 'ถาดเกลี้ยง! +500', munch: 'ง่ำ ๆ!', catReady: 'แตะเหมียวเลย!', catHungry: 'เหมียวหิว',
    liveClear: (n, p, s) => `เคลียร์ ${n} แถว ได้ ${p} คะแนน รวม ${s}`, livePlace: s => `วางแล้ว รวม ${s}`,
    aimForced: 'ไม่มีที่วางแล้ว! แตะมุมที่จะให้เหมียวกิน', aim: 'แตะมุมที่จะให้เหมียวกิน 3×3 ช่อง',
    mapText: s => `เก็บขนมให้ครบก่อนชิ้นหมด<br>ได้แล้ว ${s} จาก 120 ดาว`, level: n => `ด่าน ${n}`, stars: n => `${n} ดาว`, close: 'ปิด',
    pieces: n => `วางได้ ${n} ชิ้น`, leaf: 'ขนมห่อใบตองต้องเคลียร์ 2 ครั้ง ครั้งแรกแกะห่อ', accept: 'รับออเดอร์', allLevels: 'ดูด่านทั้งหมด',
    win3: 'อร่อยเลิศ!', win: 'ส่งครบแล้ว!', winAll: 'ครบทุกออเดอร์แล้ว เก่งที่สุดเลย!', thanks: ['ชื่นใจจริง ๆ ขอบคุณนะ', 'พรุ่งนี้มาซื้ออีกแน่', 'หอมกะทิมากเลย'],
    sScore: 'คะแนน', sLeft: 'ชิ้นที่เหลือ', sCombo: 'คอมโบ', sLines: 'แถวที่เคลียร์', sBestCombo: 'คอมโบสูงสุด', sPlaced: 'ชิ้นที่วาง', next: 'ด่านต่อไป', replay: 'เล่นซ้ำ', home: 'หน้าแรก',
    outMoves: 'ชิ้นหมดแล้ว', full: 'ถาดเต็มแล้ว', record: 'สถิติใหม่!', dailyDone: 'ครบ 45 ชิ้น!', lacking: 'ยังขาดอีกนิดเดียว', dailyOver: (d, s) => `ถาดวันที่ ${d} ดีสุดวันนี้ ${s}`, yourBest: s => `สูงสุดของคุณ ${s}`,
    revive: 'ให้เหมียวช่วยไปต่อ', reviveSub: 'ใช้ได้เกมละครั้ง', again: 'เล่นใหม่', copy: 'คัดลอกผล', pick: 'เลือกด่าน', copied: 'คัดลอกแล้ว', copyFail: 'คัดลอกไม่ได้',
    share: (day, s, l, c) => `ขนมลงถาด ${day ? 'ถาดวันที่ ' + day : 'โหมดเล่นเรื่อย ๆ'}\n${s} คะแนน\nเคลียร์ ${l} แถว คอมโบสูงสุด ×${c}\nทำได้มากกว่านี้ไหม?`,
    settings: 'วิธีเล่นและตั้งค่า', sfx: 'เสียงเอฟเฟกต์', music: 'เพลงระนาด', hint: 'คำใบ้เมื่อหยุดคิดนาน', ok: 'เข้าใจแล้ว', restart: 'เริ่มใหม่',
    how: [['วางขนม', 'ลากขนมจากจานลงถาด เต็มแถวแนวนอนหรือแนวตั้งเมื่อไร แถวนั้นถูกเก็บทันที'], ['คอมโบ', 'เก็บแถวให้ได้อีกภายใน 3 ชิ้น คะแนนจะคูณขึ้นเรื่อย ๆ'], ['น้องเหมียว', 'เก็บครบ 8 แถวแล้วแตะแมว เหมียวจะกินขนมให้ 3×3 ช่อง'], ['แฟร์ทุกตา', 'ขนมทั้ง 3 ชิ้นที่แจกมามีวิธีวางลงได้ครบเสมอ'], ['คีย์บอร์ด', 'กด 1–3 เลือกขนม ลูกศรเลื่อน Enter วาง C เรียกเหมียว']],
    sweets: ['', 'ขนมชั้น', 'วุ้นอัญชัน', 'ทองหยิบ', 'ตะโก้', 'ถ้วยฟู', 'หม้อแกง', 'ลูกชุบ'],
    say: ['หิวจังเลย ขอขนมหน่อยสิ', 'วันนี้มีงานบุญที่บ้านจ้ะ', 'ซื้อไปฝากคุณยายนะ', 'ลูก ๆ รอกินอยู่เลย', 'ขอหวาน ๆ ให้ชื่นใจ', 'เพื่อนมาบ้านเยอะเลย', 'ได้ยินว่าร้านนี้อร่อยมาก', 'ขอไปใส่บาตรพรุ่งนี้เช้า', 'กินคนเดียวหมดแน่นอน', 'รีบนิดนึงนะ รถไฟจะออกแล้ว'],
    date: (d, long) => d.toLocaleDateString('th-TH', { day: 'numeric', month: long ? 'long' : 'short', year: long ? 'numeric' : undefined }),
  };
  const en = {
    title: 'Kanom Tray', tagline: 'Fill a row with Thai sweets to clear it!', other: 'ไทย', language: 'Language',
    aCanvas: '8 by 8 tray of sweets. Press 1, 2 or 3 to pick a piece, arrow keys to move, Enter to place, C to call the cat', aHome: 'Back to home', aSet: 'Settings and how to play',
    play: 'Play', resume: 'Continue', playSub: 'Endless, no timer', resumeSub: s => `You were at ${s} points`, best: s => `Best ${s}`,
    orders: 'Orders', levelOf: n => `Level ${n} of 40`, allDone: 'All 40 levels done', daily: 'Daily Tray', dailySub: d => `New for ${d}`, dailyBest: s => `Today ${s}`, help: 'How to play',
    dailyDay: d => `Daily tray, ${d}`, left: 'left', done: 'Done', cancel: 'Cancel',
    praise: ['', '', 'Yummy!', 'So sweet!', 'Heavenly!', 'Legendary!'], combo: n => `Combo ×${n}`, clean: 'Clean tray! +500', munch: 'Nom nom!', catReady: 'Tap the cat!', catHungry: 'Hungry cat',
    liveClear: (n, p, s) => `Cleared ${n} ${n === 1 ? 'line' : 'lines'} for ${p} points. Total ${s}`, livePlace: s => `Placed. Total ${s}`,
    aimForced: 'No room left! Tap where the cat should eat', aim: 'Tap a 3×3 spot for the cat to eat',
    mapText: s => `Collect the sweets before you run out of pieces<br>${s} of 120 stars`, level: n => `Level ${n}`, stars: n => `${n} ${n === 1 ? 'star' : 'stars'}`, close: 'Close',
    pieces: n => `You have ${n} pieces.`, leaf: 'Sweets in banana leaf need two clears. The first one unwraps them.', accept: 'Take the order', allLevels: 'All levels',
    win3: 'Delicious!', win: 'Order complete!', winAll: 'That’s every order. You’re the best!', thanks: ['That hit the spot, thank you!', 'I’ll be back tomorrow!', 'Mmm, smells like coconut'],
    sScore: 'points', sLeft: 'pieces left', sCombo: 'combo', sLines: 'lines', sBestCombo: 'best combo', sPlaced: 'pieces', next: 'Next level', replay: 'Replay', home: 'Home',
    outMoves: 'Out of pieces', full: 'The tray is full', record: 'New record!', dailyDone: 'All 45 placed!', lacking: 'So close! You still needed', dailyOver: (d, s) => `Daily tray, ${d}. Today’s best ${s}`, yourBest: s => `Your best ${s}`,
    revive: 'Let the cat help', reviveSub: 'Once per game', again: 'New game', copy: 'Copy result', pick: 'Pick a level', copied: 'Copied', copyFail: 'Couldn’t copy',
    share: (day, s, l, c) => `Kanom Tray, ${day ? 'daily tray for ' + day : 'endless mode'}\n${s} points\n${l} ${l === 1 ? 'line' : 'lines'} cleared, best combo ×${c}\nCan you beat it?`,
    settings: 'How to play', sfx: 'Sound effects', music: 'Music', hint: 'Hints when I pause', ok: 'Got it', restart: 'Restart',
    how: [['Place sweets', 'Drag a piece from a plate onto the tray. Fill a whole row or column and it clears right away.'], ['Combos', 'Clear another line within 3 pieces and your points keep multiplying.'], ['The cat', 'Clear 8 lines, then tap the cat. It eats a 3×3 spot for you.'], ['Always fair', 'There is always a way to fit all 3 pieces you’re given.'], ['Keyboard', 'Press 1–3 to pick, arrows to move, Enter to place, C to call the cat.']],
    sweets: ['', 'Kanom Chan', 'Anchan Jelly', 'Thong Yip', 'Tako', 'Thuai Fu', 'Mo Kaeng', 'Luk Chup'],
    say: ['I’m starving! Got any sweets?', 'We’re having a party at home today', 'These are for my grandma', 'My kids can’t wait!', 'I need something sweet', 'So many friends are coming over', 'I heard your sweets are the best', 'For the temple tomorrow morning', 'I could eat all of this myself', 'Quick, my train is about to leave!'],
    date: (d, long) => d.toLocaleDateString('en-US', { day: 'numeric', month: long ? 'long' : 'short', year: long ? 'numeric' : undefined }),
  };
  const api = { th, en };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.I18N = api;
})(typeof self !== 'undefined' ? self : this);
