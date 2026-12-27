// ด่านออเดอร์ลูกค้า 40 ด่าน: ลายขนมตั้งต้น + ออเดอร์ + จำนวนชิ้นที่วางได้
(function (root) {
  'use strict';
  const PAT = [
    '......../......../......../......../......../......../......../........',
    '......../......../......../...ab.../...ba.../......../......../........',
    'aa....bb/a......b/......../......../......../......../b......a/bb....aa',
    '......../.aa..bb./.aabbbb./.abbbba./..bbaa../...aa.../......../........',
    'a......a/.b....b./..a..a../......../......../..a..a../.b....b./a......a',
    '......../......../aaa..bbb/......../......../bbb..aaa/......../........',
    '...aa.../...bb.../......../ab....ba/ab....ba/......../...bb.../...aa...',
    'a......./ab....../aba...../....a.../...a..../.....aba/......ba/.......a',
    '......../.ababab./.b....a./.a....b./.b....a./.a....b./.bababa./........',
    'ab.ab.ab/......../......../ba.ba.ba/......../......../ab.ab.ab/........',
    '...a..../..aba.../.ababa../..aba.../...a..../......../bb....bb/........',
    'aabb..../......../....aabb/......../bbaa..../......../....bbaa/........',
  ];
  // จำนวนชิ้นต่อด่าน ปรับจากการให้บอตลองเล่นด่านละหลายร้อยรอบ
  const MOVES = [21, 24, 23, 23, 17, 18, 18, 18, 21, 16, 18, 21, 19, 30, 25, 22, 22, 27, 29, 21, 25, 26, 26, 30, 24, 27, 33, 28, 29, 30, 27, 27, 31, 31, 27, 31, 31, 32, 35, 29];
  const WHO = ['dog', 'chicken', 'elephant', 'monkey', 'buffalo'];
  const SAY = [
    'หิวจังเลย ขอขนมหน่อยสิ', 'วันนี้มีงานบุญที่บ้านจ้ะ', 'ซื้อไปฝากคุณยายนะ', 'ลูก ๆ รอกินอยู่เลย', 'ขอหวาน ๆ ให้ชื่นใจ',
    'เพื่อนมาบ้านเยอะเลย', 'ได้ยินว่าร้านนี้อร่อยมาก', 'ขอไปใส่บาตรพรุ่งนี้เช้า', 'กินคนเดียวหมดแน่นอน', 'รีบนิดนึงนะ รถไฟจะออกแล้ว',
  ];
  const LEVELS = [];
  for (let n = 1; n <= 40; n++) {
    const wave = [0, 1, 3, 2, 5][n % 5], kinds = n < 3 ? 1 : n < 14 ? 2 : 3;
    const a = (n * 3) % 7 + 1, b = (a + 1 + n % 3) % 7 + 1, c0 = (b + 2) % 7 + 1, c = c0 === a ? c0 % 7 + 1 === b ? (c0 + 1) % 7 + 1 : c0 % 7 + 1 : c0;
    const base = Math.round((kinds === 1 ? 10 : kinds === 2 ? 9 : 9) + n * .32 + wave);
    const ids = [a, b, c].slice(0, kinds), goals = ids.map((t, k) => [t, Math.max(6, base - k * 2)]);
    const extra = [1, 2, 3, 4, 5, 6, 7].filter(t => !ids.includes(t));
    const types = ids.concat(extra.slice(n % 3, n % 3 + (n < 6 ? 2 : n < 20 ? 3 : 4)));
    const pat = PAT[n < 3 ? 0 : (n - 2) % PAT.length].replace(/\//g, '');
    const wrapEvery = n < 8 ? 0 : n < 16 ? 4 : n < 28 ? 3 : 2;
    let k = 0;
    const board = [...pat].map(ch => { if (ch === '.') return 0; const t = ch === 'a' ? a : kinds > 1 ? b : types[1]; return t + (wrapEvery && ++k % wrapEvery === 0 ? 8 : 0); });
    LEVELS.push({ n, goals, types, board, who: WHO[(n - 1) % 5], say: SAY[(n * 7) % 10], moves: MOVES[n - 1] || 40, d: Math.min(.9, n / 45), leaf: board.some(v => v > 7) });
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = LEVELS; else root.LEVELS = LEVELS;
})(typeof self !== 'undefined' ? self : this);
