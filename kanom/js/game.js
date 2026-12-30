// ตัวเกม: จัดวางหน้าจอ รับการลาก วาดภาพ และดูแลทุกโหมด
(() => {
  'use strict';
  const C = Core, { SHAPES } = C, $ = s => document.querySelector(s);
  const cv = $('#cv'), g = cv.getContext('2d'), bg = $('#bg'), app = $('#app'), dlg = $('#dlg'), sign = $('#sign');
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), darkMq = matchMedia('(prefers-color-scheme: dark)');
  const KEY = 'kanom-long-thad-v1', FULL = 8, DAILY = 45, ALL = [1, 2, 3, 4, 5, 6, 7];
  const fmt = n => Math.round(n).toLocaleString('en-US'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => 1 - Math.pow(1 - t, 3);

  // ---------- ข้อมูลผู้เล่น ----------
  const P = { best: 0, bestCombo: 0, stars: {}, daily: {}, set: { sfx: true, music: true, hint: true }, save: {}, seen: false, lang: '' };
  try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in P) if (typeof o[k] === typeof P[k]) P[k] = typeof P[k] === 'object' ? Object.assign(P[k], o[k]) : o[k]; } catch (e) { /* ไม่มีที่เก็บก็เล่นได้ */ }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* เล่นต่อได้ */ } };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  // ภาษา: ใช้ที่ผู้เล่นเลือกไว้ก่อน ไม่งั้นดูจากภาษาของเครื่อง
  let lang = I18N[P.lang] ? P.lang : /^th\b/i.test(navigator.language || '') ? 'th' : 'en';
  const T = (k, ...a) => { const v = I18N[lang][k]; return typeof v === 'function' ? v(...a) : v; }, dayName = long => T('date', new Date(), long);

  let S = null, G = null, spr = [], trayI, plateI, now = 0, last = 0, busy = false;
  let drag = null, kb = null, aim = null, bite = null, demo = null, idleAt = 0, hint = null, shake = 0, endAt = 0, timers = [];
  let pops = [], bits = [], floats = [], born = new Float64Array(64).fill(-9999);
  const pv = [0, 1, 2].map(() => ({ x: 0, y: 0, k: .5, wait: 0 }));
  const look = { x: 0, y: 0, tx: 0, ty: 0 }, catS = { mood: 'idle', until: 0, blinkAt: 2000 };
  const later = (f, ms) => { const id = setTimeout(() => { timers = timers.filter(x => x !== id); f(); }, ms); timers.push(id); };

  // ---------- จัดหน้าจอ ----------
  const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : darkMq.matches; };
  function layout() {
    const W = innerWidth, H = innerHeight, dpr = Math.min(2.5, devicePixelRatio || 1, Math.max(1, Math.sqrt(7e6 / (W * H)))), R = $('#slot').getBoundingClientRect(), home = app.dataset.screen === 'home';
    if (R.width < 20 || R.height < 20) return;
    const wide = !home && R.width / R.height > .98, top = 1.98;
    let u = home ? Math.min(R.width / 9.2, R.height / (top + 9.25)) : wide ? Math.min(R.height / (top + 9.1), R.width / 12.9) : Math.min(R.width / 9.1, R.height / (top + 9.2 + 3.05));
    u = Math.max(12, Math.min(u, 74));
    const totalW = wide ? 12.6 * u : 9 * u, totalH = (top + 9.1 + (home || wide ? 0 : 3.05)) * u;
    const x0 = R.left + (R.width - totalW) / 2, y0 = R.top + Math.max(0, (R.height - totalH) * (home ? .5 : .42)) + top * u;
    const pr = (wide ? 1.44 : 1.42) * u, plates = [0, 1, 2].map(i => wide ? { x: x0 + 9.35 * u + pr + .25 * u, y: y0 + (1.5 + i * 3) * u, r: pr } : { x: x0 + (1.5 + i * 3) * u, y: y0 + 9.3 * u + pr + Math.min(.5 * u, Math.max(0, R.height - totalH) * .25), r: pr });
    G = { W, H, dpr, u, tx: x0, ty: y0, bx: x0 + .5 * u, by: y0 + .5 * u, plates, pr, cx: x0 + 4.5 * u, home, wide, cs: u * 2.2 / 100 };
    for (const k of [cv, bg]) { k.width = Math.round(W * dpr); k.height = Math.round(H * dpr); }
    spr = Art.sweetSprites(Math.round(u * dpr)); trayI = Art.tray(u, dpr); plateI = Art.plate(pr, dpr);
    const b = bg.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0);
    Art.scene(b, W, H, y0 + .42 * u, u, isDark(), spr, home && W >= 760 ? 0 : x0 - (wide ? app.getBoundingClientRect().left + 250 : 0), home);
    pv.forEach((p, i) => { if (!drag || drag.k !== i) { p.x = plates[i].x; p.y = plates[i].y; p.k = .5; } });
    g.imageSmoothingQuality = 'high'; icons();
  }
  const cell = i => [G.bx + (i % 8 + .5) * G.u, G.by + ((i >> 3) + .5) * G.u];
  const fitK = p => { const s = SHAPES[p.s]; return Math.min(.68, 2.36 / Math.max(s.w, s.h), 2.05 / Math.hypot(s.w, s.h) * 1.12); };

  // ---------- ป้ายคะแนน ----------
  let shown = 0;
  const iconSet = {}, icon = (k, t) => { const px = Math.round((k.clientWidth || 40) * Math.min(3, devicePixelRatio || 1)); k.width = k.height = px; k.getContext('2d').drawImage((iconSet[px] = iconSet[px] || Art.sweetSprites(px))[t], 0, 0); };
  const icons = () => document.querySelectorAll('canvas[data-t]').forEach(k => icon(k, +k.dataset.t));
  function hud(build) {
    if (!S || S.mode === 'demo') return;
    if (build) {
      sign.dataset.mode = S.mode; const o = S.mode === 'order'; $('#who').hidden = $('#goals').hidden = !o; $('#left').hidden = S.left == null; shown = S.score;
      if (o) { $('#goals').innerHTML = S.goals.map(([t]) => `<li><canvas data-t="${t}"></canvas><span></span></li>`).join(''); Art.customer($('#who'), LEVELS[S.lvl - 1].who, false); icons(); }
    }
    $('#s-sub').textContent = S.mode === 'daily' ? T('dailyDay', dayName()) : T('best', fmt(Math.max(P.best, S.score)));
    if (S.left != null) { $('#l-num').textContent = S.left; $('#left').classList.toggle('low', S.left <= 4 && !S.over); }
    if (S.mode === 'order') [...$('#goals').children].forEach((li, i) => { const n = Math.max(0, S.goals[i][1]), sp = li.lastChild, v = n ? String(n) : T('done'); if (sp.textContent !== v) { if (sp.textContent) { li.classList.remove('hit'); void li.offsetWidth; li.classList.add('hit'); } sp.textContent = v; } li.classList.toggle('ok', !n); });
  }

  // ---------- เริ่มเกม / แจกขนม ----------
  const TUT = '......../......../......../......../......../......../11155.../66.22333'.replace(/\//g, '');
  const DEMO = '7..33..7/.1....1./..5225../3.2442.3/3.2442.3/..5225../.1....1./7..66..7'.replace(/\//g, '');
  const parse = s => [...s].map(ch => ch === '.' ? 0 : +ch);
  function begin(mode, lvl) {
    const seed = mode === 'daily' ? C.hash('kanom' + today()) : (Math.random() * 2 ** 31) | 0;
    S = { mode, lvl: lvl || 0, board: new Array(64).fill(0), pieces: [null, null, null], score: 0, combo: 0, miss: 0, meter: 0, moves: 0, left: null, goals: null, rs: seed, maxCombo: 0, lines: 0, over: false, revived: false, day: today(), newBest: false };
    if (mode === 'order') { const L = LEVELS[lvl - 1]; S.board = L.board.slice(); S.goals = L.goals.map(x => x.slice()); S.left = L.moves; }
    if (mode === 'daily') { S.left = DAILY; const R = C.rng(S.rs); for (let k = 0; k < 9; k++) { const r = Math.floor(R() * 4), c = Math.floor(R() * 4), t = 1 + Math.floor(R() * 7); for (const i of [r * 8 + c, r * 8 + 7 - c, (7 - r) * 8 + c, (7 - r) * 8 + 7 - c]) S.board[i] = t; } S.rs = R.s; for (let k = 0; k < 8; k++) { S.board[k * 8 + 3 + k % 2] = 0; S.board[(3 + k % 2) * 8 + k] = 0; } }
    if (mode === 'endless' && !P.seen) { S.board = parse(TUT); S.pieces = [{ s: SHAPES.findIndex(s => s.name === 'i3' && s.w === 3), t: 3 }, { s: SHAPES.findIndex(s => s.name === 'o2'), t: 7 }, { s: SHAPES.findIndex(s => s.name === 'dot'), t: 4 }]; S.tut = true; }
    enter();
  }
  function enter() { // เข้าหน้าเล่น ทั้งเริ่มใหม่และเล่นต่อ
    timers.forEach(clearTimeout); timers = []; pops = []; bits = []; floats = []; drag = kb = aim = bite = demo = hint = null; busy = false; endAt = 0; born.fill(-9999); toast();
    app.dataset.screen = 'game'; hud(true); layout(); intro();
    if (S.pieces.every(p => !p)) refill(); else slide();
    idleAt = now; save(); cv.focus({ preventScroll: true }); check();
  }
  const intro = () => { if (!calm.matches) S.board.forEach((v, i) => { if (v) born[i] = now + (i % 8 + (i >> 3)) * 22; }); };
  function refill() {
    const R = C.rng(S.rs), L = S.mode === 'order' ? LEVELS[S.lvl - 1] : null;
    S.pieces = C.deal(S.board, R, { d: L ? L.d : S.mode === 'daily' ? .35 : S.score / 15000, types: L ? L.types : ALL, need: S.goals && S.goals.filter(x => x[1] > 0).map(x => x[0]) }); S.rs = R.s; slide();
  }
  const slide = () => { if (G) pv.forEach((p, i) => { p.x = G.plates[i].x + (G.wide ? 4 * G.u : 0); p.y = G.plates[i].y + (G.wide ? 0 : 4 * G.u); p.k = .5; p.wait = calm.matches ? 0 : now + i * 70; }); };
  function save() { if (!S || S.mode === 'demo') return; if (S.over) delete P.save[S.mode]; else P.save[S.mode] = JSON.parse(JSON.stringify(S)); persist(); }
  const saved = mode => { const s = P.save[mode]; return s && !s.over && Array.isArray(s.board) && (mode !== 'daily' || s.day === today()) ? s : null; };
  const start = mode => { const s = saved(mode); if (s && s.moves > 0) { S = JSON.parse(JSON.stringify(s)); enter(); } else begin(mode); };
  function goHome() {
    if (S && S.mode !== 'demo') save();
    timers.forEach(clearTimeout); timers = []; pops = []; bits = []; floats = []; drag = kb = aim = bite = hint = null; busy = false; endAt = 0; born.fill(-9999); toast();
    S = { mode: 'demo', board: parse(DEMO), pieces: [null, null, null], score: 0, combo: 0, miss: 0, meter: 0, moves: 0, rs: 7, maxCombo: 0, lines: 0 }; demo = { at: now + 1500 };
    app.dataset.screen = 'home'; labels(); layout();
  }
  function labels() { // ข้อความบนหน้าเว็บตามภาษาที่เลือก
    const e = saved('endless'), going = e && e.moves, d = P.daily[today()];
    document.documentElement.lang = lang; document.title = T('title'); cv.setAttribute('aria-label', T('aCanvas'));
    document.querySelectorAll('[data-i]').forEach(x => { x.textContent = T(x.dataset.i); }); document.querySelectorAll('[data-ia]').forEach(x => x.setAttribute('aria-label', T(x.dataset.ia)));
    $('#b-lang').lang = lang === 'th' ? 'en' : 'th'; $('#m-play b').textContent = T(going ? 'resume' : 'play'); $('#t-play').textContent = going ? T('resumeSub', fmt(e.score)) : P.best ? T('best', fmt(P.best)) : T('playSub');
    $('#t-order').textContent = Object.keys(P.stars).length >= 40 ? T('allDone') : T('levelOf', nextLevel()); $('#t-daily').textContent = d ? T('dailyBest', fmt(d)) : T('dailySub', dayName());
  }
  function setLang(v) { lang = P.lang = v; persist(); labels(); hud(true); layout(); }
  const nextLevel = () => { for (let n = 1; n <= 40; n++) if (!P.stars[n]) return n; return 40; };

  // ---------- วางขนม ----------
  function commit(k, r, c) {
    const p = S.pieces[k], real = S.mode !== 'demo'; S.pieces[k] = null; S.moves++; if (S.left != null) S.left--;
    const res = C.place(S.board, p.s, p.t, r, c), n = res.lines.length; let pts = res.placed.length;
    res.placed.forEach(i => born[i] = now); const s = SHAPES[p.s], mx = G.bx + (c + s.w / 2) * G.u, my = G.by + (r + s.h / 2) * G.u;
    if (real) { Sound.drop(s.n); buzz(12); if (S.tut || !P.seen) { P.seen = true; } }
    if (n) {
      S.combo++; S.miss = 0; S.lines += n; S.maxCombo = Math.max(S.maxCombo, S.combo); const got = C.clearScore(n, S.combo); pts += got;
      const wasReady = S.meter >= FULL; S.meter = Math.min(FULL, S.meter + n);
      popCells(res.cleared, mx, my); res.unwrapped.forEach(i => { const [x, y] = cell(i); born[i] = now + 60; crumbs(x, y, ['#6fbf52', '#2d7733', '#b6e08a'], 7); });
      mood('happy', 1100); if (n > 1 && !calm.matches) shake = Math.min(9, 2 + n * 1.6);
      say(`+${fmt(got)}`, mx, my, .82, '#fff'); if (n > 1) say(T('praise')[Math.min(n, 5)], G.cx, G.by + 2.8 * G.u, 1.35, '#ffd84a', 160);
      else if (S.combo > 2) say(T('combo', S.combo), G.cx, G.by + 2.8 * G.u, 1.05, '#ffd84a', 160);
      if (real) { Sound.clear(n, S.combo); buzz(n > 1 ? [20, 30, 40] : 25); if (res.unwrapped.length) Sound.leaf(); if (!wasReady && S.meter >= FULL) later(() => { Sound.meow(true); mood('ready', 600); }, 500); }
      if (res.perfect) { pts += 500; say(T('clean'), G.cx, G.by + 4.6 * G.u, 1.3, '#fff', 420); confetti(70); if (real) Sound.perfect(); }
    } else if (S.combo && ++S.miss >= 3) { S.combo = 0; S.miss = 0; }
    S.score += pts; count(res.cleared); if (!real) return;
    $('#live').textContent = n ? T('liveClear', n, pts, S.score) : T('livePlace', S.score);
    if (S.pieces.every(x => !x) && !won() && S.left !== 0) refill(); hint = null; idleAt = now; check(); save();
  }
  const won = () => S.goals && S.goals.every(x => x[1] <= 0);
  const count = list => { if (S.goals) for (const { t } of list) { const q = S.goals.find(x => x[0] === t); if (q) q[1]--; } if (S.mode !== 'demo') later(hud, S.goals && list.length ? 430 : 0); };
  function popCells(list, mx, my, toCat) {
    list.forEach(({ i, t }) => {
      const [x, y] = cell(i), d = Math.hypot(x - mx, y - my) / G.u; let to = toCat ? [G.cx, G.ty - .5 * G.u] : null;
      if (!to && S.goals) { const q = S.goals.findIndex(z => z[0] === t); if (q >= 0) { const b = $('#goals').children[q].firstChild.getBoundingClientRect(); to = [b.left + b.width / 2, b.top + b.height / 2]; } }
      pops.push({ v: t, x, y, t0: now + d * 26, to, rot: Math.random() - .5, burst: false, len: to ? 560 : 360 });
    });
  }
  function crumbs(x, y, cols, n) { if (calm.matches || bits.length > 420) return; for (let k = 0; k < n; k++) { const a = Math.random() * 6.3, v = (1.5 + Math.random() * 5) * G.u; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3 * G.u, r: G.u * (.04 + Math.random() * .08), c: cols[k % cols.length], t: 0, life: .45 + Math.random() * .4, a, sq: k % 2 }); } }
  function confetti(n) { if (calm.matches) return; const cols = ['#ffc533', '#ee4a6d', '#fff', '#3fc4b7', '#7d86ff']; for (let k = 0; k < n; k++) bits.push({ x: G.cx + (Math.random() - .5) * 8 * G.u, y: G.ty - Math.random() * 2 * G.u, vx: (Math.random() - .5) * 8 * G.u, vy: -Math.random() * 7 * G.u, r: G.u * (.08 + Math.random() * .09), c: cols[k % 5], t: 0, life: 1.5 + Math.random(), a: Math.random() * 6, sq: 1 }); }
  const say = (txt, x, y, k, col, wait = 0) => floats.push({ txt, x, y, k, col, t0: now + wait });
  const mood = (m, ms) => { catS.mood = m; catS.until = now + ms; };
  const buzz = p => { try { if (P.set.sfx && navigator.vibrate) navigator.vibrate(p); } catch (e) { /* ไม่รองรับ */ } };

  // ---------- จบเกม ----------
  const stuck = () => !S.pieces.some(p => p && C.fits(S.board, p.s));
  function check() {
    if (S.over || S.mode === 'demo') return;
    if (won()) { S.over = true; const L = LEVELS[S.lvl - 1], q = S.left / L.moves, st = q >= .28 ? 3 : q >= .12 ? 2 : 1; P.stars[S.lvl] = Math.max(P.stars[S.lvl] || 0, st); S.score += S.left * 50; save(); later(() => { confetti(90); Sound.win(); mood('happy', 4000); }, 600); later(() => winDlg(st), 1250); return; }
    if (S.left === 0) return finish('moves');
    if (!stuck()) return;
    if (S.meter >= FULL) { later(() => { aimOn(true); Sound.meow(); }, 650); return; }
    finish('space');
  }
  function finish(why) {
    S.over = true; S.why = why; const oldBest = P.best;
    if (S.mode === 'endless') { S.newBest = S.score > oldBest; P.best = Math.max(oldBest, S.score); } P.bestCombo = Math.max(P.bestCombo, S.maxCombo);
    if (S.mode === 'daily') { const o = P.daily[today()] || 0; S.newBest = S.score > o; P.daily = { [today()]: Math.max(o, S.score) }; }
    save(); endAt = now + 350; later(() => Sound.over(), 350); mood('worry', 3000); later(() => overDlg(), calm.matches ? 500 : 1500);
  }

  // ---------- เหมียวช่วยกิน 3x3 ----------
  function aimOn(forced) { if (S.over || bite) return; const b = C.bestBite(S.board); aim = { r: b.r, c: b.c, forced }; kb = drag = hint = null; toast(T(forced ? 'aimForced' : 'aim'), !forced); }
  function aimOff() { aim = null; toast(); idleAt = now; }
  function aimAt(x, y) { aim.c = clamp(Math.round((x - G.bx) / G.u - 1.5), 0, 5); aim.r = clamp(Math.round((y - G.by) / G.u - 1.5), 0, 5); }
  function doBite() { const { r, c } = aim; aim = null; toast(); if (!S.board.some((v, i) => v && (i >> 3) >= r && (i >> 3) < r + 3 && i % 8 >= c && i % 8 < c + 3)) { idleAt = now; if (stuck()) aimOn(true); return; } bite = { r, c, t0: now, ate: false }; busy = true; S.meter = 0; Sound.meow(true); }
  function eat() {
    const list = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const i = (bite.r + y) * 8 + bite.c + x; if (S.board[i]) { list.push({ i, t: S.board[i] & 7 }); S.board[i] = 0; } }
    bite.ate = true; S.score += list.length * 10; popCells(list, G.bx + (bite.c + 1.5) * G.u, G.by + (bite.r + 1.5) * G.u, true); count(list); mood('eat', 1300); Sound.munch(); buzz([15, 40, 15, 40, 15]); say(T('munch'), G.cx, G.by + .3 * G.u, 1, '#fff', 260);
  }
  let toastOn = false;
  function toast(msg, cancel) { const e = $('#toast'); toastOn = !!msg; e.hidden = !msg; if (msg) { e.firstChild.textContent = msg; $('#t-x').hidden = !cancel; } }

  // ---------- การลาก ----------
  function spot(p, cx, cy) { // หาช่องใกล้สุดที่วางได้ ช่วยเล็งให้นิดหน่อย
    const s = SHAPES[p.s], fc = (cx - G.bx) / G.u - s.w / 2, fr = (cy - G.by) / G.u - s.h / 2; let best = null;
    for (let r = Math.floor(fr) - 0; r <= Math.floor(fr) + 1; r++) for (let c = Math.floor(fc); c <= Math.floor(fc) + 1; c++) { const d = Math.max(Math.abs(r - fr), Math.abs(c - fc)); if (d < .86 && (!best || d < best.d) && C.canPlace(S.board, p.s, r, c)) best = { r, c, d }; }
    return best;
  }
  const near = (x, y) => Math.abs(x - G.cx) < 1.25 * G.u && y > G.ty - 2.1 * G.u && y < G.ty + .4 * G.u;
  const lift = (s, y) => { // ยกขนมเหนือนิ้วให้มองเห็น แต่ใกล้ขอบล่างของจอจะยกน้อยลงเพื่อให้ถึงแถวสุดท้าย
    const L = (s.h / 2 + 1.15) * G.u, floor = G.H - 18, short = G.by + (8 - s.h / 2) * G.u - (floor - L);
    return L - Math.max(0, short) * clamp((y - G.ty) / (floor - G.ty), 0, 1);
  };
  function aimPiece(e) { const s = SHAPES[S.pieces[drag.k].s]; drag.x = e.clientX; drag.y = e.clientY - (drag.touch ? lift(s, e.clientY) : 0); const q = spot(S.pieces[drag.k], drag.x, drag.y); if (q && (!drag.at || q.r !== drag.at.r || q.c !== drag.at.c)) drag.lines = C.linesAfter(S.board, S.pieces[drag.k].s, q.r, q.c); drag.at = q; }
  cv.addEventListener('pointerdown', e => {
    Sound.wake(); if (e.button > 0 || !G || !S || S.mode === 'demo' || S.over || busy || drag) return;
    const x = e.clientX, y = e.clientY; hint = null; idleAt = now; kb = null;
    if (aim) { if (near(x, y) && !aim.forced) return aimOff(); if (y > G.ty && y < G.ty + 9.2 * G.u) { aimAt(x, y); aim.down = true; try { cv.setPointerCapture(e.pointerId); } catch (_) { } } return; }
    const k = G.plates.findIndex((p, i) => S.pieces[i] && Math.abs(x - p.x) < 1.5 * G.u && Math.abs(y - p.y) < 1.55 * G.u);
    if (k >= 0) { drag = { k, id: e.pointerId, touch: e.pointerType !== 'mouse', at: null }; try { cv.setPointerCapture(e.pointerId); } catch (_) { } aimPiece(e); Sound.pick(); return; }
    if (near(x, y)) { if (S.meter >= FULL) { Sound.meow(true); aimOn(false); } else { Sound.meow(); mood('happy', 800); crumbs(G.cx, G.ty - 1.5 * G.u, ['#ff8fb2', '#ffd9e5'], 8); } }
  });
  cv.addEventListener('pointermove', e => {
    if (!G) return; look.tx = clamp((e.clientX - G.cx) / (4 * G.u), -1, 1); look.ty = clamp((e.clientY - G.ty + G.u) / (5 * G.u), -1, 1); look.at = now;
    if (aim && (aim.down || e.pointerType === 'mouse') && e.clientY > G.ty && e.clientY < G.ty + 9 * G.u) aimAt(e.clientX, e.clientY);
    if (drag && e.pointerId === drag.id) aimPiece(e);
    if (S && S.mode !== 'demo' && e.pointerType === 'mouse') cv.style.cursor = drag ? 'grabbing' : aim ? 'pointer' : G.plates.some((p, i) => S.pieces[i] && Math.hypot(e.clientX - p.x, e.clientY - p.y) < p.r) ? 'grab' : near(e.clientX, e.clientY) ? 'pointer' : '';
  });
  const up = e => { if (aim && aim.down) { aim.down = false; if (e.type === 'pointerup') doBite(); return; } if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; idleAt = now; if (d.at && e.type === 'pointerup') commit(d.k, d.at.r, d.at.c); else Sound.back(); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());

  addEventListener('keydown', e => {
    if (dlg.open || !S || S.mode === 'demo' || S.over || busy || e.metaKey || e.ctrlKey || /BUTTON|INPUT/.test(e.target.tagName) && /Enter| /.test(e.key)) return;
    const mv = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]; Sound.wake();
    if (aim) { if (mv) { aim.r = clamp(aim.r + mv[0], 0, 5); aim.c = clamp(aim.c + mv[1], 0, 5); } else if (e.key === 'Enter' || e.key === ' ') doBite(); else if (e.key === 'Escape' && !aim.forced) aimOff(); else return; return e.preventDefault(); }
    if (/^[123]$/.test(e.key)) { const k = +e.key - 1; if (S.pieces[k]) { const q = C.suggest(S.board, S.pieces.map((p, i) => i === k ? p : null)), s = SHAPES[S.pieces[k].s]; kb = { k, r: q ? q.r : Math.floor(4 - s.h / 2), c: q ? q.c : Math.floor(4 - s.w / 2) }; Sound.pick(); hint = null; idleAt = now; } }
    else if (/^c$/i.test(e.key) && S.meter >= FULL) aimOn(false);
    else if (kb && mv) { const s = SHAPES[S.pieces[kb.k].s]; kb.r = clamp(kb.r + mv[0], 0, 8 - s.h); kb.c = clamp(kb.c + mv[1], 0, 8 - s.w); }
    else if (kb && (e.key === 'Enter' || e.key === ' ')) { const q = kb; if (C.canPlace(S.board, S.pieces[q.k].s, q.r, q.c)) { kb = null; commit(q.k, q.r, q.c); } else Sound.back(); }
    else if (kb && e.key === 'Escape') kb = null; else return;
    e.preventDefault();
  });

  // ---------- วาดทุกเฟรม ----------
  const box = (x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
  function piece(p, cx, cy, k, a = 1, lift = 0) {
    const s = SHAPES[p.s], z = G.u * k, x0 = cx - s.w * z / 2, y0 = cy - s.h * z / 2; g.globalAlpha = a;
    if (lift) { g.fillStyle = `rgba(50,0,40,${.2 * lift})`; for (const [r, c] of s.cells) { box(x0 + c * z + z * .1, y0 + r * z + z * .34 * lift + z * .06, z * .92, z * .92, z * .2); g.fill(); } }
    for (const [r, c] of s.cells) g.drawImage(spr[p.t], x0 + c * z, y0 + r * z, z, z); g.globalAlpha = 1;
  }
  function pill(x, y, w, h, fill, rim) { g.fillStyle = 'rgba(0,50,60,.28)'; box(x, y + h * .09, w, h, h * .32); g.fill(); g.fillStyle = rim; box(x, y, w, h, h * .32); g.fill(); g.fillStyle = fill; box(x + 2.5, y + 2.5, w - 5, h - 5, h * .3); g.fill(); }
  const text = (s, x, y, px, col, stroke, font = 'Mali') => { g.font = `${font === 'Mali' ? 700 : 400} ${px}px ${font},"Leelawadee UI",Thonburi,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (stroke) { g.lineJoin = 'round'; g.lineWidth = px * .2; g.strokeStyle = stroke; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); };

  function frame(ts) {
    requestAnimationFrame(frame); const dt = Math.min(50, ts - last || 16); last = ts; now = ts; if (!G || !S) return;
    const { u, dpr } = G, sec = dt / 1000, t = now / 1000, f = 1 - Math.pow(.0000012, sec); step();
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, G.W, G.H); if (shake > .2) { g.translate(Math.sin(now * .09) * shake, Math.cos(now * .075) * shake * .7); shake *= Math.pow(.004, sec); }

    // แมว
    const fill = S.board.reduce((a, v) => a + (v ? 1 : 0), 0) / 64, ready = S.meter >= FULL, idle = now - idleAt;
    const m = now < catS.until ? catS.mood : S.over && S.why ? 'worry' : aim || ready ? 'ready' : S.mode !== 'demo' && fill > .66 ? 'worry' : S.mode !== 'demo' && idle > 22000 && !drag ? 'sleep' : 'idle';
    if (drag) { look.tx = clamp((drag.x - G.cx) / (3 * u), -1, 1); look.ty = clamp((drag.y - G.ty + u) / (4 * u), -1, 1); } else if (now - (look.at || 0) > 2500) { look.tx = Math.sin(t * .6) * .6; look.ty = Math.sin(t * .37) * .5 + .2; }
    look.x += (look.tx - look.x) * f * .6; look.y += (look.ty - look.y) * f * .6; if (now > catS.blinkAt + 170) catS.blinkAt = now + 1500 + Math.random() * 3500; const bl = clamp(1 - Math.abs(now - catS.blinkAt - 85) / 85, 0, 1);
    const bob = calm.matches ? 0 : m === 'happy' ? -Math.abs(Math.sin(t * 9)) * 9 : m === 'ready' ? -Math.abs(Math.sin(t * 5)) * 6 : Math.sin(t * 1.9) * 1.3;
    if (m === 'ready' && !calm.matches) { const gl = g.createRadialGradient(G.cx, G.ty - u, u * .3, G.cx, G.ty - u, u * 2); gl.addColorStop(0, `rgba(255,225,110,${.62 + Math.sin(t * 5) * .2})`); gl.addColorStop(1, 'rgba(255,225,110,0)'); g.fillStyle = gl; g.fillRect(G.cx - 2 * u, G.ty - 3 * u, 4 * u, 4 * u); }
    g.save(); g.translate(G.cx, G.ty + .1 * u); g.scale(G.cs, G.cs); Art.cat(g, { t, mood: m, lx: look.x, ly: look.y, blink: bl, bob }); g.restore();
    if (m === 'sleep') text('z Z', G.cx + 1.25 * u, G.ty - (1.7 + Math.sin(t * 1.5) * .12) * u, u * .42, '#fff', 'rgba(0,70,75,.6)');
    if (!G.home) { // ป้ายข้างแมว: คอมโบ และความหิว
      const w = 2.95 * u, h = 1.02 * u, y = G.ty - 1.32 * u, lx = G.tx + .1 * u, rx = G.tx + 8.9 * u - w;
      if (S.combo > 0) { pill(lx, y, w, h, '#ee4a6d', '#fff6e6'); text(T('combo', S.combo), lx + w / 2, y + h * .4, u * .5, '#fff', null, 'Pattaya'); for (let i = 0; i < 3; i++) { g.fillStyle = i < 3 - S.miss ? '#ffd84a' : 'rgba(90,0,30,.35)'; g.beginPath(); g.arc(lx + w / 2 + (i - 1) * u * .32, y + h * .78, u * .085, 0, 7); g.fill(); } }
      pill(rx, y, w, h, ready ? '#ffc533' : '#fffdf6', ready ? '#fff6d0' : '#2457b0'); text(T(ready ? 'catReady' : 'catHungry'), rx + w / 2, y + h * .36, u * (ready ? .33 : .37), ready ? '#5a2500' : '#173a63');
      g.fillStyle = ready ? 'rgba(140,70,0,.3)' : '#cfdbe0'; box(rx + w * .1, y + h * .62, w * .8, h * .2, h * .1); g.fill(); if (S.meter) { g.fillStyle = ready ? '#ee4a6d' : '#f59d14'; box(rx + w * .1, y + h * .62, w * .8 * Math.max(.12, S.meter / FULL), h * .2, h * .1); g.fill(); }
    }
    // ถาดและขนม
    g.drawImage(trayI.img, G.tx - trayI.pad, G.ty - trayI.pad, trayI.size, trayI.size); for (const s of [-1, 1]) Art.paw(g, G.cx + s * .74 * u, G.ty + .1 * u + (bob < -3 && s > 0 ? bob * .02 * u * .2 : 0), G.cs * .92);
    const at = drag && drag.at, pc = drag && S.pieces[drag.k];
    for (let i = 0; i < 64; i++) { const v = S.board[i]; if (!v) continue; const [x, y] = cell(i), q = (now - born[i]) / 260; if (q < 0) continue; const k = q < 1 ? 1 + Math.sin(q * Math.PI) * .16 - (1 - ease(q)) * .3 : 1; g.drawImage(spr[v], x - u * k / 2, y - u * k / 2, u * k, u * k); if (endAt && now > endAt + (7 - (i >> 3)) * 70) { g.fillStyle = 'rgba(70,82,105,.62)'; box(x - u * .46, y - u * .46, u * .92, u * .92, u * .18); g.fill(); } }
    if (at) { const s = SHAPES[pc.s]; if (drag.lines.length) { g.fillStyle = `rgba(255,214,60,${.4 + Math.sin(t * 9) * .14})`; for (const i of new Set(drag.lines.flat())) { const [x, y] = cell(i); box(x - u * .5, y - u * .5, u, u, u * .16); g.fill(); } } piece(pc, G.bx + (at.c + s.w / 2) * u, G.by + (at.r + s.h / 2) * u, 1, .58); }
    // จานและขนมที่รอวาง
    if (!G.home) G.plates.forEach((p, i) => {
      g.drawImage(plateI.img, p.x - G.pr - plateI.pad, p.y - G.pr - plateI.pad, plateI.size, plateI.size); const q = S.pieces[i], a = pv[i]; if (!q) return; const held = drag && drag.k === i;
      const tx = held ? drag.x : p.x, ty = held ? drag.y : p.y, tk = held ? 1 : fitK(q), ff = held ? Math.min(1, f * 2.6) : f; if (now >= a.wait) { a.x += (tx - a.x) * ff; a.y += (ty - a.y) * ff; a.k += (tk - a.k) * f * 1.4; }
      if (!held) piece(q, a.x, a.y, a.k, S.over || (!aim && !C.fits(S.board, q.s)) ? .38 : kb && kb.k === i ? .35 : 1, .35);
    });
    if (kb) { const p = S.pieces[kb.k], s = SHAPES[p.s], ok = C.canPlace(S.board, p.s, kb.r, kb.c); piece(p, G.bx + (kb.c + s.w / 2) * u, G.by + (kb.r + s.h / 2) * u, 1, ok ? .82 : .4, 1); g.strokeStyle = ok ? '#1c8a4b' : '#d62f55'; g.lineWidth = u * .08; for (const [r, c] of s.cells) { box(G.bx + (kb.c + c + .06) * u, G.by + (kb.r + r + .06) * u, u * .88, u * .88, u * .16); g.stroke(); } }
    // คำใบ้: อุ้งเท้าเหมียวสาธิตการลาก
    if (hint && !drag && S.pieces[hint.k]) { const p = S.pieces[hint.k], s = SHAPES[p.s], q = ((now - hint.t0) % 2300) / 2300, e = clamp((q - .12) / .5, 0, 1), k = e * e * (3 - 2 * e), a = G.plates[hint.k], x = a.x + (G.bx + (hint.c + s.w / 2) * u - a.x) * k, y = a.y + (G.by + (hint.r + s.h / 2) * u - a.y) * k, al = q > .85 ? (1 - q) / .15 : 1; piece(p, x, y, fitK(p) + (1 - fitK(p)) * k, .75 * al, .6); g.globalAlpha = al; Art.paw(g, x + u * .25, y + (s.h / 2 * (fitK(p) + (1 - fitK(p)) * k) + .38) * u, u * .03, -.3); g.globalAlpha = 1; }
    if (aim) { g.fillStyle = 'rgba(40,5,40,.46)'; g.beginPath(); g.rect(G.tx + .4 * u, G.ty + .4 * u, 8.2 * u, 8.2 * u); g.rect(G.bx + aim.c * u, G.by + aim.r * u, 3 * u, 3 * u); g.fill('evenodd'); g.strokeStyle = '#ffc533'; g.lineWidth = u * (.12 + Math.sin(t * 6) * .025); box(G.bx + aim.c * u, G.by + aim.r * u, 3 * u, 3 * u, u * .26); g.stroke(); }
    if (bite) { const q = (now - bite.t0) / 900, x1 = G.bx + (bite.c + 1.5) * u, y1 = G.by + (bite.r + 1.3) * u, k = q < .42 ? ease(q / .42) : 1 - ease(clamp((q - .5) / .5, 0, 1)); if (q < 1) Art.arm(g, G.cx + .7 * u, G.ty - .1 * u, G.cx + .7 * u + (x1 - G.cx - .7 * u) * k, G.ty + (y1 - G.ty) * k, u * .95); }
    fx(sec); if (drag && pc) piece(pc, pv[drag.k].x, pv[drag.k].y, pv[drag.k].k, 1, 1);
    if (shown !== S.score && S.mode !== 'demo') { shown = Math.abs(S.score - shown) < 2 ? S.score : shown + (S.score - shown) * Math.min(1, f * .8); $('#s-num').textContent = fmt(shown); } else if (S.mode !== 'demo' && $('#s-num').textContent !== fmt(S.score)) $('#s-num').textContent = fmt(S.score);
  }
  function fx(sec) {
    const u = G.u;
    if (demo && demo.draw) { const [p, x, y, k] = demo.draw; piece(p, x, y + (1 - k) * 5 * u, .7 + .3 * k, Math.min(1, k * 2), 1 - k * .6); } // เดโมหน้าแรก
    pops = pops.filter(p => {
      const q = (now - p.t0) / p.len; if (q >= 1) return false; if (q < 0) { g.drawImage(spr[p.v], p.x - u / 2, p.y - u / 2, u, u); return true; }
      if (!p.burst) { p.burst = true; crumbs(p.x, p.y, Art.CRUMB[p.v], p.to ? 4 : 8); }
      let x = p.x, y = p.y, k; if (p.to) { const e = q * q * (3 - 2 * q); x += (p.to[0] - x) * e + Math.sin(q * Math.PI) * p.rot * 3 * u; y += (p.to[1] - y) * e; k = q < .2 ? 1 + q : 1.2 - q * .75; } else k = q < .3 ? 1 + q * .75 : 1.22 * (1 - (q - .3) / .7);
      g.save(); g.translate(x, y); g.rotate(p.rot * q * 3); g.drawImage(spr[p.v], -u * k / 2, -u * k / 2, u * k, u * k); g.restore();
      if (!p.to) { g.strokeStyle = `rgba(255,255,255,${.8 * (1 - q)})`; g.lineWidth = u * .07 * (1 - q); g.beginPath(); g.arc(x, y, u * (.3 + q * .5), 0, 7); g.stroke(); } return true;
    });
    bits = bits.filter(b => { b.t += sec; if (b.t > b.life) return false; b.vy += 22 * u * sec * (b.life > 1.2 ? .35 : 1); b.x += b.vx * sec; b.y += b.vy * sec; b.a += sec * 7; g.globalAlpha = Math.min(1, (b.life - b.t) * 5); g.fillStyle = b.c; if (b.sq) { g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillRect(-b.r, -b.r * .7, b.r * 2, b.r * 1.4); g.restore(); } else { g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); } return true; }); g.globalAlpha = 1;
    floats = floats.filter(o => { const q = (now - o.t0) / 1150; if (q >= 1) return false; if (q < 0) return true; const k = q < .16 ? .5 + q / .16 * .62 : q < .26 ? 1.12 - (q - .16) * 1.2 : 1; g.globalAlpha = q > .7 ? (1 - q) / .3 : 1; const px = u * o.k * k; g.font = `400 ${px}px Pattaya`; const w = g.measureText(o.txt).width / 2 + 10; text(o.txt, clamp(o.x, w, G.W - w), o.y - ease(q) * u * .75, px, o.col, '#8a1238', 'Pattaya'); g.globalAlpha = 1; return true; });
  }
  function step() {
    if (bite) { const q = (now - bite.t0) / 900; if (q > .42 && !bite.ate) eat(); if (q >= 1.15) { bite = null; busy = false; idleAt = now; hud(); if (S.pieces.every(x => !x)) refill(); check(); save(); } }
    if (demo && S.mode === 'demo' && !calm.matches) {
      if (!demo.mv && now > demo.at) { if (S.pieces.every(p => !p)) { const R = C.rng(S.rs); S.pieces = C.deal(S.board, R, { d: .1, types: ALL }); S.rs = R.s; } const q = C.suggest(S.board, S.pieces); if (q) demo.mv = { ...q, t0: now }; else { S.board = parse(DEMO); S.pieces = [null, null, null]; S.combo = 0; intro(); demo.at = now + 1200; } }
      if (demo.mv) { const q = demo.mv, k = (now - q.t0) / 620; if (k >= 1) { demo.mv = null; demo.at = now + 620; commit(q.k, q.r, q.c); } else { const p = S.pieces[q.k], s = SHAPES[p.s]; demo.draw = [p, G.bx + (q.c + s.w / 2) * G.u, G.by + (q.r + s.h / 2) * G.u, ease(k)]; } } else demo.draw = null;
    }
    if (S.mode !== 'demo' && !S.over && !hint && !drag && !kb && !aim && !busy && !dlg.open && (S.tut && S.moves < 1 ? now - idleAt > 700 : P.set.hint && now - idleAt > 11000)) { const q = S.tut && S.moves < 1 ? { k: 0, r: 6, c: 5 } : C.suggest(S.board, S.pieces); if (q) hint = { ...q, t0: now }; }
  }

  // ---------- หน้าต่าง ----------
  const STAR = '<path d="M12 2.6l2.9 6 6.5.8-4.8 4.5 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.6 9.4l6.5-.8z"/>';
  function open(html, acts, esc) { dlg.innerHTML = html; dlg.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; Sound.wake(); Sound.click(); acts[b.dataset.a](b); }; dlg.oncancel = e => { e.preventDefault(); if (esc) esc(); }; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; icons(); }
  const close = () => { if (dlg.open) dlg.close(); idleAt = now; }, home = () => { close(); goHome(); };
  const btn = (a, label, gold, sub) => `<button class="btn${gold ? ' gold' : ''}" data-a="${a}"><b>${label}</b>${sub ? `<span>${sub}</span>` : ''}</button>`;
  function mapDlg() {
    const nx = nextLevel(), sum = Object.values(P.stars).reduce((a, b) => a + b, 0), three = n => `<svg viewBox="0 0 72 24">${[0, 1, 2].map(i => `<g transform="translate(${i * 24})" fill="${i < n ? '#f5a81c' : '#cdd7dc'}">${STAR}</g>`).join('')}</svg>`;
    open(`<h2 id="d-h">${T('orders')}</h2><p>${T('mapText', sum)}</p><div class="map">${LEVELS.map(({ n }) => `<button data-a="go" data-n="${n}" aria-label="${T('level', n)} ${P.stars[n] ? T('stars', P.stars[n]) : ''}" class="${n === nx ? 'now' : ''}" ${P.stars[n] || n === nx ? '' : 'disabled'}>${n}${P.stars[n] ? three(P.stars[n]) : ''}</button>`).join('')}</div><div class="acts">${btn('x', T('close'))}</div>`, { x: close, go: b => introDlg(+b.dataset.n) }, close);
    const b = dlg.querySelector('.now'); if (b && nx > 15) b.scrollIntoView({ block: 'center' });
  }
  const need = L => `<div class="need">${L.goals.map(([t, n]) => `<div class="goal"><canvas data-t="${t}"></canvas><b>${n}</b>${T('sweets')[t]}</div>`).join('')}</div>`;
  function introDlg(n) {
    const L = LEVELS[n - 1], s = saved('order'), go = s && s.lvl === n && s.moves > 0;
    open(`<h2 id="d-h">${T('level', n)}</h2><canvas class="face"></canvas><div class="say">“${T('say')[L.say]}”</div>${need(L)}<p>${T('pieces', L.moves)}${L.leaf && n < 13 ? ' ' + T('leaf') : ''}</p><div class="acts">${btn('go', T(go ? 'resume' : 'accept'), 1)}${btn('x', T('allLevels'))}</div>`, { go: () => { close(); go ? start('order') : begin('order', n); }, x: mapDlg }, () => S.mode === 'demo' ? close() : home());
    Art.customer(dlg.querySelector('.face'), L.who, false);
  }
  function winDlg(st) {
    const L = LEVELS[S.lvl - 1], end = S.lvl >= 40;
    open(`<h2 id="d-h">${T(st === 3 ? 'win3' : 'win')}</h2><div class="stars" role="img" aria-label="${T('stars', st)}">${[0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < st ? 'on' : ''}" style="animation-delay:${.25 + i * .28}s">${STAR}</svg>`).join('')}</div><canvas class="face"></canvas><div class="say">“${end ? T('winAll') : T('thanks')[S.lvl % 3]}”</div><div class="stats"><div><b>${fmt(S.score)}</b>${T('sScore')}</div><div><b>${S.left}</b>${T('sLeft')}</div><div><b>×${S.maxCombo}</b>${T('sCombo')}</div></div><div class="acts two">${end ? '' : btn('next', T('next'), 1)}${btn('again', T('replay'))}${btn('home', T('home'))}</div>`, { next: () => introDlg(L.n + 1), again: () => { close(); begin('order', L.n); }, home }, home);
    Art.customer(dlg.querySelector('.face'), L.who, true); for (let i = 0; i < st; i++) setTimeout(() => Sound.star(i), 330 + i * 280);
  }
  function overDlg() {
    const o = S.mode === 'order', d = S.mode === 'daily', can = S.why === 'space' && !S.revived, L = o && LEVELS[S.lvl - 1];
    const head = T(o ? (S.why === 'moves' ? 'outMoves' : 'full') : S.newBest ? 'record' : d && S.why === 'moves' ? 'dailyDone' : 'full');
    const lack = o ? S.goals.filter(x => x[1] > 0) : [];
    open(`<h2 id="d-h">${head}</h2>${o ? `<p>${T('lacking')}</p><div class="need">${lack.map(([t, n]) => `<div class="goal"><canvas data-t="${t}"></canvas><b>${n}</b>${T('sweets')[t]}</div>`).join('')}</div>` : `<p class="big">${fmt(S.score)}</p><p>${d ? T('dailyOver', dayName(), fmt(P.daily[today()] || S.score)) : T('yourBest', fmt(P.best))}</p><div class="stats"><div><b>${S.lines}</b>${T('sLines')}</div><div><b>×${S.maxCombo}</b>${T('sBestCombo')}</div><div><b>${S.moves}</b>${T('sPlaced')}</div></div>`}<div class="acts two">${can ? btn('save', T('revive'), 1, T('reviveSub')) : ''}${btn('again', T('again'), !can)}${!o ? btn('copy', T('copy')) : can ? '' : btn('map', T('pick'))}${btn('home', T('home'))}</div>`, {
      save: () => { close(); S.over = false; S.why = ''; S.revived = true; endAt = 0; S.meter = FULL; save(); hud(); aimOn(true); Sound.meow(true); }, again: () => { close(); begin(S.mode, S.lvl); }, map: mapDlg, home,
      copy: b => { const s = T('share', d ? dayName(true) : '', fmt(S.score), S.lines, S.maxCombo), say = v => b.firstChild.textContent = v; try { navigator.clipboard.writeText(s).then(() => say(T('copied')), () => say(T('copyFail'))); } catch (e) { say(T('copyFail')); } },
    }, home);
  }
  function setDlg() {
    const play = S.mode !== 'demo', sw = (k, l) => `<label class="opt" for="o-${k}">${l}<input type="checkbox" id="o-${k}" ${P.set[k] ? 'checked' : ''}></label>`;
    open(`<h2 id="d-h">${T('settings')}</h2>${sw('sfx', T('sfx'))}${sw('music', T('music'))}${sw('hint', T('hint'))}<div class="opt"><span>${T('language')}</span><span class="langs"><button data-a="th" lang="th" aria-pressed="${lang === 'th'}">ไทย</button><button data-a="en" lang="en" aria-pressed="${lang === 'en'}">English</button></span></div><ul class="how">${T('how').map(([a, b]) => `<li><b>${a}</b> ${b}</li>`).join('')}</ul><div class="acts two">${btn('x', T(play ? 'resume' : 'ok'), 1)}${play ? btn('again', T('restart')) + btn('home', T('home')) : ''}</div>`, { x: close, th: () => { setLang('th'); setDlg(); }, en: () => { setLang('en'); setDlg(); }, again: () => { close(); begin(S.mode, S.lvl); }, home }, close);
    for (const k of ['sfx', 'music', 'hint']) $('#o-' + k).onchange = e => { P.set[k] = e.target.checked; applySet(); persist(); };
  }
  const applySet = () => { Sound.sfx = P.set.sfx; Sound.music = P.set.music; Sound.sync(); };

  // ---------- เริ่มระบบ ----------
  const tap = (id, f) => $(id).addEventListener('click', () => { Sound.wake(); Sound.click(); f(); });
  tap('#m-play', () => start('endless')); tap('#m-daily', () => start('daily')); tap('#m-order', mapDlg); tap('#m-set', setDlg); tap('#b-set', () => { if (!S.over) setDlg(); }); tap('#b-home', goHome); tap('#t-x', aimOff); tap('#b-lang', () => setLang(lang === 'th' ? 'en' : 'th'));
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(layout, 60); }); const retheme = () => layout();
  new MutationObserver(retheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); darkMq.addEventListener('change', retheme);
  document.addEventListener('visibilitychange', () => Sound.sleep(document.hidden));
  applySet();
  const boot = d => { const m = d && d.mode; if (d && d.save && !P.save[m]) P.save[m] = d.save; goHome(); if (m && saved(m)) start(m); };
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => S && S.mode !== 'demo' && !S.over ? { mode: S.mode, save: S } : {});
  if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
  requestAnimationFrame(frame); if (document.fonts) document.fonts.ready.then(layout);
  if (location.hostname === 'localhost') window.__game = { // ใช้ตอนทดสอบเท่านั้น
    get S() { return S; }, get G() { return G; }, get P() { return P; }, commit, check, hud, begin, goHome };
})();
