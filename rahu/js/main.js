// หน้าจอ การควบคุม และลำดับเนื้อเรื่อง
'use strict';
{
const $ = id => document.getElementById(id), app = $('app'), cv = $('cv'), cx = cv.getContext('2d');
let vw = 0, vh = 0, dpr = 1, scr = 'title', T = 0, fight = null, sel = null, talk = null, story = null, paused = false, focusId = 'phloeng', last = null, dummy = 0, net = null;

// ---------- บันทึก ----------
const KEY = 'rahu-save'; const save = { name: '', diff: 1, music: true, sfx: true, clear: [], run: null }; try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } }; Snd.music = save.music; Snd.sfx = save.sfx;
const bossOpen = () => save.clear.length > 0;

// ---------- ปุ่มควบคุม ----------
const K1 = { KeyW: 'u', KeyS: 'd', KeyA: 'l', KeyD: 'r', KeyF: 'A', KeyG: 'B', KeyH: 'C', KeyT: 'D', KeyR: 'E' }, K2 = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', KeyJ: 'A', KeyK: 'B', KeyL: 'C', KeyI: 'D', KeyU: 'E' };
const held = [{}, {}], press = [{}, {}], pad = { x: 0, y: 0 }; let two = false; const slot = code => two ? (K1[code] ? [0, K1[code]] : K2[code] ? [1, K2[code]] : null) : (K1[code] || K2[code]) ? [0, K1[code] || K2[code]] : null;
addEventListener('keydown', e => {
  Snd.wake(); if (e.target.id === 'n-name' && e.code !== 'Escape') { if (e.code === 'Enter') e.target.blur(); return; } if (e.code === 'Escape' || e.code === 'KeyP' && scr === 'fight') { e.preventDefault(); return back(); }
  if (scr === 'fight' && !paused) { const s = slot(e.code); if (s) { e.preventDefault(); held[s[0]][s[1]] = 1; if (!e.repeat) press[s[0]][s[1]] = 1; } return; }
  if (scr === 'talk' && !paused && ['Enter', 'Space', 'KeyJ', 'KeyF', 'ArrowRight'].includes(e.code) && document.activeElement !== $('t-skip')) { e.preventDefault(); if (!e.repeat) nextTalk(); return; }
  const D = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }[e.code]; if (D) { e.preventDefault(); nav(...D); } else if (e.code === 'KeyJ' || e.code === 'KeyF') document.activeElement.click();
});
addEventListener('keyup', e => { for (const [i, m] of [[0, K1], [1, K2], [0, K2]]) if (m[e.code]) held[i][m[e.code]] = 0; });
addEventListener('blur', () => { held[0] = {}; held[1] = {}; if (scr === 'fight' && !paused && fight && fight.phase !== 'over' && !net) openPause(); }); document.addEventListener('visibilitychange', () => Snd.sleep(document.hidden));
function nav(dx, dy) { // เลื่อนโฟกัสไปปุ่มที่ใกล้ที่สุดในทิศที่กด
  const root = $('modal').hidden ? $(scr) : $('modal'), all = [...root.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent), cur = document.activeElement; if (!all.includes(cur)) { all[0] && all[0].focus(); return; } const c = cur.getBoundingClientRect(), X = c.x + c.width / 2, Y = c.y + c.height / 2; let best, bd = 1e9; for (const b of all) if (b !== cur) { const r = b.getBoundingClientRect(), x = r.x + r.width / 2 - X, y = r.y + r.height / 2 - Y, a = x * dx + y * dy, o = Math.abs(x * dy) + Math.abs(y * dx); if (a > 6 && a + o * 2.2 < bd) { bd = a + o * 2.2; best = b; } } if (best) { best.focus(); Snd.fx('tick'); }
}
addEventListener('pointerdown', e => { Snd.wake(); if (e.pointerType === 'touch') app.classList.add('touch'); }, true); if (matchMedia('(pointer:coarse)').matches) app.classList.add('touch');
const padEl = $('pad'), stick = padEl.firstElementChild; let padId = null; const padMove = e => { const r = padEl.getBoundingClientRect(), x = e.clientX - r.x - r.width / 2, y = e.clientY - r.y - r.height / 2, l = Math.hypot(x, y), m = r.width * .34, k = Math.min(1, m / (l || 1)); stick.style.transform = `translate(${x * k}px,${y * k}px)`; const a = Math.atan2(y, x); pad.x = l > 16 ? Math.round(Math.cos(a) * 1.18) : 0; pad.y = l > 16 ? Math.round(Math.sin(a) * 1.02) : 0; pad.x = clamp(pad.x, -1, 1); pad.y = clamp(pad.y, -1, 1); };
padEl.addEventListener('pointerdown', e => { e.preventDefault(); padId = e.pointerId; padEl.setPointerCapture(padId); padMove(e); }); padEl.addEventListener('pointermove', e => { if (e.pointerId === padId) padMove(e); }); for (const n of ['pointerup', 'pointercancel']) padEl.addEventListener(n, e => { if (e.pointerId === padId) { padId = null; pad.x = pad.y = 0; stick.style.transform = ''; } });
for (const b of $('keys').children) { b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); press[0][b.dataset.k] = 1; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('on')); } $('fight').addEventListener('contextmenu', e => e.preventDefault());
const gpPrev = [{}, {}]; function pads() { // จอยเกม
  let g = []; try { g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(Boolean); } catch (e) { } g.slice(0, 2).forEach((p, i) => { const b = n => p.buttons[n] && p.buttons[n].pressed, q = { l: b(14) || p.axes[0] < -.5, r: b(15) || p.axes[0] > .5, u: b(12) || p.axes[1] < -.5, d: b(13) || p.axes[1] > .5, A: b(2), B: b(3), C: b(0), D: b(1), E: b(5), S: b(9) }, o = gpPrev[i], j = two ? i : 0, hit = k => q[k] && !o[k]; for (const k of 'lrud') { if (q[k]) held[j][k] = 1; else if (o[k]) held[j][k] = 0; } if (hit('S')) back(); if (scr === 'fight' && !paused) { for (const k of BT) if (hit(k)) press[j][k] = 1; } else if (hit('C')) { if (scr === 'talk' && !paused) nextTalk(); else document.activeElement.click(); } else if (hit('D')) back(); else { if (hit('l')) nav(-1, 0); if (hit('r')) nav(1, 0); if (hit('u')) nav(0, -1); if (hit('d')) nav(0, 1); } gpPrev[i] = q; });
}
const human = i => () => { const h = held[i], p = press[i], o = NOIN(); o.x = (h.r ? 1 : 0) - (h.l ? 1 : 0) + (i ? 0 : pad.x); o.x = clamp(o.x, -1, 1); o.y = (h.d ? 1 : 0) - (h.u ? 1 : 0); if (!i && pad.y) o.y = pad.y; for (const b of BT) o[b] = p[b] ? 1 : 0; press[i] = {}; return o; };

// ---------- หน้าจอ ----------
function go(s) { scr = s; app.dataset.scr = s; paused = false; $('modal').hidden = true; held[0] = {}; held[1] = {}; const f = $(s).querySelector('.hot,.tile,.stage,button:not(.back)'); if (f && s !== 'fight' && s !== 'talk') f.focus({ preventScroll: true }); if (s === 'fight' || s === 'talk') document.activeElement.blur(); }
function home() { if (net) leaveRoom(); fight = null; story = null; two = false; Snd.play(7); $('b-cont').hidden = !save.run; if (save.run) $('b-cont').textContent = `เล่นต่อ: ${ROSTER[save.run.id].name} ด่าน ${save.run.i + 1}`; go('title'); }
function back() { if (!$('modal').hidden) { if (paused) resume(); else $('modal').hidden = true; return; } if (scr === 'fight') openPause(); else if (scr === 'net') { if (net) leaveRoom(); home(); } else if (net) toLobby(); else if (scr === 'select') { if (sel.step) { sel.step = 0; showSelect(); } else home(); } else if (scr === 'stages') { showSelect(); go('select'); } else if (scr === 'over' || scr === 'talk') home(); }
const btn = (label, fn, cls = '') => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = label; b.onclick = () => { Snd.fx('ok'); fn(b); }; return b; };
function modal(head, html, btns) { $('m-head').textContent = head; $('m-body').innerHTML = html; const d = document.createElement('div'); d.className = 'btns'; d.append(...btns); $('m-body').append(d); $('modal').hidden = false; $('modal').querySelector('.plate').scrollTop = 0; (d.firstChild || $('modal')).focus({ preventScroll: true }); }
const close = () => btn('ปิด', () => { $('modal').hidden = true; }, 'hot');
const kb = s => s.split(' ').map(k => `<kbd>${k}</kbd>`).join('');
function help() {
  if (app.classList.contains('touch')) { modal('วิธีเล่น', `<p>ตีให้พลังหมดก่อน ชนะสองในสามยก</p><table><tr><td>แป้นซ้าย</td><td>เดิน กระโดด ย่อ ดันหนีศัตรูเพื่อกัน แตะทิศเดิมสองครั้งเพื่อพุ่ง</td></tr><tr><td>เบา / หนัก</td><td>ตีเร็ว / ตีแรง ดันลงไว้จะตีล่าง</td></tr><tr><td>พิเศษ</td><td>กดเฉย ๆ ดันหน้า หรือดันลง ได้คนละท่า</td></tr><tr><td>ไม้ตาย</td><td>ใช้ได้เมื่อแถบล่างเต็ม</td></tr><tr><td>ทุ่ม</td><td>จับศัตรูที่อยู่ติดตัว กันไม่ได้</td></tr></table><h3>คอมโบเริ่มต้น</h3><p>เบา เบา หนัก พิเศษ ไม้ตาย กดท่าถัดไปทันทีที่ท่าก่อนหน้าโดน</p><p>สู้กับเพื่อนคนละเครื่องได้ที่เล่นออนไลน์ ส่วนสองผู้เล่นในเครื่องเดียวต้องต่อคีย์บอร์ดหรือจอย</p>`, [close()]); return; }
  modal('วิธีเล่น', `<p>ตีให้พลังหมดก่อน ชนะสองในสามยก ดันไปทางตรงข้ามศัตรูเพื่อกัน</p><table><tr><th>คำสั่ง</th><th>เล่นคนเดียว</th><th>จอย</th></tr>
<tr><td>เดิน กระโดด ย่อ</td><td>${kb('W A S D')} หรือลูกศร</td><td>ก้านซ้าย</td></tr><tr><td>เบา</td><td>${kb('J')}</td><td>X</td></tr><tr><td>หนัก</td><td>${kb('K')}</td><td>Y</td></tr><tr><td>พิเศษ</td><td>${kb('L')} ตามด้วยทิศ</td><td>A</td></tr><tr><td>ไม้ตาย (แถบเต็ม)</td><td>${kb('I')}</td><td>B</td></tr><tr><td>จับทุ่ม</td><td>${kb('U')} ใกล้ตัว</td><td>RB</td></tr><tr><td>พุ่ง</td><td>แตะทิศเดิมสองครั้ง</td><td>เหมือนกัน</td></tr></table>
<h3>ท่าพิเศษ</h3><p>กดพิเศษเฉย ๆ ได้ท่ายิงหรือท่าเปิด กดหน้าพร้อมพิเศษได้ท่าบุก กดลงพร้อมพิเศษได้ท่าสวนคนกระโดด สายเกมตู้กดหมุนก็ได้ เช่น ↓ ↘ → แล้วเบาหรือหนัก</p><h3>คอมโบเริ่มต้น</h3><p>เบา เบา หนัก พิเศษ ไม้ตาย กดท่าถัดไปทันทีที่ท่าก่อนหน้าโดน ท่าย่อตีล่างต้องกันแบบย่อ ท่ากระโดดต้องกันแบบยืน ส่วนท่าทุ่มกันไม่ได้ ให้กระโดดหนีหรือกดทุ่มสวน</p>
<h3>สองผู้เล่น</h3><table><tr><td>ผู้เล่น 1</td><td>${kb('W A S D')} กับ ${kb('F G H T R')}</td></tr><tr><td>ผู้เล่น 2</td><td>ลูกศร กับ ${kb('J K L I U')}</td></tr></table><p style="margin-top:8px">เรียงเป็น เบา หนัก พิเศษ ไม้ตาย ทุ่ม</p>`, [close()]);
}
function settings() {
  modal('ตั้งค่า', '<div class="opt" id="o-d"><b>ความยาก</b></div><div class="opt" id="o-m"><b>เสียง</b></div>', [close()]); const paint = () => { [...$('o-d').querySelectorAll('button')].forEach((b, i) => b.setAttribute('aria-pressed', save.diff === i)); const [m, s] = $('o-m').querySelectorAll('button'); m.setAttribute('aria-pressed', save.music); s.setAttribute('aria-pressed', save.sfx); store(); };
  ['ง่าย', 'ปกติ', 'ยาก'].forEach((n, i) => $('o-d').append(btn(n, () => { save.diff = i; paint(); }, 'sm'))); $('o-m').append(btn('เพลง', () => { save.music = Snd.music = !save.music; Snd.sync(); paint(); }, 'sm'), btn('เสียงต่อสู้', () => { save.sfx = Snd.sfx = !save.sfx; paint(); }, 'sm')); paint();
}
const moveTable = ch => `<h3>${ch.name}</h3><table>${[['พิเศษ', ch.s1], ['หน้า + พิเศษ', ch.s3], ['ลง + พิเศษ', ch.s2], ['ไม้ตาย', ch.su]].map(([k, m]) => `<tr><td>${k}</td><td><b>${m.n}</b><br>${m.d}</td></tr>`).join('')}</table>`;
function openPause() { if (paused || !fight) return; paused = true; if (net) { modal('เกมยังเดินอยู่', '<p>เล่นออนไลน์หยุดเวลาไม่ได้ ระหว่างเปิดหน้านี้ตัวคุณจะยืนเฉย</p>' + moveTable(fight.F[net.me].ch), [btn('สู้ต่อ', resume, 'hot'), btn('ออกจากห้อง', toLobby)]); return; } Snd.duck(.06); const tr = fight.o.mode === 'train', b = [btn('สู้ต่อ', resume, 'hot')]; if (tr) b.push(btn('คู่ซ้อม: ' + ['ยืนเฉย', 'กันตลอด', 'สู้กลับ'][dummy], q => { dummy = (dummy + 1) % 3; q.textContent = 'คู่ซ้อม: ' + ['ยืนเฉย', 'กันตลอด', 'สู้กลับ'][dummy]; })); b.push(btn('วิธีเล่น', () => { help(); $('m-body').lastChild.replaceChildren(btn('กลับไปสู้', resume, 'hot')); }), btn('ออกหน้าแรก', home)); modal('หยุดพัก', moveTable(fight.F[0].ch), b); }
function resume() { $('modal').hidden = true; paused = false; Snd.duck(.32); document.activeElement.blur(); }

// ---------- เลือกตัว ----------
function bust(c, id, w, h, z, o = {}) { const ch = ROSTER[id], p = Object.assign({}, BASE, STANCE[id]), J = rig(ch, p), y = (J.hy + J.neck[1]) * ch.sc, x = J.neck[0] * ch.sc; c.save(); c.translate(w * .5 - x * z, h * .84 - y * z); c.scale(z, z); drawFighter(c, ch, p, Object.assign({ t: 20, face: 1 }, o)); c.restore(); }
function tileArt(id, lock) { const c = document.createElement('canvas'); c.width = c.height = 220; const x = c.getContext('2d'); x.fillStyle = lock ? '#2a0f1a' : ROSTER[id].alt.main; x.fillRect(0, 0, 220, 220); x.fillStyle = 'rgba(255,255,255,.16)'; x.beginPath(); x.moveTo(0, 150); x.lineTo(220, 40); x.lineTo(220, 110); x.lineTo(0, 220); x.fill(); if (lock) { x.save(); x.filter = 'brightness(0)'; bust(x, id, 220, 200, 2.2); x.restore(); txt(x, '?', 110, 140, 110, '#ffc02e'); } else bust(x, id, 220, 200, id === 'rahu' ? 2.1 : id === 'thong' ? 2.6 : 3.1); return c; }
function openSelect(mode) { sel = { mode, step: 0, p: [] }; two = mode === '2p'; Snd.play(5); showSelect(); go('select'); }
function showSelect() {
  const st = sel.step, t = $('tiles'); $('s-head').textContent = sel.mode === 'net' ? netHead() : sel.mode === 'story' ? 'ใครจะไปทวงตะวันคืน' : st ? (two ? 'ผู้เล่น 2 เลือกนักสู้' : 'เลือกคู่ต่อสู้') : two ? 'ผู้เล่น 1 เลือกนักสู้' : 'เลือกนักสู้'; t.replaceChildren(); const list = sel.mode === 'story' ? ORDER : [...ORDER, 'rahu'];
  for (const id of list) { const lock = id === 'rahu' && !bossOpen(), b = document.createElement('button'); b.className = 'tile' + (st && sel.p[0] === id ? ' p1' : ''); b.append(tileArt(id, lock)); const s = document.createElement('span'); s.textContent = lock ? 'ล็อก' : ROSTER[id].name; b.append(s); if (lock) { b.disabled = true; b.title = 'จบโหมดเนื้อเรื่องเพื่อปลดล็อก'; } const f = () => { if (focusId !== id) Snd.fx('tick'); info(id); }; b.onfocus = f; b.onpointerenter = e => { if (e.pointerType === 'mouse') b.focus(); }; b.onclick = () => { if (app.classList.contains('touch') && focusPick !== id) { info(id); focusPick = id; return; } pick(id); }; t.append(b); }
  focusPick = st ? null : focusId; info(st ? ORDER.find(i => i !== sel.p[0]) : ROSTER[focusId].boss && !bossOpen() ? 'phloeng' : focusId); if (scr === 'select') t.firstChild.focus();
}
let focusPick = null;
function info(id) { focusId = id; const c = ROSTER[id]; $('i-name').textContent = c.name; $('i-role').textContent = c.role; $('i-bio').textContent = c.bio; $('i-stat').innerHTML = ['พลัง', 'ความเร็ว', 'ระยะ'].map((n, i) => `<dt>${n}</dt><dd aria-label="${c.stat[i]} จาก 5">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= c.stat[i] ? 'on' : ''}"></i>`).join('')}</dd>`).join(''); $('i-moves').innerHTML = [c.s1, c.s3, c.s2, c.su].map(m => `<li><b>${m.n}</b> ${m.d}</li>`).join(''); }
function pick(id) {
  Snd.fx('ok'); if (sel.mode === 'net') return setPick(id); sel.p[sel.step] = id; if (sel.mode === 'story') { startStory(id, 0); return; } if (!sel.step) { sel.step = 1; showSelect(); return; } if (sel.mode === 'train') { startFight(sel.p[0], id, 'market', 'train'); return; } stagePick();
}
function stagePick() { const l = $('stlist'); if (!l.children.length) for (const id in STAGES) { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = 480; c.height = 200; const x = c.getContext('2d'); x.scale(.5, .5); x.translate(0, -60); for (const [p, fn] of STAGES[id].layers) { x.save(); x.translate(-220 * p, 0); fn(x, Math.ceil(960 + 440 * p)); x.restore(); } b.className = 'stage'; b.append(c, STAGES[id].name); b.onclick = () => { Snd.fx('ok'); startFight(sel.p[0], sel.p[1], id, sel.mode); }; l.append(b); } go('stages'); }

// ---------- การต่อสู้ ----------
function startFight(p1, p2, stage, mode, extra = {}) {
  last = [p1, p2, stage, mode, extra]; two = mode === '2p'; const lv = extra.lv !== undefined ? extra.lv : [.12, .45, .85][save.diff], brain = new Brain(lv); press[0] = {}; press[1] = {};
  fight = new Fight(Object.assign({ p1: ROSTER[p1], p2: ROSTER[p2], alt2: p1 === p2 ? 1 : 0, stage, mode, rounds: 2, time: 70, done: w => setTimeout(() => ended(w, mode), 60) }, extra)); fight.stage = stage; layout();
  fight.ctrl = [human(0), mode === '2p' ? human(1) : mode === 'train' ? () => { const f = fight.F[1]; f.autoBlock = dummy === 1 ? () => true : null; f.ai = dummy === 1 ? brain : null; if (dummy === 2) return brain.think(f, fight.F[0], fight); return NOIN(); } : () => brain.think(fight.F[1], fight.F[0], fight)]; Snd.play(STAGES[stage].mus); Snd.duck(.32); go('fight');
}
function ended(w, mode) {
  if (!fight) return; if (mode === 'net') return net && netEnded(w); if (mode === 'story') { if (w === 0) return storyWon(); over('ยังไม่จบแค่นี้', `${fight.F[1].ch.name}ชนะยกนี้ไป แต่ตะวันยังรออยู่`, [['สู้อีกครั้ง', () => startFight(...last)], ...(save.diff ? [['ลดความยากแล้วสู้ต่อ', () => { save.diff--; store(); storyFight(); }]] : []), ['กลับหน้าแรก', home]]); return; }
  const n = w === null ? null : fight.F[w].ch; over(w === null ? 'เสมอ' : two ? `ผู้เล่น ${w + 1} ชนะ` : w ? 'แพ้แล้ว' : 'ชนะแล้ว!', n ? `${n.name}: “${WINQ[n.id]}”` : 'ไม่มีใครยอมใคร', [['สู้อีกครั้ง', () => startFight(...last)], ['เลือกตัวใหม่', () => openSelect(mode)], ['กลับหน้าแรก', home]]);
}
function over(h, t, bs) { $('o-head').textContent = h; $('o-text').textContent = t; $('o-btns').replaceChildren(...bs.map(([n, f], i) => btn(n, f, i ? '' : 'hot'))); go('over'); }

// ---------- เนื้อเรื่อง ----------
const say = (who, text, o = {}) => Object.assign({ who, text }, o);
function startTalk(list, bg, done) { talk = { list, i: 0, bg, done, n: 0 }; go('talk'); showTalk(); }
function showTalk() { const q = talk.list[talk.i]; talk.n = calm() ? 999 : 0; $('t-who').textContent = q.who ? ROSTER[q.who].name : ''; $('t-who').hidden = !q.who; $('t-text').textContent = ''; $('t-text').setAttribute('aria-label', q.text); talk.t = T; if (q.snd) Snd.fx(q.snd); if (talk.bg && !q.art) Stage.key = Stage.key; }
function nextTalk() { if (!talk) return; const q = talk.list[talk.i]; if (talk.n < q.text.length) { talk.n = 999; return; } Snd.fx('tick'); if (++talk.i >= talk.list.length) { const d = talk.done; talk = null; d(); } else showTalk(); }
$('say').onclick = nextTalk; $('t-skip').onclick = () => { if (talk) { const d = talk.done; talk = null; Snd.fx('ok'); d(); } };
function startStory(id, i) { story = { id, i, path: storyPath(id) }; two = false; save.run = { id, i }; store(); Snd.play(7); if (!i) startTalk(STORY.prologue.map(([art, t], k) => say(null, t, { art, snd: k ? null : 'gong' })), null, storyFight); else storyFight(); }
function storyFight() {
  const { id, i, path } = story, o = path[i], boss = o === 'rahu', L = []; if (i === 3) STORY.whisper.forEach((t, k) => L.push(say('rahu', t, { art: 'rahu', snd: k ? null : 'roar' }))); if (boss) { L.push(say(null, STORY.share[0], { art: 'shards', snd: 'gong' }), say(id, STORY.share[1]), say(id, STORY.share[2], { art: 'heroes' })); }
  L.push(say(o, STORY.open[o], { snd: boss ? 'roar' : null }), say(id, STORY.reply[id][o])); const lv = clamp([.02, .26, .62][save.diff] + i * .065 + (boss ? .06 : 0), 0, 1);
  startTalk(L, { stage: ROSTER[o].stage, l: id, r: o }, () => startFight(id, o, ROSTER[o].stage, 'story', { lv, boost: boss ? 1.5 : 1, allies: boss ? ORDER.filter(x => x !== id) : null }));
}
function storyWon() {
  const { id, i, path } = story, o = path[i]; if (o === 'rahu') { if (!save.clear.includes(id)) save.clear.push(id); save.run = null; store(); Snd.play(1); const first = save.clear.length === 1; startTalk([say(null, 'เงายักษ์แตกออกเป็นแสง แล้วเสียงไก่ตัวแรกในรอบเจ็ดวันก็ขัน', { art: 'dawn', snd: 'win' }), ...STORY.ending[id].map((t, k) => say(null, t, { art: k ? 'after' : 'dawn' }))], { l: id }, () => { over('เช้ากลับมาแล้ว', first ? 'จบเนื้อเรื่องของ' + ROSTER[id].name + ' ปลดล็อกกาฬราหูให้เลือกเล่นได้แล้ว' : `จบเนื้อเรื่องแล้ว ${save.clear.length} จาก 6 คน`, [['เล่นเนื้อเรื่องคนอื่น', () => openSelect('story')], ['กลับหน้าแรก', home]]); }); return; }
  story.i++; save.run = { id, i: story.i }; store(); startTalk([say(o, STORY.lose[o]), say(null, story.i === 5 ? 'ได้เสี้ยวตะวันครบหกแล้ว' : `ได้เสี้ยวตะวันของ${ROSTER[o].name} รวมเป็น ${story.i + 1} จาก 6`, { snd: 'win', got: 1 })], { stage: ROSTER[o].stage, l: id, r: o, beat: 1 }, storyFight);
}

// ---------- ออนไลน์ ----------
// ใช้ห้องสดของหน้านี้ (claude.use('room')) ทุกอย่างส่งผ่าน presence ซึ่งผู้ชมทุกคนส่งได้และค่าล่าสุดชนะเสมอ
let lobby, lobbyOff = false, lobbyAsk = 0, note = null; const nick = s => (typeof s === 'string' ? s : '').replace(/[^\p{L}\p{M}\p{N} ._-]/gu, '').trim().slice(0, 12) || 'เพื่อน', myNick = () => nick(save.name || 'ผู้เล่น');
const RN = /^r-[a-z0-9]{8}$/, has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), nmsg = t => { $('n-msg').textContent = t; };
function openNet(msg) {
  if (!lobbyAsk) { lobbyAsk = 1; const u = window.claude && window.claude.use; const no = () => { lobbyOff = true; paintLobby(); }; if (!u) no(); else { setTimeout(() => { if (!lobby) { lobbyOff = true; paintLobby(); } }, 9000); Promise.resolve(u.call(window.claude, 'room')).then(r => { if (!r) return no(); lobby = r; lobbyOff = false; r.presence({ v: Net.VER, n: myNick(), room: null }).catch(no); r.onPeers(paintLobby, no); r.onConnection(paintLobby, no); paintLobby(); }, no); } }
  two = false; $('n-name').value = save.name; go('net'); note = msg ? { msg, until: T + 420 } : null; paintLobby(); Snd.play(5);
}
function paintLobby() {
  if (scr !== 'net') return; const ok = lobby && lobby.connected() && !lobbyOff, wait = net && !net.opp; $('n-on').hidden = lobbyOff; $('n-host').hidden = lobbyOff; $('n-host').disabled = !ok; $('n-host').textContent = wait && net.host ? 'ปิดห้อง' : 'เปิดห้องรอเพื่อน'; $('n-name').disabled = !!net;
  nmsg(lobbyOff ? 'ต่อออนไลน์จากหน้านี้ไม่ได้ ต้องล็อกอิน Claude และได้รับเชิญเข้าเกมนี้จากเจ้าของ คนที่เปิดด้วยลิงก์สาธารณะอย่างเดียวจะเล่นได้เฉพาะโหมดออฟไลน์' : !ok ? 'กำลังเชื่อมต่อ' : wait ? (net.host ? 'รอเพื่อนเข้าห้อง ให้เพื่อนเปิดหน้านี้แล้วกดชื่อคุณ' : 'กำลังเข้าห้อง') : note && T < note.until ? note.msg : 'เปิดห้อง หรือกดเข้าห้องที่เพื่อนเปิดไว้');
  const L = $('n-list'), rooms = ok ? lobby.peers().filter(p => !p.sameTab && p.kind === 'viewer' && p.presence.v === Net.VER && typeof p.presence.room === 'string' && RN.test(p.presence.room)) : [], key = rooms.map(p => p.presence.room + p.presence.n).join() + !!net; if (L.dataset.key === key && L.childNodes.length) return; L.dataset.key = key;
  L.replaceChildren(...(rooms.length ? rooms.slice(0, 8).map(p => { const b = btn('สู้กับ ' + nick(p.presence.n), () => enter(p.presence.room, false)); b.disabled = !!net; return b; }) : [document.createTextNode('ยังไม่มีใครเปิดห้อง')]));
}
async function enter(code, host) {
  if (net || !lobby) return; const me = net = { code, host, me: host ? 0 : 1, m: 0, score: [0, 0], opp: null, name: '', pick: null, his: null, since: T }; paintLobby(); let r; try { r = await lobby.join(code); } catch (e) { if (net === me) { net = null; note = { msg: 'เข้าห้องไม่สำเร็จ ลองอีกครั้ง', until: T + 420 }; paintLobby(); } return; } if (net !== me) { r.leave().catch(() => {}); return; }
  me.room = r; const drop = () => { if (net === me) toLobby('การเชื่อมต่อห้องหลุด'); }; r.presence(host ? { n: myNick(), h: 1 } : { n: myNick(), j: 1 }).catch(() => {}); r.onPeers(c => { if (net === me) onRoom(c.peers); }, drop); if (host) lobby.presence({ room: code, n: myNick() }).catch(() => {}); paintLobby();
}
function onRoom(peers) {
  const mine = peers.find(p => p.sameTab), o = net.opp && peers.find(p => p.peer === net.opp); if (net.opp) { net.gone = o ? 0 : net.gone || T; if (o) heed(o.presence); return; }
  if (net.host) { const g = peers.find(p => !p.sameTab && p.kind === 'viewer' && p.presence.j === 1); if (g) { net.opp = g.peer; net.room.presence({ g: g.peer }).catch(() => {}); lobby.presence({ room: null }).catch(() => {}); matched(g.presence); } }
  else { const h = peers.find(p => !p.sameTab && p.presence.h === 1); if (h && mine && typeof h.presence.g === 'string') { if (h.presence.g !== mine.peer) return toLobby('ห้องนี้มีคนเข้าไปก่อนแล้ว'); net.opp = h.peer; matched(h.presence); } }
}
function matched(p) { net.name = nick(p.n); Snd.fx('gong'); openSelect('net'); heed(p); }
function heed(p) { // ข้อมูลล่าสุดจากอีกฝั่ง ตรวจก่อนใช้เสมอ
  if (p.bye) return toLobby(net.name + ' ออกจากห้องแล้ว'); const k = p.pk; if (Array.isArray(k) && k[0] === net.m + 1 && has(ROSTER, k[1])) { net.his = k[1]; netStatus(); } if (net.sess) net.sess.receive(p.in);
  if (!net.host) { const g = p.go; if (Array.isArray(g) && g[0] === net.m + 1 && has(STAGES, g[1]) && has(ROSTER, g[2]) && has(ROSTER, g[3]) && net.pick) startNet(g); } else tryGo();
}
const netHead = () => net && net.his ? `เลือกนักสู้ (${net.name} พร้อมแล้ว)` : `เลือกนักสู้ไปสู้กับ ${net ? net.name : ''}`;
function netStatus() { if (scr === 'select' && sel && sel.mode === 'net') $('s-head').textContent = netHead(); else if (scr === 'over' && !net.pick && net.his) $('o-text').textContent = `${net.name} ขอสู้ต่อแล้ว`; }
function setPick(id) { net.pick = id; net.room.presence({ pk: [net.m + 1, id] }).catch(() => {}); over('เลือก' + ROSTER[id].name, `รอ ${net.name} เลือกนักสู้`, [['ออกจากห้อง', () => toLobby()]]); tryGo(); }
function tryGo() { if (!net || !net.host || !net.pick || !net.his) return; const S = Object.keys(STAGES), g = [net.m + 1, S[Math.random() * S.length | 0], net.pick, net.his]; net.room.presence({ go: g }).catch(() => {}); startNet(g); }
function startNet(g) {
  const me = net; net.m = g[0]; net.pick = net.his = null; const names = net.host ? [myNick(), net.name] : [net.name, myNick()]; startFight(g[2], g[3], g[1], 'net', { lim: 670, names }); const read = human(0);
  net.sess = new Net.Session(fight, net.me, net.m, d => { me.room.presence({ in: d }).catch(() => {}); }); fight.link = net.sess; net.read = () => paused ? NOIN() : read();
}
function netStep() {
  if (net.gone && T - net.gone > 240) return toLobby(net.name + ' หลุดออกจากห้อง'); if (!net.opp && !net.host && T - net.since > 600) return toLobby('ห้องนี้ปิดไปแล้ว'); const s = net.sess; if (!s || scr !== 'fight' || fight.phase === 'over') { if (s) { s.fix(); if (T % 6 === 0) s.push(0); } return; }
  s.tick(net.read); if (s.desync) return toLobby('ภาพสองเครื่องไม่ตรงกัน เลยจบแมตช์ไว้ก่อน'); if (s.wait > 720) toLobby('รอสัญญาณนานเกินไป เลยออกจากห้อง');
}
function netEnded(w) { if (net.ended === net.m) return; net.ended = net.m; $('modal').hidden = true; if (w !== null) net.score[w === net.me ? 0 : 1]++; over(w === null ? 'เสมอ' : w === net.me ? 'ชนะแล้ว!' : 'แพ้แล้ว', `คุณ ${net.score[0]} - ${net.score[1]} ${net.name}`, [['สู้อีกครั้ง', () => setPick(fight.F[net.me].ch.id)], ['เลือกตัวใหม่', () => openSelect('net')], ['ออกจากห้อง', () => toLobby()]]); netStatus(); }
function leaveRoom() { const n = net; net = null; if (!n) return; if (lobby) lobby.presence({ room: null }).catch(() => {}); if (n.room) { n.room.presence({ bye: 1 }).catch(() => {}); setTimeout(() => n.room.leave().catch(() => {}), 400); } }
function toLobby(msg) { leaveRoom(); fight = null; paused = false; openNet(msg); }
$('n-host').onclick = () => { Snd.fx('ok'); if (net) { leaveRoom(); paintLobby(); return; } const a = new Uint32Array(8); crypto.getRandomValues(a); enter('r-' + [...a].map(v => (v % 36).toString(36)).join(''), true); }; $('n-back').onclick = back; $('b-net').onclick = () => { Snd.fx('ok'); openNet(); };
$('n-name').oninput = e => { save.name = e.target.value; store(); if (lobby) lobby.presence({ n: myNick() }).catch(() => {}); }; addEventListener('pagehide', () => { if (net) leaveRoom(); });

// ---------- ภาพพื้นหลังของแต่ละหน้า ----------
const DARK = { main: '#7d1a26', sub: '#ff7a2e', dark: '#4e0f1e', skin: '#641426', hair: '#3a0a18', acc: '#ff9a3a' };
const put = (id, x, y, z, o = {}, po) => { cx.save(); cx.translate(x, y); cx.scale(z, z); drawFighter(cx, ROSTER[id], po || idle(id), Object.assign({ t: T }, o)); cx.restore(); };
const idle = id => { const p = Object.assign({}, BASE, STANCE[id]), s = Math.sin(T * .06 + id.length); p.lean += s * 1.6; p.fu += s * 3; p.bu -= s * 3; return p; };
function skyline(W, H, y, col, u) { cx.save(); cx.translate(0, y); cx.scale(u, u); shophouses(cx, W / u, 0, col, '#ffb04a', 11, .8); prang(cx, W / u * .24, 0, 1.15, col); chedi(cx, W / u * .86, 0, .8, col); cx.restore(); box(cx, col, 0, y - 1, W, H - y + 2); }
function poster(W, H, kind) { // ภาพหลัก: ราหูผงาดเหนือเมือง
  const tall = H > W, u = tall ? W / 560 : Math.min(H / 640, W / 1000), dawn = kind === 'dawn' || kind === 'after'; box(cx, dawn ? grad(cx, 0, H, '#f7a13a', '#ffd06a', '#fff0c0') : grad(cx, 0, H * .86, '#a81a26', '#dd3b26', '#ff9450'), 0, 0, W, H);
  const ex = tall ? W / 2 : kind ? W / 2 : W * .66, ey = tall ? H * (kind ? .34 : .4) : H * .4, r = (tall ? 176 : 205) * u;
  if (dawn) { cx.save(); cx.translate(ex, ey + r * .3); cx.rotate(T * .001); for (let i = 0; i < 18; i++) { cx.rotate(Math.PI / 9); poly(cx, 'rgba(255,255,255,.26)', 0, 0, W + H, -90 * u, W + H, 90 * u); } cx.restore(); dot(cx, ex, ey + r * .3, r * 1.02, '#fff6d2'); dot(cx, ex, ey + r * .3, r * .9, '#ffe27a'); } else eclipse(cx, ex, ey, r, '#fff1d0', '#ffb347', '#2a0a16', T);
  if (!dawn && kind !== 'city') { const z = 2.5 * u, y = ey + 500 * u; put('rahu', ex, y, z, { pal: DARK, shout: Math.sin(T * .02) > .3 }, Object.assign({}, POSE.win_rahu, { fu: 104 + Math.sin(T * .03) * 5, fl: 150, bu: -104 - Math.sin(T * .03) * 5, bl: -150, lean: 0, head: 0 })); }
  const gy = H * (tall ? (kind ? .56 : .6) : .8); skyline(W, H, gy, dawn ? '#d8703a' : '#5c1226', u * .82); if (kind === 'shards') ORDER.forEach((id, i) => { const k = ((T * .006 + i / 6) % 1), x = W * (.1 + i * .16), y = -40 + k * (gy + 60); cx.save(); cx.translate(x, y); poly(cx, 'rgba(255,240,190,.7)', -7 * u, 0, 7 * u, 0, 34 * u, -240 * u); cx.rotate(T * .05); cx.scale(u, u); part(cx, 'M0,-30 L10,-8 L30,0 L10,8 L0,30 L-10,8 L-30,0 L-10,-8Z', '#ffe27a', 6); dot(cx, 0, 0, 8, ROSTER[id].pal.main); cx.restore(); });
}
function lineup(W, H, y, z, x0, x1, ids = ORDER, win) { const ord = [5, 1, 4, 0, 3, 2].map(i => ids[i]).filter(Boolean); ord.forEach((id, i) => { const x = lerp(x0, x1, ord.length > 1 ? i / (ord.length - 1) : .5); cx.fillStyle = 'rgba(20,4,14,.4)'; cx.beginPath(); cx.ellipse(x, y, 60 * z, 9 * z, 0, 0, 7); cx.fill(); put(id, x, y + (i % 2 ? 0 : 6 * z), z, { face: x < (x0 + x1) / 2 ? 1 : -1, smile: win }, win ? POSE['win_' + id] : null); }); }
function drawTitle() { const W = vw, H = vh, tall = H > W; poster(W, H); if (tall) lineup(W, H, scr === 'title' ? Math.min(H * .7, $('b-story').offsetTop - 16) : H * .7, W / 740, W * .1, W * .9); else { const z = Math.min(H / 520, W / 1150); lineup(W, H, H * .95, z, Math.max(W * .4, H < 560 ? 440 : 360), W * .92); } }
let hue = '#e2452b'; function drawSelect() {
  const W = vw, H = vh, tall = H > W, c = ROSTER[focusId]; box(cx, '#a81a26', 0, 0, W, H); cx.save(); cx.translate(tall ? W / 2 : W * .27, H * .42); cx.rotate(T * .0015); for (let i = 0; i < 12; i++) { cx.rotate(Math.PI / 6); poly(cx, '#c2281f', 0, 0, W + H, -H * .16, W + H, H * .16); } cx.restore(); const y = H * (tall ? .4 : .76), z = tall ? Math.min(W / 330, H * .33 / 200) : H / 370, zz = z * (c.boss ? .8 : c.id === 'thong' ? .92 : 1), x = tall ? W * .5 : W * .25; if (scr === 'stages') return; cx.fillStyle = 'rgba(26,10,18,.4)'; cx.beginPath(); cx.ellipse(x, y + 4, 90 * z, 13 * z, 0, 0, 7); cx.fill(); eclipse(cx, x, y - 118 * z, 74 * z, '#fff1d0', '#ffb347', '#2a0a16', T); put(focusId, x, y, zz, { alt: sel && sel.step && sel.p[0] === focusId ? 1 : 0, face: 1 }); if (sel && sel.step && !tall) { put(sel.p[0], W * .06, H * .74, z * .36); }
}
function drawTalk() {
  if (!talk) return; const q = talk.list[talk.i], W = vw, H = vh, tall = H > W, B = talk.bg; if (q.art) { poster(W, H, q.art); const y = Math.min(H * (tall ? .7 : .8), $('say').offsetTop - 14), z = tall ? W / 700 : H / 520; if (q.art === 'heroes') lineup(W, H, y, z, W * .12, W * .88); if (q.art === 'dawn' && B) put(B.l, W / 2, y, z * 1.6, { smile: 1 }, POSE['win_' + B.l]); if (q.art === 'after') lineup(W, H, y, z, W * .12, W * .88, ORDER, 1); }
  else if (B) {
    const s = Math.max(H / VH, W / 1300), w = Math.min(1300, W / s); Stage.prep(B.stage, w, s * dpr); cx.save(); cx.translate((W - w * s) / 2, (H - VH * s) / 2); cx.scale(s, s); Stage.draw(cx, (WORLD - w) / 2, T); cx.restore(); box(cx, 'rgba(26,10,18,.3)', 0, 0, W, H); const top = $('say').offsetTop, z = Math.min(tall ? W / 235 : H / 270, top / 150), k = Math.min(1, (T - talk.t) / 9), y = top + 104 * z; const one = (id, x, f, on, po) => { const g = ROSTER[id], m = z * (g.boss ? .84 : g.id === 'thong' ? .92 : 1) * (on ? 1 : .94); cx.save(); if (!on) cx.filter = 'brightness(.5)'; put(id, x + (on ? 0 : -f * 26), y - (on ? Math.sin(k * Math.PI) * 9 : 0), m, { face: f, shout: on && talk.n < q.text.length && T % 14 < 7 && !B.beat, hurt: B.beat && id === B.r, smile: B.beat && id === B.l }, po); cx.restore(); };
    const R = q.who === B.r; if (R) { one(B.l, W * (tall ? .14 : .22), 1, 0); one(B.r, W * (tall ? .68 : .76), -1, 1, B.beat ? POSE.dizzy : null); } else { one(B.r, W * (tall ? .86 : .78), -1, 0, B.beat ? POSE.dizzy : null); one(B.l, W * (tall ? .34 : .26), 1, 1); } if (q.got) { cx.save(); cx.translate(W / 2, H * .3); cx.rotate(T * .03); const v = Math.min(W, H) / 260; cx.scale(v, v); part(cx, 'M0,-34 L12,-8 L34,0 L12,8 L0,34 L-12,8 L-34,0 L-12,-8Z', '#ffe27a', 6); dot(cx, 0, 0, 9, ROSTER[B.r].pal.main); cx.restore(); }
  }
  if (talk.n < q.text.length) { talk.n += .7; $('t-text').textContent = q.text.slice(0, talk.n); if (T % 4 === 0) Snd.fx('type'); } else if ($('t-text').textContent !== q.text) $('t-text').textContent = q.text;
}
const view = { s: 1, x: 0, y: 0, W: 960 }; function layout() {
  vw = app.clientWidth; vh = app.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); const w = Math.round(vw * dpr), h = Math.round(vh * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const tall = vh > vw; if (tall) { view.W = 800; view.s = vw / 800; view.x = 0; view.y = Math.max(8, Math.min(vh * .12, vh - 540 * view.s - 260)); } else { let s = vh / VH, W = vw / s; if (W < 760) { W = 760; s = vw / 760; } if (W > 1300) W = 1300; view.W = W; view.s = s; view.x = (vw - W * s) / 2; view.y = (vh - VH * s) / 2; } if (fight) Stage.prep(fight.stage, view.W, view.s * dpr);
}
new ResizeObserver(layout).observe(app);

// ---------- วงรอบเกม ----------
let prev = 0, acc = 0; function step() { T++; if (T % 2 === 0) pads(); if (net) netStep(); else if (scr === 'fight' && fight && !paused && fight.phase !== 'over') fight.update([fight.ctrl[0](), fight.ctrl[1]()]); if (fight && scr === 'over' && !(net && net.sess && net.sess.fight !== fight)) fight.F.forEach(f => { f.g.t = fight.t = fight.t + .5; f.pose(); }); }
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(70, now - prev); prev = now; acc += dt; let n = 0; while (acc >= 16.6 && n < 4) { step(); acc -= 16.667; n++; } if (n === 4) acc = 0; if (!n || !vw) return; cx.setTransform(dpr, 0, 0, dpr, 0, 0); if (scr === 'title' || scr === 'net') drawTitle(); else if (scr === 'select' || scr === 'stages' || !fight && scr === 'over') drawSelect(); else if (scr === 'talk') drawTalk();
  else if (fight) { box(cx, '#1a0a12', 0, 0, vw, vh); if (vh > vw) { box(cx, '#a81a26', 0, 0, vw, vh); eclipse(cx, vw / 2, vh * .72, vw * .3, '#e2503a', '#c93426', '#7d1420', T); } Stage.prep(fight.stage, view.W, view.s * dpr); cx.save(); cx.translate(view.x, view.y); cx.scale(view.s, view.s); fight.draw(cx, view.W, scr === 'over'); cx.restore(); }
}
$('b-story').onclick = () => { Snd.fx('ok'); openSelect('story'); }; $('b-cont').onclick = () => { Snd.fx('ok'); startStory(save.run.id, save.run.i); }; $('b-vs').onclick = () => { Snd.fx('ok'); openSelect('cpu'); }; $('b-2p').onclick = () => { Snd.fx('ok'); openSelect('2p'); }; $('b-train').onclick = () => { Snd.fx('ok'); openSelect('train'); }; $('b-help').onclick = () => { Snd.fx('ok'); help(); }; $('b-set').onclick = () => { Snd.fx('ok'); settings(); }; $('s-back').onclick = $('g-back').onclick = back; $('f-pause').onclick = () => openPause();
addEventListener('focusin', e => { if (e.target.matches('.btn') && scr !== 'fight') Snd.fx('tick'); });
window.RAHU = { get fight() { return fight; }, get story() { return story; }, get net() { return net; }, get scr() { return scr; }, startFight, startStory, startTalk, storyWon, openSelect, home, over, save, held, press, view, Brain, say };
layout(); home(); requestAnimationFrame(frame); if (document.fonts) document.fonts.load('italic 900 40px Kanit', 'ก').catch(() => { });
}
